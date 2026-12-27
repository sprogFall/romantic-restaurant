import { BoardCell, BoardSlot, CustomerDef, ItemCategory, ItemDefinition, RenovationTask } from './types';

export const BOARD_COLS = 7;
export const BOARD_ROWS = 9;
export const BOARD_SIZE = BOARD_COLS * BOARD_ROWS;

export const MAX_ENERGY = 100;
export const ENERGY_REGEN_MS = 90 * 1000; // 1 energy every 90s (cozy pace)
export const INITIAL_STORAGE_CAPACITY = 8;

type ChainSeed = {
  id: string;
  name: string;
  shortDesc: string;
  sellValue: number;
};

function buildLinearChain(
  category: ItemCategory,
  seeds: ChainSeed[],
  sourceChain?: string[]
): Record<string, ItemDefinition> {
  const out: Record<string, ItemDefinition> = {};
  const maxLevel = seeds.length;
  for (let i = 0; i < seeds.length; i += 1) {
    const s = seeds[i];
    out[s.id] = {
      id: s.id,
      name: s.name,
      shortDesc: s.shortDesc,
      category,
      level: i + 1,
      maxLevel,
      prevId: i > 0 ? seeds[i - 1].id : undefined,
      nextId: i < seeds.length - 1 ? seeds[i + 1].id : undefined,
      sellValue: s.sellValue,
      sourceChain,
    };
  }
  return out;
}

const COFFEE_CHAIN = buildLinearChain(
  'coffee',
  [
    { id: 'coffee_1', name: '瓦楞空纸杯', shortDesc: '带着暖色隔热杯套的空纸杯，合成热咖啡纸杯。', sellValue: 1 },
    { id: 'coffee_2', name: '热咖啡纸杯', shortDesc: '刚冲好的手冲美式，合成外带咖啡杯。', sellValue: 2 },
    { id: 'coffee_3', name: '蓝白外带杯', shortDesc: '带杯盖的海畔外带杯，合成无咖啡因咖啡。', sellValue: 3 },
    { id: 'coffee_4', name: '无咖啡因咖啡', shortDesc: '醇厚柔和的白瓷杯咖啡，合成蓝边瓷杯咖啡。', sellValue: 5 },
    { id: 'coffee_5', name: '蓝边瓷杯咖啡', shortDesc: '温润白碟配蓝边咖啡杯，合成条纹杯咖啡。', sellValue: 8 },
    { id: 'coffee_6', name: '条纹杯咖啡', shortDesc: '蓝白条纹经典早咖，合成方糖午后咖啡。', sellValue: 12 },
    { id: 'coffee_7', name: '方糖午后咖啡', shortDesc: '配两块方糖与银勺的精致咖啡，合成拉花拿铁。', sellValue: 18 },
    { id: 'coffee_8', name: '海盐拉花拿铁', shortDesc: '天蓝马克杯里的丝滑拿铁，顾客最爱招牌！', sellValue: 26 },
    { id: 'coffee_9', name: '分层玻璃拿铁', shortDesc: '牛奶与浓缩层层交织的高脚杯拿铁。', sellValue: 38 },
    { id: 'coffee_10', name: '热巧克力', shortDesc: '厚厚奶泡撒满可可粉的冬季暖饮。', sellValue: 54 },
    { id: 'coffee_11', name: '焦糖奶油冰沙', shortDesc: '焦糖酱与脆卷心酥装点的冰爽圣代。', sellValue: 74 },
    { id: 'coffee_12', name: '草莓奶油高脚杯', shortDesc: '新鲜草莓配坚果马卡龙的甜点杯。', sellValue: 102 },
    { id: 'coffee_13', name: '豪华冰淇淋圣代', shortDesc: '配切片蛋糕的超大份冰淇淋圣代。', sellValue: 140 },
    { id: 'coffee_14', name: '海风下午茶壶组', shortDesc: '蓝白瓷茶壶、小蛋糕与糖碗套组（最高级）。', sellValue: 195 },
  ],
  ['gen_coffee']
);

const BAKERY_CHAIN = buildLinearChain(
  'bakery',
  [
    { id: 'bakery_1', name: '一袋面粉', shortDesc: '插着木勺的精致小麦面粉，合成生面团。', sellValue: 1 },
    { id: 'bakery_2', name: '柔软生面团', shortDesc: '发酵饱满的白胖面团，合成烤圆餐包。', sellValue: 2 },
    { id: 'bakery_3', name: '金黄圆餐包', shortDesc: '松软香甜的小圆包，合成法棍面包。', sellValue: 3 },
    { id: 'bakery_4', name: '椭圆法棍面包', shortDesc: '外皮酥脆带斜纹的法式面包，合成切片吐司。', sellValue: 5 },
    { id: 'bakery_5', name: '金黄切片吐司', shortDesc: '香气扑鼻的厚切吐司，合成黄油果酱吐司。', sellValue: 8 },
    { id: 'bakery_6', name: '果酱黄油吐司', shortDesc: '融化黄油搭配草莓果酱的元气早餐。', sellValue: 12 },
    { id: 'bakery_7', name: '简易三角三明治', shortDesc: '番茄生菜奶酪夹心的经典三明治。', sellValue: 18 },
    { id: 'bakery_8', name: '双层总汇三明治', shortDesc: '橄榄牙签固定的丰盛双层三明治。', sellValue: 26 },
    { id: 'bakery_9', name: '方形多层三明治', shortDesc: '厚切多层火腿蔬菜三明治。', sellValue: 36 },
    { id: 'bakery_10', name: '潜艇堡长三明治', shortDesc: '装满火腿奶酪与鲜蔬的法棍潜艇堡。', sellValue: 50 },
    { id: 'bakery_11', name: '百吉饼三明治', shortDesc: '芝麻贝果夹着流心煎蛋与火腿生菜。', sellValue: 70 },
    { id: 'bakery_12', name: '牛角包三明治', shortDesc: '酥皮可颂三明治配上一小杯热咖啡。', sellValue: 96 },
    { id: 'bakery_13', name: '芝士汉堡鸡块', shortDesc: '多汁牛肉芝士汉堡搭配金黄鸡块。', sellValue: 132 },
    { id: 'bakery_14', name: '汉堡薯条套餐', shortDesc: '招牌大汉堡配现炸薯条与番茄酱。', sellValue: 180 },
    { id: 'bakery_15', name: '豪华汉堡套餐', shortDesc: '汉堡、大份薯条与冰可乐全套（最高级）。', sellValue: 245 },
  ],
  ['gen_bakery']
);

