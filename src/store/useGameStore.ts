import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { debouncedAsyncStorage } from './debouncedStorage';
import {
  INITIAL_STORAGE_CAPACITY,
  ITEMS,
  MAX_ENERGY,
  RENOVATION_TASKS,
  createCell,
  createInitialBoard,
  nextInstanceId,
} from '../game/catalog';
import {
  applyXp,
  computeEnergyRegen,
  createInitialOrders,
  findNearestEmptyIndex,
  fulfillOrderOnBoard,
  generateNextOrder,
  getEnergyRefillGemCost,
  getSpeedupGemCost,
  getStorageExpandGemCost,
  resolveBoardDrop,
  rollDropItem,
} from '../game/engine';
import { playSfx, triggerHaptic } from '../game/feedback';
import { FloatingFeedback, PersistedGameState } from '../game/types';

export interface TransientEvent {
  id: string;
  kind: 'merge' | 'spawn' | 'order' | 'error' | 'renovate' | 'collect';
  index?: number;
  fromIndex?: number;
  itemId?: string;
  text?: string;
}

interface GameActions {
  /** Called periodically by UI timer to regenerate energy & clear expired cooldowns */
  tick: (now?: number) => void;
  selectCell: (index: number | null) => void;
  /** Tap a cell: collects coin/gem, triggers generator spawn, or selects item */
  tapCell: (index: number) => void;
  /** Drop dragged item from `fromIndex` onto `toIndex` */
  dropCell: (fromIndex: number, toIndex: number) => { merged: boolean; targetIndex?: number };
  deliverOrder: (orderId: string) => boolean;
  sellSelected: () => boolean;
  collectSelected: () => boolean;
  speedUpSelectedGenerator: () => boolean;
  stashSelectedToStorage: () => boolean;
  retrieveFromStorage: (storageIndex: number) => boolean;
  expandStorage: () => boolean;
  refillEnergyWithGems: () => boolean;
  toggleBoosterX2: () => void;
  toggleSound: () => void;
  toggleHaptics: () => void;
  completeRenovation: (taskId: string) => boolean;
  resetGame: () => void;
  clearFeedback: (id: string) => void;
}

interface TransientState {
  feedbacks: FloatingFeedback[];
  lastEvent: TransientEvent | null;
  nextEnergySeconds: number;
}

export type GameStore = PersistedGameState & TransientState & GameActions;

function createDefaultPersistedState(): PersistedGameState {
  return {
    version: 2,
    board: createInitialBoard(),
    storage: [],
    storageCapacity: INITIAL_STORAGE_CAPACITY,
    orders: createInitialOrders(),
    completedOrderIds: [],
    renovatedIds: [],
    energy: 86,
    maxEnergy: MAX_ENERGY,
    energyUpdatedAt: Date.now(),
    coins: 120,
    gems: 35,
    xp: 8,
    level: 2,
    smiles: 11,
    goalCoins: 420,
    goalTarget: 500,
    goalStage: 1,
    boosterX2: false,
    soundEnabled: true,
    hapticsEnabled: true,
    selectedIndex: null,
    totalMerges: 0,
    totalOrdersCompleted: 0,
  };
}

function makeFeedback(
  text: string,
  kind: FloatingFeedback['kind']
): FloatingFeedback {
  return {
    id: nextInstanceId('fb'),
    text,
    kind,
    createdAt: Date.now(),
  };
}

