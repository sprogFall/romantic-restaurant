import { BoardCell, BoardSlot } from './types';
import { nextInstanceId } from './catalog';

export const WINTER_COLS = 6;
export const WINTER_ROWS = 7;
export const WINTER_SIZE = WINTER_COLS * WINTER_ROWS;

export const SLEIGH_COLS = 7;
export const SLEIGH_ROWS = 9;
export const SLEIGH_SIZE = SLEIGH_COLS * SLEIGH_ROWS;

export const MAX_EVENT_ENERGY = 150;
export const EVENT_ENERGY_REGEN_MS = 180 * 1000; // 1 every 3 min

export interface EventItemDef {
  id: string;
  name: string;
  desc: string;
  board: 'winter' | 'sleigh' | 'both';
  chain?: 'knit' | 'sleigh' | 'energy' | 'special';
  level: number;
  nextId?: string;
  isGenerator?: boolean;
  isCatCollector?: boolean;
  /** Reward granted on direct tap (consumes cell) */
  tapReward?: {
    kind: 'eventEnergy' | 'tokens' | 'coins' | 'gems' | 'cookies';
    amount: number;
  };
  dropPool?: Array<{ itemId: string; weight: number }>;
}

export const EVENT_ITEMS: Record<string, EventItemDef> = {
  // --- Winter Companion 6x7 Knit Chain (Hero progression strip in Image #2) ---
  w_cane: { id: 'w_cane', name: '红结糖果拐杖', desc: '甜甜的圣诞拐杖，合成为彩球挂饰。', board: 'winter', chain: 'knit', level: 1, nextId: 'w_bauble' },
  w_bauble: { id: 'w_bauble', name: '金叶圣诞彩球', desc: '闪亮圆球，合成为驯鹿耳罩。', board: 'winter', chain: 'knit', level: 2, nextId: 'w_earmuffs' },
  w_earmuffs: { id: 'w_earmuffs', name: '驯鹿绒毛耳罩', desc: '暖呼呼的冬日耳罩，合成为冬日手套。', board: 'winter', chain: 'knit', level: 3, nextId: 'w_mitten' },
  w_mitten: { id: 'w_mitten', name: '冬日针织手套', desc: '绣着红莓的白手套，合成为礼物长袜。', board: 'winter', chain: 'knit', level: 4, nextId: 'w_stocking' },
  w_stocking: { id: 'w_stocking', name: '满载礼物长袜', desc: '装满小礼物的红长袜，合成为圣诞帽。', board: 'winter', chain: 'knit', level: 5, nextId: 'w_hat' },
  w_hat: { id: 'w_hat', name: '绒球圣诞帽', desc: '软绵绵的红色圣诞帽，合成为铃铛雪地靴。', board: 'winter', chain: 'knit', level: 6, nextId: 'w_boots' },
  w_boots: { id: 'w_boots', name: '铃铛驯鹿雪靴', desc: '最高级节日暖靴！点击可领 40 探险体力。', board: 'winter', chain: 'knit', level: 7, tapReward: { kind: 'eventEnergy', amount: 40 } },

  w_gen_yarn: {
    id: 'w_gen_yarn',
    name: '彩色毛线筐',
    desc: '点击消耗 2 探险体力，产出毛线球与节日织物。',
    board: 'winter',
    chain: 'special',
    level: 1,
    isGenerator: true,
    dropPool: [
      { itemId: 'w_yarn', weight: 46 },
      { itemId: 'w_cane', weight: 32 },
      { itemId: 'w_bauble', weight: 14 },
      { itemId: 'w_wink', weight: 8 },
    ],
  },
  w_yarn: { id: 'w_yarn', name: '红白毛线球', desc: '两团毛线可合成糖果拐杖。', board: 'winter', chain: 'special', level: 1, nextId: 'w_cane' },
  w_ginger: { id: 'w_ginger', name: '姜饼烘焙师', desc: '点击收获 +15 姜饼进度与 12 金币。', board: 'winter', chain: 'special', level: 1, tapReward: { kind: 'cookies', amount: 15 } },
  w_blonde: { id: 'w_blonde', name: '温妮曲奇', desc: '合成为笑脸曲奇，或点击得 +10 姜饼。', board: 'winter', chain: 'special', level: 1, nextId: 'w_wink', tapReward: { kind: 'cookies', amount: 10 } },
  w_wink: { id: 'w_wink', name: '眨眼笑脸饼干', desc: '点击收获 +18 姜饼进度！', board: 'winter', chain: 'special', level: 2, tapReward: { kind: 'cookies', amount: 18 } },
  w_snowman: { id: 'w_snowman', name: '雪人挂牌', desc: '合成可爱的冰企鹅摆件，或点击 +10 体力。', board: 'winter', chain: 'special', level: 1, nextId: 'w_penguin', tapReward: { kind: 'eventEnergy', amount: 10 } },
  w_apple: { id: 'w_apple', name: '平安夜红苹果', desc: '香甜脆苹果，点击直接 +12 探险体力。', board: 'both', chain: 'special', level: 1, tapReward: { kind: 'eventEnergy', amount: 12 } },
  w_cat_gem: { id: 'w_cat_gem', name: '粉猫水晶', desc: '稀有的粉水晶猫猫，点击 +15 宝石！', board: 'both', chain: 'special', level: 1, tapReward: { kind: 'gems', amount: 15 } },
  w_ruby: { id: 'w_ruby', name: '金座红宝石', desc: '璀璨的红宝石，点击 +25 宝石！', board: 'both', chain: 'special', level: 2, tapReward: { kind: 'gems', amount: 25 } },
  w_potion: { id: 'w_potion', name: '紫光能量瓶', desc: '点击立即恢复 +22 探险体力。', board: 'winter', chain: 'energy', level: 1, tapReward: { kind: 'eventEnergy', amount: 22 } },
  w_penguin: { id: 'w_penguin', name: '冰晶小企鹅', desc: '萌萌的冰雕企鹅，点击 +20 姜饼！', board: 'winter', chain: 'special', level: 2, tapReward: { kind: 'cookies', amount: 20 } },

  // --- Sleigh Upgrade 7x9 Board Hero Chain (Image #3) ---
  s_sleigh: { id: 's_sleigh', name: '经典圣诞雪橇', desc: '拖拽两架雪橇合成为礼物卡车！', board: 'sleigh', chain: 'sleigh', level: 1, nextId: 's_truck' },
  s_truck: { id: 's_truck', name: '节日礼物卡车', desc: '装载礼物的红色卡车，合成为热气球！', board: 'sleigh', chain: 'sleigh', level: 2, nextId: 's_balloon' },
  s_balloon: { id: 's_balloon', name: '雪花热气球', desc: '升空派对热气球，合成为螺旋桨飞机！', board: 'sleigh', chain: 'sleigh', level: 3, nextId: 's_plane' },
  s_plane: { id: 's_plane', name: '红翼螺旋桨机', desc: '翱翔雪夜的红色双翼机，合成为太空火箭！', board: 'sleigh', chain: 'sleigh', level: 4, nextId: 's_rocket' },
  s_rocket: { id: 's_rocket', name: '圣诞星际火箭', desc: '冲向云霄的火箭雪橇，合成为神秘飞碟！', board: 'sleigh', chain: 'sleigh', level: 5, nextId: 's_ufo' },
  s_ufo: { id: 's_ufo', name: '奇遇绿光飞碟', desc: '终极载具！点击领取 +60 宝石大奖。', board: 'sleigh', chain: 'sleigh', level: 6, tapReward: { kind: 'gems', amount: 60 } },

  // --- Sleigh Energy Potions / Teapots ---
  s_teapot: { id: 's_teapot', name: '青璃能量壶', desc: '两把可合成能量试管，或点击 +2 投掷币。', board: 'sleigh', chain: 'energy', level: 1, nextId: 's_vial', tapReward: { kind: 'tokens', amount: 2 } },
  s_vial: { id: 's_vial', name: '蓝光能量管', desc: '两支可合成星光瓶，或点击 +5 投掷币。', board: 'sleigh', chain: 'energy', level: 2, nextId: 's_star_potion', tapReward: { kind: 'tokens', amount: 5 } },
  s_star_potion: { id: 's_star_potion', name: '星光能量瓶', desc: '点击立即获得 +12 投掷币！', board: 'sleigh', chain: 'energy', level: 3, tapReward: { kind: 'tokens', amount: 12 } },

  // --- Sleigh Specials & Rewards ---
  s_sack: { id: 's_sack', name: '圣诞礼物麻袋', desc: '点击获得 +8 投掷币与惊喜能量。', board: 'sleigh', chain: 'special', level: 1, tapReward: { kind: 'tokens', amount: 8 } },
  s_sweater: { id: 's_sweater', name: '雪花圣诞毛衣', desc: '温暖针织毛衣！已同步计入进度回馈。', board: 'sleigh', chain: 'special', level: 1, nextId: 's_sack' },
  s_ring: { id: 's_ring', name: '粉钻红宝戒', desc: '两枚钻戒合成为棱镜钻石！', board: 'sleigh', chain: 'special', level: 1, nextId: 's_prism' },
  s_prism: { id: 's_prism', name: '虹彩棱镜水晶', desc: '点击立即领取 +30 宝石！', board: 'sleigh', chain: 'special', level: 2, tapReward: { kind: 'gems', amount: 30 } },
  s_card_pack: { id: 's_card_pack', name: '紫星盲盒卡包', desc: '点击开启 +25 金币 & 10 宝石体验奖励。', board: 'sleigh', chain: 'special', level: 1, tapReward: { kind: 'gems', amount: 10 } },
  s_ticket: { id: 's_ticket', name: '幸运游园券', desc: '点击兑换 +6 投掷币！', board: 'sleigh', chain: 'special', level: 1, tapReward: { kind: 'tokens', amount: 6 } },
  s_chest: { id: 's_chest', name: '满载黄金宝箱', desc: '点击开启 +80 探险体力或金币大奖！', board: 'sleigh', chain: 'special', level: 2, tapReward: { kind: 'coins', amount: 80 } },
  s_cat_collector: {
    id: 's_cat_collector',
    name: '驯鹿猫猫收集官',
    desc: '把需求物品拖给猫猫，可立即获得大宝箱与投掷币！',
    board: 'sleigh',
    chain: 'special',
    level: 1,
    isCatCollector: true,
  },
  coin_1: { id: 'coin_1', name: '闪亮金币', desc: '点击收取 +12 金币。', board: 'sleigh', chain: 'special', level: 1, nextId: 'coin_pile', tapReward: { kind: 'coins', amount: 12 } },
  coin_pile: { id: 'coin_pile', name: '满满金币堆', desc: '点击收取 +45 金币！', board: 'sleigh', chain: 'special', level: 2, tapReward: { kind: 'coins', amount: 45 } },
};