const POTATO_CHAIN = buildLinearChain(
  'potato',
  [
    { id: 'potato_1', name: '两个圆土豆', shortDesc: '沾着泥土香气的新鲜土豆，合成土豆片。', sellValue: 2 },
    { id: 'potato_2', name: '切好的土豆片', shortDesc: '厚薄均匀的新鲜土豆片，合成红盒薯条。', sellValue: 4 },
    { id: 'potato_3', name: '红盒小薯条', shortDesc: '刚炸出锅的金黄脆薯条，合成纸托薯条。', sellValue: 7 },
    { id: 'potato_4', name: '托盘番茄薯条', shortDesc: '红白纸托里淋满番茄酱的薯条。', sellValue: 13 },
    { id: 'potato_5', name: '一盘华夫饼薯条', shortDesc: '酥脆格子薯饼配番茄蘸酱，超人气小食！', sellValue: 24 },
    { id: 'potato_6', name: '香草薯角沙拉盘', shortDesc: '调味金黄薯角搭配欧芹与蘸酱。', sellValue: 42 },
    { id: 'potato_7', name: '大桶星形炸薯条', shortDesc: '红金星纹大桶满满薯条（最高级）。', sellValue: 76 },
  ],
  ['gen_bakery']
);

const ORANGE_CHAIN = buildLinearChain(
  'orange',
  [
    { id: 'orange_1', name: '鲜嫩甜橙', shortDesc: '橙子树免费自动掉落的饱满甜橙，合成橙子片。', sellValue: 2 },
    { id: 'orange_2', name: '橙子片', shortDesc: '多汁酸甜的柑橘切瓣，合成海畔曲奇。', sellValue: 4 },
    { id: 'orange_3', name: '海畔黄油曲奇', shortDesc: '香酥掉渣的圆曲奇，合成纸杯蛋糕。', sellValue: 8 },
    { id: 'orange_4', name: '彩色纸杯蛋糕', shortDesc: '柑橘糖霜配彩色糖针的松软纸杯蛋糕。', sellValue: 15 },
    { id: 'orange_5', name: '橙片奶油蛋糕', shortDesc: '绵密夹心蛋糕配鲜奶油与甜橙片。', sellValue: 28 },
    { id: 'orange_6', name: '奶油尖顶小蛋糕', shortDesc: '点缀金色奶油尖顶的精致圆蛋糕。', sellValue: 50 },
    { id: 'orange_7', name: '双层黄玫瑰蛋糕', shortDesc: '盛开金色糖花的双层庆典蛋糕（最高级）。', sellValue: 90 },
  ],
  ['gen_orange']
);

const BEACH_CHAIN = buildLinearChain(
  'beach',
  [
    { id: 'beach_1', name: '经典小黄鸭', shortDesc: '呆萌可爱的充气小黄鸭，合成绅士礼帽小鸭。', sellValue: 1 },
    { id: 'beach_2', name: '绅士礼帽小鸭', shortDesc: '戴着礼帽与红领结的明星小黄鸭。', sellValue: 3 },
    { id: 'beach_3', name: '红白救生圈', shortDesc: '海港标志性的经典红白救生圈。', sellValue: 6 },
    { id: 'beach_4', name: '粉白条纹泳圈', shortDesc: '超上镜的糖果粉白充气泳圈。', sellValue: 11 },
    { id: 'beach_5', name: '夏日彩虹泳圈', shortDesc: '阳光下闪耀的七彩大泳圈。', sellValue: 19 },
    { id: 'beach_6', name: '美人鱼漂浮圈', shortDesc: '带着粉色鱼尾的梦幻美人鱼泳圈。', sellValue: 30 },
    { id: 'beach_7', name: '小黄鸭游泳圈', shortDesc: '超大号萌鸭水上坐圈。', sellValue: 46 },
    { id: 'beach_8', name: '独角兽泳圈', shortDesc: '纯白彩虹鬃毛的派对独角兽泳圈。', sellValue: 68 },
    { id: 'beach_9', name: '粉色火烈鸟泳圈', shortDesc: '度假风满满的粉红火烈鸟泳圈。', sellValue: 98 },
    { id: 'beach_10', name: '蓝绿孔雀泳圈', shortDesc: '华丽开屏的孔雀水上浮排。', sellValue: 138 },
    { id: 'beach_11', name: '粉红海怪泳圈', shortDesc: '海湾派对压轴的粉红小恐龙泳圈（最高级）。', sellValue: 190 },
  ],
  ['gen_beach']
);

