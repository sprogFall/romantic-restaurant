import { ADVENTURE_NODES, makeEventCell } from '../game/eventCatalog';
import { useEventStore } from './useEventStore';

describe('useEventStore', () => {
  beforeEach(() => {
    useEventStore.getState().resetEvent();
  });

  it('hits unlocked adventure obstacle and grants reward on final hit', () => {
    const startEnergy = useEventStore.getState().eventEnergy;
    // n_workshop starts at 1/3 hits and is unlocked (snow_pile & snowman cleared)
    expect(useEventStore.getState().hitAdventureNode('n_workshop')).toBe(true);
    expect(useEventStore.getState().eventEnergy).toBe(startEnergy - ADVENTURE_NODES[2].costPerHit);
    expect(useEventStore.getState().nodeHits.n_workshop).toBe(2);

    const prevTokens = useEventStore.getState().tokens;
    expect(useEventStore.getState().hitAdventureNode('n_workshop')).toBe(true);
    expect(useEventStore.getState().tokens).toBe(prevTokens + 8);
  });

  it('shatters glass-locked winter tile when merged with matching item', () => {
    const board = [...useEventStore.getState().winterBoard];
    board[0] = makeEventCell('w_mitten', false);
    board[1] = makeEventCell('w_mitten', true);
    useEventStore.setState({ winterBoard: board });

    useEventStore.getState().dropWinterCell(0, 1);

    const after = useEventStore.getState();
    expect(after.winterBoard[0]).toBeNull();
    expect(after.winterBoard[1]?.itemId).toBe('w_stocking');
    expect(after.winterBoard[1]?.locked).toBe(false);
    expect(after.winterMerges).toBe(1);
  });

  it('spawns items via sleigh dropper and consumes tokens', () => {
    const prev = useEventStore.getState().tokens;
    expect(useEventStore.getState().pressSleighDropper()).toBe(true);
    expect(useEventStore.getState().tokens).toBe(prev - 1);
  });

  it('feeds the cat collector on sleigh board for bonus tokens', () => {
    const board = [...useEventStore.getState().sleighBoard];
    const catIdx = board.findIndex((c) => c?.itemId === 's_cat_collector');
    expect(catIdx).toBeGreaterThanOrEqual(0);
    board[0] = makeEventCell('s_sweater', false);
    useEventStore.setState({ sleighBoard: board, catOrderItemId: 's_sweater' });

    const prevTokens = useEventStore.getState().tokens;
    useEventStore.getState().dropSleighCell(0, catIdx);

    const after = useEventStore.getState();
    expect(after.tokens).toBe(prevTokens + 10);
    expect(after.catOrdersDone).toBe(1);
    expect(after.sleighBoard[0]).toBeNull();
  });

  it('unlocks VIP track and claims eligible pass rewards', () => {
    expect(useEventStore.getState().claimPassReward('m_sleigh', 'vip')).toBe(false);
    useEventStore.getState().unlockVipPass();
    expect(useEventStore.getState().vipUnlocked).toBe(true);
    expect(useEventStore.getState().claimPassReward('m_sleigh', 'vip')).toBe(true);
    expect(useEventStore.getState().claimedVipPassIds).toContain('m_sleigh');
  });
});
