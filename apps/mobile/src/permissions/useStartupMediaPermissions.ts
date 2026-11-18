import { useEffect } from 'react';
import { AppState, Platform } from 'react-native';
import { permissions } from '@livekit/react-native-webrtc';
import { systemInteraction } from '../ui/system-interaction';
import { createStartupMediaPermissions } from './startup-media';

const requestStartupPermissions = createStartupMediaPermissions(permissions);

export function useStartupMediaPermissions() {
  useEffect(() => {
    if (Platform.OS !== 'ios' && Platform.OS !== 'android') return;
    let started = false;
    const start = () => {
      if (started || AppState.currentState !== 'active') return;
      started = true;
      void systemInteraction.run(requestStartupPermissions);
    };
    const subscription = AppState.addEventListener('change', start);
    start();
    return () => subscription.remove();
  }, []);
}
