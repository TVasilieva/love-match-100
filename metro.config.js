const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

const updatesStub = path.resolve(__dirname, 'src/updates/expoInAppUpdates.stub.ts');
const useNativePlayUpdates = process.env.EXPO_UPDATES_NATIVE === '1';

const defaultResolveRequest = config.resolver.resolveRequest;

config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === 'expo-in-app-updates' && !useNativePlayUpdates) {
    return { type: 'sourceFile', filePath: updatesStub };
  }
  if (typeof defaultResolveRequest === 'function') {
    return defaultResolveRequest(context, moduleName, platform);
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;