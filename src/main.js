import './styles.css';
import { HEROES, HERO_MAP } from './heroes.js';
import { HERO_PORTRAITS } from './portraits.js';
import { HeroPreview } from './preview.js';
import { BattleGame } from './game.js';
import { SoundFX } from './audio.js';
import { initUiPolish, toPortraitUrl, getMechanicTags } from './ui-polish.js';

const sound = new SoundFX();
let selectedHeroId = 'titan';
let skinIndex = 0;
let teamSize = 5;
let activeRole = 'all';
let preview = null;
let game = null;
let wireframe = false;
let lastStartAt = 0;

const params = new URLSearchParams(location.search);
if (params.get('hero') && HERO_MAP[params.get('hero')]) selectedHeroId = params.get('hero');
if (params.get('mode') === '3') teamSize = 3;

const hexCss = n => '#' + Number(n).toString(16).padStart(6, '0');
const stars = n => '★'.repeat(n) + '☆'.repeat(3 - n);
const escapeAttr = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

function portraitUrl(heroId) {
  return toPortraitUrl(HERO_PORTRAITS?.[heroId]);
}

const uiPolish = initUiPolish({ onStartMatch: () => startMatch() });
uiPolish.setPortraitGetter(portraitUrl);

function setRoleFilterUI() {
  document.querySelectorAll('.role-filter').forEach(btn => {
    const on = btn.dataset.role === activeRole;
    btn.classList.toggle('active', on);
    btn.setAttribute('aria-pressed', String(on));
  });
}

function resetRoleFilter() {
  activeRole = 'all';
  renderHeroList();
}

function renderHeroList() {
  const list = document.getElementById('hero-list');
  const filtered = HEROES.filter(h => activeRole === 'all' || h.role === activeRole);
  setRoleFilterUI();

  document.getElementById('hero-count').textContent = `${filtered.length} / ${HEROES.length} 位`;
  document.getElementById('roster-count-text').textContent = activeRole === 'all'
    ? `显示全部 ${HEROES.length} 位英雄`
    : `「${activeRole}」定位 · ${filtered.length} 位`;
  document.getElementById('reset-filter-btn').classList.toggle('hidden', activeRole === 'all');

  if (!filtered.length) {
    list.innerHTML = '<div class="roster-empty"><b>该定位暂无英雄</b><p>可切换其他定位查看完整阵容</p><button type="button" class="roster-empty-btn" data-reset-filter>查看全部</button></div>';
    list.querySelector('[data-reset-filter]').addEventListener('click', resetRoleFilter);
    return;
  }

  list.innerHTML = filtered.map(h => {
    const c = { ...h.colors, ...(h.skins[skinIndex] || {}) };
    const tags = getMechanicTags(h).map(t => `<i>${t}</i>`).join('');
    const src = portraitUrl(h.id);
    const initial = h.name.slice(0, 1);
    const portraitCls = src ? 'has-portrait' : 'no-portrait';
    const srcAttr = src ? ` src="${escapeAttr(src)}"` : '';
    return `<button type="button" class="hero-card ${h.id === selectedHeroId ? 'active' : ''}" data-hero="${h.id}" aria-pressed="${h.id === selectedHeroId}" style="--c1:${hexCss(c.primary)};--c2:${hexCss(c.secondary)};--accent:${hexCss(c.accent)};--hero-tint:${hexCss(c.accent)}">
      <div class="card-portrait ${portraitCls}" data-role="${h.role}">
        <img class="card-portrait-img" alt="${h.name}立绘"${srcAttr} draggable="false">
        <span class="portrait-fallback" aria-hidden="true">${initial}</span>
        <span class="portrait-role-tag">${h.role}</span>
        <span class="portrait-initial" aria-hidden="true">${initial}</span>
      </div>
      <div class="card-info">
        <div class="card-name-row"><b>${h.name}</b><em class="card-lane-badge">${h.laneRole}</em></div>
        <small class="card-epithet">${h.epithet}</small>
        <div class="card-tags">${tags}</div>
      </div>
      <span class="card-picked" aria-hidden="true">出战中</span>
      <span class="card-arrow" aria-hidden="true">›</span>
    </button>`;
  }).join('');

  list.querySelectorAll('[data-hero]').forEach(btn => {
    btn.addEventListener('click', () => selectHero(btn.dataset.hero));
  });
  list.querySelectorAll('.card-portrait-img').forEach(img => {
    const markFailed = () => {
      const box = img.closest('.card-portrait');
      box?.classList.remove('has-portrait');
      box?.classList.add('no-portrait');
    };
    img.addEventListener('error', markFailed);
    img.addEventListener('load', () => {
      if (img.naturalWidth > 0) {
        const box = img.closest('.card-portrait');
        box?.classList.add('has-portrait');
        box?.classList.remove('no-portrait');
      } else markFailed();
    });
    if (img.getAttribute('src')) {
      if (img.complete && img.naturalWidth === 0) markFailed();
    } else {
      markFailed();
    }
  });
}

