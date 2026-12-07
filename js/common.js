// Shared helpers for the DAB air service site. Plain script: sets window.DU.
(() => {
  // To show the airport's logo in the title, save the file as img/dab-logo.png and set its path here.
  const LOGO_SRC = '';

  const D = window.DAB;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const nf = (v) => (v == null ? '—' : Number(v).toLocaleString('en-US'));
  const sg = (v, d = 1) => (v == null ? '—' : (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(d));
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const mLabel = (m, long) => { const [y, mm] = m.split('-').map(Number); return long ? `${MON[mm - 1]} ${y}` : `${MON[mm - 1]} ’${String(y).slice(2)}`; };

  const LEVELS = ['Strong', 'Stable', 'Watch', 'At risk', 'Lost'];
  const LV = {Strong: {hex: 0xc6ff00, css: '#c6ff00', say: 'Healthy: high traffic on a hub route'},
    Stable: {hex: 0x3d7bff, css: '#3d7bff', say: 'One warning sign'},
    Watch: {hex: 0xffb547, css: '#ffb547', say: 'Two warning signs'},
    'At risk': {hex: 0xff4d6a, css: '#ff4d6a', say: 'Three or four warning signs'},
    Lost: {hex: 0x5d6880, css: '#5d6880', say: 'Ended'}};
  const pillCls = (l) => (l === 'At risk' ? 'risk' : l);

  const AIRLINES = ['Delta', 'American', 'Breeze', 'Avelo', 'JetBlue'];
  const AL_HEX = {Delta: 0xc8102e, American: 0x0078d2, Breeze: 0x00a6a6, Avelo: 0x6b3fa0, JetBlue: 0x0033a0};
  const getAir = () => { try { const v = localStorage.getItem('dab-air') || ''; return AIRLINES.includes(v) ? v : ''; } catch (e) { return ''; } };
  const setAir = (v) => { try { localStorage.setItem('dab-air', v); } catch (e) {} };
  function chips(el, onChange) {
    let cur = getAir();
    const draw = () => {
      el.replaceChildren();
      const lab = document.createElement('span'); lab.className = 'lbl'; lab.textContent = 'Airline'; el.append(lab);
      ['', ...AIRLINES].forEach((a) => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'chip';
        b.innerHTML = a ? `<i style="background:#${AL_HEX[a].toString(16).padStart(6, '0')}"></i>${esc(a)}${a === 'JetBlue' ? ' (gone)' : ''}` : 'All airlines';
        b.setAttribute('aria-pressed', String(a === cur));
        b.onclick = () => { cur = a; setAir(a); draw(); onChange(a); };
        el.append(b);
      });
    };
    draw(); return () => cur;
  }

  // logo slot in the title: the airport's logo if one is set above, else a plain wordmark
  function logo() {
    const el = document.getElementById('logo'); if (!el) return;
    if (LOGO_SRC) {
      const img = new Image(); img.alt = 'Daytona Beach International Airport'; img.onload = () => el.replaceChildren(img); img.src = LOGO_SRC;
    }
  }

  const ICON = {
    plane: 'M120-200v-80l320-200v-220q0-25 17.5-42.5T500-760q25 0 42.5 17.5T560-700v220l320 200v80L560-380v220l80 60v60l-140-40-140 40v-60l80-60v-220L120-200Z',
    pie: 'M520-520h278q-15-110-91.5-186.5T520-798v278Zm-80 438q-150-15-255-127.5T80-480q0-155 105-267.5T440-878v796Zm80 0v-358h358q-14 150-126.5 254T520-82Z',
    pin: 'M480-480q33 0 56.5-23.5T560-560q0-33-23.5-56.5T480-640q-33 0-56.5 23.5T400-560q0 33 23.5 56.5T480-480Zm0 400Q319-217 239.5-334.5T160-552q0-150 96.5-239T480-880q127 0 223.5 89T800-552q0 100-79.5 217.5T480-80Z',
    alert: 'M40-120l440-760 440 760H40Zm440-120q17 0 28.5-11.5T520-280q0-17-11.5-28.5T480-320q-17 0-28.5 11.5T440-280q0 17 11.5 28.5T480-240Zm-40-120h80v-200h-80v200Z',
  };
  function kpi(el, {icon, label, value, unit = '', cmp = '', spark = null, sparkLabel = ''}) {
    el.replaceChildren(); el.className = 'kpi';
    el.insertAdjacentHTML('beforeend', `<span class="kic"><svg viewBox="0 -960 960 960" aria-hidden="true"><path d="${ICON[icon]}"/></svg></span>`);
    const l = document.createElement('div'); l.className = 'kl'; l.textContent = label;
    const v = document.createElement('div'); v.className = 'kv';
    const n = document.createElement('span'); n.className = 'n'; v.append(n);
    String(value).split('').forEach((ch, i) => { const s = document.createElement('span'); s.className = 'dg'; s.style.animationDelay = `${i * 45}ms`; s.textContent = ch; n.append(s); });
    if (unit) { const u = document.createElement('span'); u.className = 'u'; u.textContent = unit; v.append(u); }
    const c = document.createElement('div'); c.className = 'kc'; c.innerHTML = cmp;
    el.append(l, v);
    if (spark) {
      const W = 240, H = 38, mx = Math.max(...spark), mn = Math.min(...spark);
      const x = (i) => (i / (spark.length - 1)) * (W - 6) + 3, y = (vv) => H - 4 - ((vv - mn) / ((mx - mn) || 1)) * (H - 10);
      const pts = spark.map((vv, i) => `${x(i).toFixed(1)},${y(vv).toFixed(1)}`).join(' ');
      el.insertAdjacentHTML('beforeend', `<svg class="spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="${esc(sparkLabel)}"><polygon points="3,${H} ${pts} ${W - 3},${H}" fill="rgba(198,255,0,.1)"/><polyline points="${pts}" fill="none" stroke="#c6ff00" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round"/><circle cx="${x(spark.length - 1)}" cy="${y(spark[spark.length - 1])}" r="3" fill="#c6ff00"/></svg>`);
    }
    el.append(c);
  }

  const tip = () => document.getElementById('tip');
  const showTip = (e, html) => { const t = tip(); if (!t) return; t.innerHTML = html; t.hidden = false; const w = t.offsetWidth, h = t.offsetHeight; t.style.left = Math.min(innerWidth - w - 8, e.clientX + 14) + 'px'; t.style.top = Math.min(innerHeight - h - 8, e.clientY + 14) + 'px'; };
  const hideTip = () => { const t = tip(); if (t) t.hidden = true; };

  // what a route's passengers figure means
  const paxLine = (r) => r.dest === 'JFK' ? '2,795 departing passengers in its first month (Dec 2025)'
    : r.pax2025 == null ? 'No 2025 route figure in the data' : `${nf(r.pax2025)} departing passengers in 2025`;
  const perDay = (r) => (r.dest === 'JFK' || r.per_day == null ? '—' : nf(r.per_day));
  const miles = (r) => nf(r.distance ?? r.gc_miles);

  function routeCard(r) {
    const fl = r.flags.length ? r.flags.map((f) => `<li>${esc(f)}</li>`).join('') : '<li class="none">No warning signs: a hub route with daily flights and high traffic.</li>';
    return `<div class="ctag">Daytona Beach → ${esc(r.dest)} · ${esc(r.airline)}</div><h3>${esc(r.city)}</h3>
      <p class="csub">${esc(r.schedule)}</p>
      <span class="pill ${pillCls(r.level)}">${esc(r.level)}</span>
      <div class="cgrid" style="margin-top:10px">
        <div><b>${r.dest === 'JFK' ? '2,795' : nf(r.pax2025)}</b><span>${r.dest === 'JFK' ? 'Departing, Dec 2025 only' : 'Departing passengers, 2025'}</span></div>
        <div><b>${perDay(r)}</b><span>Departing a day, 2025</span></div>
        <div><b>${miles(r)} mi</b><span>Distance</span></div>
        <div><b>${r.hub ? 'Yes' : 'No'}</b><span>Airline hub at the other end</span></div>
      </div>
      <p class="ctext">${esc(r.note)}</p>
      ${r.level === 'Lost' ? '' : `<h4>Warning signs (${r.flags.length})</h4><ul class="flags">${fl}</ul>`}
      <p class="ask"><b>What the airport can do:</b> ${esc(r.ask)}</p>`;
  }

  // flight band: small planes crossing the header on dashed trails (SMIL motion, still under reduced motion)
  const PLANE = 'M4 16h40l10-3c2-.5 3 .5 2 1.5L50 17H8zM22 16 34 4h4l-6 12zM22 17l10 9h4l-5-9zM6 16l-3-8h3l5 8z';
  function flightBand(el, words) {
    if (!el) return;
    const red = matchMedia('(prefers-reduced-motion: reduce)').matches;
    // trails in fractions of the band's width, so the drawing is never stretched
    const T = [[[-0.04, 52], [0.26, 6], [0.62, 70], [1.04, 20], 'l', 16, 0, 0.95], [[-0.04, 30], [0.3, 64], [0.7, 0], [1.04, 44], '', 21, 6, 0.72], [[-0.04, 60], [0.4, 40], [0.64, 10], [1.04, 8], '', 27, 13, 0.72]];
    let lastW = 0;
    const draw = () => {
      const W = Math.round(el.clientWidth), H = el.clientHeight || 64; if (!W || W === lastW) return; lastW = W;
      const k = H / 64, P = (p) => `${(p[0] * W).toFixed(1)} ${(p[1] * k).toFixed(1)}`;
      const d = T.map((t) => `M${P(t[0])} C ${P(t[1])}, ${P(t[2])}, ${P(t[3])}`);
      el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">${T.map((t, i) => `<path class="trail ${t[4]}" d="${d[i]}"/>`).join('')}
        ${(words || []).map((w, i) => `<text x="${(0.1 + i * 0.3) * W}" y="${i % 2 ? H - 6 : 14}">${esc(w)}</text>`).join('')}
        ${T.map((t, i) => `<g${red ? ` transform="translate(${(0.35 + i * 0.22) * W} ${32 * k})"` : ''}><path d="${PLANE}" fill="${t[4] ? '#c6ff00' : '#7ea2ff'}" transform="scale(${t[7] * k}) translate(-30 -15)"/>${red ? '' : `<animateMotion dur="${t[5]}s" begin="-${t[6]}s" repeatCount="indefinite" rotate="auto" path="${d[i]}"/>`}</g>`).join('')}</svg>`;
    };
    draw(); new ResizeObserver(draw).observe(el);
  }

  // level counts for the active filter
  const inAir = (a) => (r) => !a || r.airline === a;
  window.DU = {D, LOGO_SRC, flightBand, esc, nf, sg, mLabel, MON, LEVELS, LV, pillCls, AIRLINES, AL_HEX, getAir, setAir, chips, logo, kpi, showTip, hideTip, paxLine, perDay, miles, routeCard, inAir};
  logo();
})();
