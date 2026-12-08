import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus, type AudioPlayer } from 'expo-audio';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import type { Atmosphere } from '../story';

const sounds = {
  rain: require('./quiet/rain.wav'),
  steps: require('./quiet/steps.wav'),
  interior: require('./quiet/interior.wav'),
  kitchen: require('./quiet/kitchen.wav'),
  clock: require('./quiet/clock.wav'),
  transformation: require('./quiet/transformation.wav'),
  knock: require('./quiet/knock.wav'),
  knockHard: require('./quiet/knock-hard.wav'),
  knockPanic: require('./quiet/knock-panic.wav'),
  bathroomShock: require('./bathroom-shock.wav'),
};
const oneShots = new Set<keyof typeof sounds>(['transformation', 'knock', 'knockHard', 'knockPanic', 'bathroomShock']);

const doorOpen = { source: require('./quiet/door-open.mp3'), volume: 0.64 };
const doorClose = { source: require('./quiet/door-close.mp3'), volume: 0.62 };
const wind = { source: require('./quiet/wind.wav'), volume: 0.35 };
const sceneEffects: Partial<Record<string, { source: number; volume: number }>> = {
  start: wind,
  enter: doorClose,
  teaPreparation: { source: require('./quiet/tea-cup.mp3'), volume: 0.52 },
  keyArrival: { source: require('./quiet/tea-pour.mp3'), volume: 0.52 },
  bathroomEntry: doorClose,
  drawerSearch: { source: require('./quiet/drawer-open.mp3'), volume: 0.6 },
  bathroomOpening: doorOpen,
  bonusImpact: { source: require('./quiet/candlestick-reaction.wav'), volume: 0.7 },
  loungeAtDoor: doorOpen,
  loungeWhereTo: wind,
  escapeEnd: wind,
};

type Clip = { id: string; source: number; volume: number; loop?: boolean; fadeIn?: number; prepared?: boolean; continueOnly?: boolean };

export function SceneEffect({ nodeId, subtleTension }: { nodeId?: string; subtleTension?: boolean }) {
  const effectId = nodeId === 'finalAttack' || nodeId === 'bonusStrike' ? 'bonusImpact' : nodeId;
  const effect = effectId && sceneEffects[effectId];
  return (
    <>
      <FadingAudio clip={effect && effectId ? { ...effect, id: effectId, prepared: nodeId === 'finalAttack', continueOnly: nodeId === 'bonusStrike' } : undefined} />
      <FadingAudio clip={subtleTension ? { id: 'tension', source: require('./quiet/confession-tension.wav'), volume: 0.62, loop: true, fadeIn: 250 } : undefined} />
    </>
  );
}

function FadingAudio({ clip }: { clip?: Clip }) {
  const [transition, setTransition] = useState<{ current?: Clip; previous?: Clip }>({ current: clip });
  if (clip?.id !== transition.current?.id) {
    setTransition({ current: clip, previous: transition.current });
  }
  const previous = transition.previous?.id === clip?.id ? undefined : transition.previous;
  return (
    <>
      {previous && <FadingClip key={previous.id} {...previous} active={false} />}
      {clip && <FadingClip key={clip.id} {...clip} active={!clip.prepared} />}
    </>
  );
}

function FadingClip({ source, volume, loop = false, fadeIn = 0, active, continueOnly }: Clip & { active: boolean }) {
  const player = useAudioPlayer(source);
  const loaded = useAudioPlayerStatus(player).isLoaded;
  const started = useRef(false);

  useEffect(() => {
    if (!loaded) return;
    if (active && !started.current && !continueOnly) {
      started.current = true;
      setLoop(player, loop);
      setVolume(player, fadeIn ? 0 : volume);
      player.play();
    }
    if (!started.current) return;
    const target = active ? volume : 0;
    const initial = player.volume;
    const duration = active ? fadeIn : 160;
    if (!duration) {
      setVolume(player, target);
      return;
    }
    const start = Date.now();
    const timer = setInterval(() => {
      const progress = Math.min(1, (Date.now() - start) / duration);
      setVolume(player, initial + (target - initial) * progress);
      if (progress < 1) return;
      clearInterval(timer);
      if (!active) {
        player.pause();
        started.current = false;
        void player.seekTo(0).catch(() => {});
      }
    }, 25);
    return () => clearInterval(timer);
  }, [active, continueOnly, fadeIn, loaded, loop, player, volume]);

  return null;
}

function startSound(player: AudioPlayer, loop: boolean) {
  setLoop(player, loop);
  player.volume = 0;
  player.play();
}

function setLoop(player: AudioPlayer, loop: boolean) {
  player.loop = loop;
}

function setVolume(player: AudioPlayer, volume: number) {
  player.volume = volume;
}

