import { ITEMS } from './heroes.js';

export const ITEM_CATEGORY_LABELS = {
  all: '全部',
  attack: '攻击',
  magic: '法术',
  defense: '防御',
  move: '移动'
};

const STAT_LABELS = {
  atk: ['攻击', ''],
  power: ['法强', ''],
  hp: ['生命', ''],
  armor: ['防御', ''],
  mana: ['法力', ''],
  cdr: ['冷却缩减', '%'],
  speedPct: ['移速', '%'],
  asPct: ['攻速', '%'],
  range: ['射程', ' 米']
};

const MECHANIC_TAGS = {
  shockwave: '范围控制',
  shield: '护盾减伤',
  charge: '突进控制',
  wave: '远程剑气',
  dashStrike: '突进强化',
  spin: '持续旋斩',
  fan: '扇形飞刃',
  blink: '瞬移隐身',
  execute: '斩杀爆发',
  orbs: '追踪星弹',
  gravity: '范围牵引',
  meteor: '延迟爆发',
  arrow: '超远穿透',
  windStep: '净化加速',
  arrowRain: '持续箭雨',
  vine: '缠绕定身',
  heal: '群体治疗',
  sanctuary: '持续结界'
};

export function toPortraitUrl(value) {
  if (typeof value !== 'string') return '';
  const v = value.trim();
  if (!v) return '';
  if (v.startsWith('<svg') || (v.startsWith('<?xml') && v.includes('<svg'))) {
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(value.trim())}`;
  }
  return v;
}

export function getMechanicTags(hero) {
  if (!hero) return [];
  const tags = [];
  for (const s of hero.skills || []) {
    const tag = MECHANIC_TAGS[s.type];
    if (tag && !tags.includes(tag)) tags.push(tag);
    if (tags.length >= 3) break;
  }
  if (!tags.length && hero.role) tags.push(hero.role);
  return tags.slice(0, 3);
}

export function getItemCategory(item) {
  if (!item || !item.stats) return 'attack';
  const s = item.stats;
  if (item.id === 'boots' || (s.speedPct && !s.atk && !s.power)) return 'move';
  if (s.atk || s.asPct) return 'attack';
  if (s.power && (s.power >= 90 || (!s.hp && !s.armor))) return 'magic';
  if (s.hp || s.armor) return 'defense';
  return s.power ? 'magic' : 'attack';
}

function formatStat(key, val) {
  const meta = STAT_LABELS[key] || [key, ''];
  return `${meta[0]} +${val}${meta[1]}`;
}

function isTypingTarget(target) {
  if (!target) return false;
  const tag = target.tagName;
  return tag === 'SELECT' || tag === 'INPUT' || tag === 'TEXTAREA' || target.isContentEditable;
}

export function initUiPolish({ onStartMatch } = {}) {
  const $ = id => document.getElementById(id);
  const lobby = $('lobby');
  const gameView = $('game-view');
  const helpModal = $('help-modal');
  const shopModal = $('shop-modal');
  const scoreModal = $('score-modal');
  const resultModal = $('result-modal');
  const skillBar = $('skill-bar');

  // 1. Re-group existing skill buttons without cloning so game.js listeners stay intact.
  if (skillBar && !skillBar.dataset.polished) {
    skillBar.dataset.polished = '1';
    const flash = skillBar.querySelector('[data-action="flash"]');
    const heal = skillBar.querySelector('[data-action="heal"]');
    const recall = skillBar.querySelector('[data-action="recall"]');
    const mains = [...skillBar.querySelectorAll('.skill-btn.main-skill')];
    const attack = $('attack-btn');

    const sumGroup = document.createElement('div');
    sumGroup.className = 'skill-group skill-group-sum';
    sumGroup.setAttribute('aria-label', '召唤师技能');
    [flash, heal, recall].forEach(b => b && sumGroup.appendChild(b));

    const mainGroup = document.createElement('div');
    mainGroup.className = 'skill-group skill-group-main';
    mainGroup.setAttribute('aria-label', '英雄技能');
    mains.forEach((b, i) => {
      b.setAttribute('aria-label', `${b.querySelector('kbd')?.textContent || ''} 技能`);
      if (i === 2) b.classList.add('core-skill');
      if (!b.querySelector('.mana-cost')) {
        const cost = document.createElement('span');
        cost.className = 'mana-cost';
        b.appendChild(cost);
      }
      mainGroup.appendChild(b);
    });

    const atkGroup = document.createElement('div');
    atkGroup.className = 'skill-group skill-group-atk';
    atkGroup.setAttribute('aria-label', '普通攻击');
    if (attack) {
      if (!attack.querySelector('.attack-key')) {
        const kbd = document.createElement('kbd');
        kbd.className = 'attack-key';
        kbd.textContent = 'A';
        attack.appendChild(kbd);
      }
      attack.setAttribute('aria-label', 'A 普通攻击');
      atkGroup.appendChild(attack);
    }

    skillBar.replaceChildren(sumGroup, mainGroup, atkGroup);
  }

  // 2. Compact shortcut cheat sheet in game view.
  let shortcutBar = $('shortcut-bar');
  if (!shortcutBar && gameView) {
    shortcutBar = document.createElement('div');
    shortcutBar.id = 'shortcut-bar';
    shortcutBar.className = 'shortcut-bar';
    shortcutBar.setAttribute('aria-label', '快捷键速查');
    shortcutBar.innerHTML = `
      <div class="shortcut-items">
        <span><kbd>左键/右键</kbd>移动·攻击</span>
        <span><kbd>QWE</kbd>朝鼠标施放</span>
        <span><kbd>D</kbd>闪现 <kbd>F</kbd>治疗 <kbd>B</kbd>回城</span>
        <span class="sc-extra"><kbd>A</kbd>普攻</span>
        <span><kbd>P</kbd>商店</span>
        <span class="sc-extra"><kbd>Tab</kbd>战绩</span>
        <span class="sc-extra"><kbd>空格</kbd>跟随</span>
        <span><kbd>H</kbd>指南</span>
      </div>
      <button type="button" class="shortcut-toggle" aria-expanded="true" title="收起或展开快捷键提示">收起</button>`;
    gameView.appendChild(shortcutBar);
    shortcutBar.querySelector('.shortcut-toggle').addEventListener('click', () => {
      const collapsed = shortcutBar.classList.toggle('collapsed');
      const btn = shortcutBar.querySelector('.shortcut-toggle');
      btn.setAttribute('aria-expanded', String(!collapsed));
      btn.textContent = collapsed ? '快捷键' : '收起';
    });
  }

  // 3. Collapsible right HUD panels on narrower viewports.
  const battleRight = document.querySelector('.battle-right');
  const scoreCompact = document.querySelector('.score-compact');
  const quickShop = document.querySelector('.quick-shop');
  let rightRail = null;
  if (battleRight && !battleRight.querySelector('.right-rail')) {
    rightRail = document.createElement('div');
    rightRail.className = 'right-rail';
    rightRail.innerHTML = `
      <button type="button" class="rail-btn" data-rail="score" aria-expanded="false" title="展开或收起战绩面板（Tab 查看完整战绩）">战绩</button>
      <button type="button" class="rail-btn" data-rail="shop" aria-expanded="false" title="展开或收起快捷出装（P 打开装备商店）">出装</button>`;
    battleRight.appendChild(rightRail);
    rightRail.querySelectorAll('.rail-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.rail === 'score' ? scoreCompact : quickShop;
        if (!target) return;
        const open = !target.classList.contains('rail-open');
        scoreCompact?.classList.remove('rail-open');
        quickShop?.classList.remove('rail-open');
        rightRail.querySelectorAll('.rail-btn').forEach(b => {
          b.classList.toggle('active', b === btn && open);
          b.setAttribute('aria-expanded', String(b === btn && open));
        });
        target.classList.toggle('rail-open', open);
      });
    });
  }

  if (scoreCompact && !scoreCompact.querySelector('.score-col-head')) {
    const head = document.createElement('div');
    head.className = 'score-col-head';
    head.innerHTML = '<span>英雄 · 按队伍/击杀</span><span>K / D / A</span>';
    $('score-rows')?.before(head);
  }

  const scoreRows = $('score-rows');
  const decorateScoreRows = () => {
    if (!scoreRows) return;
    scoreRows.querySelectorAll('.score-line').forEach(row => {
      row.classList.toggle('team-ally', !!row.querySelector('.sname.ally'));
      row.classList.toggle('team-enemy', !!row.querySelector('.sname.enemy'));
      const me = row.classList.contains('me');
      row.setAttribute('aria-label', row.textContent.trim());
      if (me) row.style.fontWeight = '700';
    });
  };
  if (scoreRows) new MutationObserver(decorateScoreRows).observe(scoreRows, { childList: true });
  decorateScoreRows();

  // 4. Minimap legend (canvas itself untouched).
  const minimapWrap = document.querySelector('.minimap-wrap');
  if (minimapWrap && !minimapWrap.querySelector('.minimap-legend')) {
    const legend = document.createElement('div');
    legend.className = 'minimap-legend';
    legend.innerHTML = `
      <span><i class="lg-dot lg-ally"></i>蓝方</span>
      <span><i class="lg-dot lg-enemy"></i>红方</span>
      <span><i class="lg-dot lg-boss">龙</i>巨龙</span>
      <span><i class="lg-dot lg-me"></i>自己</span>`;
    minimapWrap.querySelector('.minimap-footer')?.before(legend);
  }

  // 5. Shop category filter bar + affordability state + hover comparison tooltip.
  let activeShopFilter = 'all';
  const shopTip = shopModal?.querySelector('.shop-tip');
  let filterBar = $('shop-filter-bar');
  if (!filterBar && shopTip) {
    filterBar = document.createElement('div');
    filterBar.id = 'shop-filter-bar';
    filterBar.className = 'shop-filter-bar';
    filterBar.setAttribute('role', 'group');
    filterBar.setAttribute('aria-label', '装备分类筛选');
    filterBar.innerHTML = Object.entries(ITEM_CATEGORY_LABELS)
      .map(([key, label]) => `<button type="button" class="shop-filter-btn${key === 'all' ? ' active' : ''}" data-shop-filter="${key}" aria-pressed="${key === 'all'}">${label}</button>`)
      .join('') + '<span class="shop-filter-count" aria-live="polite"></span>';
    shopTip.after(filterBar);
    filterBar.querySelectorAll('[data-shop-filter]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeShopFilter = btn.dataset.shopFilter;
        filterBar.querySelectorAll('[data-shop-filter]').forEach(b => {
          const on = b === btn;
          b.classList.toggle('active', on);
          b.setAttribute('aria-pressed', String(on));
        });
        applyShopFilter();
      });
    });
  }

  const itemById = Object.fromEntries(ITEMS.map(i => [i.id, i]));

  function syncAffordableClasses() {
    const p = window.__honorArenaGame?.player;
    const gold = p ? p.gold : 0;
    const bagFull = p ? p.items.length >= 6 : false;
    document.querySelectorAll('[data-shop-buy], #quick-items [data-buy]').forEach(el => {
      const item = itemById[el.dataset.shopBuy || el.dataset.buy];
      if (!item) return;
      const lacksGold = gold < item.cost;
      el.classList.toggle('cant-afford', lacksGold);
      el.classList.toggle('bag-full', !lacksGold && bagFull);
    });
  }

  function applyShopFilter() {
    if (!filterBar) return;
    const cards = [...document.querySelectorAll('#shop-grid .shop-card[data-shop-buy]')];
    let shown = 0;
    cards.forEach(card => {
      const item = itemById[card.dataset.shopBuy];
      const cat = item ? getItemCategory(item) : 'attack';
      const show = activeShopFilter === 'all' || cat === activeShopFilter;
      card.classList.toggle('hidden', !show);
      if (show) shown++;
    });
    const count = filterBar.querySelector('.shop-filter-count');
    if (count) count.textContent = `显示 ${shown} / ${cards.length} 件`;
    syncAffordableClasses();
  }

  const shopGrid = $('shop-grid');
  if (shopGrid) {
    new MutationObserver(applyShopFilter).observe(shopGrid, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['disabled']
    });
  }
  const quickItems = $('quick-items');
  if (quickItems) {
    new MutationObserver(syncAffordableClasses).observe(quickItems, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['disabled']
    });
  }

  const tip = document.createElement('div');
  tip.id = 'item-compare-tip';
  tip.className = 'item-compare-tip hidden';
  tip.setAttribute('role', 'tooltip');
  document.body.appendChild(tip);
  let tipCard = null;

  function hideTip() {
    tipCard = null;
    tip.classList.add('hidden');
  }

  function renderTip(card) {
    const item = itemById[card.dataset.shopBuy || card.dataset.buy];
    if (!item) return hideTip();
    tipCard = card;
    const p = window.__honorArenaGame?.player;
    const gold = p ? p.gold : 0;
    const bagCount = p ? p.items.length : 0;
    const bagFull = bagCount >= 6;
    const lacksGold = gold < item.cost;
    const sameOwned = p ? p.items.filter(x => x.id === item.id).length : 0;
    const cat = getItemCategory(item);
    const statsHtml = Object.entries(item.stats || {}).map(([k, v]) => {
      let compare = '';
      if (p) {
        if (k === 'atk') compare = `<small>当前 ${Math.round(p.attack)} → ${Math.round(p.attack) + v}</small>`;
        else if (k === 'power') compare = `<small>当前 ${Math.round(p.power)} → ${Math.round(p.power) + v}</small>`;
        else if (k === 'armor') compare = `<small>当前 ${Math.round(p.armor)} → ${Math.round(p.armor) + v}</small>`;
        else if (k === 'cdr') compare = `<small>当前 ${Math.round(p.cdr)}% → ${Math.round(p.cdr) + v}%</small>`;
        else if (k === 'mana') compare = `<small>当前法力上限 ${Math.round(p.maxMana)}</small>`;
        else if (k === 'hp') compare = `<small>当前生命上限 ${Math.round(p.maxHp)}</small>`;
      }
      return `<li><span>${formatStat(k, v)}</span>${compare}</li>`;
    }).join('');

    const stateText = lacksGold
      ? `<span class="tip-state bad">金币不足 · 还差 ${Math.ceil(item.cost - gold)}</span>`
      : bagFull ? '<span class="tip-state warn">装备栏已满（可先出售）</span>' : '<span class="tip-state good">当前可购买</span>';

    tip.innerHTML = `
      <div class="tip-head"><span class="tip-icon" style="--qc:${item.color}">${item.icon}</span><div><b>${item.name}</b><em>${ITEM_CATEGORY_LABELS[cat]}装备</em></div><strong class="${lacksGold ? 'lack' : ''}">◆ ${item.cost}</strong></div>
      ${statsHtml ? `<ul class="tip-stats">${statsHtml}</ul>` : ''}
      <p class="tip-desc">${item.desc}</p>
      <div class="tip-foot">${stateText}<span>持有同款 ${sameOwned} · 背包 ${bagCount}/6${!lacksGold && !bagFull ? ` · 购后余 ◆${Math.floor(gold - item.cost)}` : ''}</span></div>`;

    const rect = card.getBoundingClientRect();
    tip.classList.remove('hidden');
    const tw = tip.offsetWidth || 280;
    const th = tip.offsetHeight || 200;
    let left = rect.left - tw - 12;
    if (left < 10) left = rect.right + 12;
    left = Math.max(10, Math.min(left, window.innerWidth - tw - 10));
    let top = rect.top - 6;
    top = Math.max(10, Math.min(top, window.innerHeight - th - 10));
    tip.style.left = `${left}px`;
    tip.style.top = `${top}px`;
  }

  function onShopPointerMove(e) {
    if (shopModal?.classList.contains('hidden')) return hideTip();
    const card = e.target.closest?.('[data-shop-buy]') || document.elementFromPoint(e.clientX, e.clientY)?.closest?.('#shop-grid [data-shop-buy]');
    if (card && !card.classList.contains('hidden')) {
      if (card !== tipCard || tip.classList.contains('hidden')) renderTip(card);
    } else if (tipCard && !tipCard.classList.contains('quick-item')) hideTip();
  }

  shopModal?.addEventListener('pointermove', onShopPointerMove);
  shopModal?.addEventListener('pointerleave', hideTip);
  quickShop?.addEventListener('pointermove', e => {
    const card = e.target.closest?.('[data-buy]') || document.elementFromPoint(e.clientX, e.clientY)?.closest?.('#quick-items [data-buy]');
    if (card) {
      if (card !== tipCard || tip.classList.contains('hidden')) renderTip(card);
    } else if (tipCard?.classList.contains('quick-item')) hideTip();
  });
  quickShop?.addEventListener('pointerleave', hideTip);
  document.addEventListener('pointerdown', e => {
    if (!e.target.closest?.('[data-shop-buy], #quick-items [data-buy]')) hideTip();
  });
  shopModal?.addEventListener('scroll', hideTip, true);
  shopModal?.addEventListener('focusin', e => {
    const card = e.target.closest?.('[data-shop-buy]');
    if (card) renderTip(card);
  });
  shopModal?.addEventListener('focusout', hideTip);

  // 6. Modal accessibility sync (only hide containers that do not contain the open modal).
  const modalBackdrops = [...document.querySelectorAll('.modal-backdrop')];
  function syncModalA11y() {
    modalBackdrops.forEach(m => {
      const panel = m.querySelector('.glass-panel');
      if (panel) {
        if (!panel.getAttribute('role')) panel.setAttribute('role', 'dialog');
        panel.setAttribute('aria-modal', 'true');
      }
    });
    const helpOpen = helpModal && !helpModal.classList.contains('hidden');
    const resultOpen = resultModal && !resultModal.classList.contains('hidden');
    if (lobby) {
      if (helpOpen) lobby.setAttribute('aria-hidden', 'true');
      else lobby.removeAttribute('aria-hidden');
    }
    if (gameView) {
      if (helpOpen || resultOpen) gameView.setAttribute('aria-hidden', 'true');
      else gameView.removeAttribute('aria-hidden');
    }
    if (shopModal?.classList.contains('hidden')) hideTip();
  }

  modalBackdrops.forEach(m => new MutationObserver(syncModalA11y).observe(m, { attributes: true, attributeFilter: ['class'] }));
  syncModalA11y();

  // 7. Keyboard shortcuts: ESC closes top dialog, H toggles help, Enter starts in lobby.
  window.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase();

    if (k === 'escape') {
      if (helpModal && !helpModal.classList.contains('hidden')) {
        helpModal.classList.add('hidden');
      } else if (!shopModal?.classList.contains('hidden') || !scoreModal?.classList.contains('hidden')) {
        // game.js also handles in-game modals on ESC; keep idempotent close here.
        scoreModal?.classList.add('hidden');
        shopModal?.classList.add('hidden');
      } else if (scoreCompact?.classList.contains('rail-open') || quickShop?.classList.contains('rail-open')) {
        scoreCompact?.classList.remove('rail-open');
        quickShop?.classList.remove('rail-open');
        rightRail?.querySelectorAll('.rail-btn').forEach(b => {
          b.classList.remove('active');
          b.setAttribute('aria-expanded', 'false');
        });
      }
      syncModalA11y();
      return;
    }

    if (isTypingTarget(e.target)) return;

    if (k === 'h' && !e.repeat) {
      if (!gameView || gameView.classList.contains('hidden')) {
        if (!lobby || lobby.classList.contains('hidden')) return;
      }
      helpModal?.classList.toggle('hidden');
      syncModalA11y();
      return;
    }

    if (k === 'enter' && !e.repeat) {
      if (!lobby || lobby.classList.contains('hidden')) return;
      if (helpModal && !helpModal.classList.contains('hidden')) return;
      const tag = e.target?.tagName;
      if (tag === 'BUTTON' && !e.target.classList.contains('hero-card')) return;
      if (resultModal && !resultModal.classList.contains('hidden')) return;
      e.preventDefault();
      onStartMatch?.();
    }
  });

  function setSkillManaCosts(hero) {
    if (!hero) return;
    document.querySelectorAll('.skill-btn.main-skill').forEach((btn, i) => {
      const sk = hero.skills?.[i];
      const costEl = btn.querySelector('.mana-cost');
      if (costEl && sk) costEl.textContent = sk.mana;
      if (sk) btn.setAttribute('aria-label', `${sk.key} ${sk.name}，冷却 ${sk.cd} 秒，蓝耗 ${sk.mana}`);
    });
  }

  let portraitGetter = () => '';
  let monitorTimer = null;

  function startMonitor() {
    stopMonitor();
    monitorTimer = setInterval(() => {
      if (gameView.classList.contains('hidden') || !window.__honorArenaGame) {
        stopMonitor();
        return;
      }
      if (shopModal && !shopModal.classList.contains('hidden')) {
        if (tipCard && (!tipCard.isConnected || tipCard.classList.contains('quick-item'))) hideTip();
      } else if (tipCard && !tipCard.classList.contains('quick-item')) {
        hideTip();
      }
    }, 250);
  }

  function stopMonitor() {
    if (monitorTimer) clearInterval(monitorTimer);
    monitorTimer = null;
    hideTip();
  }

  return {
    setPortraitGetter(fn) { portraitGetter = fn; },
    onMatchStart(game) {
      gameView.querySelectorAll('#locked-target-banner').forEach(el => {
        const wrap = el.parentElement;
        if (wrap && wrap !== game?.extraUi && wrap.id !== 'game-view') wrap.remove();
      });
      const hero = game?.player?.hero;
      setSkillManaCosts(hero);
      const hud = $('hud-portrait');
      if (hud && hero) {
        hud.querySelectorAll('img.hud-portrait-img').forEach(i => i.remove());
        const src = portraitGetter(hero.id);
        if (src) {
          const img = document.createElement('img');
          img.className = 'hud-portrait-img';
          img.alt = hero.name;
          img.draggable = false;
          img.addEventListener('error', () => img.remove());
          img.src = src;
          hud.appendChild(img);
        }
      }
      applyShopFilter();
      decorateScoreRows();
      startMonitor();
      syncModalA11y();
    },
    onMatchEnd() {
      stopMonitor();
      scoreCompact?.classList.remove('rail-open');
      quickShop?.classList.remove('rail-open');
      syncModalA11y();
    }
  };
}
