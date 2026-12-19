// Expo SDK 58 forwards both cold and warm scene URLs to AppDelegate. The
// Google plugin registers the URL scheme, but does not handle the callback.
const { withAppDelegate } = require('expo/config-plugins');

module.exports = config => withAppDelegate(config, mod => {
  const file = mod.modResults;
  if (file.contents.includes('GIDSignIn.sharedInstance.handle(url)')) return mod;
  const declaration = /class AppDelegate:\s*ExpoAppDelegate[^{]*\{/;
  if (file.language !== 'swift' || !declaration.test(file.contents)) {
    throw new Error('Check Google callback forwarding for this Expo AppDelegate template.');
  }
  file.contents = `#if canImport(GoogleSignIn)
import GoogleSignIn
#endif
` + file.contents.replace(declaration, `$&
  #if canImport(GoogleSignIn)
  public override func application(
    _ app: UIApplication, open url: URL, options: [UIApplication.OpenURLOptionsKey: Any] = [:]
  ) -> Bool {
    if GIDSignIn.sharedInstance.handle(url) { return true }
    return super.application(app, open: url, options: options)
  }
  #endif
`);
  return mod;
});