export const WINTER_CHAIN_ORDER = [
  'w_cane', 'w_bauble', 'w_earmuffs', 'w_mitten', 'w_stocking', 'w_hat', 'w_boots',
];

export const SLEIGH_CHAIN_ORDER = [
  's_sleigh', 's_truck', 's_balloon', 's_plane', 's_rocket', 's_ufo',
];

export interface AdventureNode {
  id: string;
  title: string;
  x: number; // 0..1 on map
  y: number; // 0..1 on map
  costPerHit: number;
  maxHits: number;
  rewardKind: 'coins' | 'gems' | 'energy' | 'chest' | 'tokens';
  rewardAmount: number;
  rewardLabel: string;
  unlockAfter?: string;
}

export const ADVENTURE_NODES: AdventureNode[] = [
  { id: 'n_snow_pile', title: '雪堆小路', x: 0.66, y: 0.85, costPerHit: 8, maxHits: 2, rewardKind: 'coins', rewardAmount: 40, rewardLabel: '+40 金币' },
  { id: 'n_snowman', title: '开心雪人礼盒', x: 0.26, y: 0.77, costPerHit: 10, maxHits: 3, rewardKind: 'energy', rewardAmount: 30, rewardLabel: '+30 体力', unlockAfter: 'n_snow_pile' },
  { id: 'n_workshop', title: '姜饼工坊大门', x: 0.62, y: 0.56, costPerHit: 12, maxHits: 3, rewardKind: 'chest', rewardAmount: 1, rewardLabel: '宝箱 +60金+15钻', unlockAfter: 'n_snowman' },
  { id: 'n_candy_pillar', title: '糖果灯柱宝堆', x: 0.76, y: 0.43, costPerHit: 12, maxHits: 3, rewardKind: 'tokens', rewardAmount: 10, rewardLabel: '+10 投掷币', unlockAfter: 'n_workshop' },
  { id: 'n_bear', title: '冬日松林礼堆', x: 0.36, y: 0.36, costPerHit: 10, maxHits: 3, rewardKind: 'gems', rewardAmount: 20, rewardLabel: '+20 宝石', unlockAfter: 'n_candy_pillar' },
  { id: 'n_ice_crystal', title: '蓝冰矿簇', x: 0.22, y: 0.28, costPerHit: 14, maxHits: 3, rewardKind: 'tokens', rewardAmount: 14, rewardLabel: '+14 投掷币', unlockAfter: 'n_bear' },
  { id: 'n_star_lamp', title: '星光山顶秘宝', x: 0.48, y: 0.20, costPerHit: 16, maxHits: 3, rewardKind: 'chest', rewardAmount: 1, rewardLabel: '终极大宝箱!', unlockAfter: 'n_ice_crystal' },
];

