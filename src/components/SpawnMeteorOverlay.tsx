import React, { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

export interface SpawnMeteor {
  id: string;
  itemId: string;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  targetIndex: number;
  iconSize: number;
  cellW: number;
  cellH: number;
  variant?: 'gold' | 'lucky' | 'frost';
}

interface SpawnMeteorOverlayProps {
  meteors: SpawnMeteor[];
  renderIcon: (itemId: string, size: number) => React.ReactNode;
  onArrive?: (id: string, targetIndex: number) => void;
  onComplete: (id: string) => void;
}

// Snappy timings keep rapid tapping responsive and minimize concurrent overlays
const HEAD_ARRIVE_MS = 300;
const TAIL_FINISH_MS = 120;
const IMPACT_DURATION_MS = 320;
const MAX_TAIL_LAG = 0.34;

// 5 well-spaced glowing comet orbs (half the GPU worklets, equally smooth arc!)
const TRAIL_STEPS = [
  { lag: 0.04, sizeFactor: 1.0, opacity: 0.94 },
  { lag: 0.10, sizeFactor: 0.84, opacity: 0.82 },
  { lag: 0.17, sizeFactor: 0.68, opacity: 0.68 },
  { lag: 0.24, sizeFactor: 0.52, opacity: 0.50 },
  { lag: 0.31, sizeFactor: 0.36, opacity: 0.30 },
];

const SPARK_ANGLES = [30, 120, 210, 300].map((deg) => (deg * Math.PI) / 180);

const PALETTES = {
  gold: {
    headCore: '#FFFFFF',
    headHalo: 'rgba(253, 224, 71, 0.85)',
    headOuter: 'rgba(251, 146, 60, 0.38)',
    tail: ['#FFFDF0', '#FDE047', '#FBBF24', '#FB923C', '#F97316'],
    ring: '#FEF08A',
    cellFlashBg: 'rgba(254, 240, 138, 0.34)',
    spark: '#FFFBEB',
    sparkAccent: '#F59E0B',
  },
  lucky: {
    headCore: '#FFFFFF',
    headHalo: 'rgba(244, 114, 182, 0.85)',
    headOuter: 'rgba(56, 189, 248, 0.38)',
    tail: ['#FFFFFF', '#F9A8D4', '#FDE047', '#38BDF8', '#A78BFA'],
    ring: '#FDE047',
    cellFlashBg: 'rgba(253, 224, 71, 0.34)',
    spark: '#FFFFFF',
    sparkAccent: '#EC4899',
  },
  frost: {
    headCore: '#FFFFFF',
    headHalo: 'rgba(125, 211, 252, 0.85)',
    headOuter: 'rgba(253, 224, 71, 0.34)',
    tail: ['#FFFFFF', '#BAE6FD', '#7DD3FC', '#38BDF8', '#6366F1'],
    ring: '#E0F2FE',
    cellFlashBg: 'rgba(224, 242, 254, 0.34)',
    spark: '#FFFFFF',
    sparkAccent: '#38BDF8',
  },
};

function bezierPoint(
  t: number,
  x0: number,
  y0: number,
  cx: number,
  cy: number,
  x1: number,
  y1: number
) {
  'worklet';
  const inv = 1 - t;
  return {
    x: inv * inv * x0 + 2 * inv * t * cx + t * t * x1,
    y: inv * inv * y0 + 2 * inv * t * cy + t * t * y1,
  };
}

/** 4-point star sparkle built from two crisp tapered bars (zero SVG/shadow overhead) */
const StarSparkle: React.FC<{ size: number; color: string; coreColor?: string }> = React.memo(
  ({ size, color, coreColor = '#FFFFFF' }) => (
    <View style={[styles.starWrap, { width: size, height: size }]} pointerEvents="none">
      <View
        style={{
          position: 'absolute',
          width: size,
          height: Math.max(2.5, size * 0.24),
          borderRadius: size,
          backgroundColor: color,
        }}
      />
      <View
        style={{
          position: 'absolute',
          width: Math.max(2.5, size * 0.24),
          height: size,
          borderRadius: size,
          backgroundColor: color,
        }}
      />
      <View
        style={{
          position: 'absolute',
          width: size * 0.34,
          height: size * 0.34,
          borderRadius: size,
          backgroundColor: coreColor,
        }}
      />
    </View>
  )
);

const TrailOrb: React.FC<{
  progress: Animated.SharedValue<number>;
  lag: number;
  baseSize: number;
  baseOpacity: number;
  color: string;
  startX: number;
  startY: number;
  ctrlX: number;
  ctrlY: number;
  endX: number;
  endY: number;
}> = React.memo(
  ({ progress, lag, baseSize, baseOpacity, color, startX, startY, ctrlX, ctrlY, endX, endY }) => {
    const half = baseSize / 2;
    const animStyle = useAnimatedStyle(() => {
      const p = progress.value;
      const headU = p > 1 ? 1 : p;
      const rawU = p - lag;
      const u = rawU <= 0 ? 0 : rawU >= 1 ? 1 : rawU;
      const gap = headU - u;
      if (p <= 0.01 || gap <= 0.005) {
        return { opacity: 0 };
      }
      const pt = bezierPoint(u, startX, startY, ctrlX, ctrlY, endX, endY);
      const visibility = Math.min(1, gap / (lag * 0.55));
      const startFade = Math.min(1, u * 6);
      const scale = 0.55 + 0.55 * (1 - Math.max(0, p - 1) / MAX_TAIL_LAG);

      return {
        opacity: baseOpacity * visibility * (0.25 + 0.75 * startFade),
        transform: [
          { translateX: pt.x - half },
          { translateY: pt.y - half },
          { scale: scale < 0.2 ? 0.2 : scale },
        ],
      };
    });

    return (
      <Animated.View
        pointerEvents="none"
        style={[
          styles.trailOrb,
          {
            width: baseSize,
            height: baseSize,
            borderRadius: half,
            backgroundColor: color,
          },
          animStyle,
        ]}
      />
    );
  }
);

const ImpactSpark: React.FC<{
  impact: Animated.SharedValue<number>;
  angle: number;
  endX: number;
  endY: number;
  radius: number;
  color: string;
  accentColor: string;
}> = React.memo(({ impact, angle, endX, endY, radius, color, accentColor }) => {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const size = 8;

  const animStyle = useAnimatedStyle(() => {
    const v = impact.value;
    if (v <= 0 || v >= 1) return { opacity: 0 };
    const dist = radius * (0.25 + 0.9 * v);
    const fade = v < 0.25 ? v * 4 : 1 - (v - 0.25) / 0.75;
    return {
      opacity: fade,
      transform: [
        { translateX: endX + cos * dist - 4 },
        { translateY: endY + sin * dist - 4 },
        { rotate: `${45 + v * 75}deg` },
        { scale: 1.1 - 0.45 * v },
      ],
    };
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.impactSpark,
        {
          width: size,
          height: size,
          backgroundColor: color,
          borderColor: accentColor,
        },
        animStyle,
      ]}
    />
  );
});

