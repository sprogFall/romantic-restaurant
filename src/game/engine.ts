import {
  BOARD_COLS,
  BOARD_ROWS,
  BOARD_SIZE,
  ENERGY_REGEN_MS,
  ITEMS,
  MAX_ENERGY,
  createCell,
  nextInstanceId,
} from './catalog';
import {
  BoardCell,
  BoardSlot,
  CustomerOrder,
  ItemDefinition,
  OrderRequirement,
} from './types';

export function indexToCoord(index: number): { col: number; row: number } {
  return {
    col: index % BOARD_COLS,
    row: Math.floor(index / BOARD_COLS),
  };
}

export function coordToIndex(col: number, row: number): number {
  return row * BOARD_COLS + col;
}

export function isValidIndex(index: number): boolean {
  return index >= 0 && index < BOARD_SIZE;
}

/**
 * Find the nearest empty cell around `originIndex` (BFS / Manhattan + Euclidean tiebreak).
 * Returns -1 when the board is completely full.
 */
export function findNearestEmptyIndex(board: BoardSlot[], originIndex: number): number {
  if (!isValidIndex(originIndex)) return -1;
  const { col: oc, row: or } = indexToCoord(originIndex);
  let bestIdx = -1;
  let bestDist = Infinity;

  for (let i = 0; i < board.length; i += 1) {
    if (board[i] !== null) continue;
    const { col, row } = indexToCoord(i);
    const dx = col - oc;
    const dy = row - or;
    const dist = dx * dx + dy * dy + Math.abs(dx) * 0.01 + Math.abs(dy) * 0.02;
    if (dist < bestDist) {
      bestDist = dist;
      bestIdx = i;
    }
  }
  return bestIdx;
}

export function rollDropItem(
  def: ItemDefinition,
  boosterX2: boolean,
  rng: () => number = Math.random
): string | null {
  const pool = boosterX2 && def.boostedDropPool ? def.boostedDropPool : def.dropPool;
  if (!pool || pool.length === 0) return null;
  const total = pool.reduce((sum, entry) => sum + entry.weight, 0);
  if (total <= 0) return pool[0].itemId;
  let cursor = rng() * total;
  for (const entry of pool) {
    cursor -= entry.weight;
    if (cursor <= 0) return entry.itemId;
  }
  return pool[pool.length - 1].itemId;
}

export interface EnergyRegenResult {
  energy: number;
  energyUpdatedAt: number;
  gained: number;
  nextTickInSeconds: number;
}

export function computeEnergyRegen(
  energy: number,
  maxEnergy: number,
  energyUpdatedAt: number,
  now: number
): EnergyRegenResult {
  if (energy >= maxEnergy) {
    return {
      energy,
      energyUpdatedAt: now,
      gained: 0,
      nextTickInSeconds: 0,
    };
  }
  const elapsed = Math.max(0, now - energyUpdatedAt);
  const ticks = Math.floor(elapsed / ENERGY_REGEN_MS);
  if (ticks <= 0) {
    const remainingMs = ENERGY_REGEN_MS - elapsed;
    return {
      energy,
      energyUpdatedAt,
      gained: 0,
      nextTickInSeconds: Math.max(1, Math.ceil(remainingMs / 1000)),
    };
  }
  const nextEnergy = Math.min(maxEnergy, energy + ticks);
  const gained = nextEnergy - energy;
  const nextUpdatedAt =
    nextEnergy >= maxEnergy ? now : energyUpdatedAt + ticks * ENERGY_REGEN_MS;
  const remainingMs = nextEnergy >= maxEnergy ? 0 : ENERGY_REGEN_MS - (now - nextUpdatedAt);
  return {
    energy: nextEnergy,
    energyUpdatedAt: nextUpdatedAt,
    gained,
    nextTickInSeconds: nextEnergy >= maxEnergy ? 0 : Math.max(1, Math.ceil(remainingMs / 1000)),
  };
}

export function countUnlockedItemsOnBoard(board: BoardSlot[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const cell of board) {
    if (!cell || cell.locked) continue;
    counts[cell.itemId] = (counts[cell.itemId] || 0) + 1;
  }
  return counts;
}

