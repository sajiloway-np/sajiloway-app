// Browser and Snack previews share this file. The installed app resolves
// googleSignIn.native.js, so the native SDK never enters a saved Snack.
export async function googleCredential(_google) {
  return { status: 'preview', idToken: null };
}
