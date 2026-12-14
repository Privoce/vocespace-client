import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { Creature } from '@vocespace/meeting-core';
import { ParticipantAvoPlaceholder } from '../apps/web/components/Participant/avo';
vi.mock('@livekit/components-react', () => ({ ParticipantPlaceholder: () => null }));
vi.mock('../apps/web/node_modules/p5', () => ({ default: class {
  remove() {}
  resizeCanvas() {}
  constructor(sketch: (value: unknown) => void) {
    const context = { setup: () => {}, createCanvas: () => ({ style() {} }), frameRate() {}, pixelDensity() {} };
    sketch(context);
    context.setup();
  }
} }));
afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });
it('pops once for a local click and once for a received reaction without broadcasting it again', async () => {
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
  const pop = vi.spyOn(Creature.prototype, 'pop');
  const publish = vi.fn();
  const props = { name: 'person', avo: { enabled: true, variant: 0, hue: 193, energy: 0.6, style: 'blob' as const }, interactive: true, onPop: publish };
  const view = render(<ParticipantAvoPlaceholder {...props} />);
  await act(async () => { await new Promise((resolve) => setTimeout(resolve, 20)); });
  fireEvent.click(view.container.firstElementChild!);
  expect(pop).toHaveBeenCalledOnce();
  expect(publish).toHaveBeenCalledOnce();
  view.rerender(<ParticipantAvoPlaceholder {...props} remotePopKey={1} />);
  expect(pop).toHaveBeenCalledTimes(2);
  expect(publish).toHaveBeenCalledOnce();
});
