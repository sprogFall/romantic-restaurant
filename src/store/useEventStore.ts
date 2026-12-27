import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { debouncedAsyncStorage } from './debouncedStorage';
import {
  ADVENTURE_NODES,
  ADVENTURE_TASKS,
  CAROL_CHEST_MILESTONE_TARGET,
  CAROL_QUESTS,
  CAROL_TIERS,
  CarolReward,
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
import { createCell } from '../game/catalog';
import { findNearestEmptyIndex } from '../game/engine';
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
  // Snow Carol Season Pass (雪夜欢唱季)
  carolTier: number;
  carolXp: number;
  carolVipUnlocked: boolean;
  carolClaimedFreeTiers: number[];
  carolClaimedVipTiers: number[];
  carolQuestStars: number;
  carolQuestProgress: Record<string, number>;
  carolClaimedQuestIds: string[];
  carolChestClaimed: boolean;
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
  grantOrderEventRewards: (orderCoinReward: number) => { tokens: number; eventEnergy: number; cookies: number; carolXp: number };
  recordCarolProgress: (kind: 'orders' | 'merges' | 'chests' | 'scissors', amount?: number) => void;
  unlockCarolVip: () => boolean;
  claimCarolTier: (tier: number, track: 'free' | 'vip') => boolean;
  claimCarolQuest: (questId: string) => boolean;
  claimCarolMilestoneChest: () => boolean;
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
    carolTier: 3,
    carolXp: 65,
    carolVipUnlocked: false,
    carolClaimedFreeTiers: [1, 2],
    carolClaimedVipTiers: [],
    carolQuestStars: 4,
    carolQuestProgress: { orders: 5, merges: 12, chests: 1, scissors: 0 },
    carolClaimedQuestIds: [],
    carolChestClaimed: false,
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

      grantOrderEventRewards: (orderCoinReward) => {
        const scale = Math.max(1, Math.min(3, orderCoinReward / 45));
        const bonusTokens = Math.max(2, Math.round((2 + Math.random() * 4) * scale));
        const bonusEnergy = Math.max(6, Math.round((6 + Math.random() * 8) * scale));
        const bonusCookies = Math.max(4, Math.round((4 + Math.random() * 6) * scale));
        const bonusCarolXp = Math.max(45, Math.round((45 + Math.random() * 40) * scale));

        set((s) => {
          let nextTier = s.carolTier;
          let nextXp = s.carolXp + bonusCarolXp;
          while (nextTier < CAROL_TIERS.length) {
            const need = CAROL_TIERS[nextTier - 1].xpRequired;
            if (nextXp >= need) {
              nextXp -= need;
              nextTier += 1;
            } else {
              break;
            }
          }
          return {
            tokens: s.tokens + bonusTokens,
            eventEnergy: Math.min(MAX_EVENT_ENERGY + 40, s.eventEnergy + bonusEnergy),
            cookieCount: s.cookieCount + bonusCookies,
            carolTier: nextTier,
            carolXp: nextXp,
          };
        });

        get().recordCarolProgress('orders', 1);
        return {
          tokens: bonusTokens,
          eventEnergy: bonusEnergy,
          cookies: bonusCookies,
          carolXp: bonusCarolXp,
        };
      },

      recordCarolProgress: (kind, amount = 1) => {
        set((s) => ({
          carolQuestProgress: {
            ...s.carolQuestProgress,
            [kind]: (s.carolQuestProgress[kind] || 0) + amount,
          },
        }));
      },

      unlockCarolVip: () => {
        const main = useGameStore.getState();
        if (get().carolVipUnlocked) return false;
        playSfx('renovate', main.soundEnabled);
        triggerHaptic('success', main.hapticsEnabled);
        set({
          carolVipUnlocked: true,
          eventToast: '🎄 已解锁雪夜欢唱季 VIP 通行证！右侧豪礼可全部领取！',
        });
        return true;
      },

      claimCarolTier: (tier, track) => {
        const s = get();
        const def = CAROL_TIERS.find((t) => t.tier === tier);
        if (!def || s.carolTier < tier) return false;
        if (track === 'free' && s.carolClaimedFreeTiers.includes(tier)) return false;
        if (track === 'vip') {
          if (!s.carolVipUnlocked) {
            set({ eventToast: '请先点击上方「解锁」开启 VIP 通行证！' });
            return false;
          }
          if (s.carolClaimedVipTiers.includes(tier)) return false;
        }

        const reward: CarolReward = track === 'free' ? def.freeReward : def.vipReward;
        const main = useGameStore.getState();
        let nextTokens = s.tokens;
        let nextEventEnergy = s.eventEnergy;

        if (reward.kind === 'energy') {
          useGameStore.setState((ms) => ({ energy: Math.min(ms.maxEnergy + 80, ms.energy + reward.amount) }));
        } else if (reward.kind === 'coins') {
          useGameStore.setState((ms) => ({ coins: ms.coins + reward.amount }));
        } else if (reward.kind === 'gems') {
          useGameStore.setState((ms) => ({ gems: ms.gems + reward.amount }));
        } else if (reward.kind === 'tokens') {
          nextTokens += reward.amount;
        } else if (reward.kind === 'mystery_box') {
          useGameStore.setState((ms) => ({ coins: ms.coins + 45, gems: ms.gems + 8 }));
          nextEventEnergy = Math.min(MAX_EVENT_ENERGY + 40, nextEventEnergy + 18);
        } else if (reward.kind === 'chest' || reward.kind === 'scissors' || reward.kind === 'seafood_tray') {
          const itemId = reward.kind === 'chest' ? 'gift_chest' : reward.kind === 'scissors' ? 'golden_scissors' : 'seafood_tray';
          const nextBoard = [...main.board];
          const nextStorage = [...main.storage];
          const emptyIdx = findNearestEmptyIndex(nextBoard, 31);
          if (emptyIdx >= 0) nextBoard[emptyIdx] = createCell(itemId, false);
          else nextStorage.push(createCell(itemId, false));
          useGameStore.setState({ board: nextBoard, storage: nextStorage });
        }

        playSfx('coin', main.soundEnabled);
        triggerHaptic('success', main.hapticsEnabled);
        set({
          tokens: nextTokens,
          eventEnergy: nextEventEnergy,
          carolClaimedFreeTiers: track === 'free' ? [...s.carolClaimedFreeTiers, tier] : s.carolClaimedFreeTiers,
          carolClaimedVipTiers: track === 'vip' ? [...s.carolClaimedVipTiers, tier] : s.carolClaimedVipTiers,
          eventToast: `领取雪夜欢唱季第 ${tier} 档：${reward.label}！`,
        });
        return true;
      },

      claimCarolQuest: (questId) => {
        const s = get();
        if (s.carolClaimedQuestIds.includes(questId)) return false;
        const q = CAROL_QUESTS.find((item) => item.id === questId);
        if (!q) return false;
        const prog = s.carolQuestProgress[q.kind] || 0;
        if (prog < q.target) return false;

        let nextTier = s.carolTier;
        let nextXp = s.carolXp + q.xpReward;
        while (nextTier < CAROL_TIERS.length) {
          const need = CAROL_TIERS[nextTier - 1].xpRequired;
          if (nextXp >= need) {
            nextXp -= need;
            nextTier += 1;
          } else {
            break;
          }
        }
        playSfx('order', useGameStore.getState().soundEnabled);
        triggerHaptic('success', useGameStore.getState().hapticsEnabled);
        set({
          carolTier: nextTier,
          carolXp: nextXp,
          carolQuestStars: s.carolQuestStars + q.starReward,
          carolClaimedQuestIds: [...s.carolClaimedQuestIds, questId],
          eventToast: `🎉 任务完成「${q.title}」+${q.xpReward} 欢唱铃铛！`,
        });
        return true;
      },

      claimCarolMilestoneChest: () => {
        const s = get();
        if (s.carolChestClaimed || s.carolQuestStars < CAROL_CHEST_MILESTONE_TARGET) {
          set({ eventToast: `收集 ${CAROL_CHEST_MILESTONE_TARGET} 颗星即可开启季末宝箱（${s.carolQuestStars}/${CAROL_CHEST_MILESTONE_TARGET}）` });
          return false;
        }
        const main = useGameStore.getState();
        const nextBoard = [...main.board];
        const nextStorage = [...main.storage];
        const emptyIdx = findNearestEmptyIndex(nextBoard, 31);
        if (emptyIdx >= 0) nextBoard[emptyIdx] = createCell('golden_scissors', false);
        else nextStorage.push(createCell('golden_scissors', false));
        useGameStore.setState({
          board: nextBoard,
          storage: nextStorage,
          gems: main.gems + 35,
          coins: main.coins + 120,
        });
        playSfx('renovate', main.soundEnabled);
        set({
          carolChestClaimed: true,
          eventToast: '🎁 季末大宝箱：+120金 +35钻 +1金色剪刀！',
        });
        return true;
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
      storage: createJSONStorage(() => debouncedAsyncStorage),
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
        carolTier: s.carolTier,
        carolXp: s.carolXp,
        carolVipUnlocked: s.carolVipUnlocked,
        carolClaimedFreeTiers: s.carolClaimedFreeTiers,
        carolClaimedVipTiers: s.carolClaimedVipTiers,
        carolQuestStars: s.carolQuestStars,
        carolQuestProgress: s.carolQuestProgress,
        carolClaimedQuestIds: s.carolClaimedQuestIds,
        carolChestClaimed: s.carolChestClaimed,
      }),
    }
  )
);
