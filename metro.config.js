const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// The AWS SDK declares its React Native overrides against its ES module build.
// Without "module" here, Metro picks the Node build, which cannot be bundled.
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (/^@(aws-sdk|smithy)\//.test(moduleName)) {
    return context.resolveRequest(
      { ...context, mainFields: ['react-native', 'module', 'browser', 'main'] },
      moduleName,
      platform
    );
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
