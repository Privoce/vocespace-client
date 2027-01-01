import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { bindPointerHover } from '../apps/web/components/Participant/pointer-hover';
import { TileWhiteboardOverlay } from '../apps/web/components/Participant/effect';

vi.mock('@/lib/i18n/i18n', () => ({ useI18n: () => ({ t: (key: string) => key }) }));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it('marks entry immediately and cancels pending moves on leave or unmount', () => {
  vi.useFakeTimers();
  const video = document.createElement('video');
  const move = vi.fn();
  const remove = vi.fn();
  const unbind = bindPointerHover(video, move, remove);
  fireEvent.mouseEnter(video);
  expect(move).toHaveBeenCalledTimes(1);
  fireEvent.mouseMove(video);
  fireEvent.mouseLeave(video);
  vi.advanceTimersByTime(500);
  expect(remove).toHaveBeenCalledTimes(1);
  expect(move).toHaveBeenCalledTimes(1);
  fireEvent.mouseEnter(video);
  fireEvent.mouseMove(video);
  unbind();
  vi.advanceTimersByTime(500);
  expect(move).toHaveBeenCalledTimes(2);
});

it('keeps shared strokes visible with a passive collapsed canvas', () => {
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
  const target = document.createElement('div');
  target.getBoundingClientRect = () => new DOMRect(0, 0, 400, 300);
  const { container } = render(
    <TileWhiteboardOverlay
      mappingTarget="avo"
      containerRef={{ current: target }}
      localParticipantId="me"
      localColor="#fff"
      handWritingByParticipant={{
        other: {
          undoneStrokes: [],
          strokes: [{
            id: 'line', tool: 'pen', color: '#abc', createdAt: 1,
            points: [{ x: 0, y: 0 }, { x: 1, y: 1 }],
          }],
        },
      }}
      onSave={vi.fn()}
    />,
  );
  const stroke = container.querySelector('path[stroke="#abc"]');
  expect(stroke).toBeTruthy();
  expect(stroke?.parentElement?.parentElement?.style.pointerEvents).toBe('none');
});
