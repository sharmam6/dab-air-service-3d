// A generic twin-engine airliner built from simple shapes. No airline's livery.
// Nose points to +x, up is +y, about 36 units long; scale the group to fit a scene.
import * as THREE from 'three';

const M = (color, o = {}) => new THREE.MeshStandardMaterial({color, roughness: 0.4, metalness: 0.1, ...o});

function wingShape(rootX, rootC, tipC, half, sweep) {
  const s = new THREE.Shape();
  s.moveTo(rootX, 0);
  s.lineTo(rootX - sweep, half);
  s.lineTo(rootX - sweep - tipC, half);
  s.lineTo(rootX - rootC, 0);
  s.lineTo(rootX - sweep - tipC, -half);
  s.lineTo(rootX - sweep, -half);
  s.closePath();
  return s;
}
function slab(shape, t) { const g = new THREE.ExtrudeGeometry(shape, {depth: t, bevelEnabled: false}); g.translate(0, 0, -t / 2); return g; }

export function makePlane({tail = 0x2f6bff, ghost = false, ghostColor = 0x5d6880} = {}) {
  const L = 36, R = 1.9;
  const gm = new THREE.MeshBasicMaterial({color: ghostColor, transparent: true, opacity: 0.4, depthWrite: false});
  const body = ghost ? gm : M(0xf4f6f8), fin = ghost ? gm : M(tail, {roughness: 0.35}), grey = ghost ? gm : M(0xc9d0d8, {metalness: 0.35}), dark = ghost ? gm : M(0x1d2733, {roughness: 0.2, metalness: 0.5});
  const g = new THREE.Group();
  const add = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };

  // fuselage: lathe profile tail (0) to nose (1), laid along +x
  const prof = [[0.06, 0], [0.4, 0.08], [0.85, 0.2], [1, 0.3], [1, 0.84], [0.9, 0.92], [0.62, 0.97], [0.25, 0.995], [0.02, 1]]
    .map(([r, a]) => new THREE.Vector2(r * R, a * L));
  const fg = new THREE.LatheGeometry(prof, 24); fg.translate(0, -L / 2, 0); fg.rotateZ(-Math.PI / 2);
  add(fg, body);
  const X = (a) => a * L - L / 2;
  if (!ghost) { // cockpit windows and a belly stripe in the tail colour
    add(new THREE.BoxGeometry(1.2, 0.5, 2.2), dark, X(0.95), R * 0.45, 0);
    const stripe = add(new THREE.BoxGeometry(L * 0.55, 0.22, R * 2.02), fin, X(0.55), -R * 0.55, 0); stripe.scale.z = 1;
  }
  // wings, low and swept
  const w = slab(wingShape(X(0.6), 7.2, 2.2, 17, 7), 0.45); w.rotateX(Math.PI / 2);
  add(w, ghost ? gm : grey, 0, -R * 0.45, 0);
  // engines under the wings
  for (const z of [-6.2, 6.2]) {
    const n = add(new THREE.CylinderGeometry(1.05, 0.9, 4.2, 16), ghost ? gm : grey, X(0.6) - 1.2, -R * 0.45 - 1.25, z); n.rotation.z = Math.PI / 2;
    if (!ghost) { const i = add(new THREE.CircleGeometry(0.85, 16), dark, X(0.6) + 0.92, -R * 0.45 - 1.25, z); i.rotation.y = Math.PI / 2; }
  }
  // tailplane and fin
  const hs = slab(wingShape(X(0.1), 3.2, 1.3, 6.4, 2.6), 0.3); hs.rotateX(Math.PI / 2);
  add(hs, ghost ? gm : grey, 0, R * 0.2, 0);
  const vs = new THREE.Shape(); vs.moveTo(X(0.2), 0); vs.lineTo(X(0.02) + 1.2, 7.2); vs.lineTo(X(0.02) - 1.2, 7.2); vs.lineTo(X(0.0), 0); vs.closePath();
  add(slab(vs, 0.35), fin, 0, R * 0.5, 0);
  return g;
}
