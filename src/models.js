import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { HERO_MAP } from './heroes.js';

const matCache = new Map();
const matSet = new Set();
const texCanvasCache = new Map();
const texCache = new Map();
const texSet = new Set();
const geoCache = new Map();
const sharedGeos = new Set();

function hexCss(v) { return '#' + new THREE.Color(v).getHexString(); }

function drawTextureCanvas(kind, size) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  let seed = kind.length * 977 + 31;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  if (kind === 'metal') {
    ctx.fillStyle = '#eceef3'; ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 900; i++) {
      const y = rnd() * size, w = 12 + rnd() * 90;
      ctx.fillStyle = rnd() > 0.5 ? `rgba(255,255,255,${0.06 + rnd() * 0.12})` : `rgba(60,70,90,${0.04 + rnd() * 0.1})`;
      ctx.fillRect(rnd() * size - 20, y, w, 0.8 + rnd() * 1.4);
    }
    ctx.strokeStyle = 'rgba(38,44,62,.32)'; ctx.lineWidth = 3;
    ctx.strokeRect(3, 3, size - 6, size - 6);
    ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 1.5;
    ctx.strokeRect(7, 7, size - 14, size - 14);
    ctx.strokeStyle = 'rgba(60,66,84,.12)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(14, size * 0.5); ctx.lineTo(size * 0.5, 14); ctx.lineTo(size - 14, size * 0.5); ctx.lineTo(size * 0.5, size - 14); ctx.closePath(); ctx.stroke();
  } else if (kind === 'cloth') {
    ctx.fillStyle = '#f1f1f3'; ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < size; i += 4) {
      ctx.fillStyle = 'rgba(40,38,55,.11)'; ctx.fillRect(0, i, size, 1.6);
      ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(0, i + 2, size, 1);
      ctx.fillStyle = 'rgba(45,42,60,.09)'; ctx.fillRect(i, 0, 1.4, size);
      ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(i + 2, 0, 1, size);
    }
    ctx.strokeStyle = 'rgba(215,185,110,.28)'; ctx.lineWidth = 4;
    ctx.strokeRect(5, 5, size - 10, size - 10);
  } else if (kind === 'leather') {
    ctx.fillStyle = '#e9e4de'; ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 2200; i++) {
      const x = rnd() * size, y = rnd() * size, r = 1 + rnd() * 2.6;
      ctx.fillStyle = rnd() > 0.45 ? `rgba(65,45,30,${0.05 + rnd() * 0.12})` : `rgba(255,250,240,${0.08 + rnd() * 0.12})`;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(70,50,35,.22)'; ctx.lineWidth = 2; ctx.setLineDash([4, 4]);
    ctx.strokeRect(8, 8, size - 16, size - 16); ctx.setLineDash([]);
  } else if (kind === 'rock') {
    ctx.fillStyle = '#e4e6e8'; ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 1500; i++) {
      const g = Math.floor(150 + rnd() * 105);
      ctx.fillStyle = `rgba(${g},${g},${g},${0.12 + rnd() * 0.2})`;
      ctx.fillRect(rnd() * size, rnd() * size, 2 + rnd() * 8, 2 + rnd() * 8);
    }
    for (let i = 0; i < 22; i++) {
      let x = rnd() * size, y = rnd() * size;
      ctx.strokeStyle = `rgba(25,28,38,${0.24 + rnd() * 0.25})`;
      ctx.lineWidth = 1.2 + rnd() * 2.4;
      ctx.beginPath(); ctx.moveTo(x, y);
      for (let s = 0; s < 6; s++) { x += (rnd() - 0.5) * 34; y += (rnd() - 0.3) * 34; ctx.lineTo(x, y); }
      ctx.stroke();
    }
  } else if (kind === 'wood') {
    ctx.fillStyle = '#f0e8dc'; ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 60; i++) {
      const x0 = i * (size / 60);
      ctx.strokeStyle = `rgba(80,52,30,${0.07 + rnd() * 0.13})`;
      ctx.lineWidth = 1 + rnd() * 2;
      ctx.beginPath(); ctx.moveTo(x0, 0);
      for (let y = 0; y <= size; y += 16) ctx.lineTo(x0 + Math.sin(y * 0.04 + i) * 3.5, y);
      ctx.stroke();
    }
  } else if (kind === 'rune') {
    ctx.fillStyle = '#eef0f6'; ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = 'rgba(40,50,80,.35)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(size / 2, size / 2, size * 0.42, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(size / 2, size / 2, size * 0.32, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6, r0 = size * 0.33, r1 = size * 0.41;
      const x0 = size / 2 + Math.cos(a) * r0, y0 = size / 2 + Math.sin(a) * r0;
      ctx.beginPath(); ctx.moveTo(x0, y0);
      ctx.lineTo(x0 + Math.cos(a + 1.4) * 9, y0 + Math.sin(a + 1.4) * 9);
      ctx.lineTo(x0 + Math.cos(a - 1.4) * 9, y0 + Math.sin(a - 1.4) * 9);
      ctx.closePath(); ctx.stroke();
    }
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3;
      ctx.beginPath(); ctx.moveTo(size / 2 + Math.cos(a) * size * 0.3, size / 2 + Math.sin(a) * size * 0.3);
      ctx.lineTo(size / 2 + Math.cos(a + Math.PI) * size * 0.3, size / 2 + Math.sin(a + Math.PI) * size * 0.3); ctx.stroke();
    }
  }
  return c;
}

function getTexture(kind, rx = 1, ry = rx) {
  const key = `${kind}:${rx}:${ry}`;
  if (texCache.has(key)) return texCache.get(key);
  if (!texCanvasCache.has(kind)) texCanvasCache.set(kind, drawTextureCanvas(kind, kind === 'rock' || kind === 'rune' ? 256 : 128));
  const t = new THREE.CanvasTexture(texCanvasCache.get(kind));
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  texCache.set(key, t);
  texSet.add(t);
  return t;
}

function material(color, opts = {}) {
  const metalness = opts.metalness ?? 0.35, roughness = opts.roughness ?? 0.55;
  const emissive = opts.emissive ?? 0x000000, emissiveIntensity = opts.emissiveIntensity ?? 1;
  const transparent = opts.transparent ?? false, opacity = opts.opacity ?? 1;
  const side = opts.side ?? THREE.FrontSide;
  const rx = opts.repeatX ?? opts.repeat ?? 1, ry = opts.repeatY ?? opts.repeat ?? 1;
  const key = `${color}|${metalness}|${roughness}|${emissive}|${emissiveIntensity}|${transparent}|${opacity}|${side}|${opts.tex || ''}|${rx}|${ry}|${opts.flatShading ? 1 : 0}|${opts.depthWrite === false ? 0 : 1}`;
  if (!matCache.has(key)) {
    const m = new THREE.MeshStandardMaterial({
      color, metalness, roughness, emissive, emissiveIntensity,
      transparent, opacity, side, depthWrite: opts.depthWrite !== false,
      flatShading: !!opts.flatShading
    });
    if (opts.tex) m.map = getTexture(opts.tex, rx, ry);
    matCache.set(key, m);
    matSet.add(m);
  }
  return matCache.get(key);
}

function cachedGeo(key, create) {
  if (!geoCache.has(key)) {
    const g = create();
    geoCache.set(key, g);
    sharedGeos.add(g);
  }
  return geoCache.get(key);
}

function disposeGeoSafe(g) { if (g && !sharedGeos.has(g)) g.dispose(); }

function mesh(geo, mat, parent, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  m.castShadow = true;
  m.receiveShadow = true;
  if (parent) parent.add(m);
  return m;
}

function group(parent, x = 0, y = 0, z = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  if (parent) parent.add(g);
  return g;
}

function cylinderBetween(parent, a, b, radius, mat, radial = 8, radiusTop = null) {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
  const mid = va.clone().add(vb).multiplyScalar(0.5);
  const len = va.distanceTo(vb);
  const m = mesh(new THREE.CylinderGeometry(radiusTop ?? radius * 0.8, radius, len, radial), mat, parent, mid.x, mid.y, mid.z);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.sub(va).normalize());
  return m;
}

function chamferRectShape(w, h, c = 0.08) {
  const hw = w / 2, hh = h / 2, k = Math.min(c, hw * 0.45, hh * 0.45);
  const s = new THREE.Shape();
  s.moveTo(-hw + k, -hh); s.lineTo(hw - k, -hh); s.lineTo(hw, -hh + k); s.lineTo(hw, hh - k);
  s.lineTo(hw - k, hh); s.lineTo(-hw + k, hh); s.lineTo(-hw, hh - k); s.lineTo(-hw, -hh + k);
  s.closePath();
  return s;
}

function bevelBoxGeo(w, h, d, b = 0.035) {
  const key = `bb:${w.toFixed(3)}:${h.toFixed(3)}:${d.toFixed(3)}:${b.toFixed(3)}`;
  return cachedGeo(key, () => {
    const depth = Math.max(0.005, d - b * 2);
    const g = new THREE.ExtrudeGeometry(chamferRectShape(w, h, Math.min(w, h) * 0.18), {
      depth, bevelEnabled: true, bevelSegments: 1, steps: 1, bevelSize: b, bevelThickness: b, curveSegments: 2
    });
    g.translate(0, 0, -depth / 2);
    return g;
  });
}

function bevelBox(w, h, d, b, mat, parent, x = 0, y = 0, z = 0) {
  return mesh(bevelBoxGeo(w, h, d, b), mat, parent, x, y, z);
}

function extrudePoly(points, depth, mat, parent, x = 0, y = 0, z = 0, bevel = 0.025) {
  const s = new THREE.Shape();
  points.forEach(([px, py], i) => { if (i === 0) s.moveTo(px, py); else s.lineTo(px, py); });
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, {
    depth: Math.max(0.004, depth - bevel * 2), bevelEnabled: bevel > 0, bevelSegments: 1, steps: 1,
    bevelSize: bevel, bevelThickness: bevel
  });
  g.translate(0, 0, -depth / 2 + bevel);
  return mesh(g, mat, parent, x, y, z);
}

function latheMesh(profile, seg, mat, parent, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, phiLength = Math.PI * 2) {
  const pts = profile.map(([r, y]) => new THREE.Vector2(r, y));
  return mesh(new THREE.LatheGeometry(pts, seg, 0, phiLength), mat, parent, x, y, z, sx, sy, sz);
}

function torusMesh(r, tube, mat, parent, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, seg = 32, arc = Math.PI * 2) {
  const t = mesh(new THREE.TorusGeometry(r, tube, 8, seg, arc), mat, parent, x, y, z);
  t.rotation.set(rx, ry, rz);
  return t;
}

function optimizeStatics(root, excludeSet = new Set()) {
  root.updateMatrixWorld(true);
  const invRoot = root.matrixWorld.clone().invert();
  const buckets = new Map();
  const collected = [];
  function visit(node) {
    for (const child of [...node.children]) {
      if (excludeSet.has(child)) continue;
      if (child.isMesh && !Array.isArray(child.material) && !child.userData.noMerge && !child.userData.keepSeparate && !child.geometry.userData.keepSeparate) {
        const g0 = child.geometry.index ? child.geometry.toNonIndexed() : child.geometry.clone();
        g0.applyMatrix4(invRoot.clone().multiply(child.matrixWorld));
        if (!g0.attributes.normal) g0.computeVertexNormals();
        if (!g0.attributes.uv) g0.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g0.attributes.position.count * 2), 2));
        for (const k of Object.keys(g0.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') g0.deleteAttribute(k);
        if (!buckets.has(child.material)) buckets.set(child.material, []);
        buckets.get(child.material).push(g0);
        collected.push(child);
      } else {
        visit(child);
      }
    }
  }
  visit(root);
  for (const m of collected) {
    m.parent.remove(m);
    disposeGeoSafe(m.geometry);
  }
  for (const [mat, geos] of buckets) {
    const merged = mergeGeometries(geos, false);
    geos.forEach(g => g.dispose());
    if (merged) mesh(merged, mat, root);
  }
}

function bladeGeometry(length = 2.2, width = 0.28, thickness = 0.08) {
  const s = new THREE.Shape();
  s.moveTo(-width * 0.5, 0);
  s.lineTo(width * 0.5, 0);
  s.lineTo(width * 0.56, length * 0.74);
  s.lineTo(width * 0.46, length * 0.86);
  s.lineTo(0, length);
  s.lineTo(-width * 0.42, length * 0.86);
  s.lineTo(-width * 0.52, length * 0.74);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: thickness, bevelEnabled: true, bevelSegments: 1, steps: 1, bevelSize: 0.022, bevelThickness: 0.02 });
  geo.translate(0, 0, -thickness / 2);
  return geo;
}

function curvedBladeGeometry(length = 1.35, width = 0.2, curve = 0.28, thickness = 0.045) {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.quadraticCurveTo(width * 0.9 + curve * 0.4, length * 0.45, curve + width * 0.35, length);
  s.quadraticCurveTo(curve * 0.5 - width * 0.1, length * 0.55, -width * 0.45, 0.05);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: thickness, bevelEnabled: true, bevelSegments: 1, steps: 1, bevelSize: 0.012, bevelThickness: 0.012 });
  geo.translate(0, 0, -thickness / 2);
  return geo;
}

function leafShapeGeo(length = 1, width = 0.42, depth = 0.03) {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(width, length * 0.22, width * 1.05, length * 0.72, 0, length);
  s.bezierCurveTo(-width * 1.05, length * 0.72, -width, length * 0.22, 0, 0);
  const g = depth > 0
    ? new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 8 })
    : new THREE.ShapeGeometry(s, 8);
  if (depth > 0) g.translate(0, 0, -depth / 2);
  return g;
}

function capePoint(width, height, pointed, u, v, target = new THREE.Vector3()) {
  const ux = u * 2 - 1;
  const lenFactor = pointed ? (0.66 + 0.42 * Math.pow(Math.abs(ux), 1.35)) : 1;
  const w = width * (0.72 + v * 0.5);
  const x = ux * w * 0.5;
  const y = -v * height * lenFactor + 0.05;
  const z = -0.1 * Math.sin(v * Math.PI) + ux * ux * 0.14 - v * v * 0.12 + Math.sin(ux * Math.PI * 2) * 0.025 * v;
  return target.set(x, y, z);
}

function capeGeometry(width = 1.25, height = 1.85, pointed = false) {
  const cols = 10, rows = 10;
  const positions = [], uvs = [], indices = [];
  const p = new THREE.Vector3();
  for (let r = 0; r <= rows; r++) {
    const v = r / rows;
    for (let c = 0; c <= cols; c++) {
      capePoint(width, height, pointed, c / cols, v, p);
      positions.push(p.x, p.y, p.z);
      uvs.push(c / cols, 1 - v);
    }
  }
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const a = r * (cols + 1) + c, b = a + 1, d = a + cols + 1, e = d + 1;
      indices.push(a, d, b, b, d, e);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

function makeCape(body, parts, mats, width, height, pointed = true, trimMat = null) {
  const pivot = group(body, 0, 2.56, -0.34);
  const m = mesh(capeGeometry(width, height, pointed), mats.cloth, pivot, 0, 0, -0.03);
  m.rotation.x = 0.06;
  m.updateMatrix();
  const gold = trimMat || mats.gold;
  for (const s of [-1, 1]) {
    const pts = [];
    for (let i = 0; i <= 10; i++) {
      const p = capePoint(width, height, pointed, s < 0 ? 0 : 1, i / 10).applyMatrix4(m.matrix);
      p.z -= 0.015;
      pts.push(p);
    }
    mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, 0.018, 5, false), gold, pivot);
  }
  if (!pointed) {
    const bot = [];
    for (let i = 0; i <= 10; i++) {
      const p = capePoint(width, height, pointed, i / 10, 1).applyMatrix4(m.matrix);
      p.z -= 0.014;
      bot.push(p);
    }
    mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(bot), 16, 0.018, 5, false), gold, pivot);
  }
  parts.cape = pivot;
  return pivot;
}

