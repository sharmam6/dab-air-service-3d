// Header showcase: five slides, each one headline number from the data with a small drawing behind it.
// Slides sit in a native horizontal scroller, so phones can swipe; autoplay holds on hover, focus and when off screen.
const HOLD = 6;
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
// slide 1 is a looping clip of the 3D map (video/dab-loop.mp4), rendered from this site's own scene

export function initShowcase(root, D) {
  const nf = (v) => Number(v).toLocaleString('en-US');
  const $ = (s) => root.querySelector(s);
  const track = $('.sc-track'), dotsBox = $('.sc-dots'), info = $('.sc-info'), playBtn = $('.sc-play');
  const k = D.kpi, mo = D.monthly;

  // drawings, 400 x 200
  const area = (() => {
    const mx = Math.max(...mo.map((m) => m.pax)), mn = Math.min(...mo.map((m) => m.pax));
    const x = (i) => 10 + (i / (mo.length - 1)) * 380, y = (v) => 150 - ((v - mn) / (mx - mn)) * 110;
    const pts = mo.map((m, i) => `${x(i).toFixed(1)},${y(m.pax).toFixed(1)}`).join(' ');
    const i26 = mo.findIndex((m) => m.m === '2026-01');
    return `<rect x="${x(i26)}" y="20" width="${390 - x(i26)}" height="180" fill="rgba(198,255,0,.08)"/>
      <polygon points="10,200 ${pts} 390,200" fill="url(#ga)"/><polyline points="${pts}" fill="none" stroke="#c6ff00" stroke-width="2.5" stroke-linejoin="round"/>
      <text x="${x(i26) + 6}" y="36" fill="#c6ff00" font-size="12" font-weight="700">2026</text>`;
  })();
  const donut = (() => {
    const share = k.delta_share_2025 / 100, R = 62, C = 2 * Math.PI * R;
    return `<g transform="translate(300 82)"><circle r="${R}" fill="none" stroke="rgba(47,107,255,.35)" stroke-width="22"/>
      <circle r="${R}" fill="none" stroke="#c6ff00" stroke-width="22" stroke-dasharray="${(C * share).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90)"/>
      <text text-anchor="middle" y="6" fill="#eef3ff" font-size="15" font-weight="700">Delta</text></g>`;
  })();
  const arcs = `<g fill="none" stroke-width="2.5"><path d="M330 175 Q 250 20 120 40" stroke="#5d6880" stroke-dasharray="7 6"/><path d="M330 175 Q 280 40 170 22" stroke="#5d6880" stroke-dasharray="7 6"/><path d="M330 175 Q 230 60 80 70" stroke="#5d6880" stroke-dasharray="7 6"/></g>
    <circle cx="330" cy="175" r="7" fill="#c6ff00"/><g fill="#9fb0cf" font-size="12" font-weight="700"><text x="64" y="64">HPN</text><text x="104" y="34">JFK</text><text x="156" y="16">BOS</text></g>`;
  const bars = (() => {
    const last = mo.slice(-12), mx = Math.max(...last.map((m) => m.pax));
    return last.map((m, i) => { const h = (m.pax / mx) * 130, best = m.m === k.best_month; return `<rect x="${170 + i * 18}" y="${165 - h}" width="13" height="${h}" rx="2" fill="${best ? '#c6ff00' : 'rgba(47,107,255,.75)'}"/>`; }).join('');
  })();
  const dots = (() => {
    const order = ['Strong', 'Strong', 'Stable', 'Stable', 'Watch', 'Watch', 'At risk', 'At risk', 'At risk', 'At risk'];
    const col = {Strong: '#c6ff00', Stable: '#3d7bff', Watch: '#ffb547', 'At risk': '#ff4d6a'};
    return order.map((l, i) => `<circle cx="${210 + (i % 5) * 36}" cy="${50 + Math.floor(i / 5) * 40}" r="13" fill="${col[l]}" ${l === 'Watch' || l === 'At risk' ? '' : 'opacity=".35"'}/>`).join('');
  })();
  const SL = [
    {cat: 'Watch it fly', big: `${k.destinations_now} routes`, sub: 'still on sale from Daytona Beach, flown live on the 3D map below', name: 'The whole network in one loop: every plane is a route still flying', video: 'video/dab-loop.mp4'},
    {cat: 'Growth', big: `+${k.ytd_change_pct}%`, sub: `Departing passengers, Jan–Aug 2026 against the same months of 2025`, name: `${nf(k.ytd2026)} passengers left DAB in the first eight months of 2026`, art: area},
    {cat: 'Who flies here', big: `${k.delta_share_2025}%`, sub: 'of 2025 departing passengers flew Delta', name: 'One airline carries more than half the airport', art: donut},
    {cat: 'Lost in 2026', big: '3 nonstops', sub: 'White Plains in May; JFK and Boston on Sep 9', name: 'The New York area has no nonstop left', art: arcs},
    {cat: 'Peak season', big: nf(k.best_month_pax), sub: 'departing passengers in April 2026, the best month in the data', name: `March to May 2026 was up ${k.peak_change_pct}% on 2025`, art: bars},
    {cat: 'Route health', big: `${k.watch_or_risk} of ${k.destinations_now}`, sub: 'routes still flying show two or more warning signs', name: 'Most of the network is small, thin or on one airline', art: dots},
  ];
  const N = SL.length;
  track.innerHTML = SL.map((s, i) => `<figure class="sc-slide" role="group" aria-roledescription="slide" aria-label="${i + 1} of ${N}: ${s.cat}">
    <svg viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="ga" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#2f6bff" stop-opacity=".6"/><stop offset="1" stop-color="#2f6bff" stop-opacity="0"/></linearGradient>
    <radialGradient id="gb${i}" cx="80%" cy="10%" r="90%"><stop offset="0" stop-color="#10245e"/><stop offset="1" stop-color="#03050a"/></radialGradient></defs>
    <rect width="400" height="200" fill="url(#gb${i})"/>${s.art || ''}</svg>
    ${s.video ? `<video src="${s.video}" muted loop playsinline preload="metadata" aria-hidden="true"></video><button class="sc-watch" type="button" data-tour><i aria-hidden="true">▶</i>Watch the tour <span>0:30</span></button>` : ''}
    <div class="sc-big"><b>${s.big}</b><span>${s.sub}</span></div></figure>`).join('');
  // the looping clip plays only while its slide shows and motion is allowed
  const vids = [...track.querySelectorAll('video')];
  const syncVid = () => vids.forEach((v) => { if (!reduce && cur === 0 && onScreen) v.play().catch(() => {}); else v.pause(); });
  track.querySelectorAll('[data-tour]').forEach((b) => b.addEventListener('click', () => { const t = document.getElementById('tour'); if (t) { t.scrollIntoView({behavior: reduce ? 'auto' : 'smooth', block: 'center'}); const v = t.querySelector('video'); if (v) { v.currentTime = 0; v.play().catch(() => {}); } } }));
  dotsBox.innerHTML = SL.map((s, i) => `<button type="button" data-i="${i}" aria-label="Show slide ${i + 1}: ${s.cat}"><i><b></b></i></button>`).join('');
  const dotEls = [...dotsBox.children];

  function paint(i) {
    $('.sc-cat').textContent = `${SL[i].cat} · ${i + 1} of ${N}`;
    $('.sc-name').textContent = SL[i].name;
    dotEls.forEach((d, j) => { d.setAttribute('aria-current', j === i ? 'true' : 'false'); d.querySelector('b').style.width = '0%'; });
    info.classList.remove('swap'); void info.offsetWidth; info.classList.add('swap');
  }
  let cur = 0, held = 0, playing = !reduce, hover = false, keyFocus = false, onScreen = true, settle = 0;
  const at = () => Math.max(0, Math.min(N - 1, Math.round(track.scrollLeft / Math.max(1, track.clientWidth))));
  const go = (i) => { i = (i + N) % N; held = 0; track.scrollTo({left: i * track.clientWidth, behavior: reduce ? 'auto' : 'smooth'}); };
  track.addEventListener('scroll', () => { clearTimeout(settle); settle = setTimeout(() => { const i = at(); if (i !== cur) { cur = i; held = 0; paint(cur); syncVid(); } }, 90); }, {passive: true});
  window.addEventListener('resize', () => track.scrollTo({left: cur * track.clientWidth}));
  dotEls.forEach((d) => d.addEventListener('click', () => go(+d.dataset.i)));
  $('.sc-prev').addEventListener('click', () => go(cur - 1));
  $('.sc-next').addEventListener('click', () => go(cur + 1));
  track.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') { e.preventDefault(); go(cur + 1); } if (e.key === 'ArrowLeft') { e.preventDefault(); go(cur - 1); } });
  root.addEventListener('pointerenter', () => { hover = true; }); root.addEventListener('pointerleave', () => { hover = false; });
  root.addEventListener('focusin', () => { keyFocus = root.matches(':focus-within') && document.activeElement !== playBtn; });
  root.addEventListener('focusout', () => { keyFocus = false; });
  new IntersectionObserver((es) => { onScreen = es[0].isIntersecting; syncVid(); }).observe(root);
  const setPlay = (p) => { playing = p; playBtn.textContent = p ? '❚❚' : '▶'; playBtn.setAttribute('aria-label', p ? 'Pause the slideshow' : 'Play the slideshow'); };
  setPlay(playing); playBtn.addEventListener('click', () => setPlay(!playing));
  let last = performance.now();
  const tick = (now) => {
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (playing && !hover && !keyFocus && onScreen && !document.hidden) {
      held += dt; dotEls[cur].querySelector('b').style.width = `${Math.min(100, (held / HOLD) * 100)}%`;
      if (held >= HOLD) go(cur + 1);
    }
    requestAnimationFrame(tick);
  };
  paint(0); requestAnimationFrame(tick);
}
