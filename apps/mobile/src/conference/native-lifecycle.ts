import { requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';

interface MeetingNativeModule {
  startAudio(microphone: boolean, title: string, text: string): Promise<void>;
  stopAudio(): Promise<void>;
  prepareScreenBroadcast(): Promise<void>;
  waitForScreenBroadcast(): Promise<boolean>;
  cancelScreenBroadcast(): Promise<void>;
}
const native = requireOptionalNativeModule<MeetingNativeModule>('VoceSpaceMeeting');
function required() {
  if (!native) throw new Error('MEETING_NATIVE_MODULE_REQUIRED');
  return native;
}
export const meetingLifecycle = {
  startAudio: (microphone: boolean, text: string) => required().startAudio(microphone, 'VoceSpace', text),
  stopAudio: () => native?.stopAudio() ?? Promise.resolve(),
  prepareScreen: () => Platform.OS === 'ios' ? required().prepareScreenBroadcast() : Promise.resolve(),
  confirmScreen: () => Platform.OS === 'ios' ? required().waitForScreenBroadcast() : Promise.resolve(true),
  cancelScreen: () => Platform.OS === 'ios' ? native?.cancelScreenBroadcast() ?? Promise.resolve() : Promise.resolve(),
};
