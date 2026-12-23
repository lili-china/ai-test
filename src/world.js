import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const WORLD_SIZE = 156;
export const BASES = [new THREE.Vector2(-56, 56), new THREE.Vector2(56, -56)];
export const FOUNTAINS = [new THREE.Vector2(-65, 65), new THREE.Vector2(65, -65)];
export const LANES = [
  { name: '对抗路', points: [[-56, 56], [-46, 46], [-46, -20], [-20, -46], [46, -46], [56, -56]] },
  { name: '中路', points: [[-56, 56], [-43, 43], [0, 0], [43, -43], [56, -56]] },
  { name: '发育路', points: [[-56, 56], [-46, 46], [20, 46], [46, 20], [46, -46], [56, -56]] }
];

// 16 brush patches in point-symmetric pairs; inner edges stay clear of lane centers (lane half-width ~3.8).
export const BRUSH_AREAS = [
  { x: -30.5, z: -9.5, r: 4.2 }, { x: -36.5, z: 17.5, r: 3.8 },
  { x: -18, z: -35.5, r: 3.9 }, { x: -11.5, z: 32, r: 4.1 },
  { x: -14, z: -3.5, r: 3.6 }, { x: -3.5, z: 15.8, r: 3.6 },
  { x: -54.5, z: 13.5, r: 3.5 }, { x: -13.5, z: -54.5, r: 3.5 },
  { x: 30.5, z: 9.5, r: 4.2 }, { x: 36.5, z: -17.5, r: 3.8 },
  { x: 18, z: 35.5, r: 3.9 }, { x: 11.5, z: -32, r: 4.1 },
  { x: 14, z: 3.5, r: 3.6 }, { x: 3.5, z: -15.8, r: 3.6 },
  { x: 54.5, z: -13.5, r: 3.5 }, { x: 13.5, z: 54.5, r: 3.5 }
];

function computeMetrics(lane) {
  const segs = [];
  let total = 0;
  for (let i = 0; i < lane.points.length - 1; i++) {
    const [x1, z1] = lane.points[i], [x2, z2] = lane.points[i + 1];
    const len = Math.hypot(x2 - x1, z2 - z1);
    segs.push({ x1, z1, x2, z2, start: total, len });
    total += len;
  }
  lane.metrics = segs;
  lane.length = total;
}
LANES.forEach(computeMetrics);

export function lanePoint(laneIndex, s, out = new THREE.Vector2()) {
  const l = LANES[laneIndex];
  const d = Math.max(0, Math.min(l.length, s));
  for (const seg of l.metrics) {
    if (d <= seg.start + seg.len || seg === l.metrics[l.metrics.length - 1]) {
      const t = Math.max(0, Math.min(1, (d - seg.start) / seg.len));
      return out.set(seg.x1 + (seg.x2 - seg.x1) * t, seg.z1 + (seg.z2 - seg.z1) * t);
    }
  }
  return out.set(...l.points[l.points.length - 1]);
}

export function pointOnLaneFraction(laneIndex, t) {
  return lanePoint(laneIndex, LANES[laneIndex].length * t);
}

export function closestLaneInfo(x, z) {
  let best = { dist: Infinity, lane: 0, s: 0 };
  LANES.forEach((l, li) => {
    for (const seg of l.metrics) {
      const dx = seg.x2 - seg.x1, dz = seg.z2 - seg.z1;
      const t = Math.max(0, Math.min(1, ((x - seg.x1) * dx + (z - seg.z1) * dz) / (seg.len * seg.len)));
      const px = seg.x1 + dx * t, pz = seg.z1 + dz * t;
      const d = Math.hypot(x - px, z - pz);
      if (d < best.dist) best = { dist: d, lane: li, s: seg.start + seg.len * t };
    }
  });
  return best;
}

function laneNormal(li, s) {
  const p0 = lanePoint(li, Math.max(0, s - 0.8)), p1 = lanePoint(li, Math.min(LANES[li].length, s + 0.8));
  const dx = p1.x - p0.x, dz = p1.y - p0.y, l = Math.hypot(dx, dz) || 1;
  return { x: -dz / l, z: dx / l };
}

