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
import { ITEM_IMAGES, UI_IMAGES } from '../game/assets';
import { ITEMS } from '../game/catalog';
import { getSpeedupGemCost } from '../game/engine';
import { BoardCell } from '../game/types';

interface BottomBarProps {
  selectedCell: BoardCell | null;
  storageCount: number;
  storageCapacity: number;
  canAffordRenovation: boolean;
  onOpenStorage: () => void;
  onOpenRenovation: () => void;
  onSell: () => void;
  onCollect: () => void;
  onStash: () => void;
  onSpeedUp: () => void;
}

export const BottomBar: React.FC<BottomBarProps> = ({
  selectedCell,
  storageCount,
  storageCapacity,
  canAffordRenovation,
  onOpenStorage,
  onOpenRenovation,
  onSell,
  onCollect,
  onStash,
  onSpeedUp,
}) => {
  const def = selectedCell ? ITEMS[selectedCell.itemId] : null;
  const now = Date.now();
  const isCooling = Boolean(selectedCell?.cooldownUntil && now < selectedCell.cooldownUntil);
  const remainSec = isCooling && selectedCell?.cooldownUntil
    ? Math.max(1, Math.ceil((selectedCell.cooldownUntil - now) / 1000))
    : 0;
  const speedupCost = isCooling ? getSpeedupGemCost(remainSec) : 0;

  return (
    <View style={styles.container}>
      {/* Left: Storage mini-fridge button */}
      <Pressable
        onPress={onOpenStorage}
        style={({ pressed }) => [styles.sideBtn, pressed && styles.pressed]}
        accessibilityLabel="打开储物箱"
      >
        <Image source={UI_IMAGES.storage} style={styles.sideIcon} resizeMode="contain" />
        <View style={styles.countBadge}>
          <Text style={styles.countBadgeText}>
            {storageCount}/{storageCapacity}
          </Text>
        </View>
      </Pressable>

      {/* Center: Warm peach info bar (faithful to screenshot!) */}
      <View style={styles.infoCard}>
        {selectedCell && def ? (
          <View style={styles.selectedRow}>
            <Image source={ITEM_IMAGES[selectedCell.itemId]} style={styles.infoThumb} resizeMode="contain" />
            <View style={styles.infoTextWrap}>
              <View style={styles.titleRow}>
                <Text style={styles.infoTitle} numberOfLines={1}>
                  {def.name}
                </Text>
                <View style={styles.lvPill}>
                  <Text style={styles.lvText}>Lv.{def.level}</Text>
                </View>
              </View>
              <Text style={styles.infoDesc} numberOfLines={2}>
                {selectedCell.locked
                  ? '被尘网覆盖：拖入相同物品即可解锁并合成！'
                  : def.isGenerator && isCooling
                  ? `充能中，剩余 ${remainSec} 秒`
                  : def.shortDesc}
              </Text>
              {!selectedCell.locked ? (
                <View style={styles.actionsRow}>
                  {def.collectType ? (
                    <Pressable style={[styles.actBtn, styles.collectBtn]} onPress={onCollect}>
                      <Text style={styles.actBtnText}>收取 +{def.collectAmount}</Text>
                    </Pressable>
                  ) : null}
                  {def.isGenerator && isCooling ? (
                    <Pressable style={[styles.actBtn, styles.gemBtn]} onPress={onSpeedUp}>
                      <Text style={styles.actBtnText}>加速 {speedupCost}💎</Text>
                    </Pressable>
                  ) : null}
                  {!def.isGenerator && def.sellValue > 0 ? (
                    <Pressable style={[styles.actBtn, styles.sellBtn]} onPress={onSell}>
                      <Text style={styles.actBtnText}>出售 +{def.sellValue}</Text>
                    </Pressable>
                  ) : null}
                  <Pressable style={[styles.actBtn, styles.stashBtn]} onPress={onStash}>
                    <Text style={styles.actBtnText}>存入</Text>
                  </Pressable>
                </View>
              ) : null}
            </View>
          </View>
        ) : (
          <View style={styles.emptyInfo}>
            <Text style={styles.emptyInfoText}>点击棋子查看详情，拖动相同物品即可合并升级</Text>
          </View>
        )}
      </View>

      {/* Right: Renovation hammer/drill button */}
      <Pressable
        onPress={onOpenRenovation}
        style={({ pressed }) => [styles.sideBtn, pressed && styles.pressed]}
        accessibilityLabel="餐厅装修"
      >
        <Image source={UI_IMAGES.renovate} style={styles.sideIcon} resizeMode="contain" />
        {canAffordRenovation ? (
          <View style={styles.renovateDot}>
            <Ionicons name="sparkles" size={11} color="#FFFFFF" />
          </View>
        ) : null}
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    paddingTop: 6,
    paddingBottom: 6,
    gap: 8,
  },
  sideBtn: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  sideIcon: {
    width: 52,
    height: 52,
  },
  countBadge: {
    position: 'absolute',
    bottom: -2,
    backgroundColor: '#0284C7',
    borderColor: '#FFFFFF',
    borderWidth: 1.5,
    borderRadius: 9,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  countBadgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '900',
  },
  renovateDot: {
    position: 'absolute',
    top: -1,
    right: -1,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#EF4444',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoCard: {
    flex: 1,
    minHeight: 68,
    borderRadius: 16,
    backgroundColor: '#FBC99A',
    borderWidth: 2,
    borderColor: '#FFE8CE',
    paddingHorizontal: 10,
    paddingVertical: 6,
    justifyContent: 'center',
    ...Platform.select({
      ios: { shadowColor: '#7C4210', shadowOpacity: 0.22, shadowRadius: 4, shadowOffset: { width: 0, height: 2 } },
      android: { elevation: 3 },
      web: { boxShadow: '0 2px 6px rgba(124,66,16,0.22)' },
    }),
  },
  emptyInfo: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
  },
  emptyInfoText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#6A3B14',
    textAlign: 'center',
  },
  selectedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  infoThumb: {
    width: 42,
    height: 42,
  },
  infoTextWrap: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  infoTitle: {
    fontSize: 13,
    fontWeight: '900',
    color: '#4F280A',
  },
  lvPill: {
    backgroundColor: 'rgba(255,255,255,0.72)',
    borderRadius: 6,
    paddingHorizontal: 5,
    paddingVertical: 0.5,
  },
  lvText: {
    fontSize: 9.5,
    fontWeight: '900',
    color: '#92400E',
  },
  infoDesc: {
    fontSize: 10.5,
    fontWeight: '600',
    color: '#783E13',
    marginTop: 1,
    lineHeight: 13.5,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
    flexWrap: 'wrap',
  },
  actBtn: {
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  collectBtn: {
    backgroundColor: '#16A34A',
  },
  sellBtn: {
    backgroundColor: '#EA580C',
  },
  gemBtn: {
    backgroundColor: '#DB2777',
  },
  stashBtn: {
    backgroundColor: '#0284C7',
  },
  actBtnText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '900',
  },
  pressed: {
    transform: [{ scale: 0.94 }],
  },
});
