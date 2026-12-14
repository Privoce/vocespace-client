import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, PanResponder, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { accountColors as c } from '../account/styles';
import { useI18n } from '../i18n';
import { PrimaryButton } from '../ui/controls';
import { SvgResource } from '../ui/SvgResource';

export function WelcomeScreen({ onOpen, onBrowse }: {
  onOpen: (mode: 'login' | 'register') => void;
  onBrowse: () => void;
}) {
  const { t } = useI18n();
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [expanded, setExpanded] = useState(false);
  const progress = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const animation = Animated.timing(progress, { toValue: expanded ? 1 : 0, duration: 240, useNativeDriver: false });
    animation.start();
    return () => animation.stop();
  }, [expanded, progress]);
  const gesture = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponderCapture: (_, { dx, dy }) => !expanded && dy < -10 && Math.abs(dy) > Math.abs(dx),
    onPanResponderGrant: () => setExpanded(true),
  }), [expanded]);
  const flow = (key: string) => t(`native_auth_flow.${key}`);
  const text = (key: string) => t(`native_account.${key}`);
  // RN window dimensions follow rotation/resizing, equivalent to the dynamic viewport.
  // Internal scrolling keeps every action reachable on short screens without exceeding 50%.
  const drawerHeight = progress.interpolate({
    inputRange: [0, 1], outputRange: [Math.min(360, height * 0.4), height * 0.5],
    extrapolate: 'clamp',
  });
  return (
    <View style={styles.screen}>
      <View style={styles.brand}>
        <View style={styles.logo} accessibilityLabel="VoceSpace">
          <SvgResource type="logo2" width="100%" height={64} />
        </View>
        <Text style={styles.tagline}>{text('brand_tagline')}</Text>
      </View>
      <Animated.View testID="welcome-drawer" {...gesture.panHandlers}
        style={[styles.drawer, { height: drawerHeight, maxHeight: height * 0.5 }]}>
        <ScrollView contentContainerStyle={[styles.drawerContent, { paddingBottom: Math.max(insets.bottom, 16) }]}>
          <Pressable accessibilityRole="button" accessibilityLabel={flow('expand_welcome')}
            accessibilityState={{ expanded }} onPress={() => setExpanded(true)} style={styles.heading}>
            <View style={styles.handle} />
            <Text style={styles.title}>{flow('welcome')}</Text>
            <Text style={styles.subtitle}>{flow('get_started')}</Text>
          </Pressable>
          <PrimaryButton style={styles.button} onPress={() => onOpen('login')}>{text('login')}</PrimaryButton>
          <PrimaryButton type="ghost" style={styles.secondary} onPress={() => onOpen('register')}>{text('register')}</PrimaryButton>
          <PrimaryButton type="ghost" style={styles.secondary} onPress={onBrowse}>{flow('join_meeting')}</PrimaryButton>
        </ScrollView>
      </Animated.View>
    </View>
  );
}
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#181819' },
  brand: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24, gap: 12, overflow: 'hidden' },
  logo: { width: 280, maxWidth: '100%', height: 64 },
  tagline: { color: c.text, fontSize: 16, textAlign: 'center' },
  drawer: { backgroundColor: c.panel, borderTopLeftRadius: 32, borderTopRightRadius: 32, overflow: 'hidden' },
  drawerContent: { paddingHorizontal: 20, gap: 12 },
  heading: { alignItems: 'center', paddingTop: 12, paddingBottom: 12, gap: 8 },
  handle: { width: 36, height: 4, borderRadius: 2, backgroundColor: c.muted, marginBottom: 8 },
  title: { color: c.text, fontSize: 20, fontWeight: '600', textAlign: 'center' },
  subtitle: { color: c.muted, fontSize: 15, textAlign: 'center' },
  button: { minHeight: 56, borderRadius: 28 },
  secondary: { minHeight: 56, borderRadius: 28, backgroundColor: '#303030', borderWidth: 0 },
});
