// Shared 3D stage: renderer, camera, orbit controls, picking, labels, camera flights.
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';

export const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

export function createStage(box, {home = [0, 60, 70], target = [0, 0, 0], dark = true, shadows = false, fov = 40, maxDist = 220} = {}) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 1200);
  const renderer = new THREE.WebGLRenderer({antialias: true, alpha: true});
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = dark ? 1.15 : 1.0;
  renderer.shadowMap.enabled = shadows; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  box.append(renderer.domElement);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.maxPolarAngle = Math.PI / 2.15; controls.minDistance = 4; controls.maxDistance = maxDist;
  const HOME = {pos: new THREE.Vector3(...home), tar: new THREE.Vector3(...target)};
  camera.position.copy(HOME.pos); controls.target.copy(HOME.tar);

  const fit = () => {
    const w = box.clientWidth || 1, h = box.clientHeight || 1;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    const k = Math.min(1.9, Math.max(1, 1.5 / camera.aspect));     // pull back on narrow screens
    HOME.k = k;
  };
  fit(); new ResizeObserver(fit).observe(box);
  const homePos = () => HOME.tar.clone().add(HOME.pos.clone().sub(HOME.tar).multiplyScalar(HOME.k || 1));
  camera.position.copy(homePos());

  const pickables = [], tickers = [];
  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
  let onPick = () => {}, onHover = () => {}, hover = null;
  const hit = (e) => {
    const r = renderer.domElement.getBoundingClientRect();
    mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(mouse, camera);
    const h = ray.intersectObjects(pickables, true).find((x) => findPick(x.object));
    return h ? findPick(h.object) : null;
  };
  const findPick = (o) => { while (o) { if (o.userData && o.userData.pick) return o; o = o.parent; } return null; };
  renderer.domElement.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    const p = hit(e); renderer.domElement.style.cursor = p ? 'pointer' : 'grab';
    if (p !== hover) { hover = p; }
    onHover(p ? p.userData.pick : null, e);
  });
  renderer.domElement.addEventListener('pointerleave', () => { hover = null; onHover(null); });
  let down = null;
  renderer.domElement.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; });
  renderer.domElement.addEventListener('pointerup', (e) => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
    const p = hit(e); onPick(p ? p.userData.pick : null, p);
  });

  // camera flights
  let fly = null;
  const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  function flyTo(tar, offset) {
    const to = tar.clone(), pos = tar.clone().add(offset);
    if (reduce) { controls.target.copy(to); camera.position.copy(pos); return; }
    fly = {t: 0, fp: camera.position.clone(), ft: controls.target.clone(), tp: pos, tt: to};
  }
  const reset = () => flyTo(HOME.tar, homePos().sub(HOME.tar));

  const clock = new THREE.Clock();
  const loop = () => {
    const dt = Math.min(clock.getDelta(), 0.05), now = clock.elapsedTime;
    tickers.forEach((f) => f(dt, now));
    if (fly) {
      fly.t = Math.min(1, fly.t + dt / 1.1); const e = ease(fly.t);
      controls.target.lerpVectors(fly.ft, fly.tt, e); camera.position.lerpVectors(fly.fp, fly.tp, e);
      if (fly.t >= 1) fly = null;
    }
    controls.update(); renderer.render(scene, camera);
  };
  renderer.setAnimationLoop(loop);
  // stop drawing while the stage is off screen, so two 3D views on one page stay light
  const pause = () => renderer.setAnimationLoop(null);
  const resume = () => { clock.getDelta(); renderer.setAnimationLoop(loop); };

  return {THREE, scene, camera, renderer, controls, pickables, tickers, flyTo, reset, pause, resume,
    set onPick(f) { onPick = f; }, set onHover(f) { onHover = f; }};
}

// text sprite: crisp pill label
export function label(text, {size = 0.9, color = '#16181d', bg = 'rgba(255,255,255,.94)', font = '700 40px Manrope, system-ui, sans-serif'} = {}) {
  const c = document.createElement('canvas'), g = c.getContext('2d');
  g.font = font; const w = Math.ceil(g.measureText(text).width) + 40; c.width = w; c.height = 64;
  g.font = font; g.fillStyle = bg; g.beginPath(); g.roundRect(2, 4, w - 4, 56, 28); g.fill();
  g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, 34);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({map: tex, transparent: true, depthWrite: false}));
  s.scale.set(size * w / 64, size, 1); s.renderOrder = 5;
  return s;
}
