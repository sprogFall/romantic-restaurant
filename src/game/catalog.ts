import { BoardCell, BoardSlot, CustomerDef, ItemDefinition, RenovationTask } from './types';

export const BOARD_COLS = 7;
export const BOARD_ROWS = 9;
export const BOARD_SIZE = BOARD_COLS * BOARD_ROWS;

export const MAX_ENERGY = 100;
export const ENERGY_REGEN_MS = 90 * 1000; // 1 energy every 90s (cozy pace)
export const INITIAL_STORAGE_CAPACITY = 8;

export const ITEMS: Record<string, ItemDefinition> = {
  // --- Coffee & Tea Chain (Lv 1..8) ---
  coffee_1: {
    id: 'coffee_1',
    name: '烘焙咖啡豆',
    shortDesc: '散发焦糖香气的阿拉比卡咖啡豆，合成为浓缩咖啡。',
    category: 'coffee',
    level: 1,
    maxLevel: 8,
    nextId: 'coffee_2',
    sellValue: 1,
  },
  coffee_2: {
    id: 'coffee_2',
    name: '意式浓缩',
    shortDesc: '醇厚带金黄油脂的小杯浓缩，合成为冰柠檬茶。',
    category: 'coffee',
    level: 2,
    maxLevel: 8,
    nextId: 'coffee_3',
    sellValue: 2,
  },
  coffee_3: {
    id: 'coffee_3',
    name: '冰柠檬红茶',
    shortDesc: '清凉解渴的琥珀色冰茶，合成为拉花拿铁。',
    category: 'coffee',
    level: 3,
    maxLevel: 8,
    nextId: 'coffee_4',
    sellValue: 4,
  },
  coffee_4: {
    id: 'coffee_4',
    name: '海盐拉花拿铁',
    shortDesc: '天蓝陶瓷杯里的丝滑拿铁，顾客最爱的招牌之一。',
    category: 'coffee',
    level: 4,
    maxLevel: 8,
    nextId: 'coffee_5',
    sellValue: 8,
  },
  coffee_5: {
    id: 'coffee_5',
    name: '焦糖雪顶冰咖',
    shortDesc: '奶油与焦糖酱交织的冰咖啡，合成海风茶具。',
    category: 'coffee',
    level: 5,
    maxLevel: 8,
    nextId: 'coffee_6',
    sellValue: 15,
  },
  coffee_6: {
    id: 'coffee_6',
    name: '海风瓷茶壶组',
    shortDesc: '蓝白花纹的午后茶壶与双杯，散发淡淡伯爵茶香。',
    category: 'coffee',
    level: 6,
    maxLevel: 8,
    nextId: 'coffee_7',
    sellValue: 28,
  },
  coffee_7: {
    id: 'coffee_7',
    name: '皇家金边茶盘',
    shortDesc: '镶金边的海畔下午茶套盘，精致又体面。',
    category: 'coffee',
    level: 7,
    maxLevel: 8,
    nextId: 'coffee_8',
    sellValue: 52,
  },
  coffee_8: {
    id: 'coffee_8',
    name: '星光双层茶歇塔',
    shortDesc: '满载马卡龙与司康的顶级茶歇塔（最高级）。',
    category: 'coffee',
    level: 8,
    maxLevel: 8,
    sellValue: 95,
  },

  // --- Bakery & Dessert Chain (Lv 1..8) ---
  bakery_1: {
    id: 'bakery_1',
    name: '柔软小面团',
    shortDesc: '撒上薄粉的发酵面团，合成金黄吐司面包。',
    category: 'bakery',
    level: 1,
    maxLevel: 8,
    nextId: 'bakery_2',
    sellValue: 1,
  },
  bakery_2: {
    id: 'bakery_2',
    name: '金黄切片面包',
    shortDesc: '刚出炉的外脆里软面包，合成黄油曲奇。',
    category: 'bakery',
    level: 2,
    maxLevel: 8,
    nextId: 'bakery_3',
    sellValue: 2,
  },
  bakery_3: {
    id: 'bakery_3',
    name: '海畔黄油曲奇',
    shortDesc: '香酥掉渣的圆曲奇，合成鲜嫩贝果堡。',
    category: 'bakery',
    level: 3,
    maxLevel: 8,
    nextId: 'bakery_4',
    sellValue: 4,
  },
  bakery_4: {
    id: 'bakery_4',
    name: '煎蛋贝果三明治',
    shortDesc: '芝麻贝果夹着流心煎蛋与生菜，元气早午餐。',
    category: 'bakery',
    level: 4,
    maxLevel: 8,
    nextId: 'bakery_5',
    sellValue: 8,
  },
  bakery_5: {
    id: 'bakery_5',
    name: '总汇三角三明治',
    shortDesc: '层层饱满的经典总汇，顶上点缀红樱桃。',
    category: 'bakery',
    level: 5,
    maxLevel: 8,
    nextId: 'bakery_6',
    sellValue: 15,
  },
  bakery_6: {
    id: 'bakery_6',
    name: '彩虹纸杯蛋糕',
    shortDesc: '柑橘糖霜与彩色糖针点缀的松软纸杯蛋糕。',
    category: 'bakery',
    level: 6,
    maxLevel: 8,
    nextId: 'bakery_7',
    sellValue: 28,
  },
  bakery_7: {
    id: 'bakery_7',
    name: '橙香鲜奶蛋糕',
    shortDesc: '绵密戚风搭配鲜奶油与甜橙片，甜而不腻。',
    category: 'bakery',
    level: 7,
    maxLevel: 8,
    nextId: 'bakery_8',
    sellValue: 52,
  },
  bakery_8: {
    id: 'bakery_8',
    name: '浪漫花朵双层蛋糕',
    shortDesc: '点缀金色糖花的双层庆典蛋糕（最高级）。',
    category: 'bakery',
    level: 8,
    maxLevel: 8,
    sellValue: 95,
  },

  // --- Beach / Floaties Chain (Lv 1..6) ---
  beach_1: {
    id: 'beach_1',
    name: '蓝黄潜水镜',
    shortDesc: '海湾浮潜必备的清爽潜水镜，合成救生背心。',
    category: 'beach',
    level: 1,
    maxLevel: 6,
    nextId: 'beach_2',
    sellValue: 2,
  },
  beach_2: {
    id: 'beach_2',
    name: '青蓝救生背心',
    shortDesc: '轻便又安心的沙滩背心，合成兔耳游泳圈。',
    category: 'beach',
    level: 2,
    maxLevel: 6,
    nextId: 'beach_3',
    sellValue: 4,
  },
  beach_3: {
    id: 'beach_3',
    name: '粉兔耳泳圈',
    shortDesc: '超上镜的粉色兔耳充气泳圈，合成经典救生圈。',
    category: 'beach',
    level: 3,
    maxLevel: 6,
    nextId: 'beach_4',
    sellValue: 8,
  },
  beach_4: {
    id: 'beach_4',
    name: '经典红白救生圈',
    shortDesc: '海港标志性的红白救生圈，合成彩虹泳圈。',
    category: 'beach',
    level: 4,
    maxLevel: 6,
    nextId: 'beach_5',
    sellValue: 16,
  },
  beach_5: {
    id: 'beach_5',
    name: '夏日彩虹泳圈',
    shortDesc: '阳光下闪闪发光的七彩泳圈，合成火烈鸟浮排。',
    category: 'beach',
    level: 5,
    maxLevel: 6,
    nextId: 'beach_6',
    sellValue: 32,
  },
  beach_6: {
    id: 'beach_6',
    name: '梦幻火烈鸟浮排',
    shortDesc: '度假风拉满的奢华火烈鸟泳圈（最高级）。',
    category: 'beach',
    level: 6,
    maxLevel: 6,
    sellValue: 64,
  },

  // --- Shells Chain (bonus collectible drops) ---
  shell_1: {
    id: 'shell_1',
    name: '潮汐鹅卵石',
    shortDesc: '海浪打磨光滑的小石子，合成扇贝壳。',
    category: 'shell',
    level: 1,
    maxLevel: 5,
    nextId: 'shell_2',
    sellValue: 2,
  },
  shell_2: {
    id: 'shell_2',
    name: '珊瑚扇贝壳',
    shortDesc: '带着暖橙条纹的扇贝壳，合成螺旋海螺。',
    category: 'shell',
    level: 2,
    maxLevel: 5,
    nextId: 'shell_3',
    sellValue: 5,
  },
  shell_3: {
    id: 'shell_3',
    name: '金纹螺旋海螺',
    shortDesc: '贴在耳边能听见浪声，合成发光珊瑚螺。',
    category: 'shell',
    level: 3,
    maxLevel: 5,
    nextId: 'shell_4',
    sellValue: 12,
  },
  shell_4: {
    id: 'shell_4',
    name: '绯色珊瑚螺',
    shortDesc: '罕见的礁石珊瑚螺，合成珍珠蛤贝。',
    category: 'shell',
    level: 4,
    maxLevel: 5,
    nextId: 'shell_5',
    sellValue: 25,
  },
  shell_5: {
    id: 'shell_5',
    name: '海光珍珠贝',
    shortDesc: '孕育着莹润珍珠的珍稀贝壳（最高级）。',
    category: 'shell',
    level: 5,
    maxLevel: 5,
    sellValue: 55,
  },

  // --- Coins & Gems (tappable collectibles + mergeable!) ---
  coin_1: {
    id: 'coin_1',
    name: '闪亮金币',
    shortDesc: '点击直接收入囊中，或两个合成更高价值金币堆！',
    category: 'coin',
    level: 1,
    maxLevel: 2,
    nextId: 'coin_pile',
    sellValue: 0,
    collectType: 'coins',
    collectAmount: 8,
  },
  coin_pile: {
    id: 'coin_pile',
    name: '满满金币堆',
    shortDesc: '沉甸甸的一大叠金币，点击收取 +25 金币！',
    category: 'coin',
    level: 2,
    maxLevel: 2,
    sellValue: 0,
    collectType: 'coins',
    collectAmount: 25,
  },
  gem_1: {
    id: 'gem_1',
    name: '粉红小宝石',
    shortDesc: '晶莹剔透的宝石，合成大宝石堆更划算！',
    category: 'gem',
    level: 1,
    maxLevel: 2,
    nextId: 'gem_pile',
    sellValue: 0,
    collectType: 'gems',
    collectAmount: 2,
  },
  gem_pile: {
    id: 'gem_pile',
    name: '璀璨宝石簇',
    shortDesc: '闪耀夺目的宝石簇，点击收取 +8 宝石！',
    category: 'gem',
    level: 2,
    maxLevel: 2,
    sellValue: 0,
    collectType: 'gems',
    collectAmount: 8,
  },

  // --- Generators ---
  gen_coffee: {
    id: 'gen_coffee',
    name: '复古咖啡机',
    shortDesc: '点击消耗体力产出咖啡与茶饮材料。',
    category: 'generator',
    level: 1,
    sellValue: 0,
    isGenerator: true,
    maxCharges: 14,
    cooldownSeconds: 45,
    dropPool: [
      { itemId: 'coffee_1', weight: 62 },
      { itemId: 'coffee_2', weight: 28 },
      { itemId: 'coffee_3', weight: 7 },
      { itemId: 'coin_1', weight: 3 },
    ],
    boostedDropPool: [
      { itemId: 'coffee_2', weight: 58 },
      { itemId: 'coffee_3', weight: 30 },
      { itemId: 'coffee_4', weight: 9 },
      { itemId: 'coin_1', weight: 3 },
    ],
  },
  gen_bakery: {
    id: 'gen_bakery',
    name: '红色烘焙菜篮',
    shortDesc: '点击消耗体力产出面团、曲奇与甜点食材。',
    category: 'generator',
    level: 1,
    sellValue: 0,
    isGenerator: true,
    maxCharges: 14,
    cooldownSeconds: 45,
    dropPool: [
      { itemId: 'bakery_1', weight: 60 },
      { itemId: 'bakery_2', weight: 28 },
      { itemId: 'bakery_3', weight: 9 },
      { itemId: 'coin_1', weight: 3 },
    ],
    boostedDropPool: [
      { itemId: 'bakery_2', weight: 56 },
      { itemId: 'bakery_3', weight: 31 },
      { itemId: 'bakery_4', weight: 10 },
      { itemId: 'coin_1', weight: 3 },
    ],
  },
  gen_beach: {
    id: 'gen_beach',
    name: '海滨度假手提袋',
    shortDesc: '点击消耗体力产出泳圈装备与海边贝壳。',
    category: 'generator',
    level: 1,
    sellValue: 0,
    isGenerator: true,
    maxCharges: 12,
    cooldownSeconds: 50,
    dropPool: [
      { itemId: 'beach_1', weight: 50 },
      { itemId: 'beach_2', weight: 18 },
      { itemId: 'shell_1', weight: 22 },
      { itemId: 'shell_2', weight: 7 },
      { itemId: 'gem_1', weight: 3 },
    ],
    boostedDropPool: [
      { itemId: 'beach_2', weight: 46 },
      { itemId: 'beach_3', weight: 24 },
      { itemId: 'shell_2', weight: 20 },
      { itemId: 'shell_3', weight: 7 },
      { itemId: 'gem_1', weight: 3 },
    ],
  },
};