function syncSkinChips(h) {
  document.querySelectorAll('.skin-chip').forEach(btn => {
    const idx = Number(btn.dataset.skin) || 0;
    const sc = { ...h.colors, ...(h.skins[idx] || {}) };
    const dot = btn.querySelector('i');
    if (dot) {
      dot.style.background = `radial-gradient(circle at 30% 28%, ${hexCss(sc.accent)} 0%, ${hexCss(sc.secondary)} 48%, ${hexCss(sc.primary)} 100%)`;
      dot.style.boxShadow = `0 0 0 1px rgba(255,255,255,.25), 0 0 8px ${hexCss(sc.accent)}66`;
    }
    btn.style.setProperty('--chip-accent', hexCss(sc.accent));
    btn.title = `${['经典', '星曜', '鎏金'][idx] || '外观'}配色预览`;
  });
}

function renderDetails(h) {
  const c = { ...h.colors, ...(h.skins[skinIndex] || {}) };
  const accent = hexCss(c.accent);
  const detailPanel = document.getElementById('detail-panel');
  detailPanel.style.setProperty('--detail-accent', accent);
  document.querySelector('.showcase').style.setProperty('--stage-accent', accent);

  document.getElementById('stage-role').textContent = `${h.role} · ${h.epithet}`;
  document.getElementById('stage-name').textContent = h.name;
  document.getElementById('stage-title').textContent = h.title;
  document.getElementById('detail-role').textContent = h.laneRole;
  document.getElementById('detail-name').textContent = h.name;
  document.getElementById('detail-subtitle').textContent = h.epithet;
  document.getElementById('difficulty-badge').innerHTML = `难度<br><b>${stars(h.difficulty)}</b>`;
  document.getElementById('hero-lore').textContent = h.lore;

  document.getElementById('stat-bars').innerHTML = Object.entries(h.ratings).map(([name, value]) =>
    `<div class="stat-item ${value >= 80 ? 'high' : ''}"><span>${name}</span><div class="stat-track" role="meter" aria-valuenow="${value}" aria-valuemin="0" aria-valuemax="100" aria-label="${name} ${value}"><i style="width:${value}%"></i></div><b class="stat-val">${value}</b></div>`
  ).join('');

  document.getElementById('passive-card').innerHTML = `<div class="skill-icon passive-icon" style="--accent:${accent}">${h.passive.icon}<kbd class="passive-key">被</kbd></div><div class="skill-text"><div class="skill-title"><b>被动 · ${h.passive.name}</b><span class="skill-pill passive-pill">天赋被动</span></div><p>${h.passive.text}</p></div>`;

  document.getElementById('skill-list').innerHTML = h.skills.map(s =>
    `<div class="skill-card"><div class="skill-icon" style="--accent:${accent}">${s.icon}<kbd>${s.key}</kbd></div><div class="skill-text"><div class="skill-title"><b>${s.name}</b><div class="skill-pills"><span class="skill-pill cd-pill">CD ${s.cd}s</span><span class="skill-pill mana-pill">蓝耗 ${s.mana}</span></div></div><p>${s.desc}</p></div></div>`
  ).join('');

  document.getElementById('launch-hero-name').textContent = h.name;
  const swatch = document.getElementById('launch-swatch');
  swatch.style.background = `radial-gradient(circle at 35% 30%, ${hexCss(c.secondary)}, ${hexCss(c.primary)})`;
  syncSkinChips(h);
}

