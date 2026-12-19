// The minimum includes the title pill's two 16pt insets and its borders.
// Nepali labels need more room before any space is used for centering.
export function titleMargins(left, right, available, language) {
  const minimum = language === 'ne' ? 128 : 96;
  const balance = Math.min(Math.abs(left - right), Math.max(0, available - minimum));
  return left < right ? { marginLeft: balance } : { marginRight: balance };
}

// On web, stacked list pages have a Back button inside their scrolling
// content. Home has no inline Back, and the standalone Saved route can
// be pushed without the menu's stacked flag.
export function needsHeaderBack(platform, route) {
  if (route?.params?.stacked) return platform !== 'web' || route.name === 'S_home';
  return route?.name === 'Saved';
}