const DIVING_CHAIN = buildLinearChain(
  'diving',
  [
    { id: 'diving_1', name: '蓝色泳镜', shortDesc: '清爽透亮的近海游泳护目镜。', sellValue: 2 },
    { id: 'diving_2', name: '浮潜面镜呼吸管', shortDesc: '探索珊瑚礁必备的全视野面镜。', sellValue: 5 },
    { id: 'diving_3', name: '蓝青色救生背心', shortDesc: '安全可靠的水上浮力背心。', sellValue: 10 },
    { id: 'diving_4', name: '潜水手套', shortDesc: '防滑保暖的蓝黄专业潜水手套。', sellValue: 19 },
    { id: 'diving_5', name: '潜水蛙鞋脚蹼', shortDesc: '破浪前行的流线型蓝黄脚蹼。', sellValue: 34 },
    { id: 'diving_6', name: '单瓶氧气罐', shortDesc: '装满高压空气的蓝色潜水气瓶。', sellValue: 58 },
    { id: 'diving_7', name: '双瓶氧气罐', shortDesc: '深海探险级双联氧气瓶（最高级）。', sellValue: 98 },
  ],
  ['gen_beach']
);

const SEAFOOD_CHAIN = buildLinearChain(
  'seafood',
  [
    { id: 'seafood_1', name: '鲜切三文鱼块', shortDesc: '纹理细腻的厚切三文鱼，合成香煎鱼排。', sellValue: 3 },
    { id: 'seafood_2', name: '香煎三文鱼排', shortDesc: '石板嫩煎的挪威三文鱼排。', sellValue: 6 },
    { id: 'seafood_3', name: '煎鱼配柠檬', shortDesc: '滴上柠檬汁的鲜香烤鱼块。', sellValue: 11 },
    { id: 'seafood_4', name: '整条烤鱼', shortDesc: '外焦里嫩的海湾炭烤整鱼。', sellValue: 19 },
    { id: 'seafood_5', name: '鲜虾意面盘', shortDesc: '弹牙大虾裹满浓香奶油意面。', sellValue: 32 },
    { id: 'seafood_6', name: '青口贝海鲜盘', shortDesc: '青口贝与鲜虾组成的海鲜意面。', sellValue: 52 },
    { id: 'seafood_7', name: '新鲜牡蛎', shortDesc: '冰爽鲜甜的柠檬生蚝拼盘。', sellValue: 82 },
    { id: 'seafood_8', name: '红烧整只螃蟹', shortDesc: '红彤彤的饱满海蟹配秘制蘸料杯。', sellValue: 124 },
    { id: 'seafood_9', name: '烤龙虾尾拼盘', shortDesc: '鲜嫩多汁的炙烤龙虾尾。', sellValue: 182 },
    { id: 'seafood_10', name: '冰镇双层龙虾塔', shortDesc: '震撼全场的双层大龙虾海鲜塔（最高级）。', sellValue: 260 },
  ],
  ['gen_seafood', 'seafood_tray']
);

const SHELL_CHAIN = buildLinearChain(
  'shell',
  [
    { id: 'shell_1', name: '闭合小白贝', shortDesc: '海浪冲上沙滩的小白扇贝。', sellValue: 1 },
    { id: 'shell_2', name: '张开白扇贝', shortDesc: '如云朵般洁白张开的扇贝壳。', sellValue: 2 },
    { id: 'shell_3', name: '橙红扇贝壳', shortDesc: '带着暖橙放射纹路的漂亮扇贝。', sellValue: 4 },
    { id: 'shell_4', name: '棕白斑点宝螺', shortDesc: '油亮圆润的斑点海宝螺壳。', sellValue: 7 },
    { id: 'shell_5', name: '黄色螺旋长壳', shortDesc: '小巧优雅的金色长螺旋贝壳。', sellValue: 11 },
    { id: 'shell_6', name: '红白鹦鹉螺', shortDesc: '拥有完美黄金螺旋纹的鹦鹉螺。', sellValue: 17 },
    { id: 'shell_7', name: '喇叭海螺', shortDesc: '贴在耳边能听见浪声的橙红海螺。', sellValue: 25 },
    { id: 'shell_8', name: '粉口大海螺', shortDesc: '内壁闪烁粉红珍珠光的大海螺。', sellValue: 36 },
    { id: 'shell_9', name: '橘色带刺海螺', shortDesc: '外形奇特的珊瑚礁带刺海螺。', sellValue: 52 },
    { id: 'shell_10', name: '黄斑长刺螺', shortDesc: '珍稀少见的黄斑长刺海螺。', sellValue: 74 },
    { id: 'shell_11', name: '海星厚贝壳', shortDesc: '附着金色小海星的橙红厚贝壳。', sellValue: 105 },
    { id: 'shell_12', name: '海光珍珠大贝', shortDesc: '孕育着发光粉白珍珠的传世大贝（最高级）。', sellValue: 150 },
  ],
  ['gen_shell']
);

const PET_CHAIN = buildLinearChain(
  'pet',
  [
    { id: 'pet_1', name: '垂耳巴吉度', shortDesc: '慵懒可爱的长耳小狗，合成呆萌小巴哥。', sellValue: 3 },
    { id: 'pet_2', name: '呆萌小巴哥', shortDesc: '歪头卖萌的奶油巴哥犬，合成微笑金毛犬。', sellValue: 7 },
    { id: 'pet_3', name: '微笑金毛犬', shortDesc: '阳光暖心的海湾大金毛，合成酷酷哈士奇。', sellValue: 15 },
    { id: 'pet_4', name: '酷酷小哈士奇', shortDesc: '活力满满的雪橇二哈，合成皇家小柯基。', sellValue: 30 },
    { id: 'pet_5', name: '皇家柯基萌犬', shortDesc: '海港人气最高的短腿小柯基（最高级）。', sellValue: 68 },
  ],
  ['gen_pet']
);

