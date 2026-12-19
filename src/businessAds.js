// Website assets/frontend/listings.js uses 8 grid rows or 10 list rows
// per visual page. App requests still fetch 20 listings at a time. Using
// total instead of items.length keeps inserted banners still as pages load.
export function listingRows(items, cols, total, banners) {
  const result = [];
  const per = cols === 1 ? 10 : cols * 8;
  const count = Math.max(items.length, Number(total) || 0);
  for (let i = 0; i < items.length; i += cols) {
    result.push({ k: 'row-' + cols + '-' + i, ads: items.slice(i, i + cols) });
    if (!banners) continue;
    const start = i - i % per;
    const rows = Math.ceil(Math.min(per, count - start) / cols);
    if (1 + (i - start) / cols === Math.max(1, Math.floor(rows / 2))) {
      result.push({ k: 'banner-' + cols + '-' + start, banner: true });
    }
  }
  return result;
}

// "Off" disables autoplay only. Manual swipes and the paging dots remain available.
export function rotationMs(placement) {
  if (placement?.fx === 'off' || !(placement?.items?.length > 1)) return 0;
  return Math.min(120, Math.max(2, Number(placement.interval) || 7)) * 1000;
}

export function featuredCount(home) {
  if (home?.featured === false || home?.featured === 0) return 0;
  return Math.max(1, Math.min(60, Number(home?.featured_max) || 8));
}

// As on the website, inspect the first nine to find up to eight other listings.
export function otherFeatured(items, current) {
  return (items || []).slice(0, 9).filter(ad => String(ad.id) !== String(current)).slice(0, 8);
}
