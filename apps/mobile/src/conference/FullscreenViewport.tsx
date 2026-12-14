import { useState, type ReactNode } from 'react';
import { View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { fullscreenLayout } from '@vocespace/ui';
import { IconOutline } from '../ui/controls';
import { MeetingButton as Button, MeetingIcon as Icon } from '../ui/meeting';

export function FullscreenViewport({ landscape, rotateLabel, closeLabel, onClose, children }: {
  landscape?: boolean;
  rotateLabel: string;
  closeLabel: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const window = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [size, setSize] = useState<{ width: number; height: number }>();
  const [override, setOverride] = useState<boolean>();
  const viewport = size || window;
  const direction = override ?? landscape;
  const frame = fullscreenLayout(viewport.width, viewport.height, direction);
  return (
    <View style={{ flex: 1, backgroundColor: '#111' }} onLayout={(event) => {
      const { width, height } = event.nativeEvent.layout;
      setSize({ width, height });
    }}>
      <View style={{ position: 'absolute', width: frame.width, height: frame.height,
        left: (viewport.width - frame.width) / 2, top: (viewport.height - frame.height) / 2,
        transform: [{ rotate: frame.rotated ? '90deg' : '0deg' }],
        paddingHorizontal: frame.rotated ? Math.max(insets.top, insets.bottom, 16) : Math.max(insets.left, insets.right, 16),
        paddingTop: frame.rotated ? 16 : Math.max(insets.top, 16),
        paddingBottom: frame.rotated ? 16 : Math.max(insets.bottom, 16) }}>
        <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 8 }}>
          {landscape !== undefined && <Button appearance="icon" label={rotateLabel}
            onPress={() => setOverride(!direction)}>
            <IconOutline name="reload" size={22} color="#fff" />
          </Button>}
          <Button appearance="icon" label={closeLabel} onPress={onClose}><Icon name="fullscreenExit" /></Button>
        </View>
        {children}
      </View>
    </View>
  );
}