export const ITEMS: Record<string, ItemDefinition> = {
  ...COFFEE_CHAIN,
  ...BAKERY_CHAIN,
  ...POTATO_CHAIN,
  ...ORANGE_CHAIN,
  ...BEACH_CHAIN,
  ...DIVING_CHAIN,
  ...SEAFOOD_CHAIN,
  ...SHELL_CHAIN,
  ...PET_CHAIN,

  // --- Coins & Gems ---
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
    prevId: 'coin_1',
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
    prevId: 'gem_1',
    sellValue: 0,
    collectType: 'gems',
    collectAmount: 8,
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

  // --- Golden Scissors (functional split tool) ---
  golden_scissors: {
    id: 'golden_scissors',
    name: '金色魔法剪刀',
    shortDesc: '拖动到任意 2 级及以上棋子上，将它一分为二拆成两个低一级棋子！',
    category: 'tool',
    level: 1,
    maxLevel: 1,
    sellValue: 0,
    isTool: true,
  },

  // --- Multi-level Generator: Coffee Machine (Lv 1..4) ---
  gen_coffee_1: {
    id: 'gen_coffee_1',
    name: '咖啡豆麻袋',
    shortDesc: '点击产出基础纸杯，合成 2 个升级为摩卡咖啡壶！',
    category: 'generator',
    generatorGroup: 'coffee',
    level: 1,
    maxLevel: 4,
    nextId: 'gen_coffee_2',
    sellValue: 0,
    isGenerator: true,
    maxCharges: 8,
    cooldownSeconds: 50,
    dropPool: [{ itemId: 'coffee_1', weight: 88 }, { itemId: 'coffee_2', weight: 12 }],
    boostedDropPool: [{ itemId: 'coffee_2', weight: 85 }, { itemId: 'coffee_3', weight: 15 }],
  },
  gen_coffee_2: {
    id: 'gen_coffee_2',
    name: '复古摩卡壶',
    shortDesc: '产出热咖啡纸杯与外带杯，合成升级为单头意式机！',
    category: 'generator',
    generatorGroup: 'coffee',
    level: 2,
    maxLevel: 4,
    prevId: 'gen_coffee_1',
    nextId: 'gen_coffee_3',
    sellValue: 0,
    isGenerator: true,
    maxCharges: 11,
    cooldownSeconds: 45,
    dropPool: [{ itemId: 'coffee_1', weight: 65 }, { itemId: 'coffee_2', weight: 28 }, { itemId: 'coffee_3', weight: 7 }],
    boostedDropPool: [{ itemId: 'coffee_2', weight: 60 }, { itemId: 'coffee_3', weight: 30 }, { itemId: 'coffee_4', weight: 10 }],
  },
  gen_coffee_3: {
    id: 'gen_coffee_3',
    name: '单头意式咖啡机',
    shortDesc: '稳定产出多种咖啡，合成升级为满级双壶咖啡机！',
    category: 'generator',
    generatorGroup: 'coffee',
    level: 3,
    maxLevel: 4,
    prevId: 'gen_coffee_2',
    nextId: 'gen_coffee',
    sellValue: 0,
    isGenerator: true,
    maxCharges: 14,
    cooldownSeconds: 42,
    dropPool: [{ itemId: 'coffee_1', weight: 52 }, { itemId: 'coffee_2', weight: 32 }, { itemId: 'coffee_3', weight: 13 }, { itemId: 'coin_1', weight: 3 }],
    boostedDropPool: [{ itemId: 'coffee_2', weight: 48 }, { itemId: 'coffee_3', weight: 34 }, { itemId: 'coffee_4', weight: 15 }, { itemId: 'coin_1', weight: 3 }],
  },
  gen_coffee: {
    id: 'gen_coffee',
    name: '双壶精品咖啡机',
    shortDesc: '满级咖啡生成器！高概率直出高等级咖啡与热饮。',
    category: 'generator',
    generatorGroup: 'coffee',
    level: 4,
    maxLevel: 4,
    prevId: 'gen_coffee_3',
    sellValue: 0,
    isGenerator: true,
    maxCharges: 18,
    cooldownSeconds: 36,
    dropPool: [
      { itemId: 'coffee_1', weight: 42 },
      { itemId: 'coffee_2', weight: 32 },
      { itemId: 'coffee_3', weight: 16 },
      { itemId: 'coffee_4', weight: 6 },
      { itemId: 'coin_1', weight: 4 },
    ],
    boostedDropPool: [
      { itemId: 'coffee_2', weight: 38 },
      { itemId: 'coffee_3', weight: 34 },
      { itemId: 'coffee_4', weight: 18 },
      { itemId: 'coffee_5', weight: 6 },
      { itemId: 'coin_1', weight: 4 },
    ],
  },

  // --- Multi-level Generator: Bakery & Potato Cart (Lv 1..4, dual-chain 75/25) ---
  gen_bakery_1: {
    id: 'gen_bakery_1',
    name: '面粉牛皮纸袋',
    shortDesc: '产出面粉与面团，合成 2 个升级为红色烘焙菜篮！',
    category: 'generator',
    generatorGroup: 'bakery',
    level: 1,
    maxLevel: 4,
    nextId: 'gen_bakery_2',
    sellValue: 0,
    isGenerator: true,
    maxCharges: 8,
    cooldownSeconds: 50,
    dropPool: [{ itemId: 'bakery_1', weight: 75 }, { itemId: 'potato_1', weight: 25 }],
    boostedDropPool: [{ itemId: 'bakery_2', weight: 75 }, { itemId: 'potato_2', weight: 25 }],
  },
  gen_bakery_2: {
    id: 'gen_bakery_2',
    name: '红色烘焙菜篮',
    shortDesc: '主产面包线(75%)，副产土豆薯条(25%)。合成升级购物车！',
    category: 'generator',
    generatorGroup: 'bakery',
    level: 2,
    maxLevel: 4,
    prevId: 'gen_bakery_1',
    nextId: 'gen_bakery',
    sellValue: 0,
    isGenerator: true,
    maxCharges: 12,
    cooldownSeconds: 45,
    dropPool: [
      { itemId: 'bakery_1', weight: 48 },
      { itemId: 'bakery_2', weight: 22 },
      { itemId: 'bakery_3', weight: 5 },
      { itemId: 'potato_1', weight: 18 },
      { itemId: 'potato_2', weight: 7 },
    ],
    boostedDropPool: [
      { itemId: 'bakery_2', weight: 46 },
      { itemId: 'bakery_3', weight: 24 },
      { itemId: 'bakery_4', weight: 5 },
      { itemId: 'potato_2', weight: 18 },
      { itemId: 'potato_3', weight: 7 },
    ],
  },
  gen_bakery: {
    id: 'gen_bakery',
    name: '红色超市购物车',
    shortDesc: '双产线推车：主产面包三明治(75%)、副产土豆薯条(25%)。',
    category: 'generator',
    generatorGroup: 'bakery',
    level: 3,
    maxLevel: 4,
    prevId: 'gen_bakery_2',
    nextId: 'gen_bakery_4',
    sellValue: 0,
    isGenerator: true,
    maxCharges: 16,
    cooldownSeconds: 40,
    dropPool: [
      { itemId: 'bakery_1', weight: 38 },
      { itemId: 'bakery_2', weight: 26 },
      { itemId: 'bakery_3', weight: 11 },
      { itemId: 'potato_1', weight: 14 },
      { itemId: 'potato_2', weight: 8 },
      { itemId: 'coin_1', weight: 3 },
    ],
    boostedDropPool: [
      { itemId: 'bakery_2', weight: 36 },
      { itemId: 'bakery_3', weight: 26 },
      { itemId: 'bakery_4', weight: 13 },
      { itemId: 'potato_2', weight: 13 },
      { itemId: 'potato_3', weight: 9 },
      { itemId: 'coin_1', weight: 3 },
    ],
  },
  gen_bakery_4: {
    id: 'gen_bakery_4',
    name: '豪华双层烘焙推车',
    shortDesc: '满级推车！高产面包与薯条，大幅节省体力。',
    category: 'generator',
    generatorGroup: 'bakery',
    level: 4,
    maxLevel: 4,
    prevId: 'gen_bakery',
    sellValue: 0,
    isGenerator: true,
    maxCharges: 20,
    cooldownSeconds: 34,
    dropPool: [
      { itemId: 'bakery_2', weight: 36 },
      { itemId: 'bakery_3', weight: 24 },
      { itemId: 'bakery_4', weight: 12 },
      { itemId: 'potato_1', weight: 10 },
      { itemId: 'potato_2', weight: 10 },
      { itemId: 'potato_3', weight: 5 },
      { itemId: 'coin_1', weight: 3 },
    ],
    boostedDropPool: [
      { itemId: 'bakery_3', weight: 36 },
      { itemId: 'bakery_4', weight: 26 },
      { itemId: 'bakery_5', weight: 10 },
      { itemId: 'potato_2', weight: 10 },
      { itemId: 'potato_3', weight: 10 },
      { itemId: 'potato_4', weight: 5 },
      { itemId: 'coin_1', weight: 3 },
    ],
  },

  // --- Multi-level Generator: Beach Locker (Lv 1..4, dual-chain Floats 75% / Diving 25%) ---
  gen_beach_1: {
    id: 'gen_beach_1',
    name: '条纹泳衣小包',
    shortDesc: '产出小黄鸭与泳镜，合成升级为海滨度假手提袋！',
    category: 'generator',
    generatorGroup: 'beach',
    level: 1,
    maxLevel: 4,
    nextId: 'gen_beach_2',
    sellValue: 0,
    isGenerator: true,
    maxCharges: 8,
    cooldownSeconds: 50,
    dropPool: [{ itemId: 'beach_1', weight: 75 }, { itemId: 'diving_1', weight: 25 }],
    boostedDropPool: [{ itemId: 'beach_2', weight: 75 }, { itemId: 'diving_2', weight: 25 }],
  },
  gen_beach_2: {
    id: 'gen_beach_2',
    name: '海滨度假手提袋',
    shortDesc: '主产漂浮圈(75%)，副产潜水装备(25%)。合成升级沙滩柜！',
    category: 'generator',
    generatorGroup: 'beach',
    level: 2,
    maxLevel: 4,
    prevId: 'gen_beach_1',
    nextId: 'gen_beach',
    sellValue: 0,
    isGenerator: true,
    maxCharges: 12,
    cooldownSeconds: 45,
    dropPool: [
      { itemId: 'beach_1', weight: 46 },
      { itemId: 'beach_2', weight: 24 },
      { itemId: 'beach_3', weight: 5 },
      { itemId: 'diving_1', weight: 18 },
      { itemId: 'diving_2', weight: 7 },
    ],
    boostedDropPool: [
      { itemId: 'beach_2', weight: 44 },
      { itemId: 'beach_3', weight: 24 },
      { itemId: 'beach_4', weight: 7 },
      { itemId: 'diving_2', weight: 18 },
      { itemId: 'diving_3', weight: 7 },
    ],
  },
  gen_beach: {
    id: 'gen_beach',
    name: '蓝色沙滩储物柜',
    shortDesc: '双产线储物柜：主产漂浮圈(75%)、副产潜水装备(25%)。',
    category: 'generator',
    generatorGroup: 'beach',
    level: 3,
    maxLevel: 4,
    prevId: 'gen_beach_2',
    nextId: 'gen_beach_4',
    sellValue: 0,
    isGenerator: true,
    maxCharges: 16,
    cooldownSeconds: 42,
    dropPool: [
      { itemId: 'beach_1', weight: 38 },
      { itemId: 'beach_2', weight: 26 },
      { itemId: 'beach_3', weight: 11 },
      { itemId: 'diving_1', weight: 13 },
      { itemId: 'diving_2', weight: 9 },
      { itemId: 'gem_1', weight: 3 },
    ],
    boostedDropPool: [
      { itemId: 'beach_2', weight: 35 },
      { itemId: 'beach_3', weight: 26 },
      { itemId: 'beach_4', weight: 13 },
      { itemId: 'diving_2', weight: 13 },
      { itemId: 'diving_3', weight: 10 },
      { itemId: 'gem_1', weight: 3 },
    ],
  },
  gen_beach_4: {
    id: 'gen_beach_4',
    name: '豪华双门沙滩柜',
    shortDesc: '满级沙滩柜！高概率产出彩虹泳圈与氧气罐。',
    category: 'generator',
    generatorGroup: 'beach',
    level: 4,
    maxLevel: 4,
    prevId: 'gen_beach',
    sellValue: 0,
    isGenerator: true,
    maxCharges: 20,
    cooldownSeconds: 35,
    dropPool: [
      { itemId: 'beach_2', weight: 35 },
      { itemId: 'beach_3', weight: 26 },
      { itemId: 'beach_4', weight: 12 },
      { itemId: 'diving_1', weight: 10 },
      { itemId: 'diving_2', weight: 9 },
      { itemId: 'diving_3', weight: 5 },
      { itemId: 'gem_1', weight: 3 },
    ],
    boostedDropPool: [
      { itemId: 'beach_3', weight: 35 },
      { itemId: 'beach_4', weight: 26 },
      { itemId: 'beach_5', weight: 12 },
      { itemId: 'diving_2', weight: 10 },
      { itemId: 'diving_3', weight: 9 },
      { itemId: 'diving_4', weight: 5 },
      { itemId: 'gem_1', weight: 3 },
    ],
  },

  // --- 2-Stage Seafood Generator Chain: Tank -> Seafood Ice Tray -> Seafood L1..10 ---
  gen_seafood_1: {
    id: 'gen_seafood_1',
    name: '海鲜牛皮纸袋',
    shortDesc: '产出海鲜冰盘的入门纸袋，合成升级蓝色冷藏箱！',
    category: 'generator',
    generatorGroup: 'seafood',
    level: 1,
    maxLevel: 3,
    nextId: 'gen_seafood_2',
    sellValue: 0,
    isGenerator: true,
    maxCharges: 3,
    cooldownSeconds: 60,
    dropPool: [{ itemId: 'seafood_tray', weight: 100 }],
    boostedDropPool: [{ itemId: 'seafood_tray', weight: 100 }],
  },
  gen_seafood_2: {
    id: 'gen_seafood_2',
    name: '海产冰鲜冷藏箱',
    shortDesc: '产出更多海鲜冰盘，合成升级绿底海鲜水箱！',
    category: 'generator',
    generatorGroup: 'seafood',
    level: 2,
    maxLevel: 3,
    prevId: 'gen_seafood_1',
    nextId: 'gen_seafood',
    sellValue: 0,
    isGenerator: true,
    maxCharges: 4,
    cooldownSeconds: 50,
    dropPool: [{ itemId: 'seafood_tray', weight: 100 }],
    boostedDropPool: [{ itemId: 'seafood_tray', weight: 100 }],
  },
  gen_seafood: {
    id: 'gen_seafood',
    name: '绿底海鲜水箱',
    shortDesc: '二级生产链核心！点击产出「海鲜冰盘」，再点冰盘产海鲜大餐。',
    category: 'generator',
    generatorGroup: 'seafood',
    level: 3,
    maxLevel: 3,
    prevId: 'gen_seafood_2',
    sellValue: 0,
    isGenerator: true,
    maxCharges: 6,
    cooldownSeconds: 45,
    dropPool: [{ itemId: 'seafood_tray', weight: 100 }],
    boostedDropPool: [{ itemId: 'seafood_tray', weight: 100 }],
  },
  seafood_tray: {
    id: 'seafood_tray',
    name: '海鲜冰盘',
    shortDesc: '点击 6 次产出三文鱼、鲜虾与牡蛎食材，用尽后自动消失！',
    category: 'generator',
    generatorGroup: 'seafood_tray',
    sourceChain: ['gen_seafood'],
    level: 1,
    maxLevel: 1,
    sellValue: 0,
    isGenerator: true,
    vanishesOnEmpty: true,
    maxCharges: 6,
    dropPool: [
      { itemId: 'seafood_1', weight: 46 },
      { itemId: 'seafood_2', weight: 28 },
      { itemId: 'seafood_3', weight: 16 },
      { itemId: 'seafood_4', weight: 7 },
      { itemId: 'seafood_5', weight: 3 },
    ],
    boostedDropPool: [
      { itemId: 'seafood_2', weight: 42 },
      { itemId: 'seafood_3', weight: 30 },
      { itemId: 'seafood_4', weight: 18 },
      { itemId: 'seafood_5', weight: 10 },
    ],
  },

  // --- Multi-level Generator: Coral Pearl Shell (Lv 1..3) ---
  gen_shell_1: {
    id: 'gen_shell_1',
    name: '潮汐鹅卵石',
    shortDesc: '点击产出小贝壳，合成升级为礁石珊瑚壳！',
    category: 'generator',
    generatorGroup: 'shell',
    level: 1,
    maxLevel: 3,
    nextId: 'gen_shell_2',
    sellValue: 0,
    isGenerator: true,
    maxCharges: 8,
    cooldownSeconds: 50,
    dropPool: [{ itemId: 'shell_1', weight: 75 }, { itemId: 'shell_2', weight: 25 }],
    boostedDropPool: [{ itemId: 'shell_2', weight: 75 }, { itemId: 'shell_3', weight: 25 }],
  },
  gen_shell_2: {
    id: 'gen_shell_2',
    name: '绯色珊瑚礁石',
    shortDesc: '产出多种扇贝与海螺，合成升级珍珠大贝！',
    category: 'generator',
    generatorGroup: 'shell',
    level: 2,
    maxLevel: 3,
    prevId: 'gen_shell_1',
    nextId: 'gen_shell',
    sellValue: 0,
    isGenerator: true,
    maxCharges: 12,
    cooldownSeconds: 45,
    dropPool: [{ itemId: 'shell_1', weight: 52 }, { itemId: 'shell_2', weight: 32 }, { itemId: 'shell_3', weight: 13 }, { itemId: 'gem_1', weight: 3 }],
    boostedDropPool: [{ itemId: 'shell_2', weight: 50 }, { itemId: 'shell_3', weight: 32 }, { itemId: 'shell_4', weight: 15 }, { itemId: 'gem_1', weight: 3 }],
  },
  gen_shell: {
    id: 'gen_shell',
    name: '珊瑚珍珠贝壳',
    shortDesc: '满级贝壳生成器！产出全系列海螺与珍稀珍珠。',
    category: 'generator',
    generatorGroup: 'shell',
    level: 3,
    maxLevel: 3,
    prevId: 'gen_shell_2',
    sellValue: 0,
    isGenerator: true,
    maxCharges: 16,
    cooldownSeconds: 38,
    dropPool: [
      { itemId: 'shell_1', weight: 40 },
      { itemId: 'shell_2', weight: 32 },
      { itemId: 'shell_3', weight: 18 },
      { itemId: 'shell_4', weight: 6 },
      { itemId: 'gem_1', weight: 4 },
    ],
    boostedDropPool: [
      { itemId: 'shell_2', weight: 38 },
      { itemId: 'shell_3', weight: 34 },
      { itemId: 'shell_4', weight: 18 },
      { itemId: 'shell_5', weight: 6 },
      { itemId: 'gem_1', weight: 4 },
    ],
  },

  // --- Free-Energy Auto-Drop Generator: Potted Orange Tree (Lv 1..3) ---
  gen_orange_1: {
    id: 'gen_orange_1',
    name: '橙子小嫩芽',
    shortDesc: '免体力！冷却结束自动掉落橙子。合成升级小橘树！',
    category: 'generator',
    generatorGroup: 'orange',
    level: 1,
    maxLevel: 3,
    nextId: 'gen_orange_2',
    sellValue: 0,
    isGenerator: true,
    energyCost: 0,
    autoDrop: true,
    maxCharges: 3,
    cooldownSeconds: 55,
    dropPool: [{ itemId: 'orange_1', weight: 90 }, { itemId: 'coin_1', weight: 10 }],
    boostedDropPool: [{ itemId: 'orange_1', weight: 85 }, { itemId: 'orange_2', weight: 15 }],
  },
  gen_orange_2: {
    id: 'gen_orange_2',
    name: '开花小橘树',
    shortDesc: '免体力自动掉橙！合成升级为茂盛招财橘子树。',
    category: 'generator',
    generatorGroup: 'orange',
    level: 2,
    maxLevel: 3,
    prevId: 'gen_orange_1',
    nextId: 'gen_orange',
    sellValue: 0,
    isGenerator: true,
    energyCost: 0,
    autoDrop: true,
    maxCharges: 4,
    cooldownSeconds: 45,
    dropPool: [{ itemId: 'orange_1', weight: 74 }, { itemId: 'orange_2', weight: 20 }, { itemId: 'coin_1', weight: 6 }],
    boostedDropPool: [{ itemId: 'orange_1', weight: 60 }, { itemId: 'orange_2', weight: 32 }, { itemId: 'coin_1', weight: 8 }],
  },
  gen_orange: {
    id: 'gen_orange',
    name: '茂盛盆栽橘子树',
    shortDesc: '免体力！冷却完毕自动掉落鲜橙与甜橙片（偶有金币）。',
    category: 'generator',
    generatorGroup: 'orange',
    level: 3,
    maxLevel: 3,
    prevId: 'gen_orange_2',
    sellValue: 0,
    isGenerator: true,
    energyCost: 0,
    autoDrop: true,
    maxCharges: 6,
    cooldownSeconds: 35,
    dropPool: [
      { itemId: 'orange_1', weight: 62 },
      { itemId: 'orange_2', weight: 24 },
      { itemId: 'coin_1', weight: 10 },
      { itemId: 'gem_1', weight: 4 },
    ],
    boostedDropPool: [
      { itemId: 'orange_1', weight: 58 },
      { itemId: 'orange_2', weight: 28 },
      { itemId: 'coin_1', weight: 10 },
      { itemId: 'gem_1', weight: 4 },
    ],
  },

  // --- Pet House Generator ---
  gen_pet: {
    id: 'gen_pet',
    name: '海畔萌宠木屋',
    shortDesc: '点击召唤可爱海港小狗，偶尔还会掉落惊喜宝箱！',
    category: 'generator',
    generatorGroup: 'pet',
    level: 1,
    maxLevel: 1,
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

/** Map legacy v1/v2 item IDs cleanly onto the new v3 8-chain canonical IDs */
export const LEGACY_ITEM_MAP: Record<string, string> = {
  coffee_1: 'gen_coffee_1',
  coffee_2: 'coffee_4',
  coffee_3: 'coffee_9',
  coffee_4: 'coffee_8',
  coffee_5: 'coffee_11',
  coffee_6: 'coffee_14',
  coffee_7: 'coffee_13',
  coffee_8: 'coffee_14',

  bakery_1: 'bakery_2',
  bakery_2: 'bakery_5',
  bakery_3: 'orange_3',
  bakery_4: 'bakery_11',
  bakery_5: 'bakery_8',
  bakery_6: 'orange_4',
  bakery_7: 'orange_5',
  bakery_8: 'orange_7',

  beach_1: 'diving_1',
  beach_2: 'beach_7',
  beach_3: 'beach_4',
  beach_4: 'beach_3',
  beach_5: 'beach_5',
  beach_6: 'beach_2',

  seafood_1: 'potato_3',
  seafood_2: 'seafood_2',
  seafood_3: 'seafood_5',
  seafood_4: 'potato_5',
  seafood_5: 'seafood_tray',

  shell_1: 'gen_shell_1',
  shell_2: 'shell_3',
  shell_3: 'shell_7',
  shell_4: 'gen_shell_2',
  shell_5: 'shell_12',
};

/** Rich initial 7x9 board showcasing all 8 chains, multi-level generators, 2-stage seafood tray & golden scissors */
export function createInitialBoard(): BoardSlot[] {
  const board: BoardSlot[] = new Array(BOARD_SIZE).fill(null);

  const place = (col: number, row: number, itemId: string, locked = false) => {
    const idx = row * BOARD_COLS + col;
    if (idx >= 0 && idx < BOARD_SIZE) {
      board[idx] = createCell(itemId, locked);
    }
  };

  // Row 0: floats, orange cookies, corgi, gem, seafood tank, seafood tray, pearl shell
  place(0, 0, 'beach_5');
  place(1, 0, 'orange_3');
  place(2, 0, 'pet_5');
  place(3, 0, 'gem_1');
  place(4, 0, 'gen_seafood');
  place(5, 0, 'seafood_tray');
  place(6, 0, 'gen_shell');

  // Row 1: free auto-drop orange tree, orange cake, pug, teapot, golden scissors
  place(0, 1, 'gen_orange');
  place(1, 1, 'orange_5');
  place(2, 1, 'pet_2');
  place(3, 1, 'coffee_14');
  place(4, 1, 'golden_scissors');

  // Row 2: duck float, red chest, orange slice, sliced toast, top-hat duck
  place(0, 2, 'beach_7');
  place(1, 2, 'gift_chest');
  place(2, 2, 'orange_2');
  place(3, 2, 'bakery_5');
  place(4, 2, 'beach_2');

  // Row 3: shell generator lv1, espresso, pink-striped ring, salmon, fries, coin pile, coin
  place(0, 3, 'gen_shell_1');
  place(1, 3, 'coffee_4');
  place(2, 3, 'beach_4');
  place(3, 3, 'seafood_2');
  place(4, 3, 'potato_3');
  place(5, 3, 'coin_pile');
  place(6, 3, 'coin_1');

  // Row 4: two-tier wedding cake, flour, beach locker, shrimp pasta, dinner roll
  place(0, 4, 'orange_7');
  place(2, 4, 'bakery_1');
  place(3, 4, 'gen_beach');
  place(5, 4, 'seafood_5');
  place(6, 4, 'bakery_3');

  // Row 5: gem pile, coin, waffle fries, red-white buoy, latte, coffee machine, locked hot chocolate
  place(0, 5, 'gem_pile');
  place(1, 5, 'coin_1');
  place(2, 5, 'potato_5');
  place(3, 5, 'beach_3');
  place(4, 5, 'coffee_8');
  place(5, 5, 'gen_coffee');
  place(6, 5, 'coffee_10', true);

  // Row 6: bagel sandwich, scallop, coffee bean bags x2 (ready to merge!), diving goggles, locked shell
  place(0, 6, 'bakery_11');
  place(1, 6, 'shell_3');
  place(2, 6, 'gen_coffee_1');
  place(3, 6, 'gen_coffee_1');
  place(4, 6, 'diving_1');
  place(6, 6, 'shell_7', true);

  // Row 7: red shopping cart, dough, diving gloves, red-roof pet house
  place(1, 7, 'gen_shell_2');
  place(2, 7, 'gen_bakery');
  place(4, 7, 'bakery_2');
  place(5, 7, 'diving_4', true);
  place(6, 7, 'gen_pet');

  // Row 8: adorable harbor puppies row + starter items
  place(0, 8, 'pet_4');
  place(1, 8, 'pet_3');
  place(2, 8, 'pet_1');
  place(4, 8, 'orange_1');
  place(5, 8, 'potato_1');

  return board;
}
