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
import { UI_IMAGES } from '../game/assets';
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
      {/* Left: Standalone 3D mini-fridge button matching reference */}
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

      {/* Center: Crisp white Gossip-Harbor info card with overlapping sky-blue title tab + i icon */}
      <View style={styles.infoWrap}>
        {selectedCell && def ? (
          <>
            <Pressable
              onPress={() => onInspectItem(selectedCell.itemId)}
              style={({ pressed }) => [styles.blueTab, pressed && styles.pressed]}
              accessibilityLabel={`查看${def.name}详情`}
            >
              <Text style={styles.blueTabText} numberOfLines={1}>
                {def.name} (等级 {def.level})
              </Text>
              <View style={styles.infoBadge}>
                <Text style={styles.infoBadgeText}>i</Text>
              </View>
            </Pressable>

            <View style={styles.whiteCard}>
              <Text style={styles.infoDesc} numberOfLines={2}>
                {selectedCell.locked
                  ? '蛛网锁定：拖动相同棋子合并解锁。'
                  : def.isGenerator && isCooling
                  ? `冷却充能中，剩余 ${remainSec} 秒，可使用宝石加速。`
                  : def.shortDesc}
              </Text>

              {!selectedCell.locked ? (
                <View style={styles.actionsRow}>
                  {def.collectType ? (
                    <Pressable onPress={onCollect} style={({ pressed }) => [pressed && styles.pressed]}>
                      <LinearGradient colors={['#4ADE80', '#16A34A']} style={[styles.actionBtn, styles.collectBtn]}>
                        <Ionicons name="sparkles" size={14} color="#FFFFFF" />
                        <Text style={styles.actionText}>+{def.collectAmount}</Text>
                      </LinearGradient>
                    </Pressable>
                  ) : def.isGenerator && isCooling ? (
                    <Pressable onPress={onSpeedUp} style={({ pressed }) => [pressed && styles.pressed]}>
                      <LinearGradient colors={['#F472B6', '#DB2777']} style={[styles.actionBtn, styles.gemBtn]}>
                        <Ionicons name="flash" size={14} color="#FEF08A" />
                        <Text style={styles.actionText}>{speedupCost}</Text>
                      </LinearGradient>
                    </Pressable>
                  ) : !def.isGenerator && def.sellValue > 0 ? (
                    <Pressable
                      onPress={onSell}
                      style={({ pressed }) => [pressed && styles.pressed]}
                      accessibilityLabel="出售物品"
                    >
                      <LinearGradient colors={['#FB7185', '#DC2626']} style={[styles.actionBtn, styles.trashBtn]}>
                        <Ionicons name="trash" size={16} color="#FFFFFF" />
                        <Text style={styles.tinyCoin}>+{def.sellValue}</Text>
                      </LinearGradient>
                    </Pressable>
                  ) : null}

                  <Pressable
                    onPress={onStash}
                    style={({ pressed }) => [pressed && styles.pressed]}
                    accessibilityLabel="存入冰箱"
                  >
                    <LinearGradient colors={['#38BDF8', '#0284C7']} style={[styles.actionBtn, styles.stashBtn]}>
                      <Ionicons name="cube" size={15} color="#FFFFFF" />
                    </LinearGradient>
                  </Pressable>
                </View>
              ) : null}
            </View>
          </>
        ) : (
          <View style={[styles.whiteCard, styles.emptyCard]}>
            <Text style={styles.emptyInfoText} numberOfLines={1}>
              点击棋子以在此处阅读其详细信息。
            </Text>
          </View>
        )}
      </View>

      {/* Right: Standalone 3D yellow power drill button matching reference */}
      <Pressable
        onPress={onOpenRenovation}
        style={({ pressed }) => [styles.sideBtn, pressed && styles.pressed]}
        accessibilityLabel="餐厅装修"
      >
        <View style={[styles.drillHalo, canAffordRenovation && styles.drillHaloReady]} />
        <Image source={UI_IMAGES.renovate} style={styles.sideIcon} resizeMode="contain" />
        {canAffordRenovation ? (
          <View style={styles.renovateDot}>
            <Ionicons name="checkmark" size={11} color="#FFFFFF" />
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
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: 6,
    paddingTop: 6,
    paddingBottom: 5,
    gap: 6,
  },
  sideBtn: {
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  sideIcon: {
    width: 54,
    height: 54,
  },
  drillHalo: {
    position: 'absolute',
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: 'rgba(34, 197, 94, 0.25)',
  },
  drillHaloReady: {
    backgroundColor: 'rgba(34, 197, 94, 0.5)',
    borderWidth: 2,
    borderColor: '#86EFAC',
  },
  countBadge: {
    position: 'absolute',
    bottom: -1,
    backgroundColor: '#0284C7',
    borderColor: '#FFFFFF',
    borderWidth: 1.5,
    borderRadius: 8,
    paddingHorizontal: 5,
    paddingVertical: 0.5,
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
    width: 19,
    height: 19,
    borderRadius: 9.5,
    backgroundColor: '#22C55E',
    borderWidth: 1.6,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoWrap: {
    flex: 1,
    position: 'relative',
    paddingTop: 8,
  },
  blueTab: {
    position: 'absolute',
    top: -5,
    left: 2,
    zIndex: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#509BF5',
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
    borderBottomRightRadius: 8,
    paddingHorizontal: 9,
    paddingVertical: 2.5,
    borderWidth: 1.5,
    borderColor: '#BAE6FD',
    maxWidth: '88%',
    ...Platform.select({
      ios: { shadowColor: '#1D4ED8', shadowOpacity: 0.25, shadowRadius: 2, shadowOffset: { width: 0, height: 1 } },
      android: { elevation: 3 },
      web: { boxShadow: '0 2px 4px rgba(29,78,216,0.25)' },
    }),
  },
  blueTabText: {
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '900',
    flexShrink: 1,
  },
  infoBadge: {
    width: 16,
    height: 16,
    borderRadius: 5,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '6deg' }],
  },
  infoBadgeText: {
    color: '#2563EB',
    fontSize: 11,
    fontWeight: '900',
    fontStyle: 'italic',
  },
  whiteCard: {
    height: BAR_HEIGHT - 2,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    borderWidth: 2,
    borderColor: '#E2E8F0',
    borderBottomWidth: 3.5,
    borderBottomColor: '#CBD5E1',
    paddingLeft: 10,
    paddingRight: 7,
    paddingTop: 8,
    paddingBottom: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    ...Platform.select({
      ios: { shadowColor: '#1E293B', shadowOpacity: 0.2, shadowRadius: 4, shadowOffset: { width: 0, height: 2 } },
      android: { elevation: 3 },
      web: { boxShadow: '0 2px 6px rgba(30,41,59,0.2)' },
    }),
  },
  emptyCard: {
    paddingTop: 4,
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.88)',
  },
  emptyInfoText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#64748B',
    textAlign: 'center',
  },
  infoDesc: {
    flex: 1,
    fontSize: 11,
    fontWeight: '700',
    color: '#334155',
    lineHeight: 14.5,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  actionBtn: {
    height: 36,
    minWidth: 36,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    borderBottomWidth: 3.5,
    paddingHorizontal: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  trashBtn: {
    borderBottomColor: '#991B1B',
    flexDirection: 'column',
    paddingVertical: 1,
  },
  stashBtn: {
    borderBottomColor: '#0369A1',
  },
  collectBtn: {
    borderBottomColor: '#15803D',
    flexDirection: 'row',
    gap: 2,
  },
  gemBtn: {
    borderBottomColor: '#9D174D',
    flexDirection: 'row',
    gap: 2,
  },
  actionText: {
    color: '#FFFFFF',
    fontSize: 10.5,
    fontWeight: '900',
  },
  tinyCoin: {
    color: '#FEF08A',
    fontSize: 8.5,
    fontWeight: '900',
    lineHeight: 9,
  },
  pressed: {
    transform: [{ scale: 0.94 }],
  },
});
