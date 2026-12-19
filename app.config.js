// WordPress supplies the public client IDs. iOS must also register its
// callback URL at build time, before a sign-in can return to this app.
module.exports = ({ config }) => {
  const id = process.env.GOOGLE_IOS_CLIENT_ID?.trim();
  if (!id) return config;
  if (!/^\d+(?:-[a-z0-9]+)?\.apps\.googleusercontent\.com$/i.test(id)) {
    throw new Error('GOOGLE_IOS_CLIENT_ID must be a public iOS OAuth client ID.');
  }
  return {
    ...config,
    extra: { ...config.extra, googleIosClientId: id },
    plugins: [
      ...config.plugins,
      ['react-native-nitro-google-signin', { iosUrlScheme: id.split('.').reverse().join('.') }],
      './tools/googleIos.js',
    ],
  };
};
