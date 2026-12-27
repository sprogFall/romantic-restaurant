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
  carolTier: number;
  onDeliverOrder: (orderId: string) => void;
  onInspectItem: (itemId: string) => void;
  onOpenAdventure: () => void;
  onOpenSleigh: () => void;
  onOpenPass: () => void;
  onOpenCarol: () => void;
}

const EventShortcutCard: React.FC<{
  title: string;
  badge?: string | number;
  badgeColor?: string;
  bgColors: [string, string];
  iconId: string;
  onPress: () => void;
}> = React.memo(({ title, badge, badgeColor = '#EF4444', bgColors, iconId, onPress }) => (
  <Pressable
    onPress={onPress}
    style={({ pressed }) => [styles.eventCard, pressed && styles.pressed]}
  >
    <LinearGradient colors={bgColors} style={styles.eventGrad}>
      <EventIcon id={iconId} size={44} />
      <View style={styles.eventLabelPill}>
        <Text style={styles.eventTitle} numberOfLines={1}>
          {title}
        </Text>
      </View>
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
  carolTier,
  onDeliverOrder,
  onInspectItem,
  onOpenAdventure,
  onOpenSleigh,
  onOpenPass,
  onOpenCarol,
}) => {
  const counts = useMemo(() => countUnlockedItemsOnBoard(board), [board]);
  const goalPct = Math.min(100, Math.round((goalCoins / Math.max(1, goalTarget)) * 100));
  // Pick a host character who isn't duplicated right next to the goal bar
  const firstTwoCustomerIds = new Set(orders.slice(0, 2).map((o) => o.customerId));
  const goalHostId: 'leo' | 'maya' | 'nora' | 'claire' = !firstTwoCustomerIds.has('leo')
    ? 'leo'
    : !firstTwoCustomerIds.has('maya')
    ? 'maya'
    : 'claire';

  return (
    <View style={styles.wrapper}>
      {/* Full-width coastal turquoise serving counter ledge behind the trays */}
      <LinearGradient
        colors={['#7CE3E3', '#36B3C2', '#1C8A9E']}
        style={styles.counterLedge}
        pointerEvents="none"
      >
        <View style={styles.counterHighlight} />
        <View style={styles.counterShadowLip} />
      </LinearGradient>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        overScrollMode="never"
        decelerationRate="normal"
        removeClippedSubviews={Platform.OS === 'android'}
        contentContainerStyle={styles.scrollContent}
      >
        {/* 1. Big Host standing behind the wide Golden Stage Coin Goal Bar (matches reference!) */}
        <View style={styles.goalHeroWrap}>
          <Image
            source={CUSTOMER_IMAGES[goalHostId]}
            style={styles.heroPortrait}
            resizeMode="contain"
          />
          <LinearGradient
            colors={['#FDE047', '#F59E0B', '#D97706']}
            start={{ x: 0, y: 0 }}
            end={{ x: 0, y: 1 }}
            style={styles.goalBanner}
          >
            <View style={styles.goalBarInner}>
              <View style={styles.goalTrackBg}>
                <LinearGradient
                  colors={['#FEF08A', '#FBBF24']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={[styles.goalFill, { width: `${goalPct}%` }]}
                />
              </View>
              <View style={styles.goalTextOverlay}>
                <Image source={UI_IMAGES.coin} style={styles.goalCoinImg} resizeMode="contain" />
                <Text style={styles.goalValueText}>
                  {goalCoins}/{goalTarget}
                </Text>
                <View style={styles.stageTrophy}>
                  <Text style={styles.stageTrophyText}>{goalStage}</Text>
                </View>
              </View>
            </View>
            <Text style={styles.goalSubText}>第{goalStage}期 · 满额送宝箱</Text>
          </LinearGradient>
        </View>

        {/* 2. Customer Orders immediately visible right beside Leo (HUGE portraits + sleek white trays!) */}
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
              {/* Huge customer bust standing behind the counter */}
              <View style={styles.customerStage}>
                <Image
                  source={CUSTOMER_IMAGES[order.customerId]}
                  style={styles.portrait}
                  resizeMode="contain"
                />
                {/* Floating gold coin reward beside shoulder, matching reference "+62" */}
                <View style={styles.rewardFloat}>
                  <Image source={UI_IMAGES.coin} style={styles.rewardCoin} resizeMode="contain" />
                  <Text style={styles.rewardText}>+{order.coinReward}</Text>
                </View>
              </View>

              {/* Sleek white ceramic serving plate sitting directly on the turquoise counter */}
              <LinearGradient
                colors={ready ? ['#ECFDF5', '#D1FAE5'] : ['#FFFFFF', '#E6EFF8']}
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
                          <View style={styles.checkFloat} pointerEvents="none">
                            <Ionicons name="checkmark-sharp" size={20} color="#16A34A" />
                          </View>
                        ) : null}
                      </Pressable>
                    );
                  })}
                </View>

                {ready ? (
                  <LinearGradient
                    colors={['#4ADE80', '#16A34A']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 0, y: 1 }}
                    style={styles.deliverPill}
                  >
                    <Ionicons name="checkmark-circle" size={14} color="#FFFFFF" />
                    <Text style={styles.deliverText}>交付</Text>
                  </LinearGradient>
                ) : (
                  <View style={styles.smileChip}>
                    <Ionicons name="happy" size={11} color="#F59E0B" />
                    <Text style={styles.customerName}>{customer.name}</Text>
                  </View>
                )}
              </LinearGradient>
            </Pressable>
          );
        })}

        {/* 3. Scrollable Seasonal Event Entry Cards in the exact same horizontal row */}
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
          title="雪夜欢唱"
          badge={`Lv${carolTier}`}
          badgeColor="#DC2626"
          bgColors={['#22C55E', '#15803D']}
          iconId="w_hat"
          onPress={onOpenCarol}
        />
        <EventShortcutCard
          title="进度回馈"
          bgColors={['#4ADE80', '#16A34A']}
          iconId="s_cat_vip"
          onPress={onOpenPass}
        />
      </ScrollView>
    </View>
  );
});

