import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated, Image, KeyboardAvoidingView, Platform, Pressable, SafeAreaView, ScrollView,
  StatusBar as NativeStatusBar, StyleSheet, Text, TextInput, useWindowDimensions, View,
  type ImageSourcePropType,
} from 'react-native';
import { autoReadDelay, chapters, choose, endings, expiredTimerTarget, nextNode, sceneShadow, startingScores, story, type Choice, type Ending, type Scene } from './src/story';
import { Ambience, JumpscareSound, SceneEffect } from './src/audio/Ambience';
import { BathroomFlicker } from './src/audio/BathroomFlicker';
import { finishSave, loadGame, writeInstant, writeMusicEnabled, writeSave, type SaveData } from './src/save';

type Screen = 'menu' | 'name' | 'game' | 'ending' | 'gallery' | 'settings' | 'deathReplay';

const art: Record<Scene, ImageSourcePropType> = {
  stop: require('./assets/scenes/neutral/stop.jpg'),
  meet: require('./assets/scenes/continuity/meet.jpg'),
  walk: require('./assets/scenes/neutral/walk.jpg'),
  alley: require('./assets/scenes/neutral/alley.jpg'),
  door: require('./assets/scenes/neutral/door.jpg'),
  reveal: require('./assets/scenes/confession/keyKitchenHorror.jpg'),
  smile: require('./assets/scenes/continuity/smile.jpg'),
  sad: require('./assets/scenes/continuity/sad.jpg'),
  surprised: require('./assets/scenes/expressions/surprised.jpg'),
  angry: require('./assets/scenes/expressions/angry.jpg'),
  tea: require('./assets/scenes/neutral/tea.jpg'),
  room: require('./assets/scenes/neutral/room.jpg'),
  kitchen: require('./assets/scenes/neutral/kitchen.jpg'),
  photo: require('./assets/scenes/detail/photo.jpg'),
  fish: require('./assets/scenes/detail/fish.jpg'),
  shoes: require('./assets/scenes/detail/shoes.jpg'),
  glasses: require('./assets/scenes/neutral/glasses.jpg'),
  concern: require('./assets/scenes/expressions/concern.jpg'),
  shift: require('./assets/scenes/sally-forms/kitchenShift.jpg'),
  shy: require('./assets/scenes/continuity/shy.jpg'),
  hands: require('./assets/scenes/tea-continuity/hands.jpg'),
  close: require('./assets/scenes/tea-continuity/close.jpg'),
  kitchenShy: require('./assets/scenes/tea-continuity/kitchenShy.jpg'),
  streetSally: require('./assets/scenes/continuity/streetSally.jpg'),
  plants: require('./assets/scenes/detail/plants.jpg'),
  hall: require('./assets/scenes/finale/hall.jpg'),
  escapeRain: require('./assets/scenes/finale/escapeRain.jpg'),
  returnStep: require('./assets/scenes/tea-continuity/returnStep.jpg'),
  returnHuman: require('./assets/scenes/tea-continuity/returnHuman.jpg'),
  phone: require('./assets/scenes/tea-continuity/phone.jpg'),
  teaPrep: require('./assets/scenes/tea/teaPrep.jpg'),
  teaHair: require('./assets/scenes/tea/teaHair.jpg'),
  teaServe: require('./assets/scenes/tea-continuity/teaServe.jpg'),
  teaDrink: require('./assets/scenes/tea-continuity/teaDrink.jpg'),
  teaEmpty: require('./assets/scenes/tea-continuity/teaEmpty.jpg'),
  offerHand: require('./assets/scenes/tea-continuity/offerHand.jpg'),
  grip: require('./assets/scenes/tea-continuity/grip.jpg'),
  withdrawHand: require('./assets/scenes/tea-continuity/withdrawHand.jpg'),
  gripReaction: require('./assets/scenes/tea-continuity/gripReaction.jpg'),
  noticeSally: require('./assets/scenes/bathroom/noticeSally.jpg'),
  uneasyFace: require('./assets/scenes/tea-continuity/gripReaction.jpg'),
  irateFace: require('./assets/scenes/tea-continuity/irateFace.jpg'),
  calmingFace: require('./assets/scenes/tea-continuity/calmingFace.jpg'),
  settlingFace: require('./assets/scenes/tea-continuity/settlingFace.jpg'),
  bathroom: require('./assets/scenes/continuity-pass/bathroom.jpg'),
  bathroomSink: require('./assets/scenes/continuity-pass/bathroomSink.jpg'),
  bathroomVanity: require('./assets/scenes/continuity-pass/bathroomVanity.jpg'),
  bathroomDoor: require('./assets/scenes/bathroom/bathroomDoor.jpg'),
  bathroomOpen: require('./assets/scenes/continuity-pass/bathroomOpen.jpg'),
  bathroomHorror: require('./assets/scenes/sally-forms/bathroomHorror.jpg'),
  bathroomAmbush: require('./assets/scenes/tea-continuity/bathroomAmbush.jpg'),
  loungeCalm: require('./assets/scenes/lounge/loungeCalm.jpg'),
  loungeWarm: require('./assets/scenes/lounge/loungeWarm.jpg'),
  loungeDoubt: require('./assets/scenes/lounge/loungeDoubt.jpg'),
  loungeAngry: require('./assets/scenes/sally-forms/loungeAdvanced.jpg'),
  loungeHuman: require('./assets/scenes/lounge/loungeHuman.jpg'),
  loungePhone: require('./assets/scenes/finale-continuity/loungePhone.jpg'),
  identityClose: require('./assets/scenes/drawer/identityClose-v2.jpg'),
  familyClose: require('./assets/scenes/drawer/familyClose.jpg'),
  openDrawer: require('./assets/scenes/continuity-pass/openDrawer.jpg'),
  sallyPortrait: require('./assets/scenes/confession/sallyPortrait.jpg'),
  defenseObject: require('./assets/scenes/confession/defenseObject.jpg'),
  caughtLook: require('./assets/scenes/drawer/caughtSeated.jpg'),
  portraitBack: require('./assets/scenes/confession/portraitBack.jpg'),
  quietSeated: require('./assets/scenes/drawer/quietSeated.jpg'),
  bonusImpact: require('./assets/scenes/confession/bonusImpact.jpg'),
  stunnedSally: require('./assets/scenes/drawer/sally-after-candlestick.png'),
  bonusRain: require('./assets/scenes/confession/bonusRain.jpg'),
  loungeHorror: require('./assets/scenes/sally-forms/loungeHorror.jpg'),
  entryKey: require('./assets/scenes/confession/counterKey.jpg'),
  keyKitchen: require('./assets/scenes/confession/keyKitchen.jpg'),
  keyDistress: require('./assets/scenes/confession/keyKitchenDistress.jpg'),
  keyDistort: require('./assets/scenes/confession/keyKitchenDistort.jpg'),
  keyHorror: require('./assets/scenes/confession/keyKitchenHorror.jpg'),
  confessionShift: require('./assets/scenes/confession/confessionShift.jpg'),
  portraitGrief: require('./assets/scenes/sally-forms/portraitGrief.jpg'),
  photoYearning: require('./assets/scenes/friendship/photoYearning.jpg'),
  photoHurt: require('./assets/scenes/friendship/photoHurt.jpg'),
  photoAnger: require('./assets/scenes/friendship/photoAnger.jpg'),
  photoSurprise: require('./assets/scenes/friendship/photoSurprise.jpg'),
  friendRelief: require('./assets/scenes/finale-continuity/friendRelief.jpg'),
  friendDoor: require('./assets/scenes/finale-continuity/friendDoor.jpg'),
  friendWink: require('./assets/scenes/finale-continuity/friendWink.jpg'),
  friendOutside: require('./assets/scenes/finale-continuity/friendOutside.jpg'),
  countdownForm: require('./assets/scenes/finale-continuity/countdownForm.jpg'),
  kitchenPale: require('./assets/scenes/sally-forms/kitchenPale.jpg'),
  kitchenAdvanced: require('./assets/scenes/sally-forms/kitchenAdvanced.jpg'),
  kitchenRecover: require('./assets/scenes/sally-forms/kitchenRecover.jpg'),
  kitchenIrate: require('./assets/scenes/sally-forms/kitchenIrate.jpg'),
  loungePale: require('./assets/scenes/sally-forms/loungePale.jpg'),
  loungeUneasy: require('./assets/scenes/continuity-pass/loungeUneasy.jpg'),
  inspectHall: require('./assets/scenes/sally-forms/inspectHall.jpg'),
};

