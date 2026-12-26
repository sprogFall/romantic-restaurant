import React, { useState } from 'react';
import {
  Image,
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
import Svg, { Circle, G, Line, Path, Rect } from 'react-native-svg';
import { CUSTOMER_IMAGES, SCENE_IMAGES, UI_IMAGES } from '../game/assets';
import { RENOVATION_TASKS } from '../game/catalog';
import { formatCountdown } from '../game/engine';
import { useEventStore } from '../store/useEventStore';
import { useGameStore } from '../store/useGameStore';
import { EventIcon } from './EventIcon';

interface RenovationModalProps {
  visible: boolean;
  coins: number;
  renovatedIds: string[];
  onCompleteTask: (taskId: string) => void;
  onClose: () => void;
  onOpenAdventure: () => void;
  onOpenSleigh: () => void;
  onOpenPass: () => void;
  onOpenStorage: () => void;
  onOpenSettings: () => void;
}

const STORY_LINES = [
  '温妮：“只要把这片阳光露台慢慢修好，老客人们一定都会回来的！”',
  '小夏：“海风配上蓝白遮阳棚，这里马上就是全海湾最出片的咖啡馆~”',
  '阿泰：“刚烤好第一炉黄油曲奇，等吧台装好就能请大家免费试吃啦！”',
  '林奶奶：“看到小馆重新热闹起来，我心里比喝了热茶还暖和。”',
];

const WhiskSpatulaIcon: React.FC<{ size?: number }> = ({ size = 40 }) => (
  <Svg width={size} height={size} viewBox="0 0 64 64">
    <G transform="rotate(-32 32 32)">
      <Rect x="21" y="34" width="7" height="22" rx="3.5" fill="#F97316" stroke="#FFFFFF" strokeWidth="2" />
      <Path d="M18 14 C18 8 31 8 31 14 L29 34 L20 34 Z" fill="#E2E8F0" stroke="#475569" strokeWidth="2" />
      <Line x1="24.5" y1="12" x2="24.5" y2="33" stroke="#64748B" strokeWidth="2" />
    </G>
    <G transform="rotate(32 32 32)">
      <Rect x="36" y="34" width="7" height="22" rx="3.5" fill="#0EA5E9" stroke="#FFFFFF" strokeWidth="2" />
      <Rect x="32" y="10" width="15" height="24" rx="4" fill="#F1F5F9" stroke="#475569" strokeWidth="2" />
      <Line x1="36" y1="15" x2="36" y2="29" stroke="#64748B" strokeWidth="2" />
      <Line x1="40" y1="15" x2="40" y2="29" stroke="#64748B" strokeWidth="2" />
      <Line x1="43" y1="15" x2="43" y2="29" stroke="#64748B" strokeWidth="2" />
    </G>
  </Svg>
);

const GreenNotebookIcon: React.FC<{ size?: number }> = ({ size = 38 }) => (
  <Svg width={size} height={size} viewBox="0 0 64 64">
    <Rect x="14" y="10" width="38" height="46" rx="7" fill="#22C55E" stroke="#14532D" strokeWidth="2.5" />
    <Rect x="14" y="10" width="10" height="46" rx="4" fill="#16A34A" />
    <Rect x="28" y="20" width="16" height="14" rx="3" fill="#DCFCE7" />
    <Circle cx="12" cy="20" r="3" fill="#FDE047" />
    <Circle cx="12" cy="32" r="3" fill="#FDE047" />
    <Circle cx="12" cy="44" r="3" fill="#FDE047" />
  </Svg>
);

const FloatingSideIcon: React.FC<{
  label: string;
  badgeCount?: number;
  ringColor?: string;
  onPress: () => void;
  children: React.ReactNode;
}> = ({ label, badgeCount, ringColor = '#FFFFFF', onPress, children }) => (
  <Pressable
    onPress={onPress}
    style={({ pressed }) => [styles.railItem, pressed && styles.pressed]}
  >
    <View style={[styles.railCircle, { borderColor: ringColor }]}>
      {children}
      {badgeCount && badgeCount > 0 ? (
        <View style={styles.railRedBadge}>
          <Text style={styles.railRedBadgeText}>{badgeCount}</Text>
        </View>
      ) : null}
    </View>
    <View style={styles.railPill}>
      <Text style={styles.railPillText}>{label}</Text>
    </View>
  </Pressable>
);

export const RenovationModal: React.FC<RenovationModalProps> = ({
  visible,
  coins,
  renovatedIds,
  onCompleteTask,
  onClose,
  onOpenAdventure,
  onOpenSleigh,
  onOpenPass,
  onOpenStorage,
  onOpenSettings,
}) => {
  const { width, height } = useWindowDimensions();
  const [checklistOpen, setChecklistOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [storyIdx, setStoryIdx] = useState(0);

  const level = useGameStore((s) => s.level);
  const energy = useGameStore((s) => s.energy);
  const maxEnergy = useGameStore((s) => s.maxEnergy);
  const nextEnergySeconds = useGameStore((s) => s.nextEnergySeconds);
  const gems = useGameStore((s) => s.gems);
  const goalStage = useGameStore((s) => s.goalStage);
  const tokens = useEventStore((s) => s.tokens);
  const eventEnergy = useEventStore((s) => s.eventEnergy);

  const total = RENOVATION_TASKS.length;
  const doneCount = renovatedIds.length;
  const progress = total > 0 ? doneCount / total : 0;
  const nextTask = RENOVATION_TASKS.find((t) => !renovatedIds.includes(t.id)) ?? null;
  const canAffordNext = nextTask ? coins >= nextTask.cost : false;
  const shellWidth = Math.min(width, 460);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 2400);
  };

  const handlePressBubble = () => {
    if (!nextTask) {
      showToast('🎉 海畔小馆已全部翻新完毕！继续经营招待客人吧~');
      return;
    }
    if (coins < nextTask.cost) {
      showToast(`金币还差 ${nextTask.cost - coins}，点右下角锅铲去棋盘赚金币吧！`);
      return;
    }
    onCompleteTask(nextTask.id);
    showToast(`✨ 完成翻新：${nextTask.title}！`);
  };

  const handleStory = () => {
    showToast(STORY_LINES[storyIdx % STORY_LINES.length]);
    setStoryIdx((i) => i + 1);
  };

  return (
    <Modal visible={visible} animationType="fade" onRequestClose={onClose}>
      <View style={styles.outer}>
        <View style={[styles.sceneRoot, { width: shellWidth, height }]}>
          {/* Full-screen Before -> After Isometric Coastal Cafe Scene */}
          <Image source={SCENE_IMAGES.cafeBefore} style={styles.sceneImg} resizeMode="cover" />
          <Image
            source={SCENE_IMAGES.cafeAfter}
            style={[styles.sceneImg, { opacity: progress }]}
            resizeMode="cover"
          />

          {/* Top HUD bar faithful to screenshot */}
          <View style={styles.topArea}>
            <View style={styles.hudRow}>
              <View style={styles.avatarWrap}>
                <View style={styles.avatarFrame}>
                  <Image source={CUSTOMER_IMAGES.claire} style={styles.avatarImg} resizeMode="cover" />
                </View>
                <View style={styles.lvBadge}>
                  <Text style={styles.lvText}>{level}</Text>
                </View>
              </View>

              <Pressable onPress={onOpenSettings} style={styles.pill}>
                <View style={styles.energyIcon}>
                  <Ionicons name="flash" size={13} color="#FEF08A" />
                </View>
                <View style={{ alignItems: 'center' }}>
                  <Text style={styles.pillVal}>{energy}</Text>
                  {energy < maxEnergy && nextEnergySeconds > 0 ? (
                    <Text style={styles.pillTimer}>{formatCountdown(nextEnergySeconds)}</Text>
                  ) : null}
                </View>
                <View style={styles.plus}>
                  <Ionicons name="add" size={12} color="#FFFFFF" />
                </View>
              </Pressable>

              <View style={[styles.pill, { paddingRight: 10 }]}>
                <Image source={UI_IMAGES.coin} style={styles.currImg} resizeMode="contain" />
                <Text style={styles.pillVal}>{coins}</Text>
              </View>

              <Pressable onPress={onOpenSettings} style={styles.pill}>
                <Image source={UI_IMAGES.gem} style={styles.currImg} resizeMode="contain" />
                <Text style={styles.pillVal}>{gems}</Text>
                <View style={styles.plus}>
                  <Ionicons name="add" size={12} color="#FFFFFF" />
                </View>
              </Pressable>
            </View>

            {/* Right quick utility icons (Chat / Checklist / Shop Cart) */}
            <View style={styles.utilRow}>
              <Pressable onPress={handleStory} style={styles.greenUtil}>
                <Ionicons name="chatbubble-ellipses" size={18} color="#FFFFFF" />
              </Pressable>
              <Pressable onPress={() => setChecklistOpen(true)} style={styles.greenUtil}>
                <Ionicons name="list" size={19} color="#FFFFFF" />
              </Pressable>
              <Pressable onPress={onOpenSettings} style={styles.cartUtil}>
                <Ionicons name="cart" size={20} color="#E11D48" />
              </Pressable>
            </View>
          </View>

          {/* Left Floating Event Rail (faithful to screenshot!) */}
          <View style={styles.leftRail}>
            <FloatingSideIcon
              label="1日 20时"
              ringColor="#FDE047"
              onPress={() => showToast(`第 ${goalStage} 期金币目标进行中 · 进度 ${doneCount}/${total}`)}
            >
              <LinearGradient colors={['#F472B6', '#A855F7']} style={styles.iconGrad}>
                <Text style={styles.crownNum}>{goalStage}</Text>
              </LinearGradient>
            </FloatingSideIcon>

            <FloatingSideIcon
              label="2日 12时"
              badgeCount={tokens > 0 ? Math.min(99, tokens) : undefined}
              ringColor="#FCA5A5"
              onPress={onOpenSleigh}
            >
              <EventIcon id="s_sleigh" size={38} />
            </FloatingSideIcon>

            <FloatingSideIcon
              label="12时 39分"
              ringColor="#86EFAC"
              onPress={() => setChecklistOpen(true)}
            >
              <EventIcon id="ui_checklist" size={34} />
            </FloatingSideIcon>

            <FloatingSideIcon
              label="1日 12时"
              badgeCount={eventEnergy >= 12 ? 1 : undefined}
              ringColor="#BAE6FD"
              onPress={onOpenAdventure}
            >
              <Ionicons name="map" size={26} color="#0284C7" />
            </FloatingSideIcon>

            <FloatingSideIcon
              label="12时 37分"
              ringColor="#C4B5FD"
              onPress={() => showToast(`当前餐厅翻新已完成 ${Math.round(progress * 100)}%！`)}
            >
              <LinearGradient colors={['#818CF8', '#4F46E5']} style={styles.iconGrad}>
                <Text style={styles.rankText}>2nd</Text>
              </LinearGradient>
            </FloatingSideIcon>
          </View>

          {/* Right Floating Event Rail (faithful to screenshot!) */}
          <View style={styles.rightRail}>
            <FloatingSideIcon label="14日 10时" ringColor="#FDE047" onPress={onOpenPass}>
              <EventIcon id="ui_gift_chest" size={36} />
            </FloatingSideIcon>

            <FloatingSideIcon label="2日 12时" ringColor="#86EFAC" onPress={onOpenPass}>
              <EventIcon id="s_cat_vip" size={38} />
            </FloatingSideIcon>

            <FloatingSideIcon label="1日 12时" ringColor="#F9A8D4" onPress={onOpenSettings}>
              <EventIcon id="s_star_potion" size={36} />
            </FloatingSideIcon>

            <FloatingSideIcon label="12时 37分" ringColor="#7DD3FC" onPress={onOpenStorage}>
              <Image source={UI_IMAGES.storage} style={{ width: 34, height: 34 }} resizeMode="contain" />
            </FloatingSideIcon>

            <FloatingSideIcon label="12时 39分" ringColor="#FDBA74" onPress={onOpenSleigh}>
              <EventIcon id="s_card_pack" size={36} />
            </FloatingSideIcon>

            <FloatingSideIcon
              label="5日 22时"
              ringColor="#FCA5A5"
              onPress={() => showToast('📬 欢迎来到浪漫海畔小馆！完成订单赚金币翻新露台吧')}
            >
              <Ionicons name="mail-open" size={26} color="#E11D48" />
            </FloatingSideIcon>
          </View>

          {/* Center Signature Floating Coin Speech Bubble (101/140 style from screenshot!) */}
          <Pressable
            onPress={handlePressBubble}
            style={({ pressed }) => [
              styles.centerBubbleWrap,
              canAffordNext && styles.bubbleReady,
              pressed && styles.pressed,
            ]}
          >
            <View style={styles.bubbleCard}>
              <Image source={UI_IMAGES.coin} style={styles.bubbleCoin} resizeMode="contain" />
              <Text style={[styles.bubbleCost, canAffordNext && styles.bubbleCostReady]}>
                {nextTask ? `${coins}/${nextTask.cost}` : '已满级'}
              </Text>
              <Text style={styles.bubbleSub} numberOfLines={1}>
                {nextTask ? nextTask.title : '露台全部焕新'}
              </Text>
            </View>
            <View style={styles.bubbleTail} />
          </Pressable>

          {/* Floating Renovation Progress Pill near bottom-center */}
          <Pressable onPress={() => setChecklistOpen(true)} style={styles.progChip}>
            <Ionicons name="sparkles" size={13} color="#FDE047" />
            <Text style={styles.progChipText}>
              装修 {doneCount}/{total}
            </Text>
          </Pressable>

          {toast ? (
            <View style={styles.toastWrap} pointerEvents="none">
              <View style={styles.toastPill}>
                <Text style={styles.toastText}>{toast}</Text>
              </View>
            </View>
          ) : null}

          {/* Bottom Floating Action Bar: Notebook | Album | Signature Green Whisk & Spatula -> Board */}
          <View style={styles.bottomBar}>
            <View style={styles.bottomLeft}>
              <Pressable
                onPress={() => setChecklistOpen(true)}
                style={({ pressed }) => [styles.roundBottomBtn, pressed && styles.pressed]}
                accessibilityLabel="装修清单"
              >
                <GreenNotebookIcon size={40} />
              </Pressable>

              <Pressable
                onPress={onOpenAdventure}
                style={({ pressed }) => [styles.roundBottomBtn, pressed && styles.pressed]}
                accessibilityLabel="冬日秘境"
              >
                <EventIcon id="ui_cookie_tree" size={38} />
                <View style={styles.albumExclaim}>
                  <Text style={styles.albumExclaimText}>!</Text>
                </View>
                <View style={styles.bottomMiniPill}>
                  <Text style={styles.bottomMiniText}>12时 39分</Text>
                </View>
              </Pressable>
            </View>

            {/* Big signature green button returning to 7x9 Merge Board */}
            <Pressable
              onPress={onClose}
              style={({ pressed }) => [styles.whiskBtn, pressed && styles.pressed]}
              accessibilityLabel="返回合成棋盘"
            >
              <LinearGradient colors={['#4ADE80', '#16A34A']} style={styles.whiskGrad}>
                <WhiskSpatulaIcon size={44} />
              </LinearGradient>
            </Pressable>
          </View>
        </View>

        {/* Full Renovation Checklist Modal (opened cleanly via Notebook / List button) */}
        <Modal
          visible={checklistOpen}
          transparent
          animationType="slide"
          onRequestClose={() => setChecklistOpen(false)}
        >
          <View style={styles.sheetBackdrop}>
            <View style={styles.sheet}>
              <View style={styles.sheetHeader}>
                <Text style={styles.sheetTitle}>
                  海畔露台装修清单 ({doneCount}/{total})
                </Text>
                <Pressable onPress={() => setChecklistOpen(false)} style={styles.sheetClose}>
                  <Ionicons name="close" size={18} color="#4F280A" />
                </Pressable>
              </View>
              <ScrollView contentContainerStyle={styles.taskList}>
                {RENOVATION_TASKS.map((task) => {
                  const done = renovatedIds.includes(task.id);
                  const affordable = coins >= task.cost;
                  return (
                    <View
                      key={task.id}
                      style={[styles.taskCard, done && styles.taskCardDone]}
                    >
                      <View style={[styles.taskIconBox, done && styles.taskIconDone]}>
                        <Ionicons
                          name={done ? 'checkmark-circle' : (task.badgeIcon as keyof typeof Ionicons.glyphMap)}
                          size={22}
                          color={done ? '#16A34A' : '#0284C7'}
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.taskTitle}>{task.title}</Text>
                        <Text style={styles.taskDesc}>{task.description}</Text>
                      </View>
                      {done ? (
                        <Text style={styles.doneLabel}>已完成</Text>
                      ) : (
                        <Pressable
                          onPress={() => onCompleteTask(task.id)}
                          style={[styles.buyBtn, !affordable && styles.buyDisabled]}
                        >
                          <Image source={UI_IMAGES.coin} style={styles.btnCoin} resizeMode="contain" />
                          <Text style={styles.buyText}>{task.cost}</Text>
                        </Pressable>
                      )}
                    </View>
                  );
                })}
              </ScrollView>
            </View>
          </View>
        </Modal>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  outer: {
    flex: 1,
    backgroundColor: '#1E293B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sceneRoot: {
    position: 'relative',
    overflow: 'hidden',
  },
  sceneImg: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
  },
  topArea: {
    paddingTop: 34,
    paddingHorizontal: 8,
    zIndex: 10,
  },
  hudRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  avatarWrap: {
    position: 'relative',
    width: 44,
    height: 44,
    marginRight: 2,
  },
  avatarFrame: {
    width: 42,
    height: 42,
    borderRadius: 13,
    borderWidth: 2.5,
    borderColor: '#FFFFFF',
    overflow: 'hidden',
    backgroundColor: '#DDF0FF',
  },
  avatarImg: {
    width: '100%',
    height: '100%',
  },
  lvBadge: {
    position: 'absolute',
    left: -3,
    bottom: -2,
    backgroundColor: '#22C55E',
    borderColor: '#FFFFFF',
    borderWidth: 1.5,
    borderRadius: 8,
    paddingHorizontal: 4,
  },
  lvText: {
    color: '#FFFFFF',
    fontSize: 9.5,
    fontWeight: '900',
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#FFF3D1',
    paddingHorizontal: 6,
    paddingVertical: 3,
    gap: 4,
  },
  energyIcon: {
    width: 19,
    height: 19,
    borderRadius: 9.5,
    backgroundColor: '#F59E0B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  currImg: {
    width: 19,
    height: 19,
  },
  pillVal: {
    fontSize: 12.5,
    fontWeight: '900',
    color: '#4F280A',
  },
  pillTimer: {
    fontSize: 8,
    fontWeight: '800',
    color: '#D97706',
    marginTop: -2,
  },
  plus: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#22C55E',
    borderWidth: 1,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  utilRow: {
    marginTop: 6,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 7,
  },
  greenUtil: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: '#22C55E',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cartUtil: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#FECACA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  leftRail: {
    position: 'absolute',
    left: 8,
    top: 132,
    gap: 8,
    zIndex: 8,
  },
  rightRail: {
    position: 'absolute',
    right: 8,
    top: 132,
    gap: 8,
    zIndex: 8,
  },
  railItem: {
    alignItems: 'center',
  },
  railCircle: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(255,255,255,0.88)',
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    ...Platform.select({
      ios: { shadowColor: '#0F172A', shadowOpacity: 0.25, shadowRadius: 4, shadowOffset: { width: 0, height: 2 } },
      android: { elevation: 4 },
      web: { boxShadow: '0 2px 6px rgba(15,23,42,0.25)' },
    }),
  },
  iconGrad: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  crownNum: {
    color: '#FEF08A',
    fontSize: 20,
    fontWeight: '900',
  },
  rankText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '900',
  },
  railRedBadge: {
    position: 'absolute',
    top: -3,
    right: -3,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#EF4444',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  railRedBadgeText: {
    color: '#FFFFFF',
    fontSize: 9.5,
    fontWeight: '900',
  },
  railPill: {
    marginTop: -6,
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderRadius: 8,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  railPillText: {
    fontSize: 8.5,
    fontWeight: '900',
    color: '#3F230B',
  },
  centerBubbleWrap: {
    position: 'absolute',
    alignSelf: 'center',
    top: '43%',
    alignItems: 'center',
    zIndex: 9,
  },
  bubbleReady: {
    transform: [{ scale: 1.05 }],
  },
  bubbleCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 3,
    borderColor: '#BAE6FD',
    paddingHorizontal: 14,
    paddingVertical: 8,
    alignItems: 'center',
    minWidth: 108,
    ...Platform.select({
      ios: { shadowColor: '#0F172A', shadowOpacity: 0.3, shadowRadius: 8, shadowOffset: { width: 0, height: 4 } },
      android: { elevation: 7 },
      web: { boxShadow: '0 4px 14px rgba(15,23,42,0.28)' },
    }),
  },
  bubbleCoin: {
    width: 38,
    height: 38,
  },
  bubbleCost: {
    fontSize: 16,
    fontWeight: '900',
    color: '#334155',
    marginTop: 2,
  },
  bubbleCostReady: {
    color: '#16A34A',
  },
  bubbleSub: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#64748B',
    maxWidth: 112,
  },
  bubbleTail: {
    width: 14,
    height: 14,
    backgroundColor: '#FFFFFF',
    borderRightWidth: 3,
    borderBottomWidth: 3,
    borderColor: '#BAE6FD',
    transform: [{ rotate: '45deg' }],
    marginTop: -8,
  },
  progChip: {
    position: 'absolute',
    alignSelf: 'center',
    bottom: 92,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(15,23,42,0.62)',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.75)',
  },
  progChipText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '900',
  },
  toastWrap: {
    position: 'absolute',
    top: 118,
    left: 20,
    right: 20,
    alignItems: 'center',
    zIndex: 40,
  },
  toastPill: {
    backgroundColor: 'rgba(15,23,42,0.86)',
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderWidth: 1.5,
    borderColor: '#FDE047',
  },
  toastText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '800',
    textAlign: 'center',
  },
  bottomBar: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 18,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    zIndex: 12,
  },
  bottomLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  roundBottomBtn: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(255,255,255,0.52)',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  albumExclaim: {
    position: 'absolute',
    top: -2,
    right: -2,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#EF4444',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  albumExclaimText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '900',
  },
  bottomMiniPill: {
    position: 'absolute',
    bottom: -8,
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderRadius: 8,
    paddingHorizontal: 5,
    paddingVertical: 0.5,
  },
  bottomMiniText: {
    fontSize: 8.5,
    fontWeight: '900',
    color: '#3F230B',
  },
  whiskBtn: {
    borderRadius: 34,
    borderWidth: 3.5,
    borderColor: '#FFFFFF',
    overflow: 'hidden',
    ...Platform.select({
      ios: { shadowColor: '#14532D', shadowOpacity: 0.35, shadowRadius: 6, shadowOffset: { width: 0, height: 3 } },
      android: { elevation: 8 },
      web: { boxShadow: '0 4px 12px rgba(20,83,45,0.38)' },
    }),
  },
  whiskGrad: {
    width: 64,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.55)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#FFF7EA',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '72%',
    borderTopWidth: 3,
    borderColor: '#F3D29C',
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    backgroundColor: '#FEF3C7',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
  },
  sheetTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: '#5C3410',
  },
  sheetClose: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  taskList: {
    padding: 12,
    gap: 8,
    paddingBottom: 28,
  },
  taskCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#F3D29C',
    padding: 10,
    gap: 10,
  },
  taskCardDone: {
    backgroundColor: '#F0FDF4',
    borderColor: '#86EFAC',
  },
  taskIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#E0F2FE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  taskIconDone: {
    backgroundColor: '#DCFCE7',
  },
  taskTitle: {
    fontSize: 13.5,
    fontWeight: '900',
    color: '#3F230B',
  },
  taskDesc: {
    fontSize: 11,
    fontWeight: '600',
    color: '#785030',
    marginTop: 2,
  },
  doneLabel: {
    color: '#16A34A',
    fontSize: 11.5,
    fontWeight: '900',
  },
  buyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#22C55E',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  buyDisabled: {
    backgroundColor: '#94A3B8',
  },
  btnCoin: {
    width: 15,
    height: 15,
  },
  buyText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '900',
  },
  pressed: {
    transform: [{ scale: 0.94 }],
  },
});
