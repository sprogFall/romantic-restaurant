import React, { useMemo } from 'react';
import {
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { CUSTOMER_IMAGES, ITEM_IMAGES, UI_IMAGES } from '../game/assets';
import { CUSTOMERS } from '../game/catalog';
import { canFulfillOrder, countUnlockedItemsOnBoard } from '../game/engine';
import { BoardSlot, CustomerOrder } from '../game/types';
import { EventIcon } from './EventIcon';

interface OrdersStripProps {
  board: BoardSlot[];
  orders: CustomerOrder[];
  goalCoins: number;
  goalTarget: number;
  goalStage: number;
  eventEnergy: number;
  eventTokens: number;
  onDeliverOrder: (orderId: string) => void;
  onInspectItem: (itemId: string) => void;
  onOpenAdventure: () => void;
  onOpenSleigh: () => void;
  onOpenPass: () => void;
}

const EventShortcutCard: React.FC<{
  title: string;
  badge?: string | number;
  badgeColor?: string;
  bgColors: [string, string];
  iconId: string;
  onPress: () => void;
}> = React.memo(({ title, badge, badgeColor = '#EC4899', bgColors, iconId, onPress }) => (
  <Pressable
    onPress={onPress}
    style={({ pressed }) => [styles.eventCard, pressed && styles.pressed]}
  >
    <LinearGradient colors={bgColors} style={styles.eventGrad}>
      <EventIcon id={iconId} size={36} />
      <Text style={styles.eventTitle} numberOfLines={1}>
        {title}
      </Text>
      {badge !== undefined ? (
        <View style={[styles.eventBadge, { backgroundColor: badgeColor }]}>
          <Text style={styles.eventBadgeText}>{badge}</Text>
        </View>
      ) : null}
    </LinearGradient>
  </Pressable>
));

export const OrdersStrip: React.FC<OrdersStripProps> = React.memo(({
  board,
  orders,
  goalCoins,
  goalTarget,
  goalStage,
  eventEnergy,
  eventTokens,
  onDeliverOrder,
  onInspectItem,
  onOpenAdventure,
  onOpenSleigh,
  onOpenPass,
}) => {
  const counts = useMemo(() => countUnlockedItemsOnBoard(board), [board]);
  const goalPct = Math.min(100, Math.round((goalCoins / Math.max(1, goalTarget)) * 100));

  return (
    <View style={styles.wrapper}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        overScrollMode="never"
        decelerationRate="normal"
        removeClippedSubviews={Platform.OS === 'android'}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Stage Goal Meter */}
        <View style={styles.goalCard}>
          <View style={styles.goalBadgeRow}>
            <Image source={UI_IMAGES.coin} style={styles.goalCoinImg} resizeMode="contain" />
            <Text style={styles.goalStageText}>第{goalStage}期</Text>
          </View>
          <View style={styles.goalTrack}>
            <LinearGradient
              colors={['#FACC15', '#F59E0B']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={[styles.goalFill, { width: `${goalPct}%` }]}
            />
          </View>
          <Text style={styles.goalValueText}>
            {goalCoins}/{goalTarget}
          </Text>
        </View>

        {/* Compact Event Entry Cards in the same scrollable row */}
        <EventShortcutCard
          title="冬日秘境"
          badge={eventEnergy}
          badgeColor="#EC4899"
          bgColors={['#38BDF8', '#0284C7']}
          iconId="ui_cookie_tree"
          onPress={onOpenAdventure}
        />
        <EventShortcutCard
          title="雪橇升级"
          badge={eventTokens}
          badgeColor="#0284C7"
          bgColors={['#FB7185', '#E11D48']}
          iconId="s_sleigh"
          onPress={onOpenSleigh}
        />
        <EventShortcutCard
          title="进度回馈"
          bgColors={['#4ADE80', '#16A34A']}
          iconId="s_cat_vip"
          onPress={onOpenPass}
        />

        {/* Customer Orders */}
        {orders.map((order) => {
          const ready = canFulfillOrder(board, order);
          const customer = CUSTOMERS[order.customerId];
          return (
            <Pressable
              key={order.id}
              onPress={() => onDeliverOrder(order.id)}
              style={({ pressed }) => [
                styles.orderCard,
                ready && styles.orderCardReady,
                pressed && styles.pressed,
              ]}
              accessibilityLabel={`${customer.name}的订单`}
            >
              <View style={styles.customerRow}>
                <Image
                  source={CUSTOMER_IMAGES[order.customerId]}
                  style={styles.portrait}
                  resizeMode="contain"
                />
                <View style={styles.rewardsCol}>
                  <View style={styles.smileRewardPill}>
                    <Ionicons name="happy" size={10} color="#FFB800" />
                    <Text style={styles.rewardText}>+{order.smileReward}</Text>
                  </View>
                  <View style={styles.coinRewardPill}>
                    <Image source={UI_IMAGES.coin} style={styles.rewardCoin} resizeMode="contain" />
                    <Text style={styles.rewardText}>+{order.coinReward}</Text>
                  </View>
                </View>
              </View>

              <LinearGradient
                colors={ready ? ['#DCFCE7', '#BBF7D0'] : ['#FFFFFF', '#E6F0FC']}
                style={[styles.tray, ready && styles.trayReady]}
              >
                <View style={styles.reqRow}>
                  {order.requirements.map((req) => {
                    const have = (counts[req.itemId] || 0) >= req.count;
                    return (
                      <Pressable
                        key={`${order.id}_${req.itemId}`}
                        onPress={(e) => {
                          e.stopPropagation();
                          onInspectItem(req.itemId);
                        }}
                        style={({ pressed }) => [styles.reqSlot, pressed && styles.pressed]}
                        accessibilityLabel={`查看${req.itemId}合成路径`}
                      >
                        <Image
                          source={ITEM_IMAGES[req.itemId]}
                          style={styles.reqImg}
                          resizeMode="contain"
                        />
                        {have ? (
                          <View style={styles.checkBadge}>
                            <Ionicons name="checkmark" size={9} color="#FFFFFF" />
                          </View>
                        ) : null}
                      </Pressable>
                    );
                  })}
                </View>
                {ready ? (
                  <View style={styles.deliverPill}>
                    <Text style={styles.deliverText}>交付</Text>
                  </View>
                ) : (
                  <Text style={styles.customerName}>{customer.name}</Text>
                )}
              </LinearGradient>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
});

const CARD_HEIGHT = 76;

const styles = StyleSheet.create({
  wrapper: {
    marginTop: 0,
    marginBottom: 2,
  },
  scrollContent: {
    paddingHorizontal: 6,
    paddingBottom: 2,
    alignItems: 'flex-end',
    gap: 5,
  },
  goalCard: {
    width: 72,
    height: CARD_HEIGHT,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 245, 212, 0.95)',
    borderWidth: 2,
    borderColor: '#E8A845',
    paddingHorizontal: 5,
    paddingVertical: 5,
    alignItems: 'center',
    justifyContent: 'space-between',
    ...Platform.select({
      ios: { shadowColor: '#7C4A12', shadowOpacity: 0.2, shadowRadius: 2, shadowOffset: { width: 0, height: 1 } },
      android: { elevation: 2 },
      web: { boxShadow: '0 2px 4px rgba(124,74,18,0.18)' },
    }),
  },
  goalBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  goalCoinImg: {
    width: 15,
    height: 15,
  },
  goalStageText: {
    fontSize: 9.5,
    fontWeight: '900',
    color: '#7C4A12',
  },
  goalTrack: {
    width: '100%',
    height: 8,
    borderRadius: 4,
    backgroundColor: '#E7CBA0',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#C58A32',
  },
  goalFill: {
    height: '100%',
    borderRadius: 4,
  },
  goalValueText: {
    fontSize: 10.5,
    fontWeight: '900',
    color: '#66380B',
  },
  eventCard: {
    width: 64,
    height: CARD_HEIGHT,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    ...Platform.select({
      ios: { shadowColor: '#0F172A', shadowOpacity: 0.2, shadowRadius: 3, shadowOffset: { width: 0, height: 2 } },
      android: { elevation: 3 },
      web: { boxShadow: '0 2px 5px rgba(15,23,42,0.2)' },
    }),
  },
  eventGrad: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
    gap: 2,
    position: 'relative',
  },
  eventTitle: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '900',
  },
  eventBadge: {
    position: 'absolute',
    top: 3,
    right: 3,
    borderRadius: 7,
    paddingHorizontal: 4,
    paddingVertical: 0.5,
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  eventBadgeText: {
    color: '#FFFFFF',
    fontSize: 8.5,
    fontWeight: '900',
  },
  orderCard: {
    width: 102,
    alignItems: 'center',
  },
  orderCardReady: {
    transform: [{ translateY: -1 }],
  },
  customerRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    marginBottom: -9,
    zIndex: 2,
    gap: 2,
  },
  portrait: {
    width: 44,
    height: 44,
  },
  rewardsCol: {
    gap: 2,
    paddingBottom: 11,
  },
  smileRewardPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 1.5,
    backgroundColor: '#FEF3C7',
    borderColor: '#FFFFFF',
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 4,
    paddingVertical: 0.5,
  },
  coinRewardPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 1.5,
    backgroundColor: '#FEF08A',
    borderColor: '#FFFFFF',
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 4,
    paddingVertical: 0.5,
  },
  rewardCoin: {
    width: 10,
    height: 10,
  },
  rewardText: {
    fontSize: 9,
    fontWeight: '900',
    color: '#5C3A16',
  },
  tray: {
    width: '100%',
    height: 58,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    paddingHorizontal: 4,
    paddingTop: 7,
    paddingBottom: 3,
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      ios: { shadowColor: '#1E3A5F', shadowOpacity: 0.18, shadowRadius: 2, shadowOffset: { width: 0, height: 1 } },
      android: { elevation: 2 },
      web: { boxShadow: '0 2px 5px rgba(30,58,95,0.18)' },
    }),
  },
  trayReady: {
    borderColor: '#22C55E',
  },
  reqRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 5,
  },
  reqSlot: {
    position: 'relative',
    width: 31,
    height: 31,
    borderRadius: 7,
    backgroundColor: 'rgba(147,197,253,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  reqImg: {
    width: 28,
    height: 28,
  },
  checkBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 13,
    height: 13,
    borderRadius: 6.5,
    backgroundColor: '#22C55E',
    borderWidth: 1,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  customerName: {
    marginTop: 1,
    fontSize: 8.5,
    fontWeight: '800',
    color: '#3B6496',
  },
  deliverPill: {
    marginTop: 1,
    backgroundColor: '#16A34A',
    borderRadius: 7,
    paddingHorizontal: 9,
    paddingVertical: 0.5,
  },
  deliverText: {
    color: '#FFFFFF',
    fontSize: 9.5,
    fontWeight: '900',
  },
  pressed: {
    transform: [{ scale: 0.95 }],
  },
});
