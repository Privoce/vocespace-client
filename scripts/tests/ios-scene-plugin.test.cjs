const { test } = require('node:test');
const assert = require('node:assert/strict');
const { migrateAppDelegate } = require('../../apps/mobile/plugins/withSceneLifecycle.cjs');
const source = `import Expo
class AppDelegate: ExpoAppDelegate {
  var window: UIWindow?
  func launch() {
#if os(iOS) || os(tvOS)
    window = UIWindow(frame: UIScreen.main.bounds)
    factory.startReactNative(withModuleName: "main", in: window, launchOptions: launchOptions)
#endif
    return super.application(application, didFinishLaunchingWithOptions: launchOptions)
  }
}`;
test('moves launch into a scene and remains stable across repeated prebuilds', () => {
  const migrated = migrateAppDelegate(source);
  assert.equal(migrateAppDelegate(migrated), migrated);
  assert.equal((migrated.match(/factory.startReactNative/g) || []).length, 1);
  assert.ok(migrated.includes('UIWindow(windowScene: windowScene)'));
  assert.ok(!migrated.includes('UIScreen.main.bounds'));
  assert.ok(migrated.includes('return super.application'));
});
test('refreshes the generated scene source rather than keeping a stale implementation', () => {
  const old = migrateAppDelegate(source).replace('existing.makeKeyAndVisible()', 'oldImplementation()');
  assert.equal(migrateAppDelegate(old), migrateAppDelegate(source));
});
test('fails on an unknown scaffold instead of silently exporting a crash-prone app', () => {
  assert.throws(() => migrateAppDelegate('class AppDelegate {}'), /Unsupported Expo/);
});