function selectHero(id) {
  if (!HERO_MAP[id]) return;
  selectedHeroId = id;
  sound.play('click');
  renderHeroList();
  renderDetails(HERO_MAP[id]);
  preview?.setHero(id, skinIndex);
  const url = new URL(location.href);
  url.searchParams.set('hero', id);
  history.replaceState({}, '', url);
}

function initPreview() {
  if (preview) return;
  preview = new HeroPreview(document.getElementById('preview-container'));
  preview.setHero(selectedHeroId, skinIndex);
  preview.setWireframe(wireframe);
}

let startingMatch = false;
async function startMatch() {
  if (startingMatch) return;
  const lobbyVisible = !document.getElementById('lobby').classList.contains('hidden');
  if (!lobbyVisible && !game) return;
  const now = performance.now();
  if (lobbyVisible && now - lastStartAt < 400) return;
  lastStartAt = now;
  startingMatch = true;
  sound.unlock();

  const hero = HERO_MAP[selectedHeroId];
  const loading = document.createElement('div');
  loading.id = 'match-loading';
  loading.className = 'match-loading';
  const portrait = portraitUrl(hero.id);
  loading.innerHTML = `<div class="match-loading-card"><div class="match-loading-portrait">${portrait ? `<img src="${escapeAttr(portrait)}" alt="">` : hero.name[0]}</div><div class="eyebrow">ENTERING THE RIFT</div><h2>正在进入荣耀峡谷</h2><p>正在生成 ${hero.name} 模型、技能特效与三路战场…</p><div class="match-loading-bar"><i></i></div></div>`;
  document.body.appendChild(loading);

  await new Promise(resolve => setTimeout(resolve, 40));
  try {
    if (game) { game.destroy(); game = null; window.__honorArenaGame = null; }
    if (preview) { preview.dispose(); preview = null; }
    uiPolish.onMatchEnd();
    document.getElementById('lobby').classList.add('hidden');
    document.getElementById('game-view').classList.remove('hidden');
    document.getElementById('result-modal').classList.add('hidden');
    document.getElementById('shop-modal').classList.add('hidden');
    document.getElementById('score-modal').classList.add('hidden');
    document.getElementById('help-modal').classList.add('hidden');
    game = new BattleGame({
      heroId: selectedHeroId,
      skinIndex,
      teamSize,
      difficulty: document.getElementById('ai-difficulty').value,
      sound,
      onEnd: () => {}
    });
    window.__honorArenaGame = game;
    uiPolish.onMatchStart(game);
  } finally {
    loading.remove();
    startingMatch = false;
  }
}

function returnToLobby() {
  if (game) { game.destroy(); game = null; window.__honorArenaGame = null; }
  uiPolish.onMatchEnd();
  document.getElementById('game-view').classList.add('hidden');
  document.getElementById('lobby').classList.remove('hidden');
  document.getElementById('result-modal').classList.add('hidden');
  document.getElementById('shop-modal').classList.add('hidden');
  document.getElementById('score-modal').classList.add('hidden');
  document.getElementById('help-modal').classList.add('hidden');
  initPreview();
  renderHeroList();
  renderDetails(HERO_MAP[selectedHeroId]);
}

document.getElementById('role-filters').querySelectorAll('.role-filter').forEach(btn => {
  btn.addEventListener('click', () => {
    activeRole = btn.dataset.role;
    renderHeroList();
    if (activeRole !== 'all') {
      const first = HEROES.find(h => h.role === activeRole);
      if (first && HERO_MAP[selectedHeroId].role !== activeRole) selectHero(first.id);
    }
  });
});
document.getElementById('reset-filter-btn').addEventListener('click', resetRoleFilter);

// Detail drawer for narrow viewports (<=1200px via CSS).
const detailPanel = document.getElementById('detail-panel');
const detailToggleBtn = document.getElementById('detail-toggle-btn');
let drawerOpen = window.innerWidth > 900;
let drawerManual = false;