/**
 * Returns a Set of board indices that are currently needed by at least one order
 * so the UI can display green checkmarks just like the reference screenshot.
 */
export function getOrderMatchedIndices(
  board: BoardSlot[],
  orders: CustomerOrder[]
): Set<number> {
  const needed: Record<string, number> = {};
  for (const order of orders) {
    for (const req of order.requirements) {
      needed[req.itemId] = (needed[req.itemId] || 0) + req.count;
    }
  }
  const matched = new Set<number>();
  for (let i = 0; i < board.length; i += 1) {
    const cell = board[i];
    if (!cell || cell.locked) continue;
    if ((needed[cell.itemId] || 0) > 0) {
      matched.add(i);
      needed[cell.itemId] -= 1;
    }
  }
  return matched;
}

export function canFulfillOrder(board: BoardSlot[], order: CustomerOrder): boolean {
  const counts = countUnlockedItemsOnBoard(board);
  return order.requirements.every((req) => (counts[req.itemId] || 0) >= req.count);
}

export function fulfillOrderOnBoard(
  board: BoardSlot[],
  order: CustomerOrder
): { board: BoardSlot[]; removedIndices: number[] } | null {
  if (!canFulfillOrder(board, order)) return null;
  const next = [...board];
  const removedIndices: number[] = [];

  for (const req of order.requirements) {
    let remaining = req.count;
    for (let i = 0; i < next.length && remaining > 0; i += 1) {
      const cell = next[i];
      if (cell && !cell.locked && cell.itemId === req.itemId) {
        next[i] = null;
        removedIndices.push(i);
        remaining -= 1;
      }
    }
  }
  return { board: next, removedIndices };
}

export type DropOutcome =
  | { type: 'noop'; board: BoardSlot[] }
  | { type: 'move'; board: BoardSlot[] }
  | { type: 'swap'; board: BoardSlot[] }
  | {
      type: 'merge';
      board: BoardSlot[];
      newItemId: string;
      unlocked: boolean;
      xpGain: number;
      targetIndex: number;
    };

export function resolveBoardDrop(
  board: BoardSlot[],
  fromIndex: number,
  toIndex: number,
  now: number = Date.now()
): DropOutcome {
  if (!isValidIndex(fromIndex) || !isValidIndex(toIndex) || fromIndex === toIndex) {
    return { type: 'noop', board };
  }
  const source = board[fromIndex];
  if (!source || source.locked) {
    return { type: 'noop', board };
  }
  const target = board[toIndex];
  const next = [...board];

  // Move to empty slot
  if (!target) {
    next[toIndex] = source;
    next[fromIndex] = null;
    return { type: 'move', board: next };
  }

  // Merge check: same itemId & has nextId
  const def = ITEMS[source.itemId];
  if (target.itemId === source.itemId && def?.nextId) {
    const merged: BoardCell = {
      ...createCell(def.nextId, false),
      spawnedAt: now,
    };
    next[toIndex] = merged;
    next[fromIndex] = null;
    const xpGain = Math.max(1, (def.level || 1) * 2);
    return {
      type: 'merge',
      board: next,
      newItemId: def.nextId,
      unlocked: Boolean(target.locked),
      xpGain,
      targetIndex: toIndex,
    };
  }

  // Locked target cannot be swapped with a mismatched item
  if (target.locked) {
    return { type: 'noop', board };
  }

  // Otherwise swap positions
  next[toIndex] = source;
  next[fromIndex] = target;
  return { type: 'swap', board: next };
}

export function getXpForNextLevel(level: number): number {
  return 25 + (Math.max(1, level) - 1) * 18;
}

export function applyXp(
  currentXp: number,
  currentLevel: number,
  xpGain: number
): { xp: number; level: number; leveledUp: boolean } {
  let xp = currentXp + xpGain;
  let level = currentLevel;
  let leveledUp = false;
  while (xp >= getXpForNextLevel(level)) {
    xp -= getXpForNextLevel(level);
    level += 1;
    leveledUp = true;
  }
  return { xp, level, leveledUp };
}