function seededRandom(seed) {
  let s = seed;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

function drawPath(ctx, points, scale, offset) {
  ctx.beginPath();
  points.forEach(([x, z], i) => {
    const px = (x + offset) * scale, pz = (z + offset) * scale;
    if (i === 0) ctx.moveTo(px, pz); else ctx.lineTo(px, pz);
  });
}

function mergePlain(geos) {
  const norm = geos.map(g0 => {
    const g = g0.index ? g0.toNonIndexed() : g0.clone();
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') g.deleteAttribute(k);
    return g;
  });
  const out = mergeGeometries(norm, false);
  norm.forEach(g => g.dispose());
  geos.forEach(g => g.dispose());
  return out;
}

function grassBladeGeo() {
  const positions = [], normals = [], uvs = [], colors = [], indices = [];
  const levels = [[0, 0.12, 0], [0.32, 0.095, 0.04], [0.66, 0.06, 0.13], [1, 0.0, 0.26]];
  levels.forEach(([y, w, z], i) => {
    const shade = 0.42 + (i / 3) * 0.58;
    if (w > 0) {
      positions.push(-w, y, z, w, y, z);
      normals.push(0, 0.25, 1, 0, 0.25, 1);
      uvs.push(0, y, 1, y);
      colors.push(shade, shade, shade * 0.92, shade, shade, shade * 0.92);
    } else {
      positions.push(0, y, z);
      normals.push(0, 0.3, 1);
      uvs.push(0.5, y);
      colors.push(1, 1, 0.95);
    }
  });
  indices.push(0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4, 4, 5, 6);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  g.setIndex(indices);
  return g;
}

function swallowBannerGeo(w, h) {
  const s = new THREE.Shape();
  s.moveTo(0, 0); s.lineTo(w, 0); s.lineTo(w, -h);
  s.lineTo(w * 0.5, -h * 0.76); s.lineTo(0, -h); s.closePath();
  const g = new THREE.ShapeGeometry(s);
  g.translate(0, 0, 0);
  return g;
}

export function buildWorld(scene) {
  const rand = seededRandom(20261223);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 2048;
  const ctx = canvas.getContext('2d');
  const S = 2048 / WORLD_SIZE, OFF = WORLD_SIZE / 2;
  const bg = ctx.createLinearGradient(0, 0, 2048, 2048);
  bg.addColorStop(0, '#244c3e'); bg.addColorStop(.5, '#2b5845'); bg.addColorStop(1, '#203f38');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, 2048, 2048);

  for (let i = 0; i < 18000; i++) {
    const x = rand() * 2048, y = rand() * 2048, r = 1 + rand() * 7;
    ctx.fillStyle = rand() > .5 ? `rgba(119,166,105,${0.03 + rand() * .07})` : `rgba(5,29,24,${0.03 + rand() * .07})`;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }

  for (const [cx, cz, rx, rz] of [[-25, -5, 22, 19], [25, 5, 22, 19], [-15, 25, 17, 14], [15, -25, 17, 14]]) {
    const gx = (cx + OFF) * S, gz = (cz + OFF) * S;
    const gr = ctx.createRadialGradient(gx, gz, 4, gx, gz, rx * S);
    gr.addColorStop(0, 'rgba(13,48,35,.46)'); gr.addColorStop(1, 'rgba(13,48,35,0)');
    ctx.fillStyle = gr;
    ctx.save(); ctx.translate(gx, gz); ctx.scale(1, rz / rx); ctx.beginPath(); ctx.arc(0, 0, rx * S, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }

  // River channel along z = x with pebble banks.
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  drawPath(ctx, [[-80, -80], [80, 80]], S, OFF);
  ctx.strokeStyle = '#4f5c4c'; ctx.lineWidth = 17.2 * S; ctx.stroke();
  ctx.strokeStyle = '#153a4c'; ctx.lineWidth = 15.2 * S; ctx.stroke();
  ctx.strokeStyle = '#1c627a'; ctx.lineWidth = 13.2 * S; ctx.stroke();
  ctx.strokeStyle = 'rgba(70,186,207,.24)'; ctx.lineWidth = 9.5 * S; ctx.stroke();
  for (let i = 0; i < 110; i++) {
    const t = rand() * 150 - 75, off = (rand() - .5) * 10;
    ctx.strokeStyle = `rgba(137,235,244,${.08 + rand() * .15})`;
    ctx.lineWidth = 1 + rand() * 2;
    ctx.beginPath();
    ctx.moveTo((t + off + OFF) * S, (t - off + OFF) * S);
    ctx.lineTo((t + off + 1.8 + OFF) * S, (t - off + 1.8 + OFF) * S);
    ctx.stroke();
  }

  // Three lanes with stone shoulders and cobble joints.
  for (const lane of LANES) {
    drawPath(ctx, lane.points, S, OFF);
    ctx.strokeStyle = '#2d3b33'; ctx.lineWidth = 8.9 * S; ctx.stroke();
    ctx.strokeStyle = '#655f4d'; ctx.lineWidth = 7.7 * S; ctx.stroke();
    ctx.strokeStyle = '#7f7860'; ctx.lineWidth = 6.8 * S; ctx.stroke();
    // Subtle cross-slab joints along each metric segment.
    for (const seg of lane.metrics) {
      const dx = (seg.x2 - seg.x1) / seg.len, dz = (seg.z2 - seg.z1) / seg.len;
      const nx = -dz, nz = dx;
      ctx.strokeStyle = 'rgba(52,48,38,.28)'; ctx.lineWidth = 1.6;
      for (let d = 1.5; d < seg.len; d += 2.4) {
        const cx = seg.x1 + dx * d, cz = seg.z1 + dz * d;
        ctx.beginPath();
        ctx.moveTo((cx - nx * 3.1 + OFF) * S, (cz - nz * 3.1 + OFF) * S);
        ctx.lineTo((cx + nx * 3.1 + OFF) * S, (cz + nz * 3.1 + OFF) * S);
        ctx.stroke();
      }
    }
    drawPath(ctx, lane.points, S, OFF);
    ctx.setLineDash([8, 13]); ctx.strokeStyle = 'rgba(225,209,158,.13)'; ctx.lineWidth = 1.1 * S; ctx.stroke(); ctx.setLineDash([]);
  }

  // Stone bridges where river crosses roads.
  for (const [bx, bz, angle] of [[0, 0, -Math.PI / 4], [-33, -33, Math.PI / 4], [33, 33, Math.PI / 4]]) {
    ctx.save(); ctx.translate((bx + OFF) * S, (bz + OFF) * S); ctx.rotate(angle);
    ctx.fillStyle = '#4d544b'; ctx.fillRect(-9 * S, -4.3 * S, 18 * S, 8.6 * S);
    ctx.fillStyle = '#7d7964'; ctx.fillRect(-9 * S, -3.6 * S, 18 * S, 7.2 * S);
    ctx.strokeStyle = 'rgba(42,44,40,.38)'; ctx.lineWidth = 2;
    for (let k = -8; k <= 8; k += 2) { ctx.beginPath(); ctx.moveTo(k * S, -3.6 * S); ctx.lineTo(k * S, 3.6 * S); ctx.stroke(); }
    ctx.fillStyle = '#a79668'; ctx.fillRect(-9 * S, -4.2 * S, 18 * S, .35 * S); ctx.fillRect(-9 * S, 3.85 * S, 18 * S, .35 * S);
    ctx.restore();
  }

  // Ground brush patches matching BRUSH_AREAS radius exactly.
  for (const b of BRUSH_AREAS) {
    const px = (b.x + OFF) * S, pz = (b.z + OFF) * S, pr = b.r * S;
    const gr = ctx.createRadialGradient(px, pz, pr * 0.2, px, pz, pr);
    gr.addColorStop(0, 'rgba(20,64,32,.92)');
    gr.addColorStop(0.78, 'rgba(32,88,42,.78)');
    gr.addColorStop(1, 'rgba(42,105,50,0)');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(px, pz, pr, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(118,196,92,.2)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(px, pz, pr * 0.88, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 55; i++) {
      const a = rand() * Math.PI * 2, rr = Math.sqrt(rand()) * pr * 0.9;
      ctx.strokeStyle = rand() > 0.5 ? 'rgba(130,214,96,.35)' : 'rgba(12,42,22,.4)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(px + Math.cos(a) * rr, pz + Math.sin(a) * rr);
      ctx.lineTo(px + Math.cos(a) * rr * 1.03, pz + Math.sin(a) * rr * 1.03 - 4);
      ctx.stroke();
    }
  }

  // Base platforms painted on terrain.
  for (let team = 0; team < 2; team++) {
    const b = BASES[team], px = (b.x + OFF) * S, pz = (b.y + OFF) * S;
    const g = ctx.createRadialGradient(px, pz, 2, px, pz, 16 * S);
    g.addColorStop(0, team === 0 ? 'rgba(75,207,238,.36)' : 'rgba(255,86,119,.33)');
    g.addColorStop(.65, 'rgba(100,107,100,.55)'); g.addColorStop(1, 'rgba(40,52,46,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px, pz, 16 * S, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = team === 0 ? 'rgba(112,231,255,.55)' : 'rgba(255,118,143,.52)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(px, pz, 10.5 * S, 0, Math.PI * 2); ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE), new THREE.MeshStandardMaterial({ map: texture, roughness: .92, metalness: .04 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  ground.name = 'ground';
  scene.add(ground);

  const water = new THREE.Mesh(new THREE.PlaneGeometry(175, 14), new THREE.MeshStandardMaterial({ color: 0x2cb4cf, emissive: 0x0a5068, emissiveIntensity: .4, transparent: true, opacity: .2, roughness: .12, metalness: .5, depthWrite: false }));
  water.rotation.x = -Math.PI / 2;
  water.rotation.z = Math.PI / 4;
  water.position.y = .055;
  scene.add(water);

  const decor = new THREE.Group();
  scene.add(decor);
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();

  const campPositions = [
    { x: -24, z: 13, type: 'blue' }, { x: -11, z: -23, type: 'red' },
    { x: 24, z: -13, type: 'red' }, { x: 11, z: 23, type: 'blue' }
  ];

  // River edge reeds and glowing stones.
  const reedGeo = new THREE.ConeGeometry(.11, 1.25, 5);
  const reedMat = new THREE.MeshStandardMaterial({ color: 0x4b8f66, roughness: .9 });
  const reeds = new THREE.InstancedMesh(reedGeo, reedMat, 260);
  for (let i = 0; i < 260; i++) {
    const t = rand() * 128 - 64, side = (rand() > .5 ? 1 : -1) * (6.3 + rand() * 1.6);
    dummy.position.set(t + side, .55, t - side);
    dummy.rotation.set((rand() - .5) * .2, rand() * 6, (rand() - .5) * .25);
    dummy.scale.setScalar(.7 + rand() * .7); dummy.updateMatrix(); reeds.setMatrixAt(i, dummy.matrix);
  }
  reeds.receiveShadow = true; scene.add(reeds);

  // 3D grass clusters: one InstancedMesh for blades + one for broad fern fans, aligned to BRUSH_AREAS.
  const BLADES_PER = 165;
  const grassMat = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: .82, metalness: .02, side: THREE.DoubleSide });
  const grass = new THREE.InstancedMesh(grassBladeGeo(), grassMat, BRUSH_AREAS.length * BLADES_PER);
  let gi = 0;
  for (const b of BRUSH_AREAS) {
    for (let i = 0; i < BLADES_PER; i++) {
      const a = rand() * Math.PI * 2, rr = Math.sqrt(rand()) * b.r * 0.86;
      const x = b.x + Math.cos(a) * rr, z = b.z + Math.sin(a) * rr;
      const centerFactor = 1 - (rr / b.r) * 0.32;
      dummy.position.set(x, 0, z);
      dummy.rotation.set((rand() - .5) * .16, rand() * Math.PI * 2, (rand() - .5) * .16);
      dummy.rotateOnWorldAxis(new THREE.Vector3(-Math.sin(a), 0, Math.cos(a)), -(rr / b.r) * 0.24);
      const h = (1.35 + rand() * 0.85) * centerFactor;
      dummy.scale.set(1.1 + rand() * 0.8, h, 1.1 + rand() * 0.5);
      dummy.updateMatrix();
      grass.setMatrixAt(gi, dummy.matrix);
      const huePick = rand();
      col.setHex(huePick < 0.3 ? 0x2f8f46 : huePick < 0.72 ? 0x4cb553 : 0x84d55e);
      col.offsetHSL((rand() - .5) * 0.025, 0, (rand() - .5) * 0.06);
      grass.setColorAt(gi, col);
      gi++;
    }
  }
  grass.castShadow = false; grass.receiveShadow = true;
  scene.add(grass);

  const fanLeaf = new THREE.PlaneGeometry(0.5, 1.5, 1, 3);
  fanLeaf.translate(0, 0.75, 0);
  const fp = fanLeaf.attributes.position;
  for (let i = 0; i < fp.count; i++) {
    const y = fp.getY(i), t = y / 1.5;
    fp.setX(i, fp.getX(i) * Math.sin(Math.max(0.06, t) * Math.PI));
    fp.setZ(i, -t * t * 0.45);
  }
  fanLeaf.computeVertexNormals();
  const fanGeos = [];
  for (let k = 0; k < 5; k++) {
    const lg = fanLeaf.clone();
    lg.rotateX(0.45);
    lg.rotateY(k * Math.PI * 2 / 5);
    fanGeos.push(lg);
  }
  const fernGeo = mergePlain(fanGeos);
  fanLeaf.dispose();
  const fernMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .85, side: THREE.DoubleSide });
  const FERNS_PER = 22;
  const ferns = new THREE.InstancedMesh(fernGeo, fernMat, BRUSH_AREAS.length * FERNS_PER);
  let fi = 0;
  for (const b of BRUSH_AREAS) {
    for (let i = 0; i < FERNS_PER; i++) {
      const a = rand() * Math.PI * 2, rr = Math.sqrt(rand()) * b.r * 0.75;
      dummy.position.set(b.x + Math.cos(a) * rr, 0.02, b.z + Math.sin(a) * rr);
      dummy.rotation.set(0, rand() * 6.28, 0);
      dummy.scale.setScalar(0.85 + rand() * 0.65);
      dummy.updateMatrix();
      ferns.setMatrixAt(fi, dummy.matrix);
      col.setHex(rand() > 0.5 ? 0x3ca552 : 0x267a41).offsetHSL(0, 0, (rand() - .5) * 0.08);
      ferns.setColorAt(fi, col);
      fi++;
    }
  }
  ferns.receiveShadow = true;
  scene.add(ferns);

  // Instanced forest; obstacles only off the lanes, bases and brush circles.
  const inBrush = (x, z, pad = 0) => BRUSH_AREAS.some(b => Math.hypot(x - b.x, z - b.z) < b.r + pad);
  const treePositions = [];
  let attempts = 0;
  while (treePositions.length < 210 && attempts < 6000) {
    attempts++;
    const x = rand() * 142 - 71, z = rand() * 142 - 71;
    if (closestLaneInfo(x, z).dist < 9.2) continue;
    if (BASES.some(b => Math.hypot(x - b.x, z - b.y) < 17)) continue;
    if (Math.abs(z - x) < 7.5) continue;
    if (inBrush(x, z, 1.8)) continue;
    if (campPositions.some(c => Math.hypot(x - c.x, z - c.z) < 5.2)) continue;
    if (treePositions.some(p => Math.hypot(x - p.x, z - p.z) < 3.8)) continue;
    treePositions.push({ x, z, s: .8 + rand() * .65, rot: rand() * 6.28 });
  }
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4a3829, roughness: .95 });
  const leafMat1 = new THREE.MeshStandardMaterial({ color: 0x1c5d47, roughness: .82 });
  const leafMat2 = new THREE.MeshStandardMaterial({ color: 0x28785b, roughness: .8 });
  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(.25, .4, 2.4, 6), trunkMat, treePositions.length);
  const crownsA = new THREE.InstancedMesh(new THREE.ConeGeometry(1.65, 3.2, 7), leafMat1, treePositions.length);
  const crownsB = new THREE.InstancedMesh(new THREE.ConeGeometry(1.25, 2.6, 7), leafMat2, treePositions.length);
  treePositions.forEach((p, i) => {
    dummy.position.set(p.x, 1.15 * p.s, p.z); dummy.rotation.set(0, p.rot, 0); dummy.scale.setScalar(p.s); dummy.updateMatrix(); trunks.setMatrixAt(i, dummy.matrix);
    dummy.position.y = 3.15 * p.s; dummy.updateMatrix(); crownsA.setMatrixAt(i, dummy.matrix);
    dummy.position.y = 4.25 * p.s; dummy.scale.setScalar(p.s * .88); dummy.updateMatrix(); crownsB.setMatrixAt(i, dummy.matrix);
  });
  for (const im of [trunks, crownsA, crownsB]) { im.castShadow = true; im.receiveShadow = true; scene.add(im); }

  const obstacles = treePositions.map(p => ({ x: p.x, z: p.z, r: .68 * p.s }));
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x586c68, roughness: .8, metalness: .15 });
  const rocks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1.2, 0), rockMat, 42);
  for (let i = 0; i < 42; i++) {
    let x, z, tries = 0;
    do { x = rand() * 130 - 65; z = rand() * 130 - 65; tries++; } while ((closestLaneInfo(x, z).dist < 10 || Math.abs(z - x) < 9 || BASES.some(b => Math.hypot(x - b.x, z - b.y) < 16) || inBrush(x, z, 1.4)) && tries < 100);
    const s = .6 + rand() * 1.1;
    dummy.position.set(x, .55 * s, z); dummy.rotation.set(rand(), rand() * 6, rand() * .4); dummy.scale.set(s * 1.2, s * .8, s); dummy.updateMatrix(); rocks.setMatrixAt(i, dummy.matrix);
    if (tries < 100) obstacles.push({ x, z, r: .85 * s });
  }
  rocks.castShadow = true; rocks.receiveShadow = true; scene.add(rocks);

  // River lotus pads, blossoms and warm floating lanterns (avoiding bridges and boss pools).
  const lotusShape = new THREE.Shape();
  lotusShape.absarc(0, 0, 1, 0.24, Math.PI * 2 - 0.24, false);
  lotusShape.lineTo(0, 0); lotusShape.closePath();
  const lotusGeo = new THREE.ShapeGeometry(lotusShape, 18);
  lotusGeo.rotateX(-Math.PI / 2);
  const lotusMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .6, metalness: .05, side: THREE.DoubleSide });
  const lotusPositions = [];
  for (let tries = 0; tries < 900 && lotusPositions.length < 86; tries++) {
    const t = rand() * 136 - 68, side = (rand() - .5) * 10.6;
    const x = t + side, z = t - side;
    if (closestLaneInfo(x, z).dist < 8.6) continue;
    if (Math.hypot(x + 21, z + 21) < 6.5 || Math.hypot(x - 21, z - 21) < 6.5) continue;
    if (lotusPositions.some(p => Math.hypot(x - p.x, z - p.z) < 1.5)) continue;
    lotusPositions.push({ x, z, s: .38 + rand() * .5, rot: rand() * 6.28 });
  }
  const lotuses = new THREE.InstancedMesh(lotusGeo, lotusMat, lotusPositions.length);
  lotusPositions.forEach((p, i) => {
    dummy.position.set(p.x, .085 + (i % 3) * 0.004, p.z);
    dummy.rotation.set(0, p.rot, 0);
    dummy.scale.setScalar(p.s);
    dummy.updateMatrix();
    lotuses.setMatrixAt(i, dummy.matrix);
    col.setHex(i % 3 === 0 ? 0x4da868 : i % 3 === 1 ? 0x3d9258 : 0x68b96e);
    lotuses.setColorAt(i, col);
  });
  scene.add(lotuses);

  const blossomGeo = new THREE.ConeGeometry(0.24, 0.24, 6);
  blossomGeo.scale(1, 0.85, 1);
  const blossomMat = new THREE.MeshStandardMaterial({ color: 0xffb7d5, emissive: 0xff7eb6, emissiveIntensity: .28, roughness: .45 });
  const blossomCount = Math.min(22, lotusPositions.length);
  const blossoms = new THREE.InstancedMesh(blossomGeo, blossomMat, blossomCount);
  for (let i = 0; i < blossomCount; i++) {
    const p = lotusPositions[i * 3 % lotusPositions.length];
    dummy.position.set(p.x + 0.2, .22, p.z - 0.15);
    dummy.rotation.set(0.1, i, 0.08);
    dummy.scale.setScalar(0.8 + (i % 3) * 0.18);
    dummy.updateMatrix(); blossoms.setMatrixAt(i, dummy.matrix);
  }
  scene.add(blossoms);

  const lanternGeo = new THREE.CylinderGeometry(0.21, 0.26, 0.28, 8);
  const lanternMat = new THREE.MeshStandardMaterial({ color: 0xffe3a3, emissive: 0xffa636, emissiveIntensity: .95, roughness: .4 });
  const lanternPositions = [];
  for (let tries = 0; tries < 600 && lanternPositions.length < 38; tries++) {
    const t = rand() * 142 - 71, side = (rand() - .5) * 11.4;
    const x = t + side, z = t - side;
    if (closestLaneInfo(x, z).dist < 8.8) continue;
    if (Math.hypot(x + 21, z + 21) < 6.5 || Math.hypot(x - 21, z - 21) < 6.5) continue;
    if (lanternPositions.some(p => Math.hypot(x - p.x, z - p.z) < 2.6)) continue;
    lanternPositions.push({ x, z });
  }
  const lanterns = new THREE.InstancedMesh(lanternGeo, lanternMat, lanternPositions.length);
  lanternPositions.forEach((p, i) => {
    dummy.position.set(p.x, .19, p.z);
    dummy.rotation.set(0, i, 0); dummy.scale.setScalar(1);
    dummy.updateMatrix(); lanterns.setMatrixAt(i, dummy.matrix);
  });
  scene.add(lanterns);

  // Base and river rune rings.
  for (let team = 0; team < 2; team++) {
    const b = BASES[team];
    const color = team === 0 ? 0x4de5ff : 0xff5277;
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .45, side: THREE.DoubleSide, depthWrite: false });
    for (const r of [5.5, 10.5, 14]) {
      const ring = new THREE.Mesh(new THREE.RingGeometry(r, r + .18, 64), mat);
      ring.rotation.x = -Math.PI / 2; ring.position.set(b.x, .08, b.y); decor.add(ring);
    }
    const f = FOUNTAINS[team];
    const healCircle = new THREE.Mesh(new THREE.CircleGeometry(7, 48), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .16, side: THREE.DoubleSide, depthWrite: false }));
    healCircle.rotation.x = -Math.PI / 2; healCircle.position.set(f.x, .09, f.y); decor.add(healCircle);
    const pillarMat = new THREE.MeshStandardMaterial({ color: team === 0 ? 0x436e86 : 0x784052, metalness: .45, roughness: .5 });
    const glowMat = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.2 });
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3 + (team ? Math.PI : 0);
      const x = b.x + Math.cos(a) * 13.5, z = b.y + Math.sin(a) * 13.5;
      const p = new THREE.Mesh(new THREE.CylinderGeometry(.55, .8, 4.8, 6), pillarMat); p.position.set(x, 2.4, z); p.castShadow = true; decor.add(p);
      const c = new THREE.Mesh(new THREE.OctahedronGeometry(.65), glowMat); c.position.set(x, 5.2, z); decor.add(c);
    }
  }

  // Mid bridge crest and jungle camp pads + rune sigils.
  const midRing = new THREE.Mesh(new THREE.RingGeometry(3.2, 3.45, 8), new THREE.MeshBasicMaterial({ color: 0xe7c77e, transparent: true, opacity: .32, side: THREE.DoubleSide }));
  midRing.rotation.x = -Math.PI / 2; midRing.rotation.z = Math.PI / 8; midRing.position.y = .1; decor.add(midRing);
  const runeGeosByType = { blue: [], red: [] };
  for (const c of campPositions) {
    const pad = new THREE.Mesh(new THREE.RingGeometry(2.4, 2.75, 32), new THREE.MeshBasicMaterial({ color: c.type === 'blue' ? 0x38bdf8 : 0xfb5d3d, transparent: true, opacity: .32, side: THREE.DoubleSide, depthWrite: false }));
    pad.rotation.x = -Math.PI / 2; pad.position.set(c.x, .07, c.z); decor.add(pad);
    for (const [inner, outer] of [[1.4, 1.5], [3.1, 3.22], [3.55, 3.62]]) {
      const rg = new THREE.RingGeometry(inner, outer, 48);
      rg.rotateX(-Math.PI / 2); rg.translate(c.x, .075, c.z);
      runeGeosByType[c.type].push(rg);
    }
    for (let k = 0; k < 16; k++) {
      const a = k * Math.PI / 8;
      const tick = new THREE.PlaneGeometry(0.12, 0.38);
      tick.rotateX(-Math.PI / 2); tick.rotateY(a);
      tick.translate(c.x + Math.cos(a) * 3.32, .076, c.z - Math.sin(a) * 3.32);
      runeGeosByType[c.type].push(tick);
    }
    for (let k = 0; k < 8; k++) {
      const a0 = k * Math.PI / 4, a1 = a0 + Math.PI * 5 / 8;
      const x0 = Math.cos(a0) * 2.2, z0 = Math.sin(a0) * 2.2, x1 = Math.cos(a1) * 2.2, z1 = Math.sin(a1) * 2.2;
      const len = Math.hypot(x1 - x0, z1 - z0);
      const bar = new THREE.PlaneGeometry(0.06, len);
      bar.rotateX(-Math.PI / 2);
      bar.rotateY(Math.atan2(x0 - x1, z0 - z1));
      bar.translate(c.x + (x0 + x1) / 2, .074, c.z + (z0 + z1) / 2);
      runeGeosByType[c.type].push(bar);
    }
  }
  for (const type of ['blue', 'red']) {
    const geo = mergePlain(runeGeosByType[type]);
    const rm = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: type === 'blue' ? 0x67e8f9 : 0xff7a5c, transparent: true, opacity: .42, side: THREE.DoubleSide, depthWrite: false }));
    scene.add(rm);
  }

  // Tower-side pennant flags and lane approach lamp posts (instanced, off lane centers).
  const poleParts = [
    new THREE.CylinderGeometry(0.045, 0.06, 3.2, 6).translate(0, 1.6, 0),
    new THREE.BoxGeometry(0.86, 0.05, 0.05).translate(0.38, 3.05, 0),
    new THREE.OctahedronGeometry(0.09).translate(0, 3.3, 0)
  ];
  const flagPoleGeo = mergePlain(poleParts);
  const flagClothGeo = swallowBannerGeo(0.74, 1.35);
  flagClothGeo.translate(0.05, 3.0, 0);

  const lampPostParts = [
    new THREE.CylinderGeometry(0.34, 0.46, 0.36, 8).translate(0, 0.18, 0),
    new THREE.CylinderGeometry(0.1, 0.14, 2.9, 8).translate(0, 1.8, 0),
    new THREE.TorusGeometry(0.16, 0.03, 6, 12).rotateX(Math.PI / 2).translate(0, 3.25, 0),
    new THREE.ConeGeometry(0.34, 0.35, 6).translate(0, 4.08, 0)
  ];
  const lampPostGeo = mergePlain(lampPostParts);
  const lampCrystalGeo = new THREE.OctahedronGeometry(0.3);
  lampCrystalGeo.scale(1, 1.45, 1);

  const flagPoles = [], flagCloths = [], lampPosts = [], lampCrystals = [];
  const fractionsByTeam = [[0.43, 0.24], [0.57, 0.76]];
  for (let team = 0; team < 2; team++) {
    for (let li = 0; li < 3; li++) {
      for (const tf of fractionsByTeam[team]) {
        const p = lanePoint(li, LANES[li].length * tf);
        const n = laneNormal(li, LANES[li].length * tf);
        for (const side of [-1, 1]) {
          const x = p.x + n.x * side * 5.9, z = p.y + n.z * side * 5.9;
          if (inBrush(x, z, 0.8) || Math.abs(z - x) < 8) continue;
          flagPoles.push({ x, z, rot: Math.atan2(n.x * side, n.z * side) });
          flagCloths.push({ x, z, rot: Math.atan2(n.x * side, n.z * side), team });
        }
      }
      for (const s of [12, 20, 28]) {
        const p = lanePoint(li, team === 0 ? s : LANES[li].length - s);
        const n = laneNormal(li, team === 0 ? s : LANES[li].length - s);
        for (const side of [-1, 1]) {
          const x = p.x + n.x * side * 5.7, z = p.y + n.z * side * 5.7;
          if (inBrush(x, z, 0.8)) continue;
          lampPosts.push({ x, z });
          lampCrystals.push({ x, z, team });
        }
      }
    }
  }
  const flagMetalMat = new THREE.MeshStandardMaterial({ color: 0xc8a45c, metalness: .75, roughness: .32 });
  const fPoleIM = new THREE.InstancedMesh(flagPoleGeo, flagMetalMat, flagPoles.length);
  flagPoles.forEach((p, i) => {
    dummy.position.set(p.x, 0, p.z); dummy.rotation.set(0, p.rot, 0); dummy.scale.setScalar(1); dummy.updateMatrix();
    fPoleIM.setMatrixAt(i, dummy.matrix);
  });
  fPoleIM.castShadow = true; scene.add(fPoleIM);

  const flagClothMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .78, side: THREE.DoubleSide });
  const fClothIM = new THREE.InstancedMesh(flagClothGeo, flagClothMat, flagCloths.length);
  flagCloths.forEach((p, i) => {
    dummy.position.set(p.x, 0, p.z); dummy.rotation.set(0, p.rot, 0); dummy.scale.setScalar(1); dummy.updateMatrix();
    fClothIM.setMatrixAt(i, dummy.matrix);
    fClothIM.setColorAt(i, col.setHex(p.team === 0 ? 0x2494c8 : 0xc42b4c));
  });
  scene.add(fClothIM);

  const lampPostMat = new THREE.MeshStandardMaterial({ color: 0x4b5a68, metalness: .62, roughness: .4 });
  const lPostIM = new THREE.InstancedMesh(lampPostGeo, lampPostMat, lampPosts.length);
  lampPosts.forEach((p, i) => {
    dummy.position.set(p.x, 0, p.z); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(1); dummy.updateMatrix();
    lPostIM.setMatrixAt(i, dummy.matrix);
  });
  lPostIM.castShadow = true; scene.add(lPostIM);

  // Separate team-tinted instanced crystal lanterns for saturated glow.
  const lampBlue = lampCrystals.filter(p => p.team === 0), lampRed = lampCrystals.filter(p => p.team === 1);
  for (const [list, hex] of [[lampBlue, 0x4de5ff], [lampRed, 0xff5277]]) {
    if (!list.length) continue;
    const im = new THREE.InstancedMesh(lampCrystalGeo, new THREE.MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: .85, roughness: .25 }), list.length);
    list.forEach((p, i) => {
      dummy.position.set(p.x, 3.68, p.z); dummy.rotation.set(0, i, 0); dummy.scale.setScalar(1); dummy.updateMatrix();
      im.setMatrixAt(i, dummy.matrix);
    });
    scene.add(im);
  }

  // Base plaza guardian stone sculptures placed between lane entrances.
  const statueStoneParts = [
    new THREE.BoxGeometry(1.9, 0.55, 1.9).translate(0, 0.28, 0),
    new THREE.BoxGeometry(1.5, 0.35, 1.5).translate(0, 0.72, 0),
    new THREE.CylinderGeometry(0.42, 0.62, 2.6, 6).translate(0, 2.2, 0),
    new THREE.OctahedronGeometry(0.42).scale(1, 1.6, 1).translate(0, 3.85, 0)
  ];
  const statueWingParts = [
    new THREE.BoxGeometry(0.22, 2.0, 0.85).rotateZ(0.32).translate(-0.72, 2.3, -0.1),
    new THREE.BoxGeometry(0.22, 2.0, 0.85).rotateZ(-0.32).translate(0.72, 2.3, -0.1)
  ];
  const statueGeo = mergePlain([...statueStoneParts, ...statueWingParts]);
  const statuePositions = [];
  for (let team = 0; team < 2; team++) {
    const b = BASES[team];
    for (let i = 0; i < 12 && statuePositions.filter(s => s.team === team).length < 4; i++) {
      const a = (i / 12) * Math.PI * 2 + Math.PI / 12;
      const x = b.x + Math.cos(a) * 19.5, z = b.y + Math.sin(a) * 19.5;
      if (closestLaneInfo(x, z).dist < 7.2) continue;
      if (Math.abs(z - x) < 9 || inBrush(x, z, 2.5)) continue;
      if (statuePositions.some(p => Math.hypot(p.x - x, p.z - z) < 6)) continue;
      statuePositions.push({ x, z, rot: Math.atan2(b.x - x, b.y - z), team });
    }
  }
  const statueMat = new THREE.MeshStandardMaterial({ color: 0x84929a, roughness: .68, metalness: .2 });
  const statueIM = new THREE.InstancedMesh(statueGeo, statueMat, statuePositions.length);
  statuePositions.forEach((p, i) => {
    dummy.position.set(p.x, 0, p.z); dummy.rotation.set(0, p.rot, 0); dummy.scale.setScalar(1); dummy.updateMatrix();
    statueIM.setMatrixAt(i, dummy.matrix);
  });
  statueIM.castShadow = true; statueIM.receiveShadow = true; scene.add(statueIM);

  // Outer boundary cliffs/fog wall ring.
  const borderGeo = new THREE.BoxGeometry(160, 5, 3);
  const borderMat = new THREE.MeshStandardMaterial({ color: 0x152b2b, roughness: .95 });
  for (let i = 0; i < 4; i++) {
    const wall = new THREE.Mesh(borderGeo, borderMat);
    if (i < 2) { wall.position.set(0, 1.5, i === 0 ? -79 : 79); }
    else { wall.rotation.y = Math.PI / 2; wall.position.set(i === 2 ? -79 : 79, 1.5, 0); }
    scene.add(wall);
  }

  return { ground, obstacles, decor, campPositions, water, texture };
}