function ring(radius, tube, color, emissive = true, opacity = 1) {
  const mat = emissive
    ? material(color, { metalness: 0.3, roughness: 0.3, emissive: color, emissiveIntensity: 0.9, transparent: opacity < 1, opacity, depthWrite: opacity >= 1 })
    : material(color, { metalness: 0.8, roughness: 0.28 });
  const m = mesh(new THREE.TorusGeometry(radius, tube, 8, 48), mat, null);
  m.userData.noMerge = true;
  return m;
}

function setBaseRot(obj) {
  if (obj) obj.userData.baseRot = obj.rotation.clone();
}

function makePauldron(arm, side, mats, size = 1) {
  const g = group(arm, side * 0.03, 0.07, 0);
  mesh(new THREE.SphereGeometry(0.27 * size, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), mats.primary, g, 0, 0, 0).scale.set(1.22, 0.86, 1.12);
  torusMesh(0.27 * size, 0.026 * size, mats.gold, g, 0, -0.015 * size, 0, Math.PI / 2, 0, 0, 24).scale.set(1.18, 1.08, 1);
  latheMesh([[0.22 * size, -0.1 * size], [0.3 * size, -0.18 * size], [0.27 * size, -0.22 * size]], 12, mats.secondary, g, side * 0.02, 0, 0, 1.15, 1, 1.08, Math.PI * 1.25).rotation.y = side > 0 ? -Math.PI * 0.62 : -Math.PI * 0.62;
  mesh(new THREE.OctahedronGeometry(0.07 * size), mats.accent, g, side * 0.24, 0.05, 0.12);
  return g;
}

function createSword(parent, x, y, z, scale, mats) {
  const w = group(parent, x, y, z);
  const L = 2.55 * scale, W = 0.46 * scale;
  mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.58, 10), mats.leather, w, 0, -0.2, 0);
  for (let i = 0; i < 5; i++) torusMesh(0.055, 0.012, mats.gold, w, 0, -0.4 + i * 0.1, 0, Math.PI / 2, 0, 0, 12);
  mesh(new THREE.OctahedronGeometry(0.13 * scale), mats.gold, w, 0, -0.54, 0).scale.set(1, 1.3, 1);
  mesh(new THREE.OctahedronGeometry(0.07 * scale), mats.glow, w, 0, -0.56, 0.09);
  for (const s of [-1, 1]) {
    const guard = extrudePoly([[0, -0.06], [s * 0.32, 0.06], [s * 0.62, 0.3], [s * 0.54, -0.04], [s * 0.26, -0.14]], 0.14, mats.gold, w, 0, 0.1, 0, 0.02);
    guard.rotation.z = s * 0.05;
    extrudePoly([[0, 0], [s * 0.4, 0.16], [s * 0.52, 0.24], [s * 0.36, -0.02]], 0.06, mats.accent, w, 0, 0.11, 0.07, 0.01);
  }
  bevelBox(0.32 * scale, 0.16, 0.2, 0.03, mats.secondary, w, 0, 0.14, 0);
  mesh(bladeGeometry(L, W, 0.09), mats.blade, w, 0, 0.2, 0);
  const fuller = bevelBox(0.075 * scale, L * 0.8, 0.16, 0.01, mats.glow, w, 0, 0.2 + L * 0.42, 0);
  fuller.castShadow = false;
  for (const s of [-1, 1]) {
    const edgeFire = bevelBox(0.022, L * 0.62, 0.15, 0.006, mats.accent, w, s * 0.19 * scale, 0.2 + L * 0.36, 0);
    edgeFire.rotation.z = s * -0.04;
    edgeFire.castShadow = false;
  }
  w.rotation.z = -0.1;
  return w;
}

