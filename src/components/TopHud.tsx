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
      {/* Top Row: Avatar + 3 Protruding-Icon Currency Pills + Right Utility Controls */}
      <View style={styles.topRow}>
        {/* Left: Owner avatar & Level circle badge matching reference */}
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

        {/* Center: 3 Chunky White Currency Pills with protruding left icons */}
        <View style={styles.pillsRow}>
          {/* Energy Pill */}
          <Pressable
            onPress={onPressEnergyPlus}
            style={({ pressed }) => [styles.pillWrap, pressed && styles.pressed]}
            accessibilityLabel="体力"
          >
            <View style={styles.pillBody}>
              <Text style={styles.pillValue}>{energy}</Text>
              {energy < maxEnergy && nextEnergySeconds > 0 ? (
                <Text style={styles.timerText}>{formatCountdown(nextEnergySeconds)}</Text>
              ) : null}
            </View>
            <View style={styles.protrudeLeft}>
              <LinearGradient colors={['#FEF08A', '#F59E0B']} style={styles.energyOrb}>
                <Ionicons name="flash" size={16} color="#FFFFFF" />
              </LinearGradient>
              <View style={styles.miniPlus}>
                <Ionicons name="add" size={10} color="#FFFFFF" />
              </View>
            </View>
          </Pressable>

          {/* Coins Pill */}
          <View style={styles.pillWrap}>
            <View style={[styles.pillBody, styles.coinBody]}>
              <Text style={styles.pillValue}>{coins}</Text>
            </View>
            <View style={styles.protrudeLeft}>
              <Image source={UI_IMAGES.coin} style={styles.protrudeImg} resizeMode="contain" />
            </View>
          </View>

          {/* Gems Pill */}
          <Pressable
            onPress={onPressEnergyPlus}
            style={({ pressed }) => [styles.pillWrap, pressed && styles.pressed]}
            accessibilityLabel="宝石"
          >
            <View style={styles.pillBody}>
              <Text style={styles.pillValue}>{gems}</Text>
            </View>
            <View style={styles.protrudeLeft}>
              <Image source={UI_IMAGES.gem} style={styles.protrudeImg} resizeMode="contain" />
              <View style={styles.miniPlus}>
                <Ionicons name="add" size={10} color="#FFFFFF" />
              </View>
            </View>
          </Pressable>
        </View>

        {/* Top-Right: Sound & Settings glossy olive-tinted circle buttons */}
        <View style={styles.rightBtns}>
          <Pressable
            onPress={onPressToggleSound}
            style={({ pressed }) => [styles.circleBtn, pressed && styles.pressed]}
            accessibilityLabel="音效开关"
          >
            <Ionicons
              name={soundEnabled ? 'volume-high' : 'volume-mute'}
              size={15}
              color="#FFFFFF"
            />
          </Pressable>
          <Pressable
            onPress={onPressSettings}
            style={({ pressed }) => [styles.circleBtn, pressed && styles.pressed]}
            accessibilityLabel="设置与商店"
          >
            <Ionicons name="settings" size={15} color="#FFFFFF" />
          </Pressable>
        </View>
      </View>

      {/* Compact Right-Aligned Floating Action Cluster (Smiles + Crowned x2 + Shop Cart) */}
      <View style={styles.subRow}>
        <View style={styles.smileRingWrap}>
          <LinearGradient colors={['#FDE047', '#F59E0B']} style={styles.smileCircle}>
            <Ionicons name="happy" size={16} color="#FFFFFF" />
          </LinearGradient>
          <View style={styles.smileBadge}>
            <Text style={styles.smileBadgeText}>{smiles}</Text>
          </View>
        </View>

        <Pressable
          onPress={onPressBooster}
          style={({ pressed }) => [styles.x2Wrap, pressed && styles.pressed]}
          accessibilityLabel="双倍倍率开关"
        >
          <LinearGradient
            colors={boosterX2 ? ['#E879F9', '#9333EA'] : ['#A855F7', '#6B21A8']}
            style={[styles.x2Circle, boosterX2 && styles.x2CircleActive]}
          >
            <Text style={styles.x2Text}>{boosterX2 ? 'x2' : 'x1'}</Text>
          </LinearGradient>
          <View style={styles.crownPin}>
            <Ionicons name="trophy" size={10} color="#FDE047" />
          </View>
        </Pressable>

        <Pressable
          onPress={onPressSettings}
          style={({ pressed }) => [styles.cartBtn, pressed && styles.pressed]}
          accessibilityLabel="商店补给"
        >
          <Ionicons name="cart" size={18} color="#FFFFFF" />
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 6,
    paddingTop: 3,
    paddingBottom: 0,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 5,
  },
  avatarWrap: {
    position: 'relative',
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarFrame: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 2.2,
    borderColor: '#FFFFFF',
    backgroundColor: '#CFE8FF',
    overflow: 'hidden',
    ...Platform.select({
      ios: { shadowColor: '#1E3A5F', shadowOpacity: 0.28, shadowRadius: 3, shadowOffset: { width: 0, height: 1 } },
      android: { elevation: 3 },
      web: { boxShadow: '0 2px 5px rgba(30,58,95,0.26)' },
    }),
  },
  avatarImg: {
    width: '100%',
    height: '100%',
  },
  levelBadge: {
    position: 'absolute',
    left: -3,
    bottom: -1,
    backgroundColor: '#16A34A',
    borderColor: '#FFFFFF',
    borderWidth: 1.6,
    borderRadius: 9,
    minWidth: 19,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  levelText: {
    color: '#FFFFFF',
    fontSize: 9.5,
    fontWeight: '900',
  },
  xpTrack: {
    position: 'absolute',
    bottom: -3,
    right: 0,
    width: 24,
    height: 3.5,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.8)',
    overflow: 'hidden',
  },
  xpFill: {
    height: '100%',
    backgroundColor: '#4ADE80',
  },
  pillsRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    gap: 8,
    paddingLeft: 4,
  },
  pillWrap: {
    position: 'relative',
    paddingLeft: 10,
    justifyContent: 'center',
  },
  pillBody: {
    minWidth: 50,
    height: 27,
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    borderRadius: 13.5,
    borderWidth: 1.8,
    borderColor: '#E5E7EB',
    borderBottomWidth: 3,
    borderBottomColor: '#CBD5E1',
    paddingLeft: 18,
    paddingRight: 8,
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      ios: { shadowColor: '#334155', shadowOpacity: 0.2, shadowRadius: 2, shadowOffset: { width: 0, height: 1 } },
      android: { elevation: 2 },
      web: { boxShadow: '0 2px 4px rgba(51,65,85,0.2)' },
    }),
  },
  coinBody: {
    minWidth: 56,
  },
  pillValue: {
    fontSize: 13,
    fontWeight: '900',
    color: '#3B2F2F',
    lineHeight: 14,
  },
  timerText: {
    fontSize: 8,
    fontWeight: '900',
    color: '#EA580C',
    lineHeight: 9,
  },
  protrudeLeft: {
    position: 'absolute',
    left: 0,
    width: 26,
    height: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  energyOrb: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  protrudeImg: {
    width: 26,
    height: 26,
  },
  miniPlus: {
    position: 'absolute',
    left: -3,
    bottom: -2,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#22C55E',
    borderWidth: 1.4,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rightBtns: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  circleBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(72, 96, 52, 0.72)',
    borderWidth: 1.6,
    borderColor: 'rgba(255,255,255,0.88)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  subRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 8,
    marginTop: 2,
    marginBottom: 1,
    paddingRight: 2,
    zIndex: 5,
  },
  smileRingWrap: {
    position: 'relative',
    alignItems: 'center',
  },
  smileCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      ios: { shadowColor: '#78350F', shadowOpacity: 0.28, shadowRadius: 2, shadowOffset: { width: 0, height: 1 } },
      android: { elevation: 3 },
      web: { boxShadow: '0 2px 4px rgba(120,53,15,0.28)' },
    }),
  },
  smileBadge: {
    position: 'absolute',
    bottom: -5,
    backgroundColor: '#7C2D12',
    borderRadius: 7,
    paddingHorizontal: 5,
    paddingVertical: 0.5,
    borderWidth: 1,
    borderColor: '#FEF08A',
  },
  smileBadgeText: {
    color: '#FEF08A',
    fontSize: 8.5,
    fontWeight: '900',
  },
  x2Wrap: {
    position: 'relative',
  },
  x2Circle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 2.2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      ios: { shadowColor: '#581C87', shadowOpacity: 0.35, shadowRadius: 3, shadowOffset: { width: 0, height: 2 } },
      android: { elevation: 4 },
      web: { boxShadow: '0 2px 6px rgba(88,28,135,0.35)' },
    }),
  },
  x2CircleActive: {
    borderColor: '#FDE047',
  },
  x2Text: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '900',
  },
  crownPin: {
    position: 'absolute',
    top: -6,
    right: -4,
    width: 15,
    height: 15,
    borderRadius: 7.5,
    backgroundColor: '#EA580C',
    borderWidth: 1.2,
    borderColor: '#FEF08A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cartBtn: {
    width: 32,
    height: 30,
    borderRadius: 11,
    backgroundColor: '#22C55E',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    borderBottomWidth: 3.5,
    borderBottomColor: '#15803D',
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      ios: { shadowColor: '#14532D', shadowOpacity: 0.3, shadowRadius: 3, shadowOffset: { width: 0, height: 2 } },
      android: { elevation: 3 },
      web: { boxShadow: '0 2px 5px rgba(20,83,45,0.3)' },
    }),
  },
  pressed: {
    transform: [{ scale: 0.94 }],
    opacity: 0.92,
  },
});