const MeteorFlightItem: React.FC<{
  meteor: SpawnMeteor;
  lightweight: boolean;
  renderIcon: (itemId: string, size: number) => React.ReactNode;
  onArrive?: (id: string, targetIndex: number) => void;
  onComplete: (id: string) => void;
}> = React.memo(({ meteor, lightweight, renderIcon, onArrive, onComplete }) => {
  const { startX, startY, endX, endY, iconSize, cellW, cellH, variant = 'gold' } = meteor;
  const palette = PALETTES[variant];

  const dx = endX - startX;
  const dy = endY - startY;
  const dist = Math.hypot(dx, dy);

  const sideBow =
    Math.abs(dx) < cellW * 0.75
      ? (startX > endX ? -1 : startX < endX ? 1 : startX > cellW * 3 ? -1 : 1) *
        Math.min(40, Math.max(22, dist * 0.22))
      : 0;
  const lift = Math.min(96, Math.max(50, dist * 0.38));
  const ctrlX = (startX + endX) / 2 + sideBow;
  const ctrlY = Math.min(startY, endY) - lift;

  const progress = useSharedValue(0);
  const impact = useSharedValue(0);
  const arrivedRef = useRef(false);

  useEffect(() => {
    const notifyArrive = () => {
      if (arrivedRef.current) return;
      arrivedRef.current = true;
      onArrive?.(meteor.id, meteor.targetIndex);
    };

    const notifyDone = () => {
      notifyArrive();
      onComplete(meteor.id);
    };

    // Head hits 1.0 at exactly HEAD_ARRIVE_MS, then tail zips cleanly into target
    progress.value = withSequence(
      withTiming(1, { duration: HEAD_ARRIVE_MS, easing: Easing.out(Easing.quad) }),
      withTiming(1 + MAX_TAIL_LAG, { duration: TAIL_FINISH_MS, easing: Easing.out(Easing.quad) })
    );

    // Landing shockwave triggered as head arrives
    impact.value = withDelay(
      HEAD_ARRIVE_MS - 12,
      withTiming(1, { duration: IMPACT_DURATION_MS, easing: Easing.out(Easing.cubic) })
    );

    const arriveTimer = setTimeout(notifyArrive, HEAD_ARRIVE_MS);
    const doneTimer = setTimeout(notifyDone, HEAD_ARRIVE_MS + IMPACT_DURATION_MS + 30);

    return () => {
      clearTimeout(arriveTimer);
      clearTimeout(doneTimer);
    };
  }, [impact, meteor.id, meteor.targetIndex, onArrive, onComplete, progress]);

  // Unified head worklet (moves icon + glowing halo + star together in 1 transform!)
  const headHalf = iconSize / 2;
  const headStyle = useAnimatedStyle(() => {
    const p = progress.value;
    if (p >= 1.03) return { opacity: 0 };
    const u = p > 1 ? 1 : p;
    const pt = bezierPoint(u, startX, startY, ctrlX, ctrlY, endX, endY);
    // Smooth grow-in during first 65% of flight, settle to 1.0 on landing
    const s = u < 0.65 ? 0.48 + (u / 0.65) * 0.66 : 1.14 - ((u - 0.65) / 0.35) * 0.14;
    return {
      opacity: 1,
      transform: [
        { translateX: pt.x - headHalf },
        { translateY: pt.y - headHalf },
        { scale: s },
      ],
    };
  });

  // Unified landing ring + soft spotlight flash
  const ringSize = Math.max(cellW, cellH) * 0.94;
  const ringHalf = ringSize / 2;
  const landingRingStyle = useAnimatedStyle(() => {
    const v = impact.value;
    if (v <= 0 || v >= 1) return { opacity: 0 };
    return {
      opacity: (1 - v) * 0.92,
      transform: [
        { translateX: endX - ringHalf },
        { translateY: endY - ringHalf },
        { scale: 0.42 + 1.25 * v },
      ],
    };
  });

  const tailHeadBase = Math.max(15, Math.min(22, iconSize * 0.54));
  const sparkRadius = Math.max(cellW, cellH) * 0.72;
  const activeTrailSteps = lightweight ? TRAIL_STEPS.slice(0, 3) : TRAIL_STEPS;

  return (
    <View style={StyleSheet.absoluteFillObject} pointerEvents="none">
      {/* Curved shooting-star tail orbs (no Android elevation shadow overhead!) */}
      {activeTrailSteps
        .slice()
        .reverse()
        .map((step, revIdx) => {
          const idx = activeTrailSteps.length - 1 - revIdx;
          const color = palette.tail[Math.min(idx, palette.tail.length - 1)];
          const orbSize = Math.max(6, tailHeadBase * step.sizeFactor);
          return (
            <TrailOrb
              key={idx}
              progress={progress}
              lag={step.lag}
              baseSize={orbSize}
              baseOpacity={step.opacity}
              color={color}
              startX={startX}
              startY={startY}
              ctrlX={ctrlX}
              ctrlY={ctrlY}
              endX={endX}
              endY={endY}
            />
          );
        })}

      {/* Expanding shockwave ring + soft golden fill on touchdown */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.impactRing,
          {
            width: ringSize,
            height: ringSize,
            borderRadius: ringHalf,
            borderColor: palette.ring,
            backgroundColor: palette.cellFlashBg,
          },
          landingRingStyle,
        ]}
      />

      {/* 4 radial landing sparkles (skipped when 4+ meteors fly concurrently for locked 60fps) */}
      {!lightweight
        ? SPARK_ANGLES.map((angle, idx) => (
            <ImpactSpark
              key={idx}
              impact={impact}
              angle={angle}
              endX={endX}
              endY={endY}
              radius={sparkRadius}
              color={palette.spark}
              accentColor={palette.sparkAccent}
            />
          ))
        : null}

      {/* Unified flying item + luminous halo + star glint */}
      <Animated.View
        pointerEvents="none"
        style={[styles.headItem, { width: iconSize, height: iconSize }, headStyle]}
      >
        <View
          style={[
            styles.headHalo,
            {
              width: iconSize * 1.18,
              height: iconSize * 1.18,
              borderRadius: iconSize,
              backgroundColor: palette.headOuter,
              borderColor: palette.headHalo,
            },
          ]}
        />
        <View style={styles.headStarPin}>
          <StarSparkle size={22} color={palette.ring} coreColor={palette.headCore} />
        </View>
        {renderIcon(meteor.itemId, iconSize)}
      </Animated.View>
    </View>
  );
});

export const SpawnMeteorOverlay: React.FC<SpawnMeteorOverlayProps> = React.memo(
  ({ meteors, renderIcon, onArrive, onComplete }) => {
    if (meteors.length === 0) return null;
    const lightweight = meteors.length >= 4;

    return (
      <View style={styles.overlay} pointerEvents="none">
        {meteors.map((m) => (
          <MeteorFlightItem
            key={m.id}
            meteor={m}
            lightweight={lightweight}
            renderIcon={renderIcon}
            onArrive={onArrive}
            onComplete={onComplete}
          />
        ))}
      </View>
    );
  }
);

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 120,
    overflow: 'visible',
  },
  trailOrb: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
  impactRing: {
    position: 'absolute',
    left: 0,
    top: 0,
    borderWidth: 3.5,
  },
  impactSpark: {
    position: 'absolute',
    left: 0,
    top: 0,
    borderRadius: 2,
    borderWidth: 1,
  },
  starWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  headStarPin: {
    position: 'absolute',
    top: -4,
    right: -4,
    zIndex: 6,
  },
  headItem: {
    position: 'absolute',
    left: 0,
    top: 0,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 5,
  },
  headHalo: {
    position: 'absolute',
    borderWidth: 2,
  },
});
