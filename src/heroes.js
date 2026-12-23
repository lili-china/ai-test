export const ROLES = ['坦克', '战士', '刺客', '法师', '射手', '辅助'];

export const HEROES = [
  {
    id: 'titan', name: '重岳', epithet: '玄甲山神', role: '坦克', laneRole: '坦克 / 前排', difficulty: 1,
    title: '不动如山 · 玄甲镇岳', quote: '群山不语，因吾背负其重。',
    lore: '以千年玄岩铸甲的山岳镇守者。肩甲承载山脉轮廓，巨盾铭刻古老地脉符文，每一次踏步都能撼动峡谷。',
    colors: { primary: 0x34495e, secondary: 0x6d879b, accent: 0x55f2d6, glow: 0x58ffe0, cloth: 0x183d42, skin: 0xb9c8c9 },
    skins: [null, { primary: 0x242650, secondary: 0x6766a8, accent: 0xb98cff, glow: 0xb98cff, cloth: 0x2b1f55 }, { primary: 0x3e3328, secondary: 0xa4854f, accent: 0xffe28a, glow: 0xffc64a, cloth: 0x5b351d }],
    stats: { hp: 1180, mana: 420, atk: 68, armor: 42, speed: 5.7, range: 2.5, as: 1.05 },
    ratings: { 生存: 96, 攻击: 46, 技能: 74, 难度: 30 },
    passive: { name: '玄岩血脉', text: '每损失 10% 最大生命，获得 4% 伤害减免；脱离战斗 3 秒后每秒回复 2% 最大生命。', icon: '岩' },
    skills: [
      { key: 'Q', name: '裂地重击', type: 'shockwave', cd: 6, mana: 50, range: 0, radius: 5.6, power: 145, slow: 0.45, icon: '震', desc: '猛砸地面造成范围伤害并减速 40%，持续 2 秒。' },
      { key: 'W', name: '山神庇护', type: 'shield', cd: 11, mana: 60, radius: 4.5, power: 110, shield: 280, icon: '盾', desc: '获得基于最大生命的护盾，震退周围敌人并强化自身护甲。' },
      { key: 'E', name: '崩岳冲锋', type: 'charge', cd: 12, mana: 70, range: 10, radius: 3.1, power: 210, stun: 1.1, icon: '冲', desc: '向指定方向冲锋，撞击路径敌人并造成眩晕与击退。' }
    ]
  },
  {
    id: 'warrior', name: '赤霄', epithet: '焚天龙骑', role: '战士', laneRole: '战士 / 突进', difficulty: 2,
    title: '赤焰临世 · 龙魂不灭', quote: '长剑所指，便是烈焰疆场。',
    lore: '继承赤龙战魂的贵族剑士。赤金铠甲与猎猎战袍下流淌着龙焰，手中的巨剑在挥砍时会留下灼热的弧光。',
    colors: { primary: 0x8f1f2d, secondary: 0xd5a84b, accent: 0xff6a2b, glow: 0xff4d1c, cloth: 0x681524, skin: 0xf0c7aa },
    skins: [null, { primary: 0x3b2b73, secondary: 0x91a8ff, accent: 0x65c7ff, glow: 0x65c7ff, cloth: 0x1e1b4b }, { primary: 0x5b2018, secondary: 0xffd166, accent: 0xffb703, glow: 0xffa200, cloth: 0x3c1712 }],
    stats: { hp: 980, mana: 450, atk: 86, armor: 28, speed: 6.3, range: 2.9, as: 1.22 },
    ratings: { 生存: 76, 攻击: 82, 技能: 80, 难度: 48 },
    passive: { name: '龙焰战意', text: '技能命中叠加战意，最多 3 层，每层提升 12% 攻速与 6% 攻击力；满层时普攻附带火焰伤害。', icon: '焰' },
    skills: [
      { key: 'Q', name: '赤霄斩', type: 'wave', cd: 5, mana: 40, range: 12, radius: 2.6, power: 185, icon: '斩', desc: '挥出贯穿型火焰剑气，对命中的敌人造成物理伤害。' },
      { key: 'W', name: '龙魂突袭', type: 'dashStrike', cd: 9, mana: 55, range: 9, radius: 3.2, power: 170, slow: 0.35, icon: '突', desc: '向目标方向突进斩击，命中后提升自身移动速度。' },
      { key: 'E', name: '焚天剑舞', type: 'spin', cd: 13, mana: 80, range: 0, radius: 5.2, power: 95, duration: 3.2, icon: '旋', desc: '化身剑刃风暴持续旋斩周围敌人，期间获得伤害减免并回复生命。' }
    ]
  },
  {
    id: 'assassin', name: '影刹', epithet: '玄夜之刃', role: '刺客', laneRole: '刺客 / 打野', difficulty: 3,
    title: '夜色无声 · 刃过留痕', quote: '你看见影子时，已经迟了。',
    lore: '来自玄夜密阁的顶级刺客。轻甲采用吸光黑曜鳞片，双持流光短刃，紫电般的围巾在每一次闪现后留下残影。',
    colors: { primary: 0x201b38, secondary: 0x5b4b8a, accent: 0xc26bff, glow: 0xb44cff, cloth: 0x4b1d78, skin: 0xd8cbe6 },
    skins: [null, { primary: 0x0e2a36, secondary: 0x247c8c, accent: 0x35f2ff, glow: 0x35f2ff, cloth: 0x104752 }, { primary: 0x362512, secondary: 0x9a6c26, accent: 0xffb938, glow: 0xff9f1c, cloth: 0x4e2912 }],
    stats: { hp: 820, mana: 460, atk: 104, armor: 20, speed: 7.1, range: 2.2, as: 1.48 },
    ratings: { 生存: 45, 攻击: 96, 技能: 88, 难度: 88 },
    passive: { name: '暗影背袭', text: '攻击生命低于 50% 的敌人额外造成 25% 伤害；脱离敌方视野或施放遁影后下一次普攻造成暴击。', icon: '影' },
    skills: [
      { key: 'Q', name: '幽冥刃雨', type: 'fan', cd: 5, mana: 45, range: 13, radius: 0.85, power: 115, icon: '刃', desc: '扇形掷出五枚飞刀，同一目标可承受多枚飞刀伤害。' },
      { key: 'W', name: '无踪遁影', type: 'blink', cd: 10, mana: 55, range: 10, power: 120, icon: '遁', desc: '向指定方向瞬移并进入短暂隐身，强化下一次普攻。' },
      { key: 'E', name: '绝命瞬狱', type: 'execute', cd: 16, mana: 90, range: 8.5, radius: 4.4, power: 310, icon: '绝', desc: '瞬间连斩范围内敌人，对残血目标造成额外斩杀伤害。' }
    ]
  },
  {
    id: 'mage', name: '星璇', epithet: '太虚星君', role: '法师', laneRole: '法师 / 爆发', difficulty: 2,
    title: '万象星辰 · 一念生灭', quote: '群星运行的轨迹，皆在我掌心。',
    lore: '观星台最年轻的掌星者。悬浮于身后的星环与三枚灵晶随法力流转，法杖顶端封印着一颗微缩恒星。',
    colors: { primary: 0x2b3d8f, secondary: 0x78b7ff, accent: 0x7cf6ff, glow: 0x68e8ff, cloth: 0x1b245e, skin: 0xf2d9e4 },
    skins: [null, { primary: 0x53227d, secondary: 0xd68cff, accent: 0xff8be9, glow: 0xff6be7, cloth: 0x331347 }, { primary: 0x244553, secondary: 0xf0d58c, accent: 0xffe28a, glow: 0xffd666, cloth: 0x183039 }],
    stats: { hp: 780, mana: 680, atk: 48, armor: 16, speed: 5.9, range: 8.5, as: 0.95 },
    ratings: { 生存: 38, 攻击: 72, 技能: 98, 难度: 58 },
    passive: { name: '星辰回响', text: '技能伤害随法术加成提升；每释放三次技能返还 18% 冷却并恢复 10% 法力值。', icon: '星' },
    skills: [
      { key: 'Q', name: '三星逐月', type: 'orbs', cd: 4.5, mana: 55, range: 15, radius: 1.3, power: 112, icon: '星', desc: '释放三枚追踪星弹，自动锁定周围敌方目标。' },
      { key: 'W', name: '太虚引力', type: 'gravity', cd: 10, mana: 80, range: 14, radius: 5.5, power: 48, duration: 3.5, icon: '引', desc: '在目标位置制造黑洞，持续牵引敌人并造成多段伤害。' },
      { key: 'E', name: '天星陨落', type: 'meteor', cd: 15, mana: 110, range: 16, radius: 6.5, power: 390, delay: 1.05, icon: '陨', desc: '召唤一颗巨型陨石砸向目标区域，短暂延迟后造成高额爆发。' }
    ]
  },
  {
    id: 'marksman', name: '翎羽', epithet: '逐风游侠', role: '射手', laneRole: '射手 / 持续输出', difficulty: 1,
    title: '一羽破风 · 百步穿杨', quote: '风停之前，箭已命中。',
    lore: '翡翠森林的王牌神射手。苍青斗篷配有机械滑翔羽翼，长弓以古木与秘银打造，箭袋中的每一支箭都铭刻着风纹。',
    colors: { primary: 0x1f6b5c, secondary: 0xb6d89a, accent: 0xb9ff66, glow: 0x8dff57, cloth: 0x174c43, skin: 0xf0cfb4 },
    skins: [null, { primary: 0x243c78, secondary: 0x8ec5ff, accent: 0x71d7ff, glow: 0x71d7ff, cloth: 0x1c2d5e }, { primary: 0x6c2b22, secondary: 0xf2c879, accent: 0xff9f43, glow: 0xff9f43, cloth: 0x4b1f1b }],
    stats: { hp: 800, mana: 440, atk: 92, armor: 18, speed: 6.4, range: 11.5, as: 1.65 },
    ratings: { 生存: 42, 攻击: 95, 技能: 74, 难度: 42 },
    passive: { name: '风行者', text: '每次普攻叠加 8% 攻速，最多 4 层；满层后射程提升 2 米，移动速度提升 12%。', icon: '风' },
    skills: [
      { key: 'Q', name: '穿云破晓', type: 'arrow', cd: 7, mana: 45, range: 20, radius: 1.2, power: 230, icon: '箭', desc: '蓄力射出超远距离穿透箭，贯穿直线路径上的所有敌人。' },
      { key: 'W', name: '疾风追猎', type: 'windStep', cd: 11, mana: 50, icon: '疾', desc: '净化减速效果并提升 55% 移速与 45% 攻速，持续 4 秒。' },
      { key: 'E', name: '苍穹箭雨', type: 'arrowRain', cd: 13, mana: 80, range: 16, radius: 6.2, power: 58, duration: 3.2, icon: '雨', desc: '向指定区域持续倾泻箭雨，造成多段伤害并减速敌人。' }
    ]
  },
  {
    id: 'support', name: '灵汐', epithet: '青梧鹿灵', role: '辅助', laneRole: '辅助 / 治疗', difficulty: 1,
    title: '万物生息 · 灵泉涤尘', quote: '听，森林正在为勇者歌唱。',
    lore: '青梧古树的化身，鹿角间栖息着碧色灵蝶。法杖由新芽凝成，所到之处藤蔓生长、清泉涌流，治愈伤痕也束缚来敌。',
    colors: { primary: 0x4f9d8b, secondary: 0xe9e2c7, accent: 0x7dffb3, glow: 0x5cffb0, cloth: 0x2d6b62, skin: 0xf6dfd0 },
    skins: [null, { primary: 0x4b5fa8, secondary: 0xd7e4ff, accent: 0x94b8ff, glow: 0x8bb8ff, cloth: 0x303d7a }, { primary: 0x7a5933, secondary: 0xffe8b8, accent: 0xffcf70, glow: 0xffc857, cloth: 0x5b3e20 }],
    stats: { hp: 960, mana: 620, atk: 56, armor: 28, speed: 6.0, range: 8.0, as: 1.05 },
    ratings: { 生存: 72, 攻击: 48, 技能: 94, 难度: 32 },
    passive: { name: '森灵共生', text: '每 5 秒为附近生命最低的友方英雄回复生命；附近友军获得少量移速加成。', icon: '森' },
    skills: [
      { key: 'Q', name: '青藤缠绕', type: 'vine', cd: 8, mana: 55, range: 13, radius: 4.2, power: 145, root: 1.5, icon: '藤', desc: '在目标区域生长藤蔓，伤害并定身敌人 1.5 秒。' },
      { key: 'W', name: '灵泉赐福', type: 'heal', cd: 10, mana: 85, radius: 9, power: 210, icon: '愈', desc: '治疗自身及周围友军，并提高 30% 移动速度持续 3 秒。' },
      { key: 'E', name: '万物结界', type: 'sanctuary', cd: 16, mana: 100, range: 10, radius: 6, power: 45, duration: 5, icon: '界', desc: '展开生命结界，持续治疗友军并灼烧结界内的敌人。' }
    ]
  }
];

