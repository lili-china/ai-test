import * as THREE from 'three';
import { HEROES, HERO_MAP, ITEMS, RECOMMENDED, BUILD_POOLS, skillDamage } from './heroes.js';
import { createHeroModel, createMinionModel, createTowerModel, createCrystalModel, createMonsterModel, createHealthBar, drawHealthBar, animateHeroModel, disposeObject } from './models.js';
import { buildWorld, BASES, FOUNTAINS, LANES, lanePoint, pointOnLaneFraction, closestLaneInfo, WORLD_SIZE, BRUSH_AREAS } from './world.js';

const TEAM_COLORS = [0x38d9ff, 0xff476f];
const TEAM_CSS = ['#43dcff', '#ff5d7d'];
const BUFF_HEX = { blue: 0x38bdf8, red: 0xfb5d3d };
const BUSH_LIST = Array.isArray(BRUSH_AREAS) ? BRUSH_AREAS : [];
const SELF_CIRCLE_TYPES = new Set(['shockwave', 'shield', 'spin', 'heal']);
const LINE_SKILL_TYPES = new Set(['wave', 'arrow']);
const DASH_SKILL_TYPES = new Set(['charge', 'dashStrike']);
const POINT_SKILL_TYPES = new Set(['gravity', 'meteor', 'arrowRain', 'vine', 'execute', 'blink']);

export class BattleGame {
  constructor(opts) {
    this.heroId = opts.heroId;
    this.skinIndex = opts.skinIndex || 0;
    this.teamSize = opts.teamSize || 5;
    this.difficulty = opts.difficulty || 'normal';
    this.sound = opts.sound;
    this.onEnd = opts.onEnd || (() => {});
    this.canvas = document.getElementById('game-canvas');
    this.view = document.getElementById('game-view');
    this.damageLayer = document.getElementById('damage-layer');
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x10262c);
    this.scene.fog = new THREE.Fog(0x10262c, 72, 165);
    this.camera = new THREE.PerspectiveCamera(46, 1, 0.5, 240);
    this.camHeight = 34;
    this.cameraLock = true;
    this.cameraFocus = new THREE.Vector3(-49, 0, 49);

