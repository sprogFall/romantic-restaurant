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
  onInspectItem: (itemId: string) => void;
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
  onInspectItem,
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

      {/* Center: Compact single-height peach info pill aligned flush with side buttons */}
      <View style={styles.infoCard}>
        {selectedCell && def ? (
          <View style={styles.selectedRow}>
            <Pressable onPress={() => onInspectItem(selectedCell.itemId)} style={styles.thumbBtn}>
              <Image source={ITEM_IMAGES[selectedCell.itemId]} style={styles.infoThumb} resizeMode="contain" />
            </Pressable>
            <View style={styles.infoTextWrap}>
              <View style={styles.titleRow}>
                <Text style={styles.infoTitle} numberOfLines={1}>
                  {def.name}
                </Text>
                <View style={styles.lvPill}>
                  <Text style={styles.lvText}>Lv.{def.level}</Text>
                </View>
              </View>
              <Text style={styles.infoDesc} numberOfLines={1}>
                {selectedCell.locked
                  ? '尘网锁定：拖入相同物品解锁'
                  : def.isGenerator && isCooling
                  ? `充能中 · 剩余 ${remainSec}s`
                  : def.shortDesc}
              </Text>
            </View>
            {!selectedCell.locked ? (
              <View style={styles.actionsCol}>
                {def.collectType ? (
                  <Pressable style={[styles.actBtn, styles.collectBtn]} onPress={onCollect}>
                    <Text style={styles.actBtnText}>收+{def.collectAmount}</Text>
                  </Pressable>
                ) : def.isGenerator && isCooling ? (
                  <Pressable style={[styles.actBtn, styles.gemBtn]} onPress={onSpeedUp}>
                    <Text style={styles.actBtnText}>{speedupCost}💎</Text>
                  </Pressable>
                ) : !def.isGenerator && def.sellValue > 0 ? (
                  <Pressable style={[styles.actBtn, styles.sellBtn]} onPress={onSell}>
                    <Text style={styles.actBtnText}>卖+{def.sellValue}</Text>
                  </Pressable>
                ) : null}
                <Pressable style={[styles.actBtn, styles.stashBtn]} onPress={onStash}>
                  <Text style={styles.actBtnText}>存入</Text>
                </Pressable>
              </View>
            ) : null}
          </View>
        ) : (
          <View style={styles.emptyInfo}>
            <Text style={styles.emptyInfoText} numberOfLines={1}>
              点击棋子查看详情，拖动相同物品合成
            </Text>
          </View>
        )}
      </View>

      {/* Right: Renovation drill button */}
      <Pressable
        onPress={onOpenRenovation}
        style={({ pressed }) => [styles.sideBtn, pressed && styles.pressed]}
        accessibilityLabel="餐厅装修"
      >
        <Image source={UI_IMAGES.renovate} style={styles.sideIcon} resizeMode="contain" />
        {canAffordRenovation ? (
          <View style={styles.renovateDot}>
            <Ionicons name="sparkles" size={10} color="#FFFFFF" />
          </View>
        ) : null}
      </Pressable>
    </View>
  );
};

const BAR_HEIGHT = 56;

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 6,
    paddingTop: 3,
    paddingBottom: 4,
    gap: 6,
  },
  sideBtn: {
    width: BAR_HEIGHT,
    height: BAR_HEIGHT,
    borderRadius: 15,
    backgroundColor: 'rgba(255,255,255,0.38)',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  sideIcon: {
    width: 48,
    height: 48,
  },
  countBadge: {
    position: 'absolute',
    bottom: -2,
    backgroundColor: '#0284C7',
    borderColor: '#FFFFFF',
    borderWidth: 1.5,
    borderRadius: 8,
    paddingHorizontal: 4,
    paddingVertical: 0.5,
  },
  countBadgeText: {
    color: '#FFFFFF',
    fontSize: 8.5,
    fontWeight: '900',
  },
  renovateDot: {
    position: 'absolute',
    top: -1,
    right: -1,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#EF4444',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoCard: {
    flex: 1,
    height: BAR_HEIGHT,
    borderRadius: 15,
    backgroundColor: '#FBC99A',
    borderWidth: 2,
    borderColor: '#FFE8CE',
    paddingHorizontal: 8,
    justifyContent: 'center',
    ...Platform.select({
      ios: { shadowColor: '#7C4210', shadowOpacity: 0.2, shadowRadius: 3, shadowOffset: { width: 0, height: 1 } },
      android: { elevation: 3 },
      web: { boxShadow: '0 2px 5px rgba(124,66,16,0.2)' },
    }),
  },
  emptyInfo: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyInfoText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#6A3B14',
    textAlign: 'center',
  },
  selectedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  thumbBtn: {
    borderRadius: 10,
  },
  infoThumb: {
    width: 38,
    height: 38,
  },
  infoTextWrap: {
    flex: 1,
    justifyContent: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  infoTitle: {
    fontSize: 12.5,
    fontWeight: '900',
    color: '#4F280A',
    flexShrink: 1,
  },
  lvPill: {
    backgroundColor: 'rgba(255,255,255,0.78)',
    borderRadius: 5,
    paddingHorizontal: 4,
    paddingVertical: 0.5,
  },
  lvText: {
    fontSize: 9,
    fontWeight: '900',
    color: '#92400E',
  },
  infoDesc: {
    fontSize: 10,
    fontWeight: '600',
    color: '#783E13',
    marginTop: 2,
  },
  actionsCol: {
    gap: 3,
    justifyContent: 'center',
  },
  actBtn: {
    borderRadius: 7,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    minWidth: 42,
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
    fontSize: 9.5,
    fontWeight: '900',
  },
  pressed: {
    transform: [{ scale: 0.94 }],
  },
});