const colors = {
  ink: '#14181d', panel: '#20262d', border: '#485360',
  paper: '#edf0ef', muted: '#b4bec5', gold: '#b8c8c5',
};

function Button({ label, onPress, disabled, primary, storyChoice, gridChoice, gothicMenu }: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  primary?: boolean;
  storyChoice?: boolean;
  gridChoice?: boolean;
  gothicMenu?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        storyChoice && styles.choiceButton,
        gridChoice && styles.gridChoice,
        primary && styles.primary,
        (pressed || disabled) && styles.dim,
      ]}
    >
      <Text maxFontSizeMultiplier={storyChoice ? 1.12 : undefined} style={[styles.buttonText, storyChoice && styles.choiceText, primary && styles.primaryText, gothicMenu && styles.menuButtonText]}>{label}</Text>
    </Pressable>
  );
}

function TopButton({ label, onPress, selected, menu }: {
  label: string;
  onPress: () => void;
  selected?: boolean;
  menu?: boolean;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected }} onPress={onPress} style={styles.topButton}>
      <Text style={[styles.topText, selected && styles.selected, menu && styles.menuControl]}>{label}</Text>
    </Pressable>
  );
}

const countdownSegments = Array.from({ length: 48 }, (_, index) => {
  const angle = (index / 48) * 2 * Math.PI - Math.PI / 2;
  return { left: 21.5 + 20 * Math.cos(angle), top: 21.5 + 20 * Math.sin(angle) };
});

