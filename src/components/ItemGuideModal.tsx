import React, { useEffect, useMemo, useState } from 'react';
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
import { ITEM_IMAGES } from '../game/assets';
import { ITEMS } from '../game/catalog';
import {
  countUnlockedItemsOnBoard,
  getChainItems,
  getGeneratorChainForItem,
} from '../game/engine';
import { BoardSlot } from '../game/types';

interface ItemGuideModalProps {
  visible: boolean;
  targetItemId: string | null;
  board: BoardSlot[];
  onCloseAndHighlight: (itemId: string) => void;
}

export const ItemGuideModal: React.FC<ItemGuideModalProps> = ({
  visible,
  targetItemId,
  board,
  onCloseAndHighlight,
}) => {
  const [focusedId, setFocusedId] = useState<string | null>(targetItemId);

  useEffect(() => {
    setFocusedId(targetItemId);
  }, [targetItemId, visible]);

  const counts = useMemo(() => countUnlockedItemsOnBoard(board), [board]);
  const chain = useMemo(
    () => (targetItemId ? getChainItems(targetItemId) : []),
    [targetItemId]
  );
  const sourceChain = useMemo(
    () => (targetItemId ? getGeneratorChainForItem(targetItemId) : []),
    [targetItemId]
  );
  const primaryGenId = sourceChain[0] ?? null;
  const generatorDef = primaryGenId ? ITEMS[primaryGenId] : null;
  const activeDef = (focusedId ? ITEMS[focusedId] : null) ?? (targetItemId ? ITEMS[targetItemId] : null);
  const targetDef = targetItemId ? ITEMS[targetItemId] : null;

  if (!targetItemId || !targetDef || !activeDef) {
    return null;
  }

  // Reveal levels up to max(target + 1, highest currently owned on board) like the screenshot
  const highestOwnedLevel = chain.reduce(
    (max, item) => ((counts[item.id] || 0) > 0 ? Math.max(max, item.level) : max),
    1
  );
  const revealUpToLevel = Math.max(targetDef.level + 1, highestOwnedLevel);

  const handleDismiss = () => onCloseAndHighlight(targetItemId);

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={handleDismiss}>
      <Pressable style={styles.backdrop} onPress={handleDismiss}>
        <Pressable style={styles.cardWrap} onPress={() => undefined}>
          {/* Festive Red Ribbon Header matching screenshot */}
          <View style={styles.headerRibbonWrap}>
            <LinearGradient colors={['#22C55E', '#15803D']} style={styles.headerOuter}>
              <LinearGradient colors={['#FB7185', '#DC2626']} style={styles.headerInner}>
                <Text style={styles.headerTitle} numberOfLines={1}>
                  {activeDef.name}
                </Text>
              </LinearGradient>
            </LinearGradient>
          </View>

          {/* Close X button at top-right */}
          <Pressable onPress={handleDismiss} style={styles.closeBtn} accessibilityLabel="关闭并高亮棋盘道具">
            <Ionicons name="close" size={20} color="#14532D" />
          </Pressable>

          {/* Cream Parchment Body */}
          <View style={styles.body}>
            <Text style={styles.levelHeader}>~ 等级 {activeDef.level} ~</Text>

            <ScrollView
              contentContainerStyle={styles.chainGrid}
              showsVerticalScrollIndicator={false}
            >
              {chain.map((item, idx) => {
                const count = counts[item.id] || 0;
                const revealed = item.level <= revealUpToLevel;
                const isTarget = item.id === activeDef.id;
                const hasNext = idx < chain.length - 1 && (idx + 1) % 4 !== 0;

                return (
                  <View key={item.id} style={styles.cellWrap}>
                    <Pressable
                      disabled={!revealed}
                      onPress={() => setFocusedId(item.id)}
                      style={[
                        styles.tile,
                        revealed ? styles.tileRevealed : styles.tileHidden,
                      ]}
                    >
                      {revealed ? (
                        <Image
                          source={ITEM_IMAGES[item.id]}
                          style={styles.tileImg}
                          resizeMode="contain"
                        />
                      ) : (
                        <Text style={styles.questionMark}>?</Text>
                      )}

                      {/* Cyan 4-corner bracket reticle matching screenshot */}
                      {isTarget && revealed ? (
                        <View style={styles.brackets} pointerEvents="none">
                          <View style={[styles.corner, styles.cTL]} />
                          <View style={[styles.corner, styles.cTR]} />
                          <View style={[styles.corner, styles.cBL]} />
                          <View style={[styles.corner, styles.cBR]} />
                        </View>
                      ) : null}

                      {/* Live green count badge on top-left when present on board */}
                      {count > 0 && revealed ? (
                        <View style={styles.countBadge}>
                          <Text style={styles.countText}>{count}</Text>
                        </View>
                      ) : null}
                    </Pressable>

                    {hasNext ? <View style={styles.arrowTip} /> : null}
                  </View>
                );
              })}
            </ScrollView>

            {/* Bottom Source Generator section supporting 2-stage chains (e.g. Tank -> Tray -> Seafood) */}
            {sourceChain.length > 0 && generatorDef ? (
              <View style={styles.sourceSection}>
                <View style={styles.sourceDivider}>
                  <View style={styles.divLine} />
                  <Text style={styles.sourceLabel}>产自：</Text>
                  <View style={styles.divLine} />
                </View>

                <View style={styles.sourceChainRow}>
                  {sourceChain.map((srcId, sIdx) => {
                    const sDef = ITEMS[srcId];
                    if (!sDef) return null;
                    return (
                      <React.Fragment key={srcId}>
                        <Pressable
                          onPress={handleDismiss}
                          style={({ pressed }) => [styles.genTile, pressed && styles.pressed]}
                        >
                          <Image
                            source={ITEM_IMAGES[srcId]}
                            style={styles.genImg}
                            resizeMode="contain"
                          />
                          {sDef.energyCost === 0 ? (
                            <View style={styles.genFreePill}>
                              <Text style={styles.genFreeText}>免</Text>
                            </View>
                          ) : (
                            <View style={styles.genBolt}>
                              <Ionicons name="flash" size={11} color="#FFFFFF" />
                            </View>
                          )}
                          <View style={styles.genExclaim}>
                            <Text style={styles.genExclaimText}>!</Text>
                          </View>
                        </Pressable>
                        {sIdx < sourceChain.length - 1 ? (
                          <Ionicons name="arrow-forward" size={20} color="#D4A359" />
                        ) : null}
                      </React.Fragment>
                    );
                  })}
                  {sourceChain.length > 1 ? (
                    <>
                      <Ionicons name="arrow-forward" size={20} color="#D4A359" />
                      <View style={styles.genTileTarget}>
                        <Image
                          source={ITEM_IMAGES[activeDef.id]}
                          style={styles.genImg}
                          resizeMode="contain"
                        />
                      </View>
                    </>
                  ) : null}
                </View>
                <Text style={styles.genHint} numberOfLines={1}>
                  关闭并高亮：{sourceChain.map((id) => ITEMS[id]?.name).filter(Boolean).join(' → ')}
                </Text>
              </View>
            ) : null}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.56)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  cardWrap: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#FFF7E4',
    borderRadius: 24,
    borderWidth: 5,
    borderColor: '#22C55E',
    paddingTop: 26,
    position: 'relative',
    ...Platform.select({
      ios: { shadowColor: '#0F172A', shadowOpacity: 0.35, shadowRadius: 12, shadowOffset: { width: 0, height: 6 } },
      android: { elevation: 10 },
      web: { boxShadow: '0 8px 24px rgba(15,23,42,0.34)' },
    }),
  },
  headerRibbonWrap: {
    position: 'absolute',
    top: -26,
    left: 24,
    right: 24,
    alignItems: 'center',
    zIndex: 5,
  },
  headerOuter: {
    width: '100%',
    borderRadius: 22,
    padding: 5,
    borderWidth: 2,
    borderColor: '#DCFCE7',
  },
  headerInner: {
    borderRadius: 16,
    paddingVertical: 8,
    paddingHorizontal: 16,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#FECACA',
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 19,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  closeBtn: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#86EFAC',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  body: {
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 16,
    alignItems: 'center',
  },
  levelHeader: {
    fontSize: 15,
    fontWeight: '900',
    color: '#C7A163',
    marginBottom: 12,
  },
  chainGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 4,
    paddingHorizontal: 2,
  },
  cellWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tile: {
    width: 66,
    height: 66,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  tileRevealed: {
    backgroundColor: '#91BCF2',
    borderWidth: 1.5,
    borderColor: '#D8EAFF',
  },
  tileHidden: {
    backgroundColor: '#E89D60',
    borderWidth: 1.5,
    borderColor: '#FDE0B8',
  },
  tileImg: {
    width: 54,
    height: 54,
  },
  questionMark: {
    color: '#FFFFFF',
    fontSize: 30,
    fontWeight: '900',
  },
  arrowTip: {
    position: 'absolute',
    right: -7,
    width: 0,
    height: 0,
    borderTopWidth: 5,
    borderBottomWidth: 5,
    borderLeftWidth: 7,
    borderTopColor: 'transparent',
    borderBottomColor: 'transparent',
    borderLeftColor: '#91BCF2',
    zIndex: 2,
  },
  brackets: {
    ...StyleSheet.absoluteFillObject,
  },
  corner: {
    position: 'absolute',
    width: 16,
    height: 16,
    borderColor: '#38BDF8',
  },
  cTL: {
    top: -3,
    left: -3,
    borderTopWidth: 4.5,
    borderLeftWidth: 4.5,
    borderTopLeftRadius: 8,
  },
  cTR: {
    top: -3,
    right: -3,
    borderTopWidth: 4.5,
    borderRightWidth: 4.5,
    borderTopRightRadius: 8,
  },
  cBL: {
    bottom: -3,
    left: -3,
    borderBottomWidth: 4.5,
    borderLeftWidth: 4.5,
    borderBottomLeftRadius: 8,
  },
  cBR: {
    bottom: -3,
    right: -3,
    borderBottomWidth: 4.5,
    borderRightWidth: 4.5,
    borderBottomRightRadius: 8,
  },
  countBadge: {
    position: 'absolute',
    top: -5,
    left: -5,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#22C55E',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  countText: {
    color: '#FFFFFF',
    fontSize: 10.5,
    fontWeight: '900',
  },
  sourceSection: {
    width: '100%',
    alignItems: 'center',
    marginTop: 14,
  },
  sourceDivider: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  divLine: {
    flex: 1,
    height: 1.5,
    backgroundColor: '#EAD6B3',
  },
  sourceLabel: {
    fontSize: 14,
    fontWeight: '900',
    color: '#B89154',
  },
  genTile: {
    width: 78,
    height: 78,
    borderRadius: 18,
    backgroundColor: '#6AD4E8',
    borderWidth: 2.5,
    borderColor: '#CFFAFE',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  genImg: {
    width: 64,
    height: 64,
  },
  genBolt: {
    position: 'absolute',
    right: 2,
    bottom: 2,
    width: 19,
    height: 19,
    borderRadius: 9.5,
    backgroundColor: '#F59E0B',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  genExclaim: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#2563EB',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  genExclaimText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '900',
  },
  sourceChainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  genTileTarget: {
    width: 72,
    height: 72,
    borderRadius: 18,
    backgroundColor: '#BAE6FD',
    borderWidth: 2,
    borderColor: '#E0F2FE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  genFreePill: {
    position: 'absolute',
    right: 2,
    bottom: 2,
    width: 19,
    height: 19,
    borderRadius: 9.5,
    backgroundColor: '#16A34A',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  genFreeText: {
    color: '#FFFFFF',
    fontSize: 9.5,
    fontWeight: '900',
  },
  genHint: {
    marginTop: 8,
    fontSize: 10.5,
    fontWeight: '700',
    color: '#A16207',
    textAlign: 'center',
  },
  pressed: {
    transform: [{ scale: 0.94 }],
  },
});