export interface AdventureTask {
  id: string;
  title: string;
  target: number;
  kind: 'nodes' | 'merges' | 'cookies';
  rewardLabel: string;
  rewardKind: 'energy' | 'gems' | 'tokens';
  rewardAmount: number;
}

export const ADVENTURE_TASKS: AdventureTask[] = [
  { id: 't_clear_1', title: '清理 2 处秘境障碍', target: 2, kind: 'nodes', rewardLabel: '+25 体力', rewardKind: 'energy', rewardAmount: 25 },
  { id: 't_clear_4', title: '清理 4 处秘境障碍', target: 4, kind: 'nodes', rewardLabel: '+10 投掷币', rewardKind: 'tokens', rewardAmount: 10 },
  { id: 't_merge_3', title: '在冬日棋盘合成 3 次', target: 3, kind: 'merges', rewardLabel: '+18 宝石', rewardKind: 'gems', rewardAmount: 18 },
  { id: 't_cookie_40', title: '收集 40 个姜饼圣诞树', target: 40, kind: 'cookies', rewardLabel: '+35 体力', rewardKind: 'energy', rewardAmount: 35 },
];

export interface PassMilestone {
  id: string;
  unlockItemId: string;
  label: string;
  freeReward: { kind: 'energy' | 'gems' | 'tokens' | 'coins'; amount: number; label: string };
  vipReward: { kind: 'energy' | 'gems' | 'tokens' | 'coins'; amount: number; label: string };
}

