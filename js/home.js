/* Home: hero entrance, paste -> preview section (shop card + printed receipt), split, board, claim teaser. */
(function () {
  'use strict';
  const P = window.Patron;
  const $ = (s) => document.querySelector(s);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGsap = !!window.gsap && !reduce;
  if (window.gsap && window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);

  P.initHeader();
  P.initStubs();
  const lenis = P.initSmooth();

  // ---------- hero entrance: the one orchestrated moment ----------
  function entrance() {
    const h = $('#hero-title');
    const startShop = () => { if (window.PatronHero) window.PatronHero.enter(); };
    if (!hasGsap || !window.SplitText) { startShop(); return; }
    const split = SplitText.create(h, { type: 'lines', mask: 'lines' });
    const tl = gsap.timeline({ delay: 0.1 });
    tl.from(split.lines, { yPercent: 110, duration: 1.1, ease: 'power4.out', stagger: 0.09 })
      .add(startShop, 0.35)
      .from(['.hero-sub', '.paste'], { autoAlpha: 0, y: 16, duration: 0.7, ease: 'power3.out', stagger: 0.08 }, 0.55);
  }
  let entered = false;
  const go = () => { if (entered) return; entered = true; document.fonts.ready.then(entrance); };
  if (window.PatronHero) go();
  else {
    addEventListener('patron:hero-ready', go);
    setTimeout(go, 2500); // no WebGL or slow CDN: still run the type entrance
  }
  // if the shop mounts after the fallback ran, still pop it in
  addEventListener('patron:hero-ready', () => { if (entered && window.PatronHero) window.PatronHero.enter(); });

  // ---------- preview section ----------
  const card = {
    map: $('#map'), pin: $('.map-pin'), photo: null, badge: $('#shop-badge'),
    name: $('#shop-name'), addr: $('#shop-addr'), kind: $('#shop-kind'),
  };
  const receipt = $('#receipt');
  const msg = $('#paste-msg');
  const input = $('#maps-url');
  let current = null, token = 0, printedOnce = false;

  const samplesEl = $('.samples');
  P.SAMPLES.forEach((s, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip';
    b.setAttribute('aria-pressed', i === 0 ? 'true' : 'false');
    b.innerHTML = P.icon('store') + P.esc(s.label);
    b.addEventListener('click', () => {
      samplesEl.querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-pressed', String(c === b)));
      run(s.url, s);
    });
    samplesEl.appendChild(b);
  });

  const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

  function setCard(shop) {
    card.name.textContent = shop.name;
    card.addr.textContent = shop.address || '';
    card.kind.textContent = shop.kind || 'Local spot';
    card.badge.innerHTML = P.badgeSVG(shop.name, 52);
    if (shop.photo && !card.photo) {
      card.photo = new Image();
      card.photo.className = 'shop-photo';
      card.photo.hidden = true;
      card.map.appendChild(card.photo);
    }
    if (shop.photo) {
      card.photo.onerror = () => { card.photo.hidden = true; card.pin.hidden = false; };
      card.photo.src = shop.photo;
      card.photo.alt = 'Photo of ' + shop.name;
      card.photo.hidden = false;
      card.pin.hidden = true;
    } else {
      if (card.photo) { card.photo.hidden = true; card.photo.removeAttribute('src'); }
      card.pin.hidden = shop.lat == null;
    }
    if (shop.lat != null) P.drawMap(card.map, shop.lat, shop.lng);
    else card.map.querySelectorAll('img.tile').forEach((t) => t.remove());
  }

  function print(shop) {
    const html = P.receiptHTML({ name: shop.name, ticker: P.tickerFor(shop.name) });
    if (!hasGsap) { receipt.innerHTML = html; showMini(shop); return; }
    const feedIn = () => {
      receipt.innerHTML = html;
      gsap.fromTo(receipt, { yPercent: -101 }, { yPercent: 0, duration: 1.6, ease: 'steps(26)', delay: 0.1 });
    };
    if (receipt.innerHTML.trim()) gsap.to(receipt, { yPercent: -101, duration: 0.3, ease: 'power2.in', onComplete: feedIn });
    else feedIn();
    showMini(shop);
    if (!window.PatronMini && !card.pin.hidden) gsap.fromTo(card.pin, { y: -40, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.7, ease: 'bounce.out' });
  }
  // the shop itself pops up on the map, its sign painted from the name
  let miniShop = null;
  function showMini(shop) {
    miniShop = shop;
    if (!window.PatronMini) return;
    card.map.classList.add('has-mini');
    window.PatronMini.show({ name: shop.name, kind: shop.kind });
  }
  addEventListener('patron:mini-ready', () => { if (miniShop) showMini(miniShop); });
  const say = (t) => { msg.textContent = t || ''; };

  async function run(raw, sample) {
    const my = ++token;
    printedOnce = true;
    if (sample) {
      const shop = { ...P.parseMapsLink(sample.url), address: sample.address, kind: sample.kind };
      current = shop; setCard(shop); print(shop); say('');
      return;
    }
    const p = P.parseMapsLink(raw);
    if (p.error === 'empty') return say('Paste a Google Maps link first.');
    if (p.error === 'short') return say('Short links hide the shop details. Open it, then copy the full link from the address bar.');
    if (p.error === 'notmaps') return say('That isn’t a Google Maps link. Copy the link from the shop’s Maps page.');
    if (p.error === 'nothing') return say('That link has no shop in it. Open the shop’s page on Maps and copy that link.');

    samplesEl.querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-pressed', 'false'));
    const shop = { name: p.name, lat: p.lat, lng: p.lng, address: 'Finding the address', kind: 'Local spot' };
    current = shop; setCard(shop); print(shop); say('');

    const found = await P.lookupPlace(p);
    if (my !== token) return;
    if (found) {
      shop.address = found.address || '';
      if (found.type && found.matched) shop.kind = cap(found.type);
      if (shop.lat == null && found.lat) { shop.lat = found.lat; shop.lng = found.lng; }
      if (found.photo) shop.photo = found.photo;
      setCard(shop);
      if (p.kind === 'text' && !found.matched) say('No exact match. Showing the closest spot we found.');
    } else {
      shop.address = p.lat != null ? `${p.lat.toFixed(4)}, ${p.lng.toFixed(4)}` : '';
      setCard(shop);
      if (p.lat == null) say('Couldn’t place it on the map. The full Maps link works best.');
    }
  }

  // hero paste: scroll down to the preview and print there
  $('#paste').addEventListener('submit', (e) => {
    e.preventDefault();
    const v = input.value.trim();
    const target = document.getElementById('preview');
    printedOnce = true;
    if (lenis) lenis.scrollTo(target, { offset: -40, duration: 1.2 }); else target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
    setTimeout(() => (v ? run(v) : run(null, P.SAMPLES[0])), reduce ? 0 : 700);
  });

  // first visit: print the sample when the section comes into view
  { const first = { ...P.parseMapsLink(P.SAMPLES[0].url), address: P.SAMPLES[0].address, kind: P.SAMPLES[0].kind }; setCard(first); showMini(first); }
  const pio = new IntersectionObserver(([e]) => {
    if (e.isIntersecting) { if (!printedOnce) run(null, P.SAMPLES[0]); pio.disconnect(); }
  }, { threshold: 0.35 });
  pio.observe($('.preview-stage'));

  let rT;
  addEventListener('resize', () => {
    clearTimeout(rT);
    rT = setTimeout(() => { if (current && current.lat != null) P.drawMap(card.map, current.lat, current.lng); }, 150);
  });

  // ---------- split: scrolling breaks the coin; 80% drops into the till, 20% into the jar ----------
  const SM = window.PatronStills && window.PatronStills.split;
  if (hasGsap && window.ScrollTrigger && SM && !reduce) {
    const w80 = $('.sp-w80'), w20 = $('.sp-w20');
    gsap.set(w80, { transformOrigin: `${SM.w80[0]}% ${SM.w80[1]}%` });
    gsap.set(w20, { transformOrigin: `${SM.w20[0]}% ${SM.w20[1]}%` });
    const tl = gsap.timeline({ scrollTrigger: { trigger: '#split-stage', start: 'top 75%', end: 'center 35%', scrub: 0.6 } });
    const k = 0.36; // drift a third of the way toward the till and the jar
    tl.to(w80, { xPercent: -2, yPercent: 1, rotation: -6, duration: 0.3, ease: 'power1.out' }, 0)
      .to(w20, { xPercent: 3, yPercent: -2, rotation: 12, duration: 0.3, ease: 'power1.out' }, 0)
      .to(w80, { xPercent: (SM.tillSlot[0] - SM.w80[0]) * k, yPercent: (SM.tillSlot[1] - SM.w80[1]) * k, scale: 0.86, rotation: -16, duration: 0.7, ease: 'power1.inOut' }, 0.3)
      .to(w20, { xPercent: (SM.jarMouth[0] - SM.w20[0]) * k, yPercent: (SM.jarMouth[1] - SM.w20[1]) * k, scale: 0.9, rotation: 24, duration: 0.7, ease: 'power1.inOut' }, 0.3);
  }

  // ---------- board (simulated, under the Preview badge) ----------
  const shops = P.SHOPS.map((s) => ({ ...s }));
  const rows = $('#shop-rows');
  let sortBy = 'fees';
  function rowHTML(s) {
    const st = s.claimed
      ? `<span class="stamp stamp-claimed">${P.icon('badge-check')}Claimed</span>`
      : `<span class="stamp stamp-open">${P.icon('clock')}Unclaimed</span>`;
    return `<tr data-t="${s.ticker}">
      <td class="c-shop"><div class="s-shop"><img class="s-thumb" src="assets/3d/shop-${s.ticker.toLowerCase()}.webp" width="64" height="65" alt="" loading="lazy"><div><div class="s-name">${P.esc(s.name)}</div><div class="s-meta">${P.icon(P.KIND_ICON[s.kind] || 'store')}${P.esc(s.kind)}, ${P.esc(s.city)}</div></div></div></td>
      <td class="c-coin"><span class="s-coin">$${s.ticker}</span></td>
      <td class="num c-mcap"><span class="s-num" data-k="mcap">${P.usdShort(s.mcap)}</span></td>
      <td class="num c-fees"><span class="s-fees" data-k="fees">${P.usd(s.fees)}</span></td>
      <td class="num c-age"><span class="s-age">${s.age} ago</span></td>
      <td class="c-status">${st}</td>
    </tr>`;
  }
  function sorted() {
    const a = [...shops];
    if (sortBy === 'mcap') a.sort((x, y) => y.mcap - x.mcap);
    else if (sortBy === 'unclaimed') a.sort((x, y) => (x.claimed - y.claimed) || y.fees - x.fees);
    else a.sort((x, y) => y.fees - x.fees);
    return a;
  }
  let showAll = false;
  const moreBtn = $('#more-shops');
  const renderRows = () => { rows.innerHTML = sorted().slice(0, showAll ? 99 : 5).map(rowHTML).join(''); };
  if (moreBtn) moreBtn.addEventListener('click', () => {
    showAll = !showAll; renderRows();
    moreBtn.setAttribute('aria-expanded', String(showAll));
    moreBtn.textContent = showAll ? 'Show top five' : `Show all ${shops.length} shops`;
  });
  if (moreBtn) moreBtn.textContent = `Show all ${shops.length} shops`;
  const renderTotal = () => { $('#paid-total').textContent = P.usd(shops.reduce((t, s) => t + s.fees, 0)); };
  renderRows(); renderTotal();
  // the street above the ledger: a fee tag over each of the top five shops
  const ST = window.PatronStills && window.PatronStills.street;
  const streetT = ['ROSAS', 'FADE', 'NONNA', 'IRON', 'KETTLE'];
  const tagsEl = $('#street-tags');
  if (ST && tagsEl) {
    tagsEl.innerHTML = streetT.map((t, i) => {
      const s = shops.find((x) => x.ticker === t);
      return `<span class="st-tag" data-t="${t}" style="left:${ST.tops[i][0]}%;top:${ST.tops[i][1]}%">${P.badgeSVG(s.name, 28)}<span>${P.usd(s.fees)}</span></span>`;
    }).join('');
  }
  document.querySelectorAll('.tabs button').forEach((t) => {
    t.addEventListener('click', () => {
      document.querySelectorAll('.tabs button').forEach((x) => x.setAttribute('aria-pressed', String(x === t)));
      sortBy = t.dataset.sort;
      renderRows();
    });
  });
  const last = $('#last-trade');
  function tick() {
    const w = shops.map((s) => Math.sqrt(s.mcap));
    let r = Math.random() * w.reduce((a, b) => a + b, 0), i = 0;
    while ((r -= w[i]) > 0) i++;
    const s = shops[i];
    const buy = Math.random() > 0.42;
    const size = (40 + Math.random() * 900) * (s.mcap / 200000 + 0.3);
    const fee = +(size * 0.0095 * 0.8).toFixed(2); // illustrative fee rate, shop's 80%
    s.fees += fee;
    s.mcap = Math.max(5000, s.mcap * (buy ? 1 + Math.random() * 0.012 : 1 - Math.random() * 0.009));
    const tr = rows.querySelector(`tr[data-t="${s.ticker}"]`);
    if (tr) {
      tr.querySelector('[data-k="fees"]').textContent = P.usd(s.fees);
      tr.querySelector('[data-k="mcap"]').textContent = P.usdShort(s.mcap);
      tr.classList.add('hit');
      requestAnimationFrame(() => requestAnimationFrame(() => tr.classList.remove('hit')));
    }
    const exFee = document.querySelector(`.ex-btn[data-t="${s.ticker}"] [data-k="fees"]`);
    if (exFee) exFee.textContent = P.usd(s.fees);
    const tag = tagsEl && tagsEl.querySelector(`[data-t="${s.ticker}"]`);
    if (tag) { tag.lastElementChild.textContent = P.usd(s.fees); tag.classList.remove('bump'); void tag.offsetWidth; tag.classList.add('bump'); }
    last.innerHTML = `${P.icon('receipt')}<span><b>${P.esc(s.name)}</b> just earned <em>${P.usd(fee)}</em></span>`;
    renderTotal();
  }
  let timer = null;
  new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting && !timer) { tick(); timer = setInterval(tick, 1700); }
    else if (!e.isIntersecting && timer) { clearInterval(timer); timer = null; }
  })).observe($('#board'));

  // ---------- example shop strip ----------
  const TINT = { ROSAS: '#ffe6d3', FADE: '#e3ecf7', NONNA: '#fff1d6', IRON: '#ebe7f1', KETTLE: '#f3e7da', OWL: '#fdeae6', PHO: '#fff1d8', SPOKE: '#e6f2ea', BLOOM: '#fde8ef', DOGEAR: '#efeadf', SUDS: '#e4f1fa', MANGO: '#ffead8', SUNNY: '#fff1cf' };
  const strip = $('#strip');
  strip.innerHTML = shops.map((s) => `
    <li class="ex" style="--tint:${TINT[s.ticker] || 'var(--haze)'}">
      <button type="button" class="ex-btn" data-t="${s.ticker}" aria-label="See the coin for ${P.esc(s.name)}">
        <span class="ex-art"><span class="ex-chip ${s.claimed ? 'is-claimed' : ''}">${s.claimed ? 'Claimed' : 'Waiting for owner'}</span><img src="assets/3d/shop-${s.ticker.toLowerCase()}.webp" width="1069" height="1081" alt="" loading="lazy"></span>
        <span class="ex-name">${P.esc(s.name)}</span>
        <span class="ex-meta">${P.esc(s.kind)}, ${P.esc(s.city)}</span>
        <span class="ex-row"><span class="ex-coin">$${s.ticker}</span><span class="ex-fees" data-k="fees">${P.usd(s.fees)}</span></span>
      </button>
    </li>`).join('');
  strip.addEventListener('click', (e) => {
    const b = e.target.closest('.ex-btn'); if (!b) return;
    const s = shops.find((x) => x.ticker === b.dataset.t);
    const sample = { url: `https://www.google.com/maps/place/${encodeURIComponent(s.name).replace(/%20/g, '+')}/@${s.lat},${s.lng},17z`, address: s.city, kind: s.kind };
    samplesEl.querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-pressed', 'false'));
    const target = document.getElementById('preview');
    printedOnce = true;
    if (lenis) lenis.scrollTo(target, { offset: -40, duration: 1.1 }); else target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
    setTimeout(() => run(null, sample), reduce ? 0 : 650);
  });
  document.querySelectorAll('.strip-btn').forEach((b) => b.addEventListener('click', () => {
    strip.scrollBy({ left: Number(b.dataset.dir) * strip.clientWidth * 0.8, behavior: reduce ? 'auto' : 'smooth' });
  }));

  // ---------- claim teaser ----------
  $('#waiting-teaser').innerHTML = shops.filter((s) => !s.claimed).sort((a, b) => b.fees - a.fees).slice(0, 3).map((s) => `
    <li><a class="w-row" href="claim.html">${P.badgeSVG(s.name, 44)}
      <span class="w-text"><span class="w-name">${P.esc(s.name)}</span><span class="w-meta">${P.esc(s.kind)}, ${P.esc(s.city)}</span></span>
      <span class="w-fee">${P.usd(s.fees)}</span></a></li>`).join('');
})();
