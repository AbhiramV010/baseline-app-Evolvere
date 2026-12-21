// Expo config plugin (runs during `expo prebuild`, edits android/build.gradle).
//
// Why: on Windows, react-native-reanimated and react-native-worklets (both pulled in by
// Expo Router) compile C++ files whose build paths go past 260 characters. The ninja
// bundled with Android's default CMake (3.22.1) can't create those folders, so the
// build fails with "ninja: error: mkdir(...): No such file or directory".
// CMake 3.31.6 bundles ninja 1.12.1, which supports long paths (Windows long paths must
// be enabled, which they are by default on recent Windows 11).
//
// What: on Windows only, and only if CMake 3.31.6 is installed in the Android SDK
// (Android Studio > SDK Manager > SDK Tools > CMake 3.31.6), every Android module
// builds its native code with CMake 3.31.6. Otherwise nothing changes.

const { withProjectBuildGradle } = require('expo/config-plugins');

const CMAKE_VERSION = '3.31.6';
const MARKER = '// [withWindowsLongPathCMake]';

const SNIPPET = `
${MARKER} Windows: build native code with a CMake whose ninja supports long paths.
def longPathCmakeSdkDir = {
  def props = new Properties()
  def localProps = rootProject.file('local.properties')
  if (localProps.exists()) localProps.withInputStream { props.load(it) }
  return props.getProperty('sdk.dir') ?: System.getenv('ANDROID_HOME') ?: System.getenv('ANDROID_SDK_ROOT') ?: "\${System.getenv('LOCALAPPDATA')}/Android/Sdk"
}()
if (System.getProperty('os.name').toLowerCase().contains('windows') &&
    new File(longPathCmakeSdkDir, 'cmake/${CMAKE_VERSION}/bin/cmake.exe').exists()) {
  subprojects { p ->
    // Libraries compile their own C++; the app module compiles the autolinked codegen C++.
    ['com.android.library', 'com.android.application'].each { pluginId ->
      p.plugins.withId(pluginId) {
        p.android.externalNativeBuild.cmake.version = '${CMAKE_VERSION}'
      }
    }
  }
}
`;

module.exports = function withWindowsLongPathCMake(config) {
  return withProjectBuildGradle(config, (cfg) => {
    const contents = cfg.modResults.contents;
    if (cfg.modResults.language !== 'groovy' || contents.includes(MARKER)) return cfg;
    // Must run before the React Native root-project plugin is applied: that plugin makes
    // :app evaluate immediately, after which the CMake version can no longer be changed.
    const anchor = contents.search(/^apply plugin: ["'](expo-root-project|com\.facebook\.react\.rootproject)["']/m);
    cfg.modResults.contents =
      anchor === -1 ? contents + SNIPPET : contents.slice(0, anchor) + SNIPPET.trimStart() + '\n' + contents.slice(anchor);
    return cfg;
  });
};