function Deadline({ at, duration, visible, onExpire }: { at: number; duration: number; visible: boolean; onExpire: () => void }) {
  const [remaining, setRemaining] = useState(() => Math.max(0, at - Date.now()));
  useEffect(() => {
    function tick() {
      const left = at - Date.now();
      setRemaining(Math.max(0, left));
      if (left <= 0) onExpire();
    }
    tick();
    const timer = setInterval(tick, 100);
    return () => clearInterval(timer);
  }, [at, onExpire]);

  if (!visible) return null;
  const seconds = Math.ceil(remaining / 1000);
  const filled = Math.ceil(Math.min(1, remaining / duration) * countdownSegments.length);
  const urgent = seconds <= 3;
  return (
    <View accessible accessibilityLabel={`${seconds} saniye kaldı`} style={[styles.countdown, urgent && Math.floor(remaining / 400) % 2 === 0 && styles.countdownPulse]}>
      {countdownSegments.map((position, index) => (
        <View
          key={index}
          style={[styles.countdownSegment, position, index < filled && (urgent ? styles.countdownUrgent : styles.countdownFilled)]}
        />
      ))}
      <Text style={[styles.countdownValue, urgent && styles.countdownUrgentValue]} maxFontSizeMultiplier={1.12}>{seconds}</Text>
    </View>
  );
}

function SceneShade({ darkness }: { darkness: number }) {
  const [opacity] = useState(() => new Animated.Value(darkness));
  useEffect(() => {
    const animation = Animated.timing(opacity, { toValue: darkness, duration: 850, useNativeDriver: true });
    animation.start();
    return () => animation.stop();
  }, [darkness, opacity]);
  return <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.sceneShade, { opacity }]} />;
}

function DeathScene({ sound, scene, onFinish }: { sound: boolean; scene?: Scene; onFinish: () => void }) {
  const bathroom = scene === 'bathroomHorror' || scene === 'bathroomAmbush';
  const lounge = scene === 'loungeHorror';
  const keyDeath = scene === 'keyHorror';
  const [firstLoaded, setFirstLoaded] = useState(false);
  const [secondLoaded, setSecondLoaded] = useState(false);
  const [transformed, setTransformed] = useState(false);
  const loaded = firstLoaded && (bathroom || secondLoaded);
  useEffect(() => {
    if (!loaded || bathroom) return;
    const timer = setTimeout(() => setTransformed(true), 2750);
    return () => clearTimeout(timer);
  }, [bathroom, loaded]);
  useEffect(() => {
    const timer = setTimeout(onFinish, loaded ? (bathroom ? 5100 : 8100) : 14000);
    return () => clearTimeout(timer);
  }, [bathroom, loaded, onFinish]);

  return (
    <View style={styles.deathFrame}>
      <StatusBar hidden />
      <Image
        source={bathroom ? art[scene] : keyDeath ? art.keyDistort : lounge ? art.countdownForm : art.shift}
        style={styles.deathArt}
        resizeMode="cover"
        onLoadEnd={() => setFirstLoaded(true)}
        accessible={!transformed}
        accessibilityLabel={bathroom ? 'Sally’nin yaratık hâli' : 'Sally değişmeye başlıyor'}
      />
      {!bathroom && <Image
        source={keyDeath ? art.keyHorror : lounge ? art.loungeHorror : art.reveal}
        style={[styles.deathArt, styles.deathOverlay, !transformed && styles.transparent]}
        resizeMode="cover"
        onLoadEnd={() => setSecondLoaded(true)}
        accessible={transformed}
        accessibilityLabel="Sally’nin yaratık hâli"
      />}
      {sound && loaded && <Ambience chapter={9} atmosphere={bathroom ? 'bathroomShock' : 'transformation'} />}
      {!bathroom && <SceneShade darkness={(keyDeath ? 0.47 : lounge ? 0.4 : 0.24) + (transformed ? 0.04 : 0)} />}
      {sound && <JumpscareSound active={loaded && (bathroom || transformed)} variant={keyDeath ? 'key' : undefined} />}
    </View>
  );
}

