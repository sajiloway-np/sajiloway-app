/**
 * SajiloWay – "Near me" / "Use my location" helper (1.9.55).
 * Loaded only when a visitor taps one of those buttons. The phone asks for permission; the position stays on
 * the phone: the nearest place is worked out here from the public list of places (same for every visitor).
 */
(function (W) {
  if (W.UMC_NEAR) return;
  var list = null;
  function places(url) {
    if (!list) list = fetch(url, { credentials: 'omit' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) { return (j && j.p) || []; });
    list.catch(function () { list = null; });
    return list;
  }
  /* resolves [lat, lng]; rejects with 'denied', 'off' (no location on this device / page) or 'fail' */
  function where() {
    return new Promise(function (ok, no) {
      if (!navigator.geolocation || W.isSecureContext === false) return no('off');
      navigator.geolocation.getCurrentPosition(function (p) { ok([p.coords.latitude, p.coords.longitude]); },
        function (e) { no(e && e.code === 1 ? 'denied' : 'fail'); },
        { enableHighAccuracy: false, timeout: 15000, maximumAge: 600000 });
    });
  }
  function km(a, b, c, d) {
    var r = Math.PI / 180, x = Math.sin((c - a) * r / 2), y = Math.sin((d - b) * r / 2);
    return 12742 * Math.asin(Math.sqrt(x * x + Math.cos(a * r) * Math.cos(c * r) * y * y));
  }
  function nepal(p) { return p[0] > 26.2 && p[0] < 30.6 && p[1] > 79.9 && p[1] < 88.4; }
  /* nearest place of the given levels ('c' city, 'a' area, 's' province, 'd' district) within max km */
  function nearest(ps, p, levels, max) {
    var best = null, bd = Infinity;
    ps.forEach(function (x) {
      if (levels.indexOf(x[2]) < 0) return;
      var k = km(p[0], p[1], x[4], x[5]);
      if (k < bd) { bd = k; best = x; }
    });
    return best && bd <= (max || 60) ? { id: best[0], slug: best[1], level: best[2], parent: best[3], km: bd } : null;
  }
  W.UMC_NEAR = { where: where, places: places, nearest: nearest, nepal: nepal, km: km };
})(window);
