import React, { useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { LinearGradient } from 'expo-linear-gradient';
import {
  SLEIGH_CHAIN_ORDER,
  SLEIGH_COLS,
  SLEIGH_ROWS,
} from '../game/eventCatalog';
import { useEventStore } from '../store/useEventStore';
import { EventIcon } from './EventIcon';
import { EventMergeGrid } from './EventMergeGrid';
import { ProgressPassModal } from './ProgressPassModal';

interface SleighUpgradeModalProps {
  visible: boolean;
  onClose: () => void;
}

export const SleighUpgradeModal: React.FC<SleighUpgradeModalProps> = ({ visible, onClose }) => {
  const { width, height } = useWindowDimensions();
  const [passOpen, setPassOpen] = useState(false);

  const sleighBoard = useEventStore((s) => s.sleighBoard);
  const sleighDiscovered = useEventStore((s) => s.sleighDiscovered);
  const tokens = useEventStore((s) => s.tokens);
  const sleighX2 = useEventStore((s) => s.sleighX2);
  const catOrderItemId = useEventStore((s) => s.catOrderItemId);
  const eventToast = useEventStore((s) => s.eventToast);
  const lastEventPulse = useEventStore((s) => s.lastEventPulse);

  const tapSleighCell = useEventStore((s) => s.tapSleighCell);
  const dropSleighCell = useEventStore((s) => s.dropSleighCell);
  const pressSleighDropper = useEventStore((s) => s.pressSleighDropper);
  const toggleSleighX2 = useEventStore((s) => s.toggleSleighX2);

  const shellWidth = Math.min(width, 460);
  const maxByHeight = ((Math.max(300, height - 255)) / SLEIGH_ROWS) * SLEIGH_COLS;
  const gridWidth = Math.floor(Math.min(shellWidth - 26, maxByHeight));

  const foundCount = SLEIGH_CHAIN_ORDER.filter((id) => sleighDiscovered.includes(id)).length;

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <LinearGradient colors={['#155E75', '#1E7B57', '#0F4C5C']} style={styles.root}>
        <View style={[styles.shell, { width: shellWidth }]}>
          {/* Festive Header Ribbon matching Image #3 */}
          <View style={styles.header}>
            <LinearGradient colors={['#F43F5E', '#BE123C']} style={styles.titleRibbon}>
              <Text style={styles.titleText}>雪橇大升级</Text>
            </LinearGradient>
            <View style={styles.timerBadge}>
              <Ionicons name="time" size={13} color="#0284C7" />
              <Text style={styles.timerText}>2日 12时</Text>
            </View>
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={20} color="#FFFFFF" />
            </Pressable>
          </View>

          {/* Sub-header: Book (X/6) + Upgrade Chain + Dollar-Cat Progress Pass button */}
          <View style={styles.chainBar}>
            <View style={styles.bookBadge}>
              <Ionicons name="book" size={18} color="#FDE047" />
              <Text style={styles.bookText}>
                {foundCount}/{SLEIGH_CHAIN_ORDER.length}
              </Text>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chainRow}
            >
              {SLEIGH_CHAIN_ORDER.map((id) => (
                <View key={id} style={styles.chainItem}>
                  <EventIcon id={id} size={32} silhouette={!sleighDiscovered.includes(id)} />
                </View>
              ))}
            </ScrollView>

            <Pressable onPress={() => setPassOpen(true)} style={styles.catBtn}>
              <EventIcon id="s_cat_vip" size={40} />
              <View style={styles.catPill}>
                <Text style={styles.catPillText}>回馈</Text>
              </View>
            </Pressable>
          </View>

          {eventToast ? (
            <View style={styles.toast}>
              <Text style={styles.toastText}>{eventToast}</Text>
            </View>
          ) : null}

          {/* Candy-cane framed 7x9 Slate-Blue Checkerboard */}
          <View style={styles.boardFrame}>
            <EventMergeGrid
              board={sleighBoard}
              cols={SLEIGH_COLS}
              rows={SLEIGH_ROWS}
              boardWidth={gridWidth}
              theme="slate"
              catOrderItemId={catOrderItemId}
              pulseIndex={lastEventPulse?.board === 'sleigh' ? lastEventPulse.index : undefined}
              pulseId={lastEventPulse?.board === 'sleigh' ? lastEventPulse.id : undefined}
              pulseKind={lastEventPulse?.board === 'sleigh' ? lastEventPulse.kind : undefined}
              pulseFromIndex={lastEventPulse?.board === 'sleigh' ? lastEventPulse.fromIndex : undefined}
              pulseItemId={lastEventPulse?.board === 'sleigh' ? lastEventPulse.itemId : undefined}
              pulseLucky={lastEventPulse?.board === 'sleigh' ? lastEventPulse.isLucky : undefined}
              onTapCell={tapSleighCell}
              onDropCell={dropSleighCell}
            />
          </View>

          {/* Bottom Green Holly Control Bar matching Image #3 */}
          <LinearGradient colors={['#4ADE80', '#16A34A']} style={styles.bottomBar}>
            <View style={styles.leftPlaceholder} />

            {/* Big glossy blue Hand-Tap Dropper Button */}
            <Pressable
              onPress={pressSleighDropper}
              style={({ pressed }) => [styles.dropperWrap, pressed && styles.pressed]}
            >
              <LinearGradient colors={['#7DD3FC', '#0284C7']} style={styles.dropperBtn}>
                <Ionicons name="hand-left" size={28} color="#FEF3C7" />
              </LinearGradient>
              <View style={styles.tokenBadge}>
                <Text style={styles.tokenBadgeText}>{tokens}</Text>
              </View>
            </Pressable>

            {/* X1 / X2 Multiplier Pill */}
            <Pressable
              onPress={toggleSleighX2}
              style={({ pressed }) => [styles.xBtn, sleighX2 && styles.xBtnActive, pressed && styles.pressed]}
            >
              <Text style={styles.xText}>{sleighX2 ? 'X2' : 'X1'}</Text>
            </Pressable>
          </LinearGradient>
        </View>

        <ProgressPassModal visible={passOpen} onClose={() => setPassOpen(false)} />
        </LinearGradient>
      </GestureHandlerRootView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shell: {
    flex: 1,
    paddingTop: 32,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  header: {
    width: '100%',
    alignItems: 'center',
    position: 'relative',
    paddingHorizontal: 14,
  },
  titleRibbon: {
    borderRadius: 22,
    paddingHorizontal: 32,
    paddingVertical: 7,
    borderWidth: 2.5,
    borderColor: '#FDE047',
  },
  titleText: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: 1,
  },
  timerBadge: {
    marginTop: -6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFFBEB',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#FDE68A',
    paddingHorizontal: 10,
    paddingVertical: 2,
  },
  timerText: {
    fontSize: 11,
    fontWeight: '900',
    color: '#0C4A6E',
  },
  closeBtn: {
    position: 'absolute',
    right: 12,
    top: 4,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#38BDF8',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  chainBar: {
    width: '96%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(15,82,58,0.68)',
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#4ADE80',
    paddingHorizontal: 8,
    paddingVertical: 5,
    marginTop: 4,
  },
  bookBadge: {
    width: 48,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#F59E0B',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bookText: {
    color: '#FFFFFF',
    fontSize: 10.5,
    fontWeight: '900',
  },
  chainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  chainItem: {
    width: 36,
    height: 36,
    borderRadius: 9,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  catBtn: {
    alignItems: 'center',
    position: 'relative',
  },
  catPill: {
    marginTop: -6,
    backgroundColor: '#EF4444',
    borderRadius: 7,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  catPillText: {
    color: '#FFFFFF',
    fontSize: 8.5,
    fontWeight: '900',
  },
  toast: {
    backgroundColor: 'rgba(15,23,42,0.84)',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderWidth: 1.5,
    borderColor: '#FDE047',
  },
  toastText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  boardFrame: {
    padding: 6,
    borderRadius: 14,
    backgroundColor: '#E11D48',
    borderWidth: 3,
    borderColor: '#FFFFFF',
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOpacity: 0.35, shadowRadius: 8, shadowOffset: { width: 0, height: 4 } },
      android: { elevation: 7 },
      web: { boxShadow: '0 4px 14px rgba(0,0,0,0.35)' },
    }),
  },
  bottomBar: {
    width: '100%',
    height: 76,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderTopWidth: 3,
    borderTopColor: '#DCFCE7',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 18,
  },
  leftPlaceholder: {
    width: 68,
  },
  dropperWrap: {
    position: 'relative',
    alignItems: 'center',
    marginTop: -24,
  },
  dropperBtn: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 4,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      ios: { shadowColor: '#0C4A6E', shadowOpacity: 0.4, shadowRadius: 6, shadowOffset: { width: 0, height: 4 } },
      android: { elevation: 8 },
      web: { boxShadow: '0 4px 12px rgba(12,74,110,0.4)' },
    }),
  },
  tokenBadge: {
    marginTop: -12,
    backgroundColor: '#FFFBEB',
    borderRadius: 11,
    borderWidth: 2,
    borderColor: '#B45309',
    paddingHorizontal: 10,
    paddingVertical: 1,
  },
  tokenBadgeText: {
    color: '#7C2D12',
    fontSize: 12.5,
    fontWeight: '900',
  },
  xBtn: {
    width: 68,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: '#0284C7',
    borderWidth: 2.5,
    borderColor: '#E0F2FE',
    alignItems: 'center',
  },
  xBtnActive: {
    backgroundColor: '#D946EF',
    borderColor: '#FDE047',
  },
  xText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '900',
  },
  pressed: {
    transform: [{ scale: 0.94 }],
  },
});