export const PASS_MILESTONES: PassMilestone[] = [
  {
    id: 'm_sleigh',
    unlockItemId: 's_sleigh',
    label: '解锁该棋子',
    freeReward: { kind: 'energy', amount: 25, label: '25' },
    vipReward: { kind: 'gems', amount: 25, label: '25' },
  },
  {
    id: 'm_truck',
    unlockItemId: 's_truck',
    label: '解锁该棋子',
    freeReward: { kind: 'tokens', amount: 6, label: '6' },
    vipReward: { kind: 'energy', amount: 60, label: '60' },
  },
  {
    id: 'm_balloon',
    unlockItemId: 's_balloon',
    label: '解锁该棋子',
    freeReward: { kind: 'coins', amount: 80, label: '80' },
    vipReward: { kind: 'gems', amount: 40, label: '40' },
  },
  {
    id: 'm_rocket',
    unlockItemId: 's_rocket',
    label: '解锁该棋子',
    freeReward: { kind: 'gems', amount: 18, label: '18' },
    vipReward: { kind: 'gems', amount: 50, label: '50' },
  },
  {
    id: 'm_sweater',
    unlockItemId: 's_sweater',
    label: '解锁该棋子',
    freeReward: { kind: 'tokens', amount: 10, label: '10' },
    vipReward: { kind: 'coins', amount: 180, label: '180' },
  },
  {
    id: 'm_ufo',
    unlockItemId: 's_ufo',
    label: '解锁该棋子',
    freeReward: { kind: 'energy', amount: 150, label: '150' },
    vipReward: { kind: 'gems', amount: 100, label: 'XL 100' },
  },
];