export const CUSTOMERS: Record<'leo' | 'maya' | 'nora' | 'claire', CustomerDef> = {
  leo: { id: 'leo', name: '阿泰', title: '海港烘焙师' },
  maya: { id: 'maya', name: '小夏', title: '冲浪设计师' },
  nora: { id: 'nora', name: '林奶奶', title: '老街邻居' },
  claire: { id: 'claire', name: '温妮', title: '咖啡馆店长' },
};

export const RENOVATION_TASKS: RenovationTask[] = [
  {
    id: 'clean_deck',
    title: '清扫木质露台',
    description: '扫除落叶与旧木箱，露出阳光洒满的海景地板。',
    cost: 40,
    xpReward: 15,
    x: 0.48,
    y: 0.72,
    badgeIcon: 'sparkles',
  },
  {
    id: 'awning_fix',
    title: '更换蓝白遮阳棚',
    description: '换上崭新的奶白与天蓝木质条纹棚顶，抵挡海边烈日。',
    cost: 80,
    xpReward: 25,
    x: 0.5,
    y: 0.24,
    badgeIcon: 'home',
  },
  {
    id: 'coffee_bar',
    title: '升级黄铜咖啡吧台',
    description: '摆上闪亮的意式咖啡机与陶瓷杯架，香气飘满海湾。',
    cost: 120,
    xpReward: 30,
    x: 0.24,
    y: 0.48,
    badgeIcon: 'cafe',
  },
  {
    id: 'tables_umbrellas',
    title: '添置海蓝遮阳伞桌',
    description: '摆放圆润木桌与天蓝遮阳伞，让客人惬意看海。',
    cost: 160,
    xpReward: 35,
    x: 0.74,
    y: 0.54,
    badgeIcon: 'umbrella',
  },
  {
    id: 'flower_boxes',
    title: '装点缤纷花箱',
    description: '在栏杆边种满粉嫩与明黄的小花，增添浪漫气息。',
    cost: 210,
    xpReward: 40,
    x: 0.2,
    y: 0.68,
    badgeIcon: 'flower',
  },
  {
    id: 'fairy_lights',
    title: '挂起星光串灯',
    description: '在棚檐拉起温暖柔和的小彩灯，夜晚也超浪漫。',
    cost: 260,
    xpReward: 50,
    x: 0.68,
    y: 0.31,
    badgeIcon: 'sunny',
  },
  {
    id: 'terracotta_pots',
    title: '布置陶土绿植',
    description: '摆上茂盛的地中海盆栽，把海风与绿意请进小馆。',
    cost: 320,
    xpReward: 60,
    x: 0.82,
    y: 0.74,
    badgeIcon: 'leaf',
  },
  {
    id: 'grand_reopen',
    title: '海畔小馆盛大焕新',
    description: '一切准备就绪！开启属于你的浪漫海湾黄金时刻。',
    cost: 400,
    xpReward: 100,
    x: 0.5,
    y: 0.46,
    badgeIcon: 'star',
  },
];