function CountdownSound({ deadlineAt }: { deadlineAt: number }) {
  const player = useAudioPlayer(require('./quiet/countdown.wav'));
  const loaded = useAudioPlayerStatus(player).isLoaded;

  useEffect(() => {
    if (!loaded) return;
    let seekVersion = 0;
    setVolume(player, 0.68);
    function sync() {
      const version = ++seekVersion;
      const remaining = (deadlineAt - Date.now()) / 1000;
      if (remaining <= 0) {
        player.pause();
        return;
      }
      player.seekTo(Math.max(0, 10 - remaining), 0, 0).then(() => {
        if (version === seekVersion && Date.now() < deadlineAt) player.play();
      }).catch(() => {});
    }
    if (AppState.currentState === 'active' || AppState.currentState == null) sync();
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') sync();
      else {
        ++seekVersion;
        player.pause();
      }
    });
    return () => {
      ++seekVersion;
      subscription.remove();
    };
  }, [deadlineAt, loaded, player]);
  return null;
}

export function JumpscareSound({ active, variant }: { active: boolean; variant?: 'key' }) {
  const player = useAudioPlayer(variant === 'key' ? require('./key-shock.wav') : require('./jumpscare.wav'));
  const loaded = useAudioPlayerStatus(player).isLoaded;

  useEffect(() => {
    if (!active || !loaded) return;
    setVolume(player, 0.83);
    player.play();
  }, [active, loaded, player]);
  return null;
}

export function Ambience({ chapter, atmosphere, deadlineAt }: { chapter: number; atmosphere?: Atmosphere; deadlineAt?: number }) {
  const calm = useAudioPlayer(require('./durak.wav'), { downloadFirst: true });
  const walk = useAudioPlayer(require('./yuruyus.wav'), { downloadFirst: true });
  const threshold = useAudioPlayer(require('./interior-score.wav'), { downloadFirst: true });
  const players = useMemo(() => [calm, walk, threshold], [calm, walk, threshold]);
  const calmLoaded = useAudioPlayerStatus(calm).isLoaded;
  const walkLoaded = useAudioPlayerStatus(walk).isLoaded;
  const thresholdLoaded = useAudioPlayerStatus(threshold).isLoaded;
  const [configured, setConfigured] = useState(false);
  const ready = configured && calmLoaded && walkLoaded && thresholdLoaded;
  const phase = chapter < 3 ? 0 : chapter < 7 ? 1 : 2;
  const bonusTension = atmosphere === 'bonusTension';
  const sound = atmosphere === 'bonusTension' ? 'interior'
    : atmosphere ?? (chapter < 3 ? 'rain' : chapter < 6 ? 'steps' : chapter < 8 ? 'kitchen' : 'silence');
  const roomIntensity = sound === 'interior' ? [0.33, 0.49, 0.66][chapter - 7] ?? 0.33 : 0.72;
  const musicVolume = bonusTension ? 0.9
    : sound === 'silence' || sound === 'transformation' || sound === 'bathroomShock' ? 0
    : sound === 'interior' ? (chapter === 7 ? 0.43 : chapter === 8 ? 0.53 : 0.64)
    : sound === 'clock' ? 0.15 : phase === 0 ? 0.38 : 0.58;

  useEffect(() => {
    let mounted = true;
    setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'mixWithOthers' })
      .then(() => { if (mounted) setConfigured(true); })
      .catch(() => {});
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    if (!ready) return;
    players.forEach(player => startSound(player, true));
  }, [ready, players]);

  useEffect(() => {
    if (!ready) return;
    if (sound === 'silence') {
      players.forEach(player => setVolume(player, 0));
      return;
    }
    const initial = players.map(player => player.volume);
    const start = bonusTension && deadlineAt !== undefined ? deadlineAt - 10000 : Date.now();
    const timer = setInterval(() => {
      const progress = Math.min(1, Math.max(0, (Date.now() - start) / (bonusTension ? 10000 : 1800)));
      players.forEach((player, index) => {
        const target = index === phase ? musicVolume : 0;
        setVolume(player, initial[index] + (target - initial[index]) * progress);
      });
      if (progress === 1) clearInterval(timer);
    }, 60);
    return () => clearInterval(timer);
  }, [ready, phase, players, musicVolume, sound, bonusTension, deadlineAt]);

  if (!configured) return null;
  return (
    <>
      <FadingAudio clip={sound === 'silence' ? undefined : { id: sound, source: sounds[sound], volume: roomIntensity, loop: !oneShots.has(sound), fadeIn: 650 }} />
      {deadlineAt !== undefined && (sound === 'knock' || sound === 'knockHard' || bonusTension) && (
        <CountdownSound key={deadlineAt} deadlineAt={deadlineAt} />
      )}
    </>
  );
}

