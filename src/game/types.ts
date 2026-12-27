export type ItemCategory =
  | 'coffee'
  | 'bakery'
  | 'potato'
  | 'orange'
  | 'beach'
  | 'diving'
  | 'shell'
  | 'seafood'
  | 'pet'
  | 'chest'
  | 'tool'
  | 'coin'
  | 'gem'
  | 'generator';

export interface ItemDefinition {
  id: string;
  name: string;
  shortDesc: string;
  category: ItemCategory;
  level: number;
  maxLevel?: number;
  nextId?: string;
  prevId?: string;
  sellValue: number;
  collectType?: 'coins' | 'gems';
  collectAmount?: number;
  /** Instant reward burst when tapping a treasure chest */
  chestRewards?: { coins: number; gems: number; energy: number };
  /** Functional merge tool (e.g. golden scissors splits a level>=2 item into two prevId items) */
  isTool?: boolean;
  isGenerator?: boolean;
  /** Grouping key for multi-level mergeable generators */
  generatorGroup?: string;
  /** Explicit multi-step generator source path shown in ItemGuideModal */
  sourceChain?: string[];
  /** Override energy cost per tap (e.g. 0 for free orange tree) */
  energyCost?: number;
  /** Automatically drops an item when cooldown completes and space is available */
  autoDrop?: boolean;
  /** Intermediate generator (like seafood ice tray) that disappears when charges reach 0 */
  vanishesOnEmpty?: boolean;
  /** Pool of possible spawned item IDs with weights */
  dropPool?: Array<{ itemId: string; weight: number }>;
  /** Higher-level drop pool used when x2 energy booster is active */
  boostedDropPool?: Array<{ itemId: string; weight: number }>;
  /** Max taps before entering cooldown (or vanishing if vanishesOnEmpty) */
  maxCharges?: number;
  /** Cooldown duration in seconds when empty */
  cooldownSeconds?: number;
}

export interface BoardCell {
  instanceId: string;
  itemId: string;
  /** Locked under a dusty cobweb until matched by drag-merge */
  locked?: boolean;
  /** Remaining taps for a generator */
  charges?: number;
  /** Epoch ms when generator finishes recharging */
  cooldownUntil?: number;
  /** Visual timestamp for subtle bounce/spawn feedback */
  spawnedAt?: number;
}

export type BoardSlot = BoardCell | null;

export interface OrderRequirement {
  itemId: string;
  count: number;
}

export interface CustomerOrder {
  id: string;
  customerId: 'leo' | 'maya' | 'nora';
  requirements: OrderRequirement[];
  coinReward: number;
  xpReward: number;
  smileReward: number;
}

export interface CustomerDef {
  id: 'leo' | 'maya' | 'nora' | 'claire';
  name: string;
  title: string;
}

export interface RenovationTask {
  id: string;
  title: string;
  description: string;
  cost: number;
  xpReward: number;
  /** Normalized position (0..1) on the renovation terrace scene */
  x: number;
  y: number;
  badgeIcon: string;
}

export interface FloatingFeedback {
  id: string;
  text: string;
  kind: 'coin' | 'gem' | 'xp' | 'merge' | 'info' | 'energy';
  createdAt: number;
}

export interface PersistedGameState {
  version: number;
  board: BoardSlot[]; // length = BOARD_COLS * BOARD_ROWS (7 * 9 = 63)
  storage: BoardCell[];
  storageCapacity: number;
  orders: CustomerOrder[];
  completedOrderIds: string[];
  renovatedIds: string[];
  energy: number;
  maxEnergy: number;
  energyUpdatedAt: number; // epoch ms
  coins: number;
  gems: number;
  xp: number;
  level: number;
  smiles: number;
  goalCoins: number;
  goalTarget: number;
  goalStage: number;
  boosterX2: boolean;
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  selectedIndex: number | null;
  totalMerges: number;
  totalOrdersCompleted: number;
}
