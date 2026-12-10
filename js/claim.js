/* Claim page: a stubbed owner flow. No Google OAuth, no payout: the backend plugs in at the marked spots. */
(function () {
  'use strict';
  const P = window.Patron;
  const $ = (s) => document.querySelector(s);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  P.initHeader();
  P.initStubs();

  const unclaimed = P.SHOPS.filter((s) => !s.claimed).sort((a, b) => b.fees - a.fees);
  let shop = unclaimed[0];
  let step = 1;

  // ---------- waiting list ----------
  const list = $('#waiting');
  list.innerHTML = unclaimed.map((s, i) => `
    <li><button type="button" class="w-row" data-i="${i}" aria-pressed="${i === 0}">
      ${P.badgeSVG(s.name, 40)}
      <span class="w-text"><span class="w-name">${P.esc(s.name)}</span><span class="w-meta">${P.esc(s.kind)}, ${P.esc(s.city)}</span></span>
      <span class="w-fee">${P.usd(s.fees)}</span>
    </button></li>`).join('');
  list.addEventListener('click', (e) => {
    const b = e.target.closest('.w-row');
    if (!b) return;
    list.querySelectorAll('.w-row').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    choose(unclaimed[+b.dataset.i]);
    const panel = $('.claim-panel');
    if (panel.getBoundingClientRect().top > innerHeight * 0.6) panel.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  });

  // ---------- panel ----------
  function renderShop() {
    $('#cp-shop').innerHTML = `
      ${P.badgeSVG(shop.name, 56)}
      <div class="cp-shop-t"><div class="cp-name">${P.esc(shop.name)}</div><div class="cp-meta">${P.esc(shop.kind || 'Local spot')}${shop.city ? ', ' + P.esc(shop.city) : ''}</div></div>
      <div class="cp-wait"><span>Waiting for you</span><strong>${shop.fees != null ? P.usd(shop.fees) : '$0.00'}</strong></div>`;
  }
  function setStep(n) {
    step = n;
    document.querySelectorAll('.cp-step').forEach((li) => {
      const k = +li.dataset.step;
      li.classList.toggle('is-done', k < n);
      li.classList.toggle('is-active', k === n);
      li.classList.toggle('is-locked', k > n);
      li.querySelectorAll('button, input').forEach((el) => { el.disabled = k !== n || (el.id === 'btn-claim' && !validWallet()); });
    });
    $('.cp-ok').hidden = n < 3;
    $('#cp-steps').hidden = n > 3;
    $('#cp-done').hidden = n <= 3;
  }
  function choose(s) {
    shop = s;
    renderShop();
    $('#wallet').value = '';
    setStep(1);
    if (!reduce && window.gsap) gsap.fromTo('#cp-shop', { autoAlpha: 0.3, y: 6 }, { autoAlpha: 1, y: 0, duration: 0.35, ease: 'power2.out' });
  }

  // Step 1: real build = redirect to Google OAuth (scope business.manage), callback on our server.
  $('#btn-google').addEventListener('click', () => $('#dlg-google').showModal());
  $('#dlg-google').addEventListener('close', () => {
    if ($('#dlg-google').returnValue !== 'simulate') return;
    setStep(2);
    // Step 2: real build = server lists the user's Business Profile locations and matches the place ID.
    setTimeout(() => {
      $('#cp-ok-text').textContent = `Test owner verified for ${shop.name}`;
      setStep(3);
      $('#wallet').focus();
    }, reduce ? 0 : 900);
  });

  // Step 3: wallet (format check only; nothing is sent anywhere).
  const b58 = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
  function validWallet() { return b58.test($('#wallet').value.trim()); }
  $('#wallet').addEventListener('input', () => {
    const ok = validWallet();
    $('#btn-claim').disabled = !ok || step !== 3;
    const v = $('#wallet').value.trim();
    $('#cp-hint').textContent = !v || ok ? 'Addresses are 32 to 44 letters and numbers.' : "That doesn’t look like a Solana address yet.";
    $('#cp-hint').classList.toggle('is-bad', !!v && !ok);
  });
  $('#cp-wallet').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!validWallet()) return;
    const w = $('#wallet').value.trim();
    $('#claim-receipt').innerHTML = `
      <div class="r-head"><strong>Patron</strong><span>Claim receipt</span><span>${new Date().toISOString().slice(0, 10)}</span></div>
      <div class="r-rule"></div>
      <dl class="r-lines">
        <div><dt>Shop</dt><dd>${P.esc(shop.name)}</dd></div>
        <div><dt>Coin</dt><dd>$${P.esc(shop.ticker || P.tickerFor(shop.name))}</dd></div>
        <div><dt>Owner</dt><dd>Test owner</dd></div>
        <div><dt>Pays to</dt><dd>${P.esc(w.slice(0, 4))}…${P.esc(w.slice(-4))}</dd></div>
      </dl>
      <div class="r-rule"></div>
      <dl class="r-lines r-split"><div><dt>Fees released</dt><dd>${P.usd(shop.fees || 0)}</dd></div></dl>
      <div class="r-rule"></div>
      <p class="r-note">Preview only. Nothing was paid. When payouts go live, this lands in your wallet and new fees follow every trade.</p>
      <p class="r-thanks">Thank you, come again</p>`;
    setStep(4);
    if (!reduce && window.gsap) gsap.fromTo('#claim-receipt', { yPercent: -101 }, { yPercent: 0, duration: 1.5, ease: 'steps(24)' });
  });
  $('#btn-reset').addEventListener('click', () => choose(shop));

  // ---------- find by link ----------
  $('#find').addEventListener('submit', (e) => {
    e.preventDefault();
    const p = P.parseMapsLink($('#find-url').value);
    const m = $('#find-msg');
    if (p.error === 'empty') { m.textContent = "Paste your shop’s Google Maps link first."; return; }
    if (p.error === 'short') { m.textContent = 'Short links hide the shop details. Open it, then copy the full link from the address bar.'; return; }
    if (p.error) { m.textContent = "That isn’t a link to a shop on Google Maps."; return; }
    const hit = P.SHOPS.find((s) => s.name.toLowerCase() === String(p.name).toLowerCase());
    list.querySelectorAll('.w-row').forEach((x) => x.setAttribute('aria-pressed', 'false'));
    if (hit && hit.claimed) { m.textContent = `${hit.name} is already claimed. If that’s wrong, the live version has a dispute form.`; return; }
    if (hit) { m.textContent = ''; choose(hit); return; }
    m.textContent = `No coin for ${p.name} yet. You can still claim it now, so fees come straight to you from the first trade.`;
    choose({ name: p.name, kind: 'Local spot', fees: 0, ticker: P.tickerFor(p.name) });
  });

  renderShop();
  setStep(1);
})();
