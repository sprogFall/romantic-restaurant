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
    name: '小黄鸭泳圈',
    shortDesc: '呆萌可爱的充气小黄鸭泳圈，合成粉白条纹泳圈。',
    category: 'beach',
    level: 2,
    maxLevel: 6,
    nextId: 'beach_3',
    sellValue: 4,
  },
  beach_3: {
    id: 'beach_3',
    name: '粉白条纹泳圈',
    shortDesc: '超上镜的糖果粉白充气泳圈，合成经典救生圈。',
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
    shortDesc: '阳光下闪闪发光的七彩泳圈，合成礼帽小黄鸭。',
    category: 'beach',
    level: 5,
    maxLevel: 6,
    nextId: 'beach_6',
    sellValue: 32,
  },
  beach_6: {
    id: 'beach_6',
    name: '绅士礼帽小鸭',
    shortDesc: '戴着礼帽和红领结的明星小黄鸭（最高级）。',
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

  // --- Seafood & Harbor Bistro Chain (Lv 1..5) ---
  seafood_1: {
    id: 'seafood_1',
    name: '香脆海盐薯条',
    shortDesc: '现炸金黄的红盒薯条，合成香煎三文鱼排。',
    category: 'seafood',
    level: 1,
    maxLevel: 5,
    nextId: 'seafood_2',
    sellValue: 2,
  },
  seafood_2: {
    id: 'seafood_2',
    name: '香煎三文鱼排',
    shortDesc: '石板嫩煎的挪威三文鱼，合成鲜虾意面。',
    category: 'seafood',
    level: 2,
    maxLevel: 5,
    nextId: 'seafood_3',
    sellValue: 5,
  },
  seafood_3: {
    id: 'seafood_3',
    name: '鲜虾奶油意面',
    shortDesc: '弹牙大虾裹满浓香酱汁，合成华夫早午餐。',
    category: 'seafood',
    level: 3,
    maxLevel: 5,
    nextId: 'seafood_4',
    sellValue: 12,
  },
  seafood_4: {
    id: 'seafood_4',
    name: '黄金华夫套餐',
    shortDesc: '配番茄蘸酱与鲜蔬的丰盛华夫饼，合成海鲜刺身盘。',
    category: 'seafood',
    level: 4,
    maxLevel: 5,
    nextId: 'seafood_5',
    sellValue: 26,
  },
  seafood_5: {
    id: 'seafood_5',
    name: '豪华海鲜刺身盘',
    shortDesc: '冰镇厚切三文鱼与海湾鲜虾拼盘（最高级）。',
    category: 'seafood',
    level: 5,
    maxLevel: 5,
    sellValue: 60,
  },

  // --- Harbor Puppies Chain (Lv 1..5) ---
  pet_1: {
    id: 'pet_1',
    name: '垂耳巴吉度',
    shortDesc: '慵懒可爱的长耳小狗，合成呆萌小巴哥。',
    category: 'pet',
    level: 1,
    maxLevel: 5,
    nextId: 'pet_2',
    sellValue: 3,
  },
  pet_2: {
    id: 'pet_2',
    name: '呆萌小巴哥',
    shortDesc: '歪头卖萌的奶油巴哥犬，合成微笑金毛犬。',
    category: 'pet',
    level: 2,
    maxLevel: 5,
    nextId: 'pet_3',
    sellValue: 7,
  },
  pet_3: {
    id: 'pet_3',
    name: '微笑金毛犬',
    shortDesc: '阳光暖心的海湾大金毛，合成酷酷哈士奇。',
    category: 'pet',
    level: 3,
    maxLevel: 5,
    nextId: 'pet_4',
    sellValue: 15,
  },
  pet_4: {
    id: 'pet_4',
    name: '酷酷小哈士奇',
    shortDesc: '活力满满的雪橇二哈，合成皇家小柯基。',
    category: 'pet',
    level: 4,
    maxLevel: 5,
    nextId: 'pet_5',
    sellValue: 30,
  },
  pet_5: {
    id: 'pet_5',
    name: '皇家柯基萌犬',
    shortDesc: '海港人气最高的短腿小柯基（最高级）。',
    category: 'pet',
    level: 5,
    maxLevel: 5,
    sellValue: 68,
  },

  // --- Interactive Treasure Chest ---
  gift_chest: {
    id: 'gift_chest',
    name: '红金海港宝箱',
    shortDesc: '点击立即开启，爆出 +35 金币、+6 宝石与 +15 体力！',
    category: 'chest',
    level: 1,
    maxLevel: 1,
    sellValue: 0,
    chestRewards: { coins: 35, gems: 6, energy: 15 },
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
  gen_seafood: {
    id: 'gen_seafood',
    name: '海鲜牛皮纸袋',
    shortDesc: '点击消耗体力产出薯条、三文鱼与海鲜大餐食材。',
    category: 'generator',
    level: 1,
    sellValue: 0,
    isGenerator: true,
    maxCharges: 14,
    cooldownSeconds: 45,
    dropPool: [
      { itemId: 'seafood_1', weight: 60 },
      { itemId: 'seafood_2', weight: 28 },
      { itemId: 'seafood_3', weight: 9 },
      { itemId: 'coin_1', weight: 3 },
    ],
    boostedDropPool: [
      { itemId: 'seafood_2', weight: 56 },
      { itemId: 'seafood_3', weight: 31 },
      { itemId: 'seafood_4', weight: 10 },
      { itemId: 'coin_1', weight: 3 },
    ],
  },
  gen_pet: {
    id: 'gen_pet',
    name: '海畔萌宠木屋',
    shortDesc: '点击召唤可爱海港小狗，偶尔还会掉落惊喜宝箱！',
    category: 'generator',
    level: 1,
    sellValue: 0,
    isGenerator: true,
    maxCharges: 10,
    cooldownSeconds: 55,
    dropPool: [
      { itemId: 'pet_1', weight: 66 },
      { itemId: 'pet_2', weight: 28 },
      { itemId: 'gift_chest', weight: 6 },
    ],
    boostedDropPool: [
      { itemId: 'pet_2', weight: 60 },
      { itemId: 'pet_3', weight: 30 },
      { itemId: 'gift_chest', weight: 10 },
    ],
  },
  gen_orange: {
    id: 'gen_orange',
    name: '盆栽橘子树',
    shortDesc: '挂满甜橙的招财小橘树，点击掉落甜点、金币与宝石！',
    category: 'generator',
    level: 1,
    sellValue: 0,
    isGenerator: true,
    maxCharges: 8,
    cooldownSeconds: 60,
    dropPool: [
      { itemId: 'bakery_3', weight: 40 },
      { itemId: 'bakery_7', weight: 18 },
      { itemId: 'coin_1', weight: 28 },
      { itemId: 'gem_1', weight: 14 },
    ],
    boostedDropPool: [
      { itemId: 'bakery_6', weight: 36 },
      { itemId: 'bakery_7', weight: 26 },
      { itemId: 'coin_pile', weight: 22 },
      { itemId: 'gem_1', weight: 16 },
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

/** Rich initial 7x9 board closely echoing the lush Gossip Harbor reference layout */
export function createInitialBoard(): BoardSlot[] {
  const board: BoardSlot[] = new Array(BOARD_SIZE).fill(null);

  const place = (col: number, row: number, itemId: string, locked = false) => {
    const idx = row * BOARD_COLS + col;
    if (idx >= 0 && idx < BOARD_SIZE) {
      board[idx] = createCell(itemId, locked);
    }
  };

  // Row 0: rainbow ring, cookies, corgi, gem, seafood bag, seafood platter, pearl shell
  place(0, 0, 'beach_5');
  place(1, 0, 'bakery_3');
  place(2, 0, 'pet_5');
  place(3, 0, 'gem_1');
  place(4, 0, 'gen_seafood');
  place(5, 0, 'seafood_5');
  place(6, 0, 'shell_5');

  // Row 1: potted orange tree, orange cake, pug, teapot, iced tea
  place(0, 1, 'gen_orange');
  place(1, 1, 'bakery_7');
  place(2, 1, 'pet_2');
  place(3, 1, 'coffee_6');
  place(4, 1, 'coffee_3');

  // Row 2: yellow rubber duck, red gift chest, iced tea, sliced bread, top-hat duck
  place(0, 2, 'beach_2');
  place(1, 2, 'gift_chest');
  place(2, 2, 'coffee_3');
  place(3, 2, 'bakery_2');
  place(4, 2, 'beach_6');

  // Row 3: pebbles, espresso, pink-striped ring, salmon, fries, coin pile, coin
  place(0, 3, 'shell_1');
  place(1, 3, 'coffee_2');
  place(2, 3, 'beach_3');
  place(3, 3, 'seafood_2');
  place(4, 3, 'seafood_1');
  place(5, 3, 'coin_pile');
  place(6, 3, 'coin_1');

  // Row 4: two-tier wedding cake, dough balls, beach tote, shrimp pasta, bread
  place(0, 4, 'bakery_8');
  place(2, 4, 'bakery_1');
  place(3, 4, 'gen_beach');
  place(5, 4, 'seafood_3');
  place(6, 4, 'bakery_2');

  // Row 5: gem pile, coin, waffles, beach life ring, latte, coffee machine, caramel iced coffee
  place(0, 5, 'gem_pile');
  place(1, 5, 'coin_1');
  place(2, 5, 'seafood_4');
  place(3, 5, 'beach_4');
  place(4, 5, 'coffee_4');
  place(5, 5, 'gen_coffee');
  place(6, 5, 'coffee_5', true);

  // Row 6: bagel sandwich, scallop, coffee beans x2, snorkel goggles, locked cake
  place(0, 6, 'bakery_4');
  place(1, 6, 'shell_2');
  place(2, 6, 'coffee_1');
  place(3, 6, 'coffee_1');
  place(4, 6, 'beach_1');
  place(6, 6, 'shell_4', true);

  // Row 7: red bakery basket, dough balls, golden conch, red-roof pet house
  place(1, 7, 'shell_1');
  place(2, 7, 'gen_bakery');
  place(4, 7, 'bakery_1');
  place(5, 7, 'shell_3', true);
  place(6, 7, 'gen_pet');

  // Row 8: adorable harbor puppies row (husky, golden retriever, basset) + starter items
  place(0, 8, 'pet_4');
  place(1, 8, 'pet_3');
  place(2, 8, 'pet_1');
  place(4, 8, 'bakery_3');

  return board;
}
