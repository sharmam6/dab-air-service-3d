// The 3D route map: night map of the eastern US, every DAB route as a flight path, planes with contrails,
// the DAB column for one month, nearby airports, and a ride-along camera. Used by the page and by the video recorder.
import * as THREE from 'three';
import {createStage, label, reduce} from './stage.js';
import {makePlane} from './planes.js';

export const LIME = 0xc6ff00, COBALT = 0x2f6bff;

export function buildMap(el, {D, U, autoMonth = true, onMonth = () => {}} = {}) {
  const ROUTES = D.routes, live = (r) => r.level !== 'Lost', AP = D.airports;
  const [[bx0, by0], [bx1, by1]] = D.map.bounds, MS = 0.1, cx = (bx0 + bx1) / 2, cy = (by0 + by1) / 2;
  const MW = (bx1 - bx0) * MS, MH = (by1 - by0) * MS;
  const W3 = (x, y) => new THREE.Vector3((x - cx) * MS, 0, (y - cy) * MS);
  const apPos = (c) => W3(AP[c].x, AP[c].y);
  const bb = new THREE.Box3(); ['DAB', ...ROUTES.map((r) => r.dest)].forEach((c) => bb.expandByPoint(apPos(c)));
  const tgt = bb.getCenter(new THREE.Vector3());
  const S = createStage(el, {home: [tgt.x + 3, 30, tgt.z + 33], target: [tgt.x + 3, 0, tgt.z + 6], dark: true, maxDist: 170});
  const {scene, camera, controls} = S;
  scene.add(new THREE.HemisphereLight(0xdfe6ff, 0x03050a, 1.5));
  const sun = new THREE.DirectionalLight(0xffffff, 1.8); sun.position.set(-30, 60, 40); scene.add(sun);
  scene.fog = new THREE.Fog(0x03050a, 70, 190);

  { // map texture: midnight ocean, a faint cobalt grid, dark land, cobalt coastline
    const cw = 2048, ch = Math.round(cw * (by1 - by0) / (bx1 - bx0)), k = cw / (bx1 - bx0);
    const c = document.createElement('canvas'); c.width = cw; c.height = ch; const g = c.getContext('2d');
    g.fillStyle = '#03050a'; g.fillRect(0, 0, cw, ch);
    g.strokeStyle = 'rgba(47,107,255,.08)'; g.lineWidth = 1;
    for (let x = 0; x < cw; x += 48) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, ch); g.stroke(); }
    for (let y = 0; y < ch; y += 48) { g.beginPath(); g.moveTo(0, y); g.lineTo(cw, y); g.stroke(); }
    g.setTransform(k, 0, 0, k, -bx0 * k, -by0 * k);
    g.fillStyle = '#0b1220'; g.fill(new Path2D(D.map.land));
    g.strokeStyle = '#1a2740'; g.lineWidth = 0.55; g.stroke(new Path2D(D.map.borders));
    g.strokeStyle = 'rgba(47,107,255,.75)'; g.lineWidth = 0.9; g.stroke(new Path2D(D.map.coast));
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(MW, MH), new THREE.MeshStandardMaterial({map: tex, roughness: 0.95}));
    plane.rotation.x = -Math.PI / 2; scene.add(plane);
    const base = new THREE.Mesh(new THREE.BoxGeometry(MW + 0.6, 1.2, MH + 0.6), new THREE.MeshStandardMaterial({color: 0x02040a, roughness: 1}));
    base.position.y = -0.68; scene.add(base);
  }
  const UP = new THREE.Vector3(0, 1, 0), DAB = apPos('DAB');
  const arc = (d) => {
    const A = DAB, B = apPos(d), dist = A.distanceTo(B), h = Math.min(11, 1.2 + dist * 0.24);
    return new THREE.CubicBezierCurve3(A, A.clone().lerp(B, 0.25).addScaledVector(UP, h), A.clone().lerp(B, 0.75).addScaledVector(UP, h), B);
  };
  const lbl = (t, o = {}) => label(t, {font: '700 40px Inter, system-ui, sans-serif', ...o});

  // DAB: lime puck, pulsing rings, cobalt column for the month
  const dabG = new THREE.Group(); dabG.position.copy(DAB); scene.add(dabG);
  const dabPuck = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.16, 32), new THREE.MeshStandardMaterial({color: LIME, emissive: LIME, emissiveIntensity: 0.6}));
  dabPuck.position.y = 0.08; dabPuck.userData.pick = {kind: 'dab'}; dabG.add(dabPuck); S.pickables.push(dabPuck);
  const rings = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.66, 48), new THREE.MeshBasicMaterial({color: LIME, transparent: true, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false})); m.rotation.x = -Math.PI / 2; m.position.y = 0.04; dabG.add(m); return m; });
  const colGeo = new THREE.CylinderGeometry(0.3, 0.3, 1, 24); colGeo.translate(0, 0.5, 0);
  const col = new THREE.Mesh(colGeo, new THREE.MeshStandardMaterial({color: COBALT, emissive: COBALT, emissiveIntensity: 0.9, transparent: true, opacity: 0.92}));
  col.position.y = 0.16; col.userData.pick = {kind: 'dab'}; dabG.add(col); S.pickables.push(col);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.08, 24), new THREE.MeshBasicMaterial({color: LIME, toneMapped: false})); dabG.add(cap);
  const dabLb = lbl('DAB', {size: 1.0, bg: 'rgba(198,255,0,.95)', color: '#05070c'}); dabLb.position.set(-1.6, 0.9, 0.8); dabG.add(dabLb);
  let colLb = null, mi = D.monthly.length - 1, colShow = true, colLbShow = true;
  const MAXP = Math.max(...D.monthly.map((m) => m.pax)), COLH = 7;

  // 60-mile ring and nearby airports
  const hav = (a, b) => { const R = 3958.8, r = Math.PI / 180, dl = (b.lat - a.lat) * r, dn = (b.lon - a.lon) * r; const q = Math.sin(dl / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dn / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(q)); };
  const perMile = apPos('JAX').distanceTo(DAB) / hav(AP.DAB, AP.JAX);
  {
    const pts = []; for (let i = 0; i <= 96; i++) { const a = (i / 96) * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a) * 60 * perMile, 0.05, Math.sin(a) * 60 * perMile).add(DAB)); }
    const ring = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineDashedMaterial({color: LIME, dashSize: 0.25, gapSize: 0.18, transparent: true, opacity: 0.6, toneMapped: false}));
    ring.computeLineDistances(); scene.add(ring);
  }
  const nearG = {};
  Object.entries(D.nearby).forEach(([code, mi2]) => {
    const g = new THREE.Group(); g.position.copy(apPos(code)); scene.add(g); nearG[code] = g;
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.12, 24), new THREE.MeshStandardMaterial({color: 0x5d6880, roughness: 0.6}));
    p.position.y = 0.06; p.userData.pick = {kind: 'near', code, mi: mi2}; g.add(p); S.pickables.push(p);
    const l = lbl(`${code} · ${mi2} mi`, {size: 0.72, bg: 'rgba(5,7,12,.85)', color: '#9fb0cf'});
    l.position.set(code === 'SFB' ? -2.4 : code === 'MCO' ? -0.4 : 0, 0.7, code === 'MCO' ? 1.0 : 0); g.add(l);
  });

  // routes: path, hit tube, destination puck, label, planes with contrails, flow dots
  const maxPax = Math.max(...ROUTES.map((r) => r.pax2025 || 0));
  const thick = (r) => (r.pax2025 ? 0.05 + 0.16 * Math.sqrt(r.pax2025 / maxPax) : 0.05);
  const nPlanes = (r) => (!live(r) ? 1 : r.per_day > 400 ? 5 : r.per_day > 150 ? 3 : 1);   // more planes = more daily passengers
  const TRAIL = 16;
  const objs = ROUTES.map((r, ri) => {
    const curve = arc(r.dest), c = U.LV[r.level].hex, o = {r, curve, planes: [], dots: [], len: curve.getLength()};
    if (live(r)) o.path = new THREE.Mesh(new THREE.TubeGeometry(curve, 72, thick(r), 8, false), new THREE.MeshBasicMaterial({color: c, transparent: true, opacity: 0.85, toneMapped: false}));
    else { o.path = new THREE.Line(new THREE.BufferGeometry().setFromPoints(curve.getPoints(90)), new THREE.LineDashedMaterial({color: c, dashSize: 0.5, gapSize: 0.35, transparent: true, opacity: 0.95, toneMapped: false})); o.path.computeLineDistances(); }
    o.hit = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.5, 5, false), new THREE.MeshBasicMaterial({visible: false}));
    o.hit.userData.pick = {kind: 'route', r};
    scene.add(o.path, o.hit); S.pickables.push(o.hit);
    const g = new THREE.Group(); g.position.copy(apPos(r.dest)); scene.add(g); o.ap = g;
    const puck = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.12, 24), new THREE.MeshStandardMaterial({color: c, emissive: c, emissiveIntensity: live(r) ? 0.55 : 0.1, transparent: !live(r), opacity: live(r) ? 1 : 0.6}));
    puck.position.y = 0.06; puck.userData.pick = {kind: 'route', r}; g.add(puck); S.pickables.push(puck);
    const l = lbl(r.dest, {size: 0.95, bg: live(r) ? 'rgba(5,7,12,.88)' : 'rgba(40,46,60,.8)', color: live(r) ? '#eef3ff' : '#9fb0cf'}); l.position.y = 0.95; g.add(l);
    const col3 = new THREE.Color(c);
    for (let i = 0; i < nPlanes(r); i++) {
      const p = makePlane({tail: live(r) ? c : 0x5d6880, ghost: !live(r), ghostColor: 0x5d6880}); p.scale.setScalar(0.042); p.userData.pick = {kind: 'route', r};
      scene.add(p); S.pickables.push(p);
      const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TRAIL * 3), 3));
      const cols = new Float32Array(TRAIL * 3); for (let k = 0; k < TRAIL; k++) { const f = Math.pow(1 - k / TRAIL, 1.6) * (live(r) ? 0.9 : 0.35); cols[k * 3] = (0.55 + 0.45 * col3.r) * f; cols[k * 3 + 1] = (0.55 + 0.45 * col3.g) * f; cols[k * 3 + 2] = (0.55 + 0.45 * col3.b) * f; }
      tg.setAttribute('color', new THREE.BufferAttribute(cols, 3));
      const trail = new THREE.Line(tg, new THREE.LineBasicMaterial({vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false}));
      trail.frustumCulled = false; scene.add(trail);
      o.planes.push({mesh: p, trail, u: (i / nPlanes(r)) * 2 + ri * 0.37, speed: (live(r) ? 5.5 : 2.2) / o.len});
    }
    if (live(r)) {
      const n = 2 + Math.round(7 * Math.sqrt((r.pax2025 || 1500) / maxPax));
      for (let i = 0; i < n; i++) {
        const m = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), new THREE.MeshBasicMaterial({color: 0xffffff, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false}));
        scene.add(m); o.dots.push({m, off: i / n, speed: 3.2 / o.len});
      }
    }
    return o;
  });

  // motion
  const X1 = new THREE.Vector3(1, 0, 0), tmp = new THREE.Vector3(), pt = new THREE.Vector3();
  const clampT = (t) => Math.min(0.999, Math.max(0.001, t));
  function placePlanes(dt) {
    objs.forEach((o) => o.planes.forEach((p) => {
      p.u = (p.u + dt * p.speed) % 2;
      const back = p.u > 1, t = back ? 2 - p.u : p.u;
      o.curve.getPointAt(clampT(t), p.mesh.position); p.mesh.position.y = Math.max(p.mesh.position.y, 0.25);
      tmp.copy(o.curve.getTangentAt(clampT(t))).normalize(); if (back) tmp.negate();
      p.mesh.quaternion.setFromUnitVectors(X1, tmp);
      p.dir = tmp.clone(); p.t = t; p.back = back;
      const a = p.trail.geometry.attributes.position, step = 0.9 / o.len;   // trail: points behind the plane along its path
      for (let k = 0; k < TRAIL; k++) { const tt = clampT(back ? t + k * step : t - k * step); o.curve.getPointAt(tt, pt); a.setXYZ(k, pt.x, Math.max(pt.y, 0.22), pt.z); }
      a.needsUpdate = true;
    }));
  }
  function placeDots(now) {
    objs.forEach((o) => o.dots.forEach((d) => { const t = (now * d.speed + d.off) % 1; o.curve.getPointAt(t, d.m.position); d.m.material.opacity = 0.2 + 0.8 * Math.sin(Math.PI * t); }));
  }
  function setMonth(i, instant) {
    mi = i; const m = D.monthly[i];
    col.userData.target = 0.2 + (m.pax / MAXP) * COLH; if (instant) col.scale.y = col.userData.target;
    if (colLb) { dabG.remove(colLb); colLb.material.map.dispose(); colLb.material.dispose(); }
    colLb = lbl(`${U.mLabel(m.m)} · ${U.nf(m.pax)}`, {size: 0.8, bg: 'rgba(198,255,0,.95)', color: '#05070c'}); colLb.visible = colShow && colLbShow; dabG.add(colLb);
    onMonth(i, m);
  }
  let playing = !reduce, monT = 0, ride = null;
  const camGoal = new THREE.Vector3(), tarGoal = new THREE.Vector3(), side = new THREE.Vector3();
  function rideStep(dt) {
    if (!ride) return;
    const p = ride.p.mesh.position, d = ride.p.dir || X1;
    side.crossVectors(d, UP).normalize();
    tarGoal.copy(p).addScaledVector(d, 1.2);
    camGoal.copy(p).addScaledVector(d, -5.5).addScaledVector(side, 5).add(new THREE.Vector3(0, 3.6, 0));   // three-quarter chase view
    const k = dt >= 1 ? 1 : Math.min(1, dt * 4);
    camera.position.lerp(camGoal, k); controls.target.lerp(tarGoal, k);
  }
  function step(dt, now) {
    rings.forEach((r, i) => { const t = ((now * 0.5) + i / 3) % 1; r.scale.setScalar(1 + t * 5); r.material.opacity = 0.8 * (1 - t); });
    col.scale.y += ((col.userData.target || 1) - col.scale.y) * Math.min(1, dt * 6);
    cap.position.y = 0.16 + col.scale.y;
    if (colLb) colLb.position.set(0, col.scale.y + 0.85, 0);
    if (playing) {
      placePlanes(dt); placeDots(now);
      if (autoMonth) { monT += dt; if (monT > 1.3) { monT = 0; setMonth((mi + 1) % D.monthly.length); } }
    }
    rideStep(dt);
  }
  S.tickers.push(step);
  setMonth(mi, true); placePlanes(0); placeDots(0);

  const API = {
    S, scene, camera, controls, objs, DAB, apPos, nearG, routes: ROUTES, step, placePlanes,
    get month() { return mi; }, setMonth,
    showColumn(v, lab = v) { colShow = v; colLbShow = lab; col.visible = v; cap.visible = v; if (colLb) colLb.visible = v && lab; },
    showNearLabels(v) { Object.values(nearG).forEach((g) => g.children.forEach((c) => { if (c.isSprite) c.visible = v; })); },
    get playing() { return playing; }, setPlaying(v) { playing = v; }, resetMonthTimer() { monT = 0; },
    applyAir(air) {
      objs.forEach((o) => {
        const on = !air || o.r.airline === air;
        [o.path, o.hit, o.ap].forEach((x) => { x.visible = on; });
        o.planes.forEach((p) => { p.mesh.visible = on; p.trail.visible = on; }); o.dots.forEach((d) => { d.m.visible = on; });
      });
    },
    // ride along with the first plane on a route (or the busiest route)
    ride(r) {
      const o = objs.find((x) => x.r === r) || objs.find((x) => x.planes.length && x.planes[0].mesh.visible && live(x.r)) || objs[0];
      ride = {o, p: o.planes[0]}; controls.enabled = false; return o.r;
    },
    get riding() { return ride ? ride.o.r : null; },
    snapRide() { rideStep(1); },
    stopRide() { ride = null; controls.enabled = true; },
    flyRoute(r) { const o = objs.find((x) => x.r === r); S.flyTo(o.curve.getPoint(0.5).setY(0), new THREE.Vector3(0, 26, 24)); },
    flyDab() { S.flyTo(DAB.clone(), new THREE.Vector3(0, 9, 11)); },
    flyNear(code) { S.flyTo(apPos(code), new THREE.Vector3(0, 9, 11)); },
    flyFlorida() { S.flyTo(DAB.clone().add(new THREE.Vector3(-2, 0, 1)), new THREE.Vector3(0, 13, 15)); },
  };
  return API;
}
