import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import {
  ADVENTURE_NODES,
  ADVENTURE_TASKS,
  EVENT_ENERGY_REGEN_MS,
  EVENT_ITEMS,
  MAX_EVENT_ENERGY,
  PASS_MILESTONES,
  SLEIGH_COLS,
  SLEIGH_DROP_POOL,
  SLEIGH_LUCKY_POOL,
  SLEIGH_ROWS,
  WINTER_COLS,
  WINTER_ROWS,
  createInitialSleighBoard,
  createInitialWinterBoard,
  makeEventCell,
} from '../game/eventCatalog';
import { playSfx, triggerHaptic } from '../game/feedback';
import { BoardSlot } from '../game/types';
import { useGameStore } from './useGameStore';

interface EventPersisted {
  eventEnergy: number;
  eventEnergyUpdatedAt: number;
  tokens: number;
  cookieCount: number;
  cookieTarget: number;
  nodeHits: Record<string, number>;
  grandChestClaimed: boolean;
  claimedTaskIds: string[];
  winterBoard: BoardSlot[];
  winterMerges: number;
  winterDiscovered: string[];
  sleighBoard: BoardSlot[];
  sleighDiscovered: string[];
  sleighX2: boolean;
  catOrderItemId: string;
  catOrdersDone: number;
  vipUnlocked: boolean;
  claimedFreePassIds: string[];
  claimedVipPassIds: string[];
}

interface EventPulse {
  board: 'winter' | 'sleigh';
  index: number;
  id: number;
  kind?: 'merge' | 'spawn';
  fromIndex?: number;
  itemId?: string;
  isLucky?: boolean;
}

interface EventTransient {
  eventToast: string | null;
  lastEventPulse: EventPulse | null;
  nextEventEnergySec: number;
}

interface EventActions {
  tickEvent: (now?: number) => void;
  clearToast: () => void;
  hitAdventureNode: (nodeId: string) => boolean;
  claimGrandChest: () => boolean;
  claimCookieMilestone: () => boolean;
  claimAdventureTask: (taskId: string) => boolean;
  tapWinterCell: (index: number) => void;
  dropWinterCell: (from: number, to: number) => void;
  tapSleighCell: (index: number) => void;
  dropSleighCell: (from: number, to: number) => void;
  pressSleighDropper: () => boolean;
  toggleSleighX2: () => void;
  unlockVipPass: () => void;
  claimPassReward: (milestoneId: string, track: 'free' | 'vip') => boolean;
  claimAllPassRewards: () => number;
  resetEvent: () => void;
}

export type EventStore = EventPersisted & EventTransient & EventActions;

const CAT_ORDER_ROTATION = ['s_sweater', 's_truck', 's_ring', 's_balloon', 's_plane'];

function pickWeighted(pool: Array<{ itemId: string; weight: number }>): string {
  const total = pool.reduce((sum, p) => sum + p.weight, 0);
  let r = Math.random() * total;
  for (const entry of pool) {
    r -= entry.weight;
    if (r <= 0) return entry.itemId;
  }
  return pool[0].itemId;
}

function findEmpty(board: BoardSlot[], cols: number, rows: number): number {
  const empties: number[] = [];
  for (let i = 0; i < cols * rows; i += 1) {
    if (!board[i]) empties.push(i);
  }
  if (empties.length === 0) return -1;
  return empties[Math.floor(Math.random() * empties.length)];
}

function initialEventState(): EventPersisted {
  return {
    eventEnergy: 96,
    eventEnergyUpdatedAt: Date.now(),
    tokens: 18,
    cookieCount: 16,
    cookieTarget: 80,
    nodeHits: { n_snow_pile: 2, n_snowman: 3, n_workshop: 1 },
    grandChestClaimed: false,
    claimedTaskIds: [],
    winterBoard: createInitialWinterBoard(),
    winterMerges: 0,
    winterDiscovered: ['w_cane', 'w_bauble', 'w_mitten', 'w_stocking', 'w_hat'],
    sleighBoard: createInitialSleighBoard(),
    sleighDiscovered: ['s_sleigh', 's_truck', 's_balloon', 's_plane', 's_rocket', 's_sweater', 's_ring'],
    sleighX2: false,
    catOrderItemId: 's_sweater',
    catOrdersDone: 0,
    vipUnlocked: false,
    claimedFreePassIds: ['m_sleigh'],
    claimedVipPassIds: [],
  };
}