export function createHeroModel(heroId, team = 0, skinIndex = 0) {
  const h = HERO_MAP[heroId] || HERO_MAP.warrior;
  heroId = h.id;
  const c = { ...h.colors, ...(h.skins[skinIndex] || {}) };
  if (team === 1) c.cloth = new THREE.Color(c.cloth).lerp(new THREE.Color(0x8c1729), 0.2).getHex();

  const goldColor = new THREE.Color(0xdbb468).lerp(new THREE.Color(c.secondary), 0.34).getHex();
  const skinTone = new THREE.Color(c.skin).lerp(new THREE.Color(0xe2b49e), heroId === 'mage' ? 0.36 : 0.14).getHex();
  const glowDeep = new THREE.Color(c.glow).multiplyScalar(0.55).getHex();

  const mats = {
    primary: material(c.primary, { metalness: 0.58, roughness: 0.36, tex: 'metal' }),
    secondary: material(c.secondary, { metalness: 0.62, roughness: 0.32, tex: 'metal' }),
    accent: material(c.accent, { metalness: 0.42, roughness: 0.3, emissive: c.glow, emissiveIntensity: 0.42 }),
    glow: material(c.glow, { emissive: c.glow, emissiveIntensity: 0.95, roughness: 0.28, metalness: 0.1 }),
    glowDeep: material(glowDeep, { emissive: c.glow, emissiveIntensity: 0.45, roughness: 0.32, metalness: 0.2 }),
    cloth: material(c.cloth, { metalness: 0.04, roughness: 0.86, side: THREE.DoubleSide, tex: 'cloth', repeat: 3 }),
    clothTrim: material(new THREE.Color(c.cloth).lerp(new THREE.Color(c.accent), 0.35).getHex(), { metalness: 0.15, roughness: 0.7, side: THREE.DoubleSide, tex: 'cloth', repeat: 2 }),
    skin: material(skinTone, { metalness: 0, roughness: 0.78 }),
    dark: material(0x171c29, { metalness: 0.42, roughness: 0.5, tex: 'leather' }),
    leather: material(0x4a3428, { metalness: 0.12, roughness: 0.72, tex: 'leather', repeat: 2 }),
    gold: material(goldColor, { metalness: 0.82, roughness: 0.27, tex: 'metal' }),
    blade: material(new THREE.Color(0xdbe7f2).lerp(new THREE.Color(c.secondary), 0.12).getHex(), { metalness: 0.88, roughness: 0.2, tex: 'metal' }),
    hair: material(heroId === 'mage' ? new THREE.Color(c.secondary).lerp(new THREE.Color(0xe8f1ff), 0.4).getHex() : heroId === 'support' ? new THREE.Color(c.secondary).lerp(new THREE.Color(0xe9f5e4), 0.45).getHex() : c.secondary, { metalness: 0.18, roughness: 0.52 }),
    white: material(0xe8edf5, { roughness: 0.6 }),
    eyeDark: material(0x101420, { roughness: 0.35, metalness: 0.2 }),
    wood: material(0x7a5435, { roughness: 0.72, metalness: 0.08, tex: 'wood' })
  };
  mats.hair = material(mats.hair.color.getHex(), { metalness: 0.18, roughness: 0.52 });

  const bulky = heroId === 'titan' ? 1.2 : heroId === 'warrior' ? 1.06 : heroId === 'assassin' ? 0.89 : heroId === 'mage' || heroId === 'support' ? 0.94 : 0.98;
  const hipY = heroId === 'titan' ? 1.46 : 1.34;
  const torsoBase = hipY + 0.1;
  const shoulderY = heroId === 'titan' ? 2.52 : 2.42;
  const torsoTop = shoulderY + 0.12;
  const torsoMid = (torsoBase + torsoTop) * 0.5 + 0.04;
  const headY = heroId === 'titan' ? 3.12 : 2.97;

  const root = new THREE.Group();
  const body = group(root);
  body.userData.baseY = 0;

  const torsoProfile = [
    [0.02, torsoBase], [0.38 * bulky, torsoBase], [0.42 * bulky, torsoBase + 0.14],
    [0.48 * bulky, torsoMid], [0.55 * bulky, shoulderY - 0.2], [0.5 * bulky, torsoTop - 0.06],
    [0.3 * bulky, torsoTop], [0.02, torsoTop]
  ];
  const torso = latheMesh(torsoProfile, 16, mats.primary, body, 0, 0, 0, 1, 1, 0.72);
  torso.userData.keepSeparate = true;
  extrudePoly([[-0.4 * bulky, 0.38], [0.4 * bulky, 0.38], [0.45 * bulky, 0.06], [0.22 * bulky, -0.34], [0, -0.42], [-0.22 * bulky, -0.34], [-0.45 * bulky, 0.06]], 0.13, mats.primary, body, 0, torsoMid + 0.04, 0.33 * bulky, 0.03);
  // Gold chevron trim beneath the sternum core and neckline collar
  for (const s of [-1, 1]) {
    const chev = bevelBox(0.04, 0.36, 0.05, 0.01, mats.gold, body, s * 0.11 * bulky, torsoMid - 0.14, 0.41 * bulky);
    chev.rotation.z = s * 0.72;
    const shLine = bevelBox(0.04, 0.36, 0.05, 0.01, mats.gold, body, s * 0.29 * bulky, torsoMid + 0.2, 0.4 * bulky);
    shLine.rotation.z = s * 1.15;
  }
  const chestCore = mesh(new THREE.OctahedronGeometry(heroId === 'titan' ? 0.17 : 0.135), mats.glow, body, 0, torsoMid + 0.1, 0.44 * bulky);
  chestCore.rotation.z = Math.PI / 4;
  torusMesh(0.165, 0.028, mats.gold, body, 0, torsoMid + 0.1, 0.435 * bulky, 0, 0, Math.PI / 4, 6);

  latheMesh([[0.4 * bulky, torsoBase - 0.04], [0.46 * bulky, torsoBase + 0.06], [0.43 * bulky, torsoBase + 0.12]], 16, mats.gold, body, 0, 0, 0, 1, 1, 0.76);
  bevelBox(0.25, 0.2, 0.12, 0.025, mats.gold, body, 0, torsoBase + 0.04, 0.35 * bulky);
  mesh(new THREE.OctahedronGeometry(0.06), mats.accent, body, 0, torsoBase + 0.04, 0.42 * bulky);

  const isLongRobe = heroId === 'mage' || heroId === 'support';
  const skirtLen = isLongRobe ? 0.96 : heroId === 'assassin' ? 0.44 : 0.58;
  const skirt = group(body, 0, torsoBase - 0.02, 0);
  latheMesh([[0.39 * bulky, 0.03], [0.47 * bulky, -0.25], [0.58 * bulky, -skirtLen * 0.6], [0.62 * bulky, -skirtLen]], 16, isLongRobe ? mats.primary : mats.cloth, skirt, 0, 0, 0, 1, 1, 0.88);
  if (!isLongRobe) {
    const plateCount = heroId === 'assassin' ? 6 : 7;
    for (let i = 0; i < plateCount; i++) {
      const a = (i / plateCount) * Math.PI * 2 + Math.PI / plateCount;
      const holder = group(skirt);
      holder.rotation.y = a;
      const pw = 0.29 * bulky, ph = skirtLen * 0.86;
      extrudePoly([[-pw * 0.44, ph * 0.5], [pw * 0.44, ph * 0.5], [pw * 0.52, -ph * 0.4], [0, -ph * 0.54], [-pw * 0.52, -ph * 0.4]], 0.045, i === 0 ? mats.secondary : mats.primary, holder, 0, -ph * 0.42, 0.47 * bulky, 0.014).rotation.x = -0.14;
      const edge = bevelBox(pw * 0.8, 0.028, 0.06, 0.008, mats.gold, holder, 0, -ph * 0.86, 0.51 * bulky);
      edge.rotation.x = -0.14;
    }
  } else if (heroId === 'mage') {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const holder = group(skirt);
      holder.rotation.y = a;
      const panel = extrudePoly([[-0.18, 0.05], [0.18, 0.05], [0.25, -0.78], [0, -1.02], [-0.25, -0.78]], 0.035, i % 2 ? mats.cloth : mats.primary, holder, 0, -0.02, 0.43, 0.012);
      panel.rotation.x = -0.14;
      const hem = bevelBox(0.3, 0.03, 0.05, 0.008, mats.gold, holder, 0, -0.8, 0.51);
      hem.rotation.x = -0.14;
    }
  }

  const legW = heroId === 'titan' ? 1.22 : heroId === 'assassin' ? 0.88 : 1;
  const leftLeg = group(body, -0.26 * bulky, hipY, 0);
  const rightLeg = group(body, 0.26 * bulky, hipY, 0);
  for (const leg of [leftLeg, rightLeg]) {
    latheMesh([[0.16 * legW, 0.04], [0.175 * legW, -0.14], [0.14 * legW, -0.52], [0.13 * legW, -0.64]], 10, heroId === 'assassin' ? mats.dark : mats.leather, leg, 0, 0, 0, 1, 1, 1);
    mesh(new THREE.OctahedronGeometry(0.155 * legW), mats.primary, leg, 0, -0.63, 0.11).scale.set(1.05, 0.92, 0.72);
    latheMesh([[0.125 * legW, -hipY + 0.24], [0.165 * legW, -0.95], [0.175 * legW, -0.7], [0.145 * legW, -0.67], [0.1 * legW, -0.66]], 10, mats.secondary, leg, 0, 0, 0.01);
    bevelBox(0.14 * legW, 0.4, 0.06, 0.015, mats.primary, leg, 0, -0.93, 0.15 * legW);
    bevelBox(0.12, 0.42, 0.03, 0.008, mats.gold, leg, 0, -0.94, 0.185 * legW);
    bevelBox(0.32 * legW, 0.2, 0.5, 0.035, mats.primary, leg, 0, -hipY + 0.13, 0.08);
    bevelBox(0.33 * legW, 0.07, 0.52, 0.015, mats.dark, leg, 0, -hipY + 0.035, 0.08);
    torusMesh(0.165 * legW, 0.025, mats.gold, leg, 0, -hipY + 0.25, 0.02, Math.PI / 2, 0, 0, 14).scale.set(1, 1.15, 1);
    if (heroId === 'assassin') {
      for (let k = 0; k < 4; k++) torusMesh(0.16 - k * 0.006, 0.018, k === 1 ? mats.secondary : mats.cloth, leg, 0, -0.76 - k * 0.1, 0.01, Math.PI / 2, 0, 0.12 * (k % 2 ? 1 : -1), 12);
    }
  }

  const leftArm = group(body, -0.67 * bulky, shoulderY, 0);
  const rightArm = group(body, 0.67 * bulky, shoulderY, 0);
  for (const arm of [leftArm, rightArm]) {
    latheMesh([[0.13, -0.56], [0.15, -0.34], [0.14, -0.02]], 10, mats.primary, arm);
    torusMesh(0.12, 0.025, mats.dark, arm, 0, -0.58, 0, Math.PI / 2, 0, 0, 12);
    latheMesh([[0.105, -1.02], [0.145, -0.86], [0.135, -0.62]], 10, mats.secondary, arm, 0, 0, 0.03);
    torusMesh(0.11, 0.022, mats.gold, arm, 0, -1.0, 0.03, Math.PI / 2, 0, 0, 12);
    mesh(new THREE.SphereGeometry(0.105, 10, 8), heroId === 'titan' || heroId === 'assassin' ? mats.dark : mats.leather, arm, 0, -1.1, 0.04).scale.set(0.95, 1.12, 1);
  }

  mesh(new THREE.CylinderGeometry(0.12, 0.145, 0.24, 10), mats.skin, body, 0, torsoTop + 0.07, 0);
  torusMesh(0.25 * bulky, 0.05, mats.gold, body, 0, torsoTop + 0.04, -0.02, Math.PI / 2, 0, 0, 20).scale.set(1.2, 1, 1);

  const head = group(body, 0, headY, 0);
  mesh(new THREE.SphereGeometry(0.265, 18, 14), mats.skin, head, 0, 0, 0).scale.set(0.92, 1.06, 0.95);
  for (const side of [-1, 1]) {
    mesh(new THREE.SphereGeometry(0.036, 8, 6), mats.eyeDark, head, side * 0.096, 0.028, 0.228).scale.set(1.38, 0.62, 0.5);
    mesh(new THREE.SphereGeometry(0.018, 8, 6), mats.accent, head, side * 0.098, 0.028, 0.242).scale.set(1, 0.85, 0.5);
    const brow = bevelBox(0.098, 0.02, 0.03, 0.006, mats.hair, head, side * 0.098, 0.086, 0.24);
    brow.rotation.z = side * -0.24;
  }
  mesh(new THREE.ConeGeometry(0.024, 0.065, 5), mats.skin, head, 0, -0.018, 0.255).rotation.x = Math.PI * 0.42;
  bevelBox(0.065, 0.012, 0.016, 0.004, mats.eyeDark, head, 0, -0.105, 0.238);

  const parts = { body, leftLeg, rightLeg, leftArm, rightArm, head, cape: null, weapon: null, offhand: null, floaters: [], rings: [], torso, skirt };
  const addHair = (long = false) => {
    mesh(new THREE.SphereGeometry(0.285, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), mats.hair, head, 0, 0.045, -0.022).rotation.x = -0.22;
    for (let i = -2; i <= 2; i++) {
      const bang = mesh(new THREE.ConeGeometry(0.042, 0.2 - (Math.abs(i) === 1 ? 0.03 : 0), 5), mats.hair, head, i * 0.088, 0.165, 0.236);
      bang.rotation.z = Math.PI + i * 0.22; bang.rotation.x = -0.28;
    }
    for (const s of [-1, 1]) {
      const sideLock = mesh(new THREE.ConeGeometry(0.055, long ? 0.78 : 0.34, 6), mats.hair, head, s * 0.235, long ? -0.24 : -0.02, 0.06);
      sideLock.rotation.z = Math.PI + s * 0.12;
    }
    if (long) {
      for (let i = -3; i <= 3; i++) {
        const strand = mesh(new THREE.ConeGeometry(0.085, 1.25 - Math.abs(i) * 0.1, 6), mats.hair, head, i * 0.072, -0.48, -0.19 - Math.abs(i) * 0.012);
        strand.rotation.z = Math.PI + i * 0.035;
      }
    }
  };

  if (heroId === 'titan') {
    makeCape(body, parts, mats, 1.75, 1.85, false);
    mesh(new THREE.SphereGeometry(0.31, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), mats.primary, head, 0, 0.07, -0.02);
    bevelBox(0.11, 0.5, 0.12, 0.02, mats.gold, head, 0, 0.25, 0.25).rotation.x = -0.22;
    bevelBox(0.48, 0.16, 0.14, 0.02, mats.secondary, head, 0, -0.14, 0.2);
    for (const s of [-1, 1]) {
      const horn = latheMesh([[0.12, 0], [0.1, 0.2], [0.06, 0.4], [0.01, 0.64]], 8, mats.gold, head, s * 0.31, 0.2, -0.02);
      horn.rotation.z = -s * 0.85; horn.rotation.x = -0.2;
      const shoulderRock = group(leftArm, s === -1 ? -0.08 : 0.08, 0.1, -0.02);
      mesh(new THREE.DodecahedronGeometry(0.38, 0), mats.rock || (mats.rock = material(new THREE.Color(c.primary).lerp(new THREE.Color(0x7b8a99), 0.4).getHex(), { roughness: 0.82, metalness: 0.18, flatShading: true, tex: 'rock' })), shoulderRock, 0, 0.05, 0).scale.set(1.25, 0.9, 1.15);
      mesh(new THREE.DodecahedronGeometry(0.25, 0), shoulderRock.material || mats.primary, shoulderRock, s * 0.22, 0.2, -0.05);
      mesh(new THREE.OctahedronGeometry(0.16), mats.accent, shoulderRock, s * 0.14, 0.36, 0.05);
      torusMesh(0.36, 0.028, mats.gold, shoulderRock, 0, -0.1, 0, Math.PI / 2, 0, 0, 16).scale.set(1.2, 1.1, 1);
    }
    for (let i = -1; i <= 1; i++) {
      const backRock = bevelBox(0.4, 0.86 - Math.abs(i) * 0.12, 0.24, 0.05, mats.primary, body, i * 0.43, torsoMid + 0.08, -0.46);
      backRock.rotation.z = i * -0.18; backRock.rotation.x = 0.12;
    }
    // Energy tower shield with chamfered silhouette, rune channels and framed crystal core
    const shield = group(leftArm, -0.36, -0.62, 0.3);
    const shPts = [[-0.44, 1.02], [0.44, 1.02], [0.66, 0.7], [0.62, -0.46], [0, -1.06], [-0.62, -0.46], [-0.66, 0.7]];
    extrudePoly(shPts, 0.2, mats.primary, shield, 0, 0, 0, 0.045);
    const innerPts = [[-0.33, 0.84], [0.33, 0.84], [0.51, 0.58], [0.48, -0.38], [0, -0.84], [-0.48, -0.38], [-0.51, 0.58]];
    extrudePoly(innerPts, 0.06, mats.dark, shield, 0, 0, 0.11, 0.015);
    for (const s of [-1, 1]) {
      const rim = bevelBox(0.06, 1.55, 0.08, 0.012, mats.gold, shield, s * 0.49, 0.06, 0.1);
      rim.rotation.z = s * -0.06;
      bevelBox(0.035, 0.62, 0.03, 0.006, mats.glow, shield, s * 0.24, 0.25, 0.15).rotation.z = s * 0.32;
      bevelBox(0.035, 0.5, 0.03, 0.006, mats.glow, shield, s * 0.2, -0.38, 0.15).rotation.z = s * -0.4;
      bevelBox(0.24, 0.032, 0.03, 0.006, mats.accent, shield, s * 0.24, 0.52, 0.15);
    }
    mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.06, 6), mats.gold, shield, 0, 0.05, 0.15).rotation.x = Math.PI / 2;
    const shieldGem = mesh(new THREE.OctahedronGeometry(0.26), mats.glow, shield, 0, 0.05, 0.24);
    shieldGem.scale.set(1, 1.25, 0.6);
    bevelBox(0.22, 0.08, 0.16, 0.015, mats.leather, shield, 0, -0.05, -0.16);
    shield.rotation.set(0.04, -0.42, 0.06);
    parts.offhand = shield;
    // Twin-poll bevelled warhammer with glowing cracks
    const hammer = group(rightArm, 0, -0.92, 0.24);
    mesh(new THREE.CylinderGeometry(0.062, 0.075, 2.25, 10), mats.wood, hammer, 0, 0.3, 0);
    for (const y of [-0.65, 0.05, 1.25]) mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.1, 10), mats.gold, hammer, 0, y, 0);
    mesh(new THREE.OctahedronGeometry(0.11), mats.gold, hammer, 0, -0.86, 0);
    bevelBox(0.44, 0.62, 0.62, 0.06, mats.secondary, hammer, 0, 1.42, 0);
    for (const s of [-1, 1]) {
      const poll = mesh(new THREE.CylinderGeometry(0.44, 0.35, 0.5, 6), mats.primary, hammer, s * 0.46, 1.42, 0);
      poll.rotation.z = Math.PI / 2;
      const face = mesh(new THREE.CylinderGeometry(0.37, 0.43, 0.12, 6), mats.gold, hammer, s * 0.74, 1.42, 0);
      face.rotation.z = Math.PI / 2;
      const cap = mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.05, 6), mats.secondary, hammer, s * 0.81, 1.42, 0);
      cap.rotation.z = Math.PI / 2;
      for (const fz of [-0.41, 0.41]) {
        bevelBox(0.3, 0.05, 0.07, 0.008, mats.glow, hammer, s * 0.44, 1.6, fz).rotation.z = s * 0.35;
        bevelBox(0.26, 0.045, 0.07, 0.008, mats.glow, hammer, s * 0.46, 1.26, fz).rotation.z = s * -0.4;
        bevelBox(0.04, 0.3, 0.07, 0.008, mats.glow, hammer, s * 0.44, 1.42, fz);
      }
    }
    mesh(new THREE.OctahedronGeometry(0.2), mats.glow, hammer, 0, 1.42, 0.36).scale.set(1, 1.2, 0.5);
    torusMesh(0.21, 0.035, mats.gold, hammer, 0, 1.42, 0.34, 0, 0, 0, 6);
    hammer.rotation.x = 0.18;
    hammer.rotation.z = -0.34;
    parts.weapon = hammer;
  }

  if (heroId === 'warrior') {
    makeCape(body, parts, mats, 1.56, 2.05, true);
    mesh(new THREE.SphereGeometry(0.29, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), mats.primary, head, 0, 0.06, -0.02).rotation.x = -0.2;
    torusMesh(0.28, 0.03, mats.gold, head, 0, 0.17, 0, Math.PI / 2 + 0.2, 0, 0, 24);
    for (const s of [-1, 1]) {
      const horn = latheMesh([[0.075, 0], [0.055, 0.25], [0.01, 0.52]], 8, mats.gold, head, s * 0.24, 0.28, 0.05);
      horn.rotation.z = -s * 0.55;
    }
    const plume = group(head, 0, 0.34, -0.08);
    for (let i = 0; i < 6; i++) {
      const feather = mesh(new THREE.ConeGeometry(0.075, 0.58 - i * 0.05, 6), i % 2 ? mats.accent : mats.clothTrim, plume, 0, 0.12 - i * 0.035, -i * 0.085);
      feather.rotation.x = -0.85 - i * 0.12;
      feather.scale.z = 0.45;
    }
    for (const arm of [leftArm, rightArm]) {
      const s = arm === leftArm ? -1 : 1;
      makePauldron(arm, s, mats, 1.12);
      for (let i = 0; i < 3; i++) {
        const wingPlate = extrudePoly([[0, 0], [0.22, 0.05], [0.46 - i * 0.06, 0.32], [0.12, 0.22]], 0.05, i === 1 ? mats.gold : mats.primary, arm, s * (0.12 + i * 0.05), 0.16 - i * 0.07, -0.05 - i * 0.06, 0.012);
        wingPlate.rotation.z = s * (0.45 + i * 0.22);
        wingPlate.rotation.y = s * -0.3;
      }
    }
    parts.weapon = createSword(rightArm, 0, -1.0, 0.22, 1.04, mats);
    parts.weapon.rotation.x = 0.34;
    parts.weapon.rotation.z = -0.3;
    // Dragon-flame offhand claw bracer
    const claw = group(leftArm, 0, -0.92, 0.12);
    for (let i = -1; i <= 1; i++) {
      const talon = mesh(new THREE.ConeGeometry(0.035, 0.34, 6), mats.gold, claw, i * 0.075, -0.1, 0.14 + (1 - Math.abs(i)) * 0.04);
      talon.rotation.x = 1.1;
    }
    mesh(new THREE.OctahedronGeometry(0.08), mats.glow, claw, 0, 0.08, 0.12);
    parts.offhand = claw;
    const flameRing = ring(1.05, 0.022, c.glow);
    flameRing.position.set(0, 0.16, 0);
    flameRing.rotation.x = Math.PI / 2;
    root.add(flameRing);
    parts.rings.push(flameRing);
  }

  if (heroId === 'assassin') {
    // Pointed hood with front face opening, cheek drapes and mask
    mesh(new THREE.SphereGeometry(0.278, 14, 10), mats.dark, head, 0, 0.01, -0.03);
    const hoodPhiStart = Math.PI / 2 + 0.82;
    const hoodGeo = new THREE.SphereGeometry(0.345, 20, 14, hoodPhiStart, Math.PI * 2 - 1.64, 0, Math.PI * 0.62);
    const hoodMesh = mesh(hoodGeo, mats.cloth, head, 0, 0.04, -0.05);
    hoodMesh.scale.set(1.06, 1.2, 1.24);
    const peak = mesh(new THREE.ConeGeometry(0.17, 0.46, 8), mats.cloth, head, 0, 0.4, -0.1);
    peak.rotation.x = -0.55;
    for (const s of [-1, 1]) {
      const drape = extrudePoly([[-0.06, 0.2], [0.06, 0.2], [0.075, -0.24], [0, -0.34], [-0.075, -0.24]], 0.05, mats.cloth, head, s * 0.255, 0.02, 0.22, 0.01);
      drape.rotation.y = s * 0.32; drape.rotation.z = s * -0.08;
    }
    const browFold = bevelBox(0.5, 0.06, 0.14, 0.018, mats.clothTrim, head, 0, 0.205, 0.215);
    browFold.rotation.x = -0.18;
    extrudePoly([[-0.21, 0.08], [0.21, 0.08], [0.17, -0.15], [0, -0.24], [-0.17, -0.15]], 0.1, mats.dark, head, 0, -0.05, 0.23, 0.015);
    bevelBox(0.3, 0.026, 0.04, 0.008, mats.accent, head, 0, -0.035, 0.285);
    makeCape(body, parts, mats, 0.98, 1.15, true, mats.clothTrim);

    // Continuous flowing ribbon scarf
    const scarfPivot = group(body, 0.16, 2.62, -0.24);
    torusMesh(0.29, 0.065, mats.clothTrim, body, 0, 2.6, -0.02, Math.PI / 2 + 0.12, 0, 0, 20).scale.set(1.15, 1, 1);
    const segs = 32;
    const posArr = new Float32Array((segs + 1) * 2 * 3);
    const uvArr = new Float32Array((segs + 1) * 2 * 2);
    const idx = [];
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      uvArr.set([0, t, 1, t], i * 4);
      if (i < segs) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    }
    const ribbonGeo = new THREE.BufferGeometry();
    ribbonGeo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
    ribbonGeo.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
    ribbonGeo.setIndex(idx);
    const ribbonMat = material(c.cloth, { emissive: c.glow, emissiveIntensity: 0.22, roughness: 0.72, metalness: 0.08, side: THREE.DoubleSide, tex: 'cloth', repeat: 2 });
    const ribbonMesh = mesh(ribbonGeo, ribbonMat, scarfPivot);
    ribbonMesh.frustumCulled = false;
    ribbonMesh.userData.noMerge = true;
    parts.ribbon = { geo: ribbonGeo, segs, width: 0.36 };
    parts.cape = scarfPivot;

    // Ninja waist plates and pouches
    for (let i = -1; i <= 1; i++) bevelBox(0.28, 0.12, 0.42, 0.02, mats.secondary, body, i * 0.3, torsoBase + 0.13, 0.02).rotation.y = i * 0.25;
    for (const s of [-1, 1]) {
      bevelBox(0.2, 0.24, 0.16, 0.03, mats.leather, skirt, s * 0.52, -0.22, 0.14).rotation.z = s * -0.18;
      bevelBox(0.21, 0.05, 0.17, 0.01, mats.gold, skirt, s * 0.52, -0.12, 0.14);
    }
    for (const arm of [leftArm, rightArm]) {
      const s = arm === leftArm ? -1 : 1;
      const spike = mesh(new THREE.ConeGeometry(0.08, 0.42, 5), mats.secondary, arm, s * 0.12, 0.12, -0.06);
      spike.rotation.z = -s * 0.85;
      bevelBox(0.22, 0.12, 0.26, 0.025, mats.primary, arm, 0, 0.02, 0).rotation.z = s * 0.25;
    }
    const makeKama = (arm) => {
      const d = group(arm, 0, -1.06, 0.14);
      mesh(new THREE.CylinderGeometry(0.038, 0.04, 0.36, 8), mats.dark, d, 0, -0.06, 0);
      torusMesh(0.048, 0.012, mats.gold, d, 0, -0.22, 0, Math.PI / 2, 0, 0, 10);
      extrudePoly([[0, 0], [0.2, 0.08], [0.26, 0.5], [0.32, 1.05], [0.58, 1.42], [0.24, 1.22], [0.06, 0.62]], 0.045, mats.blade, d, 0, 0.12, 0, 0.01);
      extrudePoly([[0.2, 0.08], [0.26, 0.5], [0.32, 1.05], [0.58, 1.42], [0.46, 1.32], [0.24, 0.56]], 0.052, mats.glow, d, 0, 0.12, 0.004, 0.005);
      d.rotation.x = -0.75;
      return d;
    };
    parts.weapon = makeKama(rightArm);
    parts.offhand = makeKama(leftArm);
  }

  if (heroId === 'mage') {
    addHair(true);
    makeCape(body, parts, mats, 1.62, 2.15, false);
    // Gold waist sash and long side robe panels
    torusMesh(0.43, 0.045, mats.gold, body, 0, torsoBase + 0.14, 0, Math.PI / 2, 0, 0, 24).scale.set(1.05, 0.85, 1);
    for (const s of [-1, 1]) {
      const panel = extrudePoly([[-0.14, 0.2], [0.14, 0.2], [0.2, -0.95], [0, -1.22], [-0.2, -0.95]], 0.04, mats.secondary, skirt, s * 0.46, -0.1, 0.12, 0.012);
      panel.rotation.y = s * 0.45; panel.rotation.x = -0.1;
    }
    // Astrologer crown with star spires and front star gem
    torusMesh(0.28, 0.026, mats.gold, head, 0, 0.26, 0, Math.PI / 2, 0, 0, 28);
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI * 0.82 + (i / 6) * Math.PI * 1.64;
      const hSpire = i === 3 ? 0.3 : i % 2 ? 0.17 : 0.23;
      const sp = mesh(new THREE.ConeGeometry(0.032, hSpire, 5), mats.gold, head, Math.cos(a) * 0.28, 0.28 + hSpire * 0.45, Math.sin(a) * 0.28);
      sp.rotation.z = -Math.cos(a) * 0.18;
    }
    const crownStar = mesh(new THREE.OctahedronGeometry(0.085), mats.glow, head, 0, 0.4, 0.29);
    crownStar.scale.set(1, 1.35, 0.6);
    // Layered double star halo with star-point spikes on rings
    const haloBack = group(body, 0, 3.18, -0.52);
    const r1 = ring(0.86, 0.02, c.accent); r1.rotation.x = Math.PI / 2; r1.rotation.z = 0;
    haloBack.add(r1);
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6;
      const sp = mesh(new THREE.OctahedronGeometry(i % 3 === 0 ? 0.085 : 0.05), i % 3 === 0 ? mats.glow : mats.gold, haloBack, Math.cos(a) * 0.86, 0, Math.sin(a) * 0.86);
      sp.rotation.z = a; sp.userData.noMerge = true;
    }
    haloBack.rotation.x = Math.PI / 2 - 0.12;
    parts.rings.push(haloBack);
    const haloInner = ring(0.58, 0.016, c.secondary);
    haloInner.material = mats.gold;
    haloInner.position.set(0, 3.18, -0.54);
    haloInner.rotation.x = 0.1;
    body.add(haloInner);
    parts.rings.push(haloInner);

    // Orbiting astrolabe disc and 4 star crystals
    const disc = group(body, 0, 2.35, -0.72);
    mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.025, 24), mats.gold, disc);
    torusMesh(0.36, 0.016, mats.glow, disc, 0, 0, 0, Math.PI / 2, 0, 0, 32);
    disc.rotation.x = 0.55;
    parts.floaters.push({ mesh: disc, angle: 0, radius: 0.55, height: 2.25, speed: 0.55, fixedY: true });
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI * 0.5 + 0.4;
      const star = group(body);
      mesh(new THREE.OctahedronGeometry(0.15), mats.glow, star).scale.set(1, 1.4, 1);
      torusMesh(0.21, 0.012, mats.gold, star, 0, 0, 0, 0.6, 0, 0, 20);
      optimizeStatics(star);
      parts.floaters.push({ mesh: star, angle: a, radius: 1.22, height: 2.78, speed: 1.05 });
    }
    // Staff with armillary sphere star-track rings
    const staff = group(rightArm, 0, -0.92, 0.25);
    mesh(new THREE.CylinderGeometry(0.04, 0.055, 3.25, 10), mats.wood, staff, 0, 0.58, 0);
    for (const y of [-0.75, 0.3, 1.9]) torusMesh(0.055, 0.016, mats.gold, staff, 0, y, 0, Math.PI / 2, 0, 0, 12);
    torusMesh(0.34, 0.036, mats.gold, staff, 0, 2.25, 0, 0, 0, 0, 32);
    const orbit1 = torusMesh(0.3, 0.02, mats.gold, staff, 0, 2.25, 0, 0.7, 0.4, 0, 32);
    const orbit2 = torusMesh(0.25, 0.016, mats.accent, staff, 0, 2.25, 0, -0.6, 0.8, 0, 32);
    orbit1.userData.noMerge = true; orbit2.userData.noMerge = true;
    parts.rings.push(orbit1, orbit2);
    const starCore = mesh(new THREE.OctahedronGeometry(0.22), mats.glow, staff, 0, 2.25, 0);
    starCore.userData.noMerge = true;
    parts.weapon = staff;
    staff.rotation.x = 0.18;
    // Left-hand astral focus tome/orb
    const focus = group(leftArm, 0, -1.2, 0.22);
    mesh(new THREE.OctahedronGeometry(0.13), mats.glow, focus);
    torusMesh(0.22, 0.012, mats.gold, focus, 0, 0, 0, 0.9, 0.3, 0, 24);
    parts.offhand = focus;
    leftArm.rotation.x = -0.32;
  }

  if (heroId === 'marksman') {
    addHair(false);
    // Feathered cape + gold trim
    const capeP = makeCape(body, parts, mats, 1.38, 1.68, true);
    for (let i = -4; i <= 4; i++) {
      const f = mesh(leafShapeGeo(0.52, 0.13, 0.02), i % 2 ? mats.clothTrim : mats.secondary, capeP, i * 0.155, -1.25 + Math.abs(i) * 0.05, 0.02);
      f.rotation.z = Math.PI - i * 0.08;
      f.rotation.x = -0.15;
    }
    // Hood folded back on shoulders + feather headband
    torusMesh(0.31, 0.07, mats.cloth, head, 0, -0.02, -0.06, 0.35, 0, 0, 20);
    torusMesh(0.27, 0.024, mats.leather, head, 0, 0.18, 0, Math.PI / 2 + 0.15, 0, 0, 24);
    for (let i = 0; i < 3; i++) {
      const feather = mesh(leafShapeGeo(0.5 - i * 0.07, 0.07, 0.015), i === 1 ? mats.accent : mats.gold, head, -0.21 + i * 0.065, 0.24, -0.05 - i * 0.02);
      feather.rotation.z = 0.48 - i * 0.12;
      feather.rotation.x = -0.2;
    }
    // Leather chest straps
    for (const s of [-1, 1]) {
      const strap = bevelBox(0.11, 1.05, 0.06, 0.015, mats.leather, body, s * 0.18, torsoMid, 0.39 * bulky);
      strap.rotation.z = s * 0.42;
    }
    for (const arm of [leftArm, rightArm]) makePauldron(arm, arm === leftArm ? -1 : 1, mats, 0.9);
    // Mechanical articulated back wings (layered vanes + metal joints)
    for (const s of [-1, 1]) {
      const mech = group(body, s * 0.32, 2.32, -0.42);
      mech.rotation.z = -s * 0.22;
      mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.62, 8), mats.gold, mech, 0, 0.1, 0).rotation.z = s * 1.0;
      for (let i = 0; i < 4; i++) {
        const vane = extrudePoly([[0, -0.07], [0.92 - i * 0.12, 0.02], [1.02 - i * 0.12, 0.09], [0.08, 0.08]], 0.035, i === 0 ? mats.secondary : mats.primary, mech, 0, 0.08 - i * 0.11, -i * 0.035, 0.008);
        vane.rotation.z = s > 0 ? 0.42 - i * 0.16 : Math.PI - (0.42 - i * 0.16);
        if (s < 0) vane.position.x = 0;
        mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.06, 8), mats.gold, mech, 0, 0.08 - i * 0.11, 0).rotation.x = Math.PI / 2;
      }
    }
    // Quiver with visible fletching and nocks
    const quiver = group(body, -0.34, 2.02, -0.48);
    quiver.rotation.z = -0.3;
    latheMesh([[0.14, -0.6], [0.2, 0.4], [0.22, 0.52]], 12, mats.leather, quiver);
    torusMesh(0.21, 0.025, mats.gold, quiver, 0, 0.48, 0, Math.PI / 2, 0, 0, 16);
    for (let i = 0; i < 6; i++) {
      const ox = (i % 3 - 1) * 0.085, oz = (Math.floor(i / 3) - 0.5) * 0.11;
      mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.78, 5), mats.gold, quiver, ox, 0.82, oz);
      const fl = mesh(leafShapeGeo(0.24, 0.045, 0.01), i % 2 ? mats.accent : mats.clothTrim, quiver, ox, 1.05, oz);
      fl.rotation.y = i * 1.1;
      mesh(new THREE.ConeGeometry(0.035, 0.1, 5), mats.secondary, quiver, ox, 0.44, oz);
    }
    // Recurve compound longbow with limbs, riser, string and pulleys
    const bow = group(leftArm, -0.12, -0.96, 0.42);
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.14, -1.22, -0.14), new THREE.Vector3(-0.26, -0.78, 0.02), new THREE.Vector3(-0.34, 0, 0.08),
      new THREE.Vector3(-0.26, 0.78, 0.02), new THREE.Vector3(0.14, 1.22, -0.14)
    ]);
    mesh(new THREE.TubeGeometry(curve, 32, 0.048, 8, false), mats.wood, bow);
    const innerCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.14, -1.18, -0.13), new THREE.Vector3(-0.2, -0.72, 0.03), new THREE.Vector3(-0.28, 0, 0.1),
      new THREE.Vector3(-0.2, 0.72, 0.03), new THREE.Vector3(0.14, 1.18, -0.13)
    ]);
    mesh(new THREE.TubeGeometry(innerCurve, 28, 0.026, 6, false), mats.secondary, bow);
    bevelBox(0.14, 0.46, 0.16, 0.03, mats.primary, bow, -0.34, 0, 0.06);
    bevelBox(0.09, 0.26, 0.12, 0.02, mats.leather, bow, -0.34, 0, 0.08);
    for (const s of [-1, 1]) {
      mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.05, 16), mats.gold, bow, 0.14, s * 1.22, -0.14).rotation.x = Math.PI / 2;
      torusMesh(0.105, 0.016, mats.accent, bow, 0.14, s * 1.22, -0.14, 0, 0, 0, 20);
      bevelBox(0.18, 0.12, 0.07, 0.015, mats.gold, bow, -0.22, s * 0.78, 0.02);
    }
    cylinderBetween(bow, [0.2, -1.24, -0.15], [0.2, 1.24, -0.15], 0.01, mats.glow, 5);
    cylinderBetween(bow, [0.12, -1.2, -0.13], [0.12, 1.2, -0.13], 0.007, mats.white, 4);
    bow.rotation.y = -0.42;
    parts.offhand = bow;
    leftArm.rotation.x = -0.48;
    leftArm.rotation.z = 0.14;
    const arrow = group(rightArm, 0, -1.04, 0.18);
    mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.7, 6), mats.wood, arrow, 0, 0, 0.5).rotation.x = Math.PI / 2;
    mesh(new THREE.ConeGeometry(0.075, 0.26, 4), mats.glow, arrow, 0, 0, 1.44).rotation.x = Math.PI / 2;
    for (let k = 0; k < 3; k++) {
      const f = mesh(leafShapeGeo(0.24, 0.05, 0.008), mats.accent, arrow, 0, 0, -0.2);
      f.rotation.z = k * Math.PI * 2 / 3;
      f.rotation.x = Math.PI / 2;
    }
    parts.weapon = arrow;
    rightArm.rotation.x = -0.25;
  }

  if (heroId === 'support') {
    addHair(true);
    makeCape(body, parts, mats, 1.46, 1.95, false);
    // Double tier of overlapping petals for long dress
    const petalGeo = leafShapeGeo(1.06, 0.27, 0.02);
    for (let tier = 0; tier < 2; tier++) {
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4 + tier * Math.PI / 8;
        const holder = group(skirt);
        holder.rotation.y = a;
        const p = mesh(petalGeo, tier === 0 ? mats.secondary : mats.primary, holder, 0, tier === 0 ? 0.02 : -0.04, 0.42 + tier * 0.05);
        p.rotation.x = Math.PI - (tier === 0 ? 0.2 : 0.34);
      }
    }
    // Flower and leaf circlet + hair crown
    torusMesh(0.285, 0.024, mats.gold, head, 0, 0.21, 0, Math.PI / 2 + 0.12, 0, 0, 28);
    for (let i = 0; i < 9; i++) {
      const a = -Math.PI * 0.9 + (i / 8) * Math.PI * 1.8;
      const leaf = mesh(leafShapeGeo(0.22, 0.07, 0.012), mats.primary, head, Math.cos(a) * 0.29, 0.24 + Math.sin(a) * 0.03, Math.sin(a) * 0.28);
      leaf.rotation.z = -Math.cos(a) * 0.9 + Math.PI / 2;
      leaf.rotation.x = -Math.sin(a) * 0.6;
      if (i % 2 === 0) {
        mesh(new THREE.SphereGeometry(0.042, 8, 6), i % 4 === 0 ? mats.glow : mats.white, head, Math.cos(a) * 0.3, 0.28, Math.sin(a) * 0.29);
      }
    }
    // Branching natural antlers
    for (const s of [-1, 1]) {
      cylinderBetween(head, [s * 0.18, 0.24, 0], [s * 0.32, 0.5, -0.04], 0.048, mats.secondary, 8, 0.038);
      cylinderBetween(head, [s * 0.32, 0.5, -0.04], [s * 0.47, 0.74, -0.08], 0.038, mats.secondary, 8, 0.028);
      cylinderBetween(head, [s * 0.47, 0.74, -0.08], [s * 0.59, 0.96, -0.05], 0.028, mats.secondary, 7, 0.012);
      cylinderBetween(head, [s * 0.26, 0.38, -0.02], [s * 0.42, 0.54, 0.12], 0.03, mats.secondary, 7, 0.014);
      cylinderBetween(head, [s * 0.38, 0.62, -0.05], [s * 0.33, 0.85, 0.09], 0.026, mats.secondary, 7, 0.012);
      cylinderBetween(head, [s * 0.52, 0.84, -0.07], [s * 0.68, 0.93, 0.02], 0.02, mats.secondary, 6, 0.01);
      torusMesh(0.055, 0.016, mats.gold, head, s * 0.2, 0.27, 0, 0.5, 0, -s * 0.5, 12);
      // Pointed elf ears
      const ear = mesh(new THREE.ConeGeometry(0.075, 0.36, 6), mats.skin, head, s * 0.3, 0.04, 0);
      ear.rotation.z = -s * 1.28;
      // Translucent fairy wings (two pairs) with veins
      for (let wIdx = 0; wIdx < 2; wIdx++) {
        const wingPivot = group(body, s * 0.24, 2.36 - wIdx * 0.22, -0.36);
        const wl = 1.25 - wIdx * 0.32, ww = 0.36 - wIdx * 0.07;
        const wingMat = material(new THREE.Color(c.accent).lerp(new THREE.Color(0xeafff0), 0.45).getHex(), { transparent: true, opacity: 0.42, emissive: c.glow, emissiveIntensity: 0.32, roughness: 0.2, metalness: 0.05, side: THREE.DoubleSide, depthWrite: false });
        const wGeo = leafShapeGeo(wl, ww, 0);
        wGeo.translate(0, -0.02, 0);
        const wingMesh = mesh(wGeo, wingMat, wingPivot);
        wingMesh.userData.noMerge = true;
        const vein = cylinderBetween(wingPivot, [0, 0.02, 0.012], [0, wl * 0.88, 0.012], 0.008, mats.accent, 5);
        vein.userData.noMerge = true;
        for (const vs of [-1, 1]) {
          const sv = cylinderBetween(wingPivot, [0, wl * 0.38, 0.012], [vs * ww * 0.62, wl * 0.62, 0.012], 0.005, mats.accent, 4);
          sv.userData.noMerge = true;
        }
        wingPivot.rotation.set(-0.25, s * -0.32, -s * (wIdx === 0 ? 0.62 : 1.12));
        wingPivot.scale.x = s;
        if (!root.userData.flutterWings) root.userData.flutterWings = [];
        root.userData.flutterWings.push({ pivot: wingPivot, baseZ: wingPivot.rotation.z, phase: wIdx * 1.3, side: s });
      }
    }
    // Three spirit butterflies orbiting
    for (let i = 0; i < 3; i++) {
      const a = i * Math.PI * 2 / 3;
      const wisp = group(body);
      mesh(new THREE.SphereGeometry(0.045, 8, 6), mats.glow, wisp).scale.set(0.8, 1.8, 0.8);
      const bflyWings = [];
      for (const s of [-1, 1]) {
        const wp = group(wisp);
        const bw = mesh(leafShapeGeo(0.28, 0.13, 0), material(c.accent, { emissive: c.glow, emissiveIntensity: 0.7, transparent: true, opacity: 0.85, side: THREE.DoubleSide }), wp, 0, 0, 0);
        bw.rotation.z = s * 1.1 - Math.PI / 2 + (s > 0 ? Math.PI : 0);
        bw.rotation.z = s > 0 ? 0.3 : Math.PI - 0.3;
        wp.userData.noMerge = true;
        bflyWings.push({ pivot: wp, side: s });
      }
      torusMesh(0.28, 0.008, mats.accent, wisp, 0, -0.04, 0, Math.PI / 2, 0, 0, 20);
      optimizeStatics(wisp, new Set(bflyWings.map(b => b.pivot)));
      parts.floaters.push({ mesh: wisp, angle: a, radius: 1.25, height: 2.65, speed: -0.9, butterfly: bflyWings });
    }
    // Vine-wrapped staff topped with antler cradle and spirit pearl
    const staff = group(rightArm, 0, -0.92, 0.24);
    mesh(new THREE.CylinderGeometry(0.045, 0.068, 2.95, 10), mats.wood, staff, 0, 0.52, 0);
    const helixPts = [];
    for (let i = 0; i <= 40; i++) {
      const t = i / 40, a = t * Math.PI * 8;
      helixPts.push(new THREE.Vector3(Math.cos(a) * 0.062, -0.85 + t * 2.7, Math.sin(a) * 0.062));
    }
    mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(helixPts), 60, 0.018, 5, false), mats.primary, staff);
    for (const s of [-1, 1]) {
      const antler = new THREE.CatmullRomCurve3([new THREE.Vector3(s * 0.06, 1.85, 0), new THREE.Vector3(s * 0.34, 2.12, 0), new THREE.Vector3(s * 0.28, 2.48, 0)]);
      mesh(new THREE.TubeGeometry(antler, 14, 0.032, 6, false), mats.secondary, staff);
      cylinderBetween(staff, [s * 0.3, 2.2, 0], [s * 0.45, 2.38, 0.06], 0.022, mats.secondary, 6);
      const lf = mesh(leafShapeGeo(0.36, 0.12, 0.015), mats.primary, staff, s * 0.14, 1.92, 0.04);
      lf.rotation.z = -s * 0.7;
    }
    torusMesh(0.31, 0.016, mats.gold, staff, 0, 2.28, 0, 0.4, 0.3, 0, 28);
    mesh(new THREE.SphereGeometry(0.19, 16, 12), mats.glow, staff, 0, 2.28, 0);
    staff.rotation.x = 0.14;
    parts.weapon = staff;
    const flowerFocus = group(leftArm, 0, -1.2, 0.22);
    mesh(new THREE.SphereGeometry(0.11, 10, 8), mats.glow, flowerFocus);
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * 2 / 5;
      const petal = mesh(leafShapeGeo(0.24, 0.09, 0.01), mats.secondary, flowerFocus, Math.cos(a) * 0.06, Math.sin(a) * 0.06, -0.04);
      petal.rotation.z = a - Math.PI / 2;
    }
    parts.offhand = flowerFocus;
    leftArm.rotation.x = -0.28;
  }

  // Pauldrons for non-special cases
  if (heroId === 'assassin' || heroId === 'mage' || heroId === 'support') {
    for (const arm of [leftArm, rightArm]) {
      if (heroId === 'assassin') continue;
      makePauldron(arm, arm === leftArm ? -1 : 1, mats, heroId === 'mage' ? 0.96 : 0.88);
    }
  }

  // Merge static sub-geometries per rigid moving group to keep draw calls low without losing detail
  const animatedNodes = new Set([leftLeg, rightLeg, leftArm, rightArm, head, skirt, parts.cape, parts.weapon, parts.offhand, ...parts.rings]);
  for (const f of parts.floaters) animatedNodes.add(f.mesh);
  for (const obj of [body, leftLeg, rightLeg, leftArm, rightArm, head, skirt, parts.cape, parts.weapon, parts.offhand]) {
    if (obj) {
      const ex = new Set(animatedNodes);
      ex.delete(obj);
      optimizeStatics(obj, ex);
    }
  }

  for (const obj of [leftLeg, rightLeg, leftArm, rightArm, head, skirt, parts.cape, parts.weapon, parts.offhand]) setBaseRot(obj);

  const teamColor = team === 0 ? 0x38d9ff : team === 1 ? 0xff476f : 0xfbbf24;
  const baseRing = new THREE.Mesh(new THREE.RingGeometry(heroId === 'titan' ? 1.12 : 0.96, heroId === 'titan' ? 1.3 : 1.13, 48), new THREE.MeshBasicMaterial({ color: teamColor, transparent: true, opacity: 0.78, side: THREE.DoubleSide, depthWrite: false }));
  baseRing.rotation.x = -Math.PI / 2;
  baseRing.position.y = 0.045;
  baseRing.userData.teamRing = true;
  root.add(baseRing);

  root.userData.parts = parts;
  root.userData.hero = h;
  root.userData.teamRing = baseRing;
  return root;
}

