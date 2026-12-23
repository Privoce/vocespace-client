import { ActivityIndicator, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import type { useConference } from '../../conference/hooks/useConference';
import type { NativeSpaceSummary } from '@vocespace/contracts';
import type { AccountModel } from '../../account/hooks/useAccount';
import { IconOutline, PrimaryButton } from '../../ui/controls';
import { useI18n } from '../../i18n';
import { useMySpaces } from './hooks/useMySpaces';
import { ManualJoin } from '../ManualJoin';
import { meetingTabStyles as s, palette as c } from './styles';
export function MySpaces({
  account,
  active,
  spaces,
  disabled,
  onJoin,
  model,
}: {
  account: AccountModel;
  active: boolean;
  spaces: NativeSpaceSummary[];
  disabled: boolean;
  onJoin: (name: string, create: boolean) => void;
  model: ReturnType<typeof useConference>;
}) {
  const { t } = useI18n();
  const text = (key: string) => t(`meeting_tab.${key}`);
  const my = useMySpaces(account, active);
  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      style={s.screen}
      contentContainerStyle={s.page}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl refreshing={my.loading} onRefresh={my.refresh} tintColor={c.accent} />
      }
    >
      <View style={[s.row, { justifyContent: 'space-between', paddingVertical: 4 }]}>
        <View style={{ flex: 1, gap: 8 }}>
          <Text style={s.eyebrow}>MAKE ROOM FOR YOUR PEOPLE</Text>
          <Text style={s.title}>
            {text('headline')}
            <Text style={{ color: c.accent }}>。</Text>
          </Text>
          <Text style={s.body}>{text('subtitle')}</Text>
        </View>
        <View
          style={{
            width: 76,
            height: 76,
            borderRadius: 23,
            backgroundColor: c.card,
            borderWidth: 1,
            borderColor: c.border,
            alignItems: 'center',
            justifyContent: 'center',
            transform: [{ rotate: '-8deg' }],
          }}
        >
          <IconOutline name="team" size={36} color="#67BBCB" />
          <View
            style={{
              position: 'absolute',
              right: -7,
              top: -6,
              width: 6,
              height: 6,
              borderRadius: 3,
              backgroundColor: c.accent,
            }}
          />
        </View>
      </View>
      <View style={[s.row, { justifyContent: 'space-between' }]}>
        <View style={s.row}>
          <Text style={s.section}>{text('rooms')}</Text>
          <Text style={s.count}>{String(my.rooms.length).padStart(2, '0')}</Text>
        </View>
        <Text style={[s.body, { fontSize: 9 }]}>{text('reserved')}</Text>
      </View>
      <View style={{ gap: 10 }}>
        {!account.signedIn && (
          <View style={{ gap: 12 }}>
            <Text style={s.body}>{text('sign_in_hint')}</Text>
            <PrimaryButton type="ghost" onPress={() => account.open('login')}>
              {t('native_account.login')}
            </PrimaryButton>
          </View>
        )}
        {my.loading && !my.rooms.length && <ActivityIndicator color={c.accent} />}
        {my.error && (
          <Pressable onPress={my.refresh} accessibilityRole="button" style={{ minHeight: 44 }}>
            <Text style={s.body}>{text('rooms_error')}</Text>
          </Pressable>
        )}
        {account.signedIn && !my.loading && !my.error && !my.rooms.length && (
          <Text style={s.body}>{text('empty')}</Text>
        )}
        {my.rooms.map((room) => {
          const live = spaces.find((space) => space.name === room.spaceName);
          return (
            <View key={room.id} style={s.room}>
              <View style={s.roomIcon}>
                <IconOutline
                  name={room.kind === 'class' ? 'read' : 'team'}
                  size={24}
                  color={c.green}
                />
              </View>
              <View style={{ flex: 1, gap: 6 }}>
                <Text numberOfLines={1} style={{ color: c.text, fontSize: 14, fontWeight: '500' }}>
                  {room.name}
                </Text>
                <Text style={[s.body, { fontSize: 10 }]}>
                  {live ? `${live.participantCount} ${text('online')}` : text('waiting')}
                  {room.spaceName === account.profile.username ? `  ·  ${text('primary')}` : ''}
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${text('enter')} ${room.name}`}
                disabled={disabled || !room.spaceName}
                style={[s.enter, (disabled || !room.spaceName) && { opacity: 0.4 }]}
                onPress={() =>
                  room.spaceName &&
                  onJoin(room.spaceName, room.spaceName === account.profile.username)
                }
              >
                <Text style={s.enterText}>{text('enter')}</Text>
                <IconOutline name="arrow-right" size={13} color="#73DDEE" />
              </Pressable>
            </View>
          );
        })}
      </View>
      <View style={s.divider} />
      <ManualJoin model={model} disabled={disabled} onJoin={(name) => onJoin(name, true)} />
    </ScrollView>
  );
}
