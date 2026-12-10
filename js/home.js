/* Home: paste a Maps link -> shop card + printed launch preview; live (simulated) board. */
(function () {
  'use strict';
  const P = window.Patron;
  const $ = (s) => document.querySelector(s);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGsap = !!window.gsap && !reduce;

  P.initHeader();
  P.initStubs();
  P.initSmooth();

  // ---------- hero ----------
  const card = {
    map: $('#map'), pin: $('.map-pin'), photo: null, badge: $('#shop-badge'),
    name: $('#shop-name'), addr: $('#shop-addr'), kind: $('#shop-kind'),
  };
  const receipt = $('#receipt');
  const msg = $('#paste-msg');
  const input = $('#maps-url');
  let current = null;
  let token = 0;

  const samplesEl = $('.samples');
  P.SAMPLES.forEach((s, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip';
    b.setAttribute('aria-pressed', i === 0 ? 'true' : 'false');
    b.innerHTML = P.icon('store') + P.esc(s.label);
    b.addEventListener('click', () => {
      samplesEl.querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-pressed', String(c === b)));
      input.value = s.url;
      run(s.url, s);
    });
    samplesEl.appendChild(b);
  });

  function cap(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }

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

  function print(shop, first) {
    const html = P.receiptHTML({ name: shop.name, ticker: P.tickerFor(shop.name) });
    if (!hasGsap) { receipt.innerHTML = html; return; }
    const feedIn = () => {
      receipt.innerHTML = html;
      gsap.fromTo(receipt, { yPercent: -101 }, { yPercent: 0, duration: 1.7, ease: 'steps(26)', delay: first ? 0.55 : 0.05 });
    };
    if (receipt.innerHTML.trim() && !first) {
      gsap.to(receipt, { yPercent: -101, duration: 0.35, ease: 'power2.in', onComplete: feedIn });
    } else feedIn();
    if (!card.pin.hidden) gsap.fromTo(card.pin, { y: -46, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.75, ease: 'bounce.out', delay: first ? 0.35 : 0 });
  }

  function say(text) { msg.textContent = text || ''; }

  async function run(raw, sample, first) {
    const my = ++token;
    if (sample) {
      const shop = { ...P.parseMapsLink(sample.url), address: sample.address, kind: sample.kind };
      current = shop; setCard(shop); print(shop, first); say('');
      return;
    }
    const p = P.parseMapsLink(raw);
    if (p.error === 'empty') return say('Paste a Google Maps link first.');
    if (p.error === 'short') return say('Short links hide the shop details. Open it, then copy the full link from the address bar.');
    if (p.error === 'notmaps') return say("That isn’t a Google Maps link. Copy the link from the shop’s Maps page.");
    if (p.error === 'nothing') return say("That link has no shop in it. Open the shop’s page on Maps and copy that link.");

    samplesEl.querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-pressed', 'false'));
    const shop = { name: p.name, lat: p.lat, lng: p.lng, address: 'Finding the address', kind: 'Local spot' };
    current = shop;
    setCard(shop);
    print(shop);
    say('');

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
      if (p.lat == null) say("Couldn’t place it on the map. The full Maps link works best.");
    }
  }

  $('#paste').addEventListener('submit', (e) => { e.preventDefault(); run(input.value); });
  input.addEventListener('paste', () => setTimeout(() => { if (/^https?:\/\//i.test(input.value.trim())) run(input.value); }, 0));

  let rT;
  window.addEventListener('resize', () => {
    clearTimeout(rT);
    rT = setTimeout(() => { if (current && current.lat != null) P.drawMap(card.map, current.lat, current.lng); }, 150);
  });

  // The one orchestrated moment: headline rises line by line, the pin drops, the receipt prints.
  function intro() {
    const h = $('#hero-title');
    if (hasGsap && window.SplitText) {
      document.fonts.ready.then(() => {
        const split = SplitText.create(h, { type: 'lines', mask: 'lines', linesClass: 'sign-line' });
        gsap.from(split.lines, { yPercent: 108, duration: 1.05, ease: 'power4.out', stagger: 0.09 });
        gsap.from(['.lede', '.paste', '.samples'], { autoAlpha: 0, y: 14, duration: 0.6, ease: 'power2.out', stagger: 0.07, delay: 0.35 });
        gsap.from('.shop-card', { autoAlpha: 0, y: 24, duration: 0.8, ease: 'power3.out', delay: 0.15 });
        run(null, P.SAMPLES[0], true);
      });
    } else {
      h.innerHTML = `<span class="sign-line">${h.innerHTML}</span>`;
      run(null, P.SAMPLES[0], true);
    }
  }
  intro();

  // ---------- hero fee feed (simulated) ----------
  const feed = $('#feed-track');
  const feedItems = P.SHOPS.concat(P.SHOPS.slice().reverse()).map((s, i) => {
    const fee = (0.18 + ((i * 37) % 23) / 10).toFixed(2);
    const what = ['earned', 'got', 'earned', 'picked up'][i % 4];
    return `<span class="feed-item">${P.badgeSVG(s.name, 26)}<span><b>${P.esc(s.name)}</b> ${what} <em>$${fee}</em></span></span>`;
  }).join('');
  feed.innerHTML = feedItems + feedItems.replace(/<span class="feed-item">/g, '<span class="feed-item" aria-hidden="true">');

  // ---------- step 2 art ----------
  const sc = $('#step-coin');
  sc.innerHTML = P.badgeSVG('Fade Room Barbers', 40) + '<div><div class="c-t">$FADE</div><div class="c-s">Fade Room Barbers</div></div><span class="c-fee">fee on every trade</span>';

  // ---------- board (simulated, under the Preview badge) ----------
  const shops = P.SHOPS.map((s) => ({ ...s }));
  const rows = $('#shop-rows');
  let sortBy = 'fees';

  function rowHTML(s) {
    const st = s.claimed
      ? `<span class="stamp stamp-claimed">${P.icon('badge-check')}Claimed</span>`
      : `<span class="stamp stamp-open">${P.icon('clock')}Unclaimed</span>`;
    return `<tr data-t="${s.ticker}">
      <td class="c-shop"><div class="s-shop">${P.badgeSVG(s.name, 44)}<div><div class="s-name">${P.esc(s.name)}</div><div class="s-meta">${P.icon(P.KIND_ICON[s.kind] || 'store')}${P.esc(s.kind)}, ${P.esc(s.city)}</div></div></div></td>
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
  function renderRows() { rows.innerHTML = sorted().map(rowHTML).join(''); }
  function renderTotal() {
    const paid = shops.reduce((t, s) => t + s.fees, 0);
    $('#paid-total').textContent = P.usd(paid);
  }
  renderRows();
  renderTotal();

  document.querySelectorAll('.tabs button').forEach((t) => {
    t.addEventListener('click', () => {
      document.querySelectorAll('.tabs button').forEach((x) => x.setAttribute('aria-pressed', String(x === t)));
      sortBy = t.dataset.sort;
      renderRows();
    });
  });

  const last = $('#last-trade');
  function tick() {
    // weighted toward bigger coins, like real volume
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
    last.innerHTML = `${P.icon('receipt')}<span><b>${P.esc(s.name)}</b> just earned <em>${P.usd(fee)}</em></span>`;
    renderTotal();
  }
  let timer = null;
  const boardEl = $('#board');
  const io = new IntersectionObserver((es) => {
    es.forEach((e) => {
      if (e.isIntersecting && !timer) { tick(); timer = setInterval(tick, 1700); }
      else if (!e.isIntersecting && timer) { clearInterval(timer); timer = null; }
    });
  });
  io.observe(boardEl);
})();
