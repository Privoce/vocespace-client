interface PreviewSpace {
  allowGuest: string;
  participants: Record<string, { name?: string }>;
  children: { participants: string[] }[];
}
/** Public and private child Rooms are both outside the preview audience. Fail closed on old bad data. */
export function previewMembers(space: PreviewSpace | null) {
  if (
    !space ||
    space.allowGuest !== 'allow' ||
    !Array.isArray(space.children) ||
    space.children.some((child) => !Array.isArray(child.participants))
  )
    return null;
  const children = new Set(space.children.flatMap((child) => child.participants));
  return Object.keys(space.participants)
    .filter((id) => !children.has(id))
    .sort()
    .map((id) => ({ id, name: space.participants[id].name || id }));
}
export function previewAssetName(name: string) {
  return /^[a-zA-Z0-9_-]+\.(m3u8|ts|m4s|mp4)$/.test(name) && name.length <= 180;
}
/** Never proxy an arbitrary URL or pass an unprotected segment/key URL through to the player. */
export function rewritePreviewPlaylist(playlist: string, assetUrl: (name: string) => string) {
  if (!playlist.startsWith('#EXTM3U')) throw new Error('INVALID_PLAYLIST');
  const asset = (name: string) => {
    if (!previewAssetName(name)) throw new Error('INVALID_PREVIEW_ASSET');
    return assetUrl(name);
  };
  return playlist
    .split(/\r?\n/)
    .map((line) => {
      if (!line) return line;
      if (!line.startsWith('#')) return asset(line);
      // This source produces unencrypted MPEG-TS. Reject unsupported encryption and external fetch tags.
      if (/^#EXT-X-(KEY|SESSION-KEY|SESSION-DATA|CONTENT-STEERING)/.test(line))
        throw new Error('UNSUPPORTED_PLAYLIST');
      return line.replace(/URI="([^"]+)"/g, (_, name: string) => `URI="${asset(name)}"`);
    })
    .join('\n');
}

/** Trim only the classic TS output we understand. Keep maps, keys and discontinuities intact. */
export function livePreviewWindow(playlist: string, offset: 2 | 3 = 2) {
  const lines = playlist.split(/\r?\n/);
  const first = lines.findIndex((line) => /^#EXT(?:INF:|-X-PROGRAM-DATE-TIME:)/.test(line));
  if (first < 1 || lines.some((line) => /^#EXT-X-(?:ENDLIST|START|MAP|PART|DISCONTINUITY|PLAYLIST-TYPE|BYTERANGE)/.test(line)))
    return playlist;
  const header = lines.slice(0, first);
  const segments: string[][] = [];
  let group: string[] = [];
  for (const line of lines.slice(first)) {
    if (!line) continue;
    group.push(line);
    if (line.startsWith('#EXTINF:') || line.startsWith('#EXT-X-PROGRAM-DATE-TIME:')) continue;
    if (!line.endsWith('.ts') || !group.some((tag) => tag.startsWith('#EXTINF:'))) return playlist;
    segments.push(group);
    group = [];
  }
  if (group.length || segments.length < 3) return playlist;
  const target = Number(header.find((line) => line.startsWith('#EXT-X-TARGETDURATION:'))?.split(':')[1]);
  if (!target) return playlist;
  let duration = 0;
  let skip = segments.length;
  while (skip && (segments.length - skip < 4 || duration < target * 3)) {
    const entry = segments[--skip].find((line) => line.startsWith('#EXTINF:'))!;
    duration += parseFloat(entry.slice(8));
  }
  if (!Number.isFinite(duration)) return playlist;
  const sequence = header.findIndex((line) => line.startsWith('#EXT-X-MEDIA-SEQUENCE:'));
  const start = sequence < 0 ? 0 : Number(header[sequence].split(':')[1]);
  if (!Number.isSafeInteger(start + skip)) return playlist;
  header[sequence < 0 ? header.length : sequence] = '#EXT-X-MEDIA-SEQUENCE:' + (start + skip);
  if (duration > offset) header.push(`#EXT-X-START:TIME-OFFSET=-${offset}.0`);
  return [...header, ...segments.slice(skip).flat(), ''].join('\n');
}
