import React, { useEffect, useRef } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  runOnJS,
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

const HEAD_ARRIVE_MS = 380;
const TAIL_FINISH_MS = 170;
const IMPACT_DURATION_MS = 460;
const MAX_TAIL_LAG = 0.38;

const TRAIL_STEPS = [
  { lag: 0.025, sizeFactor: 1.0, opacity: 0.96 },
  { lag: 0.055, sizeFactor: 0.92, opacity: 0.90 },
  { lag: 0.088, sizeFactor: 0.84, opacity: 0.84 },
  { lag: 0.122, sizeFactor: 0.76, opacity: 0.78 },
  { lag: 0.158, sizeFactor: 0.68, opacity: 0.70 },
  { lag: 0.196, sizeFactor: 0.60, opacity: 0.62 },
  { lag: 0.236, sizeFactor: 0.52, opacity: 0.54 },
  { lag: 0.278, sizeFactor: 0.44, opacity: 0.44 },
  { lag: 0.322, sizeFactor: 0.36, opacity: 0.34 },
  { lag: 0.368, sizeFactor: 0.28, opacity: 0.24 },
];

const SPARK_ANGLES = [0, 60, 120, 180, 240, 300].map((deg) => (deg * Math.PI) / 180);

const PALETTES = {
  gold: {
    headCore: '#FFFFFF',
    headHalo: 'rgba(253, 224, 71, 0.75)',
    headOuter: 'rgba(251, 146, 60, 0.36)',
    tail: [
      '#FFFDF0',
      '#FEF9C3',
      '#FDE047',
      '#FCD34D',
      '#FBBF24',
      '#FB923C',
      '#FB923C',
      '#F97316',
      '#F59E0B',
      '#EA580C',
    ],
    ring: '#FEF08A',
    ringGlow: 'rgba(251, 191, 36, 0.55)',
    cellFlashBg: 'rgba(254, 240, 138, 0.36)',
    cellFlashBorder: '#FFFFFF',
    spark: '#FFFBEB',
    sparkAccent: '#F59E0B',
  },
  lucky: {
    headCore: '#FFFFFF',
    headHalo: 'rgba(244, 114, 182, 0.78)',
    headOuter: 'rgba(56, 189, 248, 0.38)',
    tail: [
      '#FFFFFF',
      '#FCE7F3',
      '#F9A8D4',
      '#F472B6',
      '#FDE047',
      '#38BDF8',
      '#38BDF8',
      '#818CF8',
      '#A78BFA',
      '#C084FC',
    ],
    ring: '#FDE047',
    ringGlow: 'rgba(244, 114, 182, 0.6)',
    cellFlashBg: 'rgba(253, 224, 71, 0.35)',
    cellFlashBorder: '#FDF2F8',
    spark: '#FFFFFF',
    sparkAccent: '#EC4899',
  },
  frost: {
    headCore: '#FFFFFF',
    headHalo: 'rgba(125, 211, 252, 0.80)',
    headOuter: 'rgba(253, 224, 71, 0.34)',
    tail: [
      '#FFFFFF',
      '#E0F2FE',
      '#BAE6FD',
      '#7DD3FC',
      '#FEF08A',
      '#38BDF8',
      '#38BDF8',
      '#0EA5E9',
      '#0284C7',
      '#6366F1',
    ],
    ring: '#E0F2FE',
    ringGlow: 'rgba(56, 189, 248, 0.58)',
    cellFlashBg: 'rgba(224, 242, 254, 0.36)',
    cellFlashBorder: '#FFFFFF',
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

/** 4-point star sparkle built from two crisp tapered bars (zero SVG overhead) */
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
    const animStyle = useAnimatedStyle(() => {
      const p = progress.value;
      const headU = Math.min(1, p);
      const u = Math.max(0, Math.min(1, p - lag));
      const pt = bezierPoint(u, startX, startY, ctrlX, ctrlY, endX, endY);
      const gap = headU - u;
      // Show only once meteor has left origin, and smoothly zip/fade into target on arrival
      const visibility = p <= 0.01 || gap <= 0.004 ? 0 : Math.min(1, gap / (lag * 0.55));
      const startFade = Math.min(1, u * 6);
      const scale = 0.55 + 0.55 * (1 - Math.max(0, p - 1) / MAX_TAIL_LAG);

      return {
        opacity: baseOpacity * visibility * (0.25 + 0.75 * startFade),
        transform: [
          { translateX: pt.x - baseSize / 2 },
          { translateY: pt.y - baseSize / 2 },
          { scale: Math.max(0.2, scale) },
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
            borderRadius: baseSize / 2,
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
  const size = 9;

  const animStyle = useAnimatedStyle(() => {
    const v = impact.value;
    if (v <= 0 || v >= 1) {
      return { opacity: 0 };
    }
    const dist = radius * (0.25 + 0.95 * v);
    const fade = v < 0.25 ? v / 0.25 : 1 - (v - 0.25) / 0.75;
    return {
      opacity: fade,
      transform: [
        { translateX: endX + cos * dist - size / 2 },
        { translateY: endY + sin * dist - size / 2 },
        { rotate: `${45 + v * 90}deg` },
        { scale: 1.15 - 0.5 * v },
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
  renderIcon: (itemId: string, size: number) => React.ReactNode;
  onArrive?: (id: string, targetIndex: number) => void;
  onComplete: (id: string) => void;
}> = ({ meteor, renderIcon, onArrive, onComplete }) => {
  const { startX, startY, endX, endY, iconSize, cellW, cellH, variant = 'gold' } = meteor;
  const palette = PALETTES[variant];

  const dx = endX - startX;
  const dy = endY - startY;
  const dist = Math.hypot(dx, dy);

  // Graceful parabolic arc curving upward; add subtle side bow for vertical shots
  const sideBow =
    Math.abs(dx) < cellW * 0.75
      ? (startX > endX ? -1 : startX < endX ? 1 : startX > cellW * 3 ? -1 : 1) *
        Math.min(44, Math.max(24, dist * 0.24))
      : 0;
  const lift = Math.min(104, Math.max(54, dist * 0.42));
  const ctrlX = (startX + endX) / 2 + sideBow;
  const ctrlY = Math.min(startY, endY) - lift;

  const progress = useSharedValue(0);
  const launch = useSharedValue(0);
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

    // Origin launch ring pop
    launch.value = withTiming(1, { duration: 300, easing: Easing.out(Easing.cubic) });

    // Sweeping comet head + tail along Bézier arc:
    // Head hits 1.0 at exactly HEAD_ARRIVE_MS, then tail zips cleanly into target
    progress.value = withSequence(
      withTiming(1, { duration: HEAD_ARRIVE_MS, easing: Easing.out(Easing.quad) }),
      withTiming(1 + MAX_TAIL_LAG, { duration: TAIL_FINISH_MS, easing: Easing.out(Easing.quad) })
    );

    // Landing shockwave & cell spotlight triggered as head arrives
    impact.value = withDelay(
      HEAD_ARRIVE_MS - 15,
      withTiming(1, { duration: IMPACT_DURATION_MS, easing: Easing.out(Easing.cubic) })
    );

    // Reveal the real cell item right when the comet head touches down
    const arriveTimer = setTimeout(notifyArrive, HEAD_ARRIVE_MS);
    const doneTimer = setTimeout(notifyDone, HEAD_ARRIVE_MS + IMPACT_DURATION_MS + 40);

    return () => {
      clearTimeout(arriveTimer);
      clearTimeout(doneTimer);
    };
  }, [impact, launch, meteor.id, meteor.targetIndex, onArrive, onComplete, progress]);

  // Subtle squash-pop on the flying icon near arrival
  const headPulse = useSharedValue(0.42);
  useEffect(() => {
    headPulse.value = withSequence(
      withTiming(1.16, { duration: Math.round(HEAD_ARRIVE_MS * 0.65), easing: Easing.out(Easing.back(1.6)) }),
      withTiming(1.0, { duration: Math.round(HEAD_ARRIVE_MS * 0.35), easing: Easing.inOut(Easing.ease) })
    );
  }, [headPulse]);

  const launchRingStyle = useAnimatedStyle(() => {
    const v = launch.value;
    const size = Math.max(cellW, cellH) * 0.92;
    return {
      opacity: v >= 1 ? 0 : (1 - v) * 0.9,
      transform: [
        { translateX: startX - size / 2 },
        { translateY: startY - size / 2 },
        { scale: 0.45 + 0.85 * v },
      ],
    };
  });

  const headStyle = useAnimatedStyle(() => {
    const p = progress.value;
    const u = Math.min(1, p);
    const pt = bezierPoint(u, startX, startY, ctrlX, ctrlY, endX, endY);
    const hideAfterLand = p >= 1.03 ? 0 : 1;
    return {
      opacity: hideAfterLand,
      transform: [
        { translateX: pt.x - iconSize / 2 },
        { translateY: pt.y - iconSize / 2 },
        { scale: headPulse.value },
      ],
    };
  });

  const headStarStyle = useAnimatedStyle(() => {
    const p = progress.value;
    const u = Math.min(1, p);
    const pt = bezierPoint(u, startX, startY, ctrlX, ctrlY, endX, endY);
    const fade = p >= 1.0 ? Math.max(0, 1 - (p - 1.0) / 0.14) : 1;
    return {
      opacity: fade,
      transform: [
        { translateX: pt.x - 17 },
        { translateY: pt.y - 17 },
        { rotate: `${u * 260}deg` },
        { scale: 0.85 + 0.35 * Math.sin(u * Math.PI) },
      ],
    };
  });

  const landingFlashStyle = useAnimatedStyle(() => {
    const v = impact.value;
    if (v <= 0 || v >= 1) return { opacity: 0 };
    const opacity = v < 0.2 ? v / 0.2 : 1 - (v - 0.2) / 0.8;
    return {
      opacity,
      transform: [{ scale: 0.9 + 0.16 * Math.min(1, v * 3) }],
    };
  });

  const landingRingStyle = useAnimatedStyle(() => {
    const v = impact.value;
    if (v <= 0 || v >= 1) return { opacity: 0 };
    const ringSize = Math.max(cellW, cellH) * 0.96;
    return {
      opacity: (1 - v) * 0.95,
      transform: [
        { translateX: endX - ringSize / 2 },
        { translateY: endY - ringSize / 2 },
        { scale: 0.4 + 1.35 * v },
      ],
    };
  });

  const outerRingSize = Math.max(cellW, cellH) * 0.92;
  const impactRingSize = Math.max(cellW, cellH) * 0.96;
  const tailHeadBase = Math.max(16, Math.min(24, iconSize * 0.56));
  const sparkRadius = Math.max(cellW, cellH) * 0.78;

  return (
    <View style={StyleSheet.absoluteFillObject} pointerEvents="none">
      {/* Launch flash ring on generator */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.launchRing,
          {
            width: outerRingSize,
            height: outerRingSize,
            borderRadius: outerRingSize / 2,
            borderColor: palette.ring,
            backgroundColor: palette.ringGlow,
          },
          launchRingStyle,
        ]}
      />

      {/* Curved shooting-star tail orbs (oldest drawn beneath head) */}
      {TRAIL_STEPS.slice()
        .reverse()
        .map((step, revIdx) => {
          const idx = TRAIL_STEPS.length - 1 - revIdx;
          const color = palette.tail[Math.min(idx, palette.tail.length - 1)];
          const orbSize = Math.max(5, tailHeadBase * step.sizeFactor);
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

      {/* Destination cell spotlight flash on impact */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.landingCellFlash,
          {
            width: cellW + 2,
            height: cellH + 2,
            left: endX - (cellW + 2) / 2,
            top: endY - (cellH + 2) / 2,
            backgroundColor: palette.cellFlashBg,
            borderColor: palette.cellFlashBorder,
          },
          landingFlashStyle,
        ]}
      />

      {/* Expanding shockwave ring on impact */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.impactRing,
          {
            width: impactRingSize,
            height: impactRingSize,
            borderRadius: impactRingSize / 2,
            borderColor: palette.ring,
          },
          landingRingStyle,
        ]}
      />

      {/* 6 radial landing diamond sparkles */}
      {SPARK_ANGLES.map((angle, idx) => (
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
      ))}

      {/* Glowing rotating star core leading the meteor */}
      <Animated.View pointerEvents="none" style={[styles.headStar, headStarStyle]}>
        <StarSparkle size={34} color={palette.ring} coreColor={palette.headCore} />
      </Animated.View>

      {/* Flying spawned item wrapped in luminous halo */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.headItem,
          { width: iconSize, height: iconSize },
          headStyle,
        ]}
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
        {renderIcon(meteor.itemId, iconSize)}
      </Animated.View>
    </View>
  );
};

export const SpawnMeteorOverlay: React.FC<SpawnMeteorOverlayProps> = ({
  meteors,
  renderIcon,
  onArrive,
  onComplete,
}) => {
  if (meteors.length === 0) return null;

  return (
    <View style={styles.overlay} pointerEvents="none">
      {meteors.map((m) => (
        <MeteorFlightItem
          key={m.id}
          meteor={m}
          renderIcon={renderIcon}
          onArrive={onArrive}
          onComplete={onComplete}
        />
      ))}
    </View>
  );
};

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
    ...Platform.select({
      ios: {
        shadowColor: '#FDE047',
        shadowOpacity: 0.75,
        shadowRadius: 6,
        shadowOffset: { width: 0, height: 0 },
      },
      android: { elevation: 3 },
      web: { boxShadow: '0 0 8px rgba(253, 224, 71, 0.8)' },
    }),
  },
  launchRing: {
    position: 'absolute',
    left: 0,
    top: 0,
    borderWidth: 3,
  },
  landingCellFlash: {
    position: 'absolute',
    borderRadius: 10,
    borderWidth: 2.5,
    ...Platform.select({
      ios: {
        shadowColor: '#FDE047',
        shadowOpacity: 0.85,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 0 },
      },
      android: { elevation: 5 },
      web: { boxShadow: '0 0 14px rgba(253, 224, 71, 0.9)' },
    }),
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
  headStar: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 4,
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