export function makeEventCell(itemId: string, locked = false): BoardCell {
  return {
    instanceId: nextInstanceId('ev'),
    itemId,
    locked,
    spawnedAt: Date.now(),
  };
}

/** Faithful 6x7 green companion board layout matching Image #2 */
export function createInitialWinterBoard(): BoardSlot[] {
  const b: BoardSlot[] = new Array(WINTER_SIZE).fill(null);
  const put = (col: number, row: number, id: string, locked = false) => {
    b[row * WINTER_COLS + col] = makeEventCell(id, locked);
  };
  put(1, 0, 'w_ginger');
  put(2, 0, 'w_hat');
  put(3, 0, 'w_blonde', true);
  put(4, 0, 'w_mitten', true);
  put(5, 0, 'w_bauble');

  put(1, 1, 'w_potion');
  put(2, 1, 'w_cat_gem');
  put(3, 1, 'w_apple');
  put(4, 1, 'w_ruby');
  put(5, 1, 'w_wink');

  put(0, 2, 'w_mitten', true);
  put(2, 2, 'w_snowman');
  put(3, 2, 'w_blonde', true);
  put(4, 2, 'w_stocking');
  put(5, 2, 'w_gen_yarn');

  put(2, 3, 'w_yarn');
  put(3, 3, 'w_penguin');
  put(4, 3, 'w_mitten', true);

  put(1, 4, 'w_yarn');
  put(4, 4, 'w_cane');
  put(5, 4, 'w_cane');
  return b;
}

/** Faithful 7x9 slate-blue sleigh upgrade board layout matching Image #3 */
export function createInitialSleighBoard(): BoardSlot[] {
  const b: BoardSlot[] = new Array(SLEIGH_SIZE).fill(null);
  const put = (col: number, row: number, id: string, locked = false) => {
    b[row * SLEIGH_COLS + col] = makeEventCell(id, locked);
  };
  put(1, 0, 'coin_1');
  put(2, 0, 's_sleigh', true);
  put(3, 0, 's_ticket');
  put(6, 0, 's_vial');

  put(0, 1, 's_sweater');
  put(5, 1, 'coin_1');

  put(1, 2, 's_vial');
  put(2, 2, 's_sweater');
  put(3, 2, 'coin_pile');

  put(0, 3, 'w_apple');
  put(1, 3, 's_sleigh');
  put(2, 3, 'w_ruby');
  put(3, 3, 's_ring', true);
  put(4, 3, 's_ring', true);

  put(0, 4, 's_teapot', true);
  put(1, 4, 's_sack');
  put(3, 4, 's_plane');
  put(4, 4, 's_chest');
  put(5, 4, 'w_cat_gem');
  put(6, 4, 's_vial');

  put(0, 5, 's_teapot', true);
  put(1, 5, 's_teapot', true);
  put(2, 5, 's_truck');
  put(3, 5, 's_balloon');
  put(4, 5, 's_card_pack');
  put(5, 5, 's_ring');
  put(6, 5, 's_vial');

  put(0, 6, 's_teapot', true);
  put(1, 6, 's_teapot', true);
  put(2, 6, 's_star_potion');
  put(3, 6, 's_rocket');
  put(4, 6, 's_prism');
  put(5, 6, 's_teapot', true);
  put(6, 6, 's_teapot', true);

  put(3, 7, 's_cat_collector');
  put(4, 7, 's_prism');
  put(4, 8, 's_ticket');

  // Pair ready near center for instant gratifying first merge
  put(2, 4, 's_teapot');
  return b;
}

