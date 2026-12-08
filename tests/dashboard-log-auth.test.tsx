import React from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
const fixture = vi.hoisted(() => ({ request: vi.fn() }));
vi.mock('@/lib/api/client', () => ({ apiFetch: fixture.request }));
vi.mock('@/lib/std', () => ({ connect_endpoint: (path: string) => path }));
vi.mock('@/lib/i18n/i18n', () => ({ useI18n: () => ({ t: (key: string) => key }) }));
vi.mock('antd', () => ({
  Card: ({ title, extra, children }: any) => <section>{title}{extra}{children}</section>,
  Space: ({ children }: any) => <div>{children}</div>,
  Button: ({ children, onClick, disabled }: any) =>
    <button onClick={onClick} disabled={disabled}>{children}</button>,
  Input: { Password: ({ value, onChange, ...props }: any) =>
    <input type="password" value={value} onChange={onChange} {...props} /> },
  Alert: ({ message }: any) => <div role="alert">{message}</div>,
  Badge: () => null,
  Tag: ({ children }: any) => <span>{children}</span>,
  Table: ({ dataSource }: any) => <div>{dataSource.map((r: any) => r.roomName).join(',')}</div>,
}));
import { DashboardLog } from '@/app/dashboard/components/DashboardLog';
import { clearHostCredential, saveHostCredential } from '@/lib/api/host-credential';

const verify = vi.fn(async (token: string) => { saveHostCredential(token); return true; });
beforeEach(() => {
  localStorage.clear();
  clearHostCredential();
  fixture.request.mockImplementation(async (url: string) => {
    if (url.includes('heartbeatLog=')) return Response.json({ logs: [
      { id: '1', timestamp: 1, message: 'heartbeat fixture', type: 'info' },
    ] });
    if (url.includes('cleanupRecords=')) return Response.json({ records: [
      { id: '1', timestamp: 1, roomName: 'fixture-room', userCount: 0, strategy: 'ghost_room' },
    ], total: 1 });
    return Response.json({ success: true });
  });
});
afterEach(() => { cleanup(); clearHostCredential(); });

it('reads records without a token and asks for verification only when clearing', async () => {
  render(<DashboardLog onVerify={verify} />);
  await screen.findByText('heartbeat fixture');
  expect(screen.queryByLabelText('dashboard.conf.placeholder')).toBeNull();
  expect(fixture.request).toHaveBeenCalledTimes(2);
  for (const [, options] of fixture.request.mock.calls) expect(options.headers).toBeUndefined();
  fireEvent.click(screen.getAllByText('dashboard.log.clear')[0]);
  await screen.findByLabelText('dashboard.conf.placeholder');
  expect(fixture.request).toHaveBeenCalledTimes(2);
  fixture.request.mockClear();
  fireEvent.change(screen.getByLabelText('dashboard.conf.placeholder'), {
    target: { value: 'fixture-admin' },
  });
  fireEvent.click(screen.getByText('dashboard.conf.verify'));
  await waitFor(() => expect(screen.queryByLabelText('dashboard.conf.placeholder')).toBeNull());
  expect(screen.getByText('fixture-room')).toBeTruthy();
  for (const button of screen.getAllByText('dashboard.log.clear')) fireEvent.click(button);
  await waitFor(() => expect(fixture.request).toHaveBeenCalledTimes(2));
  for (const [url, options] of fixture.request.mock.calls) {
    expect(url).not.toContain('fixture-admin');
    expect(options.headers['x-vocespace-host-token']).toBe('fixture-admin');
  }
});

it('keeps records visible when an administrator credential is rejected during a clear', async () => {
  saveHostCredential('fixture-admin');
  render(<DashboardLog onVerify={verify} />);
  await screen.findByText('heartbeat fixture');
  fixture.request.mockImplementation(async () =>
    Response.json({ code: 'ADMIN_REQUIRED' }, { status: 403 }));
  fireEvent.click(screen.getAllByText('dashboard.log.clear')[0]);
  await screen.findByText('dashboard.log.admin_required');
  expect(screen.getByText('heartbeat fixture')).toBeTruthy();
  expect(screen.getByText('fixture-room')).toBeTruthy();
});

it('does not send a manual clear after the cached credential expires', async () => {
  saveHostCredential('fixture-admin');
  render(<DashboardLog onVerify={verify} />);
  await screen.findByText('heartbeat fixture');
  fixture.request.mockClear();
  localStorage.setItem('vocespace_host_token_verified', JSON.stringify({
    token: 'fixture-admin', at: Date.now() - 3600_001,
  }));
  fireEvent.click(screen.getAllByText('dashboard.log.clear')[0]);
  await screen.findByText('dashboard.log.admin_required');
  expect(fixture.request).not.toHaveBeenCalled();
});

it('reports server failures and allows refresh without discarding a valid credential', async () => {
  saveHostCredential('fixture-admin');
  fixture.request.mockImplementation(async () => new Response(null, { status: 503 }));
  render(<DashboardLog onVerify={verify} />);
  await screen.findByRole('alert');
  expect(screen.queryByText('dashboard.log.admin_required')).toBeNull();
  fixture.request.mockImplementation(async () => Response.json({ logs: [], records: [], total: 0 }));
  await act(async () => {
    for (const button of screen.getAllByText('dashboard.log.refresh')) fireEvent.click(button);
  });
  await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
});

it('warns about old worker logs even after a successful refresh and clears only for a new log', async () => {
  render(<DashboardLog onVerify={verify} />);
  await screen.findByText(/dashboard.log.stale/);
  fireEvent.click(screen.getAllByText('dashboard.log.refresh').at(-1)!);
  await waitFor(() => expect(fixture.request.mock.calls.length).toBeGreaterThan(2));
  expect(screen.getByText(/dashboard.log.stale/)).toBeTruthy();
  fixture.request.mockImplementation(async () => Response.json({ logs: [
    { id: 'new', timestamp: Date.now(), message: 'new worker run', type: 'info' },
  ] }));
  fireEvent.click(screen.getAllByText('dashboard.log.refresh').at(-1)!);
  await screen.findByText('new worker run');
  expect(screen.queryByText(/dashboard.log.stale/)).toBeNull();
});
