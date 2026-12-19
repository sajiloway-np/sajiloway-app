// Keep the two changes in the same state update queue. A password manager can
// send them in either order before React has rendered the first one.
export function updateField(previous, key, text, nativeSignIn, now) {
  if (previous[key] === text) return previous;
  const bulk = nativeSignIn && !previous[key] && text.trim().length > 1;
  return { ...previous, [key]: text, filled: bulk ? { ...previous.filled, [key]: now } : null };
}

export function pairedFill(filled) {
  return filled?.login != null && filled.password != null && Math.abs(filled.login - filled.password) <= 250;
}
