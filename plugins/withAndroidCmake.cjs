const { withGradleProperties } = require("expo/config-plugins");

// SDK 58 otherwise allows 1024-character object paths. The SDK's Ninja can
// still hit Windows MAX_PATH; a 240-character limit makes CMake hash long paths.
// Keep this in prebuild so run:android gets the same fix without global changes.
module.exports = function withAndroidCmake(config) {
  return withGradleProperties(config, (result) => {
    for (const [key, value] of [
      ["android.cmakeVersion", "3.30.5"],
      ["expo.android.cmakeObjectPathMax", "240"],
    ]) {
      result.modResults = result.modResults.filter(
        (entry) => entry.type !== "property" || entry.key !== key,
      );
      result.modResults.push({ type: "property", key, value });
    }
    return result;
  });
};