    this.hemi = new THREE.HemisphereLight(0xd5f1ff, 0x1d352a, 2.15);
    this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xffefd3, 3.25);
    this.sun.position.set(-25, 45, 18);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.camera.left = -48; this.sun.shadow.camera.right = 48;
    this.sun.shadow.camera.top = 48; this.sun.shadow.camera.bottom = -48;
    this.sun.shadow.camera.near = 5; this.sun.shadow.camera.far = 120;
    this.sun.shadow.bias = -0.0005;
    this.scene.add(this.sun); this.scene.add(this.sun.target);

    this.world = buildWorld(this.scene);
    this.units = [];
    this.heroes = [];
    this.towers = [];
    this.crystals = [];
    this.projectiles = [];
    this.zones = [];
    this.particles = [];
    this.rings = [];
    this.beams = [];
    this.floatTexts = [];
    this.nextId = 1;
    this.time = 0;
    this.kills = [0, 0];
    this.waveTimer = 1.5;
    this.waveInterval = this.teamSize === 3 ? 11 : 17;
    this.waveNumber = 0;
    this.spawnedInitialWave = false;
    this.accumulatorHud = 0;
    this.accumulatorMap = 0;
    this.accumulatorScore = 0;
    this.shake = 0;
    this.ended = false;
    this.paused = false;
    this.disposed = false;
    this.moveTarget = null;
    this.attackTarget = null;
    this.attackMode = 'smart';
    this.aimState = null;
    this.aimingSkill = -1;
    this.pointerDownRight = false;
    this.joystick = new THREE.Vector2();
    this.keys = new Set();
    this.cursorWorld = new THREE.Vector3(-40, 0, 40);
    this.bushAreas = BUSH_LIST;
    this.hoveredEnemy = null;
    this.hoveredSkill = -1;
    this.announceTimer = 0;
    this.lastShopSignature = '';
    this.multiKillCount = 0;
    this.multiKillTimer = 0;
    this.geoCache = {
      sphere: new THREE.SphereGeometry(1, 10, 8),
      octa: new THREE.OctahedronGeometry(1, 0),
      box: new THREE.BoxGeometry(1, 1, 1)
    };
    this.matCache = new Map();
    this.raycaster = new THREE.Raycaster();
    this.groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

    this.aimRing = new THREE.Mesh(new THREE.RingGeometry(.97, 1, 72), new THREE.MeshBasicMaterial({ color: 0x6df7e8, transparent: true, opacity: .55, side: THREE.DoubleSide, depthWrite: false }));
    this.aimRing.rotation.x = -Math.PI / 2; this.aimRing.position.y = .14; this.aimRing.visible = false; this.scene.add(this.aimRing);
    this.aimArea = new THREE.Mesh(new THREE.RingGeometry(.92, 1, 64), new THREE.MeshBasicMaterial({ color: 0xffdc88, transparent: true, opacity: .8, side: THREE.DoubleSide, depthWrite: false }));
    this.aimArea.rotation.x = -Math.PI / 2; this.aimArea.position.y = .15; this.aimArea.visible = false; this.scene.add(this.aimArea);
    this.hoverRing = new THREE.Mesh(new THREE.RingGeometry(.92, 1, 48), new THREE.MeshBasicMaterial({ color: 0xffe2a0, transparent: true, opacity: .9, side: THREE.DoubleSide, depthWrite: false }));
    this.hoverRing.rotation.x = -Math.PI / 2; this.hoverRing.position.y = .16; this.hoverRing.visible = false; this.scene.add(this.hoverRing);

    this.aimFx = this.buildAimFx();
    this.lockRing = new THREE.Mesh(new THREE.RingGeometry(.88, 1, 56), new THREE.MeshBasicMaterial({ color: 0xffc857, transparent: true, opacity: .95, side: THREE.DoubleSide, depthWrite: false }));
    this.lockRing.rotation.x = -Math.PI / 2; this.lockRing.position.y = .17; this.lockRing.visible = false; this.scene.add(this.lockRing);
    this.moveMarker = this.buildMoveMarker();

    this.spawnStructures();
    this.spawnTeams();
    this.spawnMonsters();
    this.setupInput();
    this.setupBattleHUD();
    this.setupExtraUI();
    for (const u of this.units) this.updateBushState(u);
    this.onResize();
    this.clock = new THREE.Clock();
    this.loop = this.loop.bind(this);
    this.raf = requestAnimationFrame(this.loop);
    this.announce(this.teamSize === 5 ? '峡谷集结' : '极速交锋', '摧毁敌方水晶即可获得胜利', 3.2);
  }

  getFxMaterial(color, opacity = 1) {
    const key = `${color}-${opacity}`;
    if (!this.matCache.has(key)) this.matCache.set(key, new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity >= 1 }));
    return this.matCache.get(key);
  }

  setupInput() {
    this.handlers = [];
    const on = (target, type, fn, opts) => { target.addEventListener(type, fn, opts); this.handlers.push([target, type, fn, opts]); };
    on(window, 'resize', () => this.onResize());
    on(this.canvas, 'contextmenu', e => e.preventDefault());
    on(window, 'contextmenu', e => { if (this.aimState) { e.preventDefault(); this.cancelAim(); this.pointerDownRight = false; } });
    const updatePointer = e => {
      if (!this.canvas.isConnected) return;
      const rect = this.canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(new THREE.Vector2(nx, ny), this.camera);
      this.raycaster.ray.intersectPlane(this.groundPlane, this.cursorWorld);
      if (!Number.isFinite(this.cursorWorld.x) || !Number.isFinite(this.cursorWorld.z)) {
        this.cursorWorld.set(this.player.x, 0, this.player.z);
      }
      this.cursorWorld.x = Math.max(-75, Math.min(75, this.cursorWorld.x));
      this.cursorWorld.z = Math.max(-75, Math.min(75, this.cursorWorld.z));
      this.hoveredEnemy = this.pickEnemyAt(this.cursorWorld.x, this.cursorWorld.z);
      if (this.aimState) {
        this.updateAimPreview();
        return;
      }
      if (this.pointerDownRight && this.player?.alive && performance.now() > (this.suppressMoveUntil || 0)) {
        this.moveTarget = { x: this.cursorWorld.x, z: this.cursorWorld.z };
        this.attackTarget = null;
      }
    };
    on(this.canvas, 'pointermove', updatePointer);
    on(this.canvas, 'pointerleave', () => {
      this.hoveredEnemy = null;
      if (this.aimState) this.cancelAim();
    });
    on(this.canvas, 'pointercancel', () => { if (this.aimState) this.cancelAim(); });
    on(this.canvas, 'pointerdown', e => {
      if (this.ended) return;
      this.sound.unlock();
      updatePointer(e);
      if (this.aimState) {
        e.preventDefault();
        if (e.button === 2) {
          this.cancelAim();
          this.pointerDownRight = false;
          this.suppressMoveUntil = performance.now() + 280;
        } else if (e.button === 0) {
          this.aimState.dragging = true;
        }
        return;
      }
      if (!this.player.alive) return;
      if (e.button === 0 || e.button === 2) {
        const enemy = this.pickEnemyAt(this.cursorWorld.x, this.cursorWorld.z);
        if (enemy && enemy.team !== this.player.team) {
          this.attackTarget = enemy; this.moveTarget = null; this.player.recalling = 0;
          this.ringEffect(enemy.x, enemy.z, enemy.radius + .7, enemy.team === 0 ? 0x44ddff : 0xff476f, .45);
        } else {
          const dest = this.resolveDestination(this.cursorWorld.x, this.cursorWorld.z, this.player);
          this.moveTarget = { x: dest.x, z: dest.z };
          this.attackTarget = null; this.player.recalling = 0;
          this.ringEffect(this.moveTarget.x, this.moveTarget.z, .75, 0x64f5e8, .55);
        }
        this.pointerDownRight = e.button === 2 && performance.now() >= (this.suppressMoveUntil || 0);
      }
    });
    on(window, 'pointerup', () => {
      this.pointerDownRight = false;
      if (this.aimState) this.aimState.dragging = false;
    });
    on(this.canvas, 'wheel', e => {
      e.preventDefault();
      this.camHeight = Math.max(22, Math.min(48, this.camHeight + e.deltaY * 0.018));
    }, { passive: false });

    on(window, 'keydown', e => {
      if (e.target?.tagName === 'SELECT' || e.target?.tagName === 'INPUT') return;
      const k = e.key.toLowerCase();
      if (k === 'tab') { e.preventDefault(); if (!this.ended) this.toggleScoreboard(); return; }
      if (k === 'escape') {
        if (this.aimState) { e.preventDefault(); this.cancelAim(); return; }
        document.querySelectorAll('#game-view .modal-backdrop').forEach(m => { if (m.id !== 'result-modal') m.classList.add('hidden'); });
        return;
      }
      if (!document.getElementById('shop-modal').classList.contains('hidden') && k !== 'p') return;
      if (k === 'p') { this.toggleShop(); return; }
      if (this.ended) return;
      this.keys.add(k);
      if (e.repeat) return;
      if (k === 'q') this.beginAim(0, k);
      if (k === 'w') this.beginAim(1, k);
      if (k === 'e') this.beginAim(2, k);
      if (k === 'd') this.castFlash();
      if (k === 'f') this.castHealSummoner();
      if (k === 'b') this.startRecall();
      if (k === 'a') this.basicAttackCommand();
      if (k === ' ') { e.preventDefault(); this.cameraLock = true; this.updateCameraButton(); }
    });
    on(window, 'keyup', e => {
      const k = e.key.toLowerCase();
      this.keys.delete(k);
      if (this.aimState && this.aimState.key === k) this.releaseAim();
    });
    on(window, 'blur', () => {
      this.keys.clear(); this.pointerDownRight = false; this.joystick.set(0, 0);
      this.cancelAim();
    });

    document.querySelectorAll('.skill-btn.main-skill').forEach(btn => {
      on(btn, 'mouseenter', () => { this.hoveredSkill = Number(btn.dataset.skill); if (!this.aimState) this.updateAimPreview(); });
      on(btn, 'mouseleave', () => { this.hoveredSkill = -1; if (!this.aimState) this.updateAimPreview(); });
      on(btn, 'click', e => { e.stopPropagation(); this.castPlayerSkill(Number(btn.dataset.skill)); });
    });
    document.querySelectorAll('.skill-btn.summoner').forEach(btn => {
      on(btn, 'click', e => {
        e.stopPropagation();
        const a = btn.dataset.action;
        if (a === 'flash') this.castFlash();
        if (a === 'heal') this.castHealSummoner();
        if (a === 'recall') this.startRecall();
      });
    });
    on(document.getElementById('attack-btn'), 'click', e => {
      if (e.shiftKey) { this.toggleAttackMode(); return; }
      this.basicAttackCommand();
    });
    on(document.getElementById('open-shop-btn'), 'click', () => this.toggleShop(true));
    on(document.getElementById('camera-lock-btn'), 'click', () => {
      this.cameraLock = !this.cameraLock; this.updateCameraButton();
    });
    on(document.getElementById('scoreboard-btn'), 'click', () => this.toggleScoreboard());
    on(document.getElementById('help-btn-game'), 'click', () => document.getElementById('help-modal').classList.remove('hidden'));
    const mm = document.getElementById('minimap');
    on(mm, 'pointerdown', e => {
      const r = mm.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * 156 - 78;
      const z = ((e.clientY - r.top) / r.height) * 156 - 78;
      if (this.player.alive) {
        if (this.aimState) this.cancelAim();
        const dest = this.resolveDestination(x, z, this.player);
        this.moveTarget = { x: dest.x, z: dest.z }; this.attackTarget = null;
        this.ringEffect(dest.x, dest.z, .75, 0x64f5e8, .55);
      }
    });

    const joy = document.getElementById('touch-joystick');
    const knob = joy.firstElementChild;
    let joyId = null;
    on(joy, 'pointerdown', e => { joyId = e.pointerId; joy.setPointerCapture(e.pointerId); if (this.aimState) this.cancelAim(); });
    on(joy, 'pointermove', e => {
      if (e.pointerId !== joyId) return;
      const r = joy.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      const len = Math.max(1, Math.hypot(dx, dy)), max = 38;
      this.joystick.set(dx / len * Math.min(1, len / max), dy / len * Math.min(1, len / max));
      knob.style.transform = `translate(${this.joystick.x * 30}px,${this.joystick.y * 30}px)`;
    });
    const endJoy = () => { joyId = null; this.joystick.set(0, 0); knob.style.transform = ''; };
    on(joy, 'pointerup', endJoy); on(joy, 'pointercancel', endJoy);
  }

  buildAimFx() {
    const group = new THREE.Group();
    group.visible = false;
    const mat = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false });
    const discGeo = new THREE.CircleGeometry(1, 64); discGeo.rotateX(-Math.PI / 2);
    const rangeFill = new THREE.Mesh(discGeo, mat(0x6df7e8, .07));
    const line = new THREE.Mesh(new THREE.BoxGeometry(1, .02, 1), mat(0x6df7e8, .34));
    const coneGeo = new THREE.ConeGeometry(.75, 1.6, 3); coneGeo.rotateX(Math.PI / 2);
    const arrow = new THREE.Mesh(coneGeo, mat(0xa6fff2, .85));
    const half = .34, steps = 24;
    const fanGeo = new THREE.BufferGeometry();
    const verts = [];
    for (let i = 0; i < steps; i++) {
      verts.push(0, 0, 0, Math.sin(-half + i / steps * half * 2), 0, Math.cos(-half + i / steps * half * 2), Math.sin(-half + (i + 1) / steps * half * 2), 0, Math.cos(-half + (i + 1) / steps * half * 2));
    }
    fanGeo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    const fanFill = new THREE.Mesh(fanGeo, mat(0x7cf6ff, .2));
    const fanBorderL = new THREE.Mesh(new THREE.BoxGeometry(.25, .02, 1), mat(0x7cf6ff, .7));
    const fanBorderR = new THREE.Mesh(new THREE.BoxGeometry(.25, .02, 1), mat(0x7cf6ff, .7));
    const fanGroup = new THREE.Group();
    fanGroup.add(fanFill, fanBorderL, fanBorderR);
    const outRingGeo = new THREE.RingGeometry(.8, 1, 32); outRingGeo.rotateX(-Math.PI / 2);
    const outRing = new THREE.Mesh(outRingGeo, mat(0xff7b7b, .9));
    group.add(rangeFill, line, arrow, fanGroup, outRing);
    this.scene.add(group);
    return { group, rangeFill, line, arrow, fanGroup, fanBorderL, fanBorderR, outRing };
  }

  buildMoveMarker() {
    const group = new THREE.Group();
    const ringGeo = new THREE.RingGeometry(.76, 1, 48); ringGeo.rotateX(-Math.PI / 2);
    const innerGeo = new THREE.RingGeometry(.26, .4, 4); innerGeo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({ color: 0x64f5e8, transparent: true, opacity: .8, side: THREE.DoubleSide, depthWrite: false });
    group.add(new THREE.Mesh(ringGeo, mat), new THREE.Mesh(innerGeo, mat));
    group.visible = false;
    this.scene.add(group);
    const line = new THREE.Mesh(new THREE.BoxGeometry(1, .015, 1), new THREE.MeshBasicMaterial({ color: 0x64f5e8, transparent: true, opacity: .2, depthWrite: false }));
    line.visible = false;
    this.scene.add(line);
    return { group, mat, line };
  }

  setupExtraUI() {
    const wrap = document.createElement('div');
    wrap.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:9;overflow:hidden;';
    const tip = document.createElement('div');
    tip.id = 'cast-feedback';
    tip.style.cssText = 'position:absolute;left:50%;bottom:252px;transform:translateX(-50%);padding:7px 16px;border-radius:6px;background:rgba(10,20,34,.94);border:1px solid rgba(255,120,130,.7);color:#ffd6da;font:600 13px/1.35 "Microsoft YaHei",sans-serif;letter-spacing:.5px;box-shadow:0 6px 20px rgba(0,0,0,.42);display:none;white-space:nowrap;';
    const lock = document.createElement('div');
    lock.id = 'locked-target-banner';
    lock.style.cssText = 'position:absolute;left:50%;bottom:194px;transform:translateX(-50%);min-width:214px;padding:6px 12px 7px;border-radius:8px;background:rgba(9,20,34,.88);border:1px solid rgba(255,200,87,.6);color:#f5e7c8;display:none;text-align:center;box-shadow:0 4px 16px rgba(0,0,0,.35);';
    lock.innerHTML = '<div class="locked-name" style="font-size:11px;font-weight:700;margin-bottom:4px;color:#ffe0a3"></div><div style="height:8px;border-radius:4px;background:rgba(0,0,0,.55);overflow:hidden"><div class="locked-hp-fill" style="height:100%;width:100%;background:linear-gradient(90deg,#ff4d6d,#ff9b54)"></div></div><div class="locked-hp-text" style="font-size:10px;margin-top:3px;color:#cbd9e8"></div>';
    wrap.append(tip, lock);
    this.view.appendChild(wrap);
    this.extraUi = wrap;
    this.castTipEl = tip;
    this.lockBannerEl = lock;
    this.lockNameEl = lock.querySelector('.locked-name');
    this.lockHpFillEl = lock.querySelector('.locked-hp-fill');
    this.lockHpTextEl = lock.querySelector('.locked-hp-text');
    this.castTipUntil = 0;
    this.updateAttackModeLabel();
  }

  updateAttackModeLabel() {
    const btn = document.getElementById('attack-btn');
    if (!btn) return;
    const smart = this.attackMode !== 'nearest';
    const small = btn.querySelector('small');
    if (small) small.textContent = smart ? '普攻·智' : '普攻·近';
    btn.dataset.mode = smart ? 'smart' : 'nearest';
    btn.dataset.tip = smart
      ? '智能普攻：优先锁定残血敌方英雄与可补刀目标（按住 Shift 点击切换就近模式）'
      : '就近普攻：攻击距离内最近目标（按住 Shift 点击切换智能模式）';
  }

  toggleAttackMode() {
    this.attackMode = this.attackMode === 'nearest' ? 'smart' : 'nearest';
    this.updateAttackModeLabel();
    if (this.player?.alive) this.floatText(this.player.x, (this.player.barHeight || 3.5) + .6, this.player.z, this.attackMode === 'smart' ? '智能普攻' : '就近普攻', '#ffe08a', 14);
  }

  getSkillPreviewSpec(sk) {
    if (SELF_CIRCLE_TYPES.has(sk.type)) return { mode: 'self', radius: sk.radius || 4, range: 0 };
    if (sk.type === 'windStep') return { mode: 'self', radius: 2.8, range: 0 };
    if (LINE_SKILL_TYPES.has(sk.type)) return { mode: 'line', range: sk.range || 10, width: Math.max(1.3, (sk.radius || 1.2) * 1.3), radius: sk.radius || 2 };
    if (DASH_SKILL_TYPES.has(sk.type)) return { mode: 'line', range: sk.range || 9, width: sk.radius || 3, radius: sk.radius || 3, endCircle: true };
    if (sk.type === 'fan') return { mode: 'fan', range: sk.range || 12, halfAngle: .34, radius: sk.radius || 1 };
    if (POINT_SKILL_TYPES.has(sk.type) || sk.range > 0) return { mode: 'point', range: sk.range || 8, radius: sk.type === 'blink' ? 2.2 : (sk.radius || 3) };
    return { mode: 'self', radius: sk.radius || 3, range: 0 };
  }

  updateAimPreview() {
    const fx = this.aimFx;
    if (!fx || !this.aimRing) return;
    const index = this.aimState ? this.aimState.index : this.hoveredSkill;
    const p = this.player;
    if (index < 0 || index > 2 || !p || !p.alive || this.ended) {
      this.aimRing.visible = false; this.aimArea.visible = false; fx.group.visible = false;
      return;
    }
    const sk = p.hero.skills[index];
    const spec = this.getSkillPreviewSpec(sk);
    const isAim = !!this.aimState;
    const cx = this.cursorWorld.x, cz = this.cursorWorld.z;
    let dx = cx - p.x, dz = cz - p.z, rawDist = Math.hypot(dx, dz);
    if (rawDist < .01) { dx = Math.sin(p.facing); dz = Math.cos(p.facing); rawDist = 0; } else { dx /= rawDist; dz /= rawDist; }
    const outOfRange = spec.range > 0 && rawDist > spec.range + .25;
    const useDist = spec.range > 0 ? Math.min(rawDist, spec.range) : 0;
    const tx = spec.mode === 'self' ? p.x : p.x + dx * useDist;
    const tz = spec.mode === 'self' ? p.z : p.z + dz * useDist;
    const r = spec.mode === 'self' ? spec.radius : spec.range;
    const chk = isAim ? this.canCastSkill(p, index) : { ok: true };
    const col = !chk.ok ? 0xff5d7d : outOfRange ? 0xffb36b : 0x6df7e8;
    this.aimRing.visible = true;
    this.aimRing.material.color.setHex(col);
    this.aimRing.material.opacity = isAim ? .8 : .42;
    this.aimRing.position.set(p.x, .13, p.z); this.aimRing.scale.set(r, r, 1);

    this.aimArea.visible = spec.mode !== 'self' && spec.mode !== 'fan';
    if (this.aimArea.visible) {
      const ar = spec.mode === 'line' ? Math.max(1.2, spec.radius * .8) : spec.radius;
      this.aimArea.material.color.setHex(outOfRange ? 0xffb36b : 0xffdc88);
      this.aimArea.material.opacity = isAim ? .9 : .55;
      this.aimArea.position.set(tx, .15, tz); this.aimArea.scale.set(ar, ar, 1);
    }

    fx.group.visible = true;
    fx.rangeFill.visible = spec.mode === 'self';
    fx.rangeFill.position.set(p.x, .11, p.z); fx.rangeFill.scale.set(spec.radius, 1, spec.radius);
    const showLine = spec.mode !== 'self';
    fx.line.visible = showLine; fx.arrow.visible = showLine;
    if (showLine) {
      const lineW = spec.mode === 'line' ? spec.width : .38;
      fx.line.material.opacity = isAim ? .34 : .2;
      fx.line.position.set(p.x + dx * useDist * .5, .16, p.z + dz * useDist * .5);
      fx.line.rotation.y = Math.atan2(dx, dz);
      fx.line.scale.set(lineW, 1, Math.max(.2, useDist));
      fx.arrow.position.set(p.x + dx * useDist, .18, p.z + dz * useDist);
      fx.arrow.rotation.y = Math.atan2(dx, dz);
      fx.arrow.scale.setScalar(isAim ? .85 : .6);
    }
    fx.fanGroup.visible = spec.mode === 'fan';
    if (spec.mode === 'fan') {
      fx.fanGroup.position.set(p.x, .14, p.z); fx.fanGroup.rotation.y = Math.atan2(dx, dz);
      fx.fanGroup.scale.set(spec.range, 1, spec.range);
      const a = spec.halfAngle;
      fx.fanBorderL.position.set(-Math.sin(a) * .5, 0, Math.cos(a) * .5);
      fx.fanBorderL.rotation.y = -a;
      fx.fanBorderR.position.set(Math.sin(a) * .5, 0, Math.cos(a) * .5);
      fx.fanBorderR.rotation.y = a;
      fx.fanBorderL.scale.set(1 / spec.range, 1, 1); fx.fanBorderR.scale.set(1 / spec.range, 1, 1);
    }
    fx.outRing.visible = outOfRange && isAim;
    if (fx.outRing.visible) { fx.outRing.position.set(cx, .17, cz); fx.outRing.scale.set(1.3, 1, 1.3); }
  }

  canCastSkill(u, index) {
    const sk = u?.hero?.skills?.[index];
    if (!sk || !u) return { ok: false, reason: '技能不可用' };
    if (!u.alive) return { ok: false, reason: '英雄已阵亡，无法施放' };
    if (u.buffs.stun > 0) return { ok: false, reason: '被眩晕，无法施放技能' };
    if (u.cds[index] > 0) return { ok: false, reason: `技能冷却中（${u.cds[index].toFixed(1)}s）` };
    if (u.mana < sk.mana) return { ok: false, reason: `法力不足（需 ${sk.mana}，当前 ${Math.floor(u.mana)}）` };
    if (u.dash && sk.type !== 'wave' && sk.type !== 'orbs') return { ok: false, reason: '位移途中无法施放该技能' };
    return { ok: true };
  }

  beginAim(index, key = null) {
    if (this.ended || this.disposed) return false;
    const p = this.player;
    if (!p) return false;
    if (this.aimState?.index === index) return true;
    const chk = this.canCastSkill(p, index);
    if (!chk.ok) { this.notifyCastFailure(index, chk.reason); return false; }
    this.cancelAim();
    this.aimState = { index, key: key || ['q', 'w', 'e'][index], startedAt: performance.now(), dragging: false };
    this.aimingSkill = index;
    this.hoveredSkill = -1;
    const btn = document.querySelector(`.skill-btn.main-skill[data-skill="${index}"]`);
    if (btn) { btn.classList.add('aiming'); btn.style.boxShadow = '0 0 18px rgba(109,247,232,.85)'; }
    this.updateAimPreview();
    return true;
  }

  cancelAim() {
    this.aimState = null;
    this.aimingSkill = -1;
    document.querySelectorAll('.skill-btn.main-skill.aiming').forEach(btn => {
      btn.classList.remove('aiming'); btn.style.boxShadow = '';
    });
    if (this.aimRing) this.aimRing.visible = false;
    if (this.aimArea) this.aimArea.visible = false;
    if (this.aimFx) this.aimFx.group.visible = false;
    if (this.hoveredSkill >= 0) this.updateAimPreview();
  }

  releaseAim() {
    if (!this.aimState) return false;
    const index = this.aimState.index;
    this.cancelAim();
    return this.castPlayerSkill(index);
  }

  notifyCastFailure(index, message, isInfo = false) {
    const now = performance.now();
    const isRepeat = !isInfo && now - (this.lastFailNoticeAt || 0) < 280 && this.lastFailMsg === message;
    this.lastFailNoticeAt = now;
    this.lastFailMsg = message;
    if (this.castTipEl) {
      this.castTipEl.textContent = message;
      this.castTipEl.style.borderColor = isInfo ? 'rgba(255,210,110,.75)' : 'rgba(255,120,130,.75)';
      this.castTipEl.style.color = isInfo ? '#ffe6ad' : '#ffd6da';
      this.castTipEl.style.display = 'block';
      this.castTipUntil = now + (isInfo ? 1100 : 1500);
    }
    if (isRepeat) return;
    if (this.player?.alive) {
      const short = isInfo ? message.split('·')[0] : message.split('（')[0];
      this.floatText(this.player.x, (this.player.barHeight || 3.5) + .7, this.player.z, short, isInfo ? '#ffe08a' : '#ff8fa0', 15);
    }
    if (Number.isInteger(index) && index >= 0) {
      const btn = document.querySelector(`.skill-btn.main-skill[data-skill="${index}"]`);
      if (btn?.animate) btn.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'translateX(0)' }], { duration: 240 });
    }
  }

  tickCastFeedback() {
    if (this.castTipEl && this.castTipUntil && performance.now() > this.castTipUntil) {
      this.castTipEl.style.display = 'none';
      this.castTipUntil = 0;
    }
  }

  updateCommandVisuals() {
    const p = this.player, mm = this.moveMarker;
    if (!p || !mm) return;
    const showMove = !!(p.alive && this.moveTarget && !this.ended);
    mm.group.visible = showMove; mm.line.visible = showMove;
    if (showMove) {
      const s = 1 + Math.sin(this.time * 8) * .12;
      mm.group.position.set(this.moveTarget.x, .17, this.moveTarget.z);
      mm.group.scale.setScalar(s);
      mm.mat.opacity = .65 + Math.sin(this.time * 8) * .2;
      const dx = this.moveTarget.x - p.x, dz = this.moveTarget.z - p.z, d = Math.hypot(dx, dz);
      if (d > .8) {
        mm.line.visible = true;
        mm.line.position.set(p.x + dx * .5, .14, p.z + dz * .5);
        mm.line.rotation.y = Math.atan2(dx, dz);
        mm.line.scale.set(.22, 1, d);
      } else mm.line.visible = false;
    }
    const locked = p.alive && this.attackTarget?.alive && this.canTarget(p, this.attackTarget) ? this.attackTarget : null;
    this.lockRing.visible = !!locked;
    if (locked) {
      const r = locked.radius + .55 + Math.sin(this.time * 6) * .08;
      this.lockRing.position.set(locked.x, .17, locked.z);
      this.lockRing.scale.set(r, r, 1);
      if (this.lockBannerEl) {
        this.lockBannerEl.style.display = 'block';
        this.lockNameEl.textContent = `${locked.kind === 'hero' ? `${locked.level}级 ` : ''}${locked.name || ''}${locked.kind === 'hero' ? ' · 敌方英雄' : ''}`;
        const ratio = Math.max(0, Math.min(1, locked.hp / locked.maxHp));
        this.lockHpFillEl.style.width = `${ratio * 100}%`;
        this.lockHpTextEl.textContent = `${Math.max(0, Math.ceil(locked.hp))} / ${locked.maxHp}`;
      }
    } else if (this.lockBannerEl) this.lockBannerEl.style.display = 'none';
  }

  onResize() {
    const w = this.view.clientWidth || window.innerWidth, h = this.view.clientHeight || window.innerHeight;
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  spawnStructures() {
    for (let team = 0; team < 2; team++) {
      for (let lane = 0; lane < 3; lane++) {
        const fractions = team === 0 ? [0.43, 0.24] : [0.57, 0.76];
        fractions.forEach((t, idx) => {
          const p = pointOnLaneFraction(lane, t);
          const hp = idx === 0 ? (this.teamSize === 3 ? 2700 : 3300) : (this.teamSize === 3 ? 3250 : 3900);
          const u = this.makeUnitShell('tower', team, p.x, p.y);
          Object.assign(u, { lane, tier: idx, name: `${lane === 0 ? '对抗路' : lane === 1 ? '中路' : '发育路'}${idx === 0 ? '外塔' : '高地塔'}`, radius: 2.2, hp, maxHp: hp, attack: 245 + this.time * .2, armor: 35, range: 15.2, attackRange: 15.2, attackInterval: 1.35, attackCd: Math.random(), barHeight: 8.7, hpBarWidth: 5.4, alive: true, destroyed: false });
          u.model = createTowerModel(team);
          u.model.position.set(u.x, 0, u.z);
          u.model.rotation.y = Math.atan2(BASES[team].x - u.x, BASES[team].y - u.z);
          this.scene.add(u.model);
          this.attachBar(u, u.name);
          this.towers.push(u); this.units.push(u);
        });
      }
      const b = BASES[team];
      const u = this.makeUnitShell('crystal', team, b.x, b.y);
      Object.assign(u, { name: team === 0 ? '我方水晶' : '敌方水晶', radius: 3.2, hp: this.teamSize === 3 ? 5400 : 6500, maxHp: this.teamSize === 3 ? 5400 : 6500, armor: 20, barHeight: 8.2, hpBarWidth: 6.5, alive: true });
      u.model = createCrystalModel(team);
      u.model.position.set(u.x, 0, u.z);
      this.scene.add(u.model);
      this.attachBar(u, '水晶');
      this.crystals.push(u); this.units.push(u);
    }
  }

  makeUnitShell(kind, team, x, z) {
    return { id: this.nextId++, kind, team, x, z, vx: 0, vz: 0, facing: 0, radius: 1, alive: true, remove: false, attackCd: 0, attackAnim: 0, skillAnim: 0, lastHitBy: null, lastDamageTime: -99, attackers: new Map(), barDirty: true, lastHpShown: -1, buffs: this.freshBuffs(), gold: 0, xp: 0, level: 1, inBush: false, bushIndex: -1, bushRef: null, lastRevealTime: -99, hiddenFromView: false };
  }

  freshBuffs() {
    return { shield: 0, shieldTime: 0, stun: 0, root: 0, slow: 0, slowTime: 0, haste: 0, hasteTime: 0, asBuff: 0, asTime: 0, armor: 0, armorTime: 0, dr: 0, drTime: 0, stealth: 0, empowered: 0, war: 0, warTime: 0, asStack: 0, stackAsTime: 0, red: 0, blue: 0, dragon: 0, jungleBuffTime: 0, reviveCd: 0, invuln: 0 };
  }

  attachBar(u, label = '', width) {
    u.bar = createHealthBar(width || u.hpBarWidth || 3.2, u.team, label);
    u.bar.position.set(u.x, u.barHeight || 4.4, u.z);
    this.scene.add(u.bar);
  }

  spawnTeams() {
    const selected = HERO_MAP[this.heroId];
    const blueIds = [selected.id];
    for (const h of HEROES) if (h.id !== selected.id && blueIds.length < this.teamSize) blueIds.push(h.id);
    const startRed = 2;
    const redIds = [];
    for (let i = 0; i < HEROES.length && redIds.length < this.teamSize; i++) redIds.push(HEROES[(startRed + i) % HEROES.length].id);

    const playerLane = { 坦克: 0, 战士: 0, 刺客: 1, 法师: 1, 射手: 2, 辅助: 2 }[selected.role] || 1;
    const defaultLanes = [0, 1, 2, 0, 2];
    const startGold = this.teamSize === 3 ? 1500 : 950;
    blueIds.forEach((id, i) => {
      const lane = i === 0 ? playerLane : defaultLanes[i % defaultLanes.length];
      const u = this.createHeroUnit(id, 0, i === 0, lane, i === 0 ? '你' : HERO_MAP[id].name, startGold, this.skinIndex);
      this.placeHeroAtSpawn(u, lane, i);
    });
    redIds.forEach((id, i) => {
      const lane = defaultLanes[i % defaultLanes.length];
      const u = this.createHeroUnit(id, 1, false, lane, HERO_MAP[id].name, startGold, 0);
      this.placeHeroAtSpawn(u, lane, i);
    });
  }

  placeHeroAtSpawn(u, lane, index) {
    const base = BASES[u.team], f = FOUNTAINS[u.team];
    const p = lanePoint(lane, u.team === 0 ? 13 + index * 1.6 : LANES[lane].length - 13 - index * 1.6);
    u.x = p.x + (index % 2) * 1.4; u.z = p.y - (index % 2) * 1.4;
    u.facing = Math.atan2(f.x - base.x, f.y - base.y) + Math.PI;
    u.model.position.set(u.x, 0, u.z);
  }

  createHeroUnit(heroId, team, isPlayer, lane, label, startGold, skin) {
    const hero = HERO_MAP[heroId];
    const u = this.makeUnitShell('hero', team, 0, 0);
    Object.assign(u, {
      heroId, hero, name: label, label, role: hero.role, laneIndex: lane, isPlayer,
      mana: hero.stats.mana, maxMana: hero.stats.mana, cds: [0, 0, 0], summoner: { flash: 0, heal: 0 }, summonerMax: { flash: 90, heal: 75 },
      items: [], kills: 0, deaths: 0, assists: 0, gold: startGold, totalGold: startGold, cs: 0, respawn: 0, level: 1, xp: 0, nextXp: 150,
      aiThink: Math.random() * 2, aiCastCd: 2 + Math.random() * 3, aiMode: 'lane', aiRecallAt: 0, passiveTimer: 0, combatTimer: 0, spinTime: 0, spinTick: 0, dash: null, lastKillTime: -99, buffCastCount: 0,
      damageMul: team === 1 ? ({ easy: .82, normal: 1, hard: 1.18 }[this.difficulty]) : 1,
      aiReaction: ({ easy: 2.3, normal: 1.45, hard: .92 }[this.difficulty]) * (team === 0 ? 1.08 : 1)
    });
    this.recalcStats(u, true);
    u.hp = u.maxHp; u.mana = u.maxMana;
    u.model = createHeroModel(heroId, team, skin);
    this.scene.add(u.model);
    this.attachBar(u, isPlayer ? '你' : hero.name);
    if (isPlayer) this.player = u;
    this.heroes.push(u); this.units.push(u);
    return u;
  }

  recalcStats(u, keepRatio = true) {
    const oldMax = u.maxHp || 1, ratio = (u.hp || oldMax) / oldMax;
    const s = u.hero.stats, lvl = u.level - 1, b = { hp: 0, atk: 0, power: 0, armor: 0, mana: 0, cdr: 0, range: 0, speedPct: 0, asPct: 0 };
    for (const item of u.items) for (const [k, v] of Object.entries(item.stats)) b[k] = (b[k] || 0) + v;
    u.bonus = b;
    u.maxHp = Math.round(s.hp + lvl * 88 + b.hp);
    u.maxMana = Math.round(s.mana + lvl * 32 + b.mana);
    u.attack = s.atk + lvl * 5.2 + b.atk;
    u.power = b.power + lvl * 4.5;
    u.armor = s.armor + lvl * 2.4 + b.armor;
    u.speed = s.speed * (1 + b.speedPct / 100);
    u.attackRange = s.range + b.range;
    u.cdr = Math.min(40, b.cdr + (u.buffs?.blue > 0 ? 15 : 0));
    u.hp = Math.max(1, u.maxHp * ratio);
    if (u.mana != null) u.mana = Math.min(u.maxMana, u.mana);
  }

  spawnMonsters() {
    for (const c of this.world.campPositions) {
      const u = this.makeUnitShell('monster', 2, c.x, c.z);
      Object.assign(u, { campType: c.type, homeX: c.x, homeZ: c.z, name: c.type === 'blue' ? '蔚蓝石像' : '猩红石像', radius: 1.05, maxHp: 1450, hp: 1450, attack: 62, armor: 20, range: 2.4, attackRange: 2.4, speed: 4.2, attackInterval: 1.35, barHeight: 3.5, buffKey: c.type, respawnTimer: 0, alive: true });
      u.model = createMonsterModel(c.type); u.model.position.set(c.x, 0, c.z); this.scene.add(u.model);
      this.attachBar(u, u.name);
      this.units.push(u);
    }
    for (const [x, z, title] of [[-21, -21, '暗影主宰'], [21, 21, '暴君龙魂']]) {
      const u = this.makeUnitShell('monster', 2, x, z);
      Object.assign(u, { campType: 'boss', homeX: x, homeZ: z, name: title, radius: 2.3, maxHp: 9200, hp: 9200, attack: 165, armor: 45, range: 4.1, attackRange: 4.1, speed: 3.7, attackInterval: 1.6, barHeight: 6.2, hpBarWidth: 6.2, respawnTimer: 0, alive: true });
      u.model = createMonsterModel('boss'); u.model.position.set(x, 0, z); this.scene.add(u.model);
      this.attachBar(u, u.name);
      this.units.push(u);
      this[`bossRespawn${x < 0 ? 'A' : 'B'}`] = null;
    }
  }

  spawnMinionWave() {
    this.waveNumber++;
    for (let lane = 0; lane < 3; lane++) {
      const blueInnerLost = this.towers.some(t => t.team === 0 && t.lane === lane && t.tier === 1 && !t.alive);
      const redInnerLost = this.towers.some(t => t.team === 1 && t.lane === lane && t.tier === 1 && !t.alive);
      for (let team = 0; team < 2; team++) {
        const innerLost = team === 0 ? blueInnerLost : redInnerLost;
        for (let i = 0; i < 4; i++) {
          const cannonWave = this.teamSize === 3 ? this.waveNumber % 2 === 0 : this.waveNumber % 3 === 0;
          const kind = innerLost && i === 0 ? 'super' : (cannonWave && i === 1) || i === 3 && innerLost ? 'cannon' : i === 3 ? 'ranged' : 'melee';
          const baseS = team === 0 ? 6 - i * 1.25 : LANES[lane].length - 6 + i * 1.25;
          const p = lanePoint(lane, baseS);
          const u = this.makeUnitShell('minion', team, p.x + (i % 2 ? 1.2 : -1.2), p.y + (i % 2 ? -1.2 : 1.2));
          const timeScale = 1 + this.time / 420;
          const stats = kind === 'ranged' ? [330, 46, 8.2, 3.1] : kind === 'cannon' ? [880, 78, 9.5, 2.5] : kind === 'super' ? [1500, 115, 2.6, 2.9] : [510, 48, 2.05, 3.5];
          Object.assign(u, { minionKind: kind, lane, s: baseS, sideOffset: (i % 2 ? 1 : -1) * (1.0 + (i % 3) * .35), name: kind === 'ranged' ? '远程兵' : kind === 'cannon' ? '炮车' : kind === 'super' ? '超级兵' : '近战兵', maxHp: stats[0] * timeScale, hp: stats[0] * timeScale, attack: stats[1] * (0.8 + timeScale * .2), armor: kind === 'super' ? 35 : 8, range: stats[2], attackRange: stats[2], speed: stats[3], attackInterval: kind === 'ranged' ? 1.25 : 1.1, radius: kind === 'super' || kind === 'cannon' ? 1.0 : .62, barHeight: kind === 'super' || kind === 'cannon' ? 3.8 : 2.45, aggroTarget: null, forcedTarget: null, forcedTargetUntil: 0, thinkCd: Math.random() * .4 });
          u.model = createMinionModel(team, kind); u.model.position.set(u.x, 0, u.z); this.scene.add(u.model);
          this.attachBar(u, '');
          u.bar.scale.set(2.3, .57, 1);
          this.units.push(u);
        }
      }
    }
    if (this.waveNumber === 1) this.announce('兵线交汇', '跟随己方小兵推进防御塔', 2.4);
  }

  loop() {
    if (this.disposed) return;
    this.raf = requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, this.clock.getDelta());
    if (!this.paused && !this.ended) this.update(dt);
    this.updateCamera(dt);
    this.renderer.render(this.scene, this.camera);
  }

  update(dt) {
    if (this.ended) return;
    dt = Math.max(0, Math.min(0.25, dt || 0));
    this.time += dt;
    this.economyTick = (this.economyTick || 0) + dt;
    if (this.economyTick >= 1) {
      this.economyTick -= 1;
      const income = this.teamSize === 3 ? 12 : 5;
      for (const h of this.heroes) {
        h.gold += income; h.totalGold += income;
        this.gainXp(h, this.teamSize === 3 ? 12 + h.level : 7 + h.level * 0.6);
        if (!h.isPlayer && h.level >= 1) this.aiBuyItem(h);
      }
    }
    this.waveTimer -= dt;
    if (this.waveTimer <= 0) { this.waveTimer = this.waveInterval; this.spawnMinionWave(); }
    this.multiKillTimer = Math.max(0, this.multiKillTimer - dt);

    for (const u of this.units) { this.tickUnitTimers(u, dt); this.updateBushState(u); }
    for (const u of this.units) {
      if (!u.alive) { this.handleDeadUnit(u, dt); continue; }
      if (u.kind === 'hero') this.updateHero(u, dt);
      else if (u.kind === 'minion') this.updateMinion(u, dt);
      else if (u.kind === 'tower' || u.kind === 'crystal') this.updateStructure(u, dt);
      else if (u.kind === 'monster') this.updateMonster(u, dt);
      u.attackAnim = Math.max(0, u.attackAnim - dt * 3.4);
      u.skillAnim = Math.max(0, u.skillAnim - dt * 2.4);
      if (u.model && u.kind !== 'tower' && u.kind !== 'crystal') {
        u.model.position.set(u.x, u.deathSink || 0, u.z);
        u.model.rotation.y = u.facing;
        const moving = Math.hypot(u.vx || 0, u.vz || 0);
        animateHeroModel(u.model, this.time + u.id * .3, moving, u.attackAnim, u.skillAnim, u.isPlayer);
        this.applyUnitVisibility(u);
      } else {
        u.hiddenFromView = false;
        if (u.kind === 'tower' && u.alive) {
          u.model.userData.crystal.rotation.y = this.time * .8;
          u.model.userData.halo.rotation.z = this.time * .4;
        } else if (u.kind === 'crystal' && u.alive) {
          u.model.userData.core.rotation.y = this.time * .45;
          u.model.userData.core.position.y = 3.8 + Math.sin(this.time * 1.8) * .18;
          u.model.userData.shield.visible = !this.crystalOpen(u.team);
          u.model.userData.shield.rotation.y = this.time * .25;
        }
      }
    }

    this.updateDashes(dt);
    this.applyUnitSeparation(dt);
    this.updateProjectiles(dt);
    this.updateZones(dt);
    this.updateEffects(dt);

    const before = this.units.length;
    this.units = this.units.filter(u => !u.remove);
    if (this.units.length !== before) this.heroes = this.heroes.filter(u => !u.remove);

    this.announceTimer = Math.max(0, this.announceTimer - dt);
    if (this.announceTimer === 0) document.getElementById('announcement').classList.add('hidden');
    this.updateAimPreview();
    this.updateCommandVisuals();
    this.tickCastFeedback();

    this.accumulatorHud += dt; this.accumulatorMap += dt; this.accumulatorScore += dt;
    if (this.accumulatorHud >= .07) { this.accumulatorHud = 0; this.updateHUD(); }
    if (this.accumulatorMap >= .1) { this.accumulatorMap = 0; this.drawMinimap(); this.updateHealthBars(); this.updateTargetIndicator(); }
    if (this.accumulatorScore >= 1) { this.accumulatorScore = 0; this.renderScoreRows(); }
  }

  tickUnitTimers(u, dt) {
    u.attackCd = Math.max(0, u.attackCd - dt);
    if (u.kind === 'hero') {
      for (let i = 0; i < 3; i++) u.cds[i] = Math.max(0, u.cds[i] - dt);
      u.summoner.flash = Math.max(0, u.summoner.flash - dt);
      u.summoner.heal = Math.max(0, u.summoner.heal - dt);
      if (u.mana != null) u.mana = Math.min(u.maxMana, u.mana + (5 + u.level) * dt);
      u.aiCastCd = Math.max(0, u.aiCastCd - dt);
      u.combatTimer = Math.max(0, u.combatTimer - dt);
      const b = u.buffs;
      b.stun = Math.max(0, b.stun - dt); b.root = Math.max(0, b.root - dt);
      b.slowTime = Math.max(0, b.slowTime - dt); if (b.slowTime <= 0) b.slow = 0;
      b.hasteTime = Math.max(0, b.hasteTime - dt); if (b.hasteTime <= 0) b.haste = 0;
      b.asTime = Math.max(0, b.asTime - dt); if (b.asTime <= 0) b.asBuff = 0;
      b.shieldTime = Math.max(0, b.shieldTime - dt); if (b.shieldTime <= 0) b.shield = 0;
      b.armorTime = Math.max(0, b.armorTime - dt);
      b.drTime = Math.max(0, b.drTime - dt);
      b.stealth = Math.max(0, b.stealth - dt);
      b.warTime = Math.max(0, b.warTime - dt); if (b.warTime <= 0) b.war = 0;
      b.stackAsTime = Math.max(0, b.stackAsTime - dt); if (b.stackAsTime <= 0) b.asStack = 0;
      b.jungleBuffTime = Math.max(0, b.jungleBuffTime - dt);
      if (b.jungleBuffTime <= 0) { b.red = 0; b.blue = 0; }
      b.reviveCd = Math.max(0, b.reviveCd - dt);
      b.invuln = Math.max(0, b.invuln - dt);
      if (u.buffs.armorTime <= 0 && u.lastArmorBuff) { u.lastArmorBuff = false; this.recalcStats(u); }
      else if (u.buffs.armorTime > 0) u.lastArmorBuff = true;
    }
  }

  handleDeadUnit(u, dt) {
    if (u.kind === 'hero') {
      u.respawn -= dt;
      if (u.respawn <= 0) {
        const f = FOUNTAINS[u.team];
        u.x = f.x + (Math.random() - .5) * 3; u.z = f.y + (Math.random() - .5) * 3;
        u.hp = u.maxHp; u.mana = u.maxMana; u.alive = true; u.deathSink = 0;
        u.buffs = this.freshBuffs(); u.model.visible = true; u.model.scale.setScalar(1);
        u.bar.visible = true; u.barDirty = true; u.moveTarget = null; u.aiMode = 'lane';
        u.recalling = 0; u.hiddenFromView = false; u.forcedTarget = null; u.aggroTarget = null;
        this.updateBushState(u);
        if (u.isPlayer) { this.moveTarget = null; this.attackTarget = null; this.announce('重返战场', '技能与状态已恢复', 1.8); }
        this.burst(u.x, 1, u.z, 0x6cf5e8, 22, 5);
      }
    } else if (u.kind === 'monster') {
      u.respawnTimer -= dt;
      if (u.respawnTimer <= 0) {
        u.alive = true; u.hp = u.maxHp; u.x = u.homeX; u.z = u.homeZ; u.deathSink = 0;
        u.model.visible = true; u.model.position.set(u.x, 0, u.z); u.model.scale.setScalar(1);
        u.bar.visible = true; u.barDirty = true;
        if (u.campType === 'boss') this.announce(`${u.name} 已刷新`, '击败可获得全队金币与龙魂增益', 2.5);
      }
    } else if (u.kind === 'minion') {
      u.deathTimer = (u.deathTimer || 0) + dt;
      u.deathSink = -u.deathTimer * 1.4;
      u.model.position.y = u.deathSink;
      if (u.deathTimer > 1.1) { u.remove = true; disposeObject(u.model); this.removeBar(u); }
    }
  }

  removeBar(u) {
    if (!u.bar) return;
    this.scene.remove(u.bar);
    u.bar.material.map.dispose(); u.bar.material.dispose();
    u.bar = null;
  }

  updateHero(u, dt) {
    u.vx = 0; u.vz = 0;
    if (u.dash) return;
    const fountain = FOUNTAINS[u.team];
    const fd = Math.hypot(u.x - fountain.x, u.z - fountain.y);
    if (fd < 8.5) {
      u.hp = Math.min(u.maxHp, u.hp + u.maxHp * .11 * dt);
      u.mana = Math.min(u.maxMana, u.mana + u.maxMana * .14 * dt);
    }
    u.hp = Math.min(u.maxHp, u.hp + u.maxHp * (u.combatTimer <= 0 ? .012 : .0025) * dt);

    // Passive abilities.
    u.passiveTimer += dt;
    if (u.heroId === 'support' && u.passiveTimer >= 5) {
      u.passiveTimer = 0;
      const allies = this.heroes.filter(a => a.alive && a.team === u.team && a.hp < a.maxHp && Math.hypot(a.x - u.x, a.z - u.z) < 10).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp);
      if (allies[0]) { this.healUnit(allies[0], 75 + u.level * 15 + u.power * .5); this.ringEffect(allies[0].x, allies[0].z, 2.2, 0x6dffb3, .7); }
    }

    if (u.spinTime > 0) {
      u.spinTime -= dt; u.spinTick -= dt;
      u.skillAnim = .5;
      u.model.rotation.y += dt * 15;
      if (u.spinTick <= 0) {
        u.spinTick = .45;
        const skill = u.hero.skills[2];
        const targets = this.queryUnits(u.x, u.z, skill.radius, e => e.team !== u.team && e.kind !== 'tower' && e.kind !== 'crystal' && e.team !== 2);
        for (const t of targets) { this.dealDamage(t, skillDamage(u, skill) * .72, u, { skill: true }); this.buffsOnWarrior(u, true); }
        if (targets.length) this.healUnit(u, u.maxHp * .035 * Math.min(3, targets.length));
      }
    }

    if (u.recalling > 0) {
      u.recalling += dt;
      if (u.isPlayer) {
        document.getElementById('recall-bar').classList.remove('hidden');
        document.getElementById('recall-fill').style.width = `${Math.min(100, u.recalling / 3.5 * 100)}%`;
      }
      if (u.recalling >= 3.5) {
        u.recalling = 0;
        u.x = fountain.x; u.z = fountain.y;
        u.hp = u.maxHp; u.mana = u.maxMana;
        this.ringEffect(u.x, u.z, 3, 0x5cf6ff, 1);
        if (u.isPlayer) { document.getElementById('recall-bar').classList.add('hidden'); this.moveTarget = null; }
      }
      return;
    }

    if (u.buffs.stun > 0) return;
    if (u.isPlayer) this.updatePlayerControl(u, dt);
    else this.updateHeroAI(u, dt);
  }

  currentMoveSpeed(u) {
    let s = u.speed * (1 + (u.buffs.hasteTime > 0 ? u.buffs.haste : 0) - (u.buffs.slowTime > 0 ? u.buffs.slow : 0));
    if (u.heroId === 'marksman' && u.buffs.asStack >= 4) s *= 1.12;
    if (u.heroId === 'support') {
      const nearAlly = this.heroes.some(a => a !== u && a.alive && a.team === u.team && Math.hypot(a.x - u.x, a.z - u.z) < 8);
      if (nearAlly) s *= 1.05;
    }
    return s * Math.max(.25, 1 - (u.spinTime > 0 ? .2 : 0));
  }

  currentAttackInterval(u) {
    let mult = 1 + (u.buffs.asTime > 0 ? u.buffs.asBuff : 0) + (u.heroId === 'warrior' ? u.buffs.war * .12 : 0);
    if (u.heroId === 'marksman') mult += u.buffs.asStack * .08;
    return u.attackInterval || (1 / (u.hero.stats.as * mult));
  }

  attackIntervalFor(u) {
    if (u.kind === 'hero') {
      let mult = 1 + (u.buffs.asTime > 0 ? u.buffs.asBuff : 0) + (u.heroId === 'warrior' ? u.buffs.war * .12 : 0) + (u.heroId === 'marksman' ? u.buffs.asStack * .08 : 0);
      return (1 / (u.hero.stats.as * mult)) / (1 + (u.buffs.asTime > 0 ? u.buffs.asBuff * .25 : 0));
    }
    return u.attackInterval || 1;
  }

  updatePlayerControl(u, dt) {
    let kx = 0, kz = 0;
    if (this.keys.has('arrowup')) kz -= 1;
    if (this.keys.has('arrowdown')) kz += 1;
    if (this.keys.has('arrowleft')) kx -= 1;
    if (this.keys.has('arrowright')) kx += 1;
    if (kx || kz || this.joystick.lengthSq() > .02) {
      const dx = kx || this.joystick.x, dz = kz || this.joystick.y;
      this.moveTarget = null; this.attackTarget = null;
      this.moveToward(u, u.x + dx * 5, u.z + dz * 5, dt);
      return;
    }
    if (this.attackTarget && (!this.attackTarget.alive || !this.canTarget(u, this.attackTarget))) this.attackTarget = null;
    if (this.attackTarget) {
      const t = this.attackTarget;
      const dist = Math.hypot(t.x - u.x, t.z - u.z);
      u.facing = Math.atan2(t.x - u.x, t.z - u.z);
      if (dist <= u.attackRange + t.radius) this.tryBasicAttack(u, t);
      else if (this.canDamageStructure(t, u)) this.moveToward(u, t.x, t.z, dt);
      else this.attackTarget = null;
      if (this.attackTarget) return;
    }
    if (this.moveTarget) {
      const d = Math.hypot(this.moveTarget.x - u.x, this.moveTarget.z - u.z);
      if (d < .45) { this.moveTarget = null; this.moveStallTime = 0; }
      else {
        this.moveToward(u, this.moveTarget.x, this.moveTarget.z, dt);
        if (d < (this.moveBestDist ?? Infinity) - .25) { this.moveBestDist = d; this.moveStallTime = 0; }
        else this.moveStallTime = (this.moveStallTime || 0) + dt;
        if (this.moveStallTime > 3) { this.moveTarget = null; this.moveStallTime = 0; }
      }
    }
    if (!this.moveTarget && u.attackCd <= 0) {
      const near = this.queryUnits(u.x, u.z, u.attackRange, e => this.canTarget(u, e) && this.canDamageStructure(e, u)).sort((a, b) => this.targetPriority(u, a) - this.targetPriority(u, b));
      if (near[0]) this.tryBasicAttack(u, near[0]);
    }
  }

  updateHeroAI(u, dt) {
    const f = FOUNTAINS[u.team];
    const hpRatio = u.hp / u.maxHp;
    const fd = Math.hypot(u.x - f.x, u.z - f.y);
    const nearEnemies = this.heroes.filter(h => h.alive && h.team !== u.team && this.isUnitVisibleTo(u, h) && Math.hypot(h.x - u.x, h.z - u.z) < 14).length;
    const nearAllies = this.heroes.filter(h => h.alive && h.team === u.team && Math.hypot(h.x - u.x, h.z - u.z) < 14).length;

    if (u.aiMode !== 'retreat') {
      if (hpRatio < .24 || (hpRatio < .36 && nearEnemies > nearAllies)) u.aiMode = 'retreat';
    } else if (hpRatio > .8 && (fd < 9 || nearEnemies === 0)) u.aiMode = 'lane';

    if (u.aiMode === 'retreat') {
      const threat = this.nearestEnemy(u, 10, false);
      if (u.summoner.heal <= 0 && hpRatio < .5) this.useHealSummoner(u);
      this.aiDefensiveSkill(u, threat);
      if (fd > 4.5) {
        this.moveToward(u, f.x, f.y, dt);
        if (threat && u.attackCd <= 0 && Math.hypot(threat.x - u.x, threat.z - u.z) <= u.attackRange + threat.radius) this.tryBasicAttack(u, threat);
      } else if (threat && u.attackCd <= 0) {
        this.tryBasicAttack(u, threat);
      }
      return;
    }

    if (hpRatio < .3 && fd > 24 && nearEnemies === 0 && u.recalling <= 0 && this.time >= (u.aiRecallAt || 0)) {
      u.recalling = .01;
      u.aiRecallAt = this.time + 32;
      return;
    }
    if (u.summoner.heal <= 0 && hpRatio < .32) this.useHealSummoner(u);
    if (u.aiThink <= 0) {
      u.aiThink = .3 + Math.random() * .2;
      u.aiTarget = this.chooseAITarget(u);
    }
    u.aiThink -= dt;
    let target = u.aiTarget;
    if (target && (!target.alive || !this.canTarget(u, target) || !this.canDamageStructure(target, u))) target = u.aiTarget = null;

    const dangerTower = this.towers.find(t => t.alive && t.team !== u.team && this.towerOpen(t) && Math.hypot(t.x - u.x, t.z - u.z) < t.range + 1.2);
    if (dangerTower) {
      const minionsInTower = this.queryUnits(dangerTower.x, dangerTower.z, dangerTower.range, m => m.kind === 'minion' && m.team === u.team);
      if (!minionsInTower.length && (!target || target.kind !== 'tower' || target.hp > 300)) {
        const dx = u.x - dangerTower.x, dz = u.z - dangerTower.z, d = Math.hypot(dx, dz) || 1;
        this.moveToward(u, u.x + dx / d * 6, u.z + dz / d * 6, dt);
        if (u.aiCastCd <= 0) u.aiCastCd = this.aiCastSkill(u, null) ? .9 : .4;
        return;
      }
    }

    if (target) {
      const d = Math.hypot(target.x - u.x, target.z - u.z);
      const reach = u.attackRange + target.radius;
      u.facing = Math.atan2(target.x - u.x, target.z - u.z);
      const meleeThreat = target.kind === 'minion' ? target.range < 4 : (target.attackRange || target.range || 3) < 5;
      if (u.attackRange > 5 && meleeThreat && d < 4.5 && hpRatio < .72 && target.kind !== 'tower' && target.kind !== 'crystal') {
        this.tryBasicAttack(u, target);
        const dx = u.x - target.x, dz = u.z - target.z, dd = Math.hypot(dx, dz) || 1;
        this.moveToward(u, u.x + dx / dd * 3.5, u.z + dz / dd * 3.5, dt);
      } else {
        if (d <= reach) this.tryBasicAttack(u, target);
        else if (d < (target.kind === 'tower' || target.kind === 'crystal' ? 23 : 16)) this.moveToward(u, target.x, target.z, dt);
        else target = null;
      }
    }

    if (u.aiCastCd <= 0) {
      const casted = this.aiCastSkill(u, target);
      u.aiCastCd = casted ? Math.min(u.aiReaction * .85, .75 + Math.random() * .45) : .4;
    }

    if (!target || (u.hero.stats.range > 5 && Math.hypot(target.x - u.x, target.z - u.z) > u.attackRange + target.radius + 5)) {
      const lane = u.laneIndex;
      const curS = this.laneProgressFor(lane, u.x, u.z);
      const dir = u.team === 0 ? 1 : -1;
      const goalS = Math.max(0, Math.min(LANES[lane].length, curS + dir * 11));
      const p = lanePoint(lane, goalS);
      this.moveToward(u, p.x, p.y, dt);
    }
  }

  chooseAITarget(u) {
    const candidates = this.queryUnits(u.x, u.z, 14.5, e => this.canTarget(u, e));
    const alliedMinions = this.queryUnits(u.x, u.z, 20, m => m.kind === 'minion' && m.team === u.team);
    let best = null, score = Infinity;
    for (const e of candidates) {
      if (!this.canDamageStructure(e, u)) continue;
      const d = Math.hypot(e.x - u.x, e.z - u.z);
      let s = d;
      if (e.kind === 'hero') {
        s *= u.role === '刺客' ? .62 : .82;
        s -= (1 - e.hp / e.maxHp) * 2.5;
        const enemyTower = this.towers.find(t => t.alive && t.team !== u.team && this.towerOpen(t) && Math.hypot(t.x - e.x, t.z - e.z) < t.range);
        if (enemyTower && !alliedMinions.some(m => Math.hypot(m.x - enemyTower.x, m.z - enemyTower.z) < enemyTower.range)) {
          if (u.hp / u.maxHp < .65) continue;
          s += 14;
        }
      }
      if (e.kind === 'minion') s *= 1.0;
      if (e.kind === 'monster') s *= 1.25;
      if (e.kind === 'tower') {
        const friendlyWave = alliedMinions.some(m => Math.hypot(m.x - e.x, m.z - e.z) < 15);
        if (!friendlyWave && e.hp > e.maxHp * .2) continue;
        s += 4;
      }
      if (e.kind === 'crystal' && !this.crystalOpen(e.team)) continue;
      if (e.kind === 'tower' && !this.towerOpen(e)) continue;
      s += (e.hp / e.maxHp) * 3.5;
      if (s < score) { score = s; best = e; }
    }
    return best;
  }

  aiDefensiveSkill(u, threat) {
    const sk = u.hero.skills[1];
    if (!sk || u.cds[1] > 0 || u.mana < sk.mana) return false;
    if (u.heroId === 'support' || u.heroId === 'titan') return this.castHeroSkill(u, 1, u.x, u.z);
    if (u.heroId === 'marksman' && threat && Math.hypot(threat.x - u.x, threat.z - u.z) < 9) return this.castHeroSkill(u, 1, u.x, u.z);
    if (u.heroId === 'assassin' && sk.type === 'blink' && threat) {
      const f = FOUNTAINS[u.team];
      let dx = (f.x - u.x) * .6 + (u.x - threat.x) * 1.2, dz = (f.y - u.z) * .6 + (u.z - threat.z) * 1.2;
      const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
      return this.castHeroSkill(u, 1, u.x + dx * sk.range * .9, u.z + dz * sk.range * .9);
    }
    return false;
  }

  aiCastSkill(u, target) {
    const skills = u.hero.skills;
    const ready = i => u.cds[i] <= 0 && u.mana >= skills[i].mana;
    const cast = (i, tx, tz) => this.castHeroSkill(u, i, tx, tz);
    const d = target ? Math.hypot(target.x - u.x, target.z - u.z) : 99;
    const px = target ? target.x + (target.vx || 0) * .35 : u.x + Math.sin(u.facing) * 5;
    const pz = target ? target.z + (target.vz || 0) * .35 : u.z + Math.cos(u.facing) * 5;
    const targetLow = target ? target.hp / target.maxHp < .6 : false;

    if (u.heroId === 'support' && ready(1)) {
      const injured = this.heroes.filter(a => a.alive && a.team === u.team && a.hp < a.maxHp * .78 && Math.hypot(a.x - u.x, a.z - u.z) < skills[1].radius);
      if (injured.length) return cast(1, u.x, u.z);
    }
    if (u.heroId === 'titan' && ready(1) && ((target && d < skills[1].radius + 1) || u.hp < u.maxHp * .58)) return cast(1, u.x, u.z);
    if (u.heroId === 'marksman' && ready(1) && target) {
      if ((target.kind === 'hero' && d > u.attackRange + 1 && d < 20) || (d < 4.5 && u.attackRange > 5)) return cast(1, u.x, u.z);
    }

    if (target) {
      switch (u.heroId) {
        case 'assassin':
          if (ready(2) && (targetLow || target.hp / target.maxHp < .72) && d < skills[2].range + skills[2].radius * .35) return cast(2, target.x, target.z);
          if (ready(1) && target.kind === 'hero' && d > 4.2 && d <= skills[1].range + 2 && (u.hp / u.maxHp > .5 || targetLow)) return cast(1, target.x, target.z);
          if (ready(0) && d <= skills[0].range - .8) return cast(0, px, pz);
          break;
        case 'mage': {
          const grav = this.zones.find(z => z.type === 'gravity' && z.owner === u && Math.hypot(z.x - target.x, z.z - target.z) < z.radius + 1);
          if (ready(1) && d <= skills[1].range - 1 && (target.kind === 'hero' || d < skills[1].radius + 3)) return cast(1, px, pz);
          if (ready(2) && d <= skills[2].range - 2 && (grav || targetLow || target.kind !== 'hero' || Math.hypot(target.vx || 0, target.vz || 0) < 4.5)) return cast(2, grav ? target.x : px, grav ? target.z : pz);
          if (ready(0) && d <= skills[0].range) return cast(0, target.x, target.z);
          break;
        }
        case 'marksman':
          if (ready(2) && d <= skills[2].range) return cast(2, px, pz);
          if (ready(0) && d <= skills[0].range - 2 && d > 2.5) return cast(0, px, pz);
          break;
        case 'warrior':
          if (ready(2) && d < skills[2].radius - .4) return cast(2, u.x, u.z);
          if (ready(1) && d > 3.8 && d <= skills[1].range + 1) return cast(1, target.x, target.z);
          if (ready(0) && d <= skills[0].range && d > 3.2) return cast(0, px, pz);
          break;
        case 'titan':
          if (ready(0) && d <= skills[0].radius - .4) return cast(0, u.x, u.z);
          if (ready(2) && d > 4.5 && d <= skills[2].range + 1 && target.kind === 'hero') return cast(2, target.x, target.z);
          break;
        case 'support':
          if (ready(2) && (target.kind === 'hero' || d < 8) && d <= skills[2].range) return cast(2, px, pz);
          if (ready(0) && d <= skills[0].range) return cast(0, px, pz);
          break;
      }
      for (let i = 0; i < 3; i++) {
        const sk = skills[i];
        if (!ready(i) || sk.type === 'heal' || sk.type === 'shield' || sk.type === 'windStep') continue;
        const reach = sk.range > 0 ? sk.range : (sk.radius || 4);
        if (d <= reach) return cast(i, target.x, target.z);
      }
    }
    return false;
  }

  minionTargetScore(u, e) {
    let s = e.kind === 'minion' ? 0 : e.kind === 'hero' ? 2.6 : 4.5;
    if (e.kind === 'hero' && u.lastHitBy === e && this.time - u.lastDamageTime < 4) s = 1.2;
    return s + Math.hypot(e.x - u.x, e.z - u.z) * .25;
  }

  updateMinion(u, dt) {
    u.vx = 0; u.vz = 0;
    u.thinkCd -= dt;
    const valid = t => !!(t && t.alive && this.canDamageStructure(t, u) && this.canTarget(u, t) && Math.hypot(t.x - u.x, t.z - u.z) < 14);
    if (u.forcedTarget && (!u.forcedTarget.alive || this.time > (u.forcedTargetUntil || 0))) u.forcedTarget = null;
    let t = valid(u.aggroTarget) ? u.aggroTarget : null;
    u.aggroTarget = t;
    if (u.thinkCd <= 0) {
      u.thinkCd = .3 + Math.random() * .1;
      let chosen = null;
      if (valid(u.forcedTarget) && Math.hypot(u.forcedTarget.x - u.x, u.forcedTarget.z - u.z) < 12.5) chosen = u.forcedTarget;
      else if (t && Math.hypot(t.x - u.x, t.z - u.z) < 11) chosen = t;
      else {
        const list = this.queryUnits(u.x, u.z, 10.5, e => e.kind !== 'monster' && this.canDamageStructure(e, u) && this.canTarget(u, e));
        list.sort((a, b) => this.minionTargetScore(u, a) - this.minionTargetScore(u, b));
        chosen = list[0] || null;
      }
      u.aggroTarget = t = chosen;
    }
    if (!valid(t)) { t = u.aggroTarget = null; }
    if (t) {
      const d = Math.hypot(t.x - u.x, t.z - u.z);
      u.facing = Math.atan2(t.x - u.x, t.z - u.z);
      if (d <= u.range + t.radius) {
        this.tryBasicAttack(u, t);
        if (u.range > 4 && d < 4.2) {
          const meleeTarget = t.kind === 'minion' ? t.range < 4 : (t.attackRange || t.range || 2) < 5;
          if (meleeTarget || t.kind === 'hero') {
            const dx = u.x - t.x, dz = u.z - t.z, dd = Math.hypot(dx, dz) || 1;
            const dir = u.team === 0 ? -1 : 1;
            const back = lanePoint(u.lane, this.laneProgressFor(u.lane, u.x, u.z) + dir * 3);
            let bx = dx / dd + (back.x - u.x) * .12, bz = dz / dd + (back.y - u.z) * .12;
            const bl = Math.hypot(bx, bz) || 1; bx /= bl; bz /= bl;
            this.moveToward(u, u.x + bx * 2.6, u.z + bz * 2.6, dt);
          }
        }
        return;
      }
      if (d < 14.5) { this.moveToward(u, t.x, t.z, dt); return; }
      u.aggroTarget = null;
    }
    const dir = u.team === 0 ? 1 : -1;
    u.s = this.laneProgressFor(u.lane, u.x, u.z);
    const p = lanePoint(u.lane, u.s);
    const ahead = lanePoint(u.lane, u.s + dir * 2);
    const tx = ahead.x - p.x, tz = ahead.y - p.y, tl = Math.hypot(tx, tz) || 1;
    const nx = -tz / tl, nz = tx / tl;
    this.moveToward(u, p.x + tx / tl * 5 + nx * u.sideOffset, p.y + tz / tl * 5 + nz * u.sideOffset, dt);
  }

  laneProgressFor(laneIndex, x, z) {
    const lane = LANES[laneIndex];
    let best = { d: Infinity, s: 0 };
    for (const seg of lane.metrics) {
      const dx = seg.x2 - seg.x1, dz = seg.z2 - seg.z1;
      const t = Math.max(0, Math.min(1, ((x - seg.x1) * dx + (z - seg.z1) * dz) / (seg.len * seg.len)));
      const px = seg.x1 + dx * t, pz = seg.z1 + dz * t, d = Math.hypot(x - px, z - pz);
      if (d < best.d) best = { d, s: seg.start + seg.len * t };
    }
    return best.s;
  }

  updateStructure(u, dt) {
    if (u.kind === 'crystal') return;
    u.attackCd = Math.max(0, u.attackCd - dt);
    const enemies = this.queryUnits(u.x, u.z, u.range, e => e.team !== u.team && (e.kind === 'minion' || e.kind === 'hero') && e.buffs?.stealth <= 0 && e.alive);
    if (!enemies.length) return;
    if (u.aggroForced && (!u.aggroForced.alive || Math.hypot(u.aggroForced.x - u.x, u.aggroForced.z - u.z) > u.range || this.time - (u.aggroForcedAt || 0) > 4)) u.aggroForced = null;
    let target = u.aggroForced || enemies.filter(e => e.kind === 'minion').sort((a, b) => Math.hypot(a.x - u.x, a.z - u.z) - Math.hypot(b.x - u.x, b.z - u.z))[0];
    if (!target) target = enemies.find(e => e.kind === 'hero') || enemies[0];
    u.facing = Math.atan2(target.x - u.x, target.z - u.z);
    if (u.attackCd <= 0) {
      u.attackCd = u.attackInterval;
      this.spawnProjectile({ x: u.x, z: u.z, y: 5.8, target, speed: 28, team: u.team, owner: u, damage: u.attack, color: TEAM_COLORS[u.team], radius: .55, homing: true, structure: true, size: 2.1 });
      this.sound.play('arrow');
    }
  }

  updateMonster(u, dt) {
    u.vx = 0; u.vz = 0;
    const provoker = u.lastHitBy && u.lastHitBy.alive && this.time - u.lastDamageTime < 6 && Math.hypot(u.lastHitBy.x - u.homeX, u.lastHitBy.z - u.homeZ) < 16 ? u.lastHitBy : null;
    if (provoker) {
      const d = Math.hypot(provoker.x - u.x, provoker.z - u.z);
      u.facing = Math.atan2(provoker.x - u.x, provoker.z - u.z);
      if (d <= u.range + provoker.radius) this.tryBasicAttack(u, provoker);
      else this.moveToward(u, provoker.x, provoker.z, dt);
    } else {
      if (Math.hypot(u.x - u.homeX, u.z - u.homeZ) > 1.5) {
        this.moveToward(u, u.homeX, u.homeZ, dt);
        u.hp = Math.min(u.maxHp, u.hp + u.maxHp * .12 * dt);
      }
    }
  }

  updateDashes(dt) {
    for (const u of this.units) {
      if (!u.alive || !u.dash) continue;
      const d = u.dash;
      d.time += dt;
      const t = Math.min(1, d.time / d.duration);
      const nx = d.sx + (d.tx - d.sx) * t, nz = d.sz + (d.tz - d.sz) * t;
      u.vx = (nx - u.x) / Math.max(dt, .001); u.vz = (nz - u.z) / Math.max(dt, .001);
      u.x = nx; u.z = nz;
      for (const e of this.queryUnits(u.x, u.z, d.radius + 1, e => this.isHostile(u, e) && e.kind !== 'tower' && e.kind !== 'crystal')) {
        if (d.hitSet.has(e.id)) continue;
        d.hitSet.add(e.id);
        this.dealDamage(e, d.damage, u, { skill: true });
        this.applySkillEffects(e, u, d.skill);
        if (d.knockback) this.knockback(e, u.x, u.z, d.knockback);
      }
      if (Math.random() < .8) this.burst(u.x, .8, u.z, u.hero.colors.accent, 2, 1.8, .35);
      if (t >= 1) {
        const onEndHaste = d.haste;
        u.dash = null;
        if (onEndHaste) { u.buffs.haste = .28; u.buffs.hasteTime = 3; }
        this.resolveCollisions(u);
      }
    }
  }

  moveToward(u, tx, tz, dt) {
    if (u.buffs.root > 0 || u.buffs.stun > 0 || !Number.isFinite(tx) || !Number.isFinite(tz)) return;
    tx = Math.max(-74, Math.min(74, tx)); tz = Math.max(-74, Math.min(74, tz));
    const dx = tx - u.x, dz = tz - u.z, d = Math.hypot(dx, dz);
    if (d < .05) return;
    const speed = u.kind === 'hero' ? this.currentMoveSpeed(u) : (u.speed || 4);
    const step = Math.min(d, speed * dt);
    let dirX = dx / d, dirZ = dz / d;

    if (u.detourUntil > this.time) {
      const ddx = u.detourX - u.x, ddz = u.detourZ - u.z, dd = Math.hypot(ddx, ddz);
      if (dd > .35) { dirX = ddx / dd; dirZ = ddz / dd; }
    } else {
      const look = Math.max(1.8, step * 6 + .8);
      let avoidX = 0, avoidZ = 0;
      for (const o of this.world.obstacles) {
        const ox = o.x - u.x, oz = o.z - u.z;
        if (Math.abs(ox) > 14 || Math.abs(oz) > 14) continue;
        const along = ox * dirX + oz * dirZ;
        const limit = o.r + (u.radius || 1) * .8 + 1.25;
        if (along < -o.r || along > look + o.r) continue;
        const perpX = ox - dirX * along, perpZ = oz - dirZ * along;
        if (Math.hypot(perpX, perpZ) >= limit) continue;
        let side = (dirX * oz - dirZ * ox) >= 0 ? -1 : 1;
        if (u.steerSide && u.steerUntil > this.time) side = u.steerSide;
        else { u.steerSide = side; u.steerUntil = this.time + .5; }
        const od = Math.hypot(ox, oz) || 1;
        const txT = -dirZ * side, tzT = dirX * side;
        avoidX += txT * 1.15 - ox / od * .65;
        avoidZ += tzT * 1.15 - oz / od * .65;
      }
      if (avoidX || avoidZ) {
        const bl = Math.hypot(avoidX, avoidZ) || 1;
        dirX = dirX * .5 + avoidX / bl * .85;
        dirZ = dirZ * .5 + avoidZ / bl * .85;
        const dl = Math.hypot(dirX, dirZ) || 1;
        dirX /= dl; dirZ /= dl;
      }
    }

    const px = u.x, pz = u.z;
    u.x += dirX * step; u.z += dirZ * step;
    u.facing = Math.atan2(dirX, dirZ);
    this.resolveCollisions(u);
    const invDt = 1 / Math.max(dt, .001);
    u.vx = (u.x - px) * invDt; u.vz = (u.z - pz) * invDt;
    const moved = Math.hypot(u.x - px, u.z - pz);
    if (moved < step * .4 && d > .7) {
      u.stuckTime = (u.stuckTime || 0) + dt;
      if (u.stuckTime > .3 && !(u.detourUntil > this.time)) {
        const side = u.steerSide || (u.id % 2 ? 1 : -1);
        u.detourX = u.x + (-dirZ * side) * 4.2 + dirX * 1.4;
        u.detourZ = u.z + (dirX * side) * 4.2 + dirZ * 1.4;
        u.detourUntil = this.time + .45;
        u.stuckTime = 0;
      }
    } else u.stuckTime = Math.max(0, (u.stuckTime || 0) - dt * 2);
  }

  resolveDestination(tx, tz, u) {
    const r = (u?.radius || 1) * .72;
    let x = Math.max(-73, Math.min(73, Number(tx) || 0)), z = Math.max(-73, Math.min(73, Number(tz) || 0));
    for (let pass = 0; pass < 3; pass++) {
      let adjusted = false;
      for (const o of this.world.obstacles) {
        const dx = x - o.x, dz = z - o.z, min = o.r + r + .45, d = Math.hypot(dx, dz);
        if (d < min) {
          const ang = d > .001 ? Math.atan2(dz, dx) : Math.atan2((u?.z ?? 0) - o.z, (u?.x ?? 0) - o.x);
          x = o.x + Math.cos(ang) * min; z = o.z + Math.sin(ang) * min;
          adjusted = true;
        }
      }
      if (!adjusted) break;
    }
    return { x: Math.max(-73, Math.min(73, x)), z: Math.max(-73, Math.min(73, z)) };
  }

  resolveCollisions(u) {
    if (!Number.isFinite(u.x) || !Number.isFinite(u.z)) {
      const b = BASES[u.team] || { x: 0, y: 0 };
      u.x = b.x; u.z = b.y; u.vx = 0; u.vz = 0;
    }
    u.x = Math.max(-74.5, Math.min(74.5, u.x)); u.z = Math.max(-74.5, Math.min(74.5, u.z));
    if (u.kind === 'tower' || u.kind === 'crystal') return;
    for (let pass = 0; pass < 2; pass++) {
      for (const o of this.world.obstacles) {
        const dx = u.x - o.x, dz = u.z - o.z;
        if (Math.abs(dx) > 5 || Math.abs(dz) > 5) continue;
        const min = o.r + u.radius * .72, d = Math.hypot(dx, dz);
        if (d < min) {
          const nx = d > .001 ? dx / d : 1, nz = d > .001 ? dz / d : 0;
          u.x = o.x + nx * min; u.z = o.z + nz * min;
        }
      }
    }
    u.x = Math.max(-74.5, Math.min(74.5, u.x)); u.z = Math.max(-74.5, Math.min(74.5, u.z));
  }

  applyUnitSeparation(dt) {
    const list = this.units.filter(u => u.alive && !u.dash && (u.kind === 'hero' || u.kind === 'minion') && u.buffs.stun <= 0);
    for (let i = 0; i < list.length; i++) {
      const u = list[i];
      for (let j = i + 1; j < list.length; j++) {
        const v = list[j];
        const dx = v.x - u.x, dz = v.z - u.z;
        const minD = (u.radius || .8) + (v.radius || .8) + .2;
        if (Math.abs(dx) > minD || Math.abs(dz) > minD) continue;
        const dSq = dx * dx + dz * dz;
        if (dSq >= minD * minD) continue;
        const d = Math.sqrt(dSq) || .001;
        const nx = dSq > 1e-6 ? dx / d : ((u.id + v.id) % 2 ? 1 : -1), nz = dSq > 1e-6 ? dz / d : .3;
        const overlap = Math.min(.45, minD - d);
        const uShare = u.kind === 'minion' && v.kind === 'hero' ? .72 : .5;
        const vShare = 1 - uShare;
        u.x -= nx * overlap * uShare; u.z -= nz * overlap * uShare;
        v.x += nx * overlap * vShare; v.z += nz * overlap * vShare;
        this.resolveCollisions(u); this.resolveCollisions(v);
      }
    }
    for (const u of list) {
      if (u.kind === 'minion') {
        const s = this.laneProgressFor(u.lane, u.x, u.z), lp = lanePoint(u.lane, s);
        const dx = u.x - lp.x, dz = u.z - lp.y, d = Math.hypot(dx, dz);
        if (d > 6.5) { u.x -= dx / d * (d - 6.5) * .35; u.z -= dz / d * (d - 6.5) * .35; }
      }
      if (u.model) { u.model.position.x = u.x; u.model.position.z = u.z; }
    }
    void dt;
  }

  knockback(u, ox, oz, force) {
    if (u.kind === 'tower' || u.kind === 'crystal' || u.kind === 'boss') return;
    const dx = u.x - ox, dz = u.z - oz, d = Math.hypot(dx, dz) || 1;
    u.x += dx / d * force; u.z += dz / d * force;
    this.resolveCollisions(u);
  }

  queryUnits(x, z, radius, filter) {
    const out = [];
    for (const u of this.units) if (u.alive && Math.hypot(u.x - x, u.z - z) <= radius + u.radius) {
      if (!filter || filter(u)) out.push(u);
    }
    return out;
  }

  isHostile(u, e) {
    if (!u || !e || !e.alive || e === u) return false;
    if (e.buffs?.stealth > 0 && Math.hypot(u.x - e.x, u.z - e.z) > 3) return false;
    if (u.team === 2) return e.team !== 2 && (e === u.lastHitBy || Math.hypot((u.homeX ?? u.x) - e.x, (u.homeZ ?? u.z) - e.z) < 12);
    if (e.team === 2) return u.kind === 'hero' && !u.isPlayer ? false : u.kind === 'hero';
    return u.team !== e.team;
  }

  bushAt(x, z) {
    for (let i = 0; i < this.bushAreas.length; i++) {
      const b = this.bushAreas[i];
      if (Math.hypot(x - b.x, z - b.z) <= b.r) return { bush: b, index: i };
    }
    return null;
  }

  updateBushState(u) {
    const found = this.bushAt(u.x, u.z);
    u.inBush = !!found;
    u.bushIndex = found ? found.index : -1;
    u.bushRef = found ? found.bush : null;
  }

  canSeeThroughBush(viewer, target) {
    if (!target || target.kind !== 'hero') return true;
    const tb = this.bushAt(target.x, target.z);
    if (!tb) return true;
    if (!viewer || viewer === target || viewer.team === target.team) return true;
    const vb = this.bushAt(viewer.x, viewer.z);
    if (vb && (vb.bush === tb.bush || Math.hypot(vb.bush.x - tb.bush.x, vb.bush.z - tb.bush.z) < Math.max(vb.bush.r, tb.bush.r))) return true;
    if (Math.hypot(viewer.x - target.x, viewer.z - target.z) <= 2.6) return true;
    return this.time - (target.lastRevealTime ?? -99) < 1.5;
  }

  isUnitVisibleTo(viewer, target) {
    if (!target || !target.alive || !viewer) return false;
    if (viewer === target || viewer.team === target.team) return true;
    if (target.buffs?.stealth > 0 && Math.hypot(viewer.x - target.x, viewer.z - target.z) > 3) return false;
    if (target.kind === 'hero' && !this.canSeeThroughBush(viewer, target)) return false;
    return true;
  }

  isHiddenFromPlayer(u) {
    if (!u || !u.alive || !this.player) return false;
    if (u === this.player || u.team === this.player.team) return false;
    if (u.kind !== 'hero') return false;
    if (u.buffs?.stealth > 0 && Math.hypot(u.x - this.player.x, u.z - this.player.z) > 3) return true;
    return !this.canSeeThroughBush(this.player, u);
  }

  applyUnitVisibility(u) {
    const hidden = this.isHiddenFromPlayer(u);
    u.hiddenFromView = hidden;
    if (u.bar) {
      const near = Math.hypot(u.x - this.cameraFocus.x, u.z - this.cameraFocus.z) < (u.kind === 'tower' || u.kind === 'crystal' ? 55 : 43);
      u.bar.visible = u.alive && near && !hidden;
    }
    if (!u.model) return;
    if (!u.alive || hidden) { u.model.visible = false; return; }
    if (u.buffs.stealth > 0) u.model.visible = Math.floor(this.time * 14) % 3 !== 0;
    else u.model.visible = true;
  }

  canTarget(u, e) {
    return this.isHostile(u, e) && this.isUnitVisibleTo(u, e);
  }

  towerOpen(tower) {
    if (!tower.alive) return false;
    if (tower.tier === 0) return true;
    return !this.towers.some(t => t.team === tower.team && t.lane === tower.lane && t.tier === 0 && t.alive);
  }

  crystalOpen(team) {
    return this.towers.some(t => t.team === team && t.tier === 1 && !t.alive);
  }

  canDamageStructure(target, attacker) {
    if (!target.alive || target.team === attacker?.team) return false;
    if (target.kind === 'tower') return this.towerOpen(target);
    if (target.kind === 'crystal') return this.crystalOpen(target.team);
    return true;
  }

  nearestEnemy(u, radius, includeStructures = false) {
    return this.queryUnits(u.x, u.z, radius, e => this.canTarget(u, e) && (includeStructures || (e.kind !== 'tower' && e.kind !== 'crystal')) && this.canDamageStructure(e, u))
      .sort((a, b) => Math.hypot(a.x - u.x, a.z - u.z) - Math.hypot(b.x - u.x, b.z - u.z))[0] || null;
  }

  targetPriority(u, t) {
    const d = Math.hypot(t.x - u.x, t.z - u.z);
    if (t.kind === 'hero') return d * .8;
    if (t.kind === 'minion') return d;
    if (t.kind === 'monster') return d + 2;
    return d + 8;
  }

  pickEnemyAt(x, z) {
    const found = this.queryUnits(x, z, 1.4, e => this.canTarget(this.player, e));
    return found.sort((a, b) => {
      const pa = a.kind === 'hero' ? 0 : a.kind === 'monster' ? 1 : a.kind === 'minion' ? 2 : 3;
      const pb = b.kind === 'hero' ? 0 : b.kind === 'monster' ? 1 : b.kind === 'minion' ? 2 : 3;
      return pa - pb || Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z);
    })[0] || null;
  }

  tryBasicAttack(u, target) {
    if (!u.alive || !target?.alive || u.attackCd > 0 || u.buffs.stun > 0) return false;
    if (!this.canTarget(u, target)) return false;
    if ((target.kind === 'tower' || target.kind === 'crystal') && !this.canDamageStructure(target, u)) {
      if (u.isPlayer && (!u.lastLockNotice || this.time - u.lastLockNotice > 3)) {
        u.lastLockNotice = this.time;
        this.announce('防御护盾未解除', target.kind === 'crystal' ? '先摧毁敌方任意一路高地塔' : '先摧毁该路外塔', 1.8);
      }
      return false;
    }
    const d = Math.hypot(target.x - u.x, target.z - u.z);
    let range = u.attackRange || u.range || 2;
    if (u.heroId === 'marksman' && u.buffs.asStack >= 4) range += 2;
    if (d > range + target.radius + .2) return false;
    u.attackCd = this.attackIntervalFor(u);
    u.facing = Math.atan2(target.x - u.x, target.z - u.z);
    u.attackAnim = 1;
    if (u.recalling > 0) u.recalling = 0;
    const melee = u.kind === 'hero' ? u.attackRange < 5 : u.range < 5;
    let damage = u.kind === 'hero' ? u.attack : u.attack;
    if (u.heroId === 'warrior') {
      if (u.buffs.war >= 3) damage += u.attack * .45;
      u.buffs.war = Math.min(3, u.buffs.war + 1); u.buffs.warTime = 4.5;
    }
    if (u.heroId === 'assassin') {
      if (target.hp < target.maxHp * .5) damage *= 1.25;
      if (u.buffs.empowered > 0) { damage *= 1.9; u.buffs.empowered = 0; this.burst(target.x, 1.5, target.z, 0xb44cff, 14, 5); }
      else if (Math.random() < .14) damage *= 1.55;
    }
    if (u.heroId === 'marksman') { u.buffs.asStack = Math.min(4, u.buffs.asStack + 1); u.buffs.stackAsTime = 4; }
    if (u.buffs.red > 0) damage += u.attack * .18;
    if (u.kind === 'hero') {
      damage *= u.damageMul;
      this.attackTargetTrack(u);
    }
    if (melee) {
      this.slashEffect(u, target, u.buffs.war >= 3 ? 0xff6a2b : TEAM_COLORS[u.team]);
      this.dealDamage(target, damage, u, { basic: true });
    } else {
      this.spawnProjectile({ x: u.x, z: u.z, y: 1.8, target, speed: u.kind === 'minion' ? 20 : 28, team: u.team, owner: u, damage, color: u.buffs.red ? 0xff633b : TEAM_COLORS[u.team], radius: .35, homing: true, structure: target.kind === 'tower' || target.kind === 'crystal', size: u.kind === 'minion' ? .7 : 1 });
      this.sound.play('arrow');
    }
    if (u.isPlayer) this.sound.play('attack');
    return true;
  }

  attackTargetTrack(u) {
    if (u?.isPlayer) this.updateCommandVisuals();
  }

  smartAttackScore(p, e, mode) {
    const d = Math.hypot(e.x - p.x, e.z - p.z);
    if (mode === 'nearest') return d + (e.kind === 'hero' ? -.5 : e.kind === 'tower' || e.kind === 'crystal' ? 8 : 0);
    if (e.kind === 'hero') {
      let s = (e.hp / e.maxHp) * 42 + d * .85 - 14 + e.hp * .002;
      if (e === this.attackTarget) s -= 6;
      return s;
    }
    if (e.kind === 'minion' || e.kind === 'monster') return e.hp * .08 + d * 1.1 + (e.minionKind === 'cannon' || e.minionKind === 'super' ? 4 : 0);
    return d + 40;
  }

  basicAttackCommand() {
    const p = this.player;
    if (!p?.alive || this.ended) return false;
    if (this.aimState) this.cancelAim();
    const mode = this.attackMode === 'nearest' ? 'nearest' : 'smart';
    const reach = p.attackRange + 4.5;
    const list = this.queryUnits(p.x, p.z, reach, e => this.canTarget(p, e) && this.canDamageStructure(e, p));
    if (!list.length) {
      if (this.time - (this.lastNoTargetTip || -9) > 1) {
        this.lastNoTargetTip = this.time;
        this.floatText(p.x, (p.barHeight || 3.5) + .5, p.z, '射程内无可攻击目标', '#ffd166', 13);
      }
      return false;
    }
    let t = null;
    if (this.attackTarget?.alive && this.canTarget(p, this.attackTarget) && Math.hypot(this.attackTarget.x - p.x, this.attackTarget.z - p.z) <= p.attackRange + this.attackTarget.radius + 3 && this.attackTarget.kind !== 'tower' && this.attackTarget.kind !== 'crystal') {
      const curScore = this.smartAttackScore(p, this.attackTarget, mode);
      const bestScore = Math.min(...list.map(e => this.smartAttackScore(p, e, mode)));
      if (curScore <= bestScore + 4) t = this.attackTarget;
    }
    if (!t) t = list.sort((a, b) => this.smartAttackScore(p, a, mode) - this.smartAttackScore(p, b, mode))[0];
    if (t) {
      this.attackTarget = t; this.moveTarget = null;
      this.ringEffect(t.x, t.z, t.radius + .6, 0xffc857, .4);
      this.updateCommandVisuals();
    }
    return !!t;
  }

  dealDamage(target, rawAmount, source, opts = {}) {
    if (!target?.alive || target.buffs?.invuln > 0) return 0;
    if (target.kind === 'tower' && source && !this.canDamageStructure(target, source)) return 0;
    if (target.kind === 'crystal' && source && !this.canDamageStructure(target, source)) {
      if (source.isPlayer && (!target.lastShieldTip || this.time - target.lastShieldTip > 2.5)) {
        target.lastShieldTip = this.time;
        this.floatText(target.x, 6.8, target.z, '护盾保护', '#9be8ff', 15);
      }
      return 0;
    }
    if (opts.skill && source?.kind === 'hero') rawAmount *= source.damageMul;
    let armor = target.armor || 0;
    if (target.buffs?.armorTime > 0 && target.kind === 'hero') armor += target.buffs.armor;
    let amount = opts.trueDamage ? rawAmount : rawAmount * (100 / (100 + Math.max(0, armor)));
    if (target.kind === 'tower' || target.kind === 'crystal') {
      if (source?.kind === 'hero') amount *= opts.basic ? 1.25 : .45;
      else if (source?.kind === 'minion') amount *= .72;
      else amount *= .25;
    }
    if (target.kind === 'hero') {
      if (target.heroId === 'titan') amount *= 1 - Math.min(.36, (1 - target.hp / target.maxHp) * 3.6);
      if (target.buffs.drTime > 0) amount *= 1 - target.buffs.dr;
    }
    let remaining = amount;
    if (target.buffs?.shield > 0) {
      const absorbed = Math.min(target.buffs.shield, remaining);
      target.buffs.shield -= absorbed; remaining -= absorbed;
      if (absorbed > 0) this.floatText(target.x, target.barHeight || 3.5, target.z, `-${Math.round(absorbed)}`, '#b8f4ff', 13);
    }
    target.hp -= remaining;
    target.barDirty = true;
    if (source && source.id !== target.id) {
      target.lastHitBy = source; target.lastDamageTime = this.time;
      if (source.team !== target.team) {
        target.attackers.set(source.id, { unit: source, time: this.time });
        if (source.kind === 'hero') source.lastRevealTime = this.time;
      }
      if (source.kind === 'hero') source.combatTimer = 3;
      target.combatTimer = 3;
      if (target.recalling > 0) { target.recalling = 0; if (target.isPlayer) document.getElementById('recall-bar').classList.add('hidden'); }
      if (target.kind === 'hero' && source.kind === 'hero' && target.team !== source.team) {
        const guardingTower = this.towers.find(t => t.alive && t.team === target.team && Math.hypot(t.x - source.x, t.z - source.z) < t.range);
        if (guardingTower) { guardingTower.aggroForced = source; guardingTower.aggroForcedAt = this.time; }
        for (const m of this.units) {
          if (m.kind !== 'minion' || !m.alive || m.team !== target.team) continue;
          if (Math.hypot(m.x - target.x, m.z - target.z) < 13.5) {
            m.forcedTarget = source; m.forcedTargetUntil = this.time + 3.5;
            if (m.thinkCd > .08) m.thinkCd = .08;
          }
        }
      }
    }
    const isPlayerRelated = source?.isPlayer || target.isPlayer || (this.player && Math.hypot(target.x - this.player.x, target.z - this.player.z) < 24);
    if (isPlayerRelated && remaining >= 1) {
      const color = opts.skill ? (source?.team === 0 ? '#7ef9ff' : '#ff8aa3') : target.team === 0 ? '#ffd2d9' : '#fff0cf';
      this.floatText(target.x + (Math.random() - .5), (target.barHeight || 3) - .3, target.z, `${Math.round(remaining)}`, color, opts.skill ? 21 : 16);
      this.sound.play('hit');
    }
    if (source?.isPlayer && target.kind !== 'tower') this.shake = Math.max(this.shake, opts.skill ? .24 : .06);
    if (target.hp <= 0 && target.kind === 'hero' && target.items.some(i => i.id === 'guardian') && target.buffs.reviveCd <= 0) {
      target.buffs.reviveCd = 90; target.buffs.invuln = 1.6; target.hp = target.maxHp * .4; target.barDirty = true;
      this.ringEffect(target.x, target.z, 4, 0xffe28a, 1.2, true); this.burst(target.x, 1.2, target.z, 0xffd166, 36, 7);
      if (target.isPlayer) this.announce('贤者庇护触发', '原地复活并获得短暂无敌', 2.2);
      return amount;
    }
    if (target.hp <= 0) this.onUnitKilled(target, source && source.team !== target.team ? source : target.lastHitBy);
    return remaining;
  }

  healUnit(u, amount) {
    if (!u.alive || u.hp >= u.maxHp) return 0;
    const before = u.hp;
    u.hp = Math.min(u.maxHp, u.hp + amount);
    const gained = u.hp - before;
    u.barDirty = true;
    if (u.kind === 'hero' && (u.isPlayer || Math.hypot(u.x - this.player.x, u.z - this.player.z) < 22)) {
      this.floatText(u.x, u.barHeight - .4, u.z, `+${Math.round(gained)}`, '#6dffab', 16);
    }
    return gained;
  }

  onUnitKilled(target, killer) {
    if (!target.alive) return;
    target.alive = false; target.hp = 0;
    if (killer && killer.kind === 'projectileOwner') killer = null;
    this.burst(target.x, 1.2, target.z, target.team === 0 ? 0x42ddff : 0xff4d70, target.kind === 'hero' ? 28 : 14, target.kind === 'tower' ? 9 : 5);

    if (target.kind === 'hero') {
      target.deaths++; target.respawn = Math.min(26, 6 + target.level * 1.8);
      target.recalling = 0; target.spinTime = 0; target.dash = null;
      target.hiddenFromView = false;
      target.model.visible = false; target.bar.visible = false;
      if (target.isPlayer) { this.cancelAim(); this.attackTarget = null; }
      if (this.attackTarget === target) this.attackTarget = null;
      const bounty = 210 + Math.max(0, target.kills - target.deaths) * 25;
      const rewardTeam = killer && (killer.team === 0 || killer.team === 1) ? killer.team : 1 - target.team;
      for (const h of this.heroes) {
        if (!h.alive || h.team !== rewardTeam) continue;
        const d = Math.hypot(h.x - target.x, h.z - target.z);
        if (d < 30) this.gainXp(h, (135 + target.level * 18) * (this.teamSize === 3 ? 1.2 : 1));
      }
      const credit = killer?.kind === 'hero' && killer.team !== target.team ? killer : null;
      if (credit) {
        credit.kills++; credit.gold += bounty; credit.totalGold += bounty;
        credit.lastHitBy = credit;
      } else {
        const fallback = this.heroes.filter(h => h.team === rewardTeam).sort((a, b) => Math.hypot(a.x - target.x, a.z - target.z) - Math.hypot(b.x - target.x, b.z - target.z))[0];
        if (fallback) { fallback.kills++; fallback.gold += Math.round(bounty * .6); }
      }
      const creditHero = credit || this.heroes.find(h => h.team === rewardTeam && h.kills > 0);
      for (const [id, data] of target.attackers) {
        const a = data.unit;
        if (a && a !== credit && a.alive && this.time - data.time < 12) {
          a.assists++; a.gold += 80; a.totalGold += 80;
        }
      }
      target.attackers.clear();
      this.addKillFeed(creditHero || { name: target.team === 0 ? '防御塔' : '野怪', team: rewardTeam }, target, bounty);
      if (this.time - target.lastKillTime < 0) { /* noop */ }
      if (target.isPlayer) {
        this.sound.play('death');
        document.getElementById('respawn-overlay').classList.remove('hidden');
        this.announce('阵亡', creditHero ? `击败者：${creditHero.hero ? creditHero.hero.name : creditHero.name}` : '重整旗鼓，即将复活', 2.6);
      }
      if (credit?.isPlayer) {
        this.sound.play('kill');
        this.multiKillCount = this.multiKillTimer > 0 ? this.multiKillCount + 1 : 1;
        this.multiKillTimer = 10;
        const firstBlood = this.heroes.reduce((sum, h) => sum + h.kills, 0) <= 1;
        const labels = { 1: '击败！', 2: '双杀！', 3: '三连决胜！', 4: '四连超凡！' };
        const title = this.multiKillCount >= 5 ? '五连绝世！' : (firstBlood && this.multiKillCount === 1 ? '第一滴血' : labels[this.multiKillCount] || '锋芒毕露');
        this.announce(title, `击败 ${target.hero.name} · 获得 ${bounty} 金币`, 2.8);
      }
    } else if (target.kind === 'minion') {
      target.deathTimer = 0; target.aggroTarget = null; target.forcedTarget = null;
      const gold = target.minionKind === 'cannon' || target.minionKind === 'super' ? 105 : 58;
      if (killer?.kind === 'hero' && killer.team !== target.team) { killer.gold += gold; killer.totalGold += gold; killer.cs++; }
      for (const h of this.heroes) {
        if (h.team !== target.team && Math.hypot(h.x - target.x, h.z - target.z) < 14) this.gainXp(h, this.teamSize === 3 ? 54 : 42);
      }
    } else if (target.kind === 'monster') {
      target.respawnTimer = target.campType === 'boss' ? 80 : 42;
      target.model.visible = false; target.bar.visible = false;
      if (killer?.kind === 'hero') {
        killer.gold += target.campType === 'boss' ? 240 : 95; killer.totalGold += 95;
        if (target.buffKey) {
          killer.buffs[target.buffKey] = 1; killer.buffs.jungleBuffTime = 60;
          this.recalcStats(killer);
          if (killer.isPlayer) this.announce(target.buffKey === 'blue' ? '获得蔚蓝增益' : '获得猩红增益', target.buffKey === 'blue' ? '冷却缩减提升 · 持续 60 秒' : '普攻附带额外伤害 · 持续 60 秒', 2.2);
        }
        if (target.campType === 'boss') {
          for (const h of this.heroes) if (h.team === killer.team) { h.gold += 180; h.totalGold += 180; h.buffs.dr = .1; h.buffs.drTime = 60; h.buffs.drTime = 60; }
          this.announce(`${killer.hero.name} 击败 ${target.name}`, '全队获得金币与龙魂减伤增益', 3.2);
        } else if (killer.isPlayer) {
          this.announce('野区猎获', '击杀野怪 · 获得金币奖励', 1.5);
        }
      }
    } else if (target.kind === 'tower') {
      target.destroyed = true;
      target.model.scale.y = .28;
      target.bar.visible = false;
      this.sound.play('tower');
      this.shake = .6;
      for (const h of this.heroes) {
        if (h.team !== target.team) { h.gold += 150; h.totalGold += 150; }
      }
      if (killer?.kind === 'hero') { killer.gold += 160; killer.totalGold += 160; }
      const destroyerTeam = 1 - target.team;
      this.announce(target.team === 1 ? '攻破敌方防御塔' : '我方防御塔失守', target.tier === 1 ? `${LANES[target.lane].name}高地塔告破 · ${target.team === 1 ? '敌方水晶护盾削弱' : '注意防守水晶'}` : '后续高地塔已可攻击', 3.2);
      this.addFeedText(`${target.team === 0 ? '<span class="ally">我方</span>' : '<span class="enemy">敌方</span>'} ${target.name} 被摧毁`);
      if (this.crystalOpen(target.team)) this.floatText(target.x, 7, target.z, target.team === 1 ? '敌方水晶护盾解除！' : '我方水晶护盾解除！', '#ffe08a', 24);
      void destroyerTeam;
    } else if (target.kind === 'crystal') {
      this.finish(target.team === 1 ? 0 : 1);
    }
  }

  gainXp(u, amount) {
    if (u.level >= 15) return;
    u.xp += amount;
    while (u.xp >= u.nextXp && u.level < 15) {
      u.xp -= u.nextXp; u.level++; u.nextXp = Math.round(125 + u.level * 48);
      this.recalcStats(u, true);
      u.hp = Math.min(u.maxHp, u.hp + u.maxHp * .16);
      u.mana = Math.min(u.maxMana, u.mana + u.maxMana * .2);
      if (u.isPlayer) { this.ringEffect(u.x, u.z, 3.4, 0xffdc78, .9); this.floatText(u.x, 4.5, u.z, '升级！', '#ffe08a', 24); }
    }
  }

  buffsOnWarrior(u, hit) {
    if (u.heroId !== 'warrior' || !hit) return;
    u.buffs.war = Math.min(3, u.buffs.war + 1); u.buffs.warTime = 5;
  }

  castPlayerSkill(index, tx, tz) {
    const p = this.player;
    if (this.ended || this.disposed || !p) return false;
    if (this.aimState && this.aimState.index === index) this.cancelAim();
    const sk = p.hero.skills[index];
    if (!sk) { this.notifyCastFailure(index, '技能不存在'); return false; }
    const chk = this.canCastSkill(p, index);
    if (!chk.ok) { this.notifyCastFailure(index, chk.reason); return false; }
    if (!Number.isFinite(tx) || !Number.isFinite(tz)) {
      tx = this.cursorWorld.x; tz = this.cursorWorld.z;
    }
    if (!Number.isFinite(tx) || !Number.isFinite(tz) || Math.hypot(tx - p.x, tz - p.z) < .2) {
      tx = p.x + Math.sin(p.facing) * Math.max(4, sk.range || sk.radius || 4);
      tz = p.z + Math.cos(p.facing) * Math.max(4, sk.range || sk.radius || 4);
    }
    let clamped = false;
    if (sk.range > 0) {
      const dx = tx - p.x, dz = tz - p.z, dist = Math.hypot(dx, dz);
      if (dist > sk.range + .25) {
        tx = p.x + dx / dist * sk.range; tz = p.z + dz / dist * sk.range;
        clamped = true;
      }
    }
    const ok = this.castHeroSkill(p, index, tx, tz);
    if (!ok) this.notifyCastFailure(index, '当前状态无法施放');
    else if (clamped) this.notifyCastFailure(index, `目标超出施法距离（${Math.round(sk.range)}m）· 已裁剪至射程边缘`, true);
    return ok;
  }

  castHeroSkill(u, index, tx, tz) {
    const sk = u.hero.skills[index];
    if (!sk || !u.alive || u.cds[index] > 0 || u.mana < sk.mana || u.buffs.stun > 0) return false;
    if (!Number.isFinite(tx)) tx = u.x + Math.sin(u.facing) * (sk.range || 4);
    if (!Number.isFinite(tz)) tz = u.z + Math.cos(u.facing) * (sk.range || 4);
    if (u.dash && sk.type !== 'wave' && sk.type !== 'orbs') return false;
    u.recalling = 0;
    u.mana -= sk.mana;
    const cdr = u.cdr || 0;
    u.cds[index] = sk.cd * (1 - cdr / 100);
    u.skillAnim = 1;
    u.combatTimer = 3;
    let dx = tx - u.x, dz = tz - u.z, dist = Math.hypot(dx, dz);
    if (dist < .01) { dx = Math.sin(u.facing); dz = Math.cos(u.facing); dist = 1; }
    dx /= dist; dz /= dist;
    const dirAngle = Math.atan2(dx, dz);
    u.facing = dirAngle;
    if (sk.range > 0 && dist > sk.range) { tx = u.x + dx * sk.range; tz = u.z + dz * sk.range; }
    else if (!sk.range || sk.range === 0) { tx = u.x; tz = u.z; }

    this.buffsOnWarrior(u, false);
    const dmg = skillDamage(u, sk);
    const col = u.hero.colors.accent;

    switch (sk.type) {
      case 'shockwave': {
        this.ringEffect(u.x, u.z, sk.radius, col, .85, true);
        this.burst(u.x, .4, u.z, col, 32, 8);
        this.sound.play('heavy');
        for (const e of this.queryUnits(u.x, u.z, sk.radius, e => this.isHostile(u, e) && e.kind !== 'tower' && e.kind !== 'crystal')) {
          this.dealDamage(e, dmg, u, { skill: true }); this.applySkillEffects(e, u, sk);
        }
        this.shake = Math.max(this.shake, .35);
        break;
      }
      case 'shield': {
        u.buffs.shield = (u.buffs.shield || 0) + sk.shield + u.maxHp * .12 + u.power * .5;
        u.buffs.shieldTime = 5;
        u.buffs.armor = 45; u.buffs.armorTime = 4.5; u.lastArmorBuff = true;
        u.buffs.dr = .16; u.buffs.drTime = 3;
        this.ringEffect(u.x, u.z, sk.radius, col, .8, true);
        this.burst(u.x, 1.8, u.z, col, 26, 6);
        for (const e of this.queryUnits(u.x, u.z, sk.radius, e => this.isHostile(u, e) && e.kind !== 'tower' && e.kind !== 'crystal')) {
          this.dealDamage(e, dmg, u, { skill: true }); this.knockback(e, u.x, u.z, 2.3);
        }
        this.sound.play('skill');
        break;
      }
      case 'charge': {
        this.startDash(u, u.x, u.z, tx, tz, .3, sk.range + 3, sk.radius, dmg, sk, 2.2, false);
        this.sound.play('heavy');
        break;
      }
      case 'wave': {
        this.spawnProjectile({ x: u.x + dx, z: u.z + dz, y: 1.4, vx: dx * 19, vz: dz * 19, team: u.team, owner: u, damage: dmg, color: col, radius: sk.radius, life: sk.range / 19, pierce: true, skill: sk, meshType: 'wave', size: 1.55 });
        this.slashEffect(u, { x: u.x + dx * 3, z: u.z + dz * 3, radius: 0 }, col, 2.4);
        this.sound.play('skill');
        break;
      }
      case 'dashStrike': {
        this.startDash(u, u.x, u.z, tx, tz, .22, Math.max(sk.range, Math.hypot(tx - u.x, tz - u.z)), sk.radius, dmg, sk, 0, true);
        this.sound.play('skill');
        break;
      }
      case 'spin': {
        u.spinTime = sk.duration; u.spinTick = 0; u.buffs.dr = .2; u.buffs.drTime = sk.duration;
        this.ringEffect(u.x, u.z, sk.radius, col, .55, false);
        this.sound.play('skill');
        break;
      }
      case 'fan': {
        for (let i = -2; i <= 2; i++) {
          const a = dirAngle + i * .13;
          this.spawnProjectile({ x: u.x, z: u.z, y: 1.7, vx: Math.sin(a) * 23, vz: Math.cos(a) * 23, team: u.team, owner: u, damage: dmg * .52, color: col, radius: sk.radius, life: sk.range / 23, pierce: false, skill: sk, meshType: 'knife', size: 1 });
        }
        this.sound.play('arrow');
        break;
      }
      case 'blink': {
        this.burst(u.x, 1.5, u.z, col, 20, 5);
        u.x = tx; u.z = tz; this.resolveCollisions(u);
        u.buffs.stealth = 2.1; u.buffs.empowered = 1;
        this.burst(u.x, 1.5, u.z, col, 20, 5);
        this.ringEffect(u.x, u.z, 2.5, col, .55, false);
        this.sound.play('skill');
        break;
      }
      case 'execute': {
        const candidates = this.queryUnits(u.x, u.z, sk.range + sk.radius, e => this.canTarget(u, e) && e.kind !== 'tower' && e.kind !== 'crystal').sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp);
        const center = candidates[0] ? { x: candidates[0].x, z: candidates[0].z } : { x: tx, z: tz };
        this.burst(u.x, 1.5, u.z, col, 16, 5);
        u.x = center.x; u.z = center.z; this.resolveCollisions(u);
        for (const e of this.queryUnits(center.x, center.z, sk.radius, e => this.isHostile(u, e) && e.kind !== 'tower' && e.kind !== 'crystal')) {
          const missing = 1 - e.hp / e.maxHp;
          const bonus = 1 + (missing > .4 ? (missing - .4) * 1.8 : 0);
          this.dealDamage(e, dmg * bonus, u, { skill: true });
          for (let s = 0; s < 4; s++) this.beamBetween(e.x + (Math.random() - .5) * 2, 1.4 + Math.random() * 2, e.z + (Math.random() - .5) * 2, e.x + (Math.random() - .5) * 2, 1.4 + Math.random() * 2, e.z + (Math.random() - .5) * 2, col, .28);
        }
        this.ringEffect(center.x, center.z, sk.radius, col, .6, true);
        this.shake = .35; this.sound.play('heavy');
        break;
      }
      case 'orbs': {
        const targets = this.queryUnits(u.x, u.z, sk.range, e => this.canTarget(u, e) && e.kind !== 'tower' && e.kind !== 'crystal').sort((a, b) => Math.hypot(a.x - u.x, a.z - u.z) - Math.hypot(b.x - u.x, b.z - u.z));
        for (let i = 0; i < 3; i++) {
          const a = dirAngle + (i - 1) * .34;
          this.spawnProjectile({ x: u.x, z: u.z, y: 2.1 + i * .25, vx: Math.sin(a) * 20, vz: Math.cos(a) * 20, target: targets[i % Math.max(1, targets.length)] || null, homing: !!targets.length, retarget: true, team: u.team, owner: u, damage: dmg, color: col, radius: sk.radius, life: 2.6, skill: sk, meshType: 'orb', size: 1.1 });
        }
        this.sound.play('skill');
        break;
      }
      case 'gravity': {
        this.createZone({ x: tx, z: tz, radius: sk.radius, team: u.team, owner: u, type: 'gravity', duration: sk.duration, tickInterval: .5, damage: dmg, skill: sk, color: col });
        this.sound.play('skill');
        break;
      }
      case 'meteor': {
        this.createZone({ x: tx, z: tz, radius: sk.radius, team: u.team, owner: u, type: 'meteor', duration: .7, delay: sk.delay, tickInterval: .5, damage: dmg, skill: sk, color: col });
        this.sound.play('skill');
        break;
      }
      case 'arrow': {
        this.spawnProjectile({ x: u.x + dx, z: u.z + dz, y: 1.65, vx: dx * 31, vz: dz * 31, team: u.team, owner: u, damage: dmg, color: col, radius: sk.radius, life: sk.range / 31, pierce: true, skill: sk, meshType: 'arrow', size: 1.5 });
        this.sound.play('arrow');
        break;
      }
      case 'windStep': {
        u.buffs.slow = 0; u.buffs.slowTime = 0; u.buffs.root = Math.min(.2, u.buffs.root);
        u.buffs.haste = .55; u.buffs.hasteTime = 4; u.buffs.asBuff = .45; u.buffs.asTime = 4;
        this.ringEffect(u.x, u.z, 3, col, .6, false); this.burst(u.x, 1.5, u.z, col, 18, 4);
        this.sound.play('skill');
        break;
      }
      case 'arrowRain': {
        this.createZone({ x: tx, z: tz, radius: sk.radius, team: u.team, owner: u, type: 'arrowRain', duration: sk.duration, tickInterval: .45, damage: dmg, skill: sk, slow: .3, color: col });
        this.sound.play('skill');
        break;
      }
      case 'vine': {
        for (const e of this.queryUnits(tx, tz, sk.radius, e => this.isHostile(u, e) && e.kind !== 'tower' && e.kind !== 'crystal')) {
          this.dealDamage(e, dmg, u, { skill: true }); this.applySkillEffects(e, u, sk);
        }
        this.createZone({ x: tx, z: tz, radius: sk.radius, team: u.team, owner: u, type: 'visual', duration: 1.8, tickInterval: 99, damage: 0, skill: sk, color: 0x67ff9a });
        this.burst(tx, .4, tz, 0x67ff9a, 24, 4);
        this.sound.play('skill');
        break;
      }
      case 'heal': {
        for (const a of this.heroes) if (a.alive && a.team === u.team && Math.hypot(a.x - u.x, a.z - u.z) <= sk.radius) {
          this.healUnit(a, sk.power + u.power * 1.15 + a.maxHp * .08 + u.level * 12);
          a.buffs.haste = .3; a.buffs.hasteTime = 3;
          this.ringEffect(a.x, a.z, 1.7, col, .6, false);
        }
        this.ringEffect(u.x, u.z, sk.radius, col, .45, false); this.burst(u.x, 1, u.z, col, 30, 6);
        this.sound.play('heal');
        break;
      }
      case 'sanctuary': {
        this.createZone({ x: tx, z: tz, radius: sk.radius, team: u.team, owner: u, type: 'sanctuary', duration: sk.duration, tickInterval: .6, damage: dmg, heal: u.power * .35 + 38 + u.level * 5, skill: sk, color: col });
        this.sound.play('heal');
        break;
      }
    }

    if (u.heroId === 'warrior') { u.buffs.war = Math.min(3, u.buffs.war + 1); u.buffs.warTime = 5; }
    if (u.heroId === 'mage') {
      u.buffCastCount++;
      if (u.buffCastCount >= 3) {
        u.buffCastCount = 0;
        u.cds = u.cds.map(cd => cd * .82);
        u.mana = Math.min(u.maxMana, u.mana + u.maxMana * .1);
        this.ringEffect(u.x, u.z, 2.3, 0x8cf6ff, .5, false);
      }
    }
    return true;
  }

  applySkillEffects(e, u, sk) {
    if (!e.alive || e.kind === 'tower' || e.kind === 'crystal') return;
    if (sk.slow) { e.buffs.slow = Math.max(e.buffs.slow, sk.slow); e.buffs.slowTime = Math.max(e.buffs.slowTime, 2.2); }
    if (sk.stun) e.buffs.stun = Math.max(e.buffs.stun, sk.stun);
    if (sk.root) e.buffs.root = Math.max(e.buffs.root, sk.root);
  }

  startDash(u, sx, sz, tx, tz, duration, maxDistance, radius, damage, skill, knockback = 0, haste = false) {
    let dx = tx - sx, dz = tz - sz, d = Math.hypot(dx, dz);
    if (d < .1) { dx = Math.sin(u.facing); dz = Math.cos(u.facing); d = 1; }
    const dist = Math.min(maxDistance, Math.max(d, maxDistance * .65));
    dx /= d; dz /= d;
    u.dash = { sx, sz, tx: sx + dx * dist, tz: sz + dz * dist, time: 0, duration, radius, damage, skill, hitSet: new Set(), knockback, haste };
    u.facing = Math.atan2(dx, dz);
  }

  castFlash() {
    const p = this.player;
    if (!p?.alive || p.summoner.flash > 0 || p.buffs.stun > 0) return;
    let dx = this.cursorWorld.x - p.x, dz = this.cursorWorld.z - p.z, d = Math.hypot(dx, dz);
    if (d < .2) { dx = Math.sin(p.facing); dz = Math.cos(p.facing); d = 1; }
    dx /= d; dz /= d;
    this.burst(p.x, 1.5, p.z, 0xffe49a, 22, 6);
    const dist = Math.min(9, Math.max(3, Math.hypot(this.cursorWorld.x - p.x, this.cursorWorld.z - p.z)));
    p.x += dx * dist; p.z += dz * dist; this.resolveCollisions(p);
    p.summoner.flash = p.summonerMax.flash;
    p.recalling = 0; this.moveTarget = null;
    this.burst(p.x, 1.5, p.z, 0xffe49a, 24, 6); this.ringEffect(p.x, p.z, 2.4, 0xffe49a, .6, false);
    this.sound.play('skill');
  }

  castHealSummoner() {
    if (this.player?.alive) this.useHealSummoner(this.player);
  }

  useHealSummoner(u) {
    if (u.summoner.heal > 0 || !u.alive) return false;
    u.summoner.heal = u.summonerMax.heal;
    for (const a of this.heroes) if (a.alive && a.team === u.team && Math.hypot(a.x - u.x, a.z - u.z) < 7.5) {
      this.healUnit(a, a.maxHp * .22); a.buffs.haste = .25; a.buffs.hasteTime = 2;
    }
    this.ringEffect(u.x, u.z, 5, 0x6dffb3, .7, true); this.sound.play('heal');
    return true;
  }

  startRecall() {
    const p = this.player;
    if (!p?.alive || p.recalling > 0) return;
    if (Math.hypot(p.x - FOUNTAINS[p.team].x, p.z - FOUNTAINS[p.team].y) < 9) return;
    p.recalling = .01; p.moveTarget = null; this.moveTarget = null; this.attackTarget = null;
    document.getElementById('recall-bar').classList.remove('hidden');
  }

  spawnProjectile(opts) {
    const group = new THREE.Group();
    const mat = this.getFxMaterial(opts.color || 0x66eeff);
    let core;
    if (opts.meshType === 'wave') {
      const g = new THREE.TorusGeometry(1.15, .14, 6, 24, Math.PI);
      core = new THREE.Mesh(g, mat); core.rotation.x = Math.PI / 2; core.scale.setScalar(opts.size || 1);
      group.add(core);
    } else if (opts.meshType === 'arrow' || opts.meshType === 'knife') {
      const g = new THREE.CylinderGeometry(.06, .06, opts.meshType === 'arrow' ? 1.5 : .85, 6);
      g.rotateX(Math.PI / 2);
      core = new THREE.Mesh(g, mat); core.scale.setScalar(opts.size || 1); group.add(core);
      const tip = new THREE.Mesh(this.geoCache.octa, this.getFxMaterial(0xffffff));
      tip.userData.sharedGeo = true; tip.scale.set(.16, .16, .3); tip.position.z = .7; group.add(tip);
    } else {
      core = new THREE.Mesh(this.geoCache.sphere, mat);
      core.userData.sharedGeo = true;
      core.scale.setScalar((opts.size || 1) * (opts.radius || .35) * .62);
      group.add(core);
      const halo = new THREE.Mesh(this.geoCache.sphere, new THREE.MeshBasicMaterial({ color: opts.color || 0xffffff, transparent: true, opacity: .23, depthWrite: false }));
      halo.scale.setScalar((opts.size || 1) * (opts.radius || .35) * 1.15);
      halo.userData.ownMaterial = true;
      group.add(halo);
    }
    const angle = opts.vx != null ? Math.atan2(opts.vx, opts.vz) : opts.target ? Math.atan2(opts.target.x - opts.x, opts.target.z - opts.z) : 0;
    group.position.set(opts.x, opts.y || 1.6, opts.z); group.rotation.y = angle;
    this.scene.add(group);
    this.projectiles.push({
      x: opts.x, z: opts.z, y: opts.y || 1.6, vx: opts.vx || 0, vz: opts.vz || 0, target: opts.target || null,
      homing: !!opts.homing, retarget: !!opts.retarget, team: opts.team, owner: opts.owner, damage: opts.damage,
      radius: opts.radius || .5, life: opts.life || 2.5, color: opts.color || 0xffffff, pierce: !!opts.pierce,
      skill: opts.skill || null, meshType: opts.meshType || 'orb', mesh: group, hitIds: new Set(), trailTimer: 0
    });
  }

  updateProjectiles(dt) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      if (p.homing) {
        const viewer = p.owner && p.owner.alive ? p.owner : { team: p.team, kind: 'minion', x: p.x, z: p.z };
        if (p.target && (!p.target.alive || !this.isUnitVisibleTo(viewer, p.target))) {
          p.target = null;
          if (p.retarget) p.target = this.queryUnits(p.x, p.z, 12, e => this.isHostile(viewer, e) && this.isUnitVisibleTo(viewer, e) && e.kind !== 'tower' && e.kind !== 'crystal' && !p.hitIds.has(e.id)).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0] || null;
          if (!p.target) p.life = 0;
        }
        if (p.target?.alive && p.life > 0) {
          const dx = p.target.x - p.x, dz = p.target.z - p.z, d = Math.hypot(dx, dz) || 1;
          const speed = Math.max(18, Math.hypot(p.vx, p.vz) || 24);
          p.vx = dx / d * speed; p.vz = dz / d * speed;
          p.mesh.rotation.y = Math.atan2(dx, dz);
        }
      }
      p.x += p.vx * dt; p.z += p.vz * dt;
      p.mesh.position.set(p.x, p.y + Math.sin(this.time * 14) * .04, p.z);
      p.trailTimer -= dt;
      if (p.trailTimer <= 0 && (p.skill || p.homing)) {
        p.trailTimer = .045;
        this.burst(p.x, p.y, p.z, p.color, 1, .4, .28);
      }

      let remove = p.life <= 0;
      if (!remove && p.target && p.homing) {
        if (this.isUnitVisibleTo({ team: p.team, kind: p.owner?.kind || 'minion', x: p.x, z: p.z }, p.target) && Math.hypot(p.target.x - p.x, p.target.z - p.z) <= p.target.radius + p.radius + .25) {
          this.projectileHit(p, p.target);
          if (!p.pierce) remove = true;
        }
      } else if (!remove && !p.homing) {
        for (const u of this.units) {
          if (!u.alive || u.team === p.team || u.team === 2 && p.team !== 0 && p.team !== 1 || p.hitIds.has(u.id)) continue;
          if (u.team === 2 && p.owner?.kind !== 'hero') continue;
          if (u.kind === 'tower' || u.kind === 'crystal') continue;
          if (!this.isHostile(p.owner || p, u)) continue;
          if (Math.hypot(u.x - p.x, u.z - p.z) <= u.radius + p.radius) {
            this.projectileHit(p, u);
            if (!p.pierce) { remove = true; break; }
          }
        }
      }
      if (remove) {
        p.mesh.traverse(o => { if (o.geometry && !o.userData.sharedGeo) o.geometry.dispose(); if (o.userData.ownMaterial) o.material.dispose(); });
        this.scene.remove(p.mesh);
        this.projectiles.splice(i, 1);
      }
    }
  }

  projectileHit(p, target) {
    p.hitIds.add(target.id);
    this.dealDamage(target, p.damage, p.owner, { skill: !!p.skill, basic: !p.skill });
    if (p.skill) this.applySkillEffects(target, p.owner, p.skill);
    this.burst(p.x, p.y, p.z, p.color, 5, 3, .35);
  }

  createZone(opts) {
    const g = new THREE.Group();
    const fillMat = new THREE.MeshBasicMaterial({ color: opts.color, transparent: true, opacity: .16, side: THREE.DoubleSide, depthWrite: false });
    const ringMat = new THREE.MeshBasicMaterial({ color: opts.color, transparent: true, opacity: .8, side: THREE.DoubleSide, depthWrite: false });
    const circle = new THREE.Mesh(new THREE.CircleGeometry(opts.radius, 48), fillMat);
    circle.rotation.x = -Math.PI / 2; circle.position.y = .08; g.add(circle);
    const border = new THREE.Mesh(new THREE.RingGeometry(opts.radius - .14, opts.radius, 64), ringMat);
    border.rotation.x = -Math.PI / 2; border.position.y = .1; g.add(border);
    const inner = new THREE.Mesh(new THREE.RingGeometry(opts.radius * .55, opts.radius * .58, 8), ringMat);
    inner.rotation.x = -Math.PI / 2; inner.rotation.z = Math.PI / 8; inner.position.y = .11; g.add(inner);
    g.position.set(opts.x, 0, opts.z); this.scene.add(g);
    const z = { ...opts, group: g, inner, fillMat, ringMat, age: 0, activeTime: 0, tickTimer: 0, initialDelay: opts.delay || 0, meteorMesh: null };
    if (z.type === 'meteor') {
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(opts.radius * .36, 0), new THREE.MeshStandardMaterial({ color: 0x3b2956, emissive: opts.color, emissiveIntensity: .85, roughness: .55 }));
      rock.position.set(opts.x, 28, opts.z - 6); rock.castShadow = true; this.scene.add(rock); z.meteorMesh = rock;
    }
    this.zones.push(z);
    return z;
  }

  updateZones(dt) {
    for (let i = this.zones.length - 1; i >= 0; i--) {
      const z = this.zones[i];
      z.age += dt;
      z.inner.rotation.z += dt * (z.type === 'gravity' ? 3.2 : 1.1);
      let remove = false;
      if (z.delay > 0) {
        z.delay -= dt;
        const t = Math.max(0, z.delay / z.initialDelay);
        if (z.meteorMesh) { z.meteorMesh.position.set(z.x + t * 5, z.initialDelay ? (1 - t) * 28 : 0, z.z - t * 6); z.meteorMesh.rotation.x += dt * 4; }
        z.fillMat.opacity = .12 + (1 - t) * .22;
        if (z.delay <= 0) {
          if (z.meteorMesh) { this.scene.remove(z.meteorMesh); z.meteorMesh.geometry.dispose(); z.meteorMesh.material.dispose(); z.meteorMesh = null; }
          this.zoneImpact(z);
        }
      } else {
        z.activeTime += dt;
        z.tickTimer -= dt;
        z.fillMat.opacity = .13 + Math.sin(z.age * 5) * .04;
        if (z.type === 'gravity') {
          for (const e of this.queryUnits(z.x, z.z, z.radius, e => e.team !== z.team && e.kind !== 'tower' && e.kind !== 'crystal' && e.team !== 2)) {
            const dx = z.x - e.x, dz = z.z - e.z, d = Math.hypot(dx, dz) || 1;
            e.x += dx / d * dt * 3.1; e.z += dz / d * dt * 3.1;
          }
        }
        if (z.tickTimer <= 0 && z.type !== 'visual') {
          z.tickTimer = z.tickInterval;
          this.zoneTick(z);
        }
        if (z.activeTime >= z.duration) remove = true;
      }
      if (remove) {
        z.group.traverse(o => { if (o.geometry) o.geometry.dispose(); });
        z.fillMat.dispose(); z.ringMat.dispose();
        this.scene.remove(z.group);
        this.zones.splice(i, 1);
      }
    }
  }

  zoneImpact(z) {
    this.ringEffect(z.x, z.z, z.radius * 1.2, z.color, 1, true);
    this.burst(z.x, 1, z.z, z.color, 65, 12, 1.1);
    this.burst(z.x, 2, z.z, 0xffc866, 30, 9, .8);
    this.shake = Math.max(this.shake, .6);
    this.sound.play('heavy');
    for (const e of this.queryUnits(z.x, z.z, z.radius, e => this.isHostile(z.owner, e) && e.kind !== 'tower' && e.kind !== 'crystal')) {
      this.dealDamage(e, z.damage, z.owner, { skill: true });
      e.buffs.slow = Math.max(e.buffs.slow, .35); e.buffs.slowTime = 2;
    }
  }

  zoneTick(z) {
    if (z.type === 'gravity') {
      for (const e of this.queryUnits(z.x, z.z, z.radius, e => e.team !== z.team && e.kind !== 'tower' && e.kind !== 'crystal' && e.team !== 2)) this.dealDamage(e, z.damage, z.owner, { skill: true });
      this.burst(z.x, .5, z.z, z.color, 7, 3, .5);
    } else if (z.type === 'arrowRain') {
      for (const e of this.queryUnits(z.x, z.z, z.radius, e => this.isHostile(z.owner, e) && e.kind !== 'tower' && e.kind !== 'crystal')) {
        this.dealDamage(e, z.damage, z.owner, { skill: true });
        e.buffs.slow = Math.max(e.buffs.slow, z.slow); e.buffs.slowTime = 1;
      }
      for (let k = 0; k < 9; k++) {
        const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * z.radius;
        const x = z.x + Math.cos(a) * r, zz = z.z + Math.sin(a) * r;
        this.beamBetween(x + .4, 10, zz - .4, x, .1, zz, z.color, .22);
      }
    } else if (z.type === 'sanctuary') {
      for (const h of this.heroes) {
        if (!h.alive || Math.hypot(h.x - z.x, h.z - z.z) > z.radius) continue;
        if (h.team === z.team) { this.healUnit(h, z.heal); h.buffs.shield = Math.max(h.buffs.shield, 22 + z.owner.level * 5); h.buffs.shieldTime = 2; }
        else this.dealDamage(h, z.damage, z.owner, { skill: true });
      }
      for (const m of this.units) if (m.alive && m.kind === 'minion' && m.team !== z.team && Math.hypot(m.x - z.x, m.z - z.z) < z.radius) this.dealDamage(m, z.damage, z.owner, { skill: true });
      this.burst(z.x + (Math.random() - .5) * 4, .3, z.z + (Math.random() - .5) * 4, z.color, 5, 2.5, .6);
    }
  }

  burst(x, y, z, color, count = 10, speed = 4, life = .65) {
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(this.geoCache.octa, this.getFxMaterial(color));
      m.userData.sharedGeo = true;
      const s = .06 + Math.random() * .13;
      m.scale.setScalar(s);
      m.position.set(x, y, z);
      this.scene.add(m);
      const a = Math.random() * Math.PI * 2, v = (.25 + Math.random() * .75) * speed;
      this.particles.push({ mesh: m, vx: Math.cos(a) * v, vy: 1 + Math.random() * speed * .75, vz: Math.sin(a) * v, life: life * (.65 + Math.random() * .6), maxLife: life, gravity: 9, size: s });
    }
  }

  ringEffect(x, z, radius, color, life = .7, filled = false) {
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .85, side: THREE.DoubleSide, depthWrite: false });
    const g = new THREE.RingGeometry(radius * .82, radius, 64);
    const m = new THREE.Mesh(g, mat);
    m.rotation.x = -Math.PI / 2; m.position.set(x, .16, z); m.scale.setScalar(.25);
    this.scene.add(m);
    this.rings.push({ mesh: m, mat, life, maxLife: life, targetScale: 1 });
    if (filled) {
      const dmat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .16, side: THREE.DoubleSide, depthWrite: false });
      const dm = new THREE.Mesh(new THREE.CircleGeometry(radius * .94, 48), dmat);
      dm.rotation.x = -Math.PI / 2; dm.position.set(x, .12, z); this.scene.add(dm);
      this.rings.push({ mesh: dm, mat: dmat, life: life * .7, maxLife: life * .7, targetScale: 1, staticScale: true });
    }
  }

  beamBetween(x1, y1, z1, x2, y2, z2, color, life = .2) {
    const a = new THREE.Vector3(x1, y1, z1), b = new THREE.Vector3(x2, y2, z2);
    const len = a.distanceTo(b);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, len, 5), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .9 }));
    m.position.copy(a).add(b).multiplyScalar(.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    this.scene.add(m);
    this.beams.push({ mesh: m, life, maxLife: life });
  }

  slashEffect(u, target, color, size = 1) {
    const a = new THREE.Vector3(u.x, 1.5, u.z), b = new THREE.Vector3(target.x, 1.2, target.z);
    this.beamBetween(u.x, 1.6, u.z, target.x, 1.4, target.z, color, .16);
    this.ringEffect(target.x, target.z, Math.max(.8, target.radius * .8) * size, color, .24, false);
    this.burst(target.x, 1.3, target.z, color, 5, 3.5, .35);
    void a; void b;
  }

  updateEffects(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i]; p.life -= dt;
      p.vy -= p.gravity * dt;
      p.mesh.position.x += p.vx * dt; p.mesh.position.y = Math.max(.06, p.mesh.position.y + p.vy * dt); p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += dt * 5; p.mesh.rotation.z += dt * 4;
      p.mesh.scale.setScalar(Math.max(.01, p.size * (p.life / p.maxLife)));
      if (p.life <= 0) { this.scene.remove(p.mesh); this.particles.splice(i, 1); }
    }
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i]; r.life -= dt;
      const t = 1 - r.life / r.maxLife;
      r.mesh.scale.setScalar(r.staticScale ? 1 : .25 + t * r.targetScale);
      r.mat.opacity = Math.max(0, (r.life / r.maxLife) * (r.staticScale ? .18 : .85));
      if (r.life <= 0) { this.scene.remove(r.mesh); r.mesh.geometry.dispose(); r.mat.dispose(); this.rings.splice(i, 1); }
    }
    for (let i = this.beams.length - 1; i >= 0; i--) {
      const b = this.beams[i]; b.life -= dt;
      b.mesh.material.opacity = Math.max(0, b.life / b.maxLife);
      if (b.life <= 0) { this.scene.remove(b.mesh); b.mesh.geometry.dispose(); b.mesh.material.dispose(); this.beams.splice(i, 1); }
    }
    for (let i = this.floatTexts.length - 1; i >= 0; i--) {
      const f = this.floatTexts[i]; f.age += dt;
      if (f.age >= f.life) { f.el.remove(); this.floatTexts.splice(i, 1); continue; }
      const v = new THREE.Vector3(f.x, f.y + f.age * 2.1, f.z).project(this.camera);
      if (v.z > 1) { f.el.style.display = 'none'; continue; }
      f.el.style.display = '';
      f.el.style.left = `${(v.x * .5 + .5) * window.innerWidth}px`;
      f.el.style.top = `${(-v.y * .5 + .5) * window.innerHeight}px`;
      f.el.style.opacity = `${Math.min(1, (f.life - f.age) * 2.2)}`;
    }
  }

  floatText(x, y, z, text, color, size = 18) {
    if (this.floatTexts.length > 75) return;
    const el = document.createElement('div');
    el.className = 'float-text'; el.textContent = text;
    el.style.color = color; el.style.fontSize = `${size}px`;
    this.damageLayer.appendChild(el);
    this.floatTexts.push({ el, x, y, z, age: 0, life: .85 });
  }

  updateHealthBars() {
    for (const u of this.units) {
      if (!u.bar) continue;
      const near = Math.hypot(u.x - this.cameraFocus.x, u.z - this.cameraFocus.z) < (u.kind === 'tower' || u.kind === 'crystal' ? 55 : 43);
      u.bar.visible = u.alive && near && !u.hiddenFromView && !this.isHiddenFromPlayer(u);
      if (!u.bar.visible) continue;
      u.bar.position.set(u.x, (u.barHeight || 3.5) - (u.deathSink || 0), u.z);
      const ratio = u.hp / u.maxHp;
      if (u.barDirty || Math.abs(ratio - u.lastHpShown) > .005) {
        drawHealthBar(u.bar, ratio, u.buffs?.shield ? Math.min(1, u.buffs.shield / u.maxHp) : 0, u.bar.userData.name, u.kind === 'hero' ? u.level : 0);
        u.barDirty = false; u.lastHpShown = ratio;
      }
    }
  }

  updateTargetIndicator() {
    const e = this.hoveredEnemy?.alive && this.canTarget(this.player, this.hoveredEnemy) ? this.hoveredEnemy : null;
    const el = document.getElementById('target-banner');
    if (e && !this.ended && !this.aimState) {
      this.hoverRing.visible = true;
      this.hoverRing.position.set(e.x, .17, e.z);
      const r = e.radius + .65; this.hoverRing.scale.set(r, r, 1);
      if (e.kind !== 'minion' || e === this.attackTarget) {
        el.textContent = `${e.name}  ${Math.ceil(e.hp)} / ${e.maxHp}`;
        el.classList.remove('hidden');
      } else el.classList.add('hidden');
    } else {
      this.hoverRing.visible = false; el.classList.add('hidden');
    }
    this.updateAimPreview();
  }

  updateCamera(dt) {
    const p = this.player;
    if (this.cameraLock && p) this.cameraFocus.lerp(new THREE.Vector3(p.x, 0, p.z), Math.min(1, dt * 7));
    this.shake = Math.max(0, this.shake - dt * 1.8);
    const sx = (Math.random() - .5) * this.shake, sz = (Math.random() - .5) * this.shake;
    const h = this.camHeight;
    this.camera.position.set(this.cameraFocus.x + sx, h, this.cameraFocus.z + h * .78 + sz);
    this.camera.lookAt(this.cameraFocus.x, 0, this.cameraFocus.z - 2.5);
    this.sun.position.set(this.cameraFocus.x + 24, 48, this.cameraFocus.z + 20);
    this.sun.target.position.set(this.cameraFocus.x, 0, this.cameraFocus.z);
  }

  updateCameraButton() {
    document.getElementById('camera-lock-btn').textContent = this.cameraLock ? '视角跟随' : '自由视角';
  }

  setupBattleHUD() {
    const p = this.player, h = p.hero;
    const hex = '#' + h.colors.accent.toString(16).padStart(6, '0');
    document.getElementById('game-mode-label').textContent = this.teamSize === 5 ? '经典 5V5' : '极速 3V3';
    const portrait = document.getElementById('hud-portrait');
    portrait.textContent = h.name.slice(0, 1);
    portrait.style.background = `radial-gradient(circle at 35% 28%, ${hex}, ${'#' + h.colors.primary.toString(16).padStart(6, '0')} 78%)`;
    const buttons = document.querySelectorAll('.skill-btn.main-skill');
    buttons.forEach((btn, i) => {
      const sk = h.skills[i];
      btn.querySelector('.skill-glyph').textContent = sk.icon;
      btn.querySelector('small').textContent = sk.name.slice(0, 4);
      btn.dataset.tip = `${sk.key} · ${sk.name}（冷却 ${sk.cd}秒 / 法力 ${sk.mana}）\n${sk.desc}\n按住 ${sk.key} 瞄准，松开释放；右键或 Esc 取消。点击图标直接施放。`;
      btn.style.background = `radial-gradient(circle at 35% 25%, ${hex}bb, #13253b 80%)`;
    });
    document.querySelector('.skill-btn[data-action="flash"]').dataset.tip = 'D · 闪现：向鼠标方向瞬移一段距离（冷却 90 秒）';
    document.querySelector('.skill-btn[data-action="heal"]').dataset.tip = 'F · 治疗：恢复自身及周围友军 22% 最大生命并加速（冷却 75 秒）';
    document.querySelector('.skill-btn[data-action="recall"]').dataset.tip = 'B · 回城：引导 3.5 秒返回泉水并恢复状态，受击或移动会打断';
    document.getElementById('attack-btn').dataset.tip = '普攻：攻击距离内最近的敌人，或攻击当前选中的目标';
    this.renderQuickShop();
    this.updateHUD();
    this.drawMinimap();
    this.renderScoreRows();
  }

  updateHUD() {
    const p = this.player;
    if (!p) return;
    document.getElementById('blue-kills').textContent = this.kills[0];
    document.getElementById('red-kills').textContent = this.kills[1];
    const sec = Math.floor(this.time);
    document.getElementById('match-time').textContent = `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
    document.getElementById('gold-value').textContent = Math.floor(p.gold);
    document.getElementById('hud-level').textContent = p.level;
    document.getElementById('hud-hp-fill').style.width = `${Math.max(0, p.hp / p.maxHp * 100)}%`;
    document.getElementById('hud-mana-fill').style.width = `${Math.max(0, p.mana / p.maxMana * 100)}%`;
    document.getElementById('hud-hp-text').textContent = `${Math.max(0, Math.ceil(p.hp))} / ${p.maxHp}`;
    document.getElementById('hud-mana-text').textContent = `${Math.floor(p.mana)} / ${p.maxMana}`;

    const mainBtns = document.querySelectorAll('.skill-btn.main-skill');
    mainBtns.forEach((btn, i) => {
      const sk = p.hero.skills[i], cd = p.cds[i], total = sk.cd * (1 - (p.cdr || 0) / 100);
      const mask = btn.querySelector('.cd-mask'), text = btn.querySelector('.cd-text');
      mask.style.transform = `scaleY(${total > 0 ? Math.min(1, cd / total) : 0})`;
      text.style.display = cd > .08 ? 'grid' : 'none';
      text.textContent = cd >= 10 ? Math.ceil(cd) : cd > .08 ? cd.toFixed(1) : '';
      btn.classList.toggle('no-mana', p.mana < sk.mana);
      if (this.aimState?.index !== i) btn.style.boxShadow = '';
    });
    document.querySelectorAll('.skill-btn.summoner').forEach(btn => {
      const key = btn.dataset.action;
      if (key === 'recall') return;
      const cd = p.summoner[key], total = p.summonerMax[key];
      btn.querySelector('.cd-mask').style.transform = `scaleY(${Math.min(1, cd / total)})`;
      const text = btn.querySelector('.cd-text');
      text.style.display = cd > .1 ? 'grid' : 'none'; text.textContent = cd > 1 ? Math.ceil(cd) : '';
    });

    if (p.alive) {
      document.getElementById('respawn-overlay').classList.add('hidden');
      if (p.recalling <= 0) document.getElementById('recall-bar').classList.add('hidden');
    } else {
      document.getElementById('respawn-countdown').textContent = Math.max(0, Math.ceil(p.respawn));
      document.getElementById('recall-bar').classList.add('hidden');
    }

    const buffNames = [[p.inBush, '草丛隐匿'], [p.buffs.shieldTime > 0, `护盾 ${Math.round(p.buffs.shield)}`], [p.buffs.hasteTime > 0, '加速'], [p.buffs.asTime > 0, '攻速提升'], [p.buffs.stun > 0, '眩晕'], [p.buffs.root > 0, '定身'], [p.buffs.slowTime > 0, '减速'], [p.buffs.drTime > 0, `减伤 ${Math.round(p.buffs.dr * 100)}%`], [p.buffs.red > 0, `红 Buff ${Math.ceil(p.buffs.jungleBuffTime)}s`], [p.buffs.blue > 0, `蓝 Buff ${Math.ceil(p.buffs.jungleBuffTime)}s`], [p.items.some(i => i.id === 'guardian') && p.buffs.reviveCd <= 0, '复活甲就绪']];
    document.getElementById('buff-panel').innerHTML = buffNames.filter(b => b[0]).map(b => `<span class="buff-chip">${b[1]}</span>`).join('');
    document.getElementById('player-stats-mini').innerHTML = `攻击 <b>${Math.round(p.attack)}</b><br>法强 <b>${Math.round(p.power)}</b><br>防御 <b>${Math.round(p.armor)}</b><br>冷却 <b>${Math.round(p.cdr)}%</b>`;

    const fullBag = p.items.length >= 6;
    document.querySelectorAll('#quick-items [data-buy]').forEach(btn => {
      const item = ITEMS.find(i => i.id === btn.dataset.buy);
      btn.disabled = !item || p.gold < item.cost || fullBag;
    });
    const shop = document.getElementById('shop-modal');
    if (!shop.classList.contains('hidden')) {
      document.getElementById('shop-gold').textContent = Math.floor(p.gold);
      document.querySelectorAll('#shop-grid [data-shop-buy]').forEach(btn => {
        const item = ITEMS.find(i => i.id === btn.dataset.shopBuy);
        btn.disabled = !item || p.gold < item.cost || fullBag;
      });
      const itemSig = p.items.map(i => i.id).join(',');
      if (itemSig !== this.lastShopSignature) this.renderShop();
    }
  }

  renderQuickShop() {
    const p = this.player;
    const rec = RECOMMENDED[p.heroId] || [];
    const remaining = rec.filter(id => p.items.filter(x => x.id === id).length < rec.filter(x => x === id).length);
    const nextIds = [];
    const counts = {};
    for (const id of rec) {
      counts[id] = (counts[id] || 0) + 1;
      const owned = p.items.filter(i => i.id === id).length;
      if (owned < counts[id] && !nextIds.includes(id)) nextIds.push(id);
      if (nextIds.length >= 3) break;
    }
    void remaining;
    const display = nextIds.length ? nextIds : rec.slice(0, 3);
    document.getElementById('quick-items').innerHTML = display.map(id => {
      const item = ITEMS.find(x => x.id === id);
      return `<button class="quick-item" data-buy="${id}" style="--qc:${item.color}" title="${item.name}：${item.desc}" ${p.gold < item.cost || p.items.length >= 6 ? 'disabled' : ''}><span class="qi">${item.icon}</span><span style="font-size:9px">${item.name.slice(0, 4)}</span><small>◆ ${item.cost}</small></button>`;
    }).join('');
    document.querySelectorAll('#quick-items [data-buy]').forEach(btn => btn.addEventListener('click', () => this.buyItem(p, btn.dataset.buy)));
    this.renderOwnedItems();
  }

  renderOwnedItems() {
    const p = this.player;
    const slots = [...p.items.map(item => `<div class="owned-slot" style="border-color:${item.color};color:${item.color}" title="${item.name}">${item.icon}</div>`), ...Array(Math.max(0, 6 - p.items.length)).fill('<div class="owned-slot"></div>')].slice(0, 6);
    document.getElementById('owned-items').innerHTML = slots.join('');
  }

  toggleShop(force) {
    const modal = document.getElementById('shop-modal');
    const show = force === true ? true : modal.classList.contains('hidden');
    if (show && this.aimState) this.cancelAim();
    modal.classList.toggle('hidden', !show);
    if (show) { document.getElementById('score-modal').classList.add('hidden'); this.renderShop(); }
  }

  renderShop() {
    const p = this.player;
    this.lastShopSignature = p.items.map(i => i.id).join(',');
    document.getElementById('shop-gold').textContent = Math.floor(p.gold);
    document.getElementById('shop-grid').innerHTML = ITEMS.map(item => `<button class="shop-card" data-shop-buy="${item.id}" style="--qc:${item.color}" ${p.gold < item.cost || p.items.length >= 6 ? 'disabled' : ''}><span class="shop-card-icon">${item.icon}</span><span class="shop-card-info"><b>${item.name}<span>◆ ${item.cost}</span></b><p>${item.desc}</p></span></button>`).join('');
    document.querySelectorAll('[data-shop-buy]').forEach(btn => btn.addEventListener('click', () => this.buyItem(p, btn.dataset.shopBuy)));
    document.getElementById('shop-owned-items').innerHTML = p.items.map((it, idx) => `<button class="sell-slot" data-sell="${idx}" title="出售返还 ${Math.floor(it.cost * .7)} 金币">${it.icon} ${it.name}</button>`).join('') || '<small style="color:#6f879f">暂未购买装备</small>';
    document.querySelectorAll('[data-sell]').forEach(btn => btn.addEventListener('click', () => this.sellItem(Number(btn.dataset.sell))));
  }

  buyItem(u, itemId) {
    const item = ITEMS.find(i => i.id === itemId);
    if (!item || u.gold < item.cost || u.items.length >= 6) return false;
    u.gold -= item.cost;
    u.items.push({ ...item });
    this.recalcStats(u, true);
    if (u.isPlayer) { this.sound.play('buy'); this.renderQuickShop(); this.renderShop(); }
    return true;
  }

  aiBuyItem(u) {
    if (u.items.length >= 6) return;
    const rec = (RECOMMENDED[u.heroId] || []).filter(id => BUILD_POOLS[u.heroId]?.includes(id) !== false);
    const pool = BUILD_POOLS[u.heroId] || rec;
    const next = rec.find(id => {
      const desired = rec.filter(x => x === id).length;
      return u.items.filter(i => i.id === id).length < desired;
    });
    const id = next || pool.find(pid => pid !== 'boots' || !u.items.some(i => i.id === 'boots')) || pool[0];
    if (!id) return;
    if (u.items.length >= 4 && u.deaths >= 3 && !u.items.some(i => i.id === 'armor') && u.gold >= 1550) {
      if (this.buyItem(u, 'armor')) return;
    }
    this.buyItem(u, id);
  }

  sellItem(index) {
    const p = this.player;
    const it = p.items[index];
    if (!it) return;
    p.gold += Math.floor(it.cost * .7);
    p.items.splice(index, 1);
    this.recalcStats(p, true);
    this.sound.play('click'); this.renderShop(); this.renderQuickShop();
  }

  renderScoreRows() {
    const sorted = [...this.heroes].sort((a, b) => a.team - b.team || b.kills - a.kills || a.deaths - b.deaths);
    document.getElementById('score-rows').innerHTML = sorted.map(h => `<div class="score-line ${h.isPlayer ? 'me' : ''}"><span class="sname ${h.team === 0 ? 'ally' : 'enemy'}">${h.hero.name}${h.isPlayer ? '（你）' : ''}</span><span class="snums">${h.kills}/${h.deaths}/${h.assists}</span></div>`).join('');
    const modal = document.getElementById('score-modal');
    if (!modal.classList.contains('hidden')) {
      document.getElementById('score-table-full').innerHTML = `<div class="full-score-row head"><span>英雄</span><span>等级</span><span>K / D / A</span><span>补刀</span><span>装备</span></div>` + sorted.map(h => `<div class="full-score-row"><span style="color:${TEAM_CSS[h.team]}">${h.team === 0 ? '我方' : '敌方'} · ${h.hero.name}</span><span>${h.level}</span><span>${h.kills} / ${h.deaths} / ${h.assists}</span><span>${h.cs}</span><span>${h.items.map(i => i.icon).join(' ') || '—'}</span></div>`).join('');
    }
  }

  toggleScoreboard() {
    const m = document.getElementById('score-modal');
    m.classList.toggle('hidden');
    document.getElementById('shop-modal').classList.add('hidden');
    this.renderScoreRows();
  }

  drawMinimap() {
    const c = document.getElementById('minimap'), ctx = c.getContext('2d');
    const W = c.width, map = (x, z) => [(x + 78) / 156 * W, (z + 78) / 156 * W];
    ctx.fillStyle = '#163a32'; ctx.fillRect(0, 0, W, W);
    ctx.strokeStyle = '#287e94'; ctx.lineWidth = 13; ctx.beginPath(); ctx.moveTo(...map(-78, -78)); ctx.lineTo(...map(78, 78)); ctx.stroke();
    ctx.strokeStyle = '#666a54'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    for (const l of LANES) { ctx.beginPath(); l.points.forEach((p, i) => i ? ctx.lineTo(...map(p[0], p[1])) : ctx.moveTo(...map(p[0], p[1]))); ctx.stroke(); }
    for (const b of this.bushAreas) {
      const [bx, by] = map(b.x, b.z), br = Math.max(3, b.r / 156 * W);
      ctx.fillStyle = 'rgba(110, 235, 145, .2)'; ctx.strokeStyle = 'rgba(130, 245, 165, .36)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    for (let team = 0; team < 2; team++) {
      const [bx, by] = map(BASES[team].x, BASES[team].y);
      ctx.fillStyle = team === 0 ? 'rgba(56,217,255,.22)' : 'rgba(255,71,111,.22)';
      ctx.beginPath(); ctx.arc(bx, by, 20, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = TEAM_CSS[team]; ctx.lineWidth = 2; ctx.stroke();
    }
    for (const t of this.towers) {
      const [x, y] = map(t.x, t.z); ctx.fillStyle = t.alive ? TEAM_CSS[t.team] : '#3d4548';
      ctx.fillRect(x - 3.5, y - 3.5, 7, 7);
    }
    for (const cr of this.crystals) {
      const [x, y] = map(cr.x, cr.z); ctx.fillStyle = cr.alive ? TEAM_CSS[cr.team] : '#333';
      ctx.beginPath(); ctx.moveTo(x, y - 7); ctx.lineTo(x + 7, y); ctx.lineTo(x, y + 7); ctx.lineTo(x - 7, y); ctx.closePath(); ctx.fill();
    }
    for (const u of this.units) {
      if (!u.alive) continue;
      const [x, y] = map(u.x, u.z);
      if (u.kind === 'hero') {
        if (u.team !== this.player.team && (u.hiddenFromView || this.isHiddenFromPlayer(u))) continue;
        ctx.fillStyle = TEAM_CSS[u.team]; ctx.beginPath(); ctx.arc(x, y, u.isPlayer ? 5 : 3.6, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = u.isPlayer ? '#fff5c2' : '#102030'; ctx.lineWidth = u.isPlayer ? 2 : 1; ctx.stroke();
      } else if (u.kind === 'monster' && u.campType === 'boss') {
        ctx.fillStyle = '#d8b4fe'; ctx.font = 'bold 12px sans-serif'; ctx.fillText('龙', x - 6, y + 4);
      }
    }
  }

  addKillFeed(killer, victim, gold) {
    this.kills[killer.team === 0 ? 0 : 1]++;
    const kName = killer.hero ? killer.hero.name : killer.name, vName = victim.hero ? victim.hero.name : victim.name;
    this.addFeedText(`<span class="${killer.team === 0 ? 'ally' : 'enemy'}">${kName}</span> <span class="gold">⚔</span> <span class="${victim.team === 0 ? 'ally' : 'enemy'}">${vName}</span> <span class="gold">+${gold}</span>`);
  }

  addFeedText(html) {
    const feed = document.getElementById('kill-feed');
    const div = document.createElement('div'); div.className = 'feed-item'; div.innerHTML = html;
    feed.prepend(div);
    while (feed.children.length > 6) feed.lastElementChild.remove();
    setTimeout(() => { if (div.parentNode) div.remove(); }, 8500);
  }

  announce(title, sub = '', duration = 2.5) {
    document.getElementById('announce-title').textContent = title;
    document.getElementById('announce-sub').textContent = sub;
    document.getElementById('announcement').classList.remove('hidden');
    this.announceTimer = duration;
  }

  finish(winnerTeam) {
    if (this.ended) return;
    this.ended = true;
    this.cancelAim();
    this.toggleShop(false); document.getElementById('score-modal').classList.add('hidden');
    document.getElementById('respawn-overlay').classList.add('hidden');
    document.getElementById('recall-bar').classList.add('hidden');
    const won = winnerTeam === 0;
    this.sound.play(won ? 'victory' : 'defeat');
    const p = this.player;
    document.getElementById('result-kicker').textContent = won ? 'VICTORY · 荣耀加冕' : 'DEFEAT · 再战峡谷';
    document.getElementById('result-title').textContent = won ? '胜利' : '失败';
    document.getElementById('result-subtitle').textContent = won ? '敌方水晶已被摧毁，峡谷属于你们！' : '我方水晶已被摧毁，调整装备再来一局。';
    document.getElementById('result-stats').innerHTML = [
      [`${p.kills}/${p.deaths}/${p.assists}`, '战绩 K / D / A'], [p.cs, '补刀数'], [Math.floor(p.totalGold), '总经济'], [`${Math.floor(this.time / 60)}:${String(Math.floor(this.time % 60)).padStart(2, '0')}`, '对局时长']
    ].map(s => `<div class="result-stat"><b>${s[0]}</b><span>${s[1]}</span></div>`).join('');
    this.resultTimeout = setTimeout(() => document.getElementById('result-modal').classList.remove('hidden'), 1100);
    this.onEnd({ won, time: this.time });
  }

  destroy() {
    if (this.disposed) return;
    this.disposed = true;
    this.cancelAim();
    cancelAnimationFrame(this.raf);
    clearTimeout(this.resultTimeout);
    this.extraUi?.remove();
    for (const m of [this.lockRing, this.moveMarker?.group, this.moveMarker?.line]) {
      if (!m) continue;
      m.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
    }
    this.aimFx?.group.traverse(o => { if (o.material && !this.matCache.has(o.material)) o.material.dispose?.(); });
    for (const [target, type, fn, opts] of this.handlers || []) target.removeEventListener(type, fn, opts);
    this.handlers = [];
    for (const f of this.floatTexts) f.el.remove();
    this.floatTexts = [];
    this.damageLayer.innerHTML = '';
    for (const u of this.units) if (u.bar) this.removeBar(u);
    this.scene.traverse(o => { if (o.geometry && !o.userData.sharedGeo && o.geometry !== this.geoCache.sphere && o.geometry !== this.geoCache.octa) o.geometry.dispose(); });
    this.renderer.dispose();
    const freshCanvas = this.canvas.cloneNode(false);
    this.canvas.replaceWith(freshCanvas);
    document.getElementById('kill-feed').innerHTML = '';
    document.getElementById('recall-bar').classList.add('hidden');
    document.getElementById('respawn-overlay').classList.add('hidden');
    document.getElementById('target-banner').classList.add('hidden');
  }
}

