import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Image, Platform, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { ITEM_IMAGES } from '../game/assets';
import { BOARD_COLS, BOARD_ROWS, ITEMS } from '../game/catalog';
import {
  findMergeablePair,
  getOrderMatchedIndices,
  indexToCoord,
} from '../game/engine';
import { BoardCell, BoardSlot, CustomerOrder } from '../game/types';
import { SpawnMeteor, SpawnMeteorOverlay } from './SpawnMeteorOverlay';

interface MergeBoardProps {
  board: BoardSlot[];
  orders: CustomerOrder[];
  selectedIndex: number | null;
  guideHighlightIndices?: Set<number>;
  boosterX2: boolean;
  boardWidth: number;
  boardHeight?: number;
  lastEventId?: string;
  lastEventKind?: string;
  lastEventIndex?: number;
  lastEventFromIndex?: number;
  lastEventItemId?: string;
  onTapCell: (index: number) => void;
  onDropCell: (fromIndex: number, toIndex: number) => void;
}

/**
 * Animated 4-corner breathing selection brackets matching classic merge games.
 * Snaps inward on selection, then gently breathes on the UI thread.
 */
const SelectionBrackets: React.FC<{ width: number; height: number }> = React.memo(({ width, height }) => {
  const bracketScale = useSharedValue(1.24);
  const glowOpacity = useSharedValue(0.32);

  useEffect(() => {
    bracketScale.value = withSequence(
      withTiming(0.95, { duration: 120, easing: Easing.out(Easing.cubic) }),
      withRepeat(
        withSequence(
          withTiming(1.04, { duration: 650, easing: Easing.inOut(Easing.ease) }),
          withTiming(0.93, { duration: 650, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        true
      )
    );
    glowOpacity.value = withRepeat(
      withSequence(
        withTiming(0.62, { duration: 650, easing: Easing.inOut(Easing.ease) }),
        withTiming(0.24, { duration: 650, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );
  }, [bracketScale, glowOpacity]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: bracketScale.value }],
  }));

  const glowStyle = useAnimatedStyle(() => ({
    opacity: glowOpacity.value,
  }));

  const arm = Math.max(10, Math.round(Math.min(width, height) * 0.25));
  const thickness = 3.5;

  return (
    <View style={styles.bracketContainer} pointerEvents="none">
      <Animated.View style={[styles.selectionGlow, glowStyle]} />
      <Animated.View style={[StyleSheet.absoluteFillObject, animStyle]}>
        {/* Top-left corner */}
        <View style={[styles.corner, styles.cornerTL, { width: arm, height: arm, borderTopWidth: thickness, borderLeftWidth: thickness }]} />
        {/* Top-right corner */}
        <View style={[styles.corner, styles.cornerTR, { width: arm, height: arm, borderTopWidth: thickness, borderRightWidth: thickness }]} />
        {/* Bottom-left corner */}
        <View style={[styles.corner, styles.cornerBL, { width: arm, height: arm, borderBottomWidth: thickness, borderLeftWidth: thickness }]} />
        {/* Bottom-right corner */}
        <View style={[styles.corner, styles.cornerBR, { width: arm, height: arm, borderBottomWidth: thickness, borderRightWidth: thickness }]} />
      </Animated.View>
    </View>
  );
});

const BoardTileContent: React.FC<{
  cell: BoardCell;
  cellW: number;
  cellH: number;
  boosterX2: boolean;
  isMatchedByOrder: boolean;
  isHinted: boolean;
  isSelected: boolean;
  hiddenForFlight?: boolean;
  pulseKey?: string;
  nowMs: number;
}> = React.memo(({ cell, cellW, cellH, boosterX2, isMatchedByOrder, isHinted, isSelected, hiddenForFlight, pulseKey, nowMs }) => {
  const def = ITEMS[cell.itemId];
  const scale = useSharedValue(1);
  const prevHiddenRef = useRef(Boolean(hiddenForFlight));
  const iconSize = Math.min(cellW, cellH) * 0.9;

  useEffect(() => {
    if (isSelected) {
      scale.value = withSequence(
        withTiming(0.92, { duration: 60 }),
        withSpring(1.11, { damping: 9, stiffness: 280 }),
        withSpring(1.04, { damping: 14, stiffness: 220 })
      );
    } else {
      scale.value = withSpring(1, { damping: 15, stiffness: 240 });
    }
  }, [isSelected, scale]);

  useEffect(() => {
    if (pulseKey) {
      scale.value = withSequence(
        withTiming(0.72, { duration: 45 }),
        withSpring(1.16, { damping: 8, stiffness: 260 }),
        withSpring(1, { damping: 12, stiffness: 220 })
      );
    }
  }, [pulseKey, scale]);

  useEffect(() => {
    const wasHidden = prevHiddenRef.current;
    prevHiddenRef.current = Boolean(hiddenForFlight);
    if (wasHidden && !hiddenForFlight) {
      scale.value = withSequence(
        withTiming(0.55, { duration: 10 }),
        withSpring(1.22, { damping: 8, stiffness: 280 }),
        withSpring(1, { damping: 12, stiffness: 220 })
      );
      return;
    }
    if (!hiddenForFlight && cell.spawnedAt && Date.now() - cell.spawnedAt < 350) {
      scale.value = withSequence(
        withTiming(0.55, { duration: 10 }),
        withSpring(1.12, { damping: 9, stiffness: 240 }),
        withSpring(1, { damping: 14, stiffness: 220 })
      );
    }
  }, [cell.spawnedAt, hiddenForFlight, scale]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const isCooling = Boolean(cell.cooldownUntil && nowMs < cell.cooldownUntil);
  const remainSec = isCooling && cell.cooldownUntil
    ? Math.max(1, Math.ceil((cell.cooldownUntil - nowMs) / 1000))
    : 0;
  const isMaxLevel =
    Boolean(def?.maxLevel && def.level >= def.maxLevel && !def.isGenerator && def.category !== 'coin' && def.category !== 'gem');

  return (
    <Animated.View
      style={[
        styles.tileInner,
        { width: cellW, height: cellH },
        hiddenForFlight && styles.hiddenTile,
        animStyle,
      ]}
    >
      {isHinted && !cell.locked ? <View style={styles.hintGlow} /> : null}
      <Image
        source={ITEM_IMAGES[cell.itemId]}
        style={[
          { width: iconSize, height: iconSize },
          cell.locked && styles.lockedImg,
        ]}
        resizeMode="contain"
      />

      {/* Dusty cobweb overlay for locked items */}
      {cell.locked ? (
        <View style={styles.cobwebOverlay} pointerEvents="none">
          <View style={styles.cobwebLineA} />
          <View style={styles.cobwebLineB} />
          <View style={styles.lockPill}>
            <Ionicons name="lock-closed" size={9} color="#FFFFFF" />
          </View>
        </View>
      ) : null}

      {/* Generator ready lightning badge */}
      {!cell.locked && def?.isGenerator && !isCooling ? (
        <View style={[styles.genBadge, boosterX2 && styles.genBadgeBoosted]}>
          <Ionicons name="flash" size={10} color="#FFFFFF" />
        </View>
      ) : null}

      {/* Generator cooldown badge */}
      {!cell.locked && def?.isGenerator && isCooling ? (
        <View style={styles.cooldownBadge}>
          <Ionicons name="time" size={10} color="#FFFFFF" />
          <Text style={styles.cooldownText}>{remainSec}s</Text>
        </View>
      ) : null}

      {/* Order-matched green checkmark badge */}
      {!cell.locked && isMatchedByOrder ? (
        <View style={styles.orderCheck}>
          <Ionicons name="checkmark" size={11} color="#FFFFFF" />
        </View>
      ) : null}

      {/* Max-level gold crown */}
      {!cell.locked && isMaxLevel ? (
        <View style={styles.crownBadge}>
          <Ionicons name="trophy" size={9} color="#FFFFFF" />
        </View>
      ) : null}

      {/* Collectible coin/gem subtle sparkle badge */}
      {!cell.locked && def?.collectType ? (
        <View style={styles.collectDot}>
          <Text style={styles.collectDotText}>点</Text>
        </View>
      ) : null}
    </Animated.View>
  );
});

/** High-contrast golden/orange spotlight beacon shown after closing ItemGuideModal */
const GuideHighlightRing: React.FC<{ isGenerator?: boolean }> = React.memo(({ isGenerator }) => {
  const pulse = useSharedValue(0.45);
  const scale = useSharedValue(0.95);
  const bounce = useSharedValue(0);

  useEffect(() => {
    pulse.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 420, easing: Easing.inOut(Easing.ease) }),
        withTiming(0.35, { duration: 420, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );
    scale.value = withRepeat(
      withSequence(
        withTiming(1.06, { duration: 420, easing: Easing.inOut(Easing.ease) }),
        withTiming(0.94, { duration: 420, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );
    if (isGenerator) {
      bounce.value = withRepeat(
        withSequence(
          withTiming(-5, { duration: 360, easing: Easing.inOut(Easing.ease) }),
          withTiming(0, { duration: 360, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        true
      );
    }
  }, [pulse, scale, bounce, isGenerator]);

  const ringAnim = useAnimatedStyle(() => ({
    opacity: pulse.value,
    transform: [{ scale: scale.value }],
  }));
  const pointerAnim = useAnimatedStyle(() => ({
    transform: [{ translateY: bounce.value }],
  }));

  return (
    <View style={styles.guideWrap} pointerEvents="none">
      <Animated.View
        style={[
          isGenerator ? styles.guideRingGen : styles.guideRingChain,
          ringAnim,
        ]}
      />
      {isGenerator ? (
        <Animated.View style={[styles.guidePointer, pointerAnim]}>
          <Text style={styles.guidePointerText}>点我</Text>
        </Animated.View>
      ) : null}
    </View>
  );
});

export const MergeBoard: React.FC<MergeBoardProps> = ({
  board,
  orders,
  selectedIndex,
  guideHighlightIndices,
  boosterX2,
  boardWidth,
  boardHeight: propBoardHeight,
  lastEventId,
  lastEventKind,
  lastEventIndex,
  lastEventFromIndex,
  lastEventItemId,
  onTapCell,
  onDropCell,
}) => {
  const framePadding = 3;
  const innerWidth = Math.max(210, boardWidth - framePadding * 2);
  const cellW = innerWidth / BOARD_COLS;
  const naturalHeight = cellW * BOARD_ROWS;
  const innerHeight = propBoardHeight
    ? Math.max(naturalHeight, Math.min(propBoardHeight - framePadding * 2, naturalHeight * 1.18))
    : naturalHeight;
  const cellH = innerHeight / BOARD_ROWS;
  const dragIconSize = Math.min(cellW, cellH) * 0.96;

  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [meteors, setMeteors] = useState<Array<SpawnMeteor & { arrived?: boolean }>>([]);
  const handledEventIdRef = useRef<string | undefined>(undefined);

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!lastEventId || lastEventId === handledEventIdRef.current) return;
    handledEventIdRef.current = lastEventId;
    if (
      lastEventKind === 'spawn' &&
      lastEventFromIndex !== undefined &&
      lastEventIndex !== undefined &&
      lastEventItemId &&
      ITEM_IMAGES[lastEventItemId]
    ) {
      const fromCoord = indexToCoord(lastEventFromIndex);
      const toCoord = indexToCoord(lastEventIndex);
      const newMeteor: SpawnMeteor & { arrived?: boolean } = {
        id: lastEventId,
        itemId: lastEventItemId,
        startX: (fromCoord.col + 0.5) * cellW,
        startY: (fromCoord.row + 0.5) * cellH,
        endX: (toCoord.col + 0.5) * cellW,
        endY: (toCoord.row + 0.5) * cellH,
        targetIndex: lastEventIndex,
        iconSize: Math.min(cellW, cellH) * 0.9,
        cellW,
        cellH,
        variant: boosterX2 ? 'lucky' : 'gold',
        arrived: false,
      };
      setMeteors((prev) => [...prev.slice(-7), newMeteor]);
    }
  }, [lastEventId, lastEventKind, lastEventFromIndex, lastEventIndex, lastEventItemId, cellW, cellH, boosterX2]);

  const handleMeteorArrive = useCallback((id: string) => {
    setMeteors((prev) => prev.map((m) => (m.id === id ? { ...m, arrived: true } : m)));
  }, []);

  const handleMeteorComplete = useCallback((id: string) => {
    setMeteors((prev) => prev.filter((m) => m.id !== id));
  }, []);

  const renderMeteorIcon = useCallback(
    (itemId: string, size: number) => (
      <Image
        source={ITEM_IMAGES[itemId]}
        style={{ width: size, height: size }}
        resizeMode="contain"
      />
    ),
    []
  );

  const inFlightTargets = useMemo(() => {
    const s = new Set<number>();
    for (const m of meteors) {
      if (!m.arrived) s.add(m.targetIndex);
    }
    return s;
  }, [meteors]);

  const dragX = useSharedValue(0);
  const dragY = useSharedValue(0);
  const dragActive = useSharedValue(0);
  const activeFrom = useSharedValue(-1);
  const lastHover = useSharedValue(-1);

  const matchedIndices = useMemo(
    () => getOrderMatchedIndices(board, orders),
    [board, orders]
  );
  const hintPair = useMemo(() => findMergeablePair(board), [board]);
  const hintSet = useMemo(() => new Set(hintPair ?? []), [hintPair]);

  const computeIndex = (x: number, y: number) => {
    'worklet';
    const col = Math.floor(x / cellW);
    const row = Math.floor(y / cellH);
    if (col < 0 || col >= BOARD_COLS || row < 0 || row >= BOARD_ROWS) return -1;
    return row * BOARD_COLS + col;
  };

  const handleStartDrag = (idx: number) => {
    const cell = board[idx];
    if (!cell || cell.locked) return;
    setDragIndex(idx);
    setHoverIndex(idx);
  };

  const handleUpdateHover = (idx: number) => {
    setHoverIndex(idx >= 0 ? idx : null);
  };

  const handleFinishDrag = (fromIdx: number, toIdx: number) => {
    setDragIndex(null);
    setHoverIndex(null);
    if (fromIdx >= 0 && toIdx >= 0 && fromIdx !== toIdx) {
      onDropCell(fromIdx, toIdx);
    }
  };

  const handleTap = (idx: number) => {
    if (idx >= 0) onTapCell(idx);
  };

  const panGesture = Gesture.Pan()
    .minDistance(6)
    .onStart((e) => {
      const idx = computeIndex(e.x, e.y);
      if (idx < 0) return;
      activeFrom.value = idx;
      lastHover.value = idx;
      dragX.value = e.x;
      dragY.value = e.y;
      dragActive.value = 1;
      runOnJS(handleStartDrag)(idx);
    })
    .onUpdate((e) => {
      if (activeFrom.value < 0) return;
      dragX.value = e.x;
      dragY.value = e.y;
      const hover = computeIndex(e.x, e.y);
      if (hover !== lastHover.value) {
        lastHover.value = hover;
        runOnJS(handleUpdateHover)(hover);
      }
    })
    .onEnd((e) => {
      const fromIdx = activeFrom.value;
      const toIdx = computeIndex(e.x, e.y);
      activeFrom.value = -1;
      lastHover.value = -1;
      dragActive.value = 0;
      runOnJS(handleFinishDrag)(fromIdx, toIdx);
    })
    .onFinalize(() => {
      if (dragActive.value === 1) {
        dragActive.value = 0;
        activeFrom.value = -1;
        lastHover.value = -1;
        runOnJS(handleFinishDrag)(-1, -1);
      }
    });

  const tapGesture = Gesture.Tap().onEnd((e) => {
    const idx = computeIndex(e.x, e.y);
    if (idx >= 0) {
      runOnJS(handleTap)(idx);
    }
  });

  const composedGesture = Gesture.Exclusive(panGesture, tapGesture);

  const floatingStyle = useAnimatedStyle(() => ({
    opacity: dragActive.value,
    transform: [
      { translateX: dragX.value - cellW / 2 },
      { translateY: dragY.value - cellH / 2 },
      { scale: 1.18 },
    ],
  }));

  const draggedCell = dragIndex !== null ? board[dragIndex] : null;
  const hoverCanMerge =
    dragIndex !== null &&
    hoverIndex !== null &&
    hoverIndex !== dragIndex &&
    board[dragIndex] &&
    board[hoverIndex] &&
    board[dragIndex]?.itemId === board[hoverIndex]?.itemId &&
    Boolean(ITEMS[board[dragIndex]!.itemId]?.nextId);

  return (
    <View style={[styles.outerFrame, { width: boardWidth, padding: framePadding }]}>
      <GestureDetector gesture={composedGesture}>
        <View
          style={[
            styles.grid,
            {
              width: innerWidth,
              height: innerHeight,
            },
          ]}
        >
          {/* Alternating sky-blue checkerboard background */}
          {board.map((cell, idx) => {
            const { col, row } = indexToCoord(idx);
            const isLight = (col + row) % 2 === 0;
            const isSelected = selectedIndex === idx;
            const isDragSource = dragIndex === idx;
            const isHover = hoverIndex === idx && dragIndex !== null && dragIndex !== idx;
            const pulseKey =
              lastEventId &&
              ((lastEventIndex === idx && lastEventKind === 'merge') ||
                (lastEventFromIndex === idx && lastEventKind === 'spawn'))
                ? lastEventId
                : undefined;
            const hiddenForFlight = inFlightTargets.has(idx);

            const isGuideTarget = Boolean(guideHighlightIndices?.has(idx));
            const hasActiveGuide = Boolean(guideHighlightIndices && guideHighlightIndices.size > 0);
            const isDimmedByGuide = hasActiveGuide && !isGuideTarget;
            const isGuideGenerator = Boolean(
              isGuideTarget && cell && ITEMS[cell.itemId]?.isGenerator
            );

            return (
              <View
                key={`cell_${idx}`}
                style={[
                  styles.cell,
                  {
                    width: cellW,
                    height: cellH,
                    left: col * cellW,
                    top: row * cellH,
                    backgroundColor: isLight ? '#A8CDF6' : '#8EB7E9',
                  },
                  isGuideTarget && (isGuideGenerator ? styles.guideCellGenBg : styles.guideCellChainBg),
                  isDimmedByGuide && styles.guideDimmedCell,
                  isSelected && styles.selectedCell,
                  isHover && (hoverCanMerge ? styles.hoverMergeCell : styles.hoverSwapCell),
                ]}
              >
                {isGuideTarget ? <GuideHighlightRing isGenerator={isGuideGenerator} /> : null}
                {isSelected ? <SelectionBrackets width={cellW} height={cellH} /> : null}
                {cell && !isDragSource ? (
                  <BoardTileContent
                    cell={cell}
                    cellW={cellW}
                    cellH={cellH}
                    boosterX2={boosterX2}
                    isMatchedByOrder={matchedIndices.has(idx)}
                    isHinted={hintSet.has(idx)}
                    isSelected={isSelected}
                    hiddenForFlight={hiddenForFlight}
                    pulseKey={pulseKey}
                    nowMs={nowMs}
                  />
                ) : null}
              </View>
            );
          })}

          {/* UI-thread floating drag preview */}
          <Animated.View
            pointerEvents="none"
            renderToHardwareTextureAndroid
            style={[
              styles.floatingItem,
              { width: cellW, height: cellH },
              floatingStyle,
            ]}
          >
            {draggedCell ? (
              <Image
                source={ITEM_IMAGES[draggedCell.itemId]}
                style={{ width: dragIconSize, height: dragIconSize }}
                resizeMode="contain"
              />
            ) : null}
          </Animated.View>
        </View>
      </GestureDetector>

      {/* Unclipped shooting-star meteor overlay for generator spawns */}
      <View
        pointerEvents="none"
        style={[
          styles.meteorLayer,
          {
            top: framePadding,
            left: framePadding,
            width: innerWidth,
            height: innerHeight,
          },
        ]}
      >
        <SpawnMeteorOverlay
          meteors={meteors}
          renderIcon={renderMeteorIcon}
          onArrive={handleMeteorArrive}
          onComplete={handleMeteorComplete}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  outerFrame: {
    borderRadius: 12,
    backgroundColor: '#D6A46E',
    borderWidth: 2,
    borderColor: '#FFF0C9',
    alignSelf: 'center',
    ...Platform.select({
      ios: { shadowColor: '#4A2B0D', shadowOpacity: 0.28, shadowRadius: 6, shadowOffset: { width: 0, height: 3 } },
      android: { elevation: 5 },
      web: { boxShadow: '0 3px 10px rgba(74,43,13,0.25)' },
    }),
  },
  grid: {
    borderRadius: 10,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#7FA8DE',
    ...Platform.select({
      web: {
        touchAction: 'none',
        userSelect: 'none',
      } as object,
    }),
  },
  cell: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 0.5,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  guideWrap: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guideDimmedCell: {
    opacity: 0.34,
  },
  guideCellChainBg: {
    backgroundColor: '#FEF08A',
    zIndex: 6,
  },
  guideCellGenBg: {
    backgroundColor: '#FED7AA',
    zIndex: 8,
  },
  guideRingChain: {
    position: 'absolute',
    top: 1,
    left: 1,
    right: 1,
    bottom: 1,
    borderRadius: 10,
    borderWidth: 3.5,
    borderColor: '#F59E0B',
    backgroundColor: 'rgba(253, 224, 71, 0.25)',
  },
  guideRingGen: {
    position: 'absolute',
    top: -1,
    left: -1,
    right: -1,
    bottom: -1,
    borderRadius: 11,
    borderWidth: 4,
    borderColor: '#EF4444',
    backgroundColor: 'rgba(249, 115, 22, 0.28)',
    ...Platform.select({
      ios: { shadowColor: '#EF4444', shadowOpacity: 0.9, shadowRadius: 6, shadowOffset: { width: 0, height: 0 } },
      android: { elevation: 6 },
      web: { boxShadow: '0 0 12px rgba(239, 68, 68, 0.85)' },
    }),
  },
  guidePointer: {
    position: 'absolute',
    top: -16,
    backgroundColor: '#EF4444',
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    paddingHorizontal: 6,
    paddingVertical: 1,
    zIndex: 12,
  },
  guidePointerText: {
    color: '#FFFFFF',
    fontSize: 9.5,
    fontWeight: '900',
  },
  selectedCell: {
    zIndex: 6,
  },
  bracketContainer: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 8,
  },
  selectionGlow: {
    position: 'absolute',
    top: 3,
    left: 3,
    right: 3,
    bottom: 3,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 250, 195, 0.52)',
  },
  corner: {
    position: 'absolute',
    borderColor: '#FFFBEB',
    ...Platform.select({
      ios: { shadowColor: '#F59E0B', shadowOpacity: 0.85, shadowRadius: 4, shadowOffset: { width: 0, height: 0 } },
      android: { elevation: 4 },
      web: { filter: 'drop-shadow(0 0 3px rgba(245, 158, 11, 0.85))' } as object,
    }),
  },
  cornerTL: {
    top: 2,
    left: 2,
    borderTopLeftRadius: 7,
  },
  cornerTR: {
    top: 2,
    right: 2,
    borderTopRightRadius: 7,
  },
  cornerBL: {
    bottom: 2,
    left: 2,
    borderBottomLeftRadius: 7,
  },
  cornerBR: {
    bottom: 2,
    right: 2,
    borderBottomRightRadius: 7,
  },
  hoverMergeCell: {
    borderWidth: 2.8,
    borderColor: '#FDE047',
    backgroundColor: '#DBEAFE',
    zIndex: 5,
  },
  hoverSwapCell: {
    borderWidth: 2,
    borderColor: '#FFFFFF',
    zIndex: 4,
  },
  tileInner: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  hiddenTile: {
    opacity: 0,
  },
  hintGlow: {
    position: 'absolute',
    width: '82%',
    height: '82%',
    borderRadius: 14,
    backgroundColor: 'rgba(255, 250, 200, 0.35)',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 245, 160, 0.72)',
  },
  lockedImg: {
    opacity: 0.52,
  },
  cobwebOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(218, 210, 198, 0.42)',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  cobwebLineA: {
    position: 'absolute',
    width: '130%',
    height: 1.5,
    backgroundColor: 'rgba(255,255,255,0.72)',
    transform: [{ rotate: '40deg' }],
  },
  cobwebLineB: {
    position: 'absolute',
    width: '130%',
    height: 1.5,
    backgroundColor: 'rgba(255,255,255,0.72)',
    transform: [{ rotate: '-40deg' }],
  },
  lockPill: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 15,
    height: 15,
    borderRadius: 7.5,
    backgroundColor: 'rgba(92, 74, 62, 0.85)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  genBadge: {
    position: 'absolute',
    right: 1,
    bottom: 1,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#F59E0B',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  genBadgeBoosted: {
    backgroundColor: '#D946EF',
    borderColor: '#FDE047',
  },
  cooldownBadge: {
    position: 'absolute',
    bottom: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 1,
    backgroundColor: 'rgba(30, 41, 59, 0.82)',
    borderRadius: 8,
    paddingHorizontal: 4,
    paddingVertical: 1,
  },
  cooldownText: {
    color: '#FFFFFF',
    fontSize: 8.5,
    fontWeight: '800',
  },
  orderCheck: {
    position: 'absolute',
    right: 1,
    bottom: 1,
    width: 17,
    height: 17,
    borderRadius: 8.5,
    backgroundColor: '#22C55E',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  crownBadge: {
    position: 'absolute',
    left: 2,
    bottom: 2,
    width: 15,
    height: 15,
    borderRadius: 7.5,
    backgroundColor: '#F59E0B',
    borderWidth: 1.2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  collectDot: {
    position: 'absolute',
    right: 1,
    top: 1,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#EF4444',
    borderWidth: 1,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  collectDotText: {
    color: '#FFFFFF',
    fontSize: 8,
    fontWeight: '900',
  },
  floatingItem: {
    position: 'absolute',
    left: 0,
    top: 0,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 99,
  },
  meteorLayer: {
    position: 'absolute',
    zIndex: 120,
    overflow: 'visible',
  },
});
