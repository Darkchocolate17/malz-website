{
  const WA_NUMBER = '917305447292'; // MALZ WhatsApp number (from the banner)
  const IMG = 'assets/img/web/';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(pointer: fine)').matches;
  // Phones/tablets: skip scroll-linked effects and run canvas animation at 30 fps (see CSS "Touch devices")
  const touch = matchMedia('(hover: none), (pointer: coarse)').matches;
  let lastScrollAt = -1e9;
  addEventListener('scroll', () => { lastScrollAt = performance.now(); }, { passive: true });
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  /* ---------- Content ---------- */
  const relief = [
    ['snowflake', 'Cold', 'Seasonal chills'],
    ['wind', 'Sneezing', 'Quick comfort'],
    ['droplets', 'Nose congestion', 'Breathe easier'],
    ['brain', 'Headache', 'Pocket-ready relief'],
    ['neck', 'Neck pain', 'Stiff neck'],
    ['shoulder', 'Shoulder pain', 'Tense shoulders'],
    ['footprints', 'Leg pain', 'Tired legs'],
    ['dumbbell', 'Muscle pain', 'After a long day'],
    ['person-standing', 'Body pain', 'Whole-body ache']
  ];
  const products = [
    { img: 'balm.webp', name: 'MALZ Liquid Balm', size: '7 ml roll-on', mrp: 225, one: 150, two: 225, w: 122, h: 509 },
    { img: 'dishwash.webp', name: 'MALZ Dish Wash', size: '500 ml', mrp: 150, one: 125, two: 225, w: 225, h: 546 },
    { img: 'toothpowder.webp', name: 'MALZ Tooth Powder', size: '50 g charcoal', mrp: 150, one: 125, two: 225, w: 237, h: 436 }
  ];
  const combos = [
    { imgs: ['balm.webp', 'dishwash.webp'], name: 'Liquid Balm + Dish Wash', was: 275, now: 250 },
    { imgs: ['dishwash.webp', 'toothpowder.webp'], name: 'Dish Wash + Tooth Powder', was: 275, now: 250 },
    { imgs: ['balm.webp', 'dishwash.webp', 'toothpowder.webp'], name: 'Balm + Dish Wash + Tooth Powder', was: 400, now: 350 }
  ];

  $('#grid9').innerHTML = relief.map(([ic, t, s], i) =>
    `<div class="rcard rv" style="--i:${i}"><span class="ic"><i data-lucide="${ic}"></i></span><div><b>${esc(t)}</b><small>${esc(s)}</small></div></div>`).join('');

  $('#cards').innerHTML = products.map((p, i) => `
    <article class="pcard rv" style="--i:${i}" data-tilt>
      <div class="pimg"><span class="tag">${esc(p.size)}</span><img src="${IMG + p.img}" alt="${esc(p.name)}" width="${p.w}" height="${p.h}" loading="lazy"></div>
      <h3>${esc(p.name)}</h3>
      <p class="mrp">M.R.P <s>₹${p.mrp}</s> · Special offer rate</p>
      <div class="prices">
        <div>Buy 1<b>₹<span data-count="${p.one}">${p.one}</span></b></div>
        <div>Buy 2<b>₹<span data-count="${p.two}">${p.two}</span></b></div>
      </div>
      <a class="btn mag" href="#" data-wa="Hi MALZ, I would like to order ${esc(p.name)}."><i data-lucide="message-circle"></i>Order on WhatsApp</a>
    </article>`).join('');

  $('#combos').innerHTML = combos.map((c, i) => `
    <div class="combo rv" style="--i:${i}">
      <div class="imgs">${c.imgs.map(s => `<img src="${IMG + s}" alt="" loading="lazy">`).join('')}</div>
      <div class="txt"><b>${esc(c.name)}</b><span class="was">₹${c.was}</span></div>
      <span class="now">₹<span data-count="${c.now}">${c.now}</span></span>
      <a href="#" aria-label="Order ${esc(c.name)} combo" data-wa="Hi MALZ, I would like the ${esc(c.name)} combo offer."><i data-lucide="arrow-right"></i></a>
    </div>`).join('');

  /* ---------- WhatsApp links ---------- */
  $$('[data-wa]').forEach(a => {
    a.href = `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(a.dataset.wa)}`;
    a.target = '_blank'; a.rel = 'noopener';
  });

  /* ---------- Icons ---------- */
  if (window.drawIcons) drawIcons();

  /* ---------- Hero headline split ---------- */
  const title = $('[data-split]');
  if (title) {
    let n = 0;
    title.innerHTML = title.textContent.trim().split(' ').map(w =>
      `<span class="w">${[...w].map(ch => `<span class="ch" style="transition-delay:${(n++ * 45) + 250}ms">${esc(ch)}</span>`).join('')}</span>`
    ).join(' ');
  }

  /* ---------- Preloader ---------- */
  const done = () => {
    if (document.body.classList.contains('loaded')) return;
    document.body.classList.add('loaded');
    setTimeout(() => document.body.classList.add('go'), 250);
  };
  // Reveal as soon as the web fonts are ready (no fixed wait), capped at 1.2 s on slow connections
  Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), new Promise(r => setTimeout(r, 1200))])
    .then(() => setTimeout(done, reduce ? 0 : 120));

  /* ---------- Rotating words ---------- */
  const words = $$('#rot b');
  let wi = 0;
  if (words.length) {
    words[0].classList.add('on');
    const rot = $('#rot');
    const fit = () => { rot.style.width = words[wi].offsetWidth + 24 + 'px'; };
    rot.style.transition = 'width .5s cubic-bezier(.2,.8,.2,1)';
    fit();
    if (!reduce) setInterval(() => {
      const cur = words[wi]; cur.classList.remove('on'); cur.classList.add('out');
      setTimeout(() => cur.classList.remove('out'), 650);
      wi = (wi + 1) % words.length; words[wi].classList.add('on'); fit();
    }, 2200);
  }

  /* ---------- Reveal on scroll + counters ---------- */
  const countUp = el => {
    const end = +el.dataset.count; if (reduce) { el.textContent = end; return; }
    const t0 = performance.now(), dur = 1100;
    const step = t => { const p = Math.min(1, (t - t0) / dur); el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  };
  const revealObs = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const el = e.target;
    el.classList.add('in');
    $$('[data-count]', el).forEach(countUp);
    // once revealed, drop the stagger delay so hover effects respond instantly
    setTimeout(() => { el.style.transitionDelay = '0s'; el.style.transition = 'transform .35s cubic-bezier(.2,.8,.2,1),box-shadow .4s,border-color .4s,background .3s'; }, 1600);
    revealObs.unobserve(e.target);
  }), { threshold: .15, rootMargin: '0px 0px -40px 0px' });
  $$('.rv,.rv-scale,.rv-clip').forEach(el => revealObs.observe(el));

  /* ---------- Header, progress, parallax ---------- */
  const prog = $('#progress');
  // Parallax: measure each element once (and on resize) instead of on every scroll frame
  // (off on touch devices: scroll-linked transforms fight the native momentum scroll on iOS/Android)
  const par = touch ? [] : $$('[data-par]').map(el => ({ el, k: +el.dataset.par, top: 0, h: 0 }));
  let docH = 0;
  const measure = () => {
    docH = document.documentElement.scrollHeight - innerHeight;
    par.forEach(p => { p.el.style.transform = ''; const r = p.el.getBoundingClientRect(); p.top = r.top + scrollY; p.h = r.height; });
  };
  let ticking = false, scrolled = null, showTop = null;
  const onScroll = () => {
    const y = scrollY;
    const s = y > 30, t = y > 700;
    if (s !== scrolled) document.body.classList.toggle('scrolled', scrolled = s);
    if (t !== showTop) document.body.classList.toggle('show-top', showTop = t);
    prog.style.transform = `scaleX(${docH > 0 ? Math.min(y / docH, 1) : 0})`;
    if (!reduce) par.forEach(p => {
      if (p.top - y > innerHeight * 1.5 || p.top + p.h - y < -innerHeight * .5) return; // off screen
      const mid = p.top - y + p.h / 2 - innerHeight / 2;
      p.el.style.transform = `translate3d(0,${(-mid * p.k).toFixed(1)}px,0)`;
    });
    ticking = false;
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  addEventListener('resize', () => { measure(); onScroll(); }, { passive: true });
  addEventListener('load', () => { measure(); onScroll(); });
  new ResizeObserver(() => { docH = document.documentElement.scrollHeight - innerHeight; }).observe(document.body);
  measure(); onScroll();

  /* ---------- Active nav link ---------- */
  const navLinks = $$('.links a');
  const secObs = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) navLinks.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id));
  }), { rootMargin: '-45% 0px -50% 0px' });
  ['home', 'about', 'products', 'offers', 'contact'].forEach(id => { const s = document.getElementById(id); if (s) secObs.observe(s); });

  /* ---------- Mobile menu ---------- */
  const burger = $('#burger');
  burger.addEventListener('click', () => {
    const open = document.body.classList.toggle('menu-open');
    burger.setAttribute('aria-expanded', open);
  });
  navLinks.forEach(a => a.addEventListener('click', () => { document.body.classList.remove('menu-open'); burger.setAttribute('aria-expanded', false); }));

  /* ---------- 3D tilt + magnetic buttons ---------- */
  if (finePointer && !reduce) {
    $$('[data-tilt]:not(.bottle)').forEach(el => {
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        el.style.transform = `perspective(900px) rotateY(${x * 14}deg) rotateX(${-y * 12}deg)`;
        // Light glare follows the cursor (see .glare-able ::after in main.css)
        el.style.setProperty('--gx', `${(x + .5) * 100}%`);
        el.style.setProperty('--gy', `${(y + .5) * 100}%`);
        el.classList.add('lit');
      });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; el.classList.remove('lit'); });
    });
    $$('.mag').forEach(el => {
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        el.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .18}px,${(e.clientY - r.top - r.height / 2) * .3}px)`;
      });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });
    // Hero bottle follows the cursor across the whole hero
    const hero = $('.hero'), bottle = $('.bottle');
    hero.addEventListener('pointermove', e => {
      const x = e.clientX / innerWidth - .5, y = e.clientY / innerHeight - .5;
      bottle.style.transform = `perspective(900px) rotateY(${x * 22}deg) rotateX(${-y * 14}deg) translate(${x * 18}px,${y * 12}px)`;
    });
    hero.addEventListener('pointerleave', () => { bottle.style.transform = ''; });
  }

  /* ---------- Hero particles (rising herbal sparkles) ---------- */
  const cv = $('#fx');
  if (cv && !reduce) {
    const ctx = cv.getContext('2d');
    let W = 0, H = 0, dots = [], run = true;
    const size = () => {
      const d = Math.min(devicePixelRatio || 1, touch ? 1.5 : 2);
      W = cv.clientWidth; H = cv.clientHeight; cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0);
      const n = Math.round(touch ? Math.min(26, W / 22) : Math.min(70, W / 18));
      dots = Array.from({ length: n }, () => mk(true));
    };
    const mk = init => ({
      x: Math.random() * W, y: init ? Math.random() * H : H + 10,
      r: Math.random() * 2.6 + .6, v: Math.random() * .5 + .15, s: Math.random() * 2 * Math.PI,
      a: Math.random() * .6 + .3, c: Math.random() < .35 ? '68,232,29' : '255,255,255'
    });
    // Pre-render one glowing dot per colour; drawing a cached sprite is far cheaper than shadowBlur per dot
    const sprites = {};
    for (const c of ['68,232,29', '255,255,255']) {
      const s = document.createElement('canvas'), R = 16; s.width = s.height = R * 2;
      const g = s.getContext('2d'), rg = g.createRadialGradient(R, R, 0, R, R, R);
      rg.addColorStop(0, `rgba(${c},1)`); rg.addColorStop(.22, `rgba(${c},1)`); rg.addColorStop(.32, `rgba(${c},.55)`); rg.addColorStop(1, `rgba(${c},0)`);
      g.fillStyle = rg; g.fillRect(0, 0, R * 2, R * 2);
      sprites[c] = s;
    }
    // Time-based motion (same speed at any frame rate); 30 fps and paused mid-scroll on touch devices
    const FRAME_MS = touch ? 1000 / 30 : 0;
    let last = 0;
    const frame = now => {
      if (!run) return;
      requestAnimationFrame(frame);
      if (!now || now - last < FRAME_MS - 2 || (touch && now - lastScrollAt < 160)) { if (!now) last = performance.now(); return; }
      const k = Math.min((now - last) / 16.7, 3); last = now;
      ctx.clearRect(0, 0, W, H);
      for (const p of dots) {
        p.y -= p.v * k; p.s += .02 * k; p.x += Math.sin(p.s) * .35 * k;
        if (p.y < -10) Object.assign(p, mk(false));
        const d = p.r * 4.6; // sprite core is ~22% of its size, matching the old dot radius + glow
        ctx.globalAlpha = p.a * (.6 + .4 * Math.sin(p.s * 2));
        ctx.drawImage(sprites[p.c], p.x - d, p.y - d, d * 2, d * 2);
      }
      ctx.globalAlpha = 1;
    };
    const fxObs = new IntersectionObserver(([e]) => { const was = run; run = e.isIntersecting; if (run && !was) requestAnimationFrame(frame); });
    fxObs.observe(cv);
    const fxRO = new ResizeObserver(size); fxRO.observe(cv);
    size(); requestAnimationFrame(frame);
  }

  /* ---------- Kids dropper counter ---------- */
  const dc = $('#dropCount');
  if (dc && !reduce) { let k = 1; setInterval(() => { k = k === 1 ? 2 : 1; dc.textContent = k; dc.nextSibling.textContent = k === 1 ? ' drop + 5 ml coconut oil' : ' drops + 5 ml coconut oil'; }, 1400); }

  /* ---------- Lazy map + video ---------- */
  const map = $('#map');
  const lazyObs = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const t = e.target;
    if (t === map) {
      const f = document.createElement('iframe');
      f.src = map.dataset.src; f.loading = 'lazy'; f.title = 'MALZ Products India on Google Maps';
      f.referrerPolicy = 'no-referrer-when-downgrade'; map.appendChild(f);
    } else if (t.tagName === 'VIDEO') { t.preload = 'auto'; t.play().catch(() => {}); }
    lazyObs.unobserve(t);
  }), { rootMargin: touch ? '0px' : '300px' }); // phones: load the heavy map only when it's actually on screen
  lazyObs.observe(map);
  $$('video').forEach(v => { if (reduce) v.removeAttribute('autoplay'); else lazyObs.observe(v); });
  // Pause the promo video while it's off screen (saves decoding work and battery on phones)
  const vidObs = new IntersectionObserver(es => es.forEach(e => {
    const v = e.target;
    if (e.isIntersecting) { if (v.preload === 'auto' && !reduce) v.play().catch(() => {}); } else if (!v.paused) v.pause();
  }));
  $$('video').forEach(v => vidObs.observe(v));

  $('#yr').textContent = new Date().getFullYear();

  /* ---------- 3D hero bottle: load three.js only after the page has finished loading ---------- */
  const stage3d = $('.stage');
  const hasWebGL = (() => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } })();
  if (stage3d && hasWebGL && 'noModule' in HTMLScriptElement.prototype) {
    stage3d.classList.add('wants-3d'); // hide the flat photo while the 3D bottle loads
    const fallback = () => stage3d.classList.remove('wants-3d');
    const boot = () => import('./bottle3d.js').catch(fallback);
    const idle = cb => ('requestIdleCallback' in window ? requestIdleCallback(cb, { timeout: 1500 }) : setTimeout(cb, 200));
    if (document.readyState === 'complete') idle(boot); else addEventListener('load', () => idle(boot));
    setTimeout(() => { if (!stage3d.classList.contains('is-3d')) fallback(); }, 9000); // slow network: show the photo
  }
}
