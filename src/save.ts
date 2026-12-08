import AsyncStorage from '@react-native-async-storage/async-storage';
import { clues, endings, memories, story, type Clue, type Ending, type Scores } from './story';

export type Line = { speaker: string; text: string };
export type SaveData = Scores & {
  nickname: string;
  nodeId: string;
  history: Line[];
  deadlineAt?: number;
};

const saveKey = 'dwhh-save-v1';
const endingsKey = 'dwhh-endings';
const instantKey = 'dwhh-instant-text';
const musicKey = 'dwhh-music-enabled';
let pendingWrite: Promise<void> = Promise.resolve();

const previousCheckpoints: Record<string, string> = {
  meet: 'start meet bench missedBus timetable emptyStop firstSeat firstJoke waiting busWait busMissed busUnsure walkInRain',
  quiet: 'intro name paperBag talk kind cautious distant mandarin bakeryTalk toaster firstShift twoMinutes mandarinGame nameCompliment nameSmile shelterAfterRain',
  share: 'afterWork closingTime quiet share openUp giveSpace ordinary rainStops endOfShift radioStory recipeStory crust numberTalk nightPortrait shelterPlan exchangeQuestions shelterKeepsake shelterBalance',
  homeQuestion: 'request mainRoad walk1 breadTomorrow crossing greenAwning windowMemory radioRecall recipeRecall earlyStop roadReason roadStart homeQuestion homeLocal homeAway homePrivate streetMarket',
  routeQuestion: 'steps walkChoice personal suspicious weather nextBlock slower bakeryRoute streetExit routeQuestion brightRoute familiarRoute',
  corner: 'corner map litExit memory',
  finalChoice: 'middle finalChoice landing thresholdExit earlyEnd weArrived',
  guestSeat: 'enter atHome search inspectPhoto inspectFish inspectShoes inspectDust inspectClock teaWait coffeeWelcome warmWelcome guestWelcome guestSeat joinKitchen sitAlone inspectIdentity inspectPlants guestSilence kitchenStill idCorner plantWindow',
  drawer: 'teaChoice promise promiseRadio promiseRecipe neutralTea askClues accuse repairChoice humanMoment lastQuiet caughtRecording coatExit hallReflection sugarQuestion sugarYes sugarNo cupMemory secondCup rememberRecipe aloneAnswer whyAsk photoAnswer curiousAnswer dropQuestion drawer helpSally helpChoice memoryHelp whoIsIt idDecision threatResponse threatChoice staySeated quietExit waitingCup',
  revealChoice: 'resolveFriend stayOutside resolveEscape resolveBad seeChange revealChoice lastExit escapeStreet escapeEnd friendRelease friendOutside friendEnd deathRun deathEnd stayTogether friendConversation openDoor highThreat deescalate',
};
const previousFinals: Record<string, string> = {
  shyPause: 'request', takeHand: 'request', heldHand: 'request', handPause: 'request',
  earlyEnd: 'safeEnd', resolveFriend: 'stayTogether', stayOutside: 'friendConversation',
  friendRelease: 'friendConversation', friendOutside: 'friendEnd',
  resolveBad: 'deathEnd', deathRun: 'deathEnd', escapeStreet: 'escapeEnd',
  handCompliment: 'handRecovery',
};

function resumeNode(value: unknown) {
  if (typeof value !== 'string') return undefined;
  if (Object.hasOwn(story, value)) return value;
  const base = value.replace(/_\d+$/, '');
  if (Object.hasOwn(previousFinals, base)) return previousFinals[base];
  return Object.keys(previousCheckpoints).find(id => previousCheckpoints[id].split(' ').includes(base));
}

function queueWrite(write: () => Promise<void>) {
  const result = pendingWrite.then(write);
  pendingWrite = result.catch(() => {});
  return result;
}

function parse(value: string | null) {
  try {
    return value === null ? null : JSON.parse(value);
  } catch {
    return null;
  }
}

export async function loadGame() {
  const entries = Object.fromEntries(await AsyncStorage.multiGet([saveKey, endingsKey, instantKey, musicKey]));
  const raw = parse(entries[saveKey]);
  const seen = parse(entries[endingsKey]);
  let save: SaveData | null = null;
  const nodeId = resumeNode(raw?.nodeId);
  if (nodeId) {
    save = {
      nickname: typeof raw.nickname === 'string' && raw.nickname !== 'Night Walker' ? raw.nickname : '',
      nodeId,
      deadlineAt: story[nodeId].timer && Number.isFinite(raw.deadlineAt) ? raw.deadlineAt : undefined,
      friendship: Number.isFinite(raw.friendship) ? raw.friendship : 0,
      praise: Number.isFinite(raw.praise) ? raw.praise : 0,
      flatteryStreak: Number.isFinite(raw.flatteryStreak) ? raw.flatteryStreak : 0,
      threat: Number.isFinite(raw.threat) ? raw.threat
        : Math.max(0, (Number.isFinite(raw.anger) ? raw.anger : 0)
          + (Number.isFinite(raw.suspicion) ? raw.suspicion : 0)),
      clues: Array.isArray(raw.clues)
        ? [...new Set<Clue>(raw.clues.filter((clue: Clue) => clues.includes(clue)))]
        : [],
      memory: memories.find(memory => memory === raw.memory),
      portrait: raw.portrait === true,
      defense: raw.defense === true && raw.portrait !== true,
      pocketKey: raw.pocketKey === true,
      keyCheckFrom: raw.keyCheckFrom === 'tea' || raw.keyCheckFrom === 'table' || raw.keyCheckFrom === 'home'
        || raw.keyCheckFrom === 'exploration' ? raw.keyCheckFrom : undefined,
      bathroomOpened: raw.bathroomOpened === true || (raw.bathroomOpened === undefined && (
        /^(lounge|bonus|bathroomApology|bathroomConcern|bathroomCalm|bathroomWindow)/.test(nodeId)
        || (Array.isArray(raw.history) && raw.history.some((line: Partial<Line>) =>
          line?.text === 'Sally koridorda, kapının önünde bekliyor. Yüzü az öncekinden farklı.'))
      )),
      empathy: raw.empathy === true,
      usedFlattery: raw.usedFlattery === true || raw.praise > 0 || raw.flatteryStreak > 0,
      history: raw.language === 'tr' && Array.isArray(raw.history)
        ? (raw.history as Partial<Line>[]).filter(
          (line): line is Line => typeof line?.speaker === 'string' && typeof line?.text === 'string'
            && !/mandalin|ekme[kğ]|somun|tost|çekirdek/i.test(line.text),
        )
        : [],
    };
  }
  const seenEndings: Ending[] = Array.isArray(seen)
    ? seen.filter((value): value is Ending => typeof value === 'string' && Object.hasOwn(endings, value))
    : [];
  return {
    save, seen: seenEndings,
    instant: entries[instantKey] === 'true',
    musicEnabled: entries[musicKey] !== 'false',
  };
}

export function writeSave(save: SaveData) {
  return queueWrite(() => AsyncStorage.setItem(saveKey, JSON.stringify({ ...save, language: 'tr' })));
}

export function finishSave(seen: Ending[]) {
  return queueWrite(() => AsyncStorage.multiSet([[endingsKey, JSON.stringify(seen)], [saveKey, 'null']]));
}

export function writeInstant(instant: boolean) {
  return queueWrite(() => AsyncStorage.setItem(instantKey, String(instant)));
}

export function writeMusicEnabled(enabled: boolean) {
  return queueWrite(() => AsyncStorage.setItem(musicKey, String(enabled)));
}