export const HERO_MAP = Object.fromEntries(HEROES.map(h => [h.id, h]));

export const ITEMS = [
  { id: 'boots', name: '疾行战靴', icon: '靴', cost: 680, color: '#4fd1c5', stats: { speedPct: 10, armor: 18 }, desc: '移速 +10%，物理防御 +18' },
  { id: 'blade', name: '暗影战刃', icon: '刃', cost: 1500, color: '#f97316', stats: { atk: 48, cdr: 10, armor: 20 }, desc: '攻击 +48，冷却缩减 +10%，防御 +20' },
  { id: 'sword', name: '破军龙剑', icon: '剑', cost: 2400, color: '#ef4444', stats: { atk: 115 }, desc: '物理攻击 +115，巨额爆发' },
  { id: 'staff', name: '星穹法杖', icon: '杖', cost: 1650, color: '#60a5fa', stats: { power: 115, mana: 260, cdr: 12 }, desc: '法强 +115，法力 +260，冷却缩减 +12%' },
  { id: 'armor', name: '玄岩重铠', icon: '甲', cost: 1550, color: '#a3e635', stats: { hp: 620, armor: 75 }, desc: '生命 +620，物理防御 +75' },
  { id: 'bow', name: '逐日神弓', icon: '弓', cost: 2100, color: '#fbbf24', stats: { atk: 65, asPct: 35, range: 1.5 }, desc: '攻击 +65，攻速 +35%，射程 +1.5' },
  { id: 'orb', name: '贤者之书', icon: '典', cost: 2250, color: '#c084fc', stats: { power: 165, hp: 380 }, desc: '法强 +165，生命 +380' },
  { id: 'frost', name: '冰痕之握', icon: '霜', cost: 1750, color: '#67e8f9', stats: { hp: 450, armor: 45, power: 45, cdr: 10 }, desc: '生命 +450，防御 +45，法强 +45，冷却缩减 +10%' },
  { id: 'tome', name: '秘法灵珠', icon: '灵', cost: 1350, color: '#818cf8', stats: { power: 78, mana: 200, cdr: 10 }, desc: '法强 +78，法力 +200，冷却缩减 +10%' },
  { id: 'guardian', name: '贤者庇护', icon: '生', cost: 2000, color: '#fde68a', stats: { hp: 500, armor: 40 }, desc: '生命 +500，防御 +40，致命伤后原地复活（90秒冷却）' }
];

