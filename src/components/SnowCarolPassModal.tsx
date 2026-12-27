import React from 'react';
import {
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { ITEM_IMAGES, UI_IMAGES } from '../game/assets';
import {
  CAROL_CHEST_MILESTONE_TARGET,
  CAROL_QUESTS,
  CAROL_TIERS,
  CarolReward,
} from '../game/eventCatalog';
import { useEventStore } from '../store/useEventStore';

interface SnowCarolPassModalProps {
  visible: boolean;
  onClose: () => void;
}

const RewardVisual: React.FC<{ reward: CarolReward }> = ({ reward }) => {
  if (reward.kind === 'energy') {
    return (
      <View style={styles.rewardVisualWrap}>
        <Ionicons name="flash" size={28} color="#FACC15" />
        <Text style={styles.rewardLabel}>{reward.label}</Text>
      </View>
    );
  }
  if (reward.kind === 'gems') {
    return (
      <View style={styles.rewardVisualWrap}>
        <Image source={ITEM_IMAGES.gem_1} style={styles.rewardImg} resizeMode="contain" />
        <Text style={styles.rewardLabel}>{reward.label}</Text>
      </View>
    );
  }
  if (reward.kind === 'coins') {
    return (
      <View style={styles.rewardVisualWrap}>
        <Image source={ITEM_IMAGES.coin_pile} style={styles.rewardImg} resizeMode="contain" />
        <Text style={styles.rewardLabel}>{reward.label}</Text>
      </View>
    );
  }
  if (reward.kind === 'tokens') {
    return (
      <View style={styles.rewardVisualWrap}>
        <Ionicons name="ticket" size={28} color="#EC4899" />
        <Text style={styles.rewardLabel}>{reward.label}</Text>
      </View>
    );
  }
  if (reward.kind === 'chest') {
    return (
      <View style={styles.rewardVisualWrap}>
        <Image source={ITEM_IMAGES.gift_chest} style={styles.rewardImg} resizeMode="contain" />
        <Text style={styles.rewardLabel}>{reward.label}</Text>
      </View>
    );
  }
  if (reward.kind === 'scissors') {
    return (
      <View style={styles.rewardVisualWrap}>
        <Image source={ITEM_IMAGES.golden_scissors} style={styles.rewardImg} resizeMode="contain" />
        <Text style={styles.rewardLabel}>{reward.label}</Text>
      </View>
    );
  }
  if (reward.kind === 'seafood_tray') {
    return (
      <View style={styles.rewardVisualWrap}>
        <Image source={ITEM_IMAGES.seafood_tray} style={styles.rewardImg} resizeMode="contain" />
        <Text style={styles.rewardLabel}>{reward.label}</Text>
      </View>
    );
  }
  return (
    <View style={styles.rewardVisualWrap}>
      <View style={styles.mysteryBox}>
        <Text style={styles.mysteryText}>?</Text>
      </View>
      <Text style={styles.rewardLabel}>{reward.label}</Text>
    </View>
  );
};

export const SnowCarolPassModal: React.FC<SnowCarolPassModalProps> = ({ visible, onClose }) => {
  const carolTier = useEventStore((s) => s.carolTier);
  const carolXp = useEventStore((s) => s.carolXp);
  const carolVipUnlocked = useEventStore((s) => s.carolVipUnlocked);
  const carolClaimedFreeTiers = useEventStore((s) => s.carolClaimedFreeTiers);
  const carolClaimedVipTiers = useEventStore((s) => s.carolClaimedVipTiers);
  const carolQuestStars = useEventStore((s) => s.carolQuestStars);
  const carolQuestProgress = useEventStore((s) => s.carolQuestProgress);
  const carolClaimedQuestIds = useEventStore((s) => s.carolClaimedQuestIds);
  const carolChestClaimed = useEventStore((s) => s.carolChestClaimed);

  const unlockCarolVip = useEventStore((s) => s.unlockCarolVip);
  const claimCarolTier = useEventStore((s) => s.claimCarolTier);
  const claimCarolQuest = useEventStore((s) => s.claimCarolQuest);
  const claimCarolMilestoneChest = useEventStore((s) => s.claimCarolMilestoneChest);

  const activeTierDef = CAROL_TIERS[Math.min(CAROL_TIERS.length - 1, Math.max(0, carolTier - 1))];
  const xpPct = Math.min(100, Math.round((carolXp / Math.max(1, activeTierDef.xpRequired)) * 100));
  const starPct = Math.min(100, Math.round((carolQuestStars / CAROL_CHEST_MILESTONE_TARGET) * 100));

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          {/* Festive Evergreen & Snow Banner Header */}
          <LinearGradient colors={['#16A34A', '#15803D', '#065F46']} style={styles.topHeader}>
            <View style={styles.bellWrap}>
              <Image source={UI_IMAGES.passBell} style={styles.bellHeroImg} resizeMode="contain" />
            </View>

            <LinearGradient colors={['#F43F5E', '#BE123C']} style={styles.titleRibbon}>
              <Text style={styles.titleText}>雪夜欢唱季</Text>
            </LinearGradient>

            <View style={styles.countdownPill}>
              <Ionicons name="time" size={12} color="#1E3A8A" />
              <Text style={styles.countdownText}>13日 10时</Text>
            </View>

            <Pressable onPress={onClose} style={styles.closeBtn} accessibilityLabel="关闭雪夜欢唱季">
              <Ionicons name="close" size={19} color="#14532D" />
            </Pressable>

            {/* Dual Track Header Labels */}
            <View style={styles.trackHeaders}>
              <View style={styles.freeBadge}>
                <Text style={styles.freeBadgeText}>免费</Text>
              </View>
              <LinearGradient colors={['#FEF08A', '#F59E0B']} style={styles.vipHeaderBox}>
                <Text style={styles.vipHeaderText}>VIP 通行证</Text>
                <Pressable
                  onPress={unlockCarolVip}
                  disabled={carolVipUnlocked}
                  style={({ pressed }) => [
                    styles.unlockBtn,
                    carolVipUnlocked && styles.unlockedBtn,
                    pressed && styles.pressed,
                  ]}
                >
                  <Text style={styles.unlockBtnText}>{carolVipUnlocked ? '已解锁' : '解锁'}</Text>
                </Pressable>
              </LinearGradient>
            </View>

            {/* Bell XP Progress Bar */}
            <View style={styles.xpBarRow}>
              <View style={styles.bellIconSmall}>
                <Image source={UI_IMAGES.passBell} style={styles.bellMiniImg} resizeMode="contain" />
              </View>
              <View style={styles.xpTrack}>
                <LinearGradient
                  colors={['#FDE047', '#F97316']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={[styles.xpFill, { width: `${xpPct}%` }]}
                />
                <Text style={styles.xpText}>
                  {carolXp}/{activeTierDef.xpRequired}
                </Text>
              </View>
              <View style={styles.tierDiamondSmall}>
                <Text style={styles.tierDiamondSmallText}>{carolTier}</Text>
              </View>
            </View>
          </LinearGradient>

          {/* Dual-Track Vertical Tier Scroll Area */}
          <LinearGradient colors={['#881337', '#9F1239', '#7F1D1D']} style={styles.trackArea}>
            <ScrollView contentContainerStyle={styles.tierList} showsVerticalScrollIndicator={false}>
              {CAROL_TIERS.map((row) => {
                const reached = carolTier >= row.tier;
                const freeClaimed = carolClaimedFreeTiers.includes(row.tier);
                const vipClaimed = carolClaimedVipTiers.includes(row.tier);

                return (
                  <View key={row.tier} style={styles.tierRow}>
                    {/* Vertical golden connector rail */}
                    <View
                      style={[
                        styles.railSegment,
                        reached && styles.railSegmentActive,
                      ]}
                    />

                    {/* Free Track Card */}
                    <Pressable
                      onPress={() => claimCarolTier(row.tier, 'free')}
                      disabled={!reached || freeClaimed}
                      style={({ pressed }) => [
                        styles.rewardCard,
                        freeClaimed ? styles.cardClaimed : reached ? styles.cardReadyFree : styles.cardLocked,
                        pressed && styles.pressed,
                      ]}
                    >
                      <View style={freeClaimed ? styles.fadedReward : undefined}>
                        <RewardVisual reward={row.freeReward} />
                      </View>
                      {freeClaimed ? (
                        <View style={styles.checkMarkBadge}>
                          <Ionicons name="checkmark-sharp" size={18} color="#FFFFFF" />
                        </View>
                      ) : reached ? (
                        <View style={styles.claimTag}>
                          <Text style={styles.claimTagText}>领取</Text>
                        </View>
                      ) : null}
                    </Pressable>

                    {/* Center Tier Diamond */}
                    <View style={[styles.tierDiamond, reached && styles.tierDiamondReached]}>
                      <Text style={styles.tierDiamondText}>{row.tier}</Text>
                    </View>

                    {/* VIP Track Card */}
                    <Pressable
                      onPress={() => claimCarolTier(row.tier, 'vip')}
                      disabled={vipClaimed}
                      style={({ pressed }) => [
                        styles.rewardCard,
                        styles.vipCard,
                        vipClaimed && styles.cardClaimed,
                        pressed && styles.pressed,
                      ]}
                    >
                      <View style={vipClaimed ? styles.fadedReward : undefined}>
                        <RewardVisual reward={row.vipReward} />
                      </View>
                      {!carolVipUnlocked ? (
                        <View style={styles.lockOverlayBadge}>
                          <Ionicons name="lock-closed" size={12} color="#78350F" />
                        </View>
                      ) : vipClaimed ? (
                        <View style={styles.checkMarkBadge}>
                          <Ionicons name="checkmark-sharp" size={18} color="#FFFFFF" />
                        </View>
                      ) : reached ? (
                        <View style={styles.claimTag}>
                          <Text style={styles.claimTagText}>领取</Text>
                        </View>
                      ) : null}
                    </Pressable>
                  </View>
                );
              })}
            </ScrollView>
          </LinearGradient>

          {/* Bottom Green Quest Panel matching Image #1 */}
          <LinearGradient colors={['#16A34A', '#15803D']} style={styles.bottomQuests}>
            <Text style={styles.refreshLabel}>刷新时间: 10时 10分</Text>

            <View style={styles.milestoneRow}>
              <View style={styles.starGem}>
                <Ionicons name="star" size={14} color="#FFFFFF" />
              </View>
              <View style={styles.milestoneTrack}>
                <LinearGradient
                  colors={['#FDE047', '#F59E0B']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={[styles.milestoneFill, { width: `${starPct}%` }]}
                />
                <Text style={styles.milestoneText}>
                  {carolQuestStars}/{CAROL_CHEST_MILESTONE_TARGET}
                </Text>
              </View>
              <Pressable
                onPress={claimCarolMilestoneChest}
                style={({ pressed }) => [styles.chestBtn, pressed && styles.pressed]}
              >
                <Image source={ITEM_IMAGES.gift_chest} style={styles.chestIcon} resizeMode="contain" />
                {carolQuestStars >= CAROL_CHEST_MILESTONE_TARGET && !carolChestClaimed ? (
                  <View style={styles.chestReadyDot}>
                    <Text style={styles.chestReadyText}>!</Text>
                  </View>
                ) : null}
              </Pressable>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.questRow}
            >
              {CAROL_QUESTS.map((q) => {
                const prog = carolQuestProgress[q.kind] || 0;
                const done = prog >= q.target;
                const claimed = carolClaimedQuestIds.includes(q.id);
                const pct = Math.min(100, Math.round((prog / q.target) * 100));

                return (
                  <Pressable
                    key={q.id}
                    onPress={() => claimCarolQuest(q.id)}
                    disabled={!done || claimed}
                    style={({ pressed }) => [
                      styles.questCard,
                      done && !claimed && styles.questCardReady,
                      claimed && styles.questCardDone,
                      pressed && styles.pressed,
                    ]}
                  >
                    <Text style={styles.questTitle} numberOfLines={1}>
                      {q.title}
                    </Text>
                    <View style={styles.questProgTrack}>
                      <View style={[styles.questProgFill, { width: `${pct}%` }]} />
                      <Text style={styles.questProgText}>
                        {Math.min(prog, q.target)}/{q.target}
                      </Text>
                    </View>
                    <View style={styles.questRewardRow}>
                      <View style={styles.questChip}>
                        <Ionicons name="notifications" size={10} color="#D97706" />
                        <Text style={styles.questChipText}>{q.xpReward}</Text>
                      </View>
                      <View style={styles.questStarChip}>
                        <Ionicons name="star" size={10} color="#FFFFFF" />
                      </View>
                    </View>
                    {claimed ? (
                      <View style={styles.questDoneStamp}>
                        <Ionicons name="checkmark-circle" size={18} color="#16A34A" />
                      </View>
                    ) : done ? (
                      <Text style={styles.questTapHint}>点击领奖</Text>
                    ) : null}
                  </Pressable>
                );
              })}
            </ScrollView>
          </LinearGradient>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
  },
  sheet: {
    width: '100%',
    maxWidth: 420,
    height: '92%',
    borderRadius: 24,
    borderWidth: 4,
    borderColor: '#4ADE80',
    backgroundColor: '#7F1D1D',
    overflow: 'hidden',
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOpacity: 0.45, shadowRadius: 14, shadowOffset: { width: 0, height: 8 } },
      android: { elevation: 12 },
      web: { boxShadow: '0 10px 28px rgba(0,0,0,0.45)' },
    }),
  },
  topHeader: {
    paddingTop: 12,
    paddingHorizontal: 12,
    paddingBottom: 10,
    alignItems: 'center',
    position: 'relative',
    borderBottomWidth: 3,
    borderBottomColor: '#FDE047',
  },
  bellWrap: {
    marginBottom: -12,
    zIndex: 4,
  },
  bellHeroImg: {
    width: 44,
    height: 44,
  },
  bellMiniImg: {
    width: 22,
    height: 22,
  },
  titleRibbon: {
    borderRadius: 18,
    paddingHorizontal: 32,
    paddingVertical: 6,
    borderWidth: 2,
    borderColor: '#FDE047',
  },
  titleText: {
    color: '#FFFBEB',
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: 1,
  },
  countdownPill: {
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#E0F2FE',
    borderRadius: 10,
    paddingHorizontal: 9,
    paddingVertical: 1.5,
  },
  countdownText: {
    fontSize: 10.5,
    fontWeight: '900',
    color: '#1E3A8A',
  },
  closeBtn: {
    position: 'absolute',
    right: 10,
    top: 10,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#BBF7D0',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  trackHeaders: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
    gap: 14,
  },
  freeBadge: {
    flex: 1,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#E0F2FE',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  freeBadgeText: {
    color: '#1D4ED8',
    fontSize: 16,
    fontWeight: '900',
  },
  vipHeaderBox: {
    flex: 1,
    minHeight: 38,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#FEF9C3',
    paddingVertical: 3,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vipHeaderText: {
    color: '#78350F',
    fontSize: 13.5,
    fontWeight: '900',
  },
  unlockBtn: {
    marginTop: 2,
    backgroundColor: '#22C55E',
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 1.5,
  },
  unlockedBtn: {
    backgroundColor: '#15803D',
  },
  unlockBtnText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '900',
  },
  xpBarRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    gap: 6,
  },
  bellIconSmall: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#D97706',
    borderWidth: 1.5,
    borderColor: '#FEF08A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  xpTrack: {
    flex: 1,
    height: 18,
    borderRadius: 9,
    backgroundColor: 'rgba(15,23,42,0.45)',
    borderWidth: 1.5,
    borderColor: '#FDE047',
    overflow: 'hidden',
    justifyContent: 'center',
  },
  xpFill: {
    height: '100%',
  },
  xpText: {
    position: 'absolute',
    alignSelf: 'center',
    color: '#FFFFFF',
    fontSize: 10.5,
    fontWeight: '900',
  },
  tierDiamondSmall: {
    width: 24,
    height: 24,
    borderRadius: 6,
    transform: [{ rotate: '45deg' }],
    backgroundColor: '#60A5FA',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tierDiamondSmallText: {
    transform: [{ rotate: '-45deg' }],
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '900',
  },
  trackArea: {
    flex: 1,
  },
  tierList: {
    paddingVertical: 10,
    paddingHorizontal: 10,
    gap: 10,
  },
  tierRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    position: 'relative',
    gap: 12,
  },
  railSegment: {
    position: 'absolute',
    top: -12,
    bottom: -12,
    left: '50%',
    width: 6,
    marginLeft: -3,
    backgroundColor: 'rgba(255,255,255,0.2)',
    zIndex: 0,
  },
  railSegmentActive: {
    backgroundColor: '#F59E0B',
  },
  rewardCard: {
    flex: 1,
    height: 68,
    borderRadius: 14,
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    zIndex: 2,
  },
  cardLocked: {
    backgroundColor: '#E0F2FE',
    borderColor: '#BAE6FD',
  },
  cardReadyFree: {
    backgroundColor: '#DBEAFE',
    borderColor: '#38BDF8',
  },
  cardClaimed: {
    backgroundColor: '#A855F7',
    borderColor: '#E9D5FF',
  },
  vipCard: {
    backgroundColor: '#FFFBEB',
    borderColor: '#FACC15',
  },
  fadedReward: {
    opacity: 0.48,
  },
  rewardVisualWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 1,
  },
  rewardImg: {
    width: 38,
    height: 38,
  },
  rewardLabel: {
    fontSize: 11,
    fontWeight: '900',
    color: '#1E293B',
  },
  mysteryBox: {
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: '#EC4899',
    borderWidth: 2,
    borderColor: '#FCE7F3',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mysteryText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '900',
  },
  checkMarkBadge: {
    position: 'absolute',
    right: -5,
    bottom: -5,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#22C55E',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  lockOverlayBadge: {
    position: 'absolute',
    right: -5,
    bottom: -5,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#FDE047',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  claimTag: {
    position: 'absolute',
    top: -6,
    right: -4,
    backgroundColor: '#22C55E',
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  claimTagText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '900',
  },
  tierDiamond: {
    width: 30,
    height: 30,
    borderRadius: 7,
    transform: [{ rotate: '45deg' }],
    backgroundColor: '#94A3B8',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 3,
  },
  tierDiamondReached: {
    backgroundColor: '#F59E0B',
    borderColor: '#FEF08A',
  },
  tierDiamondText: {
    transform: [{ rotate: '-45deg' }],
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '900',
  },
  bottomQuests: {
    paddingHorizontal: 10,
    paddingTop: 6,
    paddingBottom: 10,
    borderTopWidth: 2.5,
    borderTopColor: '#86EFAC',
  },
  refreshLabel: {
    color: '#DCFCE7',
    fontSize: 10.5,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 4,
  },
  milestoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  starGem: {
    width: 26,
    height: 26,
    borderRadius: 7,
    transform: [{ rotate: '45deg' }],
    backgroundColor: '#EC4899',
    borderWidth: 2,
    borderColor: '#FCE7F3',
    alignItems: 'center',
    justifyContent: 'center',
  },
  milestoneTrack: {
    flex: 1,
    height: 18,
    borderRadius: 9,
    backgroundColor: 'rgba(15,23,42,0.4)',
    borderWidth: 1.5,
    borderColor: '#FDE68A',
    overflow: 'hidden',
    justifyContent: 'center',
  },
  milestoneFill: {
    height: '100%',
  },
  milestoneText: {
    position: 'absolute',
    alignSelf: 'center',
    color: '#FFFFFF',
    fontSize: 10.5,
    fontWeight: '900',
  },
  chestBtn: {
    position: 'relative',
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chestIcon: {
    width: 36,
    height: 36,
  },
  chestReadyDot: {
    position: 'absolute',
    top: -3,
    right: -3,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#EF4444',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  chestReadyText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '900',
  },
  questRow: {
    gap: 8,
    paddingHorizontal: 2,
  },
  questCard: {
    width: 102,
    backgroundColor: '#FFFBEB',
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#FDE68A',
    padding: 7,
    alignItems: 'center',
    gap: 4,
    position: 'relative',
  },
  questCardReady: {
    borderColor: '#22C55E',
    backgroundColor: '#ECFDF5',
  },
  questCardDone: {
    opacity: 0.65,
  },
  questTitle: {
    fontSize: 11,
    fontWeight: '900',
    color: '#78350F',
  },
  questProgTrack: {
    width: '100%',
    height: 14,
    borderRadius: 7,
    backgroundColor: '#E2E8F0',
    overflow: 'hidden',
    justifyContent: 'center',
  },
  questProgFill: {
    height: '100%',
    backgroundColor: '#F59E0B',
  },
  questProgText: {
    position: 'absolute',
    alignSelf: 'center',
    color: '#1E293B',
    fontSize: 9,
    fontWeight: '900',
  },
  questRewardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  questChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: '#FEF3C7',
    borderRadius: 8,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  questChipText: {
    fontSize: 9.5,
    fontWeight: '900',
    color: '#92400E',
  },
  questStarChip: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#EC4899',
    alignItems: 'center',
    justifyContent: 'center',
  },
  questDoneStamp: {
    position: 'absolute',
    top: -4,
    right: -4,
  },
  questTapHint: {
    fontSize: 9,
    fontWeight: '900',
    color: '#16A34A',
  },
  pressed: {
    transform: [{ scale: 0.95 }],
  },
});
