import React from 'react';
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

interface OrdersStripProps {
  board: BoardSlot[];
  orders: CustomerOrder[];
  goalCoins: number;
  goalTarget: number;
  goalStage: number;
  onDeliverOrder: (orderId: string) => void;
}

export const OrdersStrip: React.FC<OrdersStripProps> = ({
  board,
  orders,
  goalCoins,
  goalTarget,
  goalStage,
  onDeliverOrder,
}) => {
  const counts = countUnlockedItemsOnBoard(board);
  const goalPct = Math.min(100, Math.round((goalCoins / Math.max(1, goalTarget)) * 100));

  return (
    <View style={styles.wrapper}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Left: Stage Coin Goal Meter (matches screenshot's 488/500 bar) */}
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
          <Text style={styles.goalHintText}>满额送宝石+体力</Text>
        </View>

        {/* Customer Order Cards */}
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
              {/* Customer portrait + reward pills */}
              <View style={styles.customerRow}>
                <Image
                  source={CUSTOMER_IMAGES[order.customerId]}
                  style={styles.portrait}
                  resizeMode="contain"
                />
                <View style={styles.rewardsCol}>
                  <View style={styles.smileRewardPill}>
                    <Ionicons name="happy" size={11} color="#FFB800" />
                    <Text style={styles.rewardText}>+{order.smileReward}</Text>
                  </View>
                  <View style={styles.coinRewardPill}>
                    <Image source={UI_IMAGES.coin} style={styles.rewardCoin} resizeMode="contain" />
                    <Text style={styles.rewardText}>+{order.coinReward}</Text>
                  </View>
                </View>
              </View>

              {/* Counter ledge tray with requested items */}
              <LinearGradient
                colors={ready ? ['#DCFCE7', '#BBF7D0'] : ['#FFFFFF', '#E6F0FC']}
                style={[styles.tray, ready && styles.trayReady]}
              >
                <View style={styles.reqRow}>
                  {order.requirements.map((req) => {
                    const have = (counts[req.itemId] || 0) >= req.count;
                    return (
                      <View key={`${order.id}_${req.itemId}`} style={styles.reqSlot}>
                        <Image
                          source={ITEM_IMAGES[req.itemId]}
                          style={styles.reqImg}
                          resizeMode="contain"
                        />
                        {have ? (
                          <View style={styles.checkBadge}>
                            <Ionicons name="checkmark" size={10} color="#FFFFFF" />
                          </View>
                        ) : null}
                      </View>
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
};

const styles = StyleSheet.create({
  wrapper: {
    marginTop: 2,
    marginBottom: 4,
  },
  scrollContent: {
    paddingHorizontal: 8,
    paddingBottom: 2,
    alignItems: 'flex-end',
    gap: 7,
  },
  goalCard: {
    width: 96,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 245, 212, 0.94)',
    borderWidth: 2,
    borderColor: '#E8A845',
    padding: 6,
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      ios: { shadowColor: '#7C4A12', shadowOpacity: 0.22, shadowRadius: 3, shadowOffset: { width: 0, height: 2 } },
      android: { elevation: 3 },
      web: { boxShadow: '0 2px 6px rgba(124,74,18,0.22)' },
    }),
  },
  goalBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginBottom: 4,
  },
  goalCoinImg: {
    width: 18,
    height: 18,
  },
  goalStageText: {
    fontSize: 10.5,
    fontWeight: '900',
    color: '#7C4A12',
  },
  goalTrack: {
    width: '100%',
    height: 10,
    borderRadius: 5,
    backgroundColor: '#E7CBA0',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#C58A32',
  },
  goalFill: {
    height: '100%',
    borderRadius: 5,
  },
  goalValueText: {
    marginTop: 3,
    fontSize: 11,
    fontWeight: '900',
    color: '#66380B',
  },
  goalHintText: {
    fontSize: 8.5,
    fontWeight: '700',
    color: '#A16207',
  },
  orderCard: {
    width: 116,
    alignItems: 'center',
  },
  orderCardReady: {
    transform: [{ translateY: -2 }],
  },
  customerRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    marginBottom: -8,
    zIndex: 2,
    gap: 2,
  },
  portrait: {
    width: 58,
    height: 58,
  },
  rewardsCol: {
    gap: 3,
    paddingBottom: 12,
  },
  smileRewardPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: '#FEF3C7',
    borderColor: '#FFFFFF',
    borderWidth: 1,
    borderRadius: 9,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  coinRewardPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: '#FEF08A',
    borderColor: '#FFFFFF',
    borderWidth: 1,
    borderRadius: 9,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  rewardCoin: {
    width: 12,
    height: 12,
  },
  rewardText: {
    fontSize: 10,
    fontWeight: '900',
    color: '#5C3A16',
  },
  tray: {
    width: '100%',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    paddingHorizontal: 6,
    paddingTop: 10,
    paddingBottom: 5,
    alignItems: 'center',
    ...Platform.select({
      ios: { shadowColor: '#1E3A5F', shadowOpacity: 0.2, shadowRadius: 3, shadowOffset: { width: 0, height: 2 } },
      android: { elevation: 3 },
      web: { boxShadow: '0 2px 6px rgba(30,58,95,0.2)' },
    }),
  },
  trayReady: {
    borderColor: '#22C55E',
  },
  reqRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  reqSlot: {
    position: 'relative',
    width: 38,
    height: 38,
    borderRadius: 8,
    backgroundColor: 'rgba(147,197,253,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  reqImg: {
    width: 34,
    height: 34,
  },
  checkBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 15,
    height: 15,
    borderRadius: 7.5,
    backgroundColor: '#22C55E',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  customerName: {
    marginTop: 2,
    fontSize: 9.5,
    fontWeight: '800',
    color: '#3B6496',
  },
  deliverPill: {
    marginTop: 2,
    backgroundColor: '#16A34A',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 1,
  },
  deliverText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '900',
  },
  pressed: {
    transform: [{ scale: 0.96 }],
  },
});