export default function App() {
  const [fontsLoaded] = useFonts({
    CormorantGaramond: require('./assets/fonts/CormorantGaramond.ttf'),
  });
  const gothic = fontsLoaded ? styles.gothic : undefined;
  const [screen, setScreen] = useState<Screen>('menu');
  const [save, setSave] = useState<SaveData | null>(null);
  const [name, setName] = useState('');
  const [seen, setSeen] = useState<Ending[]>([]);
  const [ending, setEnding] = useState<Ending>('good');
  const [endingScene, setEndingScene] = useState<Scene | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [instant, setInstant] = useState(false);
  const [musicEnabled, setMusicEnabled] = useState(true);
  const [auto, setAuto] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [characters, setCharacters] = useState(0);
  const [storageError, setStorageError] = useState(false);
  const [impactOffset] = useState(() => new Animated.Value(0));
  const moving = useRef(false);
  const bathroomFlickered = useRef(false);
  const pageRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const { height, width } = useWindowDimensions();
  const node = story[save?.nodeId ?? 'start'];
  const waitsForTap = node.scene === 'noticeSally' || node.manual;
  const line = node.text.replace('{ad}', () => save?.nickname || 'Gece Yolcusu');
  const ready = Boolean(node.timer) || instant || characters >= line.length;
  const choices = node.choices?.filter(choice => !choice.requires || (save && choice.requires(save)));
  const showingImpact = screen === 'game' && save?.nodeId === 'bonusImpact';
  useEffect(() => {
    if (!showingImpact) return;
    const shake = Animated.sequence([-5, 4, -2, 1, 0].map(toValue => Animated.timing(impactOffset, {
      toValue, duration: 35, useNativeDriver: true, isInteraction: false,
    })));
    shake.start();
    return () => {
      shake.stop();
      impactOffset.setValue(0);
    };
  }, [impactOffset, showingImpact]);
  const beginBathroomFlicker = useCallback(() => {
    if (bathroomFlickered.current) return false;
    bathroomFlickered.current = true;
    return true;
  }, []);

  useEffect(() => {
    if (save?.nodeId !== 'bathroomEntry') bathroomFlickered.current = false;
  }, [save?.nodeId]);

  useEffect(() => {
    let active = true;
    loadGame().then(data => {
      if (!active) return;
      const timed = data.save && story[data.save.nodeId].timer;
      setSave(data.save && timed && data.save.deadlineAt === undefined
        ? { ...data.save, deadlineAt: Date.now() + timed.ms }
        : data.save);
      setSeen(data.seen);
      setInstant(data.instant);
      setMusicEnabled(data.musicEnabled);
    }).catch(() => {
      if (active) setStorageError(true);
    }).finally(() => {
      if (active) setLoaded(true);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    moving.current = false;
  }, [save, screen]);

  useEffect(() => {
    pageRef.current?.scrollTo({ y: 0, animated: false });
  }, [node.scene, historyOpen, screen]);

  useEffect(() => {
    if (screen !== 'game' || ready || historyOpen) return;
    const timer = setInterval(() => {
      setCharacters(count => Math.min(count + 2, line.length));
    }, 30);
    return () => clearInterval(timer);
  }, [historyOpen, line.length, node, ready, screen]);

  function persist(operation: Promise<void>) {
    operation.catch(() => setStorageError(true));
  }

  function move(next: SaveData) {
    const timed = story[next.nodeId].timer;
    const checkpoint = { ...next, deadlineAt: timed ? Date.now() + timed.ms : undefined };
    setCharacters(0);
    setSave(checkpoint);
    persist(writeSave(checkpoint));
  }

  function start() {
    move({ ...startingScores, nickname: name.trim(), nodeId: 'start', history: [] });
    setScreen('game');
  }

  function advance(choice?: Choice, timeout = false) {
    if (!save || moving.current) return;
    if (!ready) {
      setCharacters(line.length);
      return;
    }
    const timeoutTarget = expiredTimerTarget(node, save.deadlineAt);
    const timedOut = Boolean(timeoutTarget);
    if (timeout && !timedOut) return;
    if (node.choices && !timedOut && (!choice || !choices?.includes(choice))) return;
    if (node.timer && !choice && !timedOut) return;
    if (node.ending) {
      moving.current = true;
      const nextSeen = Array.from(new Set([...seen, node.ending]));
      setEnding(node.ending);
      setEndingScene(node.ending === 'good' ? node.scene : null);
      setSeen(nextSeen);
      setSave(null);
      if (node.ending === 'bad') setAuto(false);
      setScreen('ending');
      persist(finishSave(nextSeen));
      return;
    }
    const selected = timedOut ? undefined : choice;
    const next = timeoutTarget ?? selected?.next ?? nextNode(node, save);
    if (!next) return;
    moving.current = true;
    if (timedOut) setHistoryOpen(false);
    move({
      ...save,
      ...(selected ? choose(save, selected) : {}),
      nodeId: next,
      history: [
        ...save.history,
        { speaker: node.speaker ?? 'Anlatıcı', text: line },
        ...(selected ? [{ speaker: 'Seçimin', text: selected.text }] : []),
      ],
    });
  }

  useEffect(() => {
    if (screen !== 'game' || !auto || !ready || waitsForTap || node.choices || node.timer || node.ending === 'bad' || historyOpen || !save) return;
    const timer = setTimeout(advance, autoReadDelay(line.length));
    return () => clearTimeout(timer);
  });

  function openMenu() {
    setHistoryOpen(false);
    setAuto(false);
    setScreen('menu');
  }

  const chapterLabel = chapters[node.chapter];
  const smallScreen = height < 700 || width < 360;
  const titleFontSize = Math.min(38, width * 0.08);
  const gridChoices = save?.nodeId === 'search';

  if (screen === 'game' && node.ending === 'bad') {
    return <DeathScene sound={musicEnabled} scene={node.scene} onFinish={() => advance()} />;
  }
  if (screen === 'deathReplay') {
    return <DeathScene sound={musicEnabled} onFinish={() => setScreen('ending')} />;
  }

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="light" />
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Image source={require('./assets/ui/damask.jpg')} style={styles.wallpaper} resizeMode="repeat" accessible={false} />
      </View>
      {musicEnabled && <SceneEffect nodeId={screen === 'game' ? save?.nodeId : undefined} subtleTension={screen === 'game' && node.subtleTension} />}
      {(screen === 'game' || screen === 'ending') && musicEnabled && (
        <Ambience
          chapter={screen === 'game'
            ? ['shift', 'grip', 'gripReaction', 'uneasyFace', 'irateFace', 'bathroomOpen'].includes(node.scene) ? 9 : node.chapter
            : ending === 'good' ? 8 : 0}
          atmosphere={screen === 'game' ? node.atmosphere : ending === 'bad' ? 'silence' : ending === 'good' ? 'interior' : 'rain'}
          deadlineAt={screen === 'game' ? save?.deadlineAt : undefined}
        />
      )}
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.frame}>
        {screen === 'game' && (
          <View style={styles.topBar}>
            <TopButton label="Menü" onPress={openMenu} menu />
            <View style={styles.topActions}>
              <TopButton label="Otomatik" selected={auto} onPress={() => setAuto(value => !value)} />
              <TopButton label="Geçmiş" selected={historyOpen} onPress={() => setHistoryOpen(value => !value)} />
            </View>
            {node.timer && save?.deadlineAt !== undefined && (
              <View style={styles.countdownCenter} pointerEvents="none">
                <Deadline key={save.nodeId} at={save.deadlineAt} duration={node.timer.ms} visible={Boolean(node.choices)} onExpire={() => advance(undefined, true)} />
              </View>
            )}
          </View>
        )}
        {screen === 'game' && historyOpen ? (
          <ScrollView style={styles.flex} contentContainerStyle={styles.content}>
            <Text accessibilityRole="header" style={styles.heading}>Diyalog geçmişi</Text>
            {[...(save?.history ?? []), { speaker: node.speaker ?? 'Anlatıcı', text: ready ? line : line.slice(0, characters) }].map((entry, index) => (
              <View key={index} style={styles.historyLine}>
                <Text style={[styles.label, gothic]}>{entry.speaker}</Text>
                <Text style={styles.copy}>{entry.text}</Text>
              </View>
            ))}
            <Button label="Oyuna dön" onPress={() => setHistoryOpen(false)} />
          </ScrollView>
        ) : screen === 'game' ? (
          <Animated.View testID="game-scene" style={[styles.game, { transform: [{ translateX: impactOffset }] }]}>
            {storageError && <Text accessibilityRole="alert" style={styles.error}>İlerleme kaydedilememiş olabilir.</Text>}
            {node.scene === 'noticeSally' ? (
              <Pressable accessibilityRole="button" accessibilityLabel="Sally’yi uzaktan gör. İlerle." style={styles.gameArt} onPress={() => advance()}>
                <Image source={art[node.scene]} style={styles.inspectionArt} resizeMode="contain" accessible={false} />
              </Pressable>
            ) : (
              <View style={styles.gameArt}>
                <Image source={art[node.scene]} style={styles.inspectionArt} resizeMode="contain" accessible={false} />
                <SceneShade darkness={sceneShadow(node)} />
                {save?.nodeId === 'bathroomEntry' && <BathroomFlicker sound={musicEnabled} begin={beginBathroomFlicker} />}
              </View>
            )}
            <View style={styles.gameDock}>
              <Pressable
                accessibilityRole={node.timer || (ready && node.choices) ? undefined : 'button'}
                accessibilityLabel={line}
                accessibilityHint={!ready ? 'Metni tamamla' : node.choices ? undefined : 'İlerle'}
                disabled={Boolean(node.timer) || (ready && Boolean(node.choices))}
                onPress={() => advance()}
                style={styles.dialogue}
              >
                <View style={styles.dialogueHeader}>
                  <Text maxFontSizeMultiplier={1.12} style={[styles.label, fontsLoaded && styles.speaker]}>{node.speaker ?? (line.startsWith('(') ? 'İç ses' : 'Anlatıcı')}</Text>
                  <Text maxFontSizeMultiplier={1.12} accessibilityRole="header" style={styles.chapter}>{chapterLabel}</Text>
                </View>
                <Text maxFontSizeMultiplier={1.12} style={styles.gameCopy}>
                  {ready ? line : (
                    <>
                      {line.slice(0, characters)}
                      <Text style={styles.hidden}>{line.slice(characters)}</Text>
                    </>
                  )}
                </Text>
              </Pressable>
              <View style={[styles.choiceList, gridChoices && styles.choiceGrid]}>
                {ready && choices?.map(choice => (
                  <Button key={choice.text} storyChoice gridChoice={gridChoices} label={choice.text} onPress={() => advance(choice)} />
                ))}
                {!choices && !node.timer && <Button storyChoice label={ready && node.ending ? 'Sonu gör' : 'İlerle'} onPress={() => advance()} />}
              </View>
            </View>
          </Animated.View>
        ) : screen === 'ending' ? (
          <View style={styles.game}>
            {ending !== 'bad' && <Image source={art[endingScene ?? endings[ending].scene]} style={styles.gameArt} resizeMode="contain" accessible={false} />}
            <View style={[styles.content, ending === 'bad' && styles.endingMessage]}>
              <Text style={[styles.chapter, gothic]}>SON</Text>
              <Text accessibilityRole="header" style={[styles.heading, gothic]}>{endings[ending].title}</Text>
              <Text style={[styles.endingCopy, gothic]}>{endings[ending].text}</Text>
              <Button label="Ana menü" primary onPress={openMenu} />
            </View>
          </View>
        ) : (
          <ScrollView
            ref={pageRef}
            style={styles.flex}
            contentContainerStyle={styles.page}
            keyboardShouldPersistTaps="handled"
            key={screen}
          >
            <Image source={art.stop} style={styles.art} resizeMode="contain" accessible={false} />
            <View style={[styles.content, smallScreen && styles.compactContent]}>
              {storageError && <Text accessibilityRole="alert" style={styles.error}>Kayıt verilerine erişilemedi. İlerleme kaydedilememiş olabilir.</Text>}
              {screen === 'menu' && (
                <>
                  <Text
                    accessibilityRole="header"
                    adjustsFontSizeToFit
                    numberOfLines={1}
                    style={[styles.title, gothic, { fontSize: titleFontSize }]}
                  >
                    EVE KADAR EŞLİK ET
                  </Text>
                  <View style={styles.actions}>
                    <Button label="Yeni oyun" gothicMenu={fontsLoaded} disabled={!loaded} primary onPress={() => { setName(''); setScreen('name'); }} />
                    <Button label="Devam et" gothicMenu={fontsLoaded} disabled={!save} onPress={() => { setCharacters(0); setScreen('game'); }} />
                    <Button label="Sonlar galerisi" gothicMenu={fontsLoaded} onPress={() => setScreen('gallery')} />
                    <Button label="Ayarlar" gothicMenu={fontsLoaded} onPress={() => setScreen('settings')} />
                  </View>
                </>
              )}
              {screen === 'name' && (
                <>
                  <Text accessibilityRole="header" style={[styles.heading, gothic]}>Sally sana ne desin?</Text>
                  <TextInput
                    accessibilityLabel="Takma ad"
                    placeholder="Takma ad"
                    placeholderTextColor={colors.muted}
                    maxLength={18}
                    value={name}
                    onChangeText={setName}
                    onSubmitEditing={start}
                    returnKeyType="go"
                    style={styles.input}
                  />
                  <Button label="Başla" primary onPress={start} />
                  <Button label="Ana menü" onPress={openMenu} />
                </>
              )}
              {screen === 'settings' && (
                <>
                  <Text accessibilityRole="header" style={styles.heading}>Ayarlar</Text>
                  <Button label={instant ? 'Metni anında göster · Açık' : 'Metni anında göster · Kapalı'} onPress={() => {
                    setInstant(!instant);
                    persist(writeInstant(!instant));
                  }} />
                  <Button label={musicEnabled ? 'Ambiyans sesi · Açık' : 'Ambiyans sesi · Kapalı'} disabled={!loaded} onPress={() => {
                    setMusicEnabled(!musicEnabled);
                    persist(writeMusicEnabled(!musicEnabled));
                  }} />
                  <Button label="Ana menü" onPress={openMenu} />
                </>
              )}
              {screen === 'gallery' && (
                <>
                  <Text accessibilityRole="header" style={styles.heading}>Sonlar galerisi</Text>
                  {(Object.keys(endings) as Ending[]).map((key, index) => (
                    <Button key={key} label={seen.includes(key) ? endings[key].title : `Kilitli son ${index + 1}`} disabled={!seen.includes(key)} onPress={() => {
                      setEnding(key);
                      setEndingScene(null);
                      setScreen(key === 'bad' ? 'deathReplay' : 'ending');
                    }} />
                  ))}
                  <Button label="Ana menü" onPress={openMenu} />
                </>
              )}
            </View>
          </ScrollView>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.ink },
  wallpaper: { width: '100%', height: '100%', opacity: 0.46 },
  deathFrame: { flex: 1, backgroundColor: '#000' },
  deathArt: { width: '100%', height: '100%' },
  deathOverlay: { position: 'absolute', top: 0, left: 0 },
  transparent: { opacity: 0 },
  frame: {
    flex: 1, width: '100%', maxWidth: 560, alignSelf: 'center',
    paddingTop: Platform.OS === 'android' ? NativeStatusBar.currentHeight : undefined,
    paddingBottom: Platform.OS === 'android' ? 28 : undefined,
  },
  flex: { flex: 1 },
  page: { flexGrow: 1 },
  art: { width: '100%', aspectRatio: 1, backgroundColor: colors.ink },
  game: { flex: 1, minHeight: 0 },
  gameArt: { flex: 1, width: '100%', minHeight: 0 },
  sceneShade: { backgroundColor: '#000' },
  inspectionArt: { width: '100%', height: '100%' },
  gameDock: { paddingHorizontal: 10, paddingTop: 5, paddingBottom: 5, gap: 5 },
  content: { paddingHorizontal: 18, paddingTop: 12, paddingBottom: 18, gap: 8 },
  compactContent: { paddingHorizontal: 12, paddingTop: 8, paddingBottom: 12, gap: 6 },
  endingMessage: { flex: 1, justifyContent: 'center' },
  title: { color: colors.paper, fontFamily: 'serif', textAlign: 'center', marginBottom: 9 },
  gothic: { fontFamily: 'CormorantGaramond', fontWeight: '400' },
  speaker: { fontFamily: 'CormorantGaramond', fontWeight: '400', fontSize: 15, lineHeight: 17 },
  menuButtonText: { fontFamily: 'CormorantGaramond', fontWeight: '400', fontSize: 18 },
  heading: { color: colors.paper, fontFamily: 'serif', fontSize: 31, marginBottom: 6 },
  actions: { gap: 8 },
  button: {
    backgroundColor: colors.panel, borderWidth: 1, borderColor: colors.border,
    borderRadius: 9, minHeight: 48, minWidth: 0, paddingHorizontal: 13, paddingVertical: 9,
    justifyContent: 'center',
  },
  buttonText: { color: colors.paper, fontSize: 15, fontWeight: '600', lineHeight: 21 },
  choiceButton: { backgroundColor: '#253344', borderColor: '#b0c5d4', height: 49, minHeight: 49, paddingVertical: 1 },
  choiceText: { color: '#fff', fontSize: 17, fontWeight: '700', lineHeight: 20 },
  choiceList: { height: 211, gap: 5 },
  choiceGrid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 5, alignContent: 'flex-start' },
  gridChoice: { flexBasis: '47%', flexGrow: 1 },
  primary: { backgroundColor: colors.gold, borderColor: colors.gold },
  primaryText: { color: colors.ink },
  dim: { opacity: 0.48 },
  input: {
    color: colors.paper, backgroundColor: colors.panel, borderWidth: 1,
    borderColor: colors.border, borderRadius: 9, minHeight: 50, paddingHorizontal: 14, fontSize: 17,
  },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 10 },
  topActions: { flexDirection: 'row', flexShrink: 1 },
  topButton: { minHeight: 48, paddingHorizontal: 10, justifyContent: 'center', flexShrink: 1 },
  topText: { color: colors.muted, fontSize: 14, fontWeight: '600' },
  menuControl: { backgroundColor: '#222d35', borderColor: '#58636a', borderWidth: 1, borderRadius: 6, paddingHorizontal: 10, paddingVertical: 5, overflow: 'hidden' },
  countdownCenter: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, alignItems: 'center', justifyContent: 'center' },
  countdown: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: '#0b1119' },
  countdownSegment: { position: 'absolute', width: 3, height: 3, borderRadius: 2, backgroundColor: '#465260' },
  countdownFilled: { backgroundColor: '#f0f7ff' },
  countdownUrgent: { backgroundColor: '#ff5959' },
  countdownUrgentValue: { color: '#ff7777' },
  countdownPulse: { opacity: 0.72 },
  countdownValue: { color: '#fff', fontSize: 23, fontWeight: '800', fontVariant: ['tabular-nums'] },
  selected: { color: colors.gold },
  chapter: { color: colors.muted, fontSize: 12, fontWeight: '700', letterSpacing: 1.4 },
  dialogue: {
    height: 111, paddingHorizontal: 12, paddingVertical: 6, gap: 2, backgroundColor: 'rgba(17, 24, 32, 0.84)',
    borderRadius: 9, borderWidth: 1, borderColor: '#8094a6',
  },
  dialogueHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  gameCopy: { color: '#fff', fontSize: 18, lineHeight: 22 },
  label: { color: colors.gold, fontSize: 13, fontWeight: '700' },
  copy: { color: colors.paper, fontSize: 18, lineHeight: 26 },
  endingCopy: { color: colors.paper, fontSize: 22, lineHeight: 29 },
  hidden: { color: 'transparent' },
  historyLine: { gap: 5, paddingBottom: 10, borderBottomColor: colors.border, borderBottomWidth: 1 },
  error: { color: colors.gold, fontSize: 14, lineHeight: 20 },
});

