import React from 'react';
import {
  ImageBackground,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SNOWY_MAP_IMAGE } from '../game/eventAssets';
import {
  MAX_EVENT_ENERGY,
  WINTER_CHAIN_ORDER,
  WINTER_COLS,
  WINTER_ROWS,
} from '../game/eventCatalog';
import { useEventStore } from '../store/useEventStore';
import { EventIcon } from './EventIcon';
import { EventMergeGrid } from './EventMergeGrid';

interface WinterBoardModalProps {
  visible: boolean;
  onClose: () => void;
}

const FAIRY_COLORS = ['#EF4444', '#FACC15', '#38BDF8', '#EC4899', '#4ADE80', '#FB923C'];

export const WinterBoardModal: React.FC<WinterBoardModalProps> = ({ visible, onClose }) => {
  const { width } = useWindowDimensions();
  const eventEnergy = useEventStore((s) => s.eventEnergy);
  const winterBoard = useEventStore((s) => s.winterBoard);
  const winterDiscovered = useEventStore((s) => s.winterDiscovered);
  const eventToast = useEventStore((s) => s.eventToast);
  const lastEventPulse = useEventStore((s) => s.lastEventPulse);
  const tapWinterCell = useEventStore((s) => s.tapWinterCell);
  const dropWinterCell = useEventStore((s) => s.dropWinterCell);

  const shellWidth = Math.min(width, 460);
  const gridWidth = Math.floor(shellWidth - 28);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <ImageBackground
          source={SNOWY_MAP_IMAGE}
          style={styles.dimRoot}
          imageStyle={{ opacity: 0.35 }}
        >
        {/* Top bar matching Image #2 */}
        <View style={[styles.topBar, { width: shellWidth }]}>
          <View style={styles.energyPill}>
            <Ionicons name="flash" size={16} color="#EC4899" />
            <Text style={styles.energyText}>
              {eventEnergy}/{MAX_EVENT_ENERGY}
            </Text>
          </View>
          <View style={styles.timerPill}>
            <Ionicons name="time" size={14} color="#0284C7" />
            <Text style={styles.timerText}>1日 12时</Text>
          </View>
          <Pressable onPress={onClose} style={styles.closeBtn}>
            <Ionicons name="close" size={20} color="#FFFFFF" />
          </Pressable>
        </View>

        {eventToast ? (
          <View style={styles.toast}>
            <Text style={styles.toastText}>{eventToast}</Text>
          </View>
        ) : null}

        {/* Gingerbread/cookie scalloped board panel matching Image #2 */}
        <View style={[styles.panelWrap, { width: shellWidth }]}>
          {/* Colorful fairy lights string on top */}
          <View style={styles.lightsRow}>
            {Array.from({ length: 10 }, (_, i) => (
              <View
                key={i}
                style={[styles.bulb, { backgroundColor: FAIRY_COLORS[i % FAIRY_COLORS.length] }]}
              />
            ))}
          </View>

          <View style={styles.cookieFrame}>
            {/* Header: Red Book (X/7) + horizontal Holiday Knit chain strip */}
            <View style={styles.chainBar}>
              <View style={styles.bookBadge}>
                <Ionicons name="book" size={20} color="#FDE047" />
                <Text style={styles.bookCount}>
                  {WINTER_CHAIN_ORDER.filter((id) => winterDiscovered.includes(id)).length}/
                  {WINTER_CHAIN_ORDER.length}
                </Text>
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chainScroll}>
                {WINTER_CHAIN_ORDER.map((id) => {
                  const found = winterDiscovered.includes(id);
                  return (
                    <View key={id} style={styles.chainSlot}>
                      <EventIcon id={id} size={32} silhouette={!found} />
                    </View>
                  );
                })}
              </ScrollView>
            </View>

            {/* 6x7 Forest-Green Checkerboard */}
            <EventMergeGrid
              board={winterBoard}
              cols={WINTER_COLS}
              rows={WINTER_ROWS}
              boardWidth={gridWidth}
              theme="green"
              pulseIndex={lastEventPulse?.board === 'winter' ? lastEventPulse.index : undefined}
              pulseId={lastEventPulse?.board === 'winter' ? lastEventPulse.id : undefined}
              pulseKind={lastEventPulse?.board === 'winter' ? lastEventPulse.kind : undefined}
              pulseFromIndex={lastEventPulse?.board === 'winter' ? lastEventPulse.fromIndex : undefined}
              pulseItemId={lastEventPulse?.board === 'winter' ? lastEventPulse.itemId : undefined}
              onTapCell={tapWinterCell}
              onDropCell={dropWinterCell}
            />
          </View>

          {/* Snow frosting bottom rim */}
          <View style={styles.snowLedge} />
        </View>
        </ImageBackground>
      </GestureHandlerRootView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  dimRoot: {
    flex: 1,
    backgroundColor: 'rgba(22, 34, 56, 0.92)',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 34,
  },
  topBar: {
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  energyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,250,242,0.95)',
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  energyText: {
    fontSize: 13.5,
    fontWeight: '900',
    color: '#5C3410',
  },
  timerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,250,242,0.92)',
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  timerText: {
    fontSize: 12,
    fontWeight: '900',
    color: '#0C4A6E',
  },
  closeBtn: {
    marginLeft: 'auto',
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#22C55E',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  toast: {
    backgroundColor: 'rgba(15,23,42,0.82)',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderWidth: 1.5,
    borderColor: '#FDE047',
  },
  toastText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  panelWrap: {
    alignItems: 'center',
  },
  lightsRow: {
    width: '92%',
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: -6,
    zIndex: 5,
  },
  bulb: {
    width: 11,
    height: 11,
    borderRadius: 5.5,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  cookieFrame: {
    width: '100%',
    backgroundColor: '#E5A94C',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 3,
    borderColor: '#FCD34D',
    paddingHorizontal: 11,
    paddingTop: 12,
    paddingBottom: 14,
    alignItems: 'center',
  },
  chainBar: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
    backgroundColor: 'rgba(120,60,12,0.28)',
    borderRadius: 14,
    padding: 6,
  },
  bookBadge: {
    width: 52,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#DC2626',
    borderWidth: 2,
    borderColor: '#FDE047',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bookCount: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '900',
  },
  chainScroll: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingRight: 8,
  },
  chainSlot: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.28)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  snowLedge: {
    width: '100%',
    height: 22,
    backgroundColor: '#FFFBEB',
    borderTopWidth: 3,
    borderTopColor: '#FDE68A',
    borderBottomWidth: 10,
    borderBottomColor: '#B91C1C',
  },
});