let uidCounter = 1;
export function nextInstanceId(prefix = 'it'): string {
  uidCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${uidCounter.toString(36)}`;
}

export function createCell(itemId: string, locked = false): BoardCell {
  const def = ITEMS[itemId];
  return {
    instanceId: nextInstanceId(),
    itemId,
    locked,
    charges: def?.isGenerator ? def.maxCharges : undefined,
    spawnedAt: Date.now(),
  };
}

/** Rich initial 7x9 board reminiscent of the sunny harbor reference layout */
export function createInitialBoard(): BoardSlot[] {
  const board: BoardSlot[] = new Array(BOARD_SIZE).fill(null);

  const place = (col: number, row: number, itemId: string, locked = false) => {
    const idx = row * BOARD_COLS + col;
    if (idx >= 0 && idx < BOARD_SIZE) {
      board[idx] = createCell(itemId, locked);
    }
  };

  // Top rows: light goodies & open space for effortless merging
  place(0, 0, 'shell_3');
  place(1, 0, 'bakery_3');
  place(3, 0, 'gem_1');
  place(4, 0, 'beach_1');
  place(6, 0, 'coffee_3');

  place(1, 1, 'bakery_6');
  place(2, 1, 'bakery_1');
  place(5, 1, 'bakery_1');
  place(6, 1, 'coffee_3');

  // Middle rows: appetizing colorful items matching order targets + merge pairs
  place(0, 2, 'shell_4');
  place(1, 2, 'bakery_7');
  place(2, 2, 'bakery_3');
  place(3, 2, 'coin_pile');
  place(4, 2, 'beach_4');
  place(5, 2, 'beach_4');
  place(6, 2, 'beach_5');

  place(0, 3, 'shell_1');
  place(1, 3, 'shell_2');
  place(2, 3, 'coffee_4');
  place(3, 3, 'coin_1');
  place(4, 3, 'coin_1');
  place(5, 3, 'coffee_6');
  place(6, 3, 'bakery_2');

  place(0, 4, 'bakery_8', true);
  place(2, 4, 'bakery_4');
  place(4, 4, 'bakery_5');
  place(5, 4, 'beach_3');
  place(6, 4, 'beach_2');

  // Lower rows: coffee / bakery / beach pairs + generators at easy thumb reach
  place(0, 5, 'gem_1');
  place(1, 5, 'coffee_4');
  place(3, 5, 'coffee_2');
  place(4, 5, 'coffee_2');
  place(5, 5, 'gen_coffee');
  place(6, 5, 'gem_pile');

  place(0, 6, 'bakery_4');
  place(1, 6, 'shell_1');
  place(2, 6, 'coffee_1');
  place(3, 6, 'coffee_1');
  place(5, 6, 'coffee_5', true);

  place(1, 7, 'shell_2');
  place(2, 7, 'gen_bakery');
  place(4, 7, 'gen_beach');
  place(5, 7, 'beach_1');
  place(6, 7, 'shell_3', true);

  // Bottom corners left slightly open with a few starters
  place(0, 8, 'bakery_2');
  place(3, 8, 'shell_1');
  place(4, 8, 'bakery_1');

  return board;
}
