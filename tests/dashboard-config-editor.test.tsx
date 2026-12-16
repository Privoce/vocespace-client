import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { DashboardDrive } from '../apps/web/app/dashboard/components/DashboardDrive';
import { DEFAULT_VOCESPACE_CONFIG } from '@vocespace/domain/config';

const edit = vi.hoisted(() => vi.fn());
vi.mock('@/lib/api/conf', () => ({ editConfiguration: edit }));
vi.mock('@/lib/i18n/i18n', () => ({ useI18n: () => ({ t: (key: string) => key }) }));
vi.mock('@/lib/std/conf', () => import('@vocespace/domain/config'));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it.each(['confirm_modify', 'direct'])(
  'gates %s and keeps incomplete JSON until submit',
  async (action) => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
    vi.stubGlobal('matchMedia', () => ({
      matches: false,
      addListener() {},
      removeListener() {},
      addEventListener() {},
      removeEventListener() {},
    }));
    const style = window.getComputedStyle.bind(window);
    vi.spyOn(window, 'getComputedStyle').mockImplementation((el) => style(el));
    const saved = vi.fn();
    const config = { ...DEFAULT_VOCESPACE_CONFIG, hostToken: '********' };
    edit
      .mockResolvedValueOnce(new Response(null, { status: 403 }))
      .mockResolvedValueOnce(Response.json({ config, revision: 'rev' }))
      .mockResolvedValueOnce(Response.json({ success: true }));
    render(<DashboardDrive initialized onSaved={saved} onSubmit={vi.fn()} />);
    fireEvent.click(screen.getByText('dashboard.drive.' + action));
    const password = document.querySelector('input[type=password]')!;
    expect(edit).not.toHaveBeenCalled();
    for (const token of ['wrong', 'correct']) {
      fireEvent.change(password, { target: { value: token } });
      fireEvent.keyDown(password, { key: 'Enter', keyCode: 13, which: 13 });
      await waitFor(() => expect(edit).toHaveBeenCalledWith(token));
      if (token === 'wrong') expect(screen.queryByText('vocespace.conf.json')).toBeNull();
    }
    await screen.findByText('vocespace.conf.json');
    if (action === 'confirm_modify') {
      expect(screen.getByDisplayValue(config.livekit.url)).toBeTruthy();
      return;
    }
    const area = document.querySelector('textarea')!;
    fireEvent.change(area, { target: { value: '{' } });
    fireEvent.click(screen.getByText('dashboard.drive.save'));
    expect(area.value).toBe('{');
    expect(edit).toHaveBeenCalledTimes(2);
    const next = { ...config, serverUrl: 'new.invalid' };
    fireEvent.change(area, { target: { value: JSON.stringify(next) } });
    fireEvent.click(screen.getByText('dashboard.drive.save'));
    await waitFor(() => expect(saved).toHaveBeenCalledWith(false));
    expect(edit).toHaveBeenLastCalledWith('correct', { config: next, revision: 'rev' });
  },
);