function readBase(obj) {
  const r = obj && obj.userData.baseRot;
  return r ? r : { x: 0, y: 0, z: 0 };
}

export function animateHeroModel(model, time, moveAmount = 0, attackAnim = 0, skillAnim = 0, isPlayer = false) {
  const p = model.userData.parts;
  if (!p) return;
  const speedFactor = Math.min(1, moveAmount * 0.16);
  const walk = Math.sin(time * 11) * Math.min(0.62, moveAmount * 0.12);
  const swing = attackAnim > 0 ? Math.sin(Math.min(1, Math.max(0, 1 - attackAnim)) * Math.PI) : 0;

  if (p.leftLeg) p.leftLeg.rotation.x = readBase(p.leftLeg).x + walk;
  if (p.rightLeg) p.rightLeg.rotation.x = readBase(p.rightLeg).x - walk;

  const lb = readBase(p.leftArm), rb = readBase(p.rightArm);
  if (p.leftArm) {
    p.leftArm.rotation.x = lb.x - walk * 0.6 - swing * 0.35 - skillAnim * 0.85;
    p.leftArm.rotation.z = lb.z - skillAnim * 0.28 + Math.sin(time * 2.1) * 0.025;
  }
  if (p.rightArm) {
    p.rightArm.rotation.x = rb.x + walk * 0.65 - swing * 2.05 - skillAnim * 0.5;
    p.rightArm.rotation.z = rb.z - swing * 0.32 - skillAnim * 0.2;
  }

  if (p.body) {
    p.body.rotation.y = readBase(p.body).y + (skillAnim > 0 ? Math.sin(time * 20) * 0.58 * skillAnim : 0);
    p.body.position.y = (p.body.userData.baseY || 0) + Math.abs(Math.sin(time * 11)) * 0.055 * speedFactor + Math.sin(time * 2.5) * 0.016;
  }
  if (p.head) {
    const hb = readBase(p.head);
    p.head.rotation.y = hb.y + Math.sin(time * 1.6) * 0.07;
    p.head.rotation.z = hb.z + Math.sin(time * 2.2) * 0.025 - skillAnim * 0.1;
  }
  if (p.skirt) {
    const sb = readBase(p.skirt);
    p.skirt.rotation.y = sb.y + Math.sin(time * 5.5) * 0.035 * speedFactor;
    p.skirt.rotation.x = sb.x + Math.sin(time * 11 - 0.5) * 0.028 * speedFactor;
  }
  if (p.weapon) {
    const wb = readBase(p.weapon);
    const inertia = Math.sin(time * 11 - 1.1) * 0.065 * speedFactor + Math.sin(time * 2.3) * 0.022;
    p.weapon.rotation.x = wb.x - swing * 0.75 - skillAnim * 0.35 + inertia;
    p.weapon.rotation.z = wb.z - swing * 0.22 + Math.sin(time * 3.1 - 0.6) * 0.035;
  }
  if (p.offhand) {
    const ob = readBase(p.offhand);
    const armDelta = p.leftArm ? p.leftArm.rotation.x - lb.x : 0;
    p.offhand.rotation.x = ob.x - armDelta * (model.userData.hero?.id === 'titan' ? 0.72 : 0.35);
    p.offhand.rotation.z = ob.z + Math.sin(time * 2.6) * 0.02;
  }
  if (p.cape) {
    const cb = readBase(p.cape);
    const isScarf = !!p.ribbon;
    p.cape.rotation.x = cb.x + (isScarf ? -0.03 : 0.1 + Math.min(0.34, moveAmount * 0.04)) + Math.sin(time * 5.2) * 0.04 * (isScarf ? 0.4 : 1);
    p.cape.rotation.z = cb.z + Math.sin(time * (isScarf ? 3.6 : 2.5)) * (isScarf ? 0.09 : 0.05);
  }
  if (p.ribbon) {
    const { geo, segs, width } = p.ribbon;
    const attr = geo.attributes.position;
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const waveX = Math.sin(time * 5.8 - t * 4.6) * 0.22 * t + Math.sin(time * 2.7 + t * 2.4) * 0.08 * t;
      const cx = -t * 1.42 + waveX;
      const cy = -t * 0.98 + Math.sin(time * 4.4 - t * 5.4) * 0.11 * t + 0.32 * t * t;
      const cz = -t * 1.65 - Math.cos(time * 5.0 - t * 4.2) * 0.13 * t - speedFactor * 0.25 * t;
      const w = width * (1 - t * 0.38) * 0.5;
      const tilt = Math.sin(time * 4.2 - t * 4.5) * 0.45;
      attr.setXYZ(i * 2, cx - w * Math.sin(tilt), cy - w * Math.cos(tilt), cz - w * 0.25);
      attr.setXYZ(i * 2 + 1, cx + w * Math.sin(tilt), cy + w * Math.cos(tilt), cz + w * 0.25);
    }
    attr.needsUpdate = true;
    geo.computeVertexNormals();
  }
  for (const f of p.floaters) {
    const a = f.angle + time * f.speed;
    f.mesh.position.set(Math.cos(a) * f.radius, f.height + Math.sin(time * 2.5 + f.angle) * 0.16, Math.sin(a) * f.radius);
    f.mesh.rotation.y = time * 2;
    if (f.butterfly) {
      for (const bw of f.butterfly) bw.pivot.rotation.y = bw.side * (0.35 + Math.sin(time * 16 + f.angle) * 0.75);
    }
  }
  p.rings.forEach((r, i) => { r.rotation.z = time * (i % 2 ? -0.8 : 0.8); });

  if (model.userData.flutterWings) {
    const flutterSpeed = 5 + skillAnim * 12;
    for (const w of model.userData.flutterWings) w.pivot.rotation.z = w.baseZ + w.side * Math.sin(time * flutterSpeed + w.phase) * (0.12 + skillAnim * 0.14);
  }
  if (model.userData.bossWings) {
    for (const w of model.userData.bossWings) w.pivot.rotation.z = w.baseZ - w.side * (Math.sin(time * 2.6) * 0.18 + skillAnim * 0.28);
  }
  if (model.userData.wheels) {
    for (const w of model.userData.wheels) w.rotation.y = time * (2 + moveAmount * 1.5);
  }
  if (p.tail) p.tail.rotation.y = readBase(p.tail).y + Math.sin(time * 2.4) * 0.22;

  if (model.userData.teamRing) {
    model.userData.teamRing.material.opacity = isPlayer ? 0.95 : 0.58;
    model.userData.teamRing.scale.setScalar(isPlayer ? 1.12 + Math.sin(time * 4) * 0.05 : 1);
  }
}

