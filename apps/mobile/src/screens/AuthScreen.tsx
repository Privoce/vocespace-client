import { WelcomeScreen } from './WelcomeScreen';
import Checkbox from '@ant-design/react-native/lib/checkbox';
import * as React from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLegalNavigation } from '../legal/hooks/useLegalNavigation';
import { SvgResource } from '../ui/SvgResource';
import { CodeInput } from '../account/CodeInput';
import { useAuthForm } from '../account/hooks/useAuthForm';
import type { AccountModel } from '../account/hooks/useAccount';
import { accountColors as c, accountStyles as s } from '../account/styles';
import { useI18n } from '../i18n';
import { IconOutline, Input, PrimaryButton } from '../ui/controls';

export function AuthScreen({ account, onBrowse }: { account: AccountModel; onBrowse: () => void }) {
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const openLegal = useLegalNavigation();
  const m = useAuthForm(account, () => new Promise<boolean>((resolve) => {
    Alert.alert(t('legal.consent_title'), t('legal.consent_message'), [
      { text: t('common.cancel'), style: 'cancel', onPress: () => resolve(false) },
      { text: t('common.confirm'), onPress: () => resolve(true) },
    ], { cancelable: true, onDismiss: () => resolve(false) });
  }));
  const busy = account.busy || m.confirming;
  const [visible, setVisible] = React.useState(false);
  const text = (key: string) => t(`native_account.${key}`);
  const auth = (key: string) => t(`account_auth.${key}`);
  const flow = (key: string) => t(`native_auth_flow.${key}`);
  const register = account.screen === 'register';
  const verification = register && m.registrationStep === 'code';
  const reset = account.screen === 'reset';
  const recovery = reset || account.screen === 'forgot';
  const open = (mode: Parameters<AccountModel['open']>[0]) => { setVisible(false); m.open(mode); };
  const legal = (
    <View style={styles.legal}>
      <Checkbox checked={m.accepted} disabled={busy}
        onChange={(event) => m.setAccepted(event.target.checked)}
        accessibilityLabel={t('legal.accept_label')} />
      <Text style={styles.terms}>
        {t('legal.accept_prefix')}{' '}
        <Text accessibilityRole="link" onPress={() => openLegal('terms')} style={s.link}>{t('legal.terms')}</Text>
        {' '}{text('and')}{' '}
        <Text accessibilityRole="link" onPress={() => openLegal('privacy')} style={s.link}>{t('legal.privacy')}</Text>
      </Text>
    </View>
  );
  if (account.screen === 'welcome') return <WelcomeScreen onOpen={open} onBrowse={onBrowse} />;
  const title = verification || reset ? flow('verify_email') :
    recovery ? auth('reset_password') : text(register ? 'register' : 'login');
  return (
    <View style={s.screen}>
      <View style={styles.nav}>
        <Pressable accessibilityRole="button" accessibilityLabel={flow('back')} disabled={busy} style={styles.navSide}
          onPress={() => verification ? m.editRegistration() : reset ? m.editRecovery() : open(recovery ? 'login' : 'welcome')}>
          <IconOutline name="left" size={24} color={c.accent} />
        </Pressable>
        <Text accessibilityRole="header" style={styles.navTitle}>{title}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel={flow('more')} disabled={busy}
          style={styles.navSide} onPress={() => Alert.alert(flow('more'), undefined, [
            { text: t('legal.terms'), onPress: () => openLegal('terms') },
            { text: t('legal.privacy'), onPress: () => openLegal('privacy') },
            { text: t('common.cancel'), style: 'cancel' },
          ])}>
          <IconOutline name="ellipsis" size={24} color={c.accent} />
        </Pressable>
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.page, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        <Text style={styles.section}>{verification || reset ? flow('verify_email') : flow('email_heading')}</Text>
        {verification || reset ? (
          <View style={styles.codeCard}>
            <Text style={s.text}>{m.email.trim()}</Text>
            <Text style={s.muted}>{reset ? flow('reset_verify_hint') : auth('registration_code_hint')}</Text>
            <CodeInput value={m.code} onChange={m.setCode} label={auth('code_label')} disabled={busy} />
          </View>
        ) : (
          <View style={[styles.inputCard, { borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }]}>
            <Input accessibilityLabel={text('email')} placeholder="user@example.com"
              prefix={<Text style={styles.fieldLabel}>{text('email')}</Text>}
              value={m.email} onChangeText={m.setEmail} keyboardType="email-address"
              autoCapitalize="none" autoCorrect={false} textContentType="username"
              editable={!busy} style={styles.input} />
          </View>
        )}
        {!verification && !reset && (
          <View style={[styles.inputCard, styles.passwordCard]}>
            <Input accessibilityLabel={recovery ? auth('new_password') : text('password')}
              placeholder={flow('required')}
              prefix={<Text style={styles.fieldLabel}>{recovery ? flow('new_password_label') : text('password')}</Text>}
              value={m.password} onChangeText={m.setPassword} secureTextEntry={!visible}
              autoCapitalize="none" autoCorrect={false} textContentType={register || recovery ? 'newPassword' : 'password'}
              editable={!busy && !(register && m.registrationSent)} style={styles.input}
              suffix={<Pressable accessibilityRole="button"
                accessibilityLabel={auth(visible ? 'hide_password' : 'show_password')} onPress={() => setVisible(!visible)}>
                <IconOutline name={visible ? 'eye-invisible' : 'eye'} size={20} color={c.muted} />
              </Pressable>}
              onSubmitEditing={() => { void m.submit(); }} />
          </View>
        )}
        {account.screen === 'forgot' && <Text style={s.muted}>{flow('reset_details_hint')}</Text>}
        {(m.invalid || account.error) && <Text accessibilityRole="alert" style={styles.error}>{t(m.invalid || account.error!)}</Text>}
        {account.message && <Text accessibilityRole="alert" style={s.link}>{t(account.message)}</Text>}
        <PrimaryButton loading={busy} disabled={busy || !account.ready} style={styles.primary}
          onPress={() => { void m.submit(); }}>
          {verification ? flow('finish_registration') : reset ? flow('finish_reset') :
            recovery ? auth('reset_password') : text(register ? 'register' : 'login')}
        </PrimaryButton>
        {(verification || reset) && <PrimaryButton type="ghost" style={styles.primary}
          disabled={busy || m.seconds > 0} onPress={() => { void m.sendCode(); }}>
          {auth('resend_code')}{m.seconds > 0 ? ` (${m.seconds}s)` : ''}
        </PrimaryButton>}
        {!register && !recovery && <Pressable accessibilityRole="button" disabled={busy} onPress={() => open('forgot')}>
          <Text style={s.link}>{text('forgot')}</Text>
        </Pressable>}
        {recovery ? <Pressable accessibilityRole="button" disabled={busy} onPress={() => reset ? m.editRecovery() : open('login')}>
          <Text style={s.link}>{auth(reset ? 'change_email' : 'back_login')}</Text>
        </Pressable> : !verification && <>
          <Text style={[styles.section, { marginTop: 28 }]}>{flow('other_methods')}</Text>
          <PrimaryButton type="ghost" disabled={busy} style={{ ...styles.primary, ...styles.darkButton }}
            onPress={() => Alert.alert(flow('google'), text('not_connected'))}>
            <View style={styles.googleContent}>
              <SvgResource type="google" svgSize={22} />
              <Text style={styles.googleText}>{flow('google')}</Text>
            </View>
          </PrimaryButton>
          <PrimaryButton type="ghost" disabled={busy} style={{ ...styles.primary, ...styles.darkButton }}
            onPress={() => open(register ? 'login' : 'register')}>
            {flow(register ? 'have_account' : 'create_account')}
          </PrimaryButton>
        </>}
        <View style={styles.spacer} />
        {!recovery && legal}
      </ScrollView>
    </View>
  );
}
const styles = StyleSheet.create({
  nav: { minHeight: 48, flexDirection: 'row', alignItems: 'center', borderBottomWidth: StyleSheet.hairlineWidth, borderColor: c.line, backgroundColor: c.panel },
  navSide: { minWidth: 64, minHeight: 44, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center' },
  navTitle: { flex: 1, textAlign: 'center', color: c.text, fontSize: 17, fontWeight: '600' },
  page: { flexGrow: 1, paddingHorizontal: 16, paddingTop: 20, gap: 12 },
  section: { color: c.muted, fontSize: 12, letterSpacing: 0.5 },
  inputCard: { backgroundColor: c.panel, borderRadius: 12, overflow: 'hidden' },
  passwordCard: { marginTop: -12, borderTopWidth: StyleSheet.hairlineWidth, borderColor: c.line, borderTopLeftRadius: 0, borderTopRightRadius: 0 },
  input: { minHeight: 56, backgroundColor: c.panel, borderWidth: 0, paddingHorizontal: 16, borderRadius: 0 },
  fieldLabel: { color: c.text, fontSize: 15, minWidth: 72, marginRight: 12 },
  primary: { minHeight: 48, borderRadius: 24, marginTop: 4 },
  darkButton: { backgroundColor: c.panel, borderWidth: 0 },
  googleContent: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12 },
  googleText: { color: c.text, fontSize: 18 },
  codeCard: { backgroundColor: c.panel, padding: 16, borderRadius: 12, gap: 16 },
  spacer: { flex: 1, minHeight: 32 },
  legal: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', alignSelf: 'center', maxWidth: '100%', gap: 6 },
  terms: { flexShrink: 1, fontSize: 12, color: c.muted, lineHeight: 22, textAlign: 'center' },
  error: { color: '#FF6B82', fontSize: 13 },
});
