import { leaveActionLabel } from '../conference/meetingLabels';
import { useI18n } from '../i18n';
import type { AccountModel } from '../account/hooks/useAccount';
import { MySpaces } from './meetings/MySpaces';
import type { LocalSettings } from '../settings/model';
import { ActivityIndicator, Text, View } from 'react-native';
import { RoomContext } from '@livekit/react-native';
import type { useSpaceBrowser } from '../conference/hooks/useSpaceBrowser';
import { ScreenSharePicker } from '../conference/ScreenSharePicker';
import type { useConference } from '../conference/hooks/useConference';
import { meetingFailure } from '../conference/meetingFailure';
import { SharedMeetingRoom } from '../conference/SharedMeetingRoom';
import { SpaceBrowser, type usePlazaPreview } from './SpaceBrowser';
import { PrimaryButton } from '../ui/controls';
import { colors, ui } from '../theme';
export function MeetingsScreen({
  section,
  plaza,
  browser,
  openPlaza,
  model,
  account,
  active,
  onPreferences,
  nickname,
  preferences,
  preferencesReady,
}: {
  plaza: ReturnType<typeof usePlazaPreview>;
  section: 'home' | 'meetings';
  browser: ReturnType<typeof useSpaceBrowser>;
  openPlaza: () => void;
  model: ReturnType<typeof useConference>;
  nickname: string;
  account: AccountModel;
  active: boolean;
  onPreferences: (patch: Partial<LocalSettings>) => void;
  preferences: LocalSettings;
  preferencesReady: boolean;
}) {
  const { t } = useI18n();
  const { state } = model;
  const busy = state.phase === 'joining' || state.phase === 'leaving';
  const connected = state.phase === 'joined' && state.room;
  if (connected)
    return (
      <RoomContext.Provider value={connected.raw}>
        <SharedMeetingRoom
          key={state.joined!.joinId}
          accountEmail={account.signedIn ? account.profile.email : undefined}
          conference={model}
          room={connected}
          onBrowse={async (direction) => {
            if (await browser.browse(direction)) openPlaza();
          }}
        />
        <ScreenSharePicker room={connected} />
      </RoomContext.Provider>
    );
  if (busy || model.hasPendingCleanup)
    return (
      <View style={ui.page}>
        {busy && <ActivityIndicator color={colors.accent} />}
        <Text style={ui.title}>{state.spaceName}</Text>
        {state.error != null && <Text style={ui.body}>{meetingFailure(state.error, t)}</Text>}
        <PrimaryButton disabled={state.phase === 'leaving'} onPress={() => void model.leave()}>
          {leaveActionLabel(t, state.phase)}
        </PrimaryButton>
      </View>
    );
  if (section === 'meetings')
    return (
      <MySpaces
        account={account}
        active={active}
        spaces={browser.spaces}
        model={model}
        disabled={!model.configured || !preferencesReady || !account.ready || account.busy}
        onJoin={(name, create) => {
          void model.join(name, nickname.trim() || t('native_settings.guest'), undefined, create, {
            source: 'my_spaces',
          });
        }}
      />
    );
  return (
    <SpaceBrowser
      browser={browser}
      active={active}
      busy={busy}
      plaza={plaza}
      preferences={preferences}
      onPreferences={onPreferences}
    />
  );
}