export function setWireframe(object, enabled) {
  object.traverse(o => {
    if (!o.isMesh || o.userData.teamRing) return;
    if (enabled) {
      if (!o.userData._wireMat) o.userData._wireMat = new THREE.MeshBasicMaterial({ color: 0x69f5e8, wireframe: true, transparent: true, opacity: 0.72 });
      if (!o.userData._origMat) o.userData._origMat = o.material;
      o.material = o.userData._wireMat;
    } else if (o.userData._origMat) {
      o.material = o.userData._origMat;
    }
  });
}

export function disposeObject(obj) {
  obj.traverse(o => {
    if (o.geometry && !sharedGeos.has(o.geometry)) o.geometry.dispose();
    const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
    for (const m of mats) {
      if (matSet.has(m)) continue;
      if (m.map && !texSet.has(m.map)) m.map.dispose();
      m.dispose();
    }
    if (o.userData && o.userData._wireMat) {
      o.userData._wireMat.dispose();
      o.userData._wireMat = null;
    }
  });
  if (obj.parent) obj.parent.remove(obj);
}

function addCrystalStruts(parent, r, halfH, sxz, mat, strutR) {
  const pts = [[0, halfH, 0], [0, -halfH, 0]];
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + Math.PI / 4;
    pts.push([Math.cos(a) * r * sxz, 0, Math.sin(a) * r * sxz]);
  }
  for (let i = 0; i < 4; i++) {
    const e0 = pts[2 + i], e1 = pts[2 + (i + 1) % 4];
    cylinderBetween(parent, pts[0], e0, strutR, mat, 5);
    cylinderBetween(parent, pts[1], e0, strutR, mat, 5);
    cylinderBetween(parent, e0, e1, strutR * 0.85, mat, 5);
  }
}