let pulseSeq = 1;

export const useEventStore = create<EventStore>()(
  persist(
    (set, get) => ({
      ...initialEventState(),
      eventToast: null,
      lastEventPulse: null,
      nextEventEnergySec: 0,

      clearToast: () => set({ eventToast: null }),

      tickEvent: (now = Date.now()) => {
        const s = get();
        if (s.eventEnergy >= MAX_EVENT_ENERGY) {
          if (s.nextEventEnergySec !== 0) set({ nextEventEnergySec: 0, eventEnergyUpdatedAt: now });
          return;
        }
        const elapsed = Math.max(0, now - s.eventEnergyUpdatedAt);
        const gained = Math.floor(elapsed / EVENT_ENERGY_REGEN_MS);
        if (gained > 0) {
          const next = Math.min(MAX_EVENT_ENERGY, s.eventEnergy + gained);
          set({
            eventEnergy: next,
            eventEnergyUpdatedAt: next >= MAX_EVENT_ENERGY ? now : s.eventEnergyUpdatedAt + gained * EVENT_ENERGY_REGEN_MS,
            nextEventEnergySec: next >= MAX_EVENT_ENERGY ? 0 : Math.ceil((EVENT_ENERGY_REGEN_MS - (elapsed % EVENT_ENERGY_REGEN_MS)) / 1000),
          });
        } else {
          const rem = Math.max(1, Math.ceil((EVENT_ENERGY_REGEN_MS - elapsed) / 1000));
          if (rem !== s.nextEventEnergySec) set({ nextEventEnergySec: rem });
        }
      },

      hitAdventureNode: (nodeId) => {
        const s = get();
        const main = useGameStore.getState();
        const node = ADVENTURE_NODES.find((n) => n.id === nodeId);
        if (!node) return false;
        const doneHits = s.nodeHits[nodeId] || 0;
        if (doneHits >= node.maxHits) return false;
        if (node.unlockAfter && (s.nodeHits[node.unlockAfter] || 0) < (ADVENTURE_NODES.find((n) => n.id === node.unlockAfter)?.maxHits ?? 1)) {
          set({ eventToast: '请先清理上一处障碍！' });
          playSfx('error', main.soundEnabled);
          return false;
        }
        if (s.eventEnergy < node.costPerHit) {
          set({ eventToast: `探险体力不足（需 ${node.costPerHit}），可去冬日棋盘点能量瓶！` });
          playSfx('error', main.soundEnabled);
          triggerHaptic('error', main.hapticsEnabled);
          return false;
        }

        const nextHits = doneHits + 1;
        const cleared = nextHits >= node.maxHits;
        const prevFull = s.eventEnergy >= MAX_EVENT_ENERGY;
        let nextEnergy = s.eventEnergy - node.costPerHit;
        let nextTokens = s.tokens;
        let toast = `${node.title} ${nextHits}/${node.maxHits}`;

        if (cleared) {
          playSfx('order', main.soundEnabled);
          triggerHaptic('success', main.hapticsEnabled);
          toast = `清除「${node.title}」！获得 ${node.rewardLabel}`;
          if (node.rewardKind === 'energy') {
            nextEnergy = Math.min(MAX_EVENT_ENERGY, nextEnergy + node.rewardAmount);
          } else if (node.rewardKind === 'tokens') {
            nextTokens += node.rewardAmount;
          } else if (node.rewardKind === 'coins') {
            useGameStore.setState((ms) => ({ coins: ms.coins + node.rewardAmount }));
          } else if (node.rewardKind === 'gems') {
            useGameStore.setState((ms) => ({ gems: ms.gems + node.rewardAmount }));
          } else if (node.rewardKind === 'chest') {
            useGameStore.setState((ms) => ({ coins: ms.coins + 60, gems: ms.gems + 15 }));
            nextTokens += 8;
          }
        } else {
          playSfx('pop', main.soundEnabled);
          triggerHaptic('tap', main.hapticsEnabled);
        }

        set({
          eventEnergy: nextEnergy,
          eventEnergyUpdatedAt: prevFull ? Date.now() : s.eventEnergyUpdatedAt,
          tokens: nextTokens,
          cookieCount: s.cookieCount + (cleared ? 12 : 4),
          nodeHits: { ...s.nodeHits, [nodeId]: nextHits },
          eventToast: toast,
        });
        return true;
      },

      claimGrandChest: () => {
        const s = get();
        const clearedCount = ADVENTURE_NODES.filter((n) => (s.nodeHits[n.id] || 0) >= n.maxHits).length;
        if (s.grandChestClaimed || clearedCount < ADVENTURE_NODES.length) {
          set({ eventToast: `清理全部 ${ADVENTURE_NODES.length} 处障碍即可开启终极大宝箱（当前 ${clearedCount}/${ADVENTURE_NODES.length}）` });
          return false;
        }
        useGameStore.setState((ms) => ({ coins: ms.coins + 200, gems: ms.gems + 50 }));
        playSfx('renovate', useGameStore.getState().soundEnabled);
        set({
          grandChestClaimed: true,
          tokens: s.tokens + 20,
          eventEnergy: Math.min(MAX_EVENT_ENERGY, s.eventEnergy + 60),
          eventToast: '🎉 开启秘境终极大宝箱：+200金 +50钻 +20投掷币！',
        });
        return true;
      },

      claimCookieMilestone: () => {
        const s = get();
        if (s.cookieCount < s.cookieTarget) {
          set({ eventToast: `姜饼进度 ${s.cookieCount}/${s.cookieTarget}，满额送 15 投掷币 + 40 体力！` });
          return false;
        }
        playSfx('order', useGameStore.getState().soundEnabled);
        set({
          cookieCount: s.cookieCount - s.cookieTarget,
          cookieTarget: Math.round(s.cookieTarget * 1.25),
          tokens: s.tokens + 15,
          eventEnergy: Math.min(MAX_EVENT_ENERGY, s.eventEnergy + 40),
          eventToast: '🍪 姜饼满额奖励：+15投掷币 +40探险体力！',
        });
        return true;
      },

      claimAdventureTask: (taskId) => {
        const s = get();
        if (s.claimedTaskIds.includes(taskId)) return false;
        const task = ADVENTURE_TASKS.find((t) => t.id === taskId);
        if (!task) return false;
        const clearedCount = ADVENTURE_NODES.filter((n) => (s.nodeHits[n.id] || 0) >= n.maxHits).length;
        const prog = task.kind === 'nodes' ? clearedCount : task.kind === 'merges' ? s.winterMerges : s.cookieCount;
        if (prog < task.target) return false;

        let nextEnergy = s.eventEnergy;
        let nextTokens = s.tokens;
        if (task.rewardKind === 'energy') nextEnergy = Math.min(MAX_EVENT_ENERGY, nextEnergy + task.rewardAmount);
        if (task.rewardKind === 'tokens') nextTokens += task.rewardAmount;
        if (task.rewardKind === 'gems') useGameStore.setState((ms) => ({ gems: ms.gems + task.rewardAmount }));
        playSfx('coin', useGameStore.getState().soundEnabled);
        set({
          claimedTaskIds: [...s.claimedTaskIds, taskId],
          eventEnergy: nextEnergy,
          tokens: nextTokens,
          eventToast: `任务完成！获得 ${task.rewardLabel}`,
        });
        return true;
      },

      tapWinterCell: (index) => {
        const s = get();
        const main = useGameStore.getState();
        const cell = s.winterBoard[index];
        if (!cell || cell.locked) return;
        const def = EVENT_ITEMS[cell.itemId];
        if (!def) return;

        if (def.isGenerator && def.dropPool) {
          if (s.eventEnergy < 2) {
            set({ eventToast: '探险体力不足（需要 2）' });
            playSfx('error', main.soundEnabled);
            return;
          }
          const emptyIdx = findEmpty(s.winterBoard, WINTER_COLS, WINTER_ROWS);
          if (emptyIdx < 0) {
            set({ eventToast: '冬日棋盘已满，先合并吧！' });
            playSfx('error', main.soundEnabled);
            return;
          }
          const dropId = pickWeighted(def.dropPool);
          const next = [...s.winterBoard];
          next[emptyIdx] = makeEventCell(dropId, false);
          playSfx('pop', main.soundEnabled);
          triggerHaptic('tap', main.hapticsEnabled);
          pulseSeq += 1;
          set({
            winterBoard: next,
            eventEnergy: s.eventEnergy - 2,
            winterDiscovered: s.winterDiscovered.includes(dropId) ? s.winterDiscovered : [...s.winterDiscovered, dropId],
            lastEventPulse: {
              board: 'winter',
              index: emptyIdx,
              fromIndex: index,
              itemId: dropId,
              kind: 'spawn',
              id: pulseSeq,
            },
          });
          return;
        }

        if (def.tapReward) {
          const next = [...s.winterBoard];
          next[index] = null;
          let nextEnergy = s.eventEnergy;
          let nextCookie = s.cookieCount;
          if (def.tapReward.kind === 'eventEnergy') nextEnergy = Math.min(MAX_EVENT_ENERGY, nextEnergy + def.tapReward.amount);
          if (def.tapReward.kind === 'cookies') nextCookie += def.tapReward.amount;
          if (def.tapReward.kind === 'gems') useGameStore.setState((ms) => ({ gems: ms.gems + def.tapReward!.amount }));
          playSfx('coin', main.soundEnabled);
          triggerHaptic('success', main.hapticsEnabled);
          set({
            winterBoard: next,
            eventEnergy: nextEnergy,
            cookieCount: nextCookie,
            eventToast: `收取「${def.name}」+${def.tapReward.amount}`,
          });
        }
      },

      dropWinterCell: (from, to) => {
        const s = get();
        if (from === to) return;
        const src = s.winterBoard[from];
        const dst = s.winterBoard[to];
        if (!src || src.locked) return;
        const main = useGameStore.getState();
        const next = [...s.winterBoard];
        if (!dst) {
          next[to] = src;
          next[from] = null;
          set({ winterBoard: next });
          return;
        }
        const def = EVENT_ITEMS[src.itemId];
        if (dst.itemId === src.itemId && def?.nextId) {
          next[to] = makeEventCell(def.nextId, false);
          next[from] = null;
          const nd = EVENT_ITEMS[def.nextId];
          playSfx('merge', main.soundEnabled);
          triggerHaptic('merge', main.hapticsEnabled);
          pulseSeq += 1;
          set({
            winterBoard: next,
            winterMerges: s.winterMerges + 1,
            cookieCount: s.cookieCount + 3,
            winterDiscovered: s.winterDiscovered.includes(def.nextId)
              ? s.winterDiscovered
              : [...s.winterDiscovered, def.nextId],
            eventToast: dst.locked ? `碎冰解锁「${nd?.name ?? ''}」!` : `合成「${nd?.name ?? ''}」!`,
            lastEventPulse: { board: 'winter', index: to, kind: 'merge', id: pulseSeq },
          });
          return;
        }
        if (dst.locked) return;
        next[to] = src;
        next[from] = dst;
        set({ winterBoard: next });
      },

      tapSleighCell: (index) => {
        const s = get();
        const main = useGameStore.getState();
        const cell = s.sleighBoard[index];
        if (!cell || cell.locked) return;
        const def = EVENT_ITEMS[cell.itemId];
        if (!def || def.isCatCollector) return;
        if (def.tapReward) {
          const next = [...s.sleighBoard];
          next[index] = null;
          let nextTokens = s.tokens;
          if (def.tapReward.kind === 'tokens') nextTokens += def.tapReward.amount;
          if (def.tapReward.kind === 'coins') useGameStore.setState((ms) => ({ coins: ms.coins + def.tapReward!.amount }));
          if (def.tapReward.kind === 'gems') useGameStore.setState((ms) => ({ gems: ms.gems + def.tapReward!.amount }));
          playSfx('coin', main.soundEnabled);
          triggerHaptic('success', main.hapticsEnabled);
          set({
            sleighBoard: next,
            tokens: nextTokens,
            eventToast: `收获「${def.name}」+${def.tapReward.amount}`,
          });
        }
      },

      dropSleighCell: (from, to) => {
        const s = get();
        if (from === to) return;
        const src = s.sleighBoard[from];
        const dst = s.sleighBoard[to];
        if (!src || src.locked) return;
        const main = useGameStore.getState();
        const next = [...s.sleighBoard];

        if (!dst) {
          next[to] = src;
          next[from] = null;
          set({ sleighBoard: next });
          return;
        }

        // Feed cat collector!
        if (dst.itemId === 's_cat_collector' && src.itemId === s.catOrderItemId) {
          next[from] = null;
          const nextOrder = CAT_ORDER_ROTATION[(s.catOrdersDone + 1) % CAT_ORDER_ROTATION.length];
          useGameStore.setState((ms) => ({ gems: ms.gems + 25, coins: ms.coins + 80 }));
          playSfx('renovate', main.soundEnabled);
          triggerHaptic('success', main.hapticsEnabled);
          set({
            sleighBoard: next,
            tokens: s.tokens + 10,
            catOrdersDone: s.catOrdersDone + 1,
            catOrderItemId: nextOrder,
            eventToast: '🐱 猫猫超开心！奖励 +10投掷币 +25宝石 +80金币！',
          });
          return;
        }

        const def = EVENT_ITEMS[src.itemId];
        if (dst.itemId === src.itemId && def?.nextId) {
          next[to] = makeEventCell(def.nextId, false);
          next[from] = null;
          const nd = EVENT_ITEMS[def.nextId];
          playSfx('merge', main.soundEnabled);
          triggerHaptic('merge', main.hapticsEnabled);
          pulseSeq += 1;
          set({
            sleighBoard: next,
            sleighDiscovered: s.sleighDiscovered.includes(def.nextId)
              ? s.sleighDiscovered
              : [...s.sleighDiscovered, def.nextId],
            eventToast: dst.locked ? `碎冰解锁「${nd?.name ?? ''}」!` : `升级合成「${nd?.name ?? ''}」!`,
            lastEventPulse: { board: 'sleigh', index: to, kind: 'merge', id: pulseSeq },
          });
          return;
        }

        if (dst.locked || dst.itemId === 's_cat_collector') return;
        next[to] = src;
        next[from] = dst;
        set({ sleighBoard: next });
      },

      pressSleighDropper: () => {
        const s = get();
        const main = useGameStore.getState();
        const cost = s.sleighX2 ? 2 : 1;
        if (s.tokens < cost) {
          playSfx('error', main.soundEnabled);
          set({ eventToast: `投掷币不足（需 ${cost}），可点击茶壶/探索地图获取！` });
          return false;
        }
        const emptyIdx = findEmpty(s.sleighBoard, SLEIGH_COLS, SLEIGH_ROWS);
        if (emptyIdx < 0) {
          playSfx('error', main.soundEnabled);
          set({ eventToast: '棋盘已满，先合成腾出格子吧！' });
          return false;
        }

        const luckyChance = s.sleighX2 ? 0.30 : 0.16;
        const isLucky = Math.random() < luckyChance;
        const itemId = pickWeighted(isLucky ? SLEIGH_LUCKY_POOL : SLEIGH_DROP_POOL);
        const next = [...s.sleighBoard];
        next[emptyIdx] = makeEventCell(itemId, false);
        const def = EVENT_ITEMS[itemId];

        playSfx(isLucky ? 'order' : 'pop', main.soundEnabled);
        triggerHaptic(isLucky ? 'success' : 'tap', main.hapticsEnabled);
        pulseSeq += 1;

        set({
          sleighBoard: next,
          tokens: s.tokens - cost,
          sleighDiscovered: s.sleighDiscovered.includes(itemId)
            ? s.sleighDiscovered
            : [...s.sleighDiscovered, itemId],
          eventToast: isLucky ? `🍀 幸运掉落「${def?.name ?? ''}」！` : `掉落「${def?.name ?? ''}」`,
          lastEventPulse: {
            board: 'sleigh',
            index: emptyIdx,
            fromIndex: -1,
            itemId,
            kind: 'spawn',
            isLucky,
            id: pulseSeq,
          },
        });
        return true;
      },

      toggleSleighX2: () => {
        set((s) => ({
          sleighX2: !s.sleighX2,
          eventToast: !s.sleighX2 ? '已开启 ×2 幸运掉落翻倍！' : '已切回 ×1 普通模式',
        }));
      },

      unlockVipPass: () => {
        playSfx('renovate', useGameStore.getState().soundEnabled);
        triggerHaptic('success', useGameStore.getState().hapticsEnabled);
        set({
          vipUnlocked: true,
          eventToast: '✨ VIP 通道已解锁（演示模式免费开通）！可领取右侧全部奖励！',
        });
      },

      claimPassReward: (milestoneId, track) => {
        const s = get();
        const ms = PASS_MILESTONES.find((m) => m.id === milestoneId);
        if (!ms || !s.sleighDiscovered.includes(ms.unlockItemId)) return false;
        if (track === 'free' && s.claimedFreePassIds.includes(milestoneId)) return false;
        if (track === 'vip' && (!s.vipUnlocked || s.claimedVipPassIds.includes(milestoneId))) {
          if (!s.vipUnlocked) set({ eventToast: '请先点击右下角 VIP 按钮解锁通道！' });
          return false;
        }
        const reward = track === 'free' ? ms.freeReward : ms.vipReward;
        let nextEnergy = s.eventEnergy;
        let nextTokens = s.tokens;
        if (reward.kind === 'energy') nextEnergy = Math.min(MAX_EVENT_ENERGY, nextEnergy + reward.amount);
        if (reward.kind === 'tokens') nextTokens += reward.amount;
        if (reward.kind === 'coins') useGameStore.setState((m) => ({ coins: m.coins + reward.amount }));
        if (reward.kind === 'gems') useGameStore.setState((m) => ({ gems: m.gems + reward.amount }));
        playSfx('coin', useGameStore.getState().soundEnabled);
        set({
          eventEnergy: nextEnergy,
          tokens: nextTokens,
          claimedFreePassIds: track === 'free' ? [...s.claimedFreePassIds, milestoneId] : s.claimedFreePassIds,
          claimedVipPassIds: track === 'vip' ? [...s.claimedVipPassIds, milestoneId] : s.claimedVipPassIds,
          eventToast: `领取奖励：${reward.label}！`,
        });
        return true;
      },

      claimAllPassRewards: () => {
        const s = get();
        let count = 0;
        for (const ms of PASS_MILESTONES) {
          if (!s.sleighDiscovered.includes(ms.unlockItemId)) continue;
          if (!s.claimedFreePassIds.includes(ms.id)) {
            if (get().claimPassReward(ms.id, 'free')) count += 1;
          }
          if (s.vipUnlocked && !s.claimedVipPassIds.includes(ms.id)) {
            if (get().claimPassReward(ms.id, 'vip')) count += 1;
          }
        }
        if (count === 0) set({ eventToast: '当前没有可领取的奖励啦' });
        return count;
      },

      resetEvent: () => {
        set({
          ...initialEventState(),
          eventToast: '已重置冬日秘境与雪橇活动进度！',
          lastEventPulse: null,
        });
      },
    }),
    {
      name: 'romantic-harbor-event-v1',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s): EventPersisted => ({
        eventEnergy: s.eventEnergy,
        eventEnergyUpdatedAt: s.eventEnergyUpdatedAt,
        tokens: s.tokens,
        cookieCount: s.cookieCount,
        cookieTarget: s.cookieTarget,
        nodeHits: s.nodeHits,
        grandChestClaimed: s.grandChestClaimed,
        claimedTaskIds: s.claimedTaskIds,
        winterBoard: s.winterBoard,
        winterMerges: s.winterMerges,
        winterDiscovered: s.winterDiscovered,
        sleighBoard: s.sleighBoard,
        sleighDiscovered: s.sleighDiscovered,
        sleighX2: s.sleighX2,
        catOrderItemId: s.catOrderItemId,
        catOrdersDone: s.catOrdersDone,
        vipUnlocked: s.vipUnlocked,
        claimedFreePassIds: s.claimedFreePassIds,
        claimedVipPassIds: s.claimedVipPassIds,
      }),
    }
  )
);