/**
 * Find a valid mergeable pair on the board (for gentle shimmer hint)
 */
export function findMergeablePair(board: BoardSlot[]): [number, number] | null {
  const byItem = new Map<string, number[]>();
  for (let i = 0; i < board.length; i += 1) {
    const cell = board[i];
    if (!cell) continue;
    const def = ITEMS[cell.itemId];
    if (!def?.nextId) continue;
    const list = byItem.get(cell.itemId) || [];
    list.push(i);
    byItem.set(cell.itemId, list);
  }
  for (const indices of byItem.values()) {
    if (indices.length < 2) continue;
    const unlockedIdx = indices.find((idx) => !board[idx]?.locked);
    if (unlockedIdx === undefined) continue;
    const partnerIdx = indices.find((idx) => idx !== unlockedIdx);
    if (partnerIdx !== undefined) return [unlockedIdx, partnerIdx];
  }
  return null;
}

const ORDER_POOL: Array<{
  itemId: string;
  minLevel: number;
  coinValue: number;
  xpValue: number;
}> = [
  { itemId: 'coffee_3', minLevel: 1, coinValue: 18, xpValue: 4 },
  { itemId: 'coffee_4', minLevel: 1, coinValue: 32, xpValue: 6 },
  { itemId: 'coffee_5', minLevel: 2, coinValue: 50, xpValue: 8 },
  { itemId: 'coffee_6', minLevel: 2, coinValue: 78, xpValue: 12 },
  { itemId: 'bakery_3', minLevel: 1, coinValue: 16, xpValue: 4 },
  { itemId: 'bakery_4', minLevel: 1, coinValue: 30, xpValue: 6 },
  { itemId: 'bakery_5', minLevel: 2, coinValue: 48, xpValue: 8 },
  { itemId: 'bakery_6', minLevel: 2, coinValue: 72, xpValue: 11 },
  { itemId: 'bakery_7', minLevel: 3, coinValue: 105, xpValue: 15 },
  { itemId: 'beach_2', minLevel: 1, coinValue: 26, xpValue: 5 },
  { itemId: 'beach_3', minLevel: 2, coinValue: 45, xpValue: 8 },
  { itemId: 'beach_4', minLevel: 2, coinValue: 68, xpValue: 10 },
  { itemId: 'shell_2', minLevel: 1, coinValue: 22, xpValue: 5 },
  { itemId: 'shell_3', minLevel: 2, coinValue: 42, xpValue: 8 },
  { itemId: 'seafood_2', minLevel: 1, coinValue: 28, xpValue: 5 },
  { itemId: 'seafood_3', minLevel: 1, coinValue: 52, xpValue: 9 },
  { itemId: 'seafood_4', minLevel: 2, coinValue: 82, xpValue: 13 },
  { itemId: 'pet_2', minLevel: 1, coinValue: 32, xpValue: 6 },
  { itemId: 'pet_3', minLevel: 2, coinValue: 64, xpValue: 10 },
];

const CUSTOMER_ROTATION: Array<'leo' | 'maya' | 'nora'> = ['leo', 'maya', 'nora'];

export function createInitialOrders(): CustomerOrder[] {
  return [
    {
      id: 'ord_init_1',
      customerId: 'maya',
      requirements: [
        { itemId: 'coffee_6', count: 1 },
        { itemId: 'beach_4', count: 1 },
      ],
      coinReward: 84,
      xpReward: 14,
      smileReward: 1,
    },
    {
      id: 'ord_init_2',
      customerId: 'nora',
      requirements: [
        { itemId: 'bakery_7', count: 1 },
        { itemId: 'bakery_4', count: 1 },
      ],
      coinReward: 62,
      xpReward: 11,
      smileReward: 1,
    },
    {
      id: 'ord_init_3',
      customerId: 'leo',
      requirements: [{ itemId: 'coffee_4', count: 1 }],
      coinReward: 34,
      xpReward: 6,
      smileReward: 1,
    },
  ];
}

