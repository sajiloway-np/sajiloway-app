import Constants from 'expo-constants';
import { isRunningInExpoGo } from 'expo';
import { Platform } from 'react-native';

const clientId = /^\d+(?:-[a-z0-9]+)?\.apps\.googleusercontent\.com$/i;

export async function googleCredential(google) {
  // A local Expo Go session also resolves .native.js. Never load the SDK there.
  if (isRunningInExpoGo()) return { status: 'preview' };
  const ios = Platform.OS === 'ios';
  const nativeId = ios ? google?.ios : google?.android;
  if (!google?.enabled || !clientId.test(google.web) || !clientId.test(nativeId) ||
      nativeId === google.web || (ios && nativeId !== Constants.expoConfig?.extra?.googleIosClientId)) {
    return { status: 'unconfigured' };
  }
  // Android validates the package and signing certificate against its OAuth
  // registration. Both platforms use the Web ID as the server audience.
  const { GoogleOneTapSignIn } = require('react-native-nitro-google-signin');
  GoogleOneTapSignIn.configure(ios ? { webClientId: google.web, iosClientId: nativeId } : { webClientId: google.web });
  if (!ios) await GoogleOneTapSignIn.checkPlayServices();
  const result = await GoogleOneTapSignIn.presentExplicitSignIn();
  if (result.type === 'cancelled') return { status: 'cancelled' };
  if (result.type !== 'success' || !result.data?.idToken) return { status: 'failed' };
  return { status: 'success', idToken: result.data.idToken };
}
