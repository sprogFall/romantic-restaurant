import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ImageBackground,
  Platform,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { AdventureMapModal } from './src/components/AdventureMapModal';
import { BottomBar } from './src/components/BottomBar';
import { FeedbackBanner } from './src/components/FeedbackBanner';
import { ItemGuideModal } from './src/components/ItemGuideModal';
import { MergeBoard } from './src/components/MergeBoard';
import { OrdersStrip } from './src/components/OrdersStrip';
import { ProgressPassModal } from './src/components/ProgressPassModal';
import { RenovationModal } from './src/components/RenovationModal';
import { SettingsModal } from './src/components/SettingsModal';
import { SleighUpgradeModal } from './src/components/SleighUpgradeModal';
import { SnowCarolPassModal } from './src/components/SnowCarolPassModal';
import { StorageModal } from './src/components/StorageModal';
import { TopHud } from './src/components/TopHud';
import { SCENE_IMAGES } from './src/game/assets';
import { RENOVATION_TASKS } from './src/game/catalog';
import { getGuideHighlightIndices } from './src/game/engine';
import { preloadSfx } from './src/game/feedback';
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
  const [carolOpen, setCarolOpen] = useState(false);
  const [guideItemId, setGuideItemId] = useState<string | null>(null);
  const [guideTargetId, setGuideTargetId] = useState<string | null>(null);

  const eventTokens = useEventStore((s) => s.tokens);
  const eventEnergy = useEventStore((s) => s.eventEnergy);
  const carolTier = useEventStore((s) => s.carolTier);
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
    preloadSfx();
  }, []);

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

  useEffect(() => {
    if (!guideTargetId) return;
    const t = setTimeout(() => setGuideTargetId(null), 6500);
    return () => clearTimeout(t);
  }, [guideTargetId]);

  const guideTargetIdRef = useRef<string | null>(null);
  guideTargetIdRef.current = guideTargetId;

  const guideHighlightIndices = useMemo(
    () => (guideTargetId ? getGuideHighlightIndices(board, guideTargetId) : undefined),
    [board, guideTargetId]
  );

  const handleTapCell = useCallback(
    (idx: number) => {
      if (guideTargetIdRef.current) setGuideTargetId(null);
      tapCell(idx);
    },
    [tapCell]
  );

  const handleDropCell = useCallback(
    (from: number, to: number) => {
      if (guideTargetIdRef.current) setGuideTargetId(null);
      dropCell(from, to);
    },
    [dropCell]
  );

  const handleInspectItem = useCallback((id: string) => {
    setGuideTargetId(null);
    setGuideItemId(id);
  }, []);

  const handleOpenAdventure = useCallback(() => setAdventureOpen(true), []);
  const handleOpenSleigh = useCallback(() => setSleighOpen(true), []);
  const handleOpenPass = useCallback(() => setPassOpen(true), []);
  const handleOpenCarol = useCallback(() => setCarolOpen(true), []);

  // Maximize playable board edge-to-edge horizontally and stretch cleanly vertically
  const shellWidth = Math.min(width, 460);
  const boardWidth = Math.floor(shellWidth - 4);
  const [boardAreaHeight, setBoardAreaHeight] = useState(0);
  const fallbackBoardHeight = Math.max(360, height - (Platform.OS === 'web' ? 228 : 252));
  const targetBoardHeight = boardAreaHeight > 0 ? Math.floor(boardAreaHeight - 2) : fallbackBoardHeight;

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

          <OrdersStrip
            board={board}
            orders={orders}
            goalCoins={goalCoins}
            goalTarget={goalTarget}
            goalStage={goalStage}
            eventEnergy={eventEnergy}
            eventTokens={eventTokens}
            carolTier={carolTier}
            onDeliverOrder={deliverOrder}
            onInspectItem={handleInspectItem}
            onOpenAdventure={handleOpenAdventure}
            onOpenSleigh={handleOpenSleigh}
            onOpenPass={handleOpenPass}
            onOpenCarol={handleOpenCarol}
          />

          <View
            style={styles.boardZone}
            onLayout={(e) => {
              const h = e.nativeEvent.layout.height;
              if (Math.abs(h - boardAreaHeight) > 2) setBoardAreaHeight(h);
            }}
          >
            <MergeBoard
              board={board}
              orders={orders}
              selectedIndex={selectedIndex}
              guideHighlightIndices={guideHighlightIndices}
              boosterX2={boosterX2}
              boardWidth={boardWidth}
              boardHeight={targetBoardHeight}
              lastEventId={lastEvent?.id}
              lastEventKind={lastEvent?.kind}
              lastEventIndex={lastEvent?.index}
              lastEventFromIndex={lastEvent?.fromIndex}
              lastEventItemId={lastEvent?.itemId}
              onTapCell={handleTapCell}
              onDropCell={handleDropCell}
            />
          </View>

          <BottomBar
            selectedCell={selectedCell}
            storageCount={storage.length}
            storageCapacity={storageCapacity}
            canAffordRenovation={canAffordRenovation}
            onOpenStorage={() => setStorageOpen(true)}
            onOpenRenovation={() => setRenovationOpen(true)}
            onInspectItem={(id) => {
              setGuideTargetId(null);
              setGuideItemId(id);
            }}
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
        <SnowCarolPassModal visible={carolOpen} onClose={() => setCarolOpen(false)} />
        <ItemGuideModal
          visible={guideItemId !== null}
          targetItemId={guideItemId}
          board={board}
          onCloseAndHighlight={(id) => {
            setGuideItemId(null);
            setGuideTargetId(id);
          }}
        />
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
    paddingVertical: 1,
  },
});
