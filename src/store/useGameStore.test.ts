import { createCell, RENOVATION_TASKS } from '../game/catalog';
import { useEventStore } from './useEventStore';
import { useGameStore } from './useGameStore';

describe('useGameStore', () => {
  beforeEach(() => {
    useGameStore.getState().resetGame();
    useEventStore.getState().resetEvent();
  });

  it('spawns items from generator and deducts energy', () => {
    const before = useGameStore.getState();
    const genIdx = before.board.findIndex((c) => c?.itemId === 'gen_coffee');
    expect(genIdx).toBeGreaterThanOrEqual(0);
    const prevEnergy = before.energy;

    useGameStore.getState().tapCell(genIdx);

    const after = useGameStore.getState();
    expect(after.energy).toBe(prevEnergy - 1);
    expect(after.board[genIdx]?.charges).toBe((before.board[genIdx]?.charges ?? 18) - 1);
  });

  it('orange tree spawns for zero energy and auto-drops after cooldown', () => {
    const before = useGameStore.getState();
    const treeIdx = before.board.findIndex((c) => c?.itemId === 'gen_orange');
    expect(treeIdx).toBeGreaterThanOrEqual(0);
    const prevEnergy = before.energy;

    useGameStore.getState().tapCell(treeIdx);
    const afterTap = useGameStore.getState();
    expect(afterTap.energy).toBe(prevEnergy);

    // Force cooldown expiry and trigger tick()
    const patched = [...afterTap.board];
    patched[treeIdx] = { ...patched[treeIdx]!, charges: 0, cooldownUntil: 1000 };
    useGameStore.setState({ board: patched });
    useGameStore.getState().tick(5000);

    const afterTick = useGameStore.getState();
    expect(afterTick.board[treeIdx]?.cooldownUntil).toBeUndefined();
    expect(afterTick.lastEvent?.kind).toBe('spawn');
    expect(afterTick.lastEvent?.fromIndex).toBe(treeIdx);
  });

  it('seafood ice tray vanishes after its final charge is used', () => {
    const state = useGameStore.getState();
    const trayIdx = state.board.findIndex((c) => c?.itemId === 'seafood_tray');
    expect(trayIdx).toBeGreaterThanOrEqual(0);

    const patched = [...state.board];
    patched[trayIdx] = { ...patched[trayIdx]!, charges: 1 };
    useGameStore.setState({ board: patched });

    useGameStore.getState().tapCell(trayIdx);
    expect(useGameStore.getState().board[trayIdx]).toBeNull();
  });

  it('splits items with golden scissors via dropCell', () => {
    const state = useGameStore.getState();
    const scissorIdx = state.board.findIndex((c) => c?.itemId === 'golden_scissors');
    const targetIdx = state.board.findIndex((c) => c?.itemId === 'coffee_8');
    expect(scissorIdx).toBeGreaterThanOrEqual(0);
    expect(targetIdx).toBeGreaterThanOrEqual(0);

    const res = useGameStore.getState().dropCell(scissorIdx, targetIdx);
    expect(res.merged).toBe(true);
    const after = useGameStore.getState();
    expect(after.board[targetIdx]?.itemId).toBe('coffee_7');
    expect(useEventStore.getState().carolQuestProgress.scissors).toBe(1);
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
    const itemIdx = s.board.findIndex((c) => c && !c.locked && c.itemId === 'orange_3');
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

  it('delivers a ready order, rotates order, and awards random side-event drops', () => {
    const state = useGameStore.getState();
    const order = state.orders[0];
    const patchedBoard = [...state.board];
    order.requirements.forEach((req, idx) => {
      patchedBoard[idx] = createCell(req.itemId, false);
    });
    useGameStore.setState({ board: patchedBoard });

    const prevCoins = useGameStore.getState().coins;
    const prevDone = useGameStore.getState().totalOrdersCompleted;
    const prevTokens = useEventStore.getState().tokens;
    const prevEventEnergy = useEventStore.getState().eventEnergy;

    expect(useGameStore.getState().deliverOrder(order.id)).toBe(true);
    const after = useGameStore.getState();
    expect(after.coins).toBe(prevCoins + order.coinReward);
    expect(after.totalOrdersCompleted).toBe(prevDone + 1);
    expect(after.orders.length).toBe(state.orders.length);

    const evAfter = useEventStore.getState();
    expect(evAfter.tokens).toBeGreaterThan(prevTokens);
    expect(evAfter.eventEnergy).toBeGreaterThan(prevEventEnergy);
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

  it('unlocks Snow Carol VIP pass and claims rewards', () => {
    const ev = useEventStore.getState();
    expect(ev.claimCarolTier(1, 'vip')).toBe(false);
    expect(ev.unlockCarolVip()).toBe(true);
    const prevGems = useGameStore.getState().gems;
    expect(useEventStore.getState().claimCarolTier(1, 'vip')).toBe(true);
    expect(useGameStore.getState().gems).toBe(prevGems + 15);
  });
});