function syncDrawerUI() {
  detailPanel.classList.toggle('open', drawerOpen);
  const narrow = window.innerWidth <= 1200;
  detailToggleBtn.setAttribute('aria-expanded', String(narrow ? drawerOpen : true));
  detailToggleBtn.textContent = drawerOpen ? '收起详情' : '英雄详情';
  detailToggleBtn.title = drawerOpen ? '收起英雄详情面板' : '展开英雄详情面板';
}
detailToggleBtn.addEventListener('click', () => {
  drawerOpen = !drawerOpen;
  drawerManual = true;
  syncDrawerUI();
});
detailPanel.querySelector('.detail-close-btn').addEventListener('click', () => {
  drawerOpen = false;
  drawerManual = true;
  syncDrawerUI();
  if (window.innerWidth <= 1200) detailToggleBtn.focus();
});
window.addEventListener('resize', () => {
  if (!drawerManual) drawerOpen = window.innerWidth > 900;
  syncDrawerUI();
});
syncDrawerUI();

document.getElementById('skin-picker').querySelectorAll('.skin-chip').forEach(btn => {
  btn.addEventListener('click', () => {
    skinIndex = Number(btn.dataset.skin);
    document.querySelectorAll('.skin-chip').forEach(b => b.classList.toggle('active', b === btn));
    renderHeroList();
    renderDetails(HERO_MAP[selectedHeroId]);
    preview?.setHero(selectedHeroId, skinIndex);
    sound.play('click');
  });
});

document.getElementById('wireframe-btn').addEventListener('click', e => {
  wireframe = !wireframe;
  preview?.setWireframe(wireframe);
  e.currentTarget.classList.toggle('active', wireframe);
});
document.getElementById('pose-btn').addEventListener('click', () => { preview?.pose(); sound.play('skill'); });
document.getElementById('rotate-btn').addEventListener('click', e => {
  if (!preview) return;
  preview.autoRotate = !preview.autoRotate;
  e.currentTarget.classList.toggle('active', preview.autoRotate);
});
document.getElementById('reset-view-btn').addEventListener('click', () => preview?.resetView());

document.querySelectorAll('.mode-card').forEach(btn => {
  btn.addEventListener('click', () => {
    teamSize = Number(btn.dataset.mode);
    document.querySelectorAll('.mode-card').forEach(b => b.classList.toggle('active', b === btn));
    sound.play('click');
  });
});
if (teamSize === 3) document.querySelectorAll('.mode-card').forEach(b => b.classList.toggle('active', b.dataset.mode === '3'));

function syncSoundButtons() {
  document.getElementById('sound-toggle-lobby').textContent = sound.enabled ? '音效 开' : '音效 关';
  document.getElementById('sound-toggle-game').textContent = sound.enabled ? '♪' : '×';
}
document.getElementById('sound-toggle-lobby').addEventListener('click', () => { sound.toggle(); syncSoundButtons(); });
document.getElementById('sound-toggle-game').addEventListener('click', () => { sound.toggle(); syncSoundButtons(); });

document.getElementById('help-btn').addEventListener('click', () => document.getElementById('help-modal').classList.remove('hidden'));
document.querySelectorAll('[data-close]').forEach(btn => {
  btn.addEventListener('click', () => document.getElementById(btn.dataset.close)?.classList.add('hidden'));
});
document.querySelectorAll('.modal-backdrop').forEach(modal => {
  if (modal.id === 'result-modal') return;
  modal.addEventListener('pointerdown', e => { if (e.target === modal) modal.classList.add('hidden'); });
});

document.getElementById('start-btn').addEventListener('click', startMatch);
document.getElementById('exit-btn').addEventListener('click', returnToLobby);
document.getElementById('back-lobby-btn').addEventListener('click', returnToLobby);
document.getElementById('restart-btn').addEventListener('click', startMatch);

renderHeroList();
initPreview();
renderDetails(HERO_MAP[selectedHeroId]);

if (params.get('autostart') === '1') setTimeout(startMatch, 180);
