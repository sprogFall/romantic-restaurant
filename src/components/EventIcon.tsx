import React from 'react';
import { Image, ImageStyle, StyleProp, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  Line,
  LinearGradient,
  Path,
  Polygon,
  Rect,
  Stop,
  Text as SvgText,
} from 'react-native-svg';
import { EVENT_PNG_IMAGES } from '../game/eventAssets';

interface EventIconProps {
  id: string;
  size: number;
  style?: StyleProp<ImageStyle>;
  silhouette?: boolean;
}

/**
 * Renders our glossy generated PNG sprites when available, and richly shaded
 * custom vector illustrations (react-native-svg) for the holiday & sleigh chains.
 */
export const EventIcon: React.FC<EventIconProps> = ({ id, size, style, silhouette }) => {
  const png = EVENT_PNG_IMAGES[id];
  if (png && !silhouette) {
    return (
      <Image
        source={png}
        style={[{ width: size, height: size }, style]}
        resizeMode="contain"
      />
    );
  }

  if (silhouette) {
    return (
      <Svg width={size} height={size} viewBox="0 0 64 64">
        {id === 's_ufo' ? (
          <G fill="#1F5132" opacity={0.72}>
            <Ellipse cx="32" cy="38" rx="24" ry="10" />
            <Path d="M18 35 C18 20, 46 20, 46 35 Z" />
          </G>
        ) : (
          <G fill="#5C3B1E" opacity={0.62}>
            <Path d="M18 44 L18 26 C18 22 28 22 28 26 L28 36 L44 36 C50 36 52 46 44 46 L18 46 Z" />
            <Circle cx="30" cy="18" r="7" />
          </G>
        )}
      </Svg>
    );
  }

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} viewBox="0 0 64 64">
        <Defs>
          <LinearGradient id="redGloss" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#FF6B6B" />
            <Stop offset="0.55" stopColor="#E11D48" />
            <Stop offset="1" stopColor="#9F1239" />
          </LinearGradient>
          <LinearGradient id="goldGloss" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#FEF08A" />
            <Stop offset="0.5" stopColor="#F59E0B" />
            <Stop offset="1" stopColor="#B45309" />
          </LinearGradient>
          <LinearGradient id="greenGloss" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#4ADE80" />
            <Stop offset="1" stopColor="#15803D" />
          </LinearGradient>
          <LinearGradient id="brownLeather" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#F59E0B" />
            <Stop offset="1" stopColor="#92400E" />
          </LinearGradient>
        </Defs>

        {id === 'w_cane' && (
          <G>
            <Path d="M26 54 L26 22 C26 11 44 11 44 22" stroke="#7F1D1D" strokeWidth="14" strokeLinecap="round" fill="none" />
            <Path d="M26 54 L26 22 C26 11 44 11 44 22" stroke="#FFFFFF" strokeWidth="10" strokeLinecap="round" fill="none" />
            <Path d="M26 54 L26 22 C26 11 44 11 44 22" stroke="#EF4444" strokeWidth="10" strokeLinecap="round" strokeDasharray="6 7" fill="none" />
            <Path d="M18 30 C13 24 22 20 26 28 C30 20 39 24 34 30 Z" fill="url(#redGloss)" stroke="#7F1D1D" strokeWidth="2" />
            <Circle cx="26" cy="28" r="3.5" fill="#FDE047" />
          </G>
        )}

        {id === 'w_bauble' && (
          <G>
            <Rect x="27" y="10" width="10" height="8" rx="2" fill="url(#goldGloss)" stroke="#78350F" strokeWidth="2" />
            <Circle cx="32" cy="36" r="20" fill="url(#redGloss)" stroke="#7F1D1D" strokeWidth="2.5" />
            <Path d="M14 36 Q32 45 50 36" stroke="#FDE047" strokeWidth="4" fill="none" />
            <Ellipse cx="24" cy="26" rx="5" ry="3" fill="#FFFFFF" opacity="0.65" transform="rotate(-25 24 26)" />
            <Circle cx="20" cy="18" r="5" fill="#22C55E" stroke="#14532D" strokeWidth="1.5" />
            <Circle cx="26" cy="15" r="2.6" fill="#EF4444" />
          </G>
        )}

        {id === 'w_earmuffs' && (
          <G>
            <Path d="M14 36 C14 14 50 14 50 36" stroke="#15803D" strokeWidth="6" fill="none" />
            <Path d="M22 20 L18 10 M18 14 L14 12 M42 20 L46 10 M46 14 L50 12" stroke="#92400E" strokeWidth="3.5" strokeLinecap="round" />
            <Circle cx="15" cy="40" r="11" fill="url(#redGloss)" stroke="#7F1D1D" strokeWidth="2" />
            <Circle cx="49" cy="40" r="11" fill="url(#redGloss)" stroke="#7F1D1D" strokeWidth="2" />
            <Circle cx="15" cy="40" r="6" fill="#FEF2F2" />
            <Circle cx="49" cy="40" r="6" fill="#FEF2F2" />
          </G>
        )}

        {id === 'w_mitten' && (
          <G>
            <Path d="M22 50 L22 26 C22 14 42 14 42 26 L42 30 L49 27 C54 25 56 32 51 36 L42 42 L42 50 Z" fill="#FFFBEB" stroke="#9F1239" strokeWidth="2.5" strokeLinejoin="round" />
            <Rect x="19" y="45" width="26" height="9" rx="4" fill="url(#redGloss)" stroke="#7F1D1D" strokeWidth="2" />
            <Circle cx="32" cy="30" r="3" fill="#EF4444" />
            <Circle cx="27" cy="32" r="2.2" fill="#22C55E" />
            <Circle cx="37" cy="32" r="2.2" fill="#22C55E" />
          </G>
        )}

        {id === 'w_stocking' && (
          <G>
            <Rect x="22" y="10" width="12" height="12" rx="2" fill="#22C55E" stroke="#14532D" strokeWidth="2" />
            <Rect x="31" y="12" width="10" height="10" rx="2" fill="#FACC15" stroke="#78350F" strokeWidth="2" />
            <Path d="M20 22 L40 22 L40 42 C40 52 50 52 50 56 C50 61 24 61 18 55 C14 51 20 46 20 40 Z" fill="url(#redGloss)" stroke="#7F1D1D" strokeWidth="2.5" strokeLinejoin="round" />
            <Rect x="17" y="18" width="26" height="9" rx="4" fill="#FFFFFF" stroke="#9F1239" strokeWidth="2" />
          </G>
        )}

        {id === 'w_hat' && (
          <G>
            <Path d="M12 46 C14 18 38 12 52 28 L46 46 Z" fill="url(#redGloss)" stroke="#7F1D1D" strokeWidth="2.5" strokeLinejoin="round" />
            <Rect x="9" y="42" width="42" height="12" rx="6" fill="#FFFFFF" stroke="#9F1239" strokeWidth="2" />
            <Circle cx="52" cy="31" r="6" fill="#FFFFFF" stroke="#9F1239" strokeWidth="2" />
            <Ellipse cx="24" cy="28" rx="6" ry="3" fill="#FFFFFF" opacity="0.35" transform="rotate(-35 24 28)" />
          </G>
        )}

        {id === 'w_boots' && (
          <G>
            <Path d="M16 18 L34 18 L34 38 L46 40 C52 41 53 52 45 53 L16 53 Z" fill="url(#redGloss)" stroke="#7F1D1D" strokeWidth="2.5" strokeLinejoin="round" />
            <Rect x="14" y="14" width="22" height="8" rx="4" fill="#FFFFFF" stroke="#9F1239" strokeWidth="2" />
            <Rect x="14" y="50" width="35" height="6" rx="3" fill="#78350F" />
            <Circle cx="34" cy="34" r="4" fill="url(#goldGloss)" stroke="#78350F" strokeWidth="1.5" />
          </G>
        )}

        {id === 'w_gen_yarn' && (
          <G>
            <Circle cx="24" cy="24" r="10" fill="#EF4444" stroke="#7F1D1D" strokeWidth="2" />
            <Circle cx="40" cy="22" r="10" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="2" />
            <Circle cx="34" cy="28" r="9" fill="#22C55E" stroke="#14532D" strokeWidth="2" />
            <Path d="M10 30 L54 30 L48 54 L16 54 Z" fill="url(#brownLeather)" stroke="#78350F" strokeWidth="2.5" strokeLinejoin="round" />
            <Line x1="16" y1="38" x2="48" y2="38" stroke="#78350F" strokeWidth="2" />
            <Line x1="18" y1="46" x2="46" y2="46" stroke="#78350F" strokeWidth="2" />
          </G>
        )}

        {id === 'w_yarn' && (
          <G>
            <Circle cx="23" cy="36" r="14" fill="#FFFFFF" stroke="#64748B" strokeWidth="2" />
            <Path d="M14 28 Q24 38 33 30 M13 40 Q23 32 34 42" stroke="#CBD5E1" strokeWidth="2" fill="none" />
            <Circle cx="40" cy="38" r="14" fill="url(#redGloss)" stroke="#7F1D1D" strokeWidth="2" />
            <Path d="M31 30 Q41 42 50 32 M30 43 Q40 34 51 44" stroke="#FCA5A5" strokeWidth="2" fill="none" />
          </G>
        )}

        {id === 's_sleigh' && (
          <G>
            <Path d="M10 48 L50 48 C56 48 58 42 53 39" stroke="url(#goldGloss)" strokeWidth="4.5" strokeLinecap="round" fill="none" />
            <Path d="M14 30 L48 30 L46 44 L16 44 Z" fill="url(#redGloss)" stroke="#7F1D1D" strokeWidth="2.5" />
            <Circle cx="30" cy="22" r="8" fill="#FDE68A" stroke="#78350F" strokeWidth="2" />
            <Path d="M22 18 C24 8 36 8 38 18 Z" fill="#EF4444" stroke="#7F1D1D" strokeWidth="1.5" />
            <Circle cx="39" cy="14" r="3" fill="#FFFFFF" />
            <Circle cx="24" cy="24" r="5" fill="#FFFFFF" />
            <Circle cx="36" cy="24" r="5" fill="#FFFFFF" />
          </G>
        )}

        {id === 's_truck' && (
          <G>
            <Rect x="10" y="24" width="22" height="18" rx="3" fill="#22C55E" stroke="#14532D" strokeWidth="2" />
            <Rect x="18" y="16" width="12" height="10" rx="2" fill="#FACC15" stroke="#78350F" strokeWidth="2" />
            <Path d="M8 34 L34 34 L38 22 L52 22 L56 34 L56 44 L8 44 Z" fill="url(#redGloss)" stroke="#7F1D1D" strokeWidth="2.5" strokeLinejoin="round" />
            <Rect x="40" y="25" width="10" height="8" rx="1.5" fill="#BAE6FD" stroke="#0369A1" strokeWidth="1.5" />
            <Circle cx="20" cy="46" r="7" fill="#1E293B" stroke="#FFFFFF" strokeWidth="2" />
            <Circle cx="46" cy="46" r="7" fill="#1E293B" stroke="#FFFFFF" strokeWidth="2" />
          </G>
        )}

        {id === 's_balloon' && (
          <G>
            <Line x1="25" y1="40" x2="27" y2="49" stroke="#78350F" strokeWidth="2" />
            <Line x1="39" y1="40" x2="37" y2="49" stroke="#78350F" strokeWidth="2" />
            <Rect x="25" y="48" width="14" height="10" rx="2" fill="url(#brownLeather)" stroke="#78350F" strokeWidth="2" />
            <Circle cx="32" cy="24" r="18" fill="url(#redGloss)" stroke="#7F1D1D" strokeWidth="2.5" />
            <Ellipse cx="32" cy="24" rx="8" ry="18" fill="#FEF3C7" opacity="0.85" />
            <Circle cx="32" cy="22" r="4" fill="#EF4444" />
          </G>
        )}

        {id === 's_plane' && (
          <G>
            <Path d="M12 36 L52 36 L44 26 L20 26 Z" fill="url(#goldGloss)" stroke="#78350F" strokeWidth="2" />
            <Ellipse cx="32" cy="34" rx="24" ry="8" fill="url(#redGloss)" stroke="#7F1D1D" strokeWidth="2.5" />
            <Rect x="16" y="18" width="32" height="6" rx="3" fill="#EF4444" stroke="#7F1D1D" strokeWidth="2" />
            <Circle cx="32" cy="26" r="6" fill="#FDE68A" stroke="#78350F" strokeWidth="1.5" />
            <Ellipse cx="56" cy="34" rx="3" ry="10" fill="#CBD5E1" stroke="#475569" strokeWidth="1.5" />
          </G>
        )}

        {id === 's_rocket' && (
          <G>
            <Polygon points="16,46 8,54 24,52" fill="#F59E0B" />
            <Path d="M18 46 C26 16 42 10 54 12 C56 26 48 40 24 50 Z" fill="#FFFFFF" stroke="#7F1D1D" strokeWidth="2.5" strokeLinejoin="round" />
            <Path d="M40 12 C48 11 54 12 54 12 C54 12 53 20 50 26 L36 16 Z" fill="url(#redGloss)" />
            <Circle cx="37" cy="31" r="7" fill="#7DD3FC" stroke="#0369A1" strokeWidth="2" />
            <Circle cx="37" cy="30" r="4" fill="#FDE68A" />
          </G>
        )}

        {id === 's_ufo' && (
          <G>
            <Path d="M18 32 C18 14 46 14 46 32 Z" fill="#BAE6FD" stroke="#0284C7" strokeWidth="2.5" />
            <Circle cx="32" cy="25" r="6" fill="#FDE68A" stroke="#78350F" strokeWidth="1.5" />
            <Path d="M26 21 C28 15 36 15 38 21 Z" fill="#EF4444" />
            <Ellipse cx="32" cy="36" rx="26" ry="10" fill="url(#greenGloss)" stroke="#14532D" strokeWidth="2.5" />
            <Circle cx="16" cy="37" r="3" fill="#FEF08A" />
            <Circle cx="32" cy="40" r="3" fill="#FEF08A" />
            <Circle cx="48" cy="37" r="3" fill="#FEF08A" />
          </G>
        )}

        {id === 's_cat_collector' && (
          <G>
            <Path d="M20 22 L12 10 M44 22 L52 10" stroke="#78350F" strokeWidth="4" strokeLinecap="round" />
            <Circle cx="32" cy="34" r="18" fill="#CBD5E1" stroke="#475569" strokeWidth="2.5" />
            <Circle cx="25" cy="32" r="4" fill="#0F766E" />
            <Circle cx="39" cy="32" r="4" fill="#0F766E" />
            <Polygon points="29,39 35,39 32,43" fill="#F43F5E" />
            <Rect x="16" y="46" width="32" height="9" rx="4" fill="url(#redGloss)" stroke="#7F1D1D" strokeWidth="1.5" />
          </G>
        )}

        {id === 's_cat_vip' && (
          <G>
            <Polygon points="14,22 18,6 28,18" fill="#CBD5E1" stroke="#334155" strokeWidth="2.5" />
            <Polygon points="50,22 46,6 36,18" fill="#CBD5E1" stroke="#334155" strokeWidth="2.5" />
            <Circle cx="32" cy="34" r="20" fill="#E2E8F0" stroke="#334155" strokeWidth="2.5" />
            <Circle cx="23" cy="31" r="8" fill="#1E293B" stroke="url(#goldGloss)" strokeWidth="2.5" />
            <Circle cx="41" cy="31" r="8" fill="#1E293B" stroke="url(#goldGloss)" strokeWidth="2.5" />
            <SvgText x="23" y="34.5" fontSize="10" fontWeight="bold" fill="#FACC15" textAnchor="middle">$</SvgText>
            <SvgText x="41" y="34.5" fontSize="10" fontWeight="bold" fill="#FACC15" textAnchor="middle">$</SvgText>
            <Path d="M24 44 Q32 50 40 44" stroke="#E11D48" strokeWidth="2.5" fill="none" strokeLinecap="round" />
            <Rect x="12" y="48" width="40" height="10" rx="5" fill="url(#redGloss)" stroke="#7F1D1D" strokeWidth="2" />
          </G>
        )}

        {(id === 's_chest' || id === 'ui_gift_chest') && (
          <G>
            <Rect x="10" y="24" width="44" height="30" rx="6" fill="url(#goldGloss)" stroke="#78350F" strokeWidth="2.5" />
            <Path d="M10 30 C10 14 54 14 54 30 Z" fill={id === 'ui_gift_chest' ? 'url(#greenGloss)' : '#B45309'} stroke="#78350F" strokeWidth="2.5" />
            <Rect x="28" y="18" width="8" height="36" fill="url(#redGloss)" />
            <Rect x="26" y="31" width="12" height="10" rx="2" fill="#FEF08A" stroke="#78350F" strokeWidth="2" />
            <Circle cx="24" cy="14" r="5" fill="#EF4444" />
            <Circle cx="40" cy="14" r="5" fill="#EF4444" />
          </G>
        )}

        {id === 'ui_backpack' && (
          <G>
            <Path d="M22 18 C22 9 42 9 42 18" stroke="#78350F" strokeWidth="5" fill="none" />
            <Rect x="12" y="18" width="40" height="38" rx="12" fill="url(#brownLeather)" stroke="#78350F" strokeWidth="2.5" />
            <Rect x="18" y="34" width="28" height="16" rx="5" fill="#FBBF24" stroke="#78350F" strokeWidth="2" />
            <Rect x="28" y="28" width="8" height="10" rx="2" fill="#FEF08A" stroke="#78350F" strokeWidth="1.5" />
          </G>
        )}

        {id === 'ui_checklist' && (
          <G>
            <Rect x="12" y="12" width="40" height="44" rx="7" fill="#38BDF8" stroke="#0369A1" strokeWidth="2.5" />
            <Rect x="17" y="17" width="30" height="34" rx="3" fill="#FFFBEB" />
            <Rect x="23" y="8" width="18" height="9" rx="3" fill="url(#goldGloss)" stroke="#78350F" strokeWidth="2" />
            <Line x1="28" y1="25" x2="42" y2="25" stroke="#94A3B8" strokeWidth="2.5" strokeLinecap="round" />
            <Line x1="28" y1="34" x2="42" y2="34" stroke="#94A3B8" strokeWidth="2.5" strokeLinecap="round" />
            <Line x1="28" y1="43" x2="42" y2="43" stroke="#94A3B8" strokeWidth="2.5" strokeLinecap="round" />
            <Circle cx="23" cy="25" r="2.5" fill="#22C55E" />
            <Circle cx="23" cy="34" r="2.5" fill="#22C55E" />
            <Circle cx="23" cy="43" r="2.5" fill="#22C55E" />
          </G>
        )}

        {id === 'ui_cookie_tree' && (
          <G>
            <Polygon points="32,8 12,34 22,34 10,50 54,50 42,34 52,34" fill="url(#greenGloss)" stroke="#FFFFFF" strokeWidth="4" strokeLinejoin="round" />
            <Rect x="27" y="48" width="10" height="9" rx="2" fill="#92400E" />
            <Circle cx="32" cy="14" r="4" fill="#FACC15" />
            <Circle cx="26" cy="30" r="3" fill="#EF4444" />
            <Circle cx="38" cy="38" r="3" fill="#F472B6" />
            <Circle cx="24" cy="43" r="3" fill="#38BDF8" />
          </G>
        )}
      </Svg>
    </View>
  );
};
