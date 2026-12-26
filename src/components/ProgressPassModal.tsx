import React from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { PASS_MILESTONES } from '../game/eventCatalog';
import { useEventStore } from '../store/useEventStore';
import { EventIcon } from './EventIcon';

interface ProgressPassModalProps {
  visible: boolean;
  onClose: () => void;
}

export const ProgressPassModal: React.FC<ProgressPassModalProps> = ({ visible, onClose }) => {
  const sleighDiscovered = useEventStore((s) => s.sleighDiscovered);
  const vipUnlocked = useEventStore((s) => s.vipUnlocked);
  const claimedFreePassIds = useEventStore((s) => s.claimedFreePassIds);
  const claimedVipPassIds = useEventStore((s) => s.claimedVipPassIds);
  const unlockVipPass = useEventStore((s) => s.unlockVipPass);
  const claimPassReward = useEventStore((s) => s.claimPassReward);
  const claimAllPassRewards = useEventStore((s) => s.claimAllPassRewards);

  const renderRewardIcon = (kind: string) => {
    if (kind === 'gems') return <EventIcon id="gem_1" size={26} />;
    if (kind === 'coins') return <EventIcon id="coin_1" size={26} />;
    if (kind === 'tokens') return <Ionicons name="ticket" size={24} color="#EC4899" />;
    return <Ionicons name="flash" size={24} color="#FACC15" />;
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          {/* Ornate Red Ribbon Banner matching Image #4 */}
          <LinearGradient colors={['#22C55E', '#15803D']} style={styles.topBanner}>
            <LinearGradient colors={['#FB7185', '#E11D48']} style={styles.ribbon}>
              <Text style={styles.ribbonText}>进度回馈</Text>
            </LinearGradient>
            <View style={styles.timerPill}>
              <Ionicons name="time" size={12} color="#0284C7" />
              <Text style={styles.timerText}>2日 12时</Text>
            </View>
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={18} color="#92400E" />
            </Pressable>

            {/* Dollar-glasses cat mascot with speech bubble */}
            <View style={styles.mascotRow}>
              <EventIcon id="s_cat_vip" size={72} />
              <View style={styles.speechBubble}>
                <Text style={styles.speechText}>喵~喵~ 合成解锁领双份大礼!</Text>
              </View>
            </View>
          </LinearGradient>

          {/* Scrollable dual-track rows */}
          <ScrollView contentContainerStyle={styles.list}>
            {PASS_MILESTONES.map((ms) => {
              const unlocked = sleighDiscovered.includes(ms.unlockItemId);
              const freeClaimed = claimedFreePassIds.includes(ms.id);
              const vipClaimed = claimedVipPassIds.includes(ms.id);

              return (
                <View key={ms.id} style={styles.row}>
                  {/* Left: Target item & unlock bar */}
                  <View style={styles.targetCol}>
                    <EventIcon id={ms.unlockItemId} size={36} />
                    <View style={styles.targetMeta}>
                      <Text style={styles.targetLabel}>{ms.label}</Text>
                      <View style={styles.targetBar}>
                        <View
                          style={[
                            styles.targetFill,
                            {
                              width: unlocked ? '100%' : '0%',
                              backgroundColor: unlocked ? '#22C55E' : '#F59E0B',
                            },
                          ]}
                        />
                        <Text style={styles.targetCount}>{unlocked ? '1/1' : '0/1'}</Text>
                      </View>
                    </View>
                  </View>

                  {/* Middle: Free Track (cool blue) */}
                  <Pressable
                    disabled={!unlocked || freeClaimed}
                    onPress={() => claimPassReward(ms.id, 'free')}
                    style={styles.freeCell}
                  >
                    {freeClaimed ? (
                      <Ionicons name="checkmark-circle" size={28} color="#22C55E" />
                    ) : (
                      <View style={styles.rewardBox}>
                        {renderRewardIcon(ms.freeReward.kind)}
                        <Text style={styles.rewardAmt}>{ms.freeReward.label}</Text>
                        {unlocked ? (
                          <View style={styles.claimMini}>
                            <Text style={styles.claimMiniText}>领取</Text>
                          </View>
                        ) : null}
                      </View>
                    )}
                  </Pressable>

                  {/* Right: VIP Track (coral-red) */}
                  <Pressable
                    onPress={() => claimPassReward(ms.id, 'vip')}
                    style={styles.vipCell}
                  >
                    {!vipUnlocked ? (
                      <View style={styles.lockIcon}>
                        <Ionicons name="lock-closed" size={11} color="#78350F" />
                      </View>
                    ) : null}
                    {vipClaimed ? (
                      <Ionicons name="checkmark-circle" size={28} color="#22C55E" />
                    ) : (
                      <View style={styles.rewardBox}>
                        {renderRewardIcon(ms.vipReward.kind)}
                        <Text style={styles.rewardAmt}>{ms.vipReward.label}</Text>
                        {unlocked && vipUnlocked ? (
                          <View style={styles.claimMini}>
                            <Text style={styles.claimMiniText}>领取</Text>
                          </View>
                        ) : null}
                      </View>
                    )}
                  </Pressable>
                </View>
              );
            })}
          </ScrollView>

          {/* Bottom Golden Action Bar matching Image #4 */}
          <LinearGradient colors={['#FEF08A', '#F59E0B']} style={styles.bottomBar}>
            <Text style={styles.bottomHint}>
              {vipUnlocked ? 'VIP 通道已开启！' : '购买解锁 VIP 通道!'}
            </Text>
            <Pressable onPress={claimAllPassRewards} style={styles.claimAllBtn}>
              <Text style={styles.claimAllText}>领取全部</Text>
            </Pressable>
            <Pressable
              onPress={unlockVipPass}
              disabled={vipUnlocked}
              style={[styles.vipBuyBtn, vipUnlocked && styles.vipBought]}
            >
              <Text style={styles.vipBuyText}>{vipUnlocked ? '已开通' : 'VIP ¥18'}</Text>
            </Pressable>
          </LinearGradient>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 14,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    maxHeight: '88%',
    borderRadius: 24,
    borderWidth: 3.5,
    borderColor: '#FDE047',
    backgroundColor: '#15803D',
    overflow: 'hidden',
  },
  topBanner: {
    paddingTop: 14,
    paddingHorizontal: 14,
    paddingBottom: 6,
    alignItems: 'center',
    position: 'relative',
  },
  ribbon: {
    borderRadius: 18,
    paddingHorizontal: 30,
    paddingVertical: 6,
    borderWidth: 2,
    borderColor: '#FDE047',
  },
  ribbonText: {
    color: '#FEF08A',
    fontSize: 20,
    fontWeight: '900',
  },
  timerPill: {
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#FFFBEB',
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 1.5,
  },
  timerText: {
    fontSize: 10.5,
    fontWeight: '900',
    color: '#0C4A6E',
  },
  closeBtn: {
    position: 'absolute',
    right: 10,
    top: 10,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FACC15',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mascotRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 6,
  },
  speechBubble: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 2,
    borderColor: '#FDE68A',
  },
  speechText: {
    color: '#334155',
    fontSize: 12.5,
    fontWeight: '900',
  },
  list: {
    padding: 8,
    gap: 7,
  },
  row: {
    flexDirection: 'row',
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#FDE68A',
    backgroundColor: '#FFFFFF',
    minHeight: 74,
  },
  targetCol: {
    flex: 1.4,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    gap: 4,
    backgroundColor: '#FFFBEB',
  },
  targetMeta: {
    flex: 1,
  },
  targetLabel: {
    fontSize: 10,
    fontWeight: '900',
    color: '#78350F',
    marginBottom: 4,
  },
  targetBar: {
    height: 15,
    borderRadius: 8,
    backgroundColor: '#E2E8F0',
    overflow: 'hidden',
    justifyContent: 'center',
  },
  targetFill: {
    height: '100%',
  },
  targetCount: {
    position: 'absolute',
    alignSelf: 'center',
    color: '#FFFFFF',
    fontSize: 9.5,
    fontWeight: '900',
    textShadowColor: '#1E293B',
    textShadowRadius: 2,
  },
  freeCell: {
    flex: 0.85,
    backgroundColor: '#93C5FD',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 4,
    borderLeftWidth: 1.5,
    borderLeftColor: '#FFFFFF',
  },
  vipCell: {
    flex: 0.9,
    backgroundColor: '#F87171',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 4,
    borderLeftWidth: 1.5,
    borderLeftColor: '#FFFFFF',
    position: 'relative',
  },
  lockIcon: {
    position: 'absolute',
    top: 3,
    right: 3,
    width: 17,
    height: 17,
    borderRadius: 8.5,
    backgroundColor: '#FDE047',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rewardBox: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 1,
  },
  rewardAmt: {
    fontSize: 11,
    fontWeight: '900',
    color: '#FFFFFF',
    textShadowColor: '#1E293B',
    textShadowRadius: 2,
  },
  claimMini: {
    backgroundColor: '#22C55E',
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 1,
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  claimMiniText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '900',
  },
  bottomBar: {
    paddingHorizontal: 10,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  bottomHint: {
    flex: 1,
    fontSize: 11,
    fontWeight: '900',
    color: '#78350F',
  },
  claimAllBtn: {
    backgroundColor: '#94A3B8',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  claimAllText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '900',
  },
  vipBuyBtn: {
    backgroundColor: '#22C55E',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  vipBought: {
    backgroundColor: '#15803D',
  },
  vipBuyText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '900',
  },
});
