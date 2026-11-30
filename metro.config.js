const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);
const getTransformOptions = config.transformer.getTransformOptions;

config.transformer.getTransformOptions = async (...args) => {
  const options = await getTransformOptions(...args);
  if (args[1]?.platform !== "android") return options;

  // Defer Android imports for Worklets 0.13; retain Expo's other transform options.
  return {
    ...options,
    transform: {
      ...options.transform,
      inlineRequires: true,
    },
  };
};

module.exports = config;
