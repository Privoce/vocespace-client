import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
const state = vi.hoisted(() => ({ pan: {} as any }));
vi.mock('react-native', () => ({
  Platform: { OS: 'ios' }, StyleSheet: { create: (value: unknown) => value },
  View: ({ children }: any) => <div>{children}</div>,
  Text: ({ children }: any) => <span>{children}</span>,
  KeyboardAvoidingView: ({ children }: any) => <div>{children}</div>,
  ScrollView: ({ children, scrollEnabled, bounces }: any) => <div data-testid="scroll" data-enabled={scrollEnabled} data-bounces={bounces}>{children}</div>,
  PanResponder: { create: (handlers: unknown) => { state.pan = handlers; return { panHandlers: {} }; } },
}));
vi.mock('../../../packages/ui/src/meeting/usePhoneMeeting', () => ({ usePhoneMeeting: () => ({
  layout: { pages: 2, page: 0, tiles: [] }, size: {}, viewport: { height: 800 }, measure() {}, setPage() {},
}) }));
vi.mock('../../../packages/ui/src/meeting/MeetingLayoutControls', () => ({ MeetingLayoutSwitch: () => null }));
import { PhoneMeeting } from '../../../packages/ui/src/meeting/PhoneMeeting';
afterEach(cleanup);
it('blocks native scroll, bounce and page capture while drawing and restores them afterwards', () => {
  const props = { name: 'Room', status: '', tiles: [], controls: null, labels: {} as any,
    Button: () => null, renderVideo: () => null };
  const view = render(<PhoneMeeting {...props} interactionLocked />);
  expect(screen.getByTestId('scroll').dataset.enabled).toBe('false');
  expect(screen.getByTestId('scroll').dataset.bounces).toBe('false');
  const event = { nativeEvent: { pageX: 100, pageY: 1 } };
  const gesture = { dx: 50, dy: 1, numberActiveTouches: 1 };
  expect(state.pan.onMoveShouldSetPanResponderCapture(event, gesture)).toBe(false);
  view.rerender(<PhoneMeeting {...props} interactionLocked={false} />);
  expect(screen.getByTestId('scroll').dataset.enabled).toBe('true');
  expect(state.pan.onMoveShouldSetPanResponderCapture(event, gesture)).toBe(true);
});
