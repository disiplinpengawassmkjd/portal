/* Portal SMKJD — Service Worker
 *
 * FAIL INI TIDAK PERLU DIUBAH apabila index.html dikemas kini: halaman sentiasa diambil terus daripada
 * pelayan dahulu, jadi versi baharu dipaparkan pada pembukaan seterusnya.
 *  - index.html : rangkaian dahulu (had 4 saat), salinan tersimpan jika luar talian atau rangkaian terlalu perlahan.
 *  - logo, gambar latar, ikon, manifest : salinan tersimpan dipaparkan serta-merta dan dikemas kini di latar belakang.
 *  - Huruf (Google Fonts) & pustaka kod QR : disimpan sekali dan digunakan semula.
 *  - Panggilan ke Google Apps Script (log masuk, menu, tiket) TIDAK PERNAH disimpan.
 *  - Notifikasi: klik membuka (atau memfokus) tab portal; menyokong pautan (data.url), mesej daripada halaman
 *    dan notifikasi tolak, jadi jenis notifikasi baharu tidak memerlukan perubahan fail ini.
 *  - Fail lain (CSS, gambar, ikon baharu) dikendalikan secara umum; tiada senarai versi untuk dikemas kini.
 */
const CACHE = 'portal-smkjd';
const HALAMAN = './index.html';
const ASET = ['./', HALAMAN, './manifest.json', './logo.png', './latar.jpg', './favicon.png', './ikon-192.png', './ikon-512.png'];
const LUAR_SIMPAN = /^https:\/\/(fonts\.googleapis\.com|fonts\.gstatic\.com|cdnjs\.cloudflare\.com\/ajax\/libs\/qrcodejs\/)/;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(ASET.map(u => fetch(u, { cache: 'no-store' }).then(r => r.ok ? c.put(u, r) : null).catch(() => null)))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim()));
});

function halaman(req) {
  const net = fetch(req, { cache: 'no-store' }).then(r => { if (r.ok) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(HALAMAN, cp)); } return r; });
  return new Promise(selesai => {
    let siap = false;
    const guna = r => { if (!siap && r) { siap = true; selesai(r); } };
    const pemasa = setTimeout(() => caches.match(HALAMAN).then(guna), 4000);
    net.then(r => { clearTimeout(pemasa); if (r.ok) guna(r); else caches.match(HALAMAN).then(c => guna(c || r)); })
      .catch(() => { clearTimeout(pemasa); caches.match(HALAMAN).then(c => guna(c || new Response(
        '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Luar talian</title><p style="font-family:system-ui;padding:24px">Tiada sambungan internet. Sambung ke internet dan muat semula halaman.</p>',
        { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } }))); });
  });
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (/(^|\.)script\.google(usercontent)?\.com$/.test(url.hostname)) return;
  const sendiri = url.origin === self.location.origin;
  if (req.mode === 'navigate' || (sendiri && /\/(index\.html)?$/.test(url.pathname))) { e.respondWith(halaman(req)); return; }
  if (!sendiri) {
    if (!LUAR_SIMPAN.test(req.url)) return;
    e.respondWith(caches.match(req).then(c => c || fetch(req).then(r => { if (r && (r.ok || r.type === 'opaque')) { const cp = r.clone(); caches.open(CACHE).then(x => x.put(req, cp)); } return r; })));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(c => {
    const net = fetch(req, { cache: 'no-cache' }).then(r => { if (r && r.ok) { const cp = r.clone(); caches.open(CACHE).then(x => x.put(req, cp)); } return r; }).catch(() => c || Response.error());
    if (c) { e.waitUntil(net.catch(() => {})); return c; }
    return net;
  }));
});

/* ---------- Notifikasi (umum: tidak perlu diubah untuk jenis notifikasi baharu) ----------
 * Halaman boleh menghantar { jenis:'notif', tajuk, isi, tag, url } melalui postMessage, atau memanggil
 * registration.showNotification(..., { data:{ url } }). Klik membuka url itu dalam tab portal. */
function bukaPortal(url) {
  const sasaran = new URL(url || './', self.registration.scope).href;
  return self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(L => {
    const ada = L.find(c => c.url.startsWith(self.registration.scope));
    if (ada) return ada.focus().then(c => (sasaran !== self.registration.scope && c.navigate ? c.navigate(sasaran) : c)).catch(() => ada.focus());
    return self.clients.openWindow(sasaran);
  });
}
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(bukaPortal(e.notification.data && e.notification.data.url));
});
self.addEventListener('message', e => {
  const d = e.data || {};
  if (d.jenis === 'kemaskini') self.skipWaiting();
  else if (d.jenis === 'notif' && d.tajuk) e.waitUntil(self.registration.showNotification(String(d.tajuk), {
    body: String(d.isi || ''), icon: d.ikon || 'ikon-192.png', badge: 'favicon.png', tag: d.tag || 'portal', data: { url: d.url || '' } }));
});
/* Sedia untuk notifikasi tolak pada masa depan: muatan JSON { tajuk, isi, tag, url }. */
self.addEventListener('push', e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) { d = { tajuk: 'Portal SMKJD', isi: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(String(d.tajuk || 'Portal SMKJD'), {
    body: String(d.isi || ''), icon: 'ikon-192.png', badge: 'favicon.png', tag: d.tag || 'portal', data: { url: d.url || '' } }));
});
