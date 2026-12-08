# VoceSpace meeting native lifecycle

Local Expo module, discovered by Expo autolinking under `apps/mobile/modules`. It belongs to the Mobile adapter; no server credentials or conference business state live here.

- Android: a non-exported, non-sticky foreground service keeps an ongoing conference audio notification and a partial wake lock. It starts while joining in the foreground using `mediaPlayback`. After explicit microphone permission, the service adds the `microphone` type before capture. It stops on leave, module teardown or task removal. It does not capture media itself.
- iOS: ReplayKit first-frame confirmation is received through the same Darwin notification mechanism as the broadcast extension. A pending local display track remains unpublished until confirmation. Cancellation, app-return without a started broadcast, extension stop, a 60-second timeout and meeting exit release the waiter. Once broadcast starts, foreground return does not cancel the wait for its first frame. Existing LiveKit AudioSession and the `audio` background mode keep conference audio active.

Native changes require prebuild and a new binary. Run `expo prebuild` from the Mobile workspace, install iOS pods, then compile both platforms. Do not hand-edit ignored generated iOS/Android projects. See `docs/mobile-permissions-background-2026-12-07.md` at the repository root for validation and device-only limits.
