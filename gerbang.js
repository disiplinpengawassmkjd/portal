/* =====================================================================
 *  GERBANG PORTAL SMKJD -- dihos oleh portal (gerbang.js), dimuat oleh setiap sistem yang disambungkan
 *  Satu fail untuk semua sistem: kemas kini di sini sahaja. Sistem menyediakan CFG dan pemuat kecil
 *  (window.__GERBANG_CFG__); pemuat menyimpan salinan fail ini dalam peranti dan menjalankannya serta-merta
 *  pada pembukaan berikutnya, kemudian menyemak salinan baharu di latar belakang.
 *
 *  CFG (daripada sistem):
 *    token()    token sesi semasa ('' jika belum log masuk)
 *    view       pemilih skrin log masuk (disorok dengan kelas "hidden" selepas log masuk)
 *    form       pemilih borang log masuk
 *    sorok      pemilih lain yang disorok dalam mod TUTUP (cth. butang Google)
 *    ambilMod() Promise -> { mod, portalUrl } daripada pelayan sistem
 *
 *  Tugas:
 *  - Mod log masuk terus (BUKA / TUTUP / PENTADBIR). TUTUP: borang disorok, diganti butang ke portal.
 *    PENTADBIR: nota mod kecemasan. Mod disimpan dalam localStorage "portal_gerbang".
 *  - Kad makluman apabila sesi dibuka terus (bukan melalui portal).
 *  - Dalam bingkai portal, sesi tamat -> {portal:'tamat'} kepada portal.
 *  Interface untuk sistem: window.__portalGerbang__ = { semak(), mod(), url(), tandaSso(), semakKad() }
 * ===================================================================== */
