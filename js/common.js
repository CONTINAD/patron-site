/* Patron shared code: data, Maps-link parsing, map tiles, coin badge, receipt.
   Preview build. Nothing here launches a token, moves money or talks to Google. */
(function () {
  'use strict';

  // ---------- formatting ----------
  const usd = (n, d = 2) => '$' + Number(n).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  const usdShort = (n) => {
    if (n >= 1e6) return '$' + (n / 1e6).toFixed(2) + 'M';
    if (n >= 1e3) return '$' + (n / 1e3).toFixed(1) + 'K';
    return '$' + Math.round(n);
  };
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const icon = (name, cls = '') => `<svg class="ic ${cls}" aria-hidden="true"><use href="assets/icons.svg#i-${name}"></use></svg>`;

  // ---------- ticker + initials ----------
  function tickerFor(name) {
    const words = String(name).toUpperCase().replace(/['’]/g, '').replace(/&/g, ' ').split(/[^A-Z0-9]+/).filter(Boolean)
      .filter((w) => !['THE', 'AND', 'OF', 'CO', 'LTD', 'LLC', 'INC'].includes(w));
    if (!words.length) return 'SHOP';
    let t = words[0];
    if (t.length < 3 && words[1]) t += words[1];
    return t.slice(0, 6);
  }
  function initialsFor(name) {
    const w = String(name).replace(/['’]/g, '').split(/\s+/).filter((x) => /^[A-Za-z0-9]/.test(x) && !/^(the|and|of|&)$/i.test(x));
    return ((w[0] || 'S')[0] + (w[1] ? w[1][0] : '')).toUpperCase();
  }

  // Enamel sign badge: the coin's logo, drawn from the shop’s initials.
  function badgeSVG(name, size = 64) {
    const ini = esc(initialsFor(name));
    const fs = ini.length > 1 ? 24 : 30;
    return `<svg class="badge" width="${size}" height="${size}" viewBox="0 0 64 64" role="img" aria-label="${esc(name)} coin logo">
      <circle cx="32" cy="33.5" r="30" fill="var(--gold-deep)"/>
      <circle cx="32" cy="31" r="30" fill="var(--gold)"/>
      <circle cx="32" cy="31" r="24.5" fill="none" stroke="var(--gold-deep)" stroke-width="1.6" opacity=".55"/>
      <text x="32" y="${31 + fs * 0.36}" text-anchor="middle" font-family="Bricolage Grotesque, sans-serif" font-weight="800" font-size="${fs}" fill="var(--ink)">${ini}</text>
    </svg>`;
  }

  // ---------- preview board data (made up, shown under the Preview badge) ----------
  const SHOPS = [
    { name: "Rosa’s Tacos", ticker: 'ROSAS', kind: 'Taco truck', city: 'Austin', lat: 30.2626, lng: -97.7262, mcap: 412800, fees: 3184.22, claimed: true, age: '6d' },
    { name: 'Sunny Side Diner', ticker: 'SUNNY', kind: 'Diner', city: 'Nashville', lat: 36.1627, lng: -86.7816, mcap: 352600, fees: 2471.5, claimed: false, age: '5d' },
    { name: 'Fade Room Barbers', ticker: 'FADE', kind: 'Barber', city: 'Leeds', lat: 53.7997, lng: -1.5492, mcap: 268100, fees: 1902.4, claimed: true, age: '4d' },
    { name: 'Nonna Pia Pizzeria', ticker: 'NONNA', kind: 'Pizzeria', city: 'Brooklyn', lat: 40.6782, lng: -73.9442, mcap: 198450, fees: 1411.07, claimed: false, age: '3d' },
    { name: 'Iron Hall Gym', ticker: 'IRON', kind: 'Gym', city: 'Melbourne', lat: -37.7986, lng: 144.9784, mcap: 156900, fees: 1088.6, claimed: false, age: '5d' },
    { name: 'Kettle Black Coffee', ticker: 'KETTLE', kind: 'Café', city: 'Dublin', lat: 53.3438, lng: -6.2672, mcap: 121300, fees: 845.19, claimed: true, age: '2d' },
    { name: 'Little Owl Bakery', ticker: 'OWL', kind: 'Bakery', city: 'Portland', lat: 45.5231, lng: -122.6765, mcap: 88420, fees: 610.35, claimed: false, age: '1d' },
    { name: 'Pho Corner', ticker: 'PHO', kind: 'Restaurant', city: 'Houston', lat: 29.7059, lng: -95.5502, mcap: 64200, fees: 402.8, claimed: false, age: '19h' },
    { name: 'Lucky Spoke Bikes', ticker: 'SPOKE', kind: 'Bike repair', city: 'Amsterdam', lat: 52.3676, lng: 4.9041, mcap: 47900, fees: 291.12, claimed: true, age: '22h' },
    { name: 'Bloom and Stem', ticker: 'BLOOM', kind: 'Florist', city: 'Toronto', lat: 43.6532, lng: -79.3832, mcap: 31250, fees: 188.4, claimed: false, age: '9h' },
    { name: 'Dog Ear Books', ticker: 'DOGEAR', kind: 'Bookshop', city: 'Edinburgh', lat: 55.9533, lng: -3.1883, mcap: 18900, fees: 96.55, claimed: false, age: '4h' },
    { name: 'Suds Corner Laundry', ticker: 'SUDS', kind: 'Laundromat', city: 'Glasgow', lat: 55.8642, lng: -4.2518, mcap: 14200, fees: 61.9, claimed: false, age: '3h' },
    { name: 'Mango Nail Bar', ticker: 'MANGO', kind: 'Nail salon', city: 'Lisbon', lat: 38.7139, lng: -9.1394, mcap: 9800, fees: 33.4, claimed: false, age: '1h' },
  ];

  const KIND_ICON = { 'Taco truck': 'utensils', Barber: 'scissors', Pizzeria: 'pizza', Gym: 'dumbbell', 'Café': 'coffee', Bakery: 'croissant', Restaurant: 'utensils', 'Bike repair': 'wrench', Florist: 'flower-2', Bookshop: 'book-open', Laundromat: 'shirt', 'Nail salon': 'sparkles', Diner: 'utensils' };

  // Sample links for the hero (real Google Maps URL format, made-up shops).
  const SAMPLES = [
    { label: "Rosa’s Tacos", url: "https://www.google.com/maps/place/Rosa%27s+Tacos/@30.2626,-97.7262,17z", address: 'E 6th St, Austin, TX', kind: 'Taco truck' },
    { label: 'Fade Room Barbers', url: 'https://www.google.com/maps/place/Fade+Room+Barbers/@53.7997,-1.5492,17z', address: 'Briggate, Leeds', kind: 'Barber' },
    { label: 'Iron Hall Gym', url: 'https://www.google.com/maps/place/Iron+Hall+Gym/@-37.7986,144.9784,17z', address: 'Brunswick St, Fitzroy VIC', kind: 'Gym' },
  ];

  // ---------- Google Maps link parsing ----------
  // Handles /maps/place/<name>/@lat,lng,z, the !3d!4d place pin, ?q= and ?query=.
  // Short links (maps.app.goo.gl) can't be expanded from a browser; the backend does that.
  function parseMapsLink(raw) {
    const text = String(raw || '').trim();
    if (!text) return { error: 'empty' };
    let u;
    try { u = new URL(/^https?:\/\//i.test(text) ? text : 'https://' + text); } catch (e) { u = null; }
    const looksUrl = u && /\./.test(u.hostname) && !/\s/.test(text);
    if (!looksUrl) return { name: text, query: text, kind: 'text' };
    const host = u.hostname.replace(/^www\./, '');
    if (/^(maps\.app\.goo\.gl|goo\.gl)$/.test(host)) return { error: 'short', url: text };
    if (!/google\.[a-z.]+$/.test(host) && !/^maps\.google\./.test(host)) return { error: 'notmaps', url: text };

    const out = { url: text, kind: 'url' };
    const path = decodeURIComponent(u.pathname.replace(/\+/g, ' '));
    const m = path.match(/\/maps\/place\/([^/]+)/);
    if (m) out.name = m[1].trim();
    const q = u.searchParams.get('q') || u.searchParams.get('query');
    if (!out.name && q && !/^-?\d+(\.\d+)?,\s*-?\d+(\.\d+)?$/.test(q)) out.name = q.trim();
    const pin = text.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/);
    const at = path.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
    const qc = q && q.match(/^(-?\d+\.\d+),\s*(-?\d+\.\d+)$/);
    const c = pin || at || qc;
    if (c) { out.lat = +c[1]; out.lng = +c[2]; }
    if (!out.name && out.lat == null) return { error: 'nothing', url: text };
    if (!out.name) out.name = 'Unnamed spot';
    out.name = out.name.replace(/'/g, '’');
    return out;
  }

  // Free lookup through OpenStreetMap's Nominatim (CORS-friendly, 1 req/s, light use only).
  // Gets the street address, the kind of place and, when OSM has one, a photo.
  async function lookupPlace(p) {
    const base = 'https://nominatim.openstreetmap.org/';
    const common = 'format=jsonv2&addressdetails=1&extratags=1&namedetails=1';
    const tidy = (r) => {
      if (!r) return null;
      const a = r.address || {};
      const street = [a.house_number, a.road].filter(Boolean).join(' ');
      const town = a.city || a.town || a.village || a.suburb || a.county || '';
      const address = [street || a.neighbourhood || a.suburb, town, a.state && a.country_code === 'us' ? a.state : a.country].filter(Boolean).join(', ');
      const x = r.extratags || {};
      let photo = null;
      if (x.image && /^https:\/\//.test(x.image)) photo = x.image;
      else if (x.wikimedia_commons && /^File:/i.test(x.wikimedia_commons)) photo = 'https://commons.wikimedia.org/wiki/Special:FilePath/' + encodeURIComponent(x.wikimedia_commons.slice(5)) + '?width=640';
      return { address, lat: +r.lat, lng: +r.lon, type: (r.type || '').replace(/_/g, ' '), photo, osmName: r.name };
    };
    try {
      if (p.name && p.name !== 'Unnamed spot') {
        let url = `${base}search?${common}&limit=1&q=${encodeURIComponent(p.name)}`;
        if (p.lat != null) {
          const d = 0.006;
          url += `&viewbox=${p.lng - d},${p.lat + d},${p.lng + d},${p.lat - d}&bounded=1`;
        }
        const r = await fetch(url).then((x) => x.json());
        if (r && r[0]) return { ...tidy(r[0]), matched: true };
      }
      if (p.lat != null) {
        const r = await fetch(`${base}reverse?${common}&zoom=18&lat=${p.lat}&lon=${p.lng}`).then((x) => x.json());
        const t = tidy(r);
        if (t) { t.photo = null; t.type = ''; } // nearest object may be another business: keep only the address
        return t;
      }
    } catch (e) { /* offline or rate-limited: the card keeps what the link gave us */ }
    return null;
  }

  // ---------- map tiles (OpenStreetMap standard tiles; light preview use, attribution shown) ----------
  function drawMap(el, lat, lng, z = 17) {
    el.querySelectorAll('img.tile').forEach((t) => t.remove());
    const W = el.clientWidth, H = el.clientHeight, T = 256;
    if (!W || !H) return;
    const n = 2 ** z;
    const latR = (lat * Math.PI) / 180;
    const cx = ((lng + 180) / 360) * n * T;
    const cy = ((1 - Math.log(Math.tan(latR) + 1 / Math.cos(latR)) / Math.PI) / 2) * n * T;
    const ox = cx - W / 2, oy = cy - H * 0.55;
    const frag = document.createDocumentFragment();
    for (let x = Math.floor(ox / T); x <= Math.floor((ox + W) / T); x++) {
      for (let y = Math.floor(oy / T); y <= Math.floor((oy + H) / T); y++) {
        const img = new Image();
        img.className = 'tile';
        img.alt = '';
        img.decoding = 'async';
        img.src = `https://tile.openstreetmap.org/${z}/${((x % n) + n) % n}/${y}.png`;
        img.style.transform = `translate(${Math.round(x * T - ox)}px, ${Math.round(y * T - oy)}px)`;
        frag.appendChild(img);
      }
    }
    el.prepend(frag);
  }

  // ---------- the receipt (launch preview) ----------
  function receiptHTML(shop) {
    const t = shop.ticker || tickerFor(shop.name);
    const now = new Date();
    const stamp = now.toISOString().slice(0, 10) + ' ' + now.toTimeString().slice(0, 5);
    const bars = Array.from({ length: 46 }, (_, i) => {
      const w = [1, 2, 1, 3, 1, 2][(i * 7 + t.charCodeAt(i % t.length)) % 6];
      return `<i style="width:${w}px"></i>`;
    }).join('');
    return `
      <div class="r-head">
        <strong>Patron</strong>
        <span>Launch preview</span>
        <span>${stamp}</span>
      </div>
      <div class="r-rule"></div>
      <dl class="r-lines">
        <div><dt>Coin</dt><dd>${esc(shop.name)}</dd></div>
        <div><dt>Ticker</dt><dd>$${esc(t)}</dd></div>
        <div><dt>Launches on</dt><dd>pump.fun</dd></div>
      </dl>
      <div class="r-rule"></div>
      <p class="r-sub">Creator fees, every trade</p>
      <dl class="r-lines r-split">
        <div><dt>To the shop</dt><dd>80%</dd></div>
        <div><dt>Buys back $PATRON</dt><dd>20%</dd></div>
      </dl>
      <div class="r-rule"></div>
      <p class="r-note">Fees wait in escrow until the owner proves the Google listing is theirs.</p>
      <div class="r-bars" aria-hidden="true">${bars}</div>
      <p class="r-thanks">Thank you, come again</p>`;
  }

  // ---------- header behaviour (shared) ----------
  function initHeader() {
    const h = document.querySelector('.site-head');
    if (!h) return;
    const on = () => h.classList.toggle('is-stuck', window.scrollY > 8);
    on();
    window.addEventListener('scroll', on, { passive: true });
  }

  // Stub dialogs: every flow that needs a backend opens one of these instead.
  function initStubs() {
    document.querySelectorAll('[data-stub]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const d = document.getElementById(btn.dataset.stub);
        if (d && d.showModal) d.showModal();
      });
    });
    document.querySelectorAll('dialog').forEach((d) => {
      d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
    });
  }

  function initSmooth() {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || !window.Lenis || !window.gsap) return null;
    const lenis = new Lenis({ lerp: 0.11 });
    if (window.ScrollTrigger) lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    document.querySelectorAll('a[href^="#"]').forEach((a) => {
      a.addEventListener('click', (e) => {
        const id = a.getAttribute('href');
        if (id.length > 1 && document.querySelector(id)) { e.preventDefault(); lenis.scrollTo(id, { offset: -72 }); }
      });
    });
    return lenis;
  }

  window.Patron = { usd, usdShort, esc, icon, tickerFor, initialsFor, badgeSVG, SHOPS, KIND_ICON, SAMPLES, parseMapsLink, lookupPlace, drawMap, receiptHTML, initHeader, initStubs, initSmooth };
})();