export const useGameStore = create<GameStore>()(
  persist(
    (set, get) => ({
      ...createDefaultPersistedState(),
      feedbacks: [],
      lastEvent: null,
      nextEnergySeconds: 0,

      clearFeedback: (id) => {
        set((s) => ({ feedbacks: s.feedbacks.filter((f) => f.id !== id) }));
      },

      tick: (now = Date.now()) => {
        const s = get();
        const regen = computeEnergyRegen(s.energy, s.maxEnergy, s.energyUpdatedAt, now);

        let boardChanged = false;
        const nextBoard = s.board.map((cell) => {
          if (!cell || !cell.cooldownUntil) return cell;
          if (now >= cell.cooldownUntil) {
            boardChanged = true;
            const def = ITEMS[cell.itemId];
            return {
              ...cell,
              cooldownUntil: undefined,
              charges: def?.maxCharges ?? 12,
            };
          }
          return cell;
        });

        if (
          regen.gained > 0 ||
          regen.nextTickInSeconds !== s.nextEnergySeconds ||
          boardChanged
        ) {
          set({
            energy: regen.energy,
            energyUpdatedAt: regen.energyUpdatedAt,
            nextEnergySeconds: regen.nextTickInSeconds,
            board: boardChanged ? nextBoard : s.board,
          });
        }
      },

      selectCell: (index) => {
        set({ selectedIndex: index });
      },

      tapCell: (index) => {
        const s = get();
        const cell = s.board[index];
        if (!cell) {
          set({ selectedIndex: null });
          return;
        }
        const def = ITEMS[cell.itemId];
        if (!def) return;

        // Treasure chest tap: burst coins + gems + energy!
        if (!cell.locked && def.chestRewards) {
          const nextBoard = [...s.board];
          nextBoard[index] = null;
          const { coins: cGain, gems: gGain, energy: eGain } = def.chestRewards;
          const fb = makeFeedback(`🎁 开启宝箱 +${cGain}金 +${gGain}钻 +${eGain}体！`, 'gem');
          playSfx('renovate', s.soundEnabled);
          triggerHaptic('success', s.hapticsEnabled);
          set({
            board: nextBoard,
            coins: s.coins + cGain,
            gems: s.gems + gGain,
            energy: Math.min(s.maxEnergy + 30, s.energy + eGain),
            goalCoins: s.goalCoins + cGain,
            selectedIndex: null,
            feedbacks: [...s.feedbacks.slice(-4), fb],
            lastEvent: { id: nextInstanceId('ev'), kind: 'collect', index, text: fb.text },
          });
          return;
        }

        // If tapping an already selected collectible OR tapping a coin/gem directly, collect it!
        if (!cell.locked && def.collectType && def.collectAmount) {
          const nextBoard = [...s.board];
          nextBoard[index] = null;
          const isCoin = def.collectType === 'coins';
          const amount = def.collectAmount;
          const fb = makeFeedback(isCoin ? `+${amount} 金币` : `+${amount} 宝石`, isCoin ? 'coin' : 'gem');
          playSfx('coin', s.soundEnabled);
          triggerHaptic('success', s.hapticsEnabled);
          set({
            board: nextBoard,
            coins: isCoin ? s.coins + amount : s.coins,
            gems: isCoin ? s.gems : s.gems + amount,
            goalCoins: isCoin ? s.goalCoins + amount : s.goalCoins,
            selectedIndex: null,
            feedbacks: [...s.feedbacks.slice(-4), fb],
            lastEvent: { id: nextInstanceId('ev'), kind: 'collect', index, text: fb.text },
          });
          return;
        }

        // Generator tap: spawn item into nearest empty cell
        if (!cell.locked && def.isGenerator) {
          const now = Date.now();
          if (cell.cooldownUntil && now < cell.cooldownUntil) {
            playSfx('error', s.soundEnabled);
            triggerHaptic('error', s.hapticsEnabled);
            set({
              selectedIndex: index,
              feedbacks: [...s.feedbacks.slice(-4), makeFeedback('冷却充能中，可点击下方宝石加速', 'info')],
              lastEvent: { id: nextInstanceId('ev'), kind: 'error', index },
            });
            return;
          }

          const energyCost = s.boosterX2 ? 2 : 1;
          if (s.energy < energyCost) {
            playSfx('error', s.soundEnabled);
            triggerHaptic('error', s.hapticsEnabled);
            set({
              selectedIndex: index,
              feedbacks: [...s.feedbacks.slice(-4), makeFeedback(`体力不足（需要 ${energyCost}）`, 'energy')],
              lastEvent: { id: nextInstanceId('ev'), kind: 'error', index },
            });
            return;
          }

          const emptyIdx = findNearestEmptyIndex(s.board, index);
          if (emptyIdx === -1) {
            playSfx('error', s.soundEnabled);
            triggerHaptic('error', s.hapticsEnabled);
            set({
              selectedIndex: index,
              feedbacks: [...s.feedbacks.slice(-4), makeFeedback('棋盘已满，先合成或放进储物箱吧', 'info')],
              lastEvent: { id: nextInstanceId('ev'), kind: 'error', index },
            });
            return;
          }

          const spawnedId = rollDropItem(def, s.boosterX2);
          if (!spawnedId) return;

          const nextBoard = [...s.board];
          nextBoard[emptyIdx] = createCell(spawnedId, false);

          const remainingCharges = Math.max(0, (cell.charges ?? def.maxCharges ?? 12) - 1);
          const cooledDown = remainingCharges <= 0;
          nextBoard[index] = {
            ...cell,
            charges: cooledDown ? 0 : remainingCharges,
            cooldownUntil: cooledDown
              ? now + (def.cooldownSeconds ?? 45) * 1000
              : undefined,
          };

          const prevFull = s.energy >= s.maxEnergy;
          const nextEnergy = s.energy - energyCost;

          playSfx('pop', s.soundEnabled);
          triggerHaptic('tap', s.hapticsEnabled);

          set({
            board: nextBoard,
            energy: nextEnergy,
            energyUpdatedAt: prevFull ? now : s.energyUpdatedAt,
            selectedIndex: index,
            lastEvent: {
              id: nextInstanceId('ev'),
              kind: 'spawn',
              index: emptyIdx,
              fromIndex: index,
              itemId: spawnedId,
            },
          });
          return;
        }

        // Ordinary item: select it for info bar
        triggerHaptic('tap', s.hapticsEnabled);
        set({ selectedIndex: index });
      },

      dropCell: (fromIndex, toIndex) => {
        const s = get();
        const outcome = resolveBoardDrop(s.board, fromIndex, toIndex);
        if (outcome.type === 'noop') {
          if (fromIndex !== toIndex) {
            playSfx('error', s.soundEnabled);
          }
          return { merged: false };
        }
        if (outcome.type === 'move' || outcome.type === 'swap') {
          triggerHaptic('tap', s.hapticsEnabled);
          set({
            board: outcome.board,
            selectedIndex: toIndex,
          });
          return { merged: false };
        }

        // Merge!
        const newDef = ITEMS[outcome.newItemId];
        const xpResult = applyXp(s.xp, s.level, outcome.xpGain);
        const fbs: FloatingFeedback[] = [
          makeFeedback(
            outcome.unlocked
              ? `解锁并合成「${newDef?.name ?? ''}」!`
              : `合成「${newDef?.name ?? ''}」`,
            'merge'
          ),
        ];
        let bonusGems = s.gems;
        let bonusEnergy = s.energy;
        if (xpResult.leveledUp) {
          bonusGems += 10;
          bonusEnergy = Math.min(s.maxEnergy, bonusEnergy + 20);
          fbs.push(makeFeedback(`升级 Lv.${xpResult.level}！+10宝石 +20体力`, 'gem'));
        }

        playSfx('merge', s.soundEnabled);
        triggerHaptic(xpResult.leveledUp ? 'success' : 'merge', s.hapticsEnabled);

        set({
          board: outcome.board,
          selectedIndex: outcome.targetIndex,
          xp: xpResult.xp,
          level: xpResult.level,
          gems: bonusGems,
          energy: bonusEnergy,
          totalMerges: s.totalMerges + 1,
          feedbacks: [...s.feedbacks.slice(-3), ...fbs],
          lastEvent: {
            id: nextInstanceId('ev'),
            kind: 'merge',
            index: outcome.targetIndex,
            text: newDef?.name,
          },
        });
        return { merged: true, targetIndex: outcome.targetIndex };
      },

      deliverOrder: (orderId) => {
        const s = get();
        const order = s.orders.find((o) => o.id === orderId);
        if (!order) return false;
        const fulfilled = fulfillOrderOnBoard(s.board, order);
        if (!fulfilled) {
          playSfx('error', s.soundEnabled);
          triggerHaptic('error', s.hapticsEnabled);
          set({
            feedbacks: [...s.feedbacks.slice(-4), makeFeedback('订单所需物品还没齐哦', 'info')],
          });
          return false;
        }

        const remainingOrders = s.orders.filter((o) => o.id !== orderId);
        const nextOrder = generateNextOrder(remainingOrders, s.level);
        const nextGoalCoins = s.goalCoins + order.coinReward;
        let goalCoins = nextGoalCoins;
        let goalTarget = s.goalTarget;
        let goalStage = s.goalStage;
        let nextGems = s.gems;
        let nextEnergy = s.energy;
        const fbs: FloatingFeedback[] = [
          makeFeedback(`订单完成 +${order.coinReward} 金币`, 'coin'),
        ];

        if (nextGoalCoins >= goalTarget) {
          goalCoins = nextGoalCoins - goalTarget;
          goalStage += 1;
          goalTarget = Math.round(goalTarget * 1.25);
          nextGems += 12;
          nextEnergy = Math.min(s.maxEnergy, nextEnergy + 25);
          fbs.push(makeFeedback('达成阶段宝箱！+12宝石 +25体力', 'gem'));
        }

        const xpRes = applyXp(s.xp, s.level, order.xpReward);
        if (xpRes.leveledUp) {
          nextGems += 10;
          nextEnergy = Math.min(s.maxEnergy, nextEnergy + 20);
          fbs.push(makeFeedback(`升级 Lv.${xpRes.level}！`, 'xp'));
        }

        playSfx('order', s.soundEnabled);
        triggerHaptic('success', s.hapticsEnabled);

        set({
          board: fulfilled.board,
          orders: [...remainingOrders, nextOrder],
          completedOrderIds: [...s.completedOrderIds, orderId].slice(-50),
          coins: s.coins + order.coinReward,
          gems: nextGems,
          energy: nextEnergy,
          xp: xpRes.xp,
          level: xpRes.level,
          smiles: s.smiles + order.smileReward,
          goalCoins,
          goalTarget,
          goalStage,
          totalOrdersCompleted: s.totalOrdersCompleted + 1,
          selectedIndex: null,
          feedbacks: [...s.feedbacks.slice(-2), ...fbs],
          lastEvent: { id: nextInstanceId('ev'), kind: 'order' },
        });
        return true;
      },

      sellSelected: () => {
        const s = get();
        if (s.selectedIndex === null) return false;
        const cell = s.board[s.selectedIndex];
        if (!cell || cell.locked) return false;
        const def = ITEMS[cell.itemId];
        if (!def || def.isGenerator || def.sellValue <= 0) return false;

        const nextBoard = [...s.board];
        nextBoard[s.selectedIndex] = null;
        playSfx('coin', s.soundEnabled);
        triggerHaptic('tap', s.hapticsEnabled);
        set({
          board: nextBoard,
          coins: s.coins + def.sellValue,
          selectedIndex: null,
          feedbacks: [...s.feedbacks.slice(-4), makeFeedback(`出售 +${def.sellValue} 金币`, 'coin')],
        });
        return true;
      },

      collectSelected: () => {
        const s = get();
        if (s.selectedIndex === null) return false;
        const cell = s.board[s.selectedIndex];
        if (!cell) return false;
        const def = ITEMS[cell.itemId];
        if (!def?.collectType || !def.collectAmount) return false;
        get().tapCell(s.selectedIndex);
        return true;
      },

      speedUpSelectedGenerator: () => {
        const s = get();
        if (s.selectedIndex === null) return false;
        const cell = s.board[s.selectedIndex];
        if (!cell || !cell.cooldownUntil) return false;
        const remainingSec = Math.max(1, Math.ceil((cell.cooldownUntil - Date.now()) / 1000));
        const cost = getSpeedupGemCost(remainingSec);
        if (s.gems < cost) {
          playSfx('error', s.soundEnabled);
          set({
            feedbacks: [...s.feedbacks.slice(-4), makeFeedback(`宝石不足（需要 ${cost}）`, 'gem')],
          });
          return false;
        }
        const def = ITEMS[cell.itemId];
        const nextBoard = [...s.board];
        nextBoard[s.selectedIndex] = {
          ...cell,
          cooldownUntil: undefined,
          charges: def?.maxCharges ?? 12,
        };
        playSfx('merge', s.soundEnabled);
        triggerHaptic('success', s.hapticsEnabled);
        set({
          board: nextBoard,
          gems: s.gems - cost,
          feedbacks: [...s.feedbacks.slice(-4), makeFeedback('已加速充能完毕！', 'info')],
        });
        return true;
      },

      stashSelectedToStorage: () => {
        const s = get();
        if (s.selectedIndex === null) return false;
        const cell = s.board[s.selectedIndex];
        if (!cell || cell.locked) return false;
        if (s.storage.length >= s.storageCapacity) {
          playSfx('error', s.soundEnabled);
          set({
            feedbacks: [...s.feedbacks.slice(-4), makeFeedback('储物箱已满，可扩充格子', 'info')],
          });
          return false;
        }
        const nextBoard = [...s.board];
        nextBoard[s.selectedIndex] = null;
        triggerHaptic('tap', s.hapticsEnabled);
        set({
          board: nextBoard,
          storage: [...s.storage, cell],
          selectedIndex: null,
          feedbacks: [...s.feedbacks.slice(-4), makeFeedback('已存入储物箱', 'info')],
        });
        return true;
      },

      retrieveFromStorage: (storageIndex) => {
        const s = get();
        const item = s.storage[storageIndex];
        if (!item) return false;
        const emptyIdx = findNearestEmptyIndex(s.board, Math.floor(s.board.length / 2));
        if (emptyIdx === -1) {
          playSfx('error', s.soundEnabled);
          set({
            feedbacks: [...s.feedbacks.slice(-4), makeFeedback('棋盘已满，无法取出', 'info')],
          });
          return false;
        }
        const nextBoard = [...s.board];
        nextBoard[emptyIdx] = { ...item, spawnedAt: Date.now() };
        const nextStorage = s.storage.filter((_, idx) => idx !== storageIndex);
        playSfx('pop', s.soundEnabled);
        triggerHaptic('tap', s.hapticsEnabled);
        set({
          board: nextBoard,
          storage: nextStorage,
          selectedIndex: emptyIdx,
        });
        return true;
      },

      expandStorage: () => {
        const s = get();
        const cost = getStorageExpandGemCost(s.storageCapacity);
        if (s.gems < cost) {
          playSfx('error', s.soundEnabled);
          set({
            feedbacks: [...s.feedbacks.slice(-4), makeFeedback(`宝石不足（需要 ${cost}）`, 'gem')],
          });
          return false;
        }
        playSfx('merge', s.soundEnabled);
        set({
          gems: s.gems - cost,
          storageCapacity: s.storageCapacity + 2,
          feedbacks: [...s.feedbacks.slice(-4), makeFeedback('储物箱扩容 +2 格！', 'info')],
        });
        return true;
      },

      refillEnergyWithGems: () => {
        const s = get();
        if (s.energy >= s.maxEnergy) return false;
        const cost = getEnergyRefillGemCost();
        if (s.gems < cost) {
          playSfx('error', s.soundEnabled);
          set({
            feedbacks: [...s.feedbacks.slice(-4), makeFeedback(`宝石不足（需要 ${cost}）`, 'gem')],
          });
          return false;
        }
        playSfx('order', s.soundEnabled);
        triggerHaptic('success', s.hapticsEnabled);
        set({
          gems: s.gems - cost,
          energy: s.maxEnergy,
          energyUpdatedAt: Date.now(),
          feedbacks: [...s.feedbacks.slice(-4), makeFeedback('体力已补满至 100！', 'energy')],
        });
        return true;
      },

      toggleBoosterX2: () => {
        const s = get();
        triggerHaptic('tap', s.hapticsEnabled);
        set({
          boosterX2: !s.boosterX2,
          feedbacks: [
            ...s.feedbacks.slice(-4),
            makeFeedback(!s.boosterX2 ? '已开启 ×2 双倍产出！' : '已切回普通 ×1 产出', 'info'),
          ],
        });
      },

      toggleSound: () => set((s) => ({ soundEnabled: !s.soundEnabled })),
      toggleHaptics: () => set((s) => ({ hapticsEnabled: !s.hapticsEnabled })),

      completeRenovation: (taskId) => {
        const s = get();
        if (s.renovatedIds.includes(taskId)) return false;
        const task = RENOVATION_TASKS.find((t) => t.id === taskId);
        if (!task) return false;
        if (s.coins < task.cost) {
          playSfx('error', s.soundEnabled);
          triggerHaptic('error', s.hapticsEnabled);
          set({
            feedbacks: [...s.feedbacks.slice(-4), makeFeedback(`金币不足（需要 ${task.cost}）`, 'coin')],
          });
          return false;
        }
        const xpRes = applyXp(s.xp, s.level, task.xpReward);
        playSfx('renovate', s.soundEnabled);
        triggerHaptic('success', s.hapticsEnabled);
        set({
          coins: s.coins - task.cost,
          xp: xpRes.xp,
          level: xpRes.level,
          renovatedIds: [...s.renovatedIds, taskId],
          feedbacks: [
            ...s.feedbacks.slice(-4),
            makeFeedback(`焕新完成：${task.title}！`, 'xp'),
          ],
          lastEvent: { id: nextInstanceId('ev'), kind: 'renovate', text: task.title },
        });
        return true;
      },

      resetGame: () => {
        set({
          ...createDefaultPersistedState(),
          feedbacks: [makeFeedback('已开启全新海畔小馆！', 'info')],
          lastEvent: null,
          nextEnergySeconds: 0,
        });
      },
    }),
    {
      name: 'romantic-harbor-save-v1',
      storage: createJSONStorage(() => debouncedAsyncStorage),
      onRehydrateStorage: () => (state) => {
        if (!state || state.version >= 2) return;
        // Non-destructive v1 -> v2 upgrade: place new seafood/pet/orange generators + gift chest
        const nextBoard = [...state.board];
        const nextStorage = [...state.storage];
        const welcomeItems = ['gen_seafood', 'gen_pet', 'gen_orange', 'gift_chest'];
        for (const itemId of welcomeItems) {
          const alreadyHas =
            nextBoard.some((c) => c?.itemId === itemId) ||
            nextStorage.some((c) => c.itemId === itemId);
          if (alreadyHas) continue;
          const emptyIdx = findNearestEmptyIndex(nextBoard, 31);
          if (emptyIdx >= 0) {
            nextBoard[emptyIdx] = createCell(itemId, false);
          } else {
            nextStorage.push(createCell(itemId, false));
          }
        }
        useGameStore.setState({
          version: 2,
          board: nextBoard,
          storage: nextStorage,
        });
      },
      partialize: (state): PersistedGameState => ({
        version: state.version,
        board: state.board,
        storage: state.storage,
        storageCapacity: state.storageCapacity,
        orders: state.orders,
        completedOrderIds: state.completedOrderIds,
        renovatedIds: state.renovatedIds,
        energy: state.energy,
        maxEnergy: state.maxEnergy,
        energyUpdatedAt: state.energyUpdatedAt,
        coins: state.coins,
        gems: state.gems,
        xp: state.xp,
        level: state.level,
        smiles: state.smiles,
        goalCoins: state.goalCoins,
        goalTarget: state.goalTarget,
        goalStage: state.goalStage,
        boosterX2: state.boosterX2,
        soundEnabled: state.soundEnabled,
        hapticsEnabled: state.hapticsEnabled,
        selectedIndex: state.selectedIndex,
        totalMerges: state.totalMerges,
        totalOrdersCompleted: state.totalOrdersCompleted,
      }),
    }
  )
);
