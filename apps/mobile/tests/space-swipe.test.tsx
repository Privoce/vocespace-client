import { act, cleanup, fireEvent, render, renderHook } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { useState } from 'react';
import { SpaceBrowser, usePlazaPreview } from '../src/screens/SpaceBrowser';

const mock = vi.hoisted(() => ({
  list: {} as any,
  preview: vi.fn(),
  retry: vi.fn(),
  refresh: vi.fn(),
  cancel: vi.fn(),
}));
vi.mock('../src/i18n', () => ({ useI18n: () => ({ t: (key: string) => key }) }));
vi.mock('../src/conference/hooks/useSpacePreview', () => ({
  useSpacePreview: (options: unknown) => {
    mock.preview(options);
    return {
      state: { phase: 'loading', space: 'A' },
      availability: 'ready',
      cancel: mock.cancel,
      retry: mock.retry,
    };
  },
}));
vi.mock('../src/ui/controls', () => ({ IconOutline: () => null, PrimaryButton: () => null }));
vi.mock('../src/ui/SvgResource', () => ({ SvgResource: () => null }));
vi.mock('../src/screens/meetings/styles', () => ({ palette: {} }));
vi.mock('expo-video', () => ({ VideoView: ({ contentFit }: any) => <div data-testid="video" data-fit={contentFit} /> }));
vi.mock('react-native-svg', () => ({
  default: () => null,
  Defs: () => null,
  LinearGradient: () => null,
  Stop: () => null,
  Rect: () => null,
}));
vi.mock('react-native', () => ({
  StyleSheet: { create: (styles: unknown) => styles },
  ActivityIndicator: () => null,
  Text: ({ children }: any) => <span>{children}</span>,
  View: ({ children, onLayout }: any) => (
    <div
      onClick={onLayout ? () => onLayout({ nativeEvent: { layout: { height: 500 } } }) : undefined}
      data-testid={onLayout ? 'layout' : undefined}
    >
      {children}
    </div>
  ),
  Pressable: ({ onPress, accessibilityLabel }: any) => (
    <button aria-label={accessibilityLabel} onClick={onPress} />
  ),
  FlatList: (props: any) => {
    mock.list = props;
    return props.data.map((item: any, index: number) => (
      <div key={item.name}>{props.renderItem({ item, index })}</div>
    ));
  },
}));

function Plaza({ error = false }: { error?: boolean }) {
  const [index, setIndex] = useState(0);
  const browser = {
    spaces: [{ name: 'A' }, { name: 'B' }, { name: 'C' }],
    index,
    setIndex,
    error,
    refresh: mock.refresh,
  };
  const plaza = usePlazaPreview({
    browser: browser as any, active: true, visible: true, preferences: {} as any,
    model: {} as any, nickname: 'guest',
  });
  return (
    <SpaceBrowser
      browser={browser as any}
      active
      plaza={plaza}
      preferences={{} as any}
      onPreferences={vi.fn()}
      busy={false}
    />
  );
}
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});
const scroll = (y: number) => ({ nativeEvent: { contentOffset: { y } } });

it('settles on the last visible card without momentum end, then refreshes its preview', () => {
  vi.useFakeTimers();
  const view = render(<Plaza />);
  fireEvent.click(view.getByTestId('layout'));
  act(() => mock.list.onScrollBeginDrag());
  act(() => {
    mock.list.onScrollEndDrag(scroll(220));
    mock.list.onMomentumScrollBegin(scroll(260));
    vi.advanceTimersByTime(110);
    mock.list.onScroll(scroll(875));
    vi.advanceTimersByTime(100);
  });
  expect(mock.preview).toHaveBeenLastCalledWith(
    expect.objectContaining({ active: true, dragging: true, space: 'A' }),
  );
  act(() => vi.advanceTimersByTime(70));
  expect(mock.preview).toHaveBeenLastCalledWith(
    expect.objectContaining({ active: true, space: 'C' }),
  );
  fireEvent.click(view.getAllByLabelText('native_navigation.refresh')[2]);
  expect(mock.refresh).toHaveBeenCalledOnce();
  expect(mock.retry).toHaveBeenCalledOnce();
});

it('keeps a bounced page active and chooses the next preload from the last settled direction', () => {
  vi.useFakeTimers();
  const view = render(<Plaza />);
  fireEvent.click(view.getByTestId('layout'));
  for (const y of [0, 1000, 500]) {
    act(() => mock.list.onScrollBeginDrag());
    act(() => {
      mock.list.onScrollEndDrag(scroll(y + 40));
      mock.list.onMomentumScrollEnd(scroll(y));
    });
    expect(mock.preview).toHaveBeenLastCalledWith(
      expect.objectContaining({
        active: true,
        dragging: false,
        space: y === 0 ? 'A' : y === 500 ? 'B' : 'C',
        adjacent: y === 500 ? 'A' : 'B',
      }),
    );
  }
  expect(mock.cancel).not.toHaveBeenCalled();
});

it('fills the selected card without a top error or retry row over visible spaces', () => {
  const view = render(<Plaza error />);
  fireEvent.click(view.getByTestId('layout'));
  expect(view.getByTestId('video').getAttribute('data-fit')).toBe('cover');
  expect(view.queryByText('native_navigation.error')).toBeNull();
  expect(view.queryByText('native_settings.retry')).toBeNull();
  expect(view.getAllByLabelText('native_navigation.refresh')).toHaveLength(3);
});

it('warms a guest landing on meetings once and retains the current stream on later tab changes', () => {
  const view = renderHook(
    (visible: boolean) => usePlazaPreview({
      browser: { index: 0, spaces: [{ name: 'A' }] } as any,
      active: true, visible, model: {} as any, preferences: {} as any, nickname: 'guest',
    }),
    { initialProps: false },
  );
  expect(mock.preview).toHaveBeenLastCalledWith(
    expect.objectContaining({ space: 'A', warmOnly: true, hidden: false }),
  );
  view.rerender(true);
  expect(mock.preview).toHaveBeenLastCalledWith(
    expect.objectContaining({ warmOnly: false, hidden: false }),
  );
  view.rerender(false);
  expect(mock.preview).toHaveBeenLastCalledWith(
    expect.objectContaining({ warmOnly: false, hidden: true }),
  );
});
