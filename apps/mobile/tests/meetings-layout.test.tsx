import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { MeetingsScreen } from '../src/screens/MeetingsScreen';

vi.mock('react-native', () => ({
  View: 'div', Text: 'span', Pressable: 'button', ActivityIndicator: 'progress',
  ScrollView: ({ children }: any) => <div>{children}</div>,
  RefreshControl: () => null,
}));
vi.mock('@livekit/react-native', () => ({ RoomContext: {} }));
vi.mock('../src/conference/SharedMeetingRoom', () => ({}));
vi.mock('../src/conference/ScreenSharePicker', () => ({}));
vi.mock('../src/conference/meetingFailure', () => ({}));
vi.mock('../src/theme', () => ({}));
vi.mock('../src/i18n', () => ({ useI18n: () => ({ t: (key: string) => key }) }));
vi.mock('../src/ui/controls', () => ({ IconOutline: () => null, PrimaryButton: () => null }));
vi.mock('../src/screens/meetings/styles', () => ({ palette: {}, meetingTabStyles: {} }));
vi.mock('../src/screens/meetings/hooks/useMySpaces', () => ({
  useMySpaces: () => ({ rooms: [], loading: false }),
}));
vi.mock('../src/screens/SpaceBrowser', () => ({
  SpaceBrowser: () => <button>preview</button>,
}));
vi.mock('../src/screens/ManualJoin', () => ({
  ManualJoin: ({ onJoin, disabled }: any) => (
    <button disabled={disabled} onClick={() => onJoin('demo')}>manual</button>
  ),
}));

afterEach(cleanup);

it('shows the plaza on home and the manual entry below personal rooms on meetings', () => {
  const join = vi.fn();
  const props = {
    active: true, browser: { spaces: [] }, nickname: 'guest', preferencesReady: true,
    model: { state: { phase: 'idle' }, configured: true, join },
    account: { ready: true, signedIn: false, busy: false },
  } as any;
  const view = render(<MeetingsScreen {...props} section="home" />);
  expect(view.queryByText('manual')).toBeNull();
  expect(view.getByText('preview')).toBeTruthy();
  view.rerender(<MeetingsScreen {...props} section="meetings" />);
  expect(view.queryByText('preview')).toBeNull();
  expect(view.queryByText('meeting_tab.create_heading')).toBeNull();
  expect(view.queryByText('CREATE A SPACE')).toBeNull();
  expect(view.queryByText('meeting_tab.choose')).toBeNull();
  fireEvent.click(view.getByText('manual'));
  expect(join).toHaveBeenCalledWith('demo', 'guest', undefined, true, { source: 'my_spaces' });
});
