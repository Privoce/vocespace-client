import { useEffect } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
const native = vi.hoisted(() => ({ layout: undefined as any }));
vi.mock('react-native', () => ({
  useWindowDimensions: () => ({ width: 390, height: 844 }),
  View: ({ children, style, onLayout }: any) => {
    if (onLayout) native.layout = onLayout;
    return <div data-testid={style.transform ? 'frame' : undefined} data-angle={style.transform?.[0].rotate} data-width={style.width} data-height={style.height}>{children}</div>;
  },
}));
vi.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 44, bottom: 34, left: 0, right: 0 }) }));
vi.mock('@vocespace/ui', async () => ({ ...(await import('../../../packages/meeting-core/src/fullscreen')) }));
vi.mock('../src/ui/controls', () => ({ IconOutline: () => null }));
vi.mock('../src/ui/meeting', () => ({ MeetingIcon: () => null,
  MeetingButton: ({ label, children, onPress }: any) => <button aria-label={label} onClick={onPress}>{children}</button>,
}));
import { FullscreenViewport } from '../src/conference/FullscreenViewport';
afterEach(cleanup);
it('automatically shows a wide share sideways and toggles repeatedly without remounting its video', () => {
  const mount = vi.fn(), unmount = vi.fn(), close = vi.fn();
  function Video() { useEffect(() => { mount(); return unmount; }, []); return <div data-testid="video" />; }
  render(<FullscreenViewport landscape rotateLabel="Rotate" closeLabel="Close" onClose={close}><Video /></FullscreenViewport>);
  const frame = screen.getByTestId('frame');
  expect(frame.dataset.angle).toBe('90deg');
  expect(frame.dataset.width).toBe('844');
  const video = screen.getByTestId('video');
  fireEvent.click(screen.getByRole('button', { name: 'Rotate' }));
  expect(frame.dataset.angle).toBe('0deg');
  expect(frame.dataset.width).toBe('390');
  fireEvent.click(screen.getByRole('button', { name: 'Rotate' }));
  expect(frame.dataset.angle).toBe('90deg');
  expect(screen.getByTestId('video')).toBe(video);
  expect(mount).toHaveBeenCalledOnce();
  expect(unmount).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Close' }));
  expect(close).toHaveBeenCalledOnce();
});
