const { withAppDelegate, withInfoPlist } = require('expo/config-plugins');
const fs = require('node:fs');
const path = require('node:path');
const marker = '// VoceSpace scene lifecycle';

function migrateAppDelegate(source) {
  const scene = fs.readFileSync(path.join(__dirname, 'scene/SceneDelegate.swift'), 'utf8');
  if (source.includes(marker)) return source.slice(0, source.indexOf(marker)) + scene;
  const windowSetup = /#if os\(iOS\) \|\| os\(tvOS\)\s+window = UIWindow\(frame: UIScreen\.main\.bounds\)[\s\S]*?#endif/;
  if (!source.includes('var window: UIWindow?') || !windowSetup.test(source))
    throw new Error('Unsupported Expo AppDelegate template: review UIScene migration');
  return source
    .replace('var window: UIWindow?', 'var window: UIWindow?\n  var sceneLaunchOptions: [UIApplication.LaunchOptionsKey: Any]?')
    .replace(windowSetup, '    sceneLaunchOptions = launchOptions')
    + '\n' + scene;
}
module.exports = function withSceneLifecycle(config) {
  config = withInfoPlist(config, (mod) => {
    mod.modResults.UIApplicationSceneManifest = {
      UIApplicationSupportsMultipleScenes: false,
      UISceneConfigurations: {
        UIWindowSceneSessionRoleApplication: [{
          UISceneConfigurationName: 'Default Configuration',
          UISceneDelegateClassName: '$(PRODUCT_MODULE_NAME).VoceSpaceSceneDelegate',
        }],
      },
    };
    return mod;
  });
  return withAppDelegate(config, (mod) => {
    if (mod.modResults.language !== 'swift') throw new Error('UIScene requires Swift AppDelegate');
    mod.modResults.contents = migrateAppDelegate(mod.modResults.contents);
    return mod;
  });
};
module.exports.migrateAppDelegate = migrateAppDelegate;
