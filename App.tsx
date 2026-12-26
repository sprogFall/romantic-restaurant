import React, { useEffect, useState } from 'react';
import {
  ImageBackground,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { AdventureMapModal } from './src/components/AdventureMapModal';
import { BottomBar } from './src/components/BottomBar';
import { EventIcon } from './src/components/EventIcon';
import { FeedbackBanner } from './src/components/FeedbackBanner';
import { MergeBoard } from './src/components/MergeBoard';
import { OrdersStrip } from './src/components/OrdersStrip';
import { ProgressPassModal } from './src/components/ProgressPassModal';
import { RenovationModal } from './src/components/RenovationModal';
import { SettingsModal } from './src/components/SettingsModal';
import { SleighUpgradeModal } from './src/components/SleighUpgradeModal';
import { StorageModal } from './src/components/StorageModal';
import { TopHud } from './src/components/TopHud';
import { SCENE_IMAGES } from './src/game/assets';
import { BOARD_COLS, BOARD_ROWS, RENOVATION_TASKS } from './src/game/catalog';
import { useEventStore } from './src/store/useEventStore';
import { useGameStore } from './src/store/useGameStore';

function GameScreen() {
  const { width, height } = useWindowDimensions();
  const [storageOpen, setStorageOpen] = useState(false);
  const [renovationOpen, setRenovationOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [adventureOpen, setAdventureOpen] = useState(false);
  const [sleighOpen, setSleighOpen] = useState(false);
  const [passOpen, setPassOpen] = useState(false);

  const eventTokens = useEventStore((s) => s.tokens);
  const eventEnergy = useEventStore((s) => s.eventEnergy);
  const tickEvent = useEventStore((s) => s.tickEvent);
  const eventToast = useEventStore((s) => s.eventToast);
  const clearEventToast = useEventStore((s) => s.clearToast);

  const board = useGameStore((s) => s.board);
  const storage = useGameStore((s) => s.storage);
  const storageCapacity = useGameStore((s) => s.storageCapacity);
  const orders = useGameStore((s) => s.orders);
  const renovatedIds = useGameStore((s) => s.renovatedIds);
  const energy = useGameStore((s) => s.energy);
  const maxEnergy = useGameStore((s) => s.maxEnergy);
  const nextEnergySeconds = useGameStore((s) => s.nextEnergySeconds);
  const coins = useGameStore((s) => s.coins);
  const gems = useGameStore((s) => s.gems);
  const xp = useGameStore((s) => s.xp);
  const level = useGameStore((s) => s.level);
  const smiles = useGameStore((s) => s.smiles);
  const goalCoins = useGameStore((s) => s.goalCoins);
  const goalTarget = useGameStore((s) => s.goalTarget);
  const goalStage = useGameStore((s) => s.goalStage);
  const boosterX2 = useGameStore((s) => s.boosterX2);
  const soundEnabled = useGameStore((s) => s.soundEnabled);
  const hapticsEnabled = useGameStore((s) => s.hapticsEnabled);
  const selectedIndex = useGameStore((s) => s.selectedIndex);
  const totalMerges = useGameStore((s) => s.totalMerges);
  const totalOrdersCompleted = useGameStore((s) => s.totalOrdersCompleted);
  const feedbacks = useGameStore((s) => s.feedbacks);
  const lastEvent = useGameStore((s) => s.lastEvent);

  const tick = useGameStore((s) => s.tick);
  const tapCell = useGameStore((s) => s.tapCell);
  const dropCell = useGameStore((s) => s.dropCell);
  const deliverOrder = useGameStore((s) => s.deliverOrder);
  const sellSelected = useGameStore((s) => s.sellSelected);
  const collectSelected = useGameStore((s) => s.collectSelected);
  const speedUpSelectedGenerator = useGameStore((s) => s.speedUpSelectedGenerator);
  const stashSelectedToStorage = useGameStore((s) => s.stashSelectedToStorage);
  const retrieveFromStorage = useGameStore((s) => s.retrieveFromStorage);
  const expandStorage = useGameStore((s) => s.expandStorage);
  const refillEnergyWithGems = useGameStore((s) => s.refillEnergyWithGems);
  const toggleBoosterX2 = useGameStore((s) => s.toggleBoosterX2);
  const toggleSound = useGameStore((s) => s.toggleSound);
  const toggleHaptics = useGameStore((s) => s.toggleHaptics);
  const completeRenovation = useGameStore((s) => s.completeRenovation);
  const resetGame = useGameStore((s) => s.resetGame);
  const clearFeedback = useGameStore((s) => s.clearFeedback);

  useEffect(() => {
    tick();
    tickEvent();
    const id = setInterval(() => {
      tick();
      tickEvent();
    }, 1000);
    return () => clearInterval(id);
  }, [tick, tickEvent]);

  useEffect(() => {
    if (!eventToast) return;
    const t = setTimeout(() => clearEventToast(), 2200);
    return () => clearTimeout(t);
  }, [eventToast, clearEventToast]);

  // Fit portrait phone ratio comfortably on both Android and wide desktop browsers
  const shellWidth = Math.min(width, 460);
  const maxBoardByWidth = shellWidth - 14;
  const reservedHeight = Platform.OS === 'web' ? 344 : 354;
  const maxBoardByHeight = ((Math.max(300, height - reservedHeight)) / BOARD_ROWS) * BOARD_COLS;
  const boardWidth = Math.floor(Math.min(maxBoardByWidth, maxBoardByHeight));

  const selectedCell = selectedIndex !== null ? board[selectedIndex] ?? null : null;
  const canAffordRenovation = RENOVATION_TASKS.some(
    (t) => !renovatedIds.includes(t.id) && coins >= t.cost
  );

  return (
    <View style={styles.outerBg}>
      <StatusBar style="dark" />
      <ImageBackground
        source={SCENE_IMAGES.backdrop}
        style={[styles.shell, { width: shellWidth }]}
        resizeMode="cover"
      >
        <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
          <TopHud
            level={level}
            xp={xp}
            energy={energy}
            maxEnergy={maxEnergy}
            nextEnergySeconds={nextEnergySeconds}
            coins={coins}
            gems={gems}
            boosterX2={boosterX2}
            soundEnabled={soundEnabled}
            smiles={smiles}
            onPressEnergyPlus={() => setSettingsOpen(true)}
            onPressBooster={toggleBoosterX2}
            onPressToggleSound={toggleSound}
            onPressSettings={() => setSettingsOpen(true)}
          />

          {/* Seasonal Event Shortcuts matching the 4 uploaded screens */}
          <View style={styles.eventBar}>
            <Pressable
              onPress={() => setAdventureOpen(true)}
              style={({ pressed }) => [styles.eventPill, styles.eventPillSnow, pressed && styles.evPressed]}
            >
              <EventIcon id="ui_cookie_tree" size={22} />
              <Text style={styles.eventPillText}>冬日秘境</Text>
              <View style={styles.evBadge}>
                <Text style={styles.evBadgeText}>{eventEnergy}</Text>
              </View>
            </Pressable>

            <Pressable
              onPress={() => setSleighOpen(true)}
              style={({ pressed }) => [styles.eventPill, styles.eventPillSleigh, pressed && styles.evPressed]}
            >
              <EventIcon id="s_sleigh" size={24} />
              <Text style={styles.eventPillText}>雪橇大升级</Text>
              <View style={[styles.evBadge, { backgroundColor: '#0284C7' }]}>
                <Text style={styles.evBadgeText}>{eventTokens}</Text>
              </View>
            </Pressable>

            <Pressable
              onPress={() => setPassOpen(true)}
              style={({ pressed }) => [styles.eventPill, styles.eventPillPass, pressed && styles.evPressed]}
            >
              <EventIcon id="s_cat_vip" size={22} />
              <Text style={styles.eventPillText}>进度回馈</Text>
            </Pressable>
          </View>

          <OrdersStrip
            board={board}
            orders={orders}
            goalCoins={goalCoins}
            goalTarget={goalTarget}
            goalStage={goalStage}
            onDeliverOrder={deliverOrder}
          />

          <View style={styles.boardZone}>
            <MergeBoard
              board={board}
              orders={orders}
              selectedIndex={selectedIndex}
              boosterX2={boosterX2}
              boardWidth={boardWidth}
              lastEventId={lastEvent?.id}
              lastEventKind={lastEvent?.kind}
              lastEventIndex={lastEvent?.index}
              onTapCell={tapCell}
              onDropCell={dropCell}
            />
          </View>

          <BottomBar
            selectedCell={selectedCell}
            storageCount={storage.length}
            storageCapacity={storageCapacity}
            canAffordRenovation={canAffordRenovation}
            onOpenStorage={() => setStorageOpen(true)}
            onOpenRenovation={() => setRenovationOpen(true)}
            onSell={sellSelected}
            onCollect={collectSelected}
            onStash={stashSelectedToStorage}
            onSpeedUp={speedUpSelectedGenerator}
          />

          <FeedbackBanner feedbacks={feedbacks} onExpire={clearFeedback} />
        </SafeAreaView>

        <StorageModal
          visible={storageOpen}
          storage={storage}
          capacity={storageCapacity}
          gems={gems}
          onRetrieve={retrieveFromStorage}
          onExpand={expandStorage}
          onClose={() => setStorageOpen(false)}
        />

        <RenovationModal
          visible={renovationOpen}
          coins={coins}
          renovatedIds={renovatedIds}
          onCompleteTask={completeRenovation}
          onClose={() => setRenovationOpen(false)}
          onOpenAdventure={() => {
            setRenovationOpen(false);
            setAdventureOpen(true);
          }}
          onOpenSleigh={() => {
            setRenovationOpen(false);
            setSleighOpen(true);
          }}
          onOpenPass={() => {
            setRenovationOpen(false);
            setPassOpen(true);
          }}
          onOpenStorage={() => {
            setRenovationOpen(false);
            setStorageOpen(true);
          }}
          onOpenSettings={() => {
            setRenovationOpen(false);
            setSettingsOpen(true);
          }}
        />

        <SettingsModal
          visible={settingsOpen}
          energy={energy}
          maxEnergy={maxEnergy}
          gems={gems}
          totalMerges={totalMerges}
          totalOrdersCompleted={totalOrdersCompleted}
          renovatedCount={renovatedIds.length}
          totalRenovations={RENOVATION_TASKS.length}
          soundEnabled={soundEnabled}
          hapticsEnabled={hapticsEnabled}
          onRefillEnergy={refillEnergyWithGems}
          onToggleSound={toggleSound}
          onToggleHaptics={toggleHaptics}
          onResetGame={resetGame}
          onClose={() => setSettingsOpen(false)}
        />

        <AdventureMapModal visible={adventureOpen} onClose={() => setAdventureOpen(false)} />
        <SleighUpgradeModal visible={sleighOpen} onClose={() => setSleighOpen(false)} />
        <ProgressPassModal visible={passOpen} onClose={() => setPassOpen(false)} />
      </ImageBackground>
    </View>
  );
}

export default function App() {
  return (
    <GestureHandlerRootView style={styles.flex}>
      <SafeAreaProvider>
        <GameScreen />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  outerBg: {
    flex: 1,
    backgroundColor: '#DDF0FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shell: {
    flex: 1,
    overflow: 'hidden',
  },
  safe: {
    flex: 1,
    justifyContent: 'space-between',
  },
  boardZone: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  eventBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    paddingBottom: 2,
    gap: 5,
  },
  eventPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 3,
    paddingHorizontal: 6,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  eventPillSnow: {
    backgroundColor: 'rgba(14, 165, 233, 0.88)',
  },
  eventPillSleigh: {
    backgroundColor: 'rgba(225, 29, 72, 0.90)',
  },
  eventPillPass: {
    flex: 0.88,
    backgroundColor: 'rgba(22, 163, 74, 0.92)',
  },
  eventPillText: {
    color: '#FFFFFF',
    fontSize: 10.5,
    fontWeight: '900',
  },
  evBadge: {
    backgroundColor: '#EC4899',
    borderRadius: 8,
    paddingHorizontal: 4,
    paddingVertical: 0.5,
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  evBadgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '900',
  },
  evPressed: {
    transform: [{ scale: 0.95 }],
  },
});
