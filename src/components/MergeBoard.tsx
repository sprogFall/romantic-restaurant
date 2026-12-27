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

  const arm = Math.max(12, Math.round(Math.min(width, height) * 0.28));
  const thickness = 4.5;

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
  cooldownRemainSec: number;
}> = React.memo(({ cell, cellW, cellH, boosterX2, isMatchedByOrder, isHinted, isSelected, hiddenForFlight, pulseKey, cooldownRemainSec }) => {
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

  const isCooling = cooldownRemainSec > 0;
  const remainSec = cooldownRemainSec;
  const isMaxLevel =
    Boolean(
      def?.maxLevel &&
        def.level >= def.maxLevel &&
        !def.isGenerator &&
        def.category !== 'coin' &&
        def.category !== 'gem' &&
        def.category !== 'chest' &&
        !def.isTool
    );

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
      {/* Radiant white-gold halo behind ready generators, matching reference */}
      {!cell.locked && def?.isGenerator && !isCooling ? (
        <View
          style={[
            styles.genAura,
            { width: iconSize * 0.96, height: iconSize * 0.96, borderRadius: iconSize * 0.48 },
          ]}
          pointerEvents="none"
        />
      ) : null}
      {/* Soft grounded 3D contact shadow beneath every unlocked board item */}
      {!cell.locked ? (
        <View
          style={[
            styles.contactShadow,
            {
              width: iconSize * 0.72,
              height: Math.max(8, cellH * 0.2),
              bottom: Math.max(3, cellH * 0.08),
            },
          ]}
          pointerEvents="none"
        />
      ) : null}
      <Image
        source={ITEM_IMAGES[cell.itemId]}
        style={[
          { width: iconSize, height: iconSize },
          cell.locked && styles.lockedImg,
        ]}
        resizeMode="contain"
      />

      {/* Delicate translucent cobweb veil for locked items */}
      {cell.locked ? (
        <View style={styles.cobwebOverlay} pointerEvents="none">
          <View style={styles.cobwebLineA} />
          <View style={styles.cobwebLineB} />
          <View style={styles.cobwebLineC} />
          <View style={styles.cobwebRing} />
        </View>
      ) : null}

      {/* Generator ready badge: green leaf for free auto-drop tree, pink bolt otherwise */}
      {!cell.locked && def?.isGenerator && !isCooling ? (
        def.energyCost === 0 ? (
          <View style={[styles.genBadge, styles.genBadgeFree]}>
            <Ionicons name="leaf" size={13} color="#FFFFFF" />
          </View>
        ) : (
          <View style={[styles.genBadge, boosterX2 && styles.genBadgeBoosted]}>
            <Ionicons name="flash" size={14} color={boosterX2 ? '#FDE047' : '#FFFFFF'} />
          </View>
        )
      ) : null}

      {/* Golden scissors functional tool badge */}
      {!cell.locked && def?.isTool ? (
        <View style={styles.toolBadge} pointerEvents="none">
          <Ionicons name="cut" size={12} color="#FFFFFF" />
        </View>
      ) : null}

      {/* Generator cooldown badge */}
      {!cell.locked && def?.isGenerator && isCooling ? (
        <View style={styles.cooldownBadge}>
          <Ionicons name="time" size={10} color="#FDE047" />
          <Text style={styles.cooldownText}>{remainSec}s</Text>
        </View>
      ) : null}

      {/* Bold bright green 3D checkmark overlapping bottom-right (matches reference!) */}
      {!cell.locked && isMatchedByOrder ? (
        <View style={styles.orderCheck} pointerEvents="none">
          <Ionicons name="checkmark-sharp" size={18} color="#FFFFFF" />
        </View>
      ) : null}

      {/* Interactive treasure chest green "!" indicator (matches reference!) */}
      {!cell.locked && def?.chestRewards ? (
        <View style={styles.chestBadge} pointerEvents="none">
          <Text style={styles.chestBadgeText}>!</Text>
        </View>
      ) : null}

      {/* Max-level bright gold crown on bottom-left (matches reference!) */}
      {!cell.locked && isMaxLevel ? (
        <View style={styles.crownBadge} pointerEvents="none">
          <Ionicons name="trophy" size={11} color="#FEF08A" />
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

/** Memoized cell slot so rapid generator taps only re-render the 2 touched cells instead of all 63 */
const BoardCellSlot: React.FC<{
  idx: number;
  cell: BoardSlot;
  cellW: number;
  cellH: number;
  boosterX2: boolean;
  isSelected: boolean;
  isDragSource: boolean;
  isHover: boolean;
  hoverCanMerge: boolean;
  isMatchedByOrder: boolean;
  isHinted: boolean;
  hiddenForFlight: boolean;
  pulseKey?: string;
  isGuideTarget: boolean;
  isDimmedByGuide: boolean;
  isGuideGenerator: boolean;
  cooldownRemainSec: number;
}> = React.memo(({
  idx,
  cell,
  cellW,
  cellH,
  boosterX2,
  isSelected,
  isDragSource,
  isHover,
  hoverCanMerge,
  isMatchedByOrder,
  isHinted,
  hiddenForFlight,
  pulseKey,
  isGuideTarget,
  isDimmedByGuide,
  isGuideGenerator,
  cooldownRemainSec,
}) => {
  const { col, row } = indexToCoord(idx);
  const isLight = (col + row) % 2 === 0;

  return (
    <View
      style={[
        styles.cell,
        {
          width: cellW,
          height: cellH,
          left: col * cellW,
          top: row * cellH,
          backgroundColor: isLight ? '#8BB6EA' : '#78A3DC',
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
          isMatchedByOrder={isMatchedByOrder}
          isHinted={isHinted}
          isSelected={isSelected}
          hiddenForFlight={hiddenForFlight}
          pulseKey={pulseKey}
          cooldownRemainSec={cooldownRemainSec}
        />
      ) : null}
    </View>
  );
});

export const MergeBoard: React.FC<MergeBoardProps> = React.memo(({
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

  // Only tick every second when at least one generator is actually in cooldown
  const hasCoolingGenerator = useMemo(
    () => board.some((c) => Boolean(c?.cooldownUntil)),
    [board]
  );

  useEffect(() => {
    if (!hasCoolingGenerator) return;
    setNowMs(Date.now());
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, [hasCoolingGenerator]);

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
      setMeteors((prev) => [...prev.slice(-4), newMeteor]);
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
          {/* Alternating sky-blue checkerboard background (memoized per slot) */}
          {board.map((cell, idx) => {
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
            const cooldownRemainSec =
              cell?.cooldownUntil && nowMs < cell.cooldownUntil
                ? Math.max(1, Math.ceil((cell.cooldownUntil - nowMs) / 1000))
                : 0;

            return (
              <BoardCellSlot
                key={`cell_${idx}`}
                idx={idx}
                cell={cell}
                cellW={cellW}
                cellH={cellH}
                boosterX2={boosterX2}
                isSelected={isSelected}
                isDragSource={isDragSource}
                isHover={isHover}
                hoverCanMerge={isHover && Boolean(hoverCanMerge)}
                isMatchedByOrder={matchedIndices.has(idx)}
                isHinted={hintSet.has(idx)}
                hiddenForFlight={hiddenForFlight}
                pulseKey={pulseKey}
                isGuideTarget={isGuideTarget}
                isDimmedByGuide={isDimmedByGuide}
                isGuideGenerator={isGuideGenerator}
                cooldownRemainSec={cooldownRemainSec}
              />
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
});

const styles = StyleSheet.create({
  outerFrame: {
    borderRadius: 11,
    backgroundColor: '#B5763E',
    borderWidth: 2.5,
    borderColor: '#E8BC84',
    alignSelf: 'center',
    ...Platform.select({
      ios: { shadowColor: '#4A2B0D', shadowOpacity: 0.34, shadowRadius: 6, shadowOffset: { width: 0, height: 3 } },
      android: { elevation: 6 },
      web: { boxShadow: '0 3px 12px rgba(74,43,13,0.34)' },
    }),
  },
  grid: {
    borderRadius: 8,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#729BD4',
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
    borderColor: 'rgba(35, 72, 130, 0.14)',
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
    top: 2,
    left: 2,
    right: 2,
    bottom: 2,
    borderRadius: 9,
    backgroundColor: 'rgba(56, 232, 255, 0.24)',
    borderWidth: 1.5,
    borderColor: 'rgba(165, 243, 252, 0.55)',
  },
  corner: {
    position: 'absolute',
    borderColor: '#38E8FF',
    ...Platform.select({
      ios: { shadowColor: '#0284C7', shadowOpacity: 0.95, shadowRadius: 4, shadowOffset: { width: 0, height: 1 } },
      android: { elevation: 5 },
      web: { filter: 'drop-shadow(0 1px 3px rgba(6, 95, 130, 0.9))' } as object,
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
  genAura: {
    position: 'absolute',
    backgroundColor: 'rgba(255, 255, 255, 0.24)',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.42)',
  },
  contactShadow: {
    position: 'absolute',
    borderRadius: 99,
    backgroundColor: 'rgba(20, 50, 100, 0.3)',
  },
  lockedImg: {
    opacity: 0.62,
  },
  cobwebOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(222, 206, 186, 0.28)',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  cobwebLineA: {
    position: 'absolute',
    width: '135%',
    height: 1.2,
    backgroundColor: 'rgba(255,255,255,0.62)',
    transform: [{ rotate: '35deg' }],
  },
  cobwebLineB: {
    position: 'absolute',
    width: '135%',
    height: 1.2,
    backgroundColor: 'rgba(255,255,255,0.62)',
    transform: [{ rotate: '-35deg' }],
  },
  cobwebLineC: {
    position: 'absolute',
    width: '120%',
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.45)',
    transform: [{ rotate: '85deg' }],
  },
  cobwebRing: {
    width: '66%',
    height: '66%',
    borderRadius: 99,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.52)',
  },
  genBadge: {
    position: 'absolute',
    right: -1,
    bottom: -1,
    width: 19,
    height: 19,
    borderRadius: 9.5,
    backgroundColor: '#EC4899',
    borderWidth: 1.8,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      ios: { shadowColor: '#9D174D', shadowOpacity: 0.5, shadowRadius: 3, shadowOffset: { width: 0, height: 1 } },
      android: { elevation: 4 },
      web: { boxShadow: '0 1px 4px rgba(157,23,77,0.5)' },
    }),
  },
  genBadgeBoosted: {
    backgroundColor: '#9333EA',
    borderColor: '#FDE047',
  },
  genBadgeFree: {
    backgroundColor: '#16A34A',
    borderColor: '#DCFCE7',
  },
  toolBadge: {
    position: 'absolute',
    right: -1,
    bottom: -1,
    width: 19,
    height: 19,
    borderRadius: 9.5,
    backgroundColor: '#D97706',
    borderWidth: 1.8,
    borderColor: '#FEF08A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cooldownBadge: {
    position: 'absolute',
    top: 1,
    right: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 1,
    backgroundColor: 'rgba(30, 41, 59, 0.86)',
    borderRadius: 9,
    borderWidth: 1.2,
    borderColor: '#FDE047',
    paddingHorizontal: 4,
    paddingVertical: 1,
  },
  cooldownText: {
    color: '#FFFFFF',
    fontSize: 8.5,
    fontWeight: '900',
  },
  orderCheck: {
    position: 'absolute',
    right: -1,
    bottom: -1,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#22C55E',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      ios: { shadowColor: '#14532D', shadowOpacity: 0.45, shadowRadius: 3, shadowOffset: { width: 0, height: 1 } },
      android: { elevation: 4 },
      web: { boxShadow: '0 1px 5px rgba(20,83,45,0.45)' },
    }),
  },
  crownBadge: {
    position: 'absolute',
    left: 0,
    bottom: 0,
    width: 19,
    height: 19,
    borderRadius: 9.5,
    backgroundColor: '#F59E0B',
    borderWidth: 1.6,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  chestBadge: {
    position: 'absolute',
    top: 1,
    right: 1,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#22C55E',
    borderWidth: 1.8,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  chestBadgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '900',
    lineHeight: 14,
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