export const RECOMMENDED = {
  titan: ['boots', 'armor', 'frost', 'guardian', 'frost', 'armor'],
  warrior: ['boots', 'blade', 'sword', 'armor', 'guardian', 'frost'],
  assassin: ['boots', 'blade', 'sword', 'blade', 'guardian', 'sword'],
  mage: ['tome', 'staff', 'orb', 'staff', 'orb', 'guardian'],
  marksman: ['bow', 'blade', 'sword', 'bow', 'armor', 'guardian'],
  support: ['tome', 'frost', 'staff', 'boots', 'guardian', 'orb']
};

export const BUILD_POOLS = {
  titan: ['boots', 'armor', 'frost', 'guardian'],
  warrior: ['boots', 'blade', 'sword', 'armor', 'guardian', 'frost'],
  assassin: ['boots', 'blade', 'sword', 'guardian'],
  mage: ['tome', 'staff', 'orb', 'frost', 'guardian'],
  marksman: ['bow', 'blade', 'sword', 'armor', 'guardian'],
  support: ['tome', 'frost', 'staff', 'orb', 'armor', 'boots', 'guardian']
};

export const HERO_DAMAGE_STYLE = { titan: 'tank', warrior: 'ad', assassin: 'ad', mage: 'ap', marksman: 'ad', support: 'ap' };

export function skillDamage(heroUnit, skill) {
  const style = HERO_DAMAGE_STYLE[heroUnit.heroId] || (heroUnit.hero.role === '法师' || heroUnit.hero.role === '辅助' ? 'ap' : 'ad');
  const scale = skill.type === 'meteor' || skill.type === 'execute' ? 1.5 : 1.12;
  const atk = heroUnit.attack || 0, ap = heroUnit.power || 0;
  const atkPart = style === 'ap' ? atk * 0.22 : atk * (style === 'tank' ? 0.78 : 0.92);
  const powerPart = style === 'ap' ? ap * scale : ap * 0.35;
  return (skill.power + atkPart + powerPart) * (1 + (heroUnit.level - 1) * 0.065);
}