(function () {
  var VERSI = 1;
  window.__pasangGerbangPortal__ = function (CFG) {
    var LSK = 'portal_gerbang';
      function baca() { try { return JSON.parse(localStorage.getItem(LSK) || 'null') || {}; } catch (e) { return {}; } }
      function simpan(o) { try { localStorage.setItem(LSK, JSON.stringify(o)); } catch (e) {} }
      var mp = /[#&]portal=([^&]+)/.exec(location.hash || '');
      if (mp) { try { var u0 = decodeURIComponent(mp[1]); if (/^https:\/\/[^\s"'<>]+$/.test(u0)) { var o0 = baca(); o0.url = u0; simpan(o0); } } catch (e) {} }
      function urlPortal() { var u = baca().url || ''; return /^https:\/\/[^\s"'<>]+$/.test(u) ? u : ''; }
      var panel = null;
      function lukis(mod) {
        var f = document.querySelector(CFG.form);
        if (!f || !f.parentNode) return;
        if (!panel) { panel = document.createElement('div'); panel.id = 'portal-gerbang'; f.parentNode.insertBefore(panel, f); }
        var tutup = mod === 'TUTUP', kec = mod === 'PENTADBIR', url = urlPortal();
        f.style.display = tutup ? 'none' : '';
        (CFG.sorok || []).forEach(function (s) { var e = document.querySelector(s); if (e) e.style.display = tutup ? 'none' : ''; });
        if (!tutup && !kec) { panel.innerHTML = ''; return; }
        panel.innerHTML = '<div style="border:1px solid #dfe3ea;border-radius:10px;padding:16px;margin:0 0 16px;text-align:left;background:#f8fafc;font-family:inherit">' +
          '<div style="font-weight:700;color:#1a2233;font-size:15px;margin-bottom:4px">' + (tutup ? 'Log masuk melalui Portal SMKJD' : 'Mod kecemasan') + '</div>' +
          '<div style="font-size:13.5px;color:#5b6577;line-height:1.55">' + (tutup ? 'Sistem ini dibuka melalui Portal SMKJD. Log masuk sekali di portal untuk membuka semua sistem sekolah anda.'
            : 'Buat sementara, log masuk terus hanya untuk pentadbir sistem. Pengguna lain sila gunakan Portal SMKJD.') + '</div>' +
          (url ? '<a href="' + url + '" target="_top" style="display:inline-block;margin-top:12px;background:#16305f;color:#fff;padding:10px 16px;border-radius:8px;font-weight:600;font-size:14px;text-decoration:none">Buka Portal SMKJD</a>' : '') + '</div>';
      }
      function semak() {
        var o = baca();
        if (o.mod) lukis(o.mod);
        try {
          Promise.resolve(CFG.ambilMod()).then(function (r) {
            if (!r || !r.mod) return;
            var o2 = baca(); o2.mod = r.mod; if (r.portalUrl) o2.url = r.portalUrl; simpan(o2); lukis(r.mod);
          }).catch(function () {});
        } catch (e) {}
      }
      var dlmBingkai = window.parent && window.parent !== window;
      /* ---- Kad makluman: sesi ini dibuka terus, bukan melalui Portal SMKJD ----
       * Dipaparkan selepas log masuk jika sistem ini sudah disambungkan ke portal (alamat portal diketahui),
       * sesi semasa tidak dibuka melalui portal, dan halaman tidak berada dalam bingkai portal. Boleh ditutup
       * (tidak dipaparkan lagi bagi sesi itu). */
      function tagSesi() { var t = ''; try { t = String(CFG.token() || ''); } catch (e) {} return t ? t.slice(-12) : ''; }
      function tandaSso() { var tg = tagSesi(); if (!tg) return; var o = baca(); o.sso = tg; simpan(o); buangKad(); }
      function buangKad() { var k = document.getElementById('portal-kad'); if (k && k.parentNode) k.parentNode.removeChild(k); }
      function semakKad() {
        buangKad();
        if (dlmBingkai) return;
        var v = document.querySelector(CFG.view); if (!v || !v.classList.contains('hidden')) return;   // belum log masuk
        if (window.__PORTAL_MASUK__) { tandaSso(); return; }
        var tg = tagSesi(), o = baca(), url = urlPortal();
        if (!tg || !url || o.sso === tg || o.mod === 'TUTUP') return;
        try { if (sessionStorage.getItem('portal_kad_tutup') === tg) return; } catch (e) {}
        var kec = o.mod === 'PENTADBIR';
        var k = document.createElement('div');
        k.id = 'portal-kad'; k.setAttribute('role', 'status'); k.setAttribute('aria-live', 'polite');
        k.setAttribute('style', 'position:fixed;right:16px;bottom:16px;z-index:9980;max-width:380px;width:calc(100% - 32px);box-sizing:border-box;background:#fff;color:#1a2233;' +
          'border:1px solid #dfe3ea;border-left:4px solid #c99a2e;border-radius:12px;padding:16px 16px 14px;box-shadow:0 12px 32px rgba(16,32,64,.18);font:14px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif;text-align:left');
        k.innerHTML = '<div style="font-weight:700;font-size:15px;margin:0 22px 4px 0">' + (kec ? 'Mod kecemasan aktif' : 'Anda log masuk terus ke sistem ini') + '</div>' +
          '<div style="color:#5b6577;font-size:13.5px">' + (kec
            ? 'Anda masuk terus sebagai pentadbir sistem semasa mod kecemasan. Apabila Portal SMKJD pulih, tukar semula log masuk terus kepada Portal sahaja.'
            : 'Gunakan Portal SMKJD untuk log masuk sekali bagi semua sistem sekolah, dengan perlindungan tambahan seperti pengesahan 2 langkah.') + '</div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><a id="portal-kad-buka" href="' + url + '" style="background:#16305f;color:#fff;padding:8px 14px;border-radius:8px;font-weight:600;font-size:13.5px;text-decoration:none">Buka Portal SMKJD</a>' +
          '<button type="button" id="portal-kad-tutup" style="background:#fff;color:#1a2233;border:1px solid #cfd5df;padding:7px 14px;border-radius:8px;font-weight:600;font-size:13.5px;cursor:pointer">Tutup</button></div>' +
          '<button type="button" id="portal-kad-x" aria-label="Tutup makluman" style="position:absolute;top:8px;right:8px;width:28px;height:28px;border:0;background:none;color:#8a93a3;font-size:20px;line-height:1;cursor:pointer">&times;</button>';
        var tutup = function () { try { sessionStorage.setItem('portal_kad_tutup', tg); } catch (e) {} buangKad(); };
        document.body.appendChild(k);
        document.getElementById('portal-kad-tutup').onclick = tutup; document.getElementById('portal-kad-x').onclick = tutup;
      }
      var G = { versi: VERSI, semak: semak, mod: function () { return baca().mod || ''; }, url: urlPortal, tandaSso: tandaSso, semakKad: semakKad };
      window.__portalGerbang__ = G;
      // panggilan yang dibuat sebelum gerbang ini dimuatkan (dipegang oleh pemuat dalam sistem)
      (window.__GERBANG_GILIRAN__ || []).splice(0).forEach(function (x) { try { G[x[0]].apply(null, x[1]); } catch (e) {} });
      function pantau() {
        var v = document.querySelector(CFG.view);
        if (!v) { setTimeout(pantau, 300); return; }
        var nampak = !v.classList.contains('hidden');
        new MutationObserver(function () {
          var n = !v.classList.contains('hidden');
          if (!n && nampak) setTimeout(semakKad, 2500);
          if (n && !nampak) {
            buangKad();
            semak();
            if (dlmBingkai && window.__PORTAL_MASUK__) { window.__PORTAL_MASUK__ = false; try { window.parent.postMessage({ portal: 'tamat' }, '*'); } catch (e) {} }
          }
          nampak = n;
        }).observe(v, { attributes: true, attributeFilter: ['class'] });
        if (nampak) semak(); else setTimeout(semakKad, 3000);
      }
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', pantau); else pantau();
  };
  var C = window.__GERBANG_CFG__, G0 = window.__portalGerbang__;
  if (C && (!G0 || G0.sementara)) window.__pasangGerbangPortal__(C);
})();