export function createMinionModel(team, kind = 'melee') {
  const root = new THREE.Group();
  const blue = team === 0;
  const color = blue ? 0x2c82ad : 0xb22c46;
  const clothColor = blue ? 0x1d4d6e : 0x6e1d30;
  const accent = blue ? 0x5ce8ff : 0xff7b95;
  const bodyMat = material(color, { metalness: 0.52, roughness: 0.4, tex: 'metal' });
  const trimMat = material(0xd6b56e, { metalness: 0.78, roughness: 0.28 });
  const darkMat = material(0x232a38, { roughness: 0.6, metalness: 0.35, tex: 'leather' });
  const clothMat = material(clothColor, { roughness: 0.85, side: THREE.DoubleSide, tex: 'cloth', repeat: 2 });
  const bladeMat = material(0xd5e2ee, { metalness: 0.85, roughness: 0.24 });
  const glowMat = material(accent, { emissive: accent, emissiveIntensity: 0.95, roughness: 0.3 });
  const g = group(root);
  g.userData.baseY = 0;

  if (kind === 'cannon') {
    // Four-wheeled siege cannon carriage with barrel, rims, spokes and power core
    g.scale.setScalar(1.26);
    const woodMat = material(0x6a4930, { roughness: 0.75, tex: 'wood' });
    bevelBox(1.55, 0.42, 1.95, 0.06, woodMat, g, 0, 0.82, 0);
    bevelBox(1.7, 0.16, 2.1, 0.03, trimMat, g, 0, 1.06, 0);
    for (const s of [-1, 1]) {
      extrudePoly([[0, 0], [0.42, 0.08], [0.38, 0.62], [0, 0.5]], 0.08, bodyMat, g, s * 0.82, 1.1, 0.2).rotation.y = s * Math.PI / 2;
      mesh(new THREE.OctahedronGeometry(0.14), glowMat, g, s * 0.89, 1.35, 0.2);
    }
    const wheels = [];
    for (const sx of [-1, 1]) {
      for (const sz of [-0.72, 0.72]) {
        const holder = group(g, sx * 0.96, 0.56, sz);
        holder.rotation.z = Math.PI / 2;
        const spin = group(holder);
        torusMesh(0.49, 0.075, darkMat, spin, 0, 0, 0, Math.PI / 2, 0, 0, 24);
        torusMesh(0.41, 0.03, trimMat, spin, 0, 0, 0, Math.PI / 2, 0, 0, 24);
        for (let k = 0; k < 6; k++) {
          const a = k * Math.PI / 3;
          const spoke = bevelBox(0.07, 0.08, 0.84, 0.015, woodMat, spin, 0, 0, 0);
          spoke.rotation.y = a;
        }
        mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.22, 10), trimMat, spin);
        wheels.push(spin);
      }
    }
    const barrel = group(g, 0, 1.3, 0.12);
    barrel.rotation.x = -Math.PI / 2 + 0.22;
    mesh(new THREE.CylinderGeometry(0.29, 0.23, 1.95, 14), bodyMat, barrel, 0, 0.7, 0);
    torusMesh(0.31, 0.055, trimMat, barrel, 0, 1.62, 0, Math.PI / 2, 0, 0, 20);
    torusMesh(0.25, 0.04, trimMat, barrel, 0, 0.1, 0, Math.PI / 2, 0, 0, 20);
    for (const y of [0.5, 1.1]) torusMesh(0.26 + y * 0.02, 0.025, glowMat, barrel, 0, y, 0, Math.PI / 2, 0, 0, 20);
    mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 12), glowMat, barrel, 0, 1.68, 0);
    mesh(new THREE.SphereGeometry(0.38, 12, 10), bodyMat, g, 0, 1.42, -0.62).scale.set(1.15, 0.85, 1);
    mesh(new THREE.OctahedronGeometry(0.2), glowMat, g, 0, 1.65, -0.95);
    const wheelHolders = [...new Set(wheels.map(w => w.parent))];
    const ex = new Set([...wheelHolders, barrel]);
    optimizeStatics(g, ex);
    wheels.forEach(w => optimizeStatics(w));
    optimizeStatics(barrel);
    setBaseRot(barrel);
    root.userData.wheels = wheels;

    const parts = { body: g, leftLeg: group(g), rightLeg: group(g), leftArm: group(g), rightArm: group(g), head: group(g), cape: null, weapon: barrel, offhand: null, floaters: [], rings: [], torso: g, skirt: null };
    root.userData.parts = parts;
    root.userData.teamRing = makeTeamRing(root, 1.55, blue ? 0x38d9ff : 0xff476f);
    return root;
  }

  const isRanged = kind === 'ranged';
  const isSuper = kind === 'super';
  const scale = isSuper ? 1.2 : 0.78;
  g.scale.setScalar(scale);
  const hipY = 1.12;

  const leftLeg = group(g, -0.2, hipY, 0), rightLeg = group(g, 0.2, hipY, 0);
  for (const leg of [leftLeg, rightLeg]) {
    mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.5, 8), darkMat, leg, 0, -0.3, 0);
    bevelBox(0.27, 0.2, 0.42, 0.04, bodyMat, leg, 0, -hipY + 0.12, 0.07);
    bevelBox(0.28, 0.07, 0.44, 0.015, darkMat, leg, 0, -hipY + 0.035, 0.07);
    torusMesh(0.13, 0.022, trimMat, leg, 0, -0.62, 0.01, Math.PI / 2, 0, 0, 12);
  }

  latheMesh([[0.32, hipY - 0.1], [0.42, hipY + 0.12], [0.46, hipY + 0.55], [0.34, hipY + 0.78]], 12, isRanged ? clothMat : bodyMat, g, 0, 0, 0, 1, 1, 0.82);
  torusMesh(0.36, 0.04, trimMat, g, 0, hipY + 0.02, 0, Math.PI / 2, 0, 0, 20).scale.set(1.05, 0.88, 1);
  if (isRanged) latheMesh([[0.36, hipY - 0.05], [0.5, hipY - 0.62], [0.44, hipY - 0.64]], 12, clothMat, g, 0, 0, 0, 1, 1, 0.9);
  mesh(new THREE.OctahedronGeometry(0.1), glowMat, g, 0, hipY + 0.44, 0.36);

  const head = group(g, 0, hipY + 1.12, 0.02);
  mesh(new THREE.SphereGeometry(0.33, 14, 10), darkMat, head);
  mesh(new THREE.SphereGeometry(0.36, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), bodyMat, head, 0, 0.04, -0.01);
  torusMesh(0.355, 0.03, trimMat, head, 0, 0.06, 0, Math.PI / 2, 0, 0, 20);
  bevelBox(0.42, 0.09, 0.08, 0.015, darkMat, head, 0, 0.03, 0.31);
  bevelBox(0.36, 0.04, 0.04, 0.008, glowMat, head, 0, 0.03, 0.355);
  bevelBox(0.1, 0.32, 0.36, 0.02, trimMat, head, 0, 0.36, -0.03);
  if (isSuper) {
    for (const s of [-1, 1]) {
      const horn = mesh(new THREE.ConeGeometry(0.08, 0.46, 6), trimMat, head, s * 0.36, 0.2, 0);
      horn.rotation.z = -s * 1.0;
    }
  }

  const leftArm = group(g, -0.48, hipY + 0.66, 0), rightArm = group(g, 0.48, hipY + 0.66, 0);
  for (const arm of [leftArm, rightArm]) {
    mesh(new THREE.CylinderGeometry(0.11, 0.095, 0.5, 8), bodyMat, arm, 0, -0.24, 0.02);
    mesh(new THREE.SphereGeometry(0.105, 8, 6), darkMat, arm, 0, -0.52, 0.06);
    mesh(new THREE.SphereGeometry(isSuper ? 0.26 : 0.19, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), isSuper ? trimMat : bodyMat, arm, 0, 0.04, 0).scale.set(1.2, 0.9, 1.1);
    if (isSuper) mesh(new THREE.ConeGeometry(0.07, 0.34, 5), trimMat, arm, arm === leftArm ? -0.22 : 0.22, 0.22, -0.04).rotation.z = arm === leftArm ? 0.8 : -0.8;
  }

  const parts = { body: g, leftLeg, rightLeg, leftArm, rightArm, head, cape: null, weapon: null, offhand: null, floaters: [], rings: [], torso: g, skirt: null };

  if (isRanged) {
    const staff = group(rightArm, 0, -0.5, 0.16);
    mesh(new THREE.CylinderGeometry(0.03, 0.04, 1.75, 8), trimMat, staff, 0, 0.4, 0);
    torusMesh(0.2, 0.028, trimMat, staff, 0, 1.28, 0, 0, 0, 0, 20);
    mesh(new THREE.OctahedronGeometry(0.15), glowMat, staff, 0, 1.28, 0);
    staff.rotation.x = 0.2;
    parts.weapon = staff;
    const orb = group(leftArm, 0, -0.62, 0.24);
    mesh(new THREE.SphereGeometry(0.13, 10, 8), glowMat, orb);
    parts.offhand = orb;
    leftArm.rotation.x = -0.35;
  } else {
    const shield = group(leftArm, -0.08, -0.38, 0.3);
    if (isSuper) {
      extrudePoly([[-0.34, 0.62], [0.34, 0.62], [0.38, -0.3], [0, -0.72], [-0.38, -0.3]], 0.1, bodyMat, shield, 0, 0, 0, 0.025);
      extrudePoly([[-0.24, 0.48], [0.24, 0.48], [0.26, -0.24], [0, -0.54], [-0.26, -0.24]], 0.04, trimMat, shield, 0, 0, 0.06, 0.01);
      mesh(new THREE.OctahedronGeometry(0.13), glowMat, shield, 0, 0, 0.11);
    } else {
      bevelBox(0.5, 0.66, 0.09, 0.04, bodyMat, shield, 0, 0, 0);
      bevelBox(0.38, 0.5, 0.04, 0.02, trimMat, shield, 0, 0, 0.05);
      mesh(new THREE.OctahedronGeometry(0.1), glowMat, shield, 0, 0, 0.1);
    }
    shield.rotation.y = -0.2;
    parts.offhand = shield;
    leftArm.rotation.x = -0.3;
    const sword = group(rightArm, 0, -0.52, 0.14);
    mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.32, 6), darkMat, sword, 0, -0.1, 0);
    bevelBox(0.34, 0.06, 0.09, 0.015, trimMat, sword, 0, 0.06, 0);
    mesh(bladeGeometry(isSuper ? 1.15 : 0.82, isSuper ? 0.22 : 0.16, 0.04), bladeMat, sword, 0, 0.09, 0);
    sword.rotation.x = 0.42;
    parts.weapon = sword;
    if (isSuper) {
      const banner = group(g, -0.38, hipY + 0.5, -0.38);
      mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.1, 6), trimMat, banner, 0, 0.5, 0);
      extrudePoly([[0, 0], [0.62, 0], [0.5, -0.28], [0.62, -0.56], [0, -0.56]], 0.03, clothMat, banner, 0.02, 1.02, 0, 0.005);
    }
  }

  const animEx = new Set([leftLeg, rightLeg, leftArm, rightArm, head, parts.weapon, parts.offhand]);
  for (const grp of [g, leftLeg, rightLeg, leftArm, rightArm, head, parts.weapon, parts.offhand]) {
    if (!grp) continue;
    const ex = new Set(animEx); ex.delete(grp);
    optimizeStatics(grp, ex);
  }
  for (const obj of [leftLeg, rightLeg, leftArm, rightArm, head, parts.weapon, parts.offhand]) setBaseRot(obj);

  root.userData.parts = parts;
  root.userData.teamRing = makeTeamRing(root, 0.66 * scale, blue ? 0x38d9ff : 0xff476f);
  return root;
}

function makeTeamRing(root, radius, color, opacity = 0.55) {
  const m = new THREE.Mesh(new THREE.RingGeometry(radius * 0.9, radius, 32), new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.04;
  m.userData.teamRing = true;
  root.add(m);
  return m;
}

function swallowtailBannerGeo(w, h) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, -h);
  s.lineTo(0, -h * 0.74); s.lineTo(-w / 2, -h); s.closePath();
  return new THREE.ShapeGeometry(s);
}

