import { BOARD_SIZE, ENERGY_REGEN_MS, ITEMS, createCell } from './catalog';
import {
  applyXp,
  canFulfillOrder,
  computeEnergyRegen,
  findMergeablePair,
  findNearestEmptyIndex,
  formatCountdown,
  fulfillOrderOnBoard,
  getChainItems,
  getGeneratorForItem,
  getGuideHighlightIndices,
  getOrderMatchedIndices,
  resolveBoardDrop,
  rollDropItem,
} from './engine';
import { BoardSlot, CustomerOrder } from './types';

function emptyBoard(): BoardSlot[] {
  return new Array(BOARD_SIZE).fill(null);
}

describe('merge engine', () => {
  it('merges two identical items into the next level and grants xp', () => {
    const board = emptyBoard();
    board[0] = createCell('coffee_1');
    board[1] = createCell('coffee_1');

    const res = resolveBoardDrop(board, 0, 1);
    expect(res.type).toBe('merge');
    if (res.type === 'merge') {
      expect(res.newItemId).toBe('coffee_2');
      expect(res.unlocked).toBe(false);
      expect(res.xpGain).toBeGreaterThan(0);
      expect(res.board[0]).toBeNull();
      expect(res.board[1]?.itemId).toBe('coffee_2');
    }
  });

  it('unlocks a cobweb-locked target when merged with matching item', () => {
    const board = emptyBoard();
    board[2] = createCell('bakery_3', false);
    board[9] = createCell('bakery_3', true);

    const res = resolveBoardDrop(board, 2, 9);
    expect(res.type).toBe('merge');
    if (res.type === 'merge') {
      expect(res.unlocked).toBe(true);
      expect(res.board[9]?.itemId).toBe('bakery_4');
      expect(res.board[9]?.locked).toBe(false);
    }
  });

  it('refuses swapping onto a locked mismatched item', () => {
    const board = emptyBoard();
    board[0] = createCell('coffee_1', false);
    board[1] = createCell('bakery_1', true);

    const res = resolveBoardDrop(board, 0, 1);
    expect(res.type).toBe('noop');
  });

  it('swaps two unlocked different items', () => {
    const board = emptyBoard();
    board[0] = createCell('coffee_2');
    board[5] = createCell('shell_1');

    const res = resolveBoardDrop(board, 0, 5);
    expect(res.type).toBe('swap');
    expect(res.board[0]?.itemId).toBe('shell_1');
    expect(res.board[5]?.itemId).toBe('coffee_2');
  });

  it('finds nearest empty index around generator', () => {
    const board = emptyBoard();
    board[10] = createCell('gen_coffee');
    board[9] = createCell('coffee_1');
    board[11] = createCell('coffee_1');
    board[3] = createCell('coffee_1');

    const empty = findNearestEmptyIndex(board, 10);
    // Directly below (row+1, col=3 -> index 17) is distance 1
    expect(empty).toBe(17);
  });

  it('regenerates energy based on elapsed time and caps at max', () => {
    const start = 1_000_000;
    const res1 = computeEnergyRegen(50, 100, start, start + ENERGY_REGEN_MS * 3 + 10_000);
    expect(res1.energy).toBe(53);
    expect(res1.gained).toBe(3);
    expect(res1.nextTickInSeconds).toBe(80);

    const resCap = computeEnergyRegen(99, 100, start, start + ENERGY_REGEN_MS * 5);
    expect(resCap.energy).toBe(100);
    expect(resCap.nextTickInSeconds).toBe(0);
  });

  it('checks and fulfills customer orders ignoring locked items', () => {
    const board = emptyBoard();
    board[0] = createCell('coffee_4', true);
    const order: CustomerOrder = {
      id: 'o1',
      customerId: 'leo',
      requirements: [{ itemId: 'coffee_4', count: 1 }],
      coinReward: 30,
      xpReward: 5,
      smileReward: 1,
    };
    expect(canFulfillOrder(board, order)).toBe(false);

    board[1] = createCell('coffee_4', false);
    expect(canFulfillOrder(board, order)).toBe(true);
    expect(Array.from(getOrderMatchedIndices(board, [order]))).toEqual([1]);

    const done = fulfillOrderOnBoard(board, order);
    expect(done).not.toBeNull();
    expect(done?.board[1]).toBeNull();
    expect(done?.board[0]?.locked).toBe(true);
  });

  it('uses boosted drop pool when x2 booster is active', () => {
    const gen = ITEMS.gen_coffee;
    const boostedItem = rollDropItem(gen, true, () => 0.01);
    expect(boostedItem).toBe('coffee_2');
    const normalItem = rollDropItem(gen, false, () => 0.01);
    expect(normalItem).toBe('coffee_1');
  });

  it('levels up cleanly when crossing xp threshold', () => {
    const res = applyXp(20, 1, 10);
    expect(res.level).toBe(2);
    expect(res.leveledUp).toBe(true);
    expect(res.xp).toBe(5);
  });

  it('finds a mergeable pair and formats countdown timer', () => {
    const board = emptyBoard();
    board[4] = createCell('shell_2');
    board[12] = createCell('shell_2');
    expect(findMergeablePair(board)).toEqual([4, 12]);
    expect(formatCountdown(95)).toBe('01:35');
  });

  it('builds item upgrade chain, resolves generator, and computes highlight indices', () => {
    const chain = getChainItems('coffee_4');
    expect(chain.map((i) => i.id)).toEqual([
      'coffee_1', 'coffee_2', 'coffee_3', 'coffee_4',
      'coffee_5', 'coffee_6', 'coffee_7', 'coffee_8',
    ]);
    expect(getGeneratorForItem('coffee_4')).toBe('gen_coffee');
    expect(getGeneratorForItem('bakery_7')).toBe('gen_bakery');
    expect(getGeneratorForItem('beach_4')).toBe('gen_beach');

    const board = emptyBoard();
    board[0] = createCell('gen_coffee');
    board[1] = createCell('coffee_2');
    board[2] = createCell('coffee_6'); // above target level 4
    board[3] = createCell('coffee_3', true); // locked
    board[4] = createCell('bakery_1'); // different chain

    const highlighted = Array.from(getGuideHighlightIndices(board, 'coffee_4')).sort();
    expect(highlighted).toEqual([0, 1]);
  });
});
