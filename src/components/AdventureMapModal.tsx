import React, { useState } from 'react';
import {
  ImageBackground,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { SNOWY_MAP_IMAGE } from '../game/eventAssets';
import { ADVENTURE_NODES, ADVENTURE_TASKS, MAX_EVENT_ENERGY } from '../game/eventCatalog';
import { formatCountdown } from '../game/engine';
import { useEventStore } from '../store/useEventStore';
import { EventIcon } from './EventIcon';
import { WinterBoardModal } from './WinterBoardModal';

interface AdventureMapModalProps {
  visible: boolean;
  onClose: () => void;
}

export const AdventureMapModal: React.FC<AdventureMapModalProps> = ({ visible, onClose }) => {
  const { width, height } = useWindowDimensions();
  const [winterOpen, setWinterOpen] = useState(false);
  const [tasksOpen, setTasksOpen] = useState(false);

  const eventEnergy = useEventStore((s) => s.eventEnergy);
  const nextEventEnergySec = useEventStore((s) => s.nextEventEnergySec);
  const cookieCount = useEventStore((s) => s.cookieCount);
  const cookieTarget = useEventStore((s) => s.cookieTarget);
  const nodeHits = useEventStore((s) => s.nodeHits);
  const grandChestClaimed = useEventStore((s) => s.grandChestClaimed);
  const claimedTaskIds = useEventStore((s) => s.claimedTaskIds);
  const winterMerges = useEventStore((s) => s.winterMerges);
  const tokens = useEventStore((s) => s.tokens);
  const eventToast = useEventStore((s) => s.eventToast);

  const hitAdventureNode = useEventStore((s) => s.hitAdventureNode);
  const claimGrandChest = useEventStore((s) => s.claimGrandChest);
  const claimCookieMilestone = useEventStore((s) => s.claimCookieMilestone);
  const claimAdventureTask = useEventStore((s) => s.claimAdventureTask);

  const clearedCount = ADVENTURE_NODES.filter((n) => (nodeHits[n.id] || 0) >= n.maxHits).length;
  const totalNodes = ADVENTURE_NODES.length;
  const progPct = Math.round((clearedCount / totalNodes) * 100);
  const shellWidth = Math.min(width, 460);

  return (
    <Modal visible={visible} animationType="fade" onRequestClose={onClose}>
      <View style={styles.outer}>
        <ImageBackground
          source={SNOWY_MAP_IMAGE}
          style={[styles.mapBg, { width: shellWidth, height }]}
          resizeMode="cover"
        >
          {/* Top Energy + Timer HUD matching Image #1 */}
          <View style={styles.topRow}>
            <View style={styles.energyPill}>
              <Ionicons name="flash" size={16} color="#EC4899" />
              <View>
                <Text style={styles.energyText}>
                  {eventEnergy}/{MAX_EVENT_ENERGY}
                </Text>
                {eventEnergy < MAX_EVENT_ENERGY && nextEventEnergySec > 0 ? (
                  <Text style={styles.energyTimer}>{formatCountdown(nextEventEnergySec)}</Text>
                ) : null}
              </View>
            </View>

            <View style={styles.timerPill}>
              <Ionicons name="time" size={14} color="#0284C7" />
              <Text style={styles.timerText}>1日 12时</Text>
            </View>

            <Pressable onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={20} color="#FFFFFF" />
            </Pressable>
          </View>

          {/* Progress Bar with Candy Cane + Golden Bar + Grand Chest */}
          <View style={styles.progressRow}>
            <View style={styles.candyWrap}>
              <EventIcon id="w_cane" size={38} />
            </View>
            <View style={styles.barWrap}>
              <LinearGradient
                colors={['#FEF08A', '#F59E0B']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={[styles.barFill, { width: `${progPct}%` }]}
              />
              <Text style={styles.barLabel}>
                {clearedCount}/{totalNodes}
              </Text>
            </View>
            <Pressable onPress={claimGrandChest} style={styles.chestBtn}>
              <EventIcon id="ui_gift_chest" size={44} />
              {!grandChestClaimed && clearedCount >= totalNodes ? (
                <View style={styles.exclaimBadge}>
                  <Text style={styles.exclaimText}>!</Text>
                </View>
              ) : null}
            </Pressable>
          </View>

          {/* Floating Side Event Widgets matching Image #1 */}
          <View style={styles.sideWidgets}>
            <Pressable onPress={claimCookieMilestone} style={styles.cookieWidget}>
              <EventIcon id="ui_cookie_tree" size={38} />
              <View style={styles.widgetPill}>
                <Text style={styles.widgetPillText}>
                  {cookieCount}/{cookieTarget}
                </Text>
              </View>
              <Text style={styles.widgetTimer}>12时 12分</Text>
            </Pressable>

            <View style={styles.tokenWidget}>
              <Ionicons name="sparkles" size={18} color="#EC4899" />
              <Text style={styles.tokenNum}>{tokens}</Text>
              <Text style={styles.widgetTimer}>投掷币</Text>
            </View>
          </View>

          {/* Interactive Obstacles along the Snowy Gingerbread Path */}
          {ADVENTURE_NODES.map((node) => {
            const hits = nodeHits[node.id] || 0;
            const cleared = hits >= node.maxHits;
            const unlocked =
              !node.unlockAfter ||
              (nodeHits[node.unlockAfter] || 0) >=
                (ADVENTURE_NODES.find((n) => n.id === node.unlockAfter)?.maxHits ?? 1);

            if (cleared) {
              return (
                <View
                  key={node.id}
                  style={[
                    styles.clearedPin,
                    { left: `${Math.round(node.x * 100)}%`, top: `${Math.round(node.y * 100)}%` },
                  ]}
                >
                  <Ionicons name="checkmark-circle" size={26} color="#22C55E" />
                </View>
              );
            }

            return (
              <Pressable
                key={node.id}
                onPress={() => hitAdventureNode(node.id)}
                style={[
                  styles.nodeBubble,
                  { left: `${Math.round(node.x * 100)}%`, top: `${Math.round(node.y * 100)}%` },
                  !unlocked && styles.nodeLocked,
                ]}
              >
                <View style={styles.costRow}>
                  <Ionicons name="flash" size={13} color={unlocked ? '#EC4899' : '#94A3B8'} />
                  <Text style={styles.costText}>{node.costPerHit}</Text>
                </View>
                <View style={styles.segRow}>
                  {Array.from({ length: node.maxHits }, (_, i) => (
                    <View
                      key={i}
                      style={[
                        styles.seg,
                        i < hits ? styles.segDone : styles.segEmpty,
                      ]}
                    />
                  ))}
                </View>
              </Pressable>
            );
          })}

          {/* Toast feedback pill */}
          {eventToast ? (
            <View style={styles.toastWrap} pointerEvents="none">
              <View style={styles.toastPill}>
                <Text style={styles.toastText}>{eventToast}</Text>
              </View>
            </View>
          ) : null}

          {/* Bottom Bar matching Image #1: Backpack | Checklist | Switch Arrow to 6x7 Board */}
          <View style={styles.bottomBar}>
            <View style={styles.bottomLeft}>
              <Pressable onPress={() => setWinterOpen(true)} style={styles.bottomIconBtn}>
                <EventIcon id="ui_backpack" size={50} />
              </Pressable>
              <Pressable onPress={() => setTasksOpen(true)} style={styles.bottomIconBtn}>
                <EventIcon id="ui_checklist" size={48} />
                {ADVENTURE_TASKS.some((t) => {
                  const prog = t.kind === 'nodes' ? clearedCount : t.kind === 'merges' ? winterMerges : cookieCount;
                  return prog >= t.target && !claimedTaskIds.includes(t.id);
                }) ? (
                  <View style={styles.taskDot} />
                ) : null}
              </Pressable>
            </View>

            <Pressable onPress={() => setWinterOpen(true)} style={styles.switchBoardBtn}>
              <LinearGradient colors={['#4ADE80', '#16A34A']} style={styles.switchGrad}>
                <Ionicons name="grid" size={20} color="#FFFFFF" />
                <Text style={styles.switchText}>冬日棋盘</Text>
              </LinearGradient>
            </Pressable>
          </View>
        </ImageBackground>

        {/* Task Checklist Modal */}
        <Modal visible={tasksOpen} transparent animationType="fade" onRequestClose={() => setTasksOpen(false)}>
          <View style={styles.modalBackdrop}>
            <View style={styles.taskModal}>
              <View style={styles.taskHeader}>
                <Text style={styles.taskHeaderTitle}>秘境任务清单</Text>
                <Pressable onPress={() => setTasksOpen(false)} style={styles.smallClose}>
                  <Ionicons name="close" size={18} color="#4A2E14" />
                </Pressable>
              </View>
              <ScrollView contentContainerStyle={styles.taskList}>
                {ADVENTURE_TASKS.map((t) => {
                  const prog = t.kind === 'nodes' ? clearedCount : t.kind === 'merges' ? winterMerges : cookieCount;
                  const done = claimedTaskIds.includes(t.id);
                  const ready = prog >= t.target && !done;
                  return (
                    <View key={t.id} style={styles.taskRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.taskTitle}>{t.title}</Text>
                        <Text style={styles.taskSub}>
                          进度 {Math.min(prog, t.target)}/{t.target} · 奖励 {t.rewardLabel}
                        </Text>
                      </View>
                      {done ? (
                        <Ionicons name="checkmark-circle" size={26} color="#16A34A" />
                      ) : (
                        <Pressable
                          disabled={!ready}
                          onPress={() => claimAdventureTask(t.id)}
                          style={[styles.claimBtn, !ready && styles.claimDisabled]}
                        >
                          <Text style={styles.claimText}>{ready ? '领取' : '进行中'}</Text>
                        </Pressable>
                      )}
                    </View>
                  );
                })}
              </ScrollView>
            </View>
          </View>
        </Modal>

        <WinterBoardModal visible={winterOpen} onClose={() => setWinterOpen(false)} />
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  outer: {
    flex: 1,
    backgroundColor: '#C4D7F5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mapBg: {
    position: 'relative',
    overflow: 'hidden',
  },
  topRow: {
    marginTop: 34,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  energyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,250,242,0.95)',
    borderRadius: 18,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  energyText: {
    fontSize: 13.5,
    fontWeight: '900',
    color: '#5C3410',
  },
  energyTimer: {
    fontSize: 8.5,
    fontWeight: '800',
    color: '#DB2777',
    marginTop: -2,
  },
  timerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,250,242,0.92)',
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#BAE6FD',
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  timerText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#0C4A6E',
  },
  closeBtn: {
    marginLeft: 'auto',
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#22C55E',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressRow: {
    marginTop: 8,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
  },
  candyWrap: {
    zIndex: 3,
    marginRight: -10,
  },
  barWrap: {
    flex: 1,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(120,70,25,0.48)',
    borderWidth: 2.5,
    borderColor: '#FDE68A',
    overflow: 'hidden',
    justifyContent: 'center',
  },
  barFill: {
    height: '100%',
  },
  barLabel: {
    position: 'absolute',
    alignSelf: 'center',
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '900',
    textShadowColor: '#7C2D12',
    textShadowRadius: 3,
  },
  chestBtn: {
    marginLeft: -8,
    position: 'relative',
  },
  exclaimBadge: {
    position: 'absolute',
    right: 0,
    top: 0,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#2563EB',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  exclaimText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '900',
  },
  sideWidgets: {
    marginTop: 8,
    paddingHorizontal: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  cookieWidget: {
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.65)',
    borderRadius: 16,
    paddingHorizontal: 6,
    paddingVertical: 4,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  widgetPill: {
    backgroundColor: '#B45309',
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 1,
    marginTop: -4,
  },
  widgetPillText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '900',
  },
  widgetTimer: {
    fontSize: 9,
    fontWeight: '800',
    color: '#7C2D12',
    marginTop: 1,
  },
  tokenWidget: {
    alignItems: 'center',
    backgroundColor: 'rgba(255,245,235,0.9)',
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 2,
    borderColor: '#FDE68A',
  },
  tokenNum: {
    fontSize: 14,
    fontWeight: '900',
    color: '#BE185D',
  },
  nodeBubble: {
    position: 'absolute',
    marginLeft: -32,
    marginTop: -24,
    minWidth: 64,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#F9A8D4',
    paddingHorizontal: 7,
    paddingVertical: 4,
    alignItems: 'center',
    ...Platform.select({
      ios: { shadowColor: '#1E3A5F', shadowOpacity: 0.3, shadowRadius: 4, shadowOffset: { width: 0, height: 2 } },
      android: { elevation: 5 },
      web: { boxShadow: '0 3px 8px rgba(30,58,95,0.3)' },
    }),
  },
  nodeLocked: {
    opacity: 0.55,
    borderColor: '#CBD5E1',
  },
  costRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  costText: {
    fontSize: 13.5,
    fontWeight: '900',
    color: '#DB2777',
  },
  segRow: {
    flexDirection: 'row',
    gap: 2,
    marginTop: 2,
  },
  seg: {
    width: 12,
    height: 5,
    borderRadius: 2.5,
  },
  segDone: {
    backgroundColor: '#EC4899',
  },
  segEmpty: {
    backgroundColor: '#E2E8F0',
  },
  clearedPin: {
    position: 'absolute',
    marginLeft: -13,
    marginTop: -13,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
  },
  toastWrap: {
    position: 'absolute',
    top: 150,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  toastPill: {
    backgroundColor: 'rgba(15,23,42,0.82)',
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderWidth: 1.5,
    borderColor: '#FDE68A',
  },
  toastText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '800',
  },
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 18,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bottomLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  bottomIconBtn: {
    position: 'relative',
    backgroundColor: 'rgba(255,255,255,0.45)',
    borderRadius: 28,
    padding: 4,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  taskDot: {
    position: 'absolute',
    top: 2,
    right: 2,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#EF4444',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  switchBoardBtn: {
    borderRadius: 22,
    overflow: 'hidden',
    borderWidth: 2.5,
    borderColor: '#FFFFFF',
  },
  switchGrad: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 11,
  },
  switchText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '900',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.58)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 18,
  },
  taskModal: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#FFF7EA',
    borderRadius: 20,
    borderWidth: 3,
    borderColor: '#F3D29C',
    overflow: 'hidden',
  },
  taskHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#BAE6FD',
    padding: 12,
  },
  taskHeaderTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: '#0C4A6E',
  },
  smallClose: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  taskList: {
    padding: 12,
    gap: 8,
  },
  taskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 10,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    gap: 8,
  },
  taskTitle: {
    fontSize: 13.5,
    fontWeight: '900',
    color: '#3F230B',
  },
  taskSub: {
    fontSize: 11,
    fontWeight: '700',
    color: '#785030',
    marginTop: 2,
  },
  claimBtn: {
    backgroundColor: '#22C55E',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  claimDisabled: {
    backgroundColor: '#CBD5E1',
  },
  claimText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '900',
  },
});