export function createTowerModel(team) {
  const root = new THREE.Group();
  const blue = team === 0;
  const teamColor = blue ? 0x29c9ff : 0xff2e5f;
  const main = material(blue ? 0x2d4f6e : 0x633044, { metalness: 0.55, roughness: 0.38, tex: 'metal' });
  const stone = material(blue ? 0x6c8598 : 0x8b6973, { metalness: 0.22, roughness: 0.72, tex: 'rock' });
  const darkStone = material(blue ? 0x3a5266 : 0x4e3440, { metalness: 0.35, roughness: 0.58, tex: 'rock' });
  const gold = material(0xd8b164, { metalness: 0.82, roughness: 0.28, tex: 'metal' });
  const bannerMat = material(blue ? 0x1d7ea8 : 0xa91d3c, { roughness: 0.82, side: THREE.DoubleSide, tex: 'cloth', repeat: 2 });
  const conduitGlow = material(teamColor, { emissive: teamColor, emissiveIntensity: 0.85, roughness: 0.3, metalness: 0.2 });
  const crystalMat = material(blue ? 0x1aa4ff : 0xff2555, { metalness: 0.22, roughness: 0.24, emissive: blue ? 0x0e8ee8 : 0xe0123c, emissiveIntensity: 0.82, flatShading: true });
  const crystalInner = material(blue ? 0x62d6ff : 0xff6d93, { metalness: 0.1, roughness: 0.3, emissive: blue ? 0x2cb6ff : 0xff2a58, emissiveIntensity: 0.95, flatShading: true });

  // Three-tier octagonal steps and perimeter balustrade
  mesh(new THREE.CylinderGeometry(2.85, 3.15, 0.3, 8), darkStone, root, 0, 0.15, 0);
  mesh(new THREE.CylinderGeometry(2.5, 2.8, 0.28, 8), stone, root, 0, 0.43, 0);
  mesh(new THREE.CylinderGeometry(2.2, 2.45, 0.32, 8), stone, root, 0, 0.72, 0);
  torusMesh(2.28, 0.045, gold, root, 0, 0.88, 0, Math.PI / 2, 0, 0, 8).rotation.z = Math.PI / 8;
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4 + Math.PI / 8;
    const px = Math.cos(a) * 2.18, pz = Math.sin(a) * 2.18;
    bevelBox(0.16, 0.5, 0.16, 0.025, darkStone, root, px, 1.1, pz).rotation.y = -a;
    mesh(new THREE.OctahedronGeometry(0.11), gold, root, px, 1.42, pz);
  }
  torusMesh(2.18, 0.032, gold, root, 0, 1.32, 0, Math.PI / 2, 0, Math.PI / 8, 8);

  // Tapered tower shaft and metallic relief waist bands
  latheMesh([[1.5, 0.85], [1.42, 1.25], [1.24, 2.4], [1.16, 3.5], [1.1, 4.85]], 8, stone, root, 0, 0, 0);
  for (const y of [1.75, 3.35]) {
    const band = latheMesh([[1.3, y - 0.13], [1.36, y - 0.08], [1.36, y + 0.08], [1.3, y + 0.13]], 8, main, root);
    band.scale.set(1 - (y - 1.75) * 0.035, 1, 1 - (y - 1.75) * 0.035);
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4 + Math.PI / 8, r = (1.34 - (y - 1.75) * 0.04);
      const plaque = bevelBox(0.34, 0.2, 0.06, 0.015, gold, root, Math.cos(a) * r, y, Math.sin(a) * r);
      plaque.rotation.y = -a + Math.PI / 2;
    }
  }

  // Four stepped buttresses with glowing energy conduits and side banners
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + Math.PI / 4;
    const ca = Math.cos(a), sa = Math.sin(a);
    bevelBox(0.56, 1.15, 0.56, 0.06, darkStone, root, ca * 1.78, 1.4, sa * 1.78).rotation.y = -a;
    cylinderBetween(root, [ca * 1.82, 1.6, sa * 1.82], [ca * 1.26, 4.9, sa * 1.26], 0.24, main, 6, 0.19);
    cylinderBetween(root, [ca * 1.95, 1.2, sa * 1.95], [ca * 1.42, 5.05, sa * 1.42], 0.052, conduitGlow, 6);
    mesh(new THREE.ConeGeometry(0.28, 0.85, 5), gold, root, ca * 1.26, 5.32, sa * 1.26);

    const fa = i * Math.PI / 2;
    const fx = Math.cos(fa), fz = Math.sin(fa);
    const flag = group(root, fx * 1.38, 4.25, fz * 1.38);
    flag.rotation.y = -fa + Math.PI / 2;
    bevelBox(0.98, 0.055, 0.055, 0.012, gold, flag, 0, 0.02, 0);
    mesh(new THREE.ConeGeometry(0.07, 0.2, 5), gold, flag, -0.52, 0.02, 0).rotation.z = Math.PI / 2;
    mesh(new THREE.ConeGeometry(0.07, 0.2, 5), gold, flag, 0.52, 0.02, 0).rotation.z = -Math.PI / 2;
    mesh(swallowtailBannerGeo(0.78, 1.48), bannerMat, flag, 0, -0.03, 0.02);
    mesh(new THREE.OctahedronGeometry(0.14), gold, flag, 0, -0.42, 0.045).scale.set(1, 1.35, 0.3);
  }

  // Crown platform, prongs cradling a vivid faceted crystal
  latheMesh([[1.08, 4.8], [1.55, 4.95], [1.82, 5.2], [1.62, 5.42], [0.2, 5.42]], 8, main, root);
  torusMesh(1.74, 0.055, gold, root, 0, 5.26, 0, Math.PI / 2, 0, Math.PI / 8, 8);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + Math.PI / 4, ca = Math.cos(a), sa = Math.sin(a);
    cylinderBetween(root, [ca * 1.48, 5.25, sa * 1.48], [ca * 1.28, 5.85, sa * 1.28], 0.11, gold, 6, 0.07);
    cylinderBetween(root, [ca * 1.28, 5.85, sa * 1.28], [ca * 1.05, 6.25, sa * 1.05], 0.07, gold, 6, 0.03);
  }
  const crystal = group(root, 0, 6.5, 0);
  const gem = mesh(new THREE.OctahedronGeometry(0.98, 0), crystalMat, crystal, 0, 0, 0);
  gem.scale.set(1, 1.38, 1);
  const inner = mesh(new THREE.OctahedronGeometry(0.72, 0), crystalInner, crystal, 0, 0.05, 0);
  inner.scale.set(0.85, 1.45, 0.85);
  addCrystalStruts(crystal, 0.98, 1.35, 0.86, gold, 0.032);
  optimizeStatics(crystal);
  root.add(crystal);

  const halo = group(root, 0, 6.32, 0);
  halo.rotation.x = Math.PI / 2;
  torusMesh(1.78, 0.04, gold, halo, 0, 0, 0, 0, 0, 0, 48);
  torusMesh(1.62, 0.02, conduitGlow, halo, 0, 0, 0, 0, 0, 0, 48);
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    const rune = bevelBox(0.12, 0.2, 0.06, 0.01, i % 3 === 0 ? conduitGlow : gold, halo, Math.cos(a) * 1.78, Math.sin(a) * 1.78, 0);
    rune.rotation.z = a;
  }
  optimizeStatics(halo);
  optimizeStatics(root, new Set([crystal, halo]));

  root.userData.crystal = crystal;
  root.userData.halo = halo;
  return root;
}

export function createCrystalModel(team) {
  const root = new THREE.Group();
  const blue = team === 0;
  const crystalMat = material(blue ? 0x1aa4ff : 0xff2555, { metalness: 0.22, roughness: 0.24, emissive: blue ? 0x0d8de8 : 0xe0103a, emissiveIntensity: 0.82, flatShading: true });
  const crystalInner = material(blue ? 0x5fd4ff : 0xff6b90, { metalness: 0.12, roughness: 0.3, emissive: blue ? 0x28b4ff : 0xff2b5a, emissiveIntensity: 0.9, flatShading: true });
  const baseMat = material(blue ? 0x35536c : 0x5d3142, { metalness: 0.55, roughness: 0.4, tex: 'metal' });
  const stone = material(blue ? 0x5f798e : 0x7e5a66, { metalness: 0.25, roughness: 0.68, tex: 'rock' });
  const gold = material(0xdab566, { metalness: 0.8, roughness: 0.27, tex: 'metal' });

  mesh(new THREE.CylinderGeometry(4.2, 4.65, 0.42, 12), stone, root, 0, 0.21, 0);
  mesh(new THREE.CylinderGeometry(3.7, 4.15, 0.38, 12), baseMat, root, 0, 0.6, 0);
  mesh(new THREE.CylinderGeometry(3.15, 3.6, 0.36, 12), stone, root, 0, 0.95, 0);
  torusMesh(3.45, 0.06, gold, root, 0, 1.12, 0, Math.PI / 2, 0, 0, 12);
  const energyRing = mesh(new THREE.RingGeometry(4.85, 5.2, 64), new THREE.MeshBasicMaterial({ color: blue ? 0x2ec5ff : 0xff3560, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }), root, 0, 0.06, 0);
  energyRing.rotation.x = -Math.PI / 2;
  energyRing.userData.noMerge = true;

  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + Math.PI / 4, ca = Math.cos(a), sa = Math.sin(a);
    const pylon = group(root, ca * 3.35, 0.98, sa * 3.35);
    latheMesh([[0.42, 0], [0.36, 0.25], [0.26, 1.55], [0.34, 1.7], [0.12, 1.85]], 6, baseMat, pylon);
    torusMesh(0.32, 0.03, gold, pylon, 0, 1.62, 0, Math.PI / 2, 0, 0, 6);
    const topShard = mesh(new THREE.OctahedronGeometry(0.34), crystalMat, pylon, 0, 2.3, 0);
    topShard.scale.set(1, 1.55, 1);
    mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.1, 6), gold, root, ca * 2.5, 1.12, sa * 2.5).rotation.z = 0;
    cylinderBetween(root, [ca * 3.2, 1.15, sa * 3.2], [ca * 1.65, 2.4, sa * 1.65], 0.055, gold, 6);
  }

  const core = group(root, 0, 3.8, 0);
  const gem = mesh(new THREE.OctahedronGeometry(1.95, 0), crystalMat, core, 0, 0, 0);
  gem.scale.set(0.95, 1.35, 0.95);
  const inner = mesh(new THREE.OctahedronGeometry(1.36, 0), crystalInner, core, 0, 0.04, 0);
  inner.scale.set(0.85, 1.42, 0.85);
  addCrystalStruts(core, 1.95, 2.63, 0.85, gold, 0.055);

  const shards = group(core);
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3;
    const sh = mesh(new THREE.OctahedronGeometry(0.38), crystalMat, shards, Math.cos(a) * 2.85, (i % 2 ? 0.55 : -0.45), Math.sin(a) * 2.85);
    sh.scale.set(0.8, 1.7, 0.8);
    sh.rotation.z = -Math.cos(a) * 0.4;
    sh.rotation.x = Math.sin(a) * 0.4;
  }
  optimizeStatics(shards);
  optimizeStatics(core, new Set([shards]));
  root.userData.shards = shards;

  const shieldMat = new THREE.MeshBasicMaterial({ color: blue ? 0x4fd8ff : 0xff5c82, transparent: true, opacity: 0.085, depthWrite: false, side: THREE.FrontSide });
  const shield = new THREE.Mesh(new THREE.SphereGeometry(4.55, 32, 22), shieldMat);
  shield.position.y = 3.05;
  shield.userData.noMerge = true;
  const gridShell = new THREE.Mesh(new THREE.SphereGeometry(4.57, 24, 16), new THREE.MeshBasicMaterial({ color: blue ? 0x8ce8ff : 0xff9ab2, transparent: true, opacity: 0.045, wireframe: true, depthWrite: false }));
  shield.add(gridShell);
  root.add(shield);

  optimizeStatics(root, new Set([core, shield]));
  root.userData.core = core;
  root.userData.shield = shield;
  return root;
}

function buildGolem(kind) {
  const root = new THREE.Group();
  const red = kind === 'red';
  const bodyColor = red ? 0x8c3a28 : kind === 'blue' ? 0x275d8e : 0x4f6448;
  const glowColor = red ? 0xff5a2b : kind === 'blue' ? 0x35c8ff : 0x9be84c;
  const rockMat = material(bodyColor, { roughness: 0.78, metalness: 0.12, flatShading: true, tex: 'rock' });
  const darkRock = material(new THREE.Color(bodyColor).multiplyScalar(0.6).getHex(), { roughness: 0.85, metalness: 0.1, flatShading: true, tex: 'rock' });
  const trimMat = material(0x6d6758, { roughness: 0.55, metalness: 0.4 });
  const glowMat = material(glowColor, { emissive: glowColor, emissiveIntensity: 1.05, roughness: 0.28 });

  const g = group(root);
  g.scale.setScalar(0.9);
  g.userData.baseY = 0;
  const hipY = 1.28;
  const leftLeg = group(g, -0.42, hipY, 0), rightLeg = group(g, 0.42, hipY, 0);
  for (const leg of [leftLeg, rightLeg]) {
    mesh(new THREE.DodecahedronGeometry(0.32, 0), rockMat, leg, 0, -0.3, 0).scale.set(1, 1.25, 1);
    mesh(new THREE.OctahedronGeometry(0.22), trimMat, leg, 0, -0.64, 0.18).scale.set(1, 1.1, 0.7);
    bevelBox(0.44, 0.62, 0.48, 0.06, darkRock, leg, 0, -0.96, 0.02);
    bevelBox(0.52, 0.22, 0.68, 0.05, rockMat, leg, 0, -hipY + 0.11, 0.1);
    for (let k = -1; k <= 1; k++) mesh(new THREE.ConeGeometry(0.06, 0.22, 5), trimMat, leg, k * 0.14, -hipY + 0.1, 0.46).rotation.x = Math.PI / 2;
  }

  const torsoG = group(g);
  mesh(new THREE.DodecahedronGeometry(0.78, 0), rockMat, torsoG, 0, 1.88, 0).scale.set(1.38, 1.08, 0.98);
  mesh(new THREE.DodecahedronGeometry(0.58, 0), darkRock, torsoG, 0, 1.26, -0.05).scale.set(1.05, 0.8, 0.9);
  bevelBox(1.38, 0.26, 0.96, 0.05, trimMat, torsoG, 0, 1.32, 0);
  // Chest rune core and carved glowing fissures
  mesh(new THREE.OctahedronGeometry(0.26), glowMat, torsoG, 0, 1.9, 0.68).scale.set(1, 1.3, 0.55);
  torusMesh(0.3, 0.045, trimMat, torsoG, 0, 1.9, 0.66, 0, 0, 0, 6);
  for (const s of [-1, 1]) {
    const fissure = bevelBox(0.035, 0.38, 0.04, 0.008, glowMat, torsoG, s * 0.42, 1.95, 0.66);
    fissure.rotation.z = s * 0.45;
  }
  // Back rock spines
  for (let i = 0; i < 5; i++) {
    const spike = mesh(new THREE.ConeGeometry(0.16 - i * 0.018, 0.72 - i * 0.07, 5), i % 2 ? darkRock : glowMat, torsoG, 0, 2.35 - i * 0.22, -0.68);
    spike.rotation.x = -0.75;
  }

  const head = group(g, 0, 2.64, 0.14);
  bevelBox(0.66, 0.52, 0.58, 0.07, rockMat, head, 0, 0, 0);
  bevelBox(0.78, 0.16, 0.24, 0.03, darkRock, head, 0, 0.2, 0.25);
  bevelBox(0.48, 0.18, 0.36, 0.04, darkRock, head, 0, -0.28, 0.16);
  mesh(new THREE.OctahedronGeometry(0.09), glowMat, head, 0, 0.32, 0.3).rotation.z = Math.PI / 4;
  for (const s of [-1, 1]) {
    bevelBox(0.13, 0.08, 0.08, 0.015, glowMat, head, s * 0.17, 0.08, 0.3);
    const horn = latheMesh([[0.12, 0], [0.09, 0.24], [0.045, 0.5], [0.008, 0.74]], 7, trimMat, head, s * 0.32, 0.18, 0);
    horn.rotation.z = -s * (red ? 0.95 : 0.55);
    horn.rotation.x = -0.2;
  }

  const leftArm = group(g, -1.0, 2.22, 0), rightArm = group(g, 1.0, 2.22, 0);
  for (const arm of [leftArm, rightArm]) {
    const s = arm === leftArm ? -1 : 1;
    mesh(new THREE.DodecahedronGeometry(0.4, 0), rockMat, arm, s * 0.05, 0.05, 0).scale.set(1.1, 0.95, 1.1);
    mesh(new THREE.ConeGeometry(0.13, 0.46, 5), glowMat, arm, s * 0.16, 0.42, -0.1).rotation.z = -s * 0.5;
    cylinderBetween(arm, [0, -0.05, 0], [s * 0.08, -0.68, 0.1], 0.22, darkRock, 6, 0.18);
    mesh(new THREE.DodecahedronGeometry(0.34, 0), rockMat, arm, s * 0.1, -0.88, 0.16).scale.set(1, 1.25, 1);
    for (let k = -1; k <= 1; k++) mesh(new THREE.ConeGeometry(0.055, 0.24, 5), trimMat, arm, s * 0.1 + k * 0.12, -1.2, 0.24).rotation.x = Math.PI * 0.85;
  }

  partsGolem(root, g, leftLeg, rightLeg, leftArm, rightArm, head, glowColor, 1.22);
  return root;
}

