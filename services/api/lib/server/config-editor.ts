import { createHash, randomUUID } from 'node:crypto';
import { readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { configPath, normalizeConfiguration } from '@vocespace/config-node';
import { isDefaultVocespaceConfig, isValidAIConf } from '@vocespace/domain/config';
import { setStoredConf } from './config';

const mask = '********';
const sensitive = /(?:key|secret|token|pass|password|credential|license)$/i;
type JsonObject = Record<string, unknown>;
const object = (value: unknown): value is JsonObject =>
  !!value && typeof value === 'object' && !Array.isArray(value);

// Placeholders only resolve at the original field, never via a client-supplied lookup path.
function transform(value: unknown, previous?: unknown, hide = false, key = ''): unknown {
  if (Array.isArray(value))
    return value.map((item, i) => {
      const old = Array.isArray(previous) ? previous : [];
      const source =
        key === 'roomLicenses' && object(item)
          ? old.find((entry) => entry?.name === item.name)
          : old[i];
      return transform(item, source, hide);
    });
  if (object(value)) {
    return Object.fromEntries(
      Object.entries(value).map(([name, item]) => {
        const old =
          object(previous) && Object.prototype.hasOwnProperty.call(previous, name)
            ? previous[name]
            : undefined;
        return [name, transform(item, old, hide, name)];
      }),
    );
  }
  if (typeof value === 'string' && value && sensitive.test(key)) {
    if (hide) return mask;
    if (value === mask) {
      if (typeof previous !== 'string' || !previous) throw new Error('Invalid placeholder');
      return previous;
    }
  }
  return value;
}

function snapshot() {
  const raw = readFileSync(configPath(), 'utf8');
  return { config: JSON.parse(raw), revision: createHash('sha256').update(raw).digest('hex') };
}

export function readEditor() {
  const { config, revision } = snapshot();
  return { config: transform(config, undefined, true), revision };
}

const nonempty = (value: unknown) => typeof value === 'string' && !!value.trim();
const port = (value: number) => Number.isInteger(value) && value > 0 && value <= 65535;

export function saveEditor(body: unknown) {
  if (!object(body) || !object(body.config) || typeof body.revision !== 'string') return 400;
  const current = snapshot();
  if (body.revision !== current.revision) return 409;
  let config;
  let raw;
  try {
    raw = transform(body.config, current.config);
    config = normalizeConfiguration(raw);
    const { hostToken, livekit, redis, smtp, s3, ai } = config;
    if (
      ![
        hostToken,
        livekit?.url,
        livekit?.key,
        livekit?.secret,
        config.serverUrl,
        redis?.host,
      ].every(nonempty) ||
      !/^[\x21-\x7e]+$/.test(hostToken) ||
      !port(redis.port) ||
      !['ws:', 'wss:', 'http:', 'https:'].includes(new URL(livekit.url).protocol) ||
      typeof redis.enabled !== 'boolean' ||
      !Number.isInteger(redis.db) ||
      redis.db < 0 ||
      (smtp && (!port(smtp.port) || typeof smtp.host !== 'string')) ||
      (s3 &&
        ![s3.bucket, s3.region, s3.accessKey, s3.secretKey].every((v) => typeof v === 'string')) ||
      (ai && !isValidAIConf(ai)) ||
      isDefaultVocespaceConfig(config)
    )
      return 400;
  } catch {
    return 400;
  }
  const path = configPath();
  const temp = path + '.' + randomUUID() + '.tmp';
  try {
    writeFileSync(temp, JSON.stringify(raw, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
    renameSync(temp, path);
  } finally {
    rmSync(temp, { force: true });
  }
  setStoredConf(config);
  return 200;
}
