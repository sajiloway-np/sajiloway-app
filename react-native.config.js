// Unconfigured iOS builds have no callback scheme or Google CocoaPods setup.
// Keep the SDK out of these builds, including builds made before ID setup.
module.exports = process.env.GOOGLE_IOS_CLIENT_ID?.trim() ? {} : {
  dependencies: {
    'react-native-nitro-google-signin': { platforms: { ios: null } },
  },
};
