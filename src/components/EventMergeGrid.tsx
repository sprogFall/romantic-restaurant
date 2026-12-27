import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { EVENT_ITEMS } from '../game/eventCatalog';
import { BoardCell, BoardSlot } from '../game/types';
import { EventIcon } from './EventIcon';
import { SpawnMeteor, SpawnMeteorOverlay } from './SpawnMeteorOverlay';

interface EventMergeGridProps {
  board: BoardSlot[];
  cols: number;
  rows: number;
  boardWidth: number;
  theme: 'green' | 'slate';
  pulseIndex?: number;
  pulseId?: number;
  pulseKind?: 'merge' | 'spawn';
  pulseFromIndex?: number;
  pulseItemId?: string;
  pulseLucky?: boolean;
  catOrderItemId?: string;
  onTapCell: (index: number) => void;
  onDropCell: (from: number, to: number) => void;
}

const GridTile: React.FC<{
  cell: BoardCell;
  size: number;
  pulse?: boolean;
  hiddenForFlight?: boolean;
  catOrderItemId?: string;
}> = React.memo(({ cell, size, pulse, hiddenForFlight, catOrderItemId }) => {
  const def = EVENT_ITEMS[cell.itemId];
  const scale = useSharedValue(1);
  const prevHiddenRef = useRef(Boolean(hiddenForFlight));

  useEffect(() => {
    const wasHidden = prevHiddenRef.current;
    prevHiddenRef.current = Boolean(hiddenForFlight);
    if (wasHidden && !hiddenForFlight) {
      scale.value = withSequence(
        withTiming(0.55, { duration: 10 }),
        withSpring(1.22, { damping: 8, stiffness: 280 }),
        withSpring(1, { damping: 12, stiffness: 220 })
      );
    }
  }, [hiddenForFlight, scale]);

  useEffect(() => {
    if (pulse) {
      scale.value = withSequence(
        withTiming(0.7, { duration: 40 }),
        withSpring(1.18, { damping: 8, stiffness: 260 }),
        withSpring(1, { damping: 12, stiffness: 220 })
      );
    }
  }, [pulse, scale]);

  const anim = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View
      style={[
        styles.tileInner,
        { width: size, height: size },
        hiddenForFlight && styles.hiddenTile,
        anim,
      ]}
    >
      <EventIcon
        id={cell.itemId}
        size={size * 0.86}
        style={cell.locked ? { opacity: 0.78 } : undefined}
      />

      {/* Exact frosted translucent glass block overlay matching Images #2 & #3 */}
      {cell.locked ? (
        <View style={styles.glassOverlay} pointerEvents="none">
          <View style={styles.glassHighlight} />
          <View style={styles.glassShade} />
        </View>
      ) : null}

      {/* Cat collector mini order progress bar matching Image #3 */}
      {def?.isCatCollector && catOrderItemId ? (
        <View style={styles.catOrderBadge}>
          <EventIcon id={catOrderItemId} size={14} />
          <View style={styles.catOrderBar}>
            <Text style={styles.catOrderText}>0/1</Text>
          </View>
        </View>
      ) : null}

      {/* Generator sparkle dot */}
      {!cell.locked && def?.isGenerator ? (
        <View style={styles.genDot}>
          <Ionicons name="flash" size={9} color="#FFFFFF" />
        </View>
      ) : null}

      {/* Tappable energy/reward indicator */}
      {!cell.locked && def?.tapReward && !def.isGenerator && !def.nextId ? (
        <View style={styles.rewardDot} />
      ) : null}
    </Animated.View>
  );
});

const EventCellSlot: React.FC<{
  col: number;
  row: number;
  cellSize: number;
  bgColor: string;
  cell: BoardSlot;
  isDragged: boolean;
  isHover: boolean;
  hoverMatch: boolean;
  shouldPulse: boolean;
  hiddenForFlight: boolean;
  catOrderItemId?: string;
}> = React.memo(({
  col,
  row,
  cellSize,
  bgColor,
  cell,
  isDragged,
  isHover,
  hoverMatch,
  shouldPulse,
  hiddenForFlight,
  catOrderItemId,
}) => (
  <View
    style={[
      styles.cell,
      {
        width: cellSize,
        height: cellSize,
        left: col * cellSize,
        top: row * cellSize,
        backgroundColor: bgColor,
      },
      isHover && (hoverMatch ? styles.hoverMerge : styles.hoverOther),
    ]}
  >
    {cell && !isDragged ? (
      <GridTile
        cell={cell}
        size={cellSize}
        pulse={shouldPulse}
        hiddenForFlight={hiddenForFlight}
        catOrderItemId={catOrderItemId}
      />
    ) : null}
  </View>
));

