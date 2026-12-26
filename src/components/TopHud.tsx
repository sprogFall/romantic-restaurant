import React from 'react';
import {
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { CUSTOMER_IMAGES, UI_IMAGES } from '../game/assets';
import { formatCountdown, getXpForNextLevel } from '../game/engine';

interface TopHudProps {
  level: number;
  xp: number;
  energy: number;
  maxEnergy: number;
  nextEnergySeconds: number;
  coins: number;
  gems: number;
  boosterX2: boolean;
  soundEnabled: boolean;
  smiles: number;
  onPressEnergyPlus: () => void;
  onPressBooster: () => void;
  onPressToggleSound: () => void;
  onPressSettings: () => void;
}

export const TopHud: React.FC<TopHudProps> = ({
  level,
  xp,
  energy,
  maxEnergy,
  nextEnergySeconds,
  coins,
  gems,
  boosterX2,
  soundEnabled,
  smiles,
  onPressEnergyPlus,
  onPressBooster,
  onPressToggleSound,
  onPressSettings,
}) => {
  const xpNeeded = getXpForNextLevel(level);
  const xpPct = Math.min(100, Math.round((xp / Math.max(1, xpNeeded)) * 100));

  return (
    <View style={styles.container}>
      {/* Left: Owner avatar & Level badge */}
      <View style={styles.avatarWrap}>
        <View style={styles.avatarFrame}>
          <Image source={CUSTOMER_IMAGES.claire} style={styles.avatarImg} resizeMode="cover" />
        </View>
        <View style={styles.levelBadge}>
          <Text style={styles.levelText}>{level}</Text>
        </View>
        <View style={styles.xpTrack}>
          <View style={[styles.xpFill, { width: `${xpPct}%` }]} />
        </View>
      </View>

      {/* Center: Currency pills */}
      <View style={styles.pillsRow}>
        {/* Energy Pill */}
        <Pressable
          onPress={onPressEnergyPlus}
          style={({ pressed }) => [styles.pill, pressed && styles.pressed]}
          accessibilityLabel="体力"
        >
          <View style={styles.energyIconBadge}>
            <Ionicons name="flash" size={14} color="#FFE95B" />
          </View>
          <View style={styles.pillCenter}>
            <Text style={styles.pillValue}>{energy}</Text>
            {energy < maxEnergy && nextEnergySeconds > 0 ? (
              <Text style={styles.timerText}>{formatCountdown(nextEnergySeconds)}</Text>
            ) : null}
          </View>
          <View style={styles.plusBtn}>
            <Ionicons name="add" size={13} color="#FFFFFF" />
          </View>
        </Pressable>

        {/* Coins Pill */}
        <View style={[styles.pill, styles.coinPill]}>
          <Image source={UI_IMAGES.coin} style={styles.currencyImg} resizeMode="contain" />
          <Text style={styles.pillValue}>{coins}</Text>
        </View>

        {/* Gems Pill */}
        <Pressable
          onPress={onPressEnergyPlus}
          style={({ pressed }) => [styles.pill, styles.gemPill, pressed && styles.pressed]}
          accessibilityLabel="宝石"
        >
          <Image source={UI_IMAGES.gem} style={styles.currencyImg} resizeMode="contain" />
          <Text style={styles.pillValue}>{gems}</Text>
          <View style={styles.plusBtn}>
            <Ionicons name="add" size={13} color="#FFFFFF" />
          </View>
        </Pressable>
      </View>

      {/* Utility sub-row matching reference screenshot */}
      <View style={styles.subRow}>
        <View style={styles.smilePill}>
          <Ionicons name="happy" size={15} color="#FFB800" />
          <Text style={styles.smileText}>{smiles}</Text>
        </View>

        <Pressable
          onPress={onPressBooster}
          style={({ pressed }) => [pressed && styles.pressed]}
          accessibilityLabel="双倍倍率开关"
        >
          <LinearGradient
            colors={boosterX2 ? ['#D946EF', '#9333EA'] : ['#FFFFFF', '#E5EBF5']}
            style={[styles.x2Btn, boosterX2 && styles.x2BtnActive]}
          >
            <Text style={[styles.x2Text, boosterX2 && styles.x2TextActive]}>
              {boosterX2 ? '×2' : '×1'}
            </Text>
          </LinearGradient>
        </Pressable>

        <Pressable
          onPress={onPressToggleSound}
          style={({ pressed }) => [styles.circleBtn, pressed && styles.pressed]}
          accessibilityLabel="音效开关"
        >
          <Ionicons
            name={soundEnabled ? 'volume-high' : 'volume-mute'}
            size={16}
            color="#FFFFFF"
          />
        </Pressable>

        <Pressable
          onPress={onPressSettings}
          style={({ pressed }) => [styles.circleBtn, pressed && styles.pressed]}
          accessibilityLabel="设置与商店"
        >
          <Ionicons name="settings" size={16} color="#FFFFFF" />
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 8,
    paddingTop: 4,
    paddingBottom: 2,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  avatarWrap: {
    position: 'relative',
    width: 48,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarFrame: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 2.5,
    borderColor: '#FFFFFF',
    backgroundColor: '#DDF0FF',
    overflow: 'hidden',
    ...Platform.select({
      ios: { shadowColor: '#1E3A5F', shadowOpacity: 0.28, shadowRadius: 4, shadowOffset: { width: 0, height: 2 } },
      android: { elevation: 4 },
      web: { boxShadow: '0 2px 6px rgba(30,58,95,0.28)' },
    }),
  },
  avatarImg: {
    width: '100%',
    height: '100%',
  },
  levelBadge: {
    position: 'absolute',
    left: -3,
    bottom: -2,
    backgroundColor: '#22C55E',
    borderColor: '#FFFFFF',
    borderWidth: 1.5,
    borderRadius: 9,
    minWidth: 20,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  levelText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '900',
  },
  xpTrack: {
    position: 'absolute',
    bottom: -5,
    right: 0,
    width: 28,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.75)',
    overflow: 'hidden',
  },
  xpFill: {
    height: '100%',
    backgroundColor: '#FACC15',
  },
  pillsRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    gap: 5,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.94)',
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#FFF3D1',
    paddingHorizontal: 6,
    paddingVertical: 3,
    minHeight: 30,
    gap: 4,
    ...Platform.select({
      ios: { shadowColor: '#43301A', shadowOpacity: 0.2, shadowRadius: 3, shadowOffset: { width: 0, height: 2 } },
      android: { elevation: 3 },
      web: { boxShadow: '0 2px 4px rgba(67,48,26,0.2)' },
    }),
  },
  coinPill: {
    paddingRight: 10,
  },
  gemPill: {
    paddingRight: 4,
  },
  energyIconBadge: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#F59E0B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  currencyImg: {
    width: 20,
    height: 20,
  },
  pillCenter: {
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 26,
  },
  pillValue: {
    fontSize: 13,
    fontWeight: '900',
    color: '#4A2E14',
    lineHeight: 15,
  },
  timerText: {
    fontSize: 8.5,
    fontWeight: '800',
    color: '#D97706',
    lineHeight: 10,
  },
  plusBtn: {
    width: 17,
    height: 17,
    borderRadius: 8.5,
    backgroundColor: '#22C55E',
    borderWidth: 1,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  subRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 6,
    paddingTop: 1,
  },
  smilePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderRadius: 12,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderWidth: 1.5,
    borderColor: '#FDE68A',
  },
  smileText: {
    fontSize: 11,
    fontWeight: '900',
    color: '#5C3A16',
  },
  x2Btn: {
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderWidth: 1.8,
    borderColor: '#FFFFFF',
    ...Platform.select({
      ios: { shadowColor: '#581C87', shadowOpacity: 0.25, shadowRadius: 3, shadowOffset: { width: 0, height: 2 } },
      android: { elevation: 3 },
      web: { boxShadow: '0 2px 4px rgba(88,28,135,0.22)' },
    }),
  },
  x2BtnActive: {
    borderColor: '#FDE047',
  },
  x2Text: {
    fontSize: 12,
    fontWeight: '900',
    color: '#64748B',
  },
  x2TextActive: {
    color: '#FFFFFF',
  },
  circleBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(65, 92, 54, 0.72)',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.85)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    transform: [{ scale: 0.94 }],
    opacity: 0.92,
  },
});