export const SLEIGH_DROP_POOL: Array<{ itemId: string; weight: number }> = [
  { itemId: 's_sleigh', weight: 32 },
  { itemId: 's_teapot', weight: 28 },
  { itemId: 's_sweater', weight: 14 },
  { itemId: 's_ring', weight: 12 },
  { itemId: 's_ticket', weight: 8 },
  { itemId: 'coin_1', weight: 6 },
];

export const SLEIGH_LUCKY_POOL: Array<{ itemId: string; weight: number }> = [
  { itemId: 's_truck', weight: 38 },
  { itemId: 's_balloon', weight: 24 },
  { itemId: 's_vial', weight: 22 },
  { itemId: 's_card_pack', weight: 16 },
];

// --- Snow Carol Season Pass (雪夜欢唱季) ---
export type CarolRewardKind = 'energy' | 'coins' | 'gems' | 'tokens' | 'chest' | 'scissors' | 'seafood_tray' | 'mystery_box';

export interface CarolReward {
  kind: CarolRewardKind;
  amount: number;
  label: string;
}

export interface CarolTierDef {
  tier: number;
  xpRequired: number;
  freeReward: CarolReward;
  vipReward: CarolReward;
}

export interface CarolQuestDef {
  id: string;
  title: string;
  kind: 'orders' | 'merges' | 'chests' | 'scissors';
  target: number;
  xpReward: number;
  starReward: number;
}

export const CAROL_QUESTS: CarolQuestDef[] = [
  { id: 'cq_orders', title: '服务顾客', kind: 'orders', target: 8, xpReward: 375, starReward: 1 },
  { id: 'cq_merges', title: '合并棋子', kind: 'merges', target: 20, xpReward: 150, starReward: 1 },
  { id: 'cq_chests', title: '开启宝箱', kind: 'chests', target: 2, xpReward: 220, starReward: 1 },
  { id: 'cq_scissors', title: '使用剪刀拆分', kind: 'scissors', target: 1, xpReward: 260, starReward: 1 },
];

export const CAROL_CHEST_MILESTONE_TARGET = 11;

export const CAROL_TIERS: CarolTierDef[] = Array.from({ length: 30 }, (_, idx) => {
  const tier = idx + 1;
  const xpRequired = 120 + idx * 35;
  const freeCycle: CarolReward[] = [
    { kind: 'energy', amount: 40, label: '×40' },
    { kind: 'coins', amount: 60, label: '×60' },
    { kind: 'seafood_tray', amount: 1, label: '冰盘' },
    { kind: 'tokens', amount: 6, label: '×6' },
    { kind: 'mystery_box', amount: 1, label: '盲盒' },
    { kind: 'energy', amount: 100, label: '×100' },
  ];
  const vipCycle: CarolReward[] = [
    { kind: 'gems', amount: 15, label: '×15' },
    { kind: 'chest', amount: 1, label: '宝箱' },
    { kind: 'tokens', amount: 12, label: '×12' },
    { kind: 'scissors', amount: 1, label: '剪刀' },
    { kind: 'gems', amount: 25, label: '×25' },
    { kind: 'energy', amount: 120, label: '×120' },
  ];
  return {
    tier,
    xpRequired,
    freeReward: freeCycle[idx % freeCycle.length],
    vipReward: vipCycle[idx % vipCycle.length],
  };
});
