import { createCell, RENOVATION_TASKS } from '../game/catalog';
import { useGameStore } from './useGameStore';

describe('useGameStore', () => {
  beforeEach(() => {
    useGameStore.getState().resetGame();
  });

  it('spawns items from generator and deducts energy', () => {
    const before = useGameStore.getState();
    const genIdx = before.board.findIndex((c) => c?.itemId === 'gen_coffee');
    expect(genIdx).toBeGreaterThanOrEqual(0);
    const prevEnergy = before.energy;

    useGameStore.getState().tapCell(genIdx);

    const after = useGameStore.getState();
    expect(after.energy).toBe(prevEnergy - 1);
    expect(after.board[genIdx]?.charges).toBe((before.board[genIdx]?.charges ?? 14) - 1);
  });

  it('collects coins directly on tap', () => {
    const state = useGameStore.getState();
    const coinIdx = state.board.findIndex((c) => c?.itemId === 'coin_1');
    expect(coinIdx).toBeGreaterThanOrEqual(0);
    const prevCoins = state.coins;

    useGameStore.getState().tapCell(coinIdx);

    const after = useGameStore.getState();
    expect(after.coins).toBe(prevCoins + 8);
    expect(after.board[coinIdx]).toBeNull();
  });

  it('stashes and retrieves an item via storage fridge', () => {
    const s = useGameStore.getState();
    const itemIdx = s.board.findIndex((c) => c && !c.locked && c.itemId === 'bakery_3');
    expect(itemIdx).toBeGreaterThanOrEqual(0);

    s.selectCell(itemIdx);
    expect(useGameStore.getState().stashSelectedToStorage()).toBe(true);
    expect(useGameStore.getState().storage.length).toBe(1);
    expect(useGameStore.getState().board[itemIdx]).toBeNull();

    expect(useGameStore.getState().retrieveFromStorage(0)).toBe(true);
    expect(useGameStore.getState().storage.length).toBe(0);
  });

  it('completes a renovation task when coins are sufficient', () => {
    const first = RENOVATION_TASKS[0];
    useGameStore.setState({ coins: 500 });
    expect(useGameStore.getState().completeRenovation(first.id)).toBe(true);
    expect(useGameStore.getState().renovatedIds).toContain(first.id);
    expect(useGameStore.getState().coins).toBe(500 - first.cost);
  });

  it('delivers a ready order and rotates in a new order', () => {
    const state = useGameStore.getState();
    const order = state.orders[0];
    const patchedBoard = [...state.board];
    order.requirements.forEach((req, idx) => {
      patchedBoard[idx] = createCell(req.itemId, false);
    });
    useGameStore.setState({ board: patchedBoard });

    const prevCoins = useGameStore.getState().coins;
    const prevDone = useGameStore.getState().totalOrdersCompleted;

    expect(useGameStore.getState().deliverOrder(order.id)).toBe(true);
    const after = useGameStore.getState();
    expect(after.coins).toBe(prevCoins + order.coinReward);
    expect(after.totalOrdersCompleted).toBe(prevDone + 1);
    expect(after.orders.length).toBe(state.orders.length);
  });

  it('opens a red treasure chest for coins, gems, and energy', () => {
    const state = useGameStore.getState();
    const chestIdx = state.board.findIndex((c) => c?.itemId === 'gift_chest');
    expect(chestIdx).toBeGreaterThanOrEqual(0);
    const prevCoins = state.coins;
    const prevGems = state.gems;
    const prevEnergy = state.energy;

    useGameStore.getState().tapCell(chestIdx);
    const after = useGameStore.getState();
    expect(after.board[chestIdx]).toBeNull();
    expect(after.coins).toBe(prevCoins + 35);
    expect(after.gems).toBe(prevGems + 6);
    expect(after.energy).toBeGreaterThan(prevEnergy);
  });
});