const styles = StyleSheet.create({
  wrapper: {
    position: 'relative',
    marginTop: 0,
    marginBottom: 0,
  },
  counterLedge: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 30,
    borderTopWidth: 2,
    borderTopColor: '#B5F6F5',
  },
  counterHighlight: {
    position: 'absolute',
    top: 2,
    left: 0,
    right: 0,
    height: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.34)',
  },
  counterShadowLip: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 5,
    backgroundColor: 'rgba(13, 66, 82, 0.32)',
  },
  scrollContent: {
    paddingHorizontal: 6,
    paddingTop: 2,
    paddingBottom: 6,
    alignItems: 'flex-end',
    gap: 6,
  },
  goalHeroWrap: {
    width: 126,
    alignItems: 'center',
  },
  heroPortrait: {
    width: 96,
    height: 92,
    marginBottom: -22,
    zIndex: 1,
  },
  goalBanner: {
    width: '100%',
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#FEF3C7',
    borderBottomWidth: 3.5,
    borderBottomColor: '#92400E',
    paddingHorizontal: 5,
    paddingTop: 4,
    paddingBottom: 3,
    alignItems: 'center',
    zIndex: 2,
    ...Platform.select({
      ios: { shadowColor: '#78350F', shadowOpacity: 0.32, shadowRadius: 3, shadowOffset: { width: 0, height: 2 } },
      android: { elevation: 4 },
      web: { boxShadow: '0 2px 6px rgba(120,53,15,0.32)' },
    }),
  },
  goalBarInner: {
    width: '100%',
    height: 24,
    borderRadius: 12,
    backgroundColor: '#92400E',
    borderWidth: 1.5,
    borderColor: '#FDE68A',
    overflow: 'hidden',
    justifyContent: 'center',
    position: 'relative',
  },
  goalTrackBg: {
    ...StyleSheet.absoluteFillObject,
  },
  goalFill: {
    height: '100%',
    borderRadius: 10,
  },
  goalTextOverlay: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  goalCoinImg: {
    width: 19,
    height: 19,
  },
  goalValueText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '900',
    ...Platform.select({
      web: { textShadow: '0 1px 2px rgba(92,40,0,0.95)' } as object,
      default: { textShadowColor: '#5C2800', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 2 },
    }),
  },
  stageTrophy: {
    width: 19,
    height: 19,
    borderRadius: 9.5,
    backgroundColor: '#A855F7',
    borderWidth: 1.5,
    borderColor: '#FDE047',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stageTrophyText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '900',
  },
  goalSubText: {
    marginTop: 2,
    color: '#FFFBEB',
    fontSize: 9.5,
    fontWeight: '900',
  },
  orderCard: {
    width: 124,
    alignItems: 'center',
  },
  orderCardReady: {
    transform: [{ translateY: -1 }],
  },
  customerStage: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginBottom: -22,
    zIndex: 1,
    position: 'relative',
  },
  portrait: {
    width: 96,
    height: 92,
  },
  rewardFloat: {
    position: 'absolute',
    right: 0,
    bottom: 24,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: 'rgba(120, 53, 15, 0.72)',
    borderRadius: 11,
    borderWidth: 1.4,
    borderColor: '#FEF08A',
    paddingHorizontal: 5,
    paddingVertical: 1,
    zIndex: 4,
  },
  rewardCoin: {
    width: 14,
    height: 14,
  },
  rewardText: {
    fontSize: 11,
    fontWeight: '900',
    color: '#FEF08A',
  },
  tray: {
    width: '100%',
    minHeight: 54,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    borderBottomWidth: 3.5,
    borderBottomColor: '#CBD5E1',
    paddingHorizontal: 6,
    paddingTop: 2,
    paddingBottom: 3,
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 2,
    ...Platform.select({
      ios: { shadowColor: '#0F172A', shadowOpacity: 0.25, shadowRadius: 3, shadowOffset: { width: 0, height: 2 } },
      android: { elevation: 4 },
      web: { boxShadow: '0 2px 7px rgba(15,23,42,0.25)' },
    }),
  },
  trayReady: {
    borderColor: '#22C55E',
    borderBottomColor: '#15803D',
  },
  reqRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    marginTop: -6,
  },
  reqSlot: {
    position: 'relative',
    width: 42,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reqImg: {
    width: 40,
    height: 40,
  },
  checkFloat: {
    position: 'absolute',
    right: -3,
    bottom: -3,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#DCFCE7',
    borderWidth: 1.6,
    borderColor: '#16A34A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  smileChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginTop: 1,
  },
  customerName: {
    fontSize: 10,
    fontWeight: '900',
    color: '#3B6496',
  },
  deliverPill: {
    marginTop: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    minWidth: 96,
    borderRadius: 11,
    borderWidth: 1.6,
    borderColor: '#FFFFFF',
    borderBottomWidth: 3,
    borderBottomColor: '#15803D',
    paddingHorizontal: 14,
    paddingVertical: 2.5,
  },
  deliverText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 2,
  },
  eventCard: {
    width: 72,
    height: 82,
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    borderBottomWidth: 3.5,
    borderBottomColor: '#0F172A',
    zIndex: 2,
    ...Platform.select({
      ios: { shadowColor: '#0F172A', shadowOpacity: 0.25, shadowRadius: 3, shadowOffset: { width: 0, height: 2 } },
      android: { elevation: 4 },
      web: { boxShadow: '0 2px 6px rgba(15,23,42,0.24)' },
    }),
  },
  eventGrad: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
    gap: 3,
    position: 'relative',
  },
  eventLabelPill: {
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    borderRadius: 7,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  eventTitle: {
    color: '#FFFFFF',
    fontSize: 9.5,
    fontWeight: '900',
  },
  eventBadge: {
    position: 'absolute',
    top: 3,
    right: 3,
    borderRadius: 8,
    paddingHorizontal: 4.5,
    paddingVertical: 0.5,
    borderWidth: 1.2,
    borderColor: '#FFFFFF',
  },
  eventBadgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '900',
  },
  pressed: {
    transform: [{ scale: 0.95 }],
  },
});
