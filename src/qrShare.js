// Only share the public listing permalink. Never include a preview session,
// internal query parameters, the seller's contact data or a tracking fragment.
export function listingShare(ad) {
  if (!ad?.url) return null;
  try {
    const parsed = new URL(ad.url, 'https://sajiloway.com');
    if (!['https://sajiloway.com', 'https://www.sajiloway.com'].includes(parsed.origin) ||
      !/^\/ad\/[^/]+\/?$/.test(parsed.pathname)) return null;
    const url = parsed.origin + parsed.pathname;
    const title = String(ad.title || ad.t || 'SajiloWay').trim();
    const price = ad.price?.value ? [ad.price.value, ad.price.suffix].filter(Boolean).join(' ') : ad.p;
    const text = price ? title + ' – ' + price : title;
    const message = encodeURIComponent(text + ' ' + url);
    return {
      url, title, text,
      whatsapp: 'https://wa.me/?text=' + message,
      viber: 'viber://forward?text=' + message,
      facebook: 'https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(url),
      email: 'mailto:?subject=' + encodeURIComponent(title) + '&body=' + encodeURIComponent(text + '\n\n' + url),
    };
  } catch {
    return null;
  }
}

// Render horizontal module runs in one path. A four-module white border
// keeps the code scannable against either theme. No remote QR service.
export function listingQrSvg(url) {
  try {
    const cells = require('toqr').toQR(url, 0); // Medium error correction
    const width = Math.sqrt(cells.length);
    const size = width + 8;
    let path = '';
    for (let y = 0; y < width; y++) {
      for (let x = 0; x < width;) {
        if (!cells[y * width + x]) { x++; continue; }
        const start = x;
        while (x < width && cells[y * width + x]) x++;
        path += 'M' + (start + 4) + ' ' + (y + 4) + 'H' + (x + 4) + 'v1H' + (start + 4) + 'Z';
      }
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${size * 12}" height="${size * 12}" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges"><rect width="${size}" height="${size}" fill="#fff"/><path d="${path}" fill="#141414"/></svg>`;
  } catch {
    // An exceptionally long address can still be shared or copied.
    return '';
  }
}