export function generateNextOrder(
  existingOrders: CustomerOrder[],
  level: number,
  rng: () => number = Math.random
): CustomerOrder {
  const usedCustomers = new Set(existingOrders.map((o) => o.customerId));
  const freeCustomer =
    CUSTOMER_ROTATION.find((c) => !usedCustomers.has(c)) ||
    CUSTOMER_ROTATION[Math.floor(rng() * CUSTOMER_ROTATION.length)];

  const eligible = ORDER_POOL.filter((item) => item.minLevel <= Math.max(1, level));
  const twoItems = rng() > 0.35 && eligible.length >= 2;
  const pickOne = () => eligible[Math.floor(rng() * eligible.length)];

  const first = pickOne();
  const requirements: OrderRequirement[] = [{ itemId: first.itemId, count: 1 }];
  let coinReward = first.coinValue;
  let xpReward = first.xpValue;

  if (twoItems) {
    let second = pickOne();
    let guard = 0;
    while (second.itemId === first.itemId && guard < 6) {
      second = pickOne();
      guard += 1;
    }
    if (second.itemId !== first.itemId) {
      requirements.push({ itemId: second.itemId, count: 1 });
      coinReward += second.coinValue;
      xpReward += second.xpValue;
    }
  }

  // Gentle bonus for multi-item orders
  if (requirements.length > 1) {
    coinReward = Math.round(coinReward * 1.15);
    xpReward = Math.round(xpReward * 1.1);
  }

  return {
    id: nextInstanceId('ord'),
    customerId: freeCustomer,
    requirements,
    coinReward,
    xpReward,
    smileReward: 1,
  };
}

export function getEnergyRefillGemCost(): number {
  return 10;
}

export function getStorageExpandGemCost(currentCapacity: number): number {
  return 15 + Math.max(0, currentCapacity - 8) * 5;
}

export function getSpeedupGemCost(remainingSeconds: number): number {
  return Math.max(2, Math.ceil(remainingSeconds / 15));
}

export function formatCountdown(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const mm = Math.floor(s / 60);
  const ss = s % 60;
  return `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
}

/** Return all items belonging to the same merge chain sorted by ascending level. */
export function getChainItems(itemId: string): ItemDefinition[] {
  const def = ITEMS[itemId];
  if (!def) return [];
  if (def.isGenerator) return [def];
  return Object.values(ITEMS)
    .filter((item) => item.category === def.category && !item.isGenerator)
    .sort((a, b) => a.level - b.level);
}

/** Find the generator item ID that drops items for the given item's category. */
export function getGeneratorForItem(itemId: string): string | null {
  const def = ITEMS[itemId];
  if (!def) return null;
  if (def.isGenerator) return def.id;
  if (def.category === 'coffee' || def.category === 'coin') return 'gen_coffee';
  if (def.category === 'bakery') return 'gen_bakery';
  if (def.category === 'beach' || def.category === 'shell' || def.category === 'gem') return 'gen_beach';
  if (def.category === 'seafood') return 'gen_seafood';
  if (def.category === 'pet' || def.category === 'chest') return 'gen_pet';
  return null;
}

/**
 * Returns board indices to highlight after closing the item upgrade guide:
 * includes the source generator(s) and unlocked chain items at or below target level.
 */
export function getGuideHighlightIndices(board: BoardSlot[], targetItemId: string): Set<number> {
  const target = ITEMS[targetItemId];
  const result = new Set<number>();
  if (!target) return result;
  const genId = getGeneratorForItem(targetItemId);
  for (let i = 0; i < board.length; i += 1) {
    const cell = board[i];
    if (!cell || cell.locked) continue;
    if (genId && cell.itemId === genId) {
      result.add(i);
      continue;
    }
    const def = ITEMS[cell.itemId];
    if (def && def.category === target.category && def.level <= target.level) {
      result.add(i);
    }
  }
  return result;
}

export { MAX_ENERGY, BOARD_COLS, BOARD_ROWS, BOARD_SIZE };
