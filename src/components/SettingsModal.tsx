import React from 'react';
import {
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { UI_IMAGES } from '../game/assets';
import { getEnergyRefillGemCost } from '../game/engine';
import { UpdateCard } from './UpdateCard';

interface SettingsModalProps {
  visible: boolean;
  energy: number;
  maxEnergy: number;
  gems: number;
  totalMerges: number;
  totalOrdersCompleted: number;
  renovatedCount: number;
  totalRenovations: number;
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  onRefillEnergy: () => void;
  onToggleSound: () => void;
  onToggleHaptics: () => void;
  onResetGame: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  visible,
  energy,
  maxEnergy,
  gems,
  totalMerges,
  totalOrdersCompleted,
  renovatedCount,
  totalRenovations,
  soundEnabled,
  hapticsEnabled,
  onRefillEnergy,
  onToggleSound,
  onToggleHaptics,
  onResetGame,
  onClose,
}) => {
  const refillCost = getEnergyRefillGemCost();
  const canRefill = energy < maxEnergy && gems >= refillCost;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.header}>
            <Text style={styles.title}>小馆设置与补给</Text>
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={20} color="#4A2E14" />
            </Pressable>
          </View>

          <View style={styles.body}>
            {/* Energy refill card */}
            <View style={styles.refillCard}>
              <View style={styles.refillLeft}>
                <Ionicons name="flash" size={24} color="#F59E0B" />
                <View>
                  <Text style={styles.refillTitle}>体力补满至 {maxEnergy}</Text>
                  <Text style={styles.refillSub}>
                    当前 {energy} / {maxEnergy} · 每 90 秒自动恢复 1 点
                  </Text>
                </View>
              </View>
              <Pressable
                onPress={onRefillEnergy}
                disabled={energy >= maxEnergy}
                style={({ pressed }) => [
                  styles.refillBtn,
                  !canRefill && styles.btnDisabled,
                  pressed && styles.pressed,
                ]}
              >
                <Image source={UI_IMAGES.gem} style={styles.gemIcon} resizeMode="contain" />
                <Text style={styles.refillBtnText}>{refillCost}</Text>
              </Pressable>
            </View>

            {/* Stats */}
            <View style={styles.statsRow}>
              <View style={styles.statBox}>
                <Text style={styles.statNum}>{totalMerges}</Text>
                <Text style={styles.statLabel}>累计合成</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statNum}>{totalOrdersCompleted}</Text>
                <Text style={styles.statLabel}>完成订单</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statNum}>
                  {renovatedCount}/{totalRenovations}
                </Text>
                <Text style={styles.statLabel}>装修进度</Text>
              </View>
            </View>

            {/* Toggles */}
            <View style={styles.toggleRow}>
              <Text style={styles.toggleLabel}>合成音效</Text>
              <Switch value={soundEnabled} onValueChange={onToggleSound} />
            </View>
            <View style={styles.toggleRow}>
              <Text style={styles.toggleLabel}>触觉震动</Text>
              <Switch value={hapticsEnabled} onValueChange={onToggleHaptics} />
            </View>

            <UpdateCard />

            <Pressable
              onPress={() => {
                onResetGame();
                onClose();
              }}
              style={({ pressed }) => [styles.resetBtn, pressed && styles.pressed]}
            >
              <Ionicons name="refresh" size={16} color="#B91C1C" />
              <Text style={styles.resetText}>重置棋盘与存档</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.54)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 18,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    borderRadius: 22,
    backgroundColor: '#FFF7EA',
    borderWidth: 3,
    borderColor: '#F3D29C',
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    backgroundColor: '#FEF3C7',
    borderBottomWidth: 2,
    borderBottomColor: '#FDE68A',
  },
  title: {
    fontSize: 17,
    fontWeight: '900',
    color: '#5C3410',
  },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    padding: 14,
    gap: 12,
  },
  refillCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#FDE68A',
    padding: 10,
    gap: 8,
  },
  refillLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  refillTitle: {
    fontSize: 13.5,
    fontWeight: '900',
    color: '#4F280A',
  },
  refillSub: {
    fontSize: 10.5,
    fontWeight: '600',
    color: '#92400E',
    marginTop: 1,
  },
  refillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#DB2777',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  btnDisabled: {
    backgroundColor: '#94A3B8',
  },
  gemIcon: {
    width: 16,
    height: 16,
  },
  refillBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '900',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  statBox: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  statNum: {
    fontSize: 17,
    fontWeight: '900',
    color: '#0284C7',
  },
  statLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#64748B',
    marginTop: 2,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  toggleLabel: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#334155',
  },
  resetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: '#FEE2E2',
    borderWidth: 1,
    borderColor: '#FECACA',
    marginTop: 2,
  },
  resetText: {
    color: '#B91C1C',
    fontSize: 12.5,
    fontWeight: '900',
  },
  pressed: {
    transform: [{ scale: 0.96 }],
  },
});
