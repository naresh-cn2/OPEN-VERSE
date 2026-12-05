const path = require('path');
const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');
const { withNativeWind } = require("nativewind/metro");

const defaultConfig = getDefaultConfig(__dirname);
const { assetExts, sourceExts } = defaultConfig.resolver;

// Root of the OPEN-VERSE monorepo (two levels up from mobile/)
const MONOREPO_ROOT = path.resolve(__dirname, '..', '..');

const configOptions = {
  resolver: {
    assetExts: assetExts.filter(ext => ext !== 'svg'),
    sourceExts: [...sourceExts, 'svg'],
    // Allow importing from the root account/ folder and other shared code
    // outside the mobile/ package boundary.
    watchFolders: [MONOREPO_ROOT],
    nodeModulesPaths: [
      path.resolve(__dirname, 'node_modules'),
      path.resolve(MONOREPO_ROOT, 'node_modules'),
    ],
    extraNodeModules: {
      // Ensure the account/ folder can be imported as a module path
      // from anywhere in the mobile app.
      account: path.resolve(MONOREPO_ROOT, 'account'),
    },
  },
  transformer: {
    babelTransformerPath: require.resolve(
      'react-native-svg-transformer/react-native',
    ),
    getTransformOptions: async () => ({
      transform: {
        experimentalImportSupport: false,
        inlineRequires: true,
      },
    }),
    enableBabelRuntime: true,
  },
};

const config = mergeConfig(getDefaultConfig(__dirname), configOptions);
const wrappedConfig = withNativeWind(config, { input: './global.css' });
module.exports = {
  ...wrappedConfig,
  resolver: {
    ...wrappedConfig.resolver,
    extraNodeModules: {
      ...(wrappedConfig.resolver?.extraNodeModules || {}),
      account: path.resolve(MONOREPO_ROOT, 'account'),
      '@dr.pogodin/react-native-fs': path.resolve(__dirname, 'src/utils/rnfs-stub'),
    },
  },
};
