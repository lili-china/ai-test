import * as THREE from 'three';
import { HERO_MAP } from './heroes.js';
import { createHeroModel, animateHeroModel, disposeObject, setWireframe as setModelWireframe } from './models.js';

function makeMagicCircleTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 1024;
  const ctx = c.getContext('2d');
  ctx.translate(512, 512);
  ctx.strokeStyle = '#ffffff';
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = '#ffffff';
  ctx.shadowBlur = 10;
  for (const [r, w] of [[486, 5], [466, 2], [408, 3], [392, 1.5], [286, 4], [268, 2], [168, 2.5]]) {
    ctx.lineWidth = w;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
  }
  for (let i = 0; i < 64; i++) {
    const a = i * Math.PI / 32;
    const r0 = i % 4 === 0 ? 412 : 430, r1 = 462;
    ctx.lineWidth = i % 4 === 0 ? 4 : 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
    ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
    ctx.stroke();
  }
  for (let i = 0; i < 24; i++) {
    const a = i * Math.PI / 12 + 0.13;
    ctx.save();
    ctx.rotate(a);
    ctx.translate(0, -352);
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-9, 12); ctx.lineTo(0, -14); ctx.lineTo(9, 12);
    if (i % 2 === 0) { ctx.moveTo(-7, 3); ctx.lineTo(7, 3); }
    else { ctx.moveTo(0, -14); ctx.lineTo(0, 16); }
    ctx.stroke();
    ctx.restore();
  }
  for (let k = 0; k < 2; k++) {
    ctx.beginPath();
    for (let i = 0; i <= 6; i++) {
      const a = i * Math.PI / 3 + k * Math.PI / 3 - Math.PI / 2;
      const x = Math.cos(a) * 268, y = Math.sin(a) * 268;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 8;
    const r = i % 2 ? 178 : 258;
    const x = Math.cos(a) * r, y = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath(); ctx.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export class HeroPreview {
  constructor(container) {
    this.container = container;
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x08111f, 0.036);
    this.camera = new THREE.PerspectiveCamera(36, 1, 0.1, 120);
    this.camera.position.set(6.1, 5.9, 13.6);
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    this.scene.add(new THREE.HemisphereLight(0xc4deff, 0x232c40, 1.35));
    const key = new THREE.DirectionalLight(0xffe7c4, 2.65);
    key.position.set(5.5, 9.5, 7.5); key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.left = -6; key.shadow.camera.right = 6;
    key.shadow.camera.top = 8; key.shadow.camera.bottom = -4;
    key.shadow.camera.near = 1; key.shadow.camera.far = 28;
    key.shadow.bias = -0.0004;
    this.scene.add(key);
    const rim = new THREE.DirectionalLight(0x4be4ff, 2.9);
    rim.position.set(-6.5, 6, -6); this.scene.add(rim);
    const warmRim = new THREE.DirectionalLight(0xffb469, 1.5);
    warmRim.position.set(6, 4, -5); this.scene.add(warmRim);
    const fill = new THREE.DirectionalLight(0xb7a4ff, 0.85);
    fill.position.set(-4, 3.5, 8); this.scene.add(fill);
    this.accentLight = new THREE.PointLight(0x58ffe0, 11, 11, 1.6);
    this.accentLight.position.set(0, 1.1, 3.2); this.scene.add(this.accentLight);

    const stage = new THREE.Group();
    this.scene.add(stage);
    this.stageGroup = stage;
    const stone = new THREE.MeshStandardMaterial({ color: 0x24344a, metalness: 0.58, roughness: 0.38 });
    const darkStone = new THREE.MeshStandardMaterial({ color: 0x111c2c, metalness: 0.48, roughness: 0.52 });
    const gold = new THREE.MeshStandardMaterial({ color: 0xd9b66c, metalness: 0.85, roughness: 0.25 });
    const p1 = new THREE.Mesh(new THREE.CylinderGeometry(2.95, 3.2, 0.38, 64), darkStone);
    p1.position.y = 0.19; p1.receiveShadow = true; stage.add(p1);
    const p2 = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.8, 0.32, 64), stone);
    p2.position.y = 0.54; p2.receiveShadow = true; stage.add(p2);
    const trim = new THREE.Mesh(new THREE.TorusGeometry(2.58, 0.045, 12, 96), gold);
    trim.rotation.x = Math.PI / 2; trim.position.y = 0.7; stage.add(trim);
    const trim2 = new THREE.Mesh(new THREE.TorusGeometry(3.05, 0.04, 10, 96), gold);
    trim2.rotation.x = Math.PI / 2; trim2.position.y = 0.38; stage.add(trim2);

    this.runeTex = makeMagicCircleTexture();
    this.runeDiscMat = new THREE.MeshBasicMaterial({ map: this.runeTex, color: 0x58ffe0, transparent: true, opacity: 0.62, blending: THREE.AdditiveBlending, depthWrite: false });
    const disc = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.6), this.runeDiscMat);
    disc.rotation.x = -Math.PI / 2; disc.position.y = 0.712; stage.add(disc);
    this.runeDisc = disc;

    this.runeRing = new THREE.Mesh(new THREE.TorusGeometry(2.12, 0.022, 8, 96), new THREE.MeshBasicMaterial({ color: 0x58ffe0, transparent: true, opacity: 0.85 }));
    this.runeRing.rotation.x = Math.PI / 2; this.runeRing.position.y = 0.715; stage.add(this.runeRing);
    this.orbitRing = new THREE.Group();
    this.orbitRing.position.y = 0.718;
    stage.add(this.orbitRing);
    for (let i = 0; i < 16; i++) {
      const a = i * Math.PI * 2 / 16;
      const glyph = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.015, 0.32), gold);
      glyph.position.set(Math.cos(a) * 2.28, 0, Math.sin(a) * 2.28);
      glyph.rotation.y = -a + Math.PI / 2; this.orbitRing.add(glyph);
    }
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + Math.PI / 4;
      const brazier = new THREE.Group();
      brazier.position.set(Math.cos(a) * 2.82, 0.38, Math.sin(a) * 2.82);
      stage.add(brazier);
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.11, 0.32, 6), darkStone);
      cup.position.y = 0.16; brazier.add(cup);
      const rimRing = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.022, 6, 16), gold);
      rimRing.rotation.x = Math.PI / 2; rimRing.position.y = 0.32; brazier.add(rimRing);
      const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.13), new THREE.MeshStandardMaterial({ color: 0x8ef6ff, emissive: 0x3fe8ff, emissiveIntensity: 1.1, roughness: 0.25 }));
      flame.position.y = 0.48; flame.scale.set(0.85, 1.4, 0.85); brazier.add(flame);
      if (!this.stageFlames) this.stageFlames = [];
      this.stageFlames.push(flame);
    }

    const grid = new THREE.GridHelper(40, 40, 0x1e4056, 0x122536);
    grid.position.y = 0.01; grid.material.transparent = true; grid.material.opacity = 0.28;
    this.scene.add(grid);
    const backRingMat = new THREE.MeshBasicMaterial({ color: 0x3dc7e8, transparent: true, opacity: 0.1, side: THREE.DoubleSide });
    this.backRings = [];
    for (let i = 0; i < 3; i++) {
      const r = new THREE.Mesh(new THREE.TorusGeometry(4.6 + i * 1.25, 0.016, 6, 120), backRingMat);
      r.position.set(0, 3.5, -5.2 - i * 0.2);
      r.rotation.z = i * 0.45;
      this.scene.add(r);
      this.backRings.push(r);
    }

    const starCount = 260;
    const positions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 24;
      positions[i * 3 + 1] = Math.random() * 14;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 16 - 3;
    }
    const pg = new THREE.BufferGeometry();
    pg.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.stars = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0x8eeeff, size: 0.05, transparent: true, opacity: 0.6 }));
    this.scene.add(this.stars);

    this.modelHolder = new THREE.Group();
    this.scene.add(this.modelHolder);
    this.autoRotate = true;
    this.dragging = false;
    this.lastX = 0;
    this.distance = 14.8;
    this.skillAnim = 0;
    this.wireframe = false;
    this.disposed = false;

    const el = this.renderer.domElement;
    el.addEventListener('pointerdown', e => {
      this.dragging = true; this.lastX = e.clientX; el.setPointerCapture(e.pointerId);
    });
    el.addEventListener('pointermove', e => {
      if (!this.dragging) return;
      this.modelHolder.rotation.y += (e.clientX - this.lastX) * 0.012;
      this.lastX = e.clientX;
    });
    el.addEventListener('pointerup', () => { this.dragging = false; });
    el.addEventListener('wheel', e => {
      e.preventDefault();
      this.distance = Math.max(9.5, Math.min(22, this.distance + e.deltaY * 0.006));
    }, { passive: false });

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(container);
    this.resize();
    this.clock = new THREE.Clock();
    this.loop = this.loop.bind(this);
    this.raf = requestAnimationFrame(this.loop);
  }

  resize() {
    const w = this.container.clientWidth || 600, h = this.container.clientHeight || 600;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  setHero(heroId, skinIndex = 0) {
    if (this.model) { setModelWireframe(this.model, false); disposeObject(this.model); }
    this.hero = HERO_MAP[heroId];
    this.skinIndex = skinIndex;
    this.model = createHeroModel(heroId, 0, skinIndex);
    this.model.scale.setScalar(heroId === 'titan' ? 1.06 : 1.14);
    this.model.position.y = 0.71;
    this.model.rotation.y = 0.35;
    this.modelHolder.add(this.model);
    const skin = this.hero.skins[skinIndex] || {};
    const accent = skin.accent ?? this.hero.colors.accent;
    this.accentLight.color.setHex(accent);
    this.runeRing.material.color.setHex(accent);
    this.runeDiscMat.color.setHex(accent);
    this.setWireframe(this.wireframe);
  }

  setWireframe(enabled) {
    this.wireframe = enabled;
    if (this.model) setModelWireframe(this.model, enabled);
  }

  pose() { this.skillAnim = 1.3; }

  resetView() {
    this.modelHolder.rotation.set(0, 0.35, 0);
    this.distance = 14.8;
  }

  loop() {
    if (this.disposed) return;
    this.raf = requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, this.clock.getDelta());
    const t = this.clock.elapsedTime;
    if (this.autoRotate && !this.dragging) this.modelHolder.rotation.y += dt * 0.26;
    if (this.model) {
      this.skillAnim = Math.max(0, this.skillAnim - dt);
      animateHeroModel(this.model, t, 0, 0, Math.min(1, this.skillAnim * 2), false);
      if (this.skillAnim > 0) {
        const sk = Math.sin(Math.min(1, this.skillAnim / 1.3) * Math.PI);
        this.model.userData.parts.rightArm.rotation.x = -1.95 * sk;
        this.model.userData.parts.leftArm.rotation.x = Math.min(this.model.userData.parts.leftArm.rotation.x, -0.9 * sk);
      }
    }
    this.runeRing.rotation.z = t * 0.22;
    this.runeDisc.rotation.z = -t * 0.08;
    this.orbitRing.rotation.y = t * 0.18;
    if (this.stageFlames) this.stageFlames.forEach((f, i) => {
      f.scale.y = 1.35 + Math.sin(t * 7 + i * 1.7) * 0.18;
      f.rotation.y = t * 2 + i;
    });
    this.backRings.forEach((r, i) => { r.rotation.z = i * 0.45 + t * (i % 2 ? -0.05 : 0.04); });
    this.stars.rotation.y = t * 0.015;
    const aspect = this.camera.aspect || 1.4;
    const dist = aspect < 1.15 ? this.distance * (1.15 / aspect) : this.distance;
    const targetPos = new THREE.Vector3(Math.sin(0.42) * dist, 5.9, Math.cos(0.42) * dist);
    this.camera.position.lerp(targetPos, 0.08);
    this.camera.lookAt(0, 2.78, 0);
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    this.resizeObserver.disconnect();
    if (this.model) disposeObject(this.model);
    this.runeTex.dispose();
    this.runeDiscMat.dispose();
    this.renderer.dispose();
    this.container.innerHTML = '';
  }
}