export const EventMergeGrid: React.FC<EventMergeGridProps> = React.memo(({
  board,
  cols,
  rows,
  boardWidth,
  theme,
  pulseIndex,
  pulseId,
  pulseKind,
  pulseFromIndex,
  pulseItemId,
  pulseLucky,
  catOrderItemId,
  onTapCell,
  onDropCell,
}) => {
  const cellSize = boardWidth / cols;
  const boardHeight = cellSize * rows;

  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const [meteors, setMeteors] = useState<Array<SpawnMeteor & { arrived?: boolean }>>([]);
  const handledPulseIdRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (pulseId === undefined || pulseId === handledPulseIdRef.current) return;
    handledPulseIdRef.current = pulseId;
    if (
      pulseKind === 'spawn' &&
      pulseIndex !== undefined &&
      pulseFromIndex !== undefined &&
      pulseItemId
    ) {
      const toCol = pulseIndex % cols;
      const toRow = Math.floor(pulseIndex / cols);
      // fromIndex === -1 means spawned from bottom-center dropper button
      const startX =
        pulseFromIndex >= 0
          ? ((pulseFromIndex % cols) + 0.5) * cellSize
          : boardWidth / 2;
      const startY =
        pulseFromIndex >= 0
          ? (Math.floor(pulseFromIndex / cols) + 0.5) * cellSize
          : boardHeight + 26;
      const variant = pulseLucky ? 'lucky' : theme === 'green' ? 'frost' : 'gold';
      setMeteors((prev) => [
        ...prev.slice(-4),
        {
          id: `ep_${pulseId}`,
          itemId: pulseItemId,
          startX,
          startY,
          endX: (toCol + 0.5) * cellSize,
          endY: (toRow + 0.5) * cellSize,
          targetIndex: pulseIndex,
          iconSize: cellSize * 0.86,
          cellW: cellSize,
          cellH: cellSize,
          variant,
          arrived: false,
        },
      ]);
    }
  }, [pulseId, pulseKind, pulseIndex, pulseFromIndex, pulseItemId, pulseLucky, cols, cellSize, boardWidth, boardHeight, theme]);

  const handleMeteorArrive = useCallback((id: string) => {
    setMeteors((prev) => prev.map((m) => (m.id === id ? { ...m, arrived: true } : m)));
  }, []);

  const handleMeteorComplete = useCallback((id: string) => {
    setMeteors((prev) => prev.filter((m) => m.id !== id));
  }, []);

  const renderMeteorIcon = useCallback(
    (itemId: string, size: number) => <EventIcon id={itemId} size={size} />,
    []
  );

  const inFlightTargets = useMemo(() => {
    const set = new Set<number>();
    for (const m of meteors) {
      if (!m.arrived) set.add(m.targetIndex);
    }
    return set;
  }, [meteors]);

  const dragX = useSharedValue(0);
  const dragY = useSharedValue(0);
  const dragActive = useSharedValue(0);
  const fromRef = useSharedValue(-1);
  const hoverRef = useSharedValue(-1);

  const lightColor = theme === 'green' ? '#63A372' : '#7C9BB7';
  const darkColor = theme === 'green' ? '#518F60' : '#6A88A3';

  const calcIdx = (x: number, y: number) => {
    'worklet';
    const c = Math.floor(x / cellSize);
    const r = Math.floor(y / cellSize);
    if (c < 0 || c >= cols || r < 0 || r >= rows) return -1;
    return r * cols + c;
  };

  const startDrag = (idx: number) => {
    const cell = board[idx];
    if (!cell || cell.locked) return;
    setDragIndex(idx);
    setHoverIndex(idx);
  };

  const finishDrag = (from: number, to: number) => {
    setDragIndex(null);
    setHoverIndex(null);
    if (from >= 0 && to >= 0 && from !== to) onDropCell(from, to);
  };

  const pan = Gesture.Pan()
    .minDistance(6)
    .onStart((e) => {
      const idx = calcIdx(e.x, e.y);
      if (idx < 0) return;
      fromRef.value = idx;
      hoverRef.value = idx;
      dragX.value = e.x;
      dragY.value = e.y;
      dragActive.value = 1;
      runOnJS(startDrag)(idx);
    })
    .onUpdate((e) => {
      if (fromRef.value < 0) return;
      dragX.value = e.x;
      dragY.value = e.y;
      const idx = calcIdx(e.x, e.y);
      if (idx !== hoverRef.value) {
        hoverRef.value = idx;
        runOnJS(setHoverIndex)(idx >= 0 ? idx : null);
      }
    })
    .onEnd((e) => {
      const from = fromRef.value;
      const to = calcIdx(e.x, e.y);
      fromRef.value = -1;
      hoverRef.value = -1;
      dragActive.value = 0;
      runOnJS(finishDrag)(from, to);
    })
    .onFinalize(() => {
      if (dragActive.value === 1) {
        dragActive.value = 0;
        fromRef.value = -1;
        hoverRef.value = -1;
        runOnJS(finishDrag)(-1, -1);
      }
    });

  const tap = Gesture.Tap().onEnd((e) => {
    const idx = calcIdx(e.x, e.y);
    if (idx >= 0) runOnJS(onTapCell)(idx);
  });

  const floatingStyle = useAnimatedStyle(() => ({
    opacity: dragActive.value,
    transform: [
      { translateX: dragX.value - cellSize / 2 },
      { translateY: dragY.value - cellSize / 2 },
      { scale: 1.18 },
    ],
  }));

  const dragged = dragIndex !== null ? board[dragIndex] : null;
  const hoverMatch =
    dragIndex !== null &&
    hoverIndex !== null &&
    dragIndex !== hoverIndex &&
    board[dragIndex] &&
    board[hoverIndex] &&
    (board[dragIndex]?.itemId === board[hoverIndex]?.itemId ||
      (board[hoverIndex]?.itemId === 's_cat_collector' &&
        board[dragIndex]?.itemId === catOrderItemId));

  return (
    <View style={[styles.outerWrap, { width: boardWidth, height: boardHeight }]}>
      <GestureDetector gesture={Gesture.Exclusive(pan, tap)}>
        <View
          style={[
            styles.grid,
            {
              width: boardWidth,
              height: boardHeight,
              backgroundColor: darkColor,
            },
          ]}
        >
          {board.map((cell, idx) => {
            const col = idx % cols;
            const row = Math.floor(idx / cols);
            const isLight = (col + row) % 2 === 0;
            const isHover = hoverIndex === idx && dragIndex !== null && dragIndex !== idx;
            const shouldPulse =
              pulseId !== undefined &&
              ((pulseKind === 'merge' && pulseIndex === idx) ||
                (pulseKind === 'spawn' && pulseFromIndex === idx));
            return (
              <EventCellSlot
                key={`ec_${idx}`}
                col={col}
                row={row}
                cellSize={cellSize}
                bgColor={isLight ? lightColor : darkColor}
                cell={cell}
                isDragged={dragIndex === idx}
                isHover={isHover}
                hoverMatch={isHover && Boolean(hoverMatch)}
                shouldPulse={shouldPulse}
                hiddenForFlight={inFlightTargets.has(idx)}
                catOrderItemId={catOrderItemId}
              />
            );
          })}

          <Animated.View
            pointerEvents="none"
            renderToHardwareTextureAndroid
            style={[styles.floating, { width: cellSize, height: cellSize }, floatingStyle]}
          >
            {dragged ? <EventIcon id={dragged.itemId} size={cellSize * 0.92} /> : null}
          </Animated.View>
        </View>
      </GestureDetector>

      <SpawnMeteorOverlay
        meteors={meteors}
        renderIcon={renderMeteorIcon}
        onArrive={handleMeteorArrive}
        onComplete={handleMeteorComplete}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  outerWrap: {
    position: 'relative',
    overflow: 'visible',
  },
  grid: {
    position: 'relative',
    borderRadius: 10,
    overflow: 'hidden',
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
    borderWidth: 0.4,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  tileInner: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  hiddenTile: {
    opacity: 0,
  },
  glassOverlay: {
    position: 'absolute',
    width: '92%',
    height: '92%',
    borderRadius: 5,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.88)',
    backgroundColor: 'rgba(241,245,249,0.38)',
    overflow: 'hidden',
  },
  glassHighlight: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '38%',
    backgroundColor: 'rgba(255,255,255,0.38)',
  },
  glassShade: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 6,
    backgroundColor: 'rgba(100,116,139,0.32)',
  },
  genDot: {
    position: 'absolute',
    right: 2,
    bottom: 2,
    width: 15,
    height: 15,
    borderRadius: 7.5,
    backgroundColor: '#F59E0B',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rewardDot: {
    position: 'absolute',
    right: 3,
    top: 3,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FACC15',
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  catOrderBadge: {
    position: 'absolute',
    bottom: 0,
    left: 1,
    right: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(30,41,59,0.78)',
    borderRadius: 6,
    paddingHorizontal: 2,
    paddingVertical: 1,
    gap: 2,
  },
  catOrderBar: {
    backgroundColor: '#3B82F6',
    borderRadius: 4,
    paddingHorizontal: 3,
  },
  catOrderText: {
    color: '#FFFFFF',
    fontSize: 8,
    fontWeight: '900',
  },
  hoverMerge: {
    borderWidth: 2.6,
    borderColor: '#FDE047',
    zIndex: 6,
  },
  hoverOther: {
    borderWidth: 2,
    borderColor: '#FFFFFF',
    zIndex: 5,
  },
  floating: {
    position: 'absolute',
    left: 0,
    top: 0,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 99,
  },
});