function partsGolem(root, g, leftLeg, rightLeg, leftArm, rightArm, head, glowColor, ringRadius, extraEx = []) {
  const parts = { body: g, leftLeg, rightLeg, leftArm, rightArm, head, cape: null, weapon: null, offhand: null, floaters: [], rings: [], torso: g, skirt: null };
  const animEx = new Set([leftLeg, rightLeg, leftArm, rightArm, head, ...extraEx]);
  for (const grp of [g, leftLeg, rightLeg, leftArm, rightArm, head]) {
    const ex = new Set(animEx); ex.delete(grp);
    optimizeStatics(grp, ex);
  }
  for (const obj of [leftLeg, rightLeg, leftArm, rightArm, head]) setBaseRot(obj);
  root.userData.parts = parts;
  root.userData.teamRing = makeTeamRing(root, ringRadius, glowColor, 0.5);
}

function buildBatWing(side, membraneMat, boneMat) {
  const wingGroup = new THREE.Group();
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.2);
  shape.lineTo(1.2, 1.12);
  shape.lineTo(2.3, 1.82);
  shape.lineTo(3.4, 2.25);
  shape.quadraticCurveTo(2.48, 1.32, 2.8, 0.98);
  shape.quadraticCurveTo(1.94, 0.5, 2.1, 0.06);
  shape.quadraticCurveTo(1.24, -0.2, 1.38, -0.56);
  shape.quadraticCurveTo(0.62, -0.56, 0.16, -0.9);
  shape.closePath();
  const g = new THREE.ShapeGeometry(shape);
  const pa = g.attributes.position;
  for (let i = 0; i < pa.count; i++) {
    const px = pa.getX(i), py = pa.getY(i);
    pa.setXYZ(i, px * side, py, -0.12 * px - 0.05 * py);
  }
  g.computeVertexNormals();
  const mem = mesh(g, membraneMat, wingGroup);
  mem.userData.noMerge = true;

  // Leading edge arm bone and finger struts
  cylinderBetween(wingGroup, [0, 0.15, 0], [1.2 * side, 1.12, -0.16], 0.065, boneMat, 6, 0.05);
  cylinderBetween(wingGroup, [1.2 * side, 1.12, -0.16], [2.3 * side, 1.82, -0.28], 0.05, boneMat, 6, 0.035);
  cylinderBetween(wingGroup, [2.3 * side, 1.82, -0.28], [3.4 * side, 2.25, -0.4], 0.035, boneMat, 6, 0.015);
  for (const [fx, fy] of [[2.8, 0.98], [2.1, 0.06], [1.38, -0.56]]) {
    cylinderBetween(wingGroup, [1.2 * side, 1.12, -0.16], [fx * side, fy, -0.12 * fx - 0.05 * fy], 0.028, boneMat, 5, 0.016);
  }
  const thumb = mesh(new THREE.ConeGeometry(0.045, 0.28, 5), boneMat, wingGroup, 1.24 * side, 1.28, -0.16);
  thumb.rotation.z = -side * 0.4;
  optimizeStatics(wingGroup, new Set([mem]));
  return wingGroup;
}

function buildDragonBoss() {
  const root = new THREE.Group();
  const hideMat = material(0x3a2758, { metalness: 0.2, roughness: 0.66, tex: 'leather', repeat: 2 });
  const armorMat = material(0x5b3f82, { metalness: 0.55, roughness: 0.38, tex: 'metal' });
  const bellyMat = material(0x8f7aa8, { metalness: 0.25, roughness: 0.55 });
  const boneMat = material(0xd9cde8, { roughness: 0.38, metalness: 0.25 });
  const membraneMat = material(0x8e2d68, { emissive: 0x4a1145, emissiveIntensity: 0.45, roughness: 0.62, metalness: 0.1, side: THREE.DoubleSide, tex: 'leather' });
  const glowMat = material(0xe14dff, { emissive: 0xc62bff, emissiveIntensity: 1.05, roughness: 0.25 });
  const eyeGlow = material(0xff3d6e, { emissive: 0xff1e52, emissiveIntensity: 1.05, roughness: 0.25 });

  const g = group(root);
  g.scale.setScalar(1.72);
  g.userData.baseY = 0;

  // Long segmented dragon torso along Z
  mesh(new THREE.SphereGeometry(0.78, 14, 10), hideMat, g, 0, 1.48, 0.25).scale.set(1.05, 0.92, 1.35);
  mesh(new THREE.SphereGeometry(0.62, 12, 10), hideMat, g, 0, 1.34, -0.72).scale.set(1, 0.88, 1.35);
  mesh(new THREE.SphereGeometry(0.46, 10, 8), armorMat, g, 0, 1.26, -1.28).scale.set(1, 0.88, 1.2);
  // Belly plates and dorsal spine ridge
  for (let i = 0; i < 6; i++) {
    bevelBox(0.92 - i * 0.08, 0.12, 0.3, 0.03, bellyMat, g, 0, 1.02 - i * 0.02, 0.78 - i * 0.36);
  }
  for (let i = 0; i < 9; i++) {
    const z = 0.85 - i * 0.3;
    const sp = mesh(new THREE.ConeGeometry(0.09 - i * 0.004, 0.42 - i * 0.02, 5), boneMat, g, 0, 2.2 - Math.abs(i - 2) * 0.07, z);
    sp.rotation.x = -0.48;
  }
  mesh(new THREE.OctahedronGeometry(0.24), glowMat, g, 0, 1.58, 1.04).scale.set(1, 1.2, 0.6);
  // Shoulder armor plates
  for (const s of [-1, 1]) {
    mesh(new THREE.DodecahedronGeometry(0.36, 0), armorMat, g, s * 0.78, 1.88, 0.38).scale.set(1.15, 0.75, 1.3);
    for (let r = 0; r < 4; r++) {
      const scalePlate = bevelBox(0.12, 0.34, 0.36, 0.03, armorMat, g, s * (0.74 - r * 0.04), 1.46, 0.55 - r * 0.42);
      scalePlate.rotation.z = s * 0.35;
    }
  }

  // Neck rising forward to dragon skull
  cylinderBetween(g, [0, 1.68, 0.82], [0, 2.08, 1.18], 0.34, hideMat, 10, 0.28);
  cylinderBetween(g, [0, 2.08, 1.18], [0, 2.38, 1.42], 0.27, armorMat, 10, 0.23);
  for (let i = 0; i < 3; i++) {
    const sp = mesh(new THREE.ConeGeometry(0.075, 0.32, 5), boneMat, g, 0, 2.0 + i * 0.18, 0.98 + i * 0.18);
    sp.rotation.x = -0.6;
  }

  const head = group(g, 0, 2.48, 1.5);
  bevelBox(0.66, 0.48, 0.68, 0.07, armorMat, head, 0, 0.05, 0.06);
  // Tapered snout and hinged jaw with fangs
  const snout = bevelBox(0.46, 0.28, 0.62, 0.05, hideMat, head, 0, -0.02, 0.58);
  snout.scale.set(0.85, 1, 1);
  bevelBox(0.38, 0.11, 0.74, 0.02, boneMat, head, 0, -0.13, 0.52);
  const jaw = bevelBox(0.42, 0.14, 0.66, 0.03, hideMat, head, 0, -0.26, 0.46);
  jaw.rotation.x = 0.18;
  for (const s of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      const fang = mesh(new THREE.ConeGeometry(0.032, 0.14, 4), boneMat, head, s * (0.16 + k * 0.01), -0.16, 0.32 + k * 0.2);
      fang.rotation.z = Math.PI;
      mesh(new THREE.ConeGeometry(0.026, 0.12, 4), boneMat, head, s * 0.15, -0.2, 0.36 + k * 0.19);
    }
    // Fierce brow ridge + crimson eye
    const brow = bevelBox(0.26, 0.09, 0.26, 0.02, armorMat, head, s * 0.25, 0.24, 0.24);
    brow.rotation.z = -s * 0.25; brow.rotation.y = s * -0.25;
    mesh(new THREE.SphereGeometry(0.068, 10, 8), eyeGlow, head, s * 0.28, 0.15, 0.27).scale.set(1, 0.8, 1);
    // Swept-back horns + cheek spikes
    cylinderBetween(head, [s * 0.26, 0.24, -0.08], [s * 0.52, 0.58, -0.58], 0.095, boneMat, 8, 0.06);
    cylinderBetween(head, [s * 0.52, 0.58, -0.58], [s * 0.62, 0.78, -1.05], 0.06, boneMat, 7, 0.015);
    cylinderBetween(head, [s * 0.33, -0.05, 0.1], [s * 0.62, 0.1, -0.24], 0.055, boneMat, 6, 0.015);
  }
  mesh(new THREE.ConeGeometry(0.06, 0.32, 5), boneMat, head, 0, 0.3, 0.78).rotation.x = 0.5;
  mesh(new THREE.OctahedronGeometry(0.1), glowMat, head, 0, 0.3, 0.32);

  // Four clawed limbs; foot soles reach local y=0 for both hip heights
  const mkLimb = (x, hipY, z, isFore) => {
    const limb = group(g, x, hipY, z);
    const s = Math.sign(x);
    mesh(new THREE.SphereGeometry(isFore ? 0.28 : 0.34, 10, 8), hideMat, limb, 0, -0.24, 0).scale.set(0.95, 1.2, 1.1);
    cylinderBetween(limb, [0, -0.42, 0], [s * 0.08, -hipY + 0.42, 0.14], 0.19, armorMat, 8, 0.14);
    bevelBox(0.32, 0.38, 0.3, 0.05, armorMat, limb, s * 0.05, -hipY + 0.52, 0.14);
    bevelBox(0.44, 0.18, 0.54, 0.04, hideMat, limb, s * 0.08, -hipY + 0.12, 0.22);
    for (let k = -1; k <= 1; k++) {
      const talon = mesh(new THREE.ConeGeometry(0.055, 0.28, 5), boneMat, limb, s * 0.08 + k * 0.13, -hipY + 0.09, 0.5);
      talon.rotation.x = Math.PI * 0.62;
    }
    return limb;
  };
  const leftArm = mkLimb(-0.76, 1.36, 0.58, true), rightArm = mkLimb(0.76, 1.36, 0.58, true);
  const leftLeg = mkLimb(-0.64, 1.28, -1.06, false), rightLeg = mkLimb(0.64, 1.28, -1.06, false);

  // Segmented tail with spade tail-blade (animated via parts.tail)
  const tail = group(g, 0, 1.26, -1.4);
  const tailPts = [[0, 0, 0], [0.08, -0.08, -0.48], [0.2, -0.22, -0.95], [0.32, -0.4, -1.38], [0.28, -0.58, -1.78]];
  for (let i = 0; i < tailPts.length - 1; i++) {
    cylinderBetween(tail, tailPts[i], tailPts[i + 1], 0.24 - i * 0.045, hideMat, 8, 0.2 - i * 0.04);
    const spike = mesh(new THREE.ConeGeometry(0.06, 0.26, 5), boneMat, tail, tailPts[i][0], tailPts[i][1] + 0.22, tailPts[i][2]);
    spike.rotation.x = -0.5;
  }
  extrudePoly([[0, 0.26], [0.22, -0.05], [0, -0.38], [-0.22, -0.05]], 0.06, armorMat, tail, 0.28, -0.6, -1.98, 0.015).rotation.x = -0.35;
  extrudePoly([[0, 0.16], [0.13, -0.04], [0, -0.24], [-0.13, -0.04]], 0.07, glowMat, tail, 0.28, -0.6, -2.0, 0.01).rotation.x = -0.35;

  // Large scalloped membrane wings on dedicated pivots (flapped in animateHeroModel)
  const bossWings = [];
  for (const s of [-1, 1]) {
    const pivot = group(g, s * 0.56, 1.72, 0.22);
    const wing = buildBatWing(s, membraneMat, boneMat);
    wing.scale.setScalar(0.72);
    pivot.add(wing);
    pivot.rotation.z = -s * 0.24;
    pivot.rotation.y = s * -0.2;
    bossWings.push({ pivot, baseZ: pivot.rotation.z, side: s });
  }
  root.userData.bossWings = bossWings;

  partsGolem(root, g, leftLeg, rightLeg, leftArm, rightArm, head, 0xc45cff, 2.75, [tail, ...bossWings.map(w => w.pivot)]);
  const parts = root.userData.parts;
  parts.tail = tail;
  setBaseRot(tail);
  // Keep wing meshes unmerged per membrane/bone group inside pivot
  for (const bw of bossWings) bw.pivot.userData.baseRot = bw.pivot.rotation.clone();
  return root;
}

export function createMonsterModel(kind = 'camp') {
  if (kind === 'boss') return buildDragonBoss();
  return buildGolem(kind);
}

export function createHealthBar(width = 3.2, team = 0, name = '') {
  const canvas = document.createElement('canvas');
  canvas.width = 256; canvas.height = 64;
  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearFilter;
  const mat = new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(width, width * 0.25, 1);
  sprite.renderOrder = 20;
  sprite.userData.canvas = canvas;
  sprite.userData.texture = texture;
  sprite.userData.team = team;
  sprite.userData.name = name;
  return sprite;
}

export function drawHealthBar(sprite, ratio, shieldRatio = 0, label = '', level = 0) {
  const c = sprite.userData.canvas, ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 64);
  if (label) {
    ctx.font = 'bold 20px "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(0,0,0,.7)';
    ctx.fillText(`${level ? level + '级 ' : ''}${label}`, 129, 23);
    ctx.fillStyle = sprite.userData.team === 0 ? '#d8f8ff' : sprite.userData.team === 1 ? '#ffe0e7' : '#fef3c7';
    ctx.fillText(`${level ? level + '级 ' : ''}${label}`, 128, 22);
  }
  ctx.fillStyle = 'rgba(5,10,20,.86)';
  ctx.beginPath(); ctx.roundRect(18, 31, 220, 20, 5); ctx.fill();
  const w = Math.max(0, Math.min(1, ratio)) * 214;
  ctx.fillStyle = sprite.userData.team === 0 ? '#32e58d' : sprite.userData.team === 1 ? '#ff4d6d' : '#fbbf24';
  ctx.beginPath(); ctx.roundRect(21, 34, w, 14, 3); ctx.fill();
  if (shieldRatio > 0) {
    ctx.fillStyle = 'rgba(210,245,255,.85)';
    ctx.fillRect(21, 32, Math.min(214, 214 * shieldRatio), 4);
  }
  ctx.strokeStyle = 'rgba(255,255,255,.28)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.roundRect(18, 31, 220, 20, 5); ctx.stroke();
  sprite.userData.texture.needsUpdate = true;
}
