import React from 'react';
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ITEM_IMAGES, UI_IMAGES } from '../game/assets';
import { ITEMS } from '../game/catalog';
import { getStorageExpandGemCost } from '../game/engine';
import { BoardCell } from '../game/types';

interface StorageModalProps {
  visible: boolean;
  storage: BoardCell[];
  capacity: number;
  gems: number;
  onRetrieve: (index: number) => void;
  onExpand: () => void;
  onClose: () => void;
}

export const StorageModal: React.FC<StorageModalProps> = ({
  visible,
  storage,
  capacity,
  gems,
  onRetrieve,
  onExpand,
  onClose,
}) => {
  const expandCost = getStorageExpandGemCost(capacity);
  const slots = Array.from({ length: capacity }, (_, i) => storage[i] ?? null);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.header}>
            <View style={styles.titleWrap}>
              <Image source={UI_IMAGES.storage} style={styles.headerIcon} resizeMode="contain" />
              <View>
                <Text style={styles.title}>海畔储物箱</Text>
                <Text style={styles.subtitle}>
                  已用 {storage.length} / {capacity} · 点击物品放回棋盘
                </Text>
              </View>
            </View>
            <Pressable onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={20} color="#4A2E14" />
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.grid}>
            {slots.map((item, idx) => (
              <Pressable
                key={`slot_${idx}`}
                disabled={!item}
                onPress={() => onRetrieve(idx)}
                style={({ pressed }) => [
                  styles.slot,
                  item && styles.slotFilled,
                  pressed && item && styles.pressed,
                ]}
              >
                {item ? (
                  <>
                    <Image
                      source={ITEM_IMAGES[item.itemId]}
                      style={styles.slotImg}
                      resizeMode="contain"
                    />
                    <Text style={styles.slotName} numberOfLines={1}>
                      {ITEMS[item.itemId]?.name ?? ''}
                    </Text>
                  </>
                ) : (
                  <Ionicons name="cube-outline" size={20} color="#94A3B8" />
                )}
              </Pressable>
            ))}
          </ScrollView>

          <View style={styles.footer}>
            <Pressable
              onPress={onExpand}
              style={({ pressed }) => [
                styles.expandBtn,
                gems < expandCost && styles.expandBtnDisabled,
                pressed && styles.pressed,
              ]}
            >
              <Image source={UI_IMAGES.gem} style={styles.gemIcon} resizeMode="contain" />
              <Text style={styles.expandText}>扩充 +2 格（{expandCost} 宝石）</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.56)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 18,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    maxHeight: '80%',
    borderRadius: 22,
    backgroundColor: '#FFF7EA',
    borderWidth: 3,
    borderColor: '#F3D29C',
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    backgroundColor: '#E0F2FE',
    borderBottomWidth: 2,
    borderBottomColor: '#BAE6FD',
  },
  titleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerIcon: {
    width: 40,
    height: 40,
  },
  title: {
    fontSize: 17,
    fontWeight: '900',
    color: '#0C4A6E',
  },
  subtitle: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#0369A1',
    marginTop: 1,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  grid: {
    padding: 14,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    justifyContent: 'center',
  },
  slot: {
    width: 76,
    height: 82,
    borderRadius: 14,
    backgroundColor: '#F1F5F9',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 4,
  },
  slotFilled: {
    backgroundColor: '#DBEAFE',
    borderColor: '#60A5FA',
  },
  slotImg: {
    width: 50,
    height: 50,
  },
  slotName: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#1E3A5F',
    marginTop: 2,
  },
  footer: {
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: '#F3D29C',
    alignItems: 'center',
  },
  expandBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#DB2777',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#FDE8F1',
  },
  expandBtnDisabled: {
    backgroundColor: '#9CA3AF',
  },
  gemIcon: {
    width: 18,
    height: 18,
  },
  expandText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '900',
  },
  pressed: {
    transform: [{ scale: 0.96 }],
  },
});
