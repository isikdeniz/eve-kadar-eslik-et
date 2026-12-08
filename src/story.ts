export type Scene =
  | 'stop' | 'meet' | 'smile' | 'sad' | 'walk' | 'alley' | 'door' | 'tea'
  | 'room' | 'kitchen' | 'photo' | 'fish' | 'shoes' | 'glasses' | 'concern'
  | 'surprised' | 'angry' | 'shift' | 'reveal' | 'shy' | 'hands' | 'close' | 'kitchenShy' | 'streetSally'
  | 'plants' | 'hall' | 'escapeRain' | 'returnStep' | 'returnHuman' | 'phone'
  | 'teaPrep' | 'teaHair' | 'teaServe' | 'teaDrink' | 'teaEmpty' | 'offerHand' | 'grip' | 'withdrawHand' | 'gripReaction'
  | 'noticeSally' | 'uneasyFace' | 'irateFace' | 'calmingFace' | 'settlingFace'
  | 'bathroom' | 'bathroomSink' | 'bathroomVanity' | 'bathroomDoor' | 'bathroomOpen' | 'bathroomHorror' | 'bathroomAmbush'
  | 'loungeCalm' | 'loungeWarm' | 'loungeDoubt' | 'loungeAngry' | 'loungeHuman' | 'loungePhone' | 'loungeHorror'
  | 'identityClose' | 'familyClose' | 'openDrawer' | 'sallyPortrait' | 'defenseObject' | 'caughtLook' | 'stunnedSally' | 'bonusRain'
  | 'portraitBack' | 'quietSeated' | 'bonusImpact' | 'entryKey' | 'keyDistress' | 'keyDistort'
  | 'confessionShift' | 'portraitGrief' | 'keyHorror' | 'keyKitchen' | 'kitchenPale' | 'kitchenAdvanced'
  | 'loungePale' | 'inspectHall' | 'kitchenRecover' | 'kitchenIrate' | 'loungeUneasy'
  | 'photoYearning' | 'photoHurt' | 'photoAnger' | 'photoSurprise' | 'friendRelief' | 'friendDoor' | 'friendOutside' | 'friendWink'
  | 'countdownForm';
export type Ending = 'good' | 'escape' | 'bad' | 'safe' | 'bonus';
export const clues = ['photo', 'fish', 'shoes', 'dust', 'clock', 'identity', 'plants', 'hall', 'portrait', 'defense'] as const;
export type Clue = typeof clues[number];
export const memories = ['radio', 'recipe'] as const;
export type Memory = typeof memories[number];
export type Scores = {
  friendship: number;
  threat: number;
  praise: number;
  flatteryStreak: number;
  clues: Clue[];
  memory?: Memory;
  portrait?: boolean;
  defense?: boolean;
  empathy?: boolean;
  usedFlattery?: boolean;
  pocketKey?: boolean;
  keyCheckFrom?: 'tea' | 'table' | 'home' | 'exploration';
  bathroomOpened?: boolean;
};
export type Atmosphere = 'rain' | 'steps' | 'interior' | 'kitchen' | 'clock' | 'silence' | 'transformation'
  | 'knock' | 'knockHard' | 'knockPanic' | 'bathroomShock' | 'bonusTension';
export type Choice = {
  text: string;
  next: string;
  friendship?: number;
  threat?: number;
  praise?: number;
  sincerity?: 'honest' | 'flattery';
  clue?: Clue;
  memory?: Memory;
  take?: 'portrait' | 'defense';
  empathy?: true;
  pocketKey?: boolean;
  keyCheckFrom?: Scores['keyCheckFrom'];
  bathroomOpened?: true;
  requires?: (scores: Scores) => boolean;
};
export type StoryNode = {
  chapter: number;
  scene: Scene;
  text: string;
  speaker?: 'Sally' | 'Sen' | 'Kız' | 'İç ses';
  atmosphere?: Atmosphere;
  next?: string;
  nextWhen?: { next: string; requires: (scores: Scores) => boolean }[];
  choices?: Choice[];
  ending?: Ending;
  timer?: { ms: number; next: string };
  manual?: true;
  subtleTension?: true;
  shadow?: number;
};

export const chapters = [
  'Son Otobüs', 'Saçağın Altında', 'Biraz Daha', 'Bizim Sokak',
  'Islak Kaldırım', 'Aynı Köşe', 'Eşik', 'Misafir', 'Mutfaktaki Ses', 'Kapının Ötesi',
];
export const startingScores: Scores = { friendship: 0, threat: 0, praise: 0, flatteryStreak: 0, clues: [] };

export function choose(scores: Scores, choice: Choice): Scores {
  const flatteryStreak = choice.sincerity === 'flattery' ? scores.flatteryStreak + 1
    : choice.sincerity === 'honest' ? 0 : scores.flatteryStreak;
  const provocation = choice.sincerity === 'flattery' && flatteryStreak === 3 ? 2 : 0;
  return {
    friendship: Math.max(0, scores.friendship + (choice.friendship ?? 0)),
    threat: Math.max(0, scores.threat + (choice.threat ?? 0) + provocation),
    praise: Math.max(0, scores.praise + (choice.praise ?? 0)),
    flatteryStreak,
    clues: choice.clue && !scores.clues.includes(choice.clue) ? [...scores.clues, choice.clue] : scores.clues,
    memory: choice.memory ?? scores.memory,
    portrait: scores.portrait || (!scores.defense && choice.take === 'portrait'),
    defense: scores.defense || (!scores.portrait && choice.take === 'defense'),
    pocketKey: choice.pocketKey ?? scores.pocketKey,
    keyCheckFrom: choice.keyCheckFrom ?? scores.keyCheckFrom,
    bathroomOpened: scores.bathroomOpened || choice.bathroomOpened === true,
    empathy: scores.empathy || choice.empathy === true,
    usedFlattery: scores.usedFlattery || choice.sincerity === 'flattery' || (choice.praise ?? 0) > 0,
  };
}

export function nextNode(node: StoryNode, scores: Scores) {
  return node.nextWhen?.find(branch => branch.requires(scores))?.next ?? node.next;
}

export function expiredTimerTarget(node: StoryNode, deadlineAt: number | undefined, now = Date.now()) {
  return deadlineAt !== undefined && now >= deadlineAt ? node.timer?.next : undefined;
}

export function autoReadDelay(characterCount: number) {
  return Math.max(2800, 1500 + characterCount * 71);
}

export const endings = {
  good: { title: 'Dost', text: 'Sally numarasını telefonuna kaydediyor. Yarın durakta yeniden buluşacaksınız.', scene: 'phone' },
  escape: { title: 'Çıkış', text: 'Bu gecelik kurtuldun.', scene: 'escapeRain' },
  bad: { title: 'Açlık', text: "Sally'nin ziyafeti oldun.", scene: 'reveal' },
  safe: { title: 'Eve Dönüş', text: 'Eve vardığında yağmur dinmiş oluyor. Sabah duraktan tek başına geçiyorsun.', scene: 'stop' },
  bonus: { title: 'Son Anda', text: 'Bu gece huzurlu uyuyamayabilirsin.', scene: 'bonusRain' },
} as const;

const found = (clue: Clue) => (scores: Scores) => scores.clues.includes(clue);
const unseen = (clue: Clue) => (scores: Scores) => !scores.clues.includes(clue);
const doubtsPraise = ({ friendship, threat, praise }: Scores) =>
  praise >= 3 || (praise >= 2 && (friendship < 8 || threat >= 2));
const hasPortrait = ({ portrait }: Scores) => portrait === true;
const hasDefense = ({ defense }: Scores) => defense === true;
const emptyHands = ({ portrait, defense }: Scores) => !portrait && !defense;
const hasUnnoticedKey = ({ pocketKey, keyCheckFrom }: Scores) => !!pocketKey && !keyCheckFrom;
const trusts = ({ portrait, empathy, memory, friendship, threat, usedFlattery }: Scores) =>
  !!portrait && !!empathy && !!memory && friendship >= 8 && threat <= 2 && !usedFlattery;
const knows = ({ clues }: Scores) => clues.filter(clue => clue !== 'portrait' && clue !== 'defense').length >= 2;
const sawHall = found('hall');
const canSlipAway = (scores: Scores) => sawHall(scores) || knows(scores);
const canLeaveQuietly = (scores: Scores) => canSlipAway(scores) || (scores.friendship >= 6 && scores.threat <= 1);
const noticedSomething = ({ clues }: Scores) => clues.some(clue => clue !== 'portrait' && clue !== 'defense');

export const story: Record<string, StoryNode> = {
  start: { chapter: 0, scene: 'stop', text: 'Yağmur bastırınca durağa sığınıyorsun.', next: 'lateBus' },
  lateBus: { chapter: 0, scene: 'stop', text: '(Saat de çok geç oldu. Bu saatte otobüs geçer mi ki?)', next: 'noticeSally' },
  noticeSally: { chapter: 0, scene: 'noticeSally', text: '(Aa, biri daha bekliyor.)', next: 'meet' },
  meet: { chapter: 0, scene: 'meet', speaker: 'Kız', text: 'Merhaba. Son otobüsün saat kaçta olduğunu biliyor musun?', choices: [
    { text: 'Saat 23.48’de. Beraber bekleyebiliriz.', next: 'busWait', friendship: 1 },
    { text: 'Sanırım son seferi kaçırdık.', next: 'busMissed' },
    { text: 'Bilmiyorum. Tarifeye bakalım mı?', next: 'busUnsure' },
  ] },
  intro: { chapter: 1, scene: 'meet', speaker: 'Sally', text: 'Bu arada, ben Sally.', choices: [
    { text: 'Tanıştığımıza memnun oldum.', next: 'name', friendship: 1 },
    { text: 'Bankın kuru tarafını göster.', next: 'nameCompliment', friendship: 2 },
    { text: 'Gülümse.', next: 'nameSmile' },
  ] },
  name: { chapter: 1, scene: 'meet', speaker: 'Sen', text: 'Ben de {ad}.', next: 'quiet' },
  share: { chapter: 2, scene: 'meet', speaker: 'Sally', text: 'Böyle havalarda annem mutfakta radyoyu açardı. Sen yağmur yağınca ne yaparsın?', choices: [
    { text: 'Dedemin radyosundan söz et.', next: 'radioStory', memory: 'radio', friendship: 3 },
    { text: 'Babaannemle yağmuru nasıl dinlediğimizi anlat.', next: 'recipeStory', memory: 'recipe', friendship: 3 },
    { text: 'Genelde sessizliği tercih ederim.', next: 'giveSpace' },
  ] },
  request: { chapter: 3, scene: 'sad', speaker: 'Sally', text: 'Bu saatte tek başıma yürümekten biraz korkuyorum. Eve kadar bana eşlik eder misin?', choices: [
    { text: 'Tabii. Beraber gidelim.', next: 'roadStart', friendship: 1 },
    { text: 'Olur. Aydınlık caddeden gidelim.', next: 'roadReason' },
    { text: 'Üzgünüm, eve gitmem gerekiyor.', next: 'earlyStop' },
  ] },
  homeQuestion: { chapter: 4, scene: 'streetSally', speaker: 'Sally', text: 'Buralarda mı oturuyorsun?', choices: [
    { text: 'Evet, birkaç sokak ötede.', next: 'homeLocal', friendship: 1 },
    { text: 'Hayır, bu mahalleyi pek bilmiyorum.', next: 'homeAway' },
    { text: 'Neden sordun?', next: 'homePrivate' },
  ] },
  routeQuestion: { chapter: 4, scene: 'walk', text: 'Sally yol ayrımında duruyor.', choices: [
    { text: 'Caddeyi takip et.', next: 'brightRoute' },
    { text: 'Sally’yle yan sokaktan devam et.', next: 'familiarRoute', friendship: 1 },
    { text: 'Burada vedalaş.', next: 'streetExit' },
  ] },
  corner: { chapter: 5, scene: 'alley', text: 'Bir balkonun lambası sönüyor. Yerdeki su birikintisinde ışık yanmaya devam ediyor.', next: 'middle' },
  middle: { chapter: 6, scene: 'door', speaker: 'Sally', text: 'İşte geldik. Buraya kadar yürüdüğün için teşekkür ederim.', next: 'finalChoice' },
  finalChoice: { chapter: 6, scene: 'door', speaker: 'Sally', text: 'Montun sırılsıklam. Biraz ısınmak ister misin?', choices: [
    { text: 'Olur. Bir çay iyi gider.', next: 'enter', friendship: 1 },
    { text: 'Birkaç dakika kalabilirim.', next: 'enter' },
    { text: 'Teşekkürler, başka zaman.', next: 'thresholdExit' },
  ] },
  guestSeat: { chapter: 7, scene: 'room', text: 'Sally mutfakta çay hazırlarken salonda bekliyorsun.', atmosphere: 'interior', choices: [
    { text: 'Salonu incele.', next: 'search' },
    { text: 'Sally’nin yanına git.', next: 'joinKitchen', friendship: 1 },
    { text: 'Biraz yalnız kalmak iste.', next: 'thinkAlone' },
  ] },
  search: { chapter: 7, scene: 'room', atmosphere: 'interior', text: 'Nereye bakmak istersin?', choices: [
    { text: 'Akvaryum', next: 'inspectFish', clue: 'fish', requires: unseen('fish') },
    { text: 'Aile fotoğrafı', next: 'inspectPhoto', clue: 'photo', requires: unseen('photo') },
    { text: 'Ayakkabılar', next: 'inspectShoes', clue: 'shoes', requires: unseen('shoes') },
    { text: 'Sehpa', next: 'inspectIdentity', clue: 'identity', requires: unseen('identity') },
    { text: 'Bitkiler', next: 'inspectPlants', clue: 'plants', requires: unseen('plants') },
    { text: 'Loş koridor', next: 'inspectHall', clue: 'hall', requires: unseen('hall') },
    { text: 'İncelemeyi bırak.', next: 'afterExploration' },
  ] },
  afterExploration: { chapter: 7, scene: 'keyKitchen', atmosphere: 'interior', text: 'Sally tezgâhtan sana dönüyor.', choices: [
    { text: 'Sanırım burası senin evin değil.', next: 'explorationHome', threat: 1, keyCheckFrom: 'exploration', requires: noticedSomething },
    { text: 'Bu eşyalar kime ait?', next: 'explorationThings', threat: 1, keyCheckFrom: 'exploration', requires: noticedSomething },
    { text: 'Konuyu açma.', next: 'sugarQuestion' },
  ] },
  inspectFish: { chapter: 7, scene: 'fish', atmosphere: 'interior', text: '(Balık ölmüş.)', next: 'search' },
  inspectPhoto: { chapter: 7, scene: 'familyClose', atmosphere: 'interior', text: '(Bu fotoğrafların hiçbirinde Sally yok.)', next: 'search' },
  inspectShoes: { chapter: 7, scene: 'shoes', atmosphere: 'interior', text: '(Botları nasıl kupkuru kalmış?)', next: 'search' },
  inspectIdentity: { chapter: 7, scene: 'identityClose', atmosphere: 'interior', text: '(Bu kadın Sally değil.)', next: 'search' },
  inspectHall: { chapter: 7, scene: 'inspectHall', atmosphere: 'interior', text: '(Koridorun sonunda bir kapı var. Işık oraya kadar ulaşmıyor.)', next: 'search' },
  thinkAlone: { chapter: 7, scene: 'room', atmosphere: 'interior', text: '(Biraz yalnız kalıp düşünmem lazım.)', choices: [
    { text: 'Yüzünü yıkamak için tuvaleti sor.', next: 'bathroomExcuse' },
    { text: 'Burada oturup çayı bekle.', next: 'sitAlone' },
  ] },
  drawerOpportunity: { chapter: 8, scene: 'bathroomVanity', atmosphere: 'interior', text: 'Lavabonun altında bir çekmece var.', choices: [
    { text: 'İşine yarayacak bir şey bulmak için çekmeceye bak.', next: 'drawerSearch' },
    { text: 'Çekmeceye dokunma.', next: 'bathroomKnock' },
  ] },
  drawerSearch: { chapter: 8, scene: 'openDrawer', atmosphere: 'interior', text: 'Çekmecede eski bir fotoğraf ve bir şamdan var.', next: 'drawerDefense' },
  drawerSelect: { chapter: 8, scene: 'openDrawer', atmosphere: 'interior', text: 'Hangisini alacaksın?', choices: [
    { text: 'Şamdanı al.', next: 'bathroomKnock', take: 'defense', clue: 'defense', requires: emptyHands },
    { text: 'Fotoğrafı al.', next: 'bathroomKnock', take: 'portrait', clue: 'portrait', requires: emptyHands },
    { text: 'Çekmeceyi kapat.', next: 'bathroomKnock' },
  ] },
  drawerPortrait: { chapter: 8, scene: 'sallyPortrait', atmosphere: 'interior', text: 'Kenarları yıpranmış fotoğrafta Sally gülümsüyor.', next: 'drawerPortraitBack' },
  drawerPortraitBack: { chapter: 8, scene: 'portraitBack', atmosphere: 'interior', text: '“Keşke hep böyle kalabilsem.”', next: 'drawerSelect' },
  drawerDefense: { chapter: 8, scene: 'defenseObject', atmosphere: 'interior', text: 'Çekmecenin dibinde pirinç bir şamdan duruyor.', next: 'drawerPortrait' },
  inspectPlants: { chapter: 7, scene: 'plants', atmosphere: 'interior', text: '(Toprak çatlamış. Ne zamandır sulanmıyorlar?)', next: 'search' },
  sugarQuestion: { chapter: 8, scene: 'kitchen', atmosphere: 'interior', speaker: 'Sally', text: 'Şeker kullanıyor musun?', choices: [
    { text: 'Evet, bir tane.', next: 'sugarYes' },
    { text: 'Hayır, teşekkür ederim.', next: 'sugarNo' },
    { text: 'Burada yalnız mı oturuyorsun?', next: 'aloneAnswer', threat: 1 },
  ] },
  cupMemory: { chapter: 8, scene: 'teaEmpty', atmosphere: 'interior', text: 'Sally boş fincanını tabağına bırakıyor.', next: 'teaReply', nextWhen: [
    { next: 'secondCup', requires: ({ memory }) => memory === 'radio' },
    { next: 'rememberRecipe', requires: ({ memory }) => memory === 'recipe' },
  ] },
  whyAsk: { chapter: 8, scene: 'concern', atmosphere: 'interior', speaker: 'Sally', text: 'Neden sordun?', choices: [
    { text: 'Fotoğrafı gördüm.', next: 'photoAnswer', threat: 1, keyCheckFrom: 'tea', requires: found('photo') },
    { text: 'Sadece merak ettim.', next: 'curiousAnswer' },
    { text: 'Boş ver.', next: 'dropQuestion', threat: -1 },
  ] },
  drawer: { chapter: 8, scene: 'quietSeated', atmosphere: 'interior', text: 'Sally elini fincanının yanına koyuyor.', choices: [
    { text: 'Sally’ye yardım etmeyi teklif et.', next: 'helpSally', friendship: 1 },
    { text: 'Kimliğin kime ait olduğunu sor.', next: 'whoIsIt', threat: 1, keyCheckFrom: 'table', requires: found('identity') },
    { text: 'Fotoğraftaki aileyi sor.', next: 'askAboutFamily', threat: 1, keyCheckFrom: 'table', requires: found('photo') },
    { text: 'Çayını yudumla.', next: 'staySeated' },
  ] },
  helpChoice: { chapter: 8, scene: 'surprised', atmosphere: 'interior', text: 'Sally fincanını masaya bırakıyor.', choices: [
    { text: 'İsterse yanında biraz daha kalabileceğini söyle.', next: 'helpBond', friendship: 2 },
    { text: 'Çayını bitirirken onu dinle.', next: 'staySeated' },
  ] },
  idDecision: { chapter: 8, scene: 'caughtLook', atmosphere: 'interior', speaker: 'Sally', text: 'Bunları konuşmasak olmaz mı?', choices: [
    { text: 'Konuyu kapatıp çayına dön.', next: 'staySeated', threat: -1 },
    { text: 'Neden cevap vermediğini sor.', next: 'itemCounter', threat: 1 },
  ] },
  threatChoice: { chapter: 8, scene: 'caughtLook', atmosphere: 'interior', text: 'Sally ellerini masaya dayıyor. Kapının önü hâlâ boş.', choices: [
    { text: 'Telefonu cebinde bırak ve çık.', next: 'quietExit' },
    { text: 'Geri çekil ve Sally’yi dinle.', next: 'threatSeat', threat: -1 },
  ] },
  lastQuiet: { chapter: 8, scene: 'close', atmosphere: 'interior', text: 'Sally susuyor. Elini masanın kenarına koyuyor.', choices: [
    { text: 'Burada kal ve ne söyleyeceğini bekle.', next: 'seeChange' },
    { text: 'Montunu almak için ayağa kalk.', next: 'quietExit', requires: canSlipAway },
    { text: 'Evin kime ait olduğunu sor.', next: 'homeOwnership', keyCheckFrom: 'home', requires: knows },
  ] },
  revealChoice: { chapter: 9, scene: 'shift', atmosphere: 'interior', text: 'Sally başını kaldırıyor. Parmakları fincanın yanında eskisinden daha uzun görünüyor.', choices: [
    { text: 'Fotoğrafı masaya bırak.', next: 'kitchenPortrait', requires: hasPortrait },
    { text: 'Fark ettiklerini sakla. Sally mutfağa dönene kadar bekle.', next: 'resolveEscape', requires: knows },
    { text: 'Biraz hava almak istediğini söyle.', next: 'lastExit' },
    { text: 'Sandalyeyi itip kapıya koş.', next: 'caughtAtDoor', threat: 2 },
  ] },
  deescalate: { chapter: 9, scene: 'shift', atmosphere: 'interior', text: 'Sally sana bakıyor. Telefonun cebinde.', choices: [
    { text: 'Ellerini görünür tut ve kapıya yürü.', next: 'lastExit' },
    { text: 'Tehdidini geri al ve yerinde kal.', next: 'revealChoice', threat: -2 },
    { text: 'Sandalyeyi itip panikle kaç.', next: 'caughtAtDoor', threat: 2 },
  ] },
  safeEnd: { chapter: 6, scene: 'stop', text: 'Bir araç çağırıp eve dönüyorsun.', ending: 'safe' },
  escapeEnd: { chapter: 9, scene: 'escapeRain', text: 'Arkanı dönmeden yağmurun altında koşuyorsun.', ending: 'escape', atmosphere: 'rain' },
  friendEnd: { chapter: 9, scene: 'phone', speaker: 'Sally', text: 'Numaram sende. Yarın yağmur yağmasa da görüşelim mi?', ending: 'good', atmosphere: 'interior' },
  deathEnd: { chapter: 9, scene: 'reveal', text: '', ending: 'bad', atmosphere: 'transformation' },
  bathroomDeathEnd: { chapter: 9, scene: 'bathroomHorror', text: '', ending: 'bad', atmosphere: 'bathroomShock' },
  bathroomAmbushEnd: { chapter: 9, scene: 'bathroomAmbush', text: '', ending: 'bad', atmosphere: 'bathroomShock' },
  loungeDeathEnd: { chapter: 9, scene: 'loungeHorror', text: '', ending: 'bad', atmosphere: 'transformation' },
};

function sequence(id: string, chapter: number, scene: Scene, next: string, script: string, atmosphere?: Atmosphere) {
  const lines = script.trim().split('\n');
  const key = (index: number) => index === 0 ? id : `${id}_${index + 1}`;
  lines.forEach((line, index) => {
    const speaker = line.startsWith('S ') ? (chapter === 0 ? 'Kız' : 'Sally') : line.startsWith('P ') ? 'Sen' : undefined;
    story[key(index)] = {
      chapter, scene, atmosphere, speaker, text: speaker ? line.slice(2) : line,
      next: index === lines.length - 1 ? next : key(index + 1),
    };
  });
}

sequence('busWait', 0, 'smile', 'intro', `
S Sağ ol. Seni görünce doğru durakta olduğumu anladım.
Kız
`);
sequence('busMissed', 0, 'sad', 'intro', `
S Yetişirim diye düşünmüştüm. Keşke biraz daha erken çıksaydım.
`);
sequence('busUnsure', 0, 'meet', 'intro', `
S Olur. Camın buğusunu silince saat görünür belki.
Kız ıslanan koluna bakıp gülümsüyor.
`);
story.busUnsure_2.scene = 'shy';
sequence('nameCompliment', 1, 'meet', 'name', `
S Sağ ol. Buraya su damlamıyor.
`);
sequence('nameSmile', 1, 'meet', 'quiet', `
S Tamam, adını sonra söylersin.
`);
sequence('quiet', 2, 'meet', 'share', `
Yağmur durağın tavanına vuruyor. Sally bankın kuru tarafını gösteriyor.
S Islak tarafa geçme. Su tam oradan akıyor.
P Sağ ol. Bu saatte yağmurun böyle bastıracağını düşünmemiştim.
`);
sequence('radioStory', 2, 'meet', 'rainStops', `
P Dedem geceleri radyoyu açık bırakırdı. Fırtına çıktığında onunla aynı odada otururdum.
S Sesi duyunca yanında biri olduğunu bilmek iyi geliyordur.
P Şimdi bazen radyoyu ben açıyorum.
S Ben de bazen radyoyu açık bırakıyorum. Yağmurda sesi zor duyuluyor.
`);
sequence('recipeStory', 2, 'smile', 'rainStops', `
P Babaannemle pencereyi açıp yağmuru dinlerdik. Ben korktuğumda o hep yanımda beklerdi.
S Hiç konuşmadan mı?
P Bazen hiç konuşmazdık. Yanımda oturması yeterdi.
S Bunu iyi anlıyorum.
P İstersen yağmur dinene kadar burada oturabiliriz.
S Olur. Ama kalkmadan önce bir şey soracağım.
`);
sequence('giveSpace', 2, 'meet', 'rainStops', `
S Tamam. Yağmurun sesini dinleyelim.
`);
sequence('rainStops', 2, 'meet', 'request', `
Son sefer saati geçiyor. Durağa hiçbir otobüs yanaşmıyor.
S Evim yakın ama apartmana çıkan sokak karanlık.
`);
sequence('roadStart', 3, 'streetSally', 'homeQuestion', `
Sally banktan kalkıyor. Birlikte kaldırıma çıkıyorsunuz.
S Teşekkür ederim. Beraber yürürsek daha rahat ederim.
`, 'steps');
sequence('roadReason', 3, 'meet', 'roadStart', `
S Olur. Şu lambanın altından caddeye çıkabiliriz.
`, 'rain');
sequence('homeLocal', 4, 'streetSally', 'routeQuestion', `
S O zaman bu caddeyi biliyorsundur. Bir sonraki köşeden döneceğiz.
`, 'steps');
sequence('homeAway', 4, 'streetSally', 'routeQuestion', `
S O zaman aydınlık caddeden gidelim. Oradan yolu bulmak daha kolay.
`, 'steps');
sequence('homePrivate', 4, 'streetSally', 'routeQuestion', `
S Yolu tarif etmem gerekir mi diye sordum.
`, 'steps');
sequence('brightRoute', 4, 'walk', 'corner', `
Bir dükkânın önünden geçiyorsunuz. Vitrinde tek bir lamba yanıyor.
S Çocukken şu vitrine bakarak eve ne kadar kaldığını hesaplardım.
P Şimdi de işe yarıyor mu?
S Genelde. Bir sonraki köşeyi dönünce apartman görünüyor.
Vitrinin lambası sönüyor. Camda arkadan gelen kimse görünmüyor.
`, 'steps');
sequence('familiarRoute', 4, 'alley', 'corner', `
S Şu saçağın altından geçelim. Burada kaldırım daha geniş.
P Bu yolu sık mı kullanıyorsun?
S Hemen her gece. Geçide gelince genelde daha hızlı yürürüm.
P İstersen burada biraz yavaşlayalım.
S İyi olur. Acelem yok.
P Köşeye kadar yan yana yürüyebiliriz.
Geçidin ilerisinde bir kapı kapanıyor. Sokakta kimse görünmüyor.
`, 'steps');
sequence('earlyStop', 3, 'sad', 'safeEnd', `
S Biraz daha bekleyemez misin? Seninle konuşmak hoşuma gitmişti.
`, 'rain');
sequence('streetExit', 4, 'streetSally', 'safeEnd', `
S Emin misin? Evim şu köşenin hemen arkasında.
`, 'rain');
sequence('thresholdExit', 6, 'door', 'safeEnd', `
S Bir fincan çay bile içmez misin? Seni biraz daha görmek istemiştim.
`, 'rain');
sequence('enter', 7, 'room', 'hallArrival', `
Kapı kapanınca yağmurun sesi kesiliyor.
S Kusura bakma, misafir beklemiyordum.
Sally botlarını paspasın soluna bırakıyor. Sen de ayakkabılarını sağa koyuyorsun.
S Sen otur, ben mutfağa geçiyorum.
S Montunu sandalyeye asabilirsin.
Mutfak lambası yanıyor. Koridor karanlık kalıyor.
`, 'interior');
story.entryKey = { chapter: 7, scene: 'entryKey', atmosphere: 'interior', text: 'Sally’nin sırtı dönük. Tezgâhın kenarında bir anahtar gözüne çarpıyor.', choices: [
  { text: 'Anahtarı cebine koy.', next: 'pocketKeyThought', pocketKey: true },
  { text: 'Dokunma.', next: 'teaPreparation' },
] };
story.pocketKeyThought = { chapter: 7, scene: 'entryKey', atmosphere: 'interior', speaker: 'İç ses', text: 'Anahtarı aldığıma göre dikkat çekmemeliyim.', next: 'teaPreparation' };
sequence('hallArrival', 7, 'hall', 'entryKey', `
Koridor lambası bir an yanıyor. Kapının üstündeki zincir ışığı yakalıyor.
`, 'interior');
sequence('teaPreparation', 7, 'teaPrep', 'teaHairCheck', `
Sally sırtı sana dönükken çaydanlığın kapağını kaldırıyor.
`, 'interior');
sequence('teaHairCheck', 7, 'teaHair', 'guestSeat', `
(Saçları az önce de bu kadar uzun muydu?)
`, 'interior');
story.keyArrival = { chapter: 8, scene: 'teaPrep', atmosphere: 'interior', text: 'Sally çayı dolduruyor.', next: 'teaServed', nextWhen: [
  { next: 'keyQuestion', requires: ({ pocketKey, keyCheckFrom }) => !!pocketKey && keyCheckFrom === 'tea' },
] };
story.keyQuestion = { chapter: 8, scene: 'keyKitchen', atmosphere: 'interior', speaker: 'Sally', text: 'Anahtarımı gördün mü?', choices: [
  { text: 'Hayır, görmedim.', next: 'keySilence' },
  { text: 'Evet, bende. Alabilirsin.', next: 'keyThanks', pocketKey: false, friendship: 1, threat: -1 },
] };
story.keyThanks = { chapter: 8, scene: 'keyKitchen', atmosphere: 'interior', speaker: 'Sally', text: 'Sağ ol. Bir an kaybettim sandım.', next: 'teaServed', nextWhen: [
  { next: 'keyThanksAtTable', requires: ({ keyCheckFrom }) => keyCheckFrom === 'table' },
  { next: 'seeChange', requires: ({ keyCheckFrom }) => keyCheckFrom === 'home' },
  { next: 'sugarQuestion', requires: ({ keyCheckFrom }) => keyCheckFrom === 'exploration' },
] };
sequence('explorationHome', 7, 'keyKitchen', 'explorationKeyCheck', `
S Burası bir arkadaşımın evi. Bir süreliğine burada kalıyorum.
S Beni sorguya mı çekeceksin?
`, 'interior');
sequence('explorationThings', 7, 'keyKitchen', 'explorationKeyCheck', `
S Çoğu arkadaşımın. Eşyalarıma bakman hoşuma gitmedi.
`, 'interior');
story.explorationKeyCheck = { chapter: 7, scene: 'keyKitchen', atmosphere: 'interior', text: 'Sally tezgâhta anahtarını bıraktığı yere bakıyor.', next: 'sugarQuestion', nextWhen: [
  { next: 'keyQuestion', requires: ({ pocketKey }) => !!pocketKey },
] };
story.keyThanksAtTable = { chapter: 8, scene: 'teaPrep', atmosphere: 'interior', text: 'Sally anahtarı bırakıp masaya dönüyor.', next: 'idDecision' };
story.keySilence = { chapter: 8, scene: 'keyKitchen', atmosphere: 'silence', text: 'Sally birkaç saniye cevap vermiyor.', timer: { ms: 2400, next: 'keyDoubt' } };
sequence('keyDoubt', 8, 'keyDistress', 'keyDistortion', `
S Emin misin?
Sally iki eliyle saçlarına asılıyor.
S Yalan söylüyorsun!
`, 'interior');
story.keyDistortion = { chapter: 8, scene: 'keyDistort', atmosphere: 'interior', speaker: 'Sally', text: 'Sen de beni terk edeceksin!', next: 'keyDeathEnd', shadow: 0.47 };
story.keyDeathEnd = { chapter: 9, scene: 'keyHorror', atmosphere: 'transformation', text: '', ending: 'bad' };
sequence('joinKitchen', 7, 'kitchen', 'sugarQuestion', `
S Geldiğini duymadım. İstersen fincanları uzat.
Sally iki çiçek desenli fincanı yan yana koyuyor.
`, 'interior');
sequence('sitAlone', 7, 'room', 'sugarQuestion', `
Mutfaktan kaşık sesi gelince tezgâha yaklaşıyorsun.
`, 'interior');
sequence('sugarYes', 8, 'teaPrep', 'keyArrival', `
S Demek tatlı seviyorsun. Bir tane koyayım, öbürünü sana bırakayım.
`, 'interior');
sequence('sugarNo', 8, 'teaPrep', 'keyArrival', `
S Oo, sek erkek ha?
Sally tezgâhın başında hafifçe gülüyor.
`, 'interior');
sequence('teaServed', 8, 'teaServe', 'teaSip', `
Sally çayları getirip karşına oturuyor.
S En güzel fincanımı verdim. Bu ayrıcalığı herkese tanımam.
S Şaka bir yana, yanında konuşacak konu aramak zorunda kalmıyorum.
`, 'interior');
sequence('teaSip', 8, 'teaDrink', 'cupMemory', `
Sally buharı tüten çayını tek seferde bitiriyor.
(O çay kaynar değil miydi?)
`, 'interior');
sequence('secondCup', 8, 'teaEmpty', 'teaReply', `
S Dedenin radyosunu hatırladım. Şimdi evde konuşan iki kişi var.
`, 'interior');
sequence('rememberRecipe', 8, 'teaEmpty', 'teaReply', `
S Babaannen gibi yanında sessizce oturabilirim. İstersen tabii.
`, 'interior');
story.teaReply = { chapter: 8, scene: 'teaEmpty', speaker: 'Sally', atmosphere: 'interior', text: 'İyi ki bana eşlik ettin. Yanında yol kısa geldi.', choices: [
  { text: 'Ben de başta ne diyeceğimi bilememiştim.', next: 'indoorHandChoice', friendship: 1 },
  { text: 'Bir dahaki sefere daha uzun yoldan gideriz.', next: 'teaFlirt', friendship: 1, sincerity: 'honest' },
  { text: 'Senin gibi biriyle kim olsa kalırdı.', next: 'indoorHandChoice', praise: 1 },
] };
sequence('teaFlirt', 8, 'quietSeated', 'indoorHandChoice', `
S Bir dahaki sefer mi? O zaman yolu ben seçerim, çayı sen yaparsın.
`, 'interior');
sequence('aloneAnswer', 8, 'surprised', 'whyAsk', `
S Artık öyle.
Mutfaktaki tıkırtı kesiliyor.
`, 'interior');
sequence('photoAnswer', 8, 'concern', 'keyArrival', `
S Ne kadar meraklısın.
S Bazı fotoğraflar yıllardır orada duruyor.
S Çayı nasıl içersin?
Sally yeniden çaydanlığa dönüyor.
`, 'interior');
sequence('curiousAnswer', 8, 'concern', 'keyArrival', `
S Bazen misafir geliyor. Çayı çoğunlukla tek başıma içiyorum.
`, 'interior');
sequence('dropQuestion', 8, 'kitchen', 'keyArrival', `
S Tamam. Çayı birazdan getiririm.
`, 'interior');
sequence('helpSally', 8, 'quietSeated', 'helpChoice', `
P Yardım edebilir miyim?
S Biraz daha oturursan sevinirim.
Sally sandalyesini masaya yaklaştırıyor.
`, 'interior');
sequence('helpBond', 8, 'close', 'lastQuiet', `
Sally ellerini fincanının etrafına topluyor.
S Teşekkür ederim. Birinin burada kalmasını istemek beni biraz utandırıyor.
P İstersen çay bitene kadar oturabilirim.
S İstersen çay bitince de biraz oturabiliriz.
S Bu akşam seni durakta hiç görmemiş olmayı düşünmek istemiyorum.
`, 'interior');
story.helpBond_2.scene = 'quietSeated';
story.indoorHandChoice = { chapter: 8, scene: 'offerHand', atmosphere: 'interior', text: 'Sally avucunu açıp elini sana doğru uzatıyor.', choices: [
  { text: 'Elini tut.', next: 'indoorHand', friendship: 1 },
  { text: 'Elini tutma.', next: 'indoorHandPause' },
] };
sequence('indoorHand', 8, 'hands', 'handReply', `
S Uzun zamandır kendimi bu kadar iyi hissetmemiştim.
S Biliyor musun, aslında çok yalnızım.
`, 'interior');
story.handReply = { chapter: 8, scene: 'hands', atmosphere: 'interior', text: 'Sally cevabını bekliyor.', choices: [
  { text: 'Artık yalnız değilsin.', next: 'handReassure', friendship: 2 },
  { text: 'Senin gibi birinin yalnız olmasına şaşırdım.', next: 'gripTight', threat: 1, praise: 1 },
  { text: 'Sanırım artık gitmeliyim.', next: 'gripTight', threat: 2 },
] };
sequence('handReassure', 8, 'hands', 'handRelease', `
Sally cevabını dinlerken gözlerini eline indiriyor.
`, 'interior');
story.handReassure.nextWhen = [{ next: 'gripTight', requires: ({ threat, memory, friendship }) => threat >= 3 || (!memory && friendship < 6) }];
sequence('handRelease', 8, 'close', 'drawer', `
Sally gülümsüyor ve elini yavaşça bırakıyor.
`, 'interior');
sequence('gripTight', 8, 'hands', 'gripReaction', `
Sally’nin parmakları elinin etrafında sıkılıyor.
(Elimi bırakmıyor...)
`, 'interior');
story.gripTight_2.next = 'gripAlarm';
sequence('gripAlarm', 8, 'hands', 'gripReaction', `
(Ne oluyor?)
`, 'interior');
story.gripReaction = { chapter: 8, scene: 'hands', atmosphere: 'interior', text: '(Elimi neden bu kadar sıkı tutuyor?)', choices: [
  { text: 'Elini zorla çek.', next: 'pullAway', threat: 2 },
  { text: 'Senin yanında herkes iyi hisseder, de.', next: 'handCompliment', praise: 1 },
  { text: 'Sakin kal ve konuşmaya devam et.', next: 'handCalm', threat: -2, empathy: true },
] };
sequence('pullAway', 8, 'gripReaction', 'caughtAtDoor', `
Elini hızla çekince fincan devriliyor.
`, 'interior');
story.pullAway.nextWhen = [{ next: 'deathEnd', requires: ({ threat }) => threat >= 4 }];
sequence('handCompliment', 8, 'hands', 'handRecovery', `
P Senin yanında herkes iyi hisseder, Sally.
`, 'interior');
story.handCompliment.nextWhen = [{ next: 'praiseDoubt', requires: doubtsPraise }];
sequence('praiseDoubt', 8, 'hands', 'praiseAnswer', `
S Bunları gerçekten düşündüğün için söylemiyorsun.
S Sana inanmıyorum.
`, 'interior');
story.praiseAnswer = { chapter: 8, scene: 'close', atmosphere: 'interior', text: 'Sally sana bakmayı sürdürüyor.', choices: [
  { text: 'Korktuğunu ve ne diyeceğini bilemediğini söyle.', next: 'praiseApology', praise: -2, threat: -1 },
  { text: 'Yanıldığını söyle. İltifatını tekrar et.', next: 'deathEnd', praise: 1 },
] };
sequence('praiseApology', 8, 'hands', 'handRecovery', `
P Bir şey söylemezsem daha kötü olacak sandım. Ne diyeceğimi bilemedim.
S Bunu daha önce söyleyebilirdin.
`, 'interior');
sequence('handCalm', 8, 'hands', 'handRecovery', `
P Seni dinliyorum. Ama elimi biraz gevşetir misin?
S Tamam. Fark etmedim.
`, 'interior');
sequence('handRecovery', 8, 'hands', 'handSettling', `
Sally’nin eli gevşiyor. Yüzündeki sert çizgiler hâlâ belirgin.
`, 'interior');
sequence('handSettling', 8, 'settlingFace', 'drawer', `
S Biraz bekler misin? Konuşmaya devam etmek istiyorum.
`, 'interior');
sequence('indoorHandPause', 8, 'withdrawHand', 'refuseHand', `
Sally elini geri çekiyor. Gülümsemesi yavaşça kayboluyor.
`, 'interior');
story.refuseHand = { chapter: 8, scene: 'withdrawHand', atmosphere: 'interior', speaker: 'Sally', text: 'Neden?', choices: [
  { text: 'Ellerim çok terli, kusura bakma.', next: 'refusalExplain' },
  { text: 'Biraz utangacım.', next: 'refusalShy', friendship: 1 },
  { text: 'Kendimi pek iyi hissetmiyorum.', next: 'refusalUnwell' },
  { text: 'Kapıya doğru koş.', next: 'caughtAtDoor', threat: 2 },
] };
sequence('refusalExplain', 8, 'close', 'drawer', `
S Anladım. Seni zorlamak istemedim.
`, 'interior');
story.refusalExplain.nextWhen = [{
  next: 'uneasyRefusal', requires: ({ threat, friendship }) => threat >= 2 || friendship < 4,
}];
sequence('refusalShy', 8, 'close', 'drawer', `
S Ben de biraz utandım. Sorun değil.
`, 'interior');
story.refusalShy.nextWhen = [{ next: 'uneasyRefusal', requires: ({ threat }) => threat >= 3 }];
sequence('refusalUnwell', 8, 'withdrawHand', 'escapeWait', `
S İstersen biraz otur. Yüzün solmuş.
`, 'interior');
sequence('uneasyRefusal', 8, 'settlingFace', 'drawer', `
S Tamam. Bir an beni yanlış anladığını düşündüm.
Sally başka tarafa bakıyor. Gözlerinin rengi bir an soluyor.
`, 'interior');
sequence('whoIsIt', 8, 'caughtLook', 'itemKeyCheck', `
S Ne kadar meraklısın.
S Çayın soğuyor.
Sally’nin eli fincanın üzerinde duraksıyor.
`, 'interior');
sequence('askAboutFamily', 8, 'caughtLook', 'itemKeyCheck', `
S Çerçeveler burada ben taşınmadan önce de vardı.
S Çayına biraz daha su koyayım mı?
`, 'interior');
story.itemKeyCheck = { chapter: 8, scene: 'caughtLook', atmosphere: 'interior', text: 'Sally tezgâha göz atıyor.', next: 'idDecision', nextWhen: [
  { next: 'keyQuestion', requires: ({ pocketKey }) => !!pocketKey },
] };
sequence('homeOwnership', 8, 'quietSeated', 'homeOwnershipAnswer', `
P Sanırım burası senin evin değil.
S Yani sen bana hırsız mı diyorsun?
`, 'interior');
story.homeOwnershipAnswer = { chapter: 8, scene: 'caughtLook', atmosphere: 'interior', text: 'Sally cevabını bekliyor.', choices: [
  { text: 'Sanırım öyle.', next: 'homeAnger', friendship: -2, threat: 2 },
  { text: 'Hayır, sadece merak ettim.', next: 'homeExplanation' },
  { text: 'Yanlış anladın, öyle demek istemedim.', next: 'homeExplanation', threat: -1 },
] };
sequence('homeExplanation', 8, 'quietSeated', 'homeCheck', `
S Burası aslında bir arkadaşımın evi.
S Geçici olarak burada kalıyorum.
`, 'interior');
sequence('homeAnger', 8, 'teaPrep', 'homeCheck', `
Sally fincanını tezgâha bırakıyor.
S Bunu duymayı beklemiyordum.
`, 'interior');
story.homeAnger_2.scene = 'kitchenPale';
story.homeCheck = { chapter: 8, scene: 'keyKitchen', atmosphere: 'interior', text: 'Sally tezgâhın üzerinde bir şey arıyor.', next: 'seeChange', nextWhen: [
  { next: 'keyQuestion', requires: ({ pocketKey }) => !!pocketKey },
] };
story.itemPressure = { chapter: 8, scene: 'kitchenPale', atmosphere: 'interior', speaker: 'Sally', text: 'Eşyalarımı karıştırdın mı?', shadow: 0.13, choices: [
  { text: 'Üstelediğin için özür dile.', next: 'itemSettle', threat: -2 },
  { text: 'Fotoğraflarla kimliğin bağlantısını sor.', next: 'itemWarning', threat: 1,
    requires: scores => found('photo')(scores) && found('identity')(scores) },
  { text: 'Bir şey sakladığını söyle.', next: 'itemWarning', threat: 1 },
] };
story.itemCounter = { chapter: 8, scene: 'teaPrep', atmosphere: 'interior', text: 'Sally fincanını alıp tezgâha gidiyor.', next: 'itemPressure' };
story.itemSettle = { chapter: 8, scene: 'kitchenRecover', atmosphere: 'interior', speaker: 'Sally', text: 'Tamam. Çayına dönelim.', shadow: 0.09, next: 'staySeated' };
story.itemWarning = { chapter: 8, scene: 'kitchenAdvanced', atmosphere: 'interior', speaker: 'Sally', text: 'Bırakmanı istedim.', shadow: 0.29, choices: [
  { text: 'Sesini alçaltıp onu dinle.', next: 'threatSeat', threat: -1 },
  { text: 'Polisi aramakla tehdit et.', next: 'threatResponse', threat: 3 },
  { text: 'Cevap verene kadar üstele.', next: 'itemBreaking', threat: 2 },
] };
story.itemBreaking = { chapter: 9, scene: 'kitchenIrate', atmosphere: 'interior', speaker: 'Sally', text: 'Sana dur demiştim.', shadow: 0.42, next: 'deathEnd' };
sequence('threatResponse', 8, 'caughtLook', 'threatChoice', `
S Telefonuna dokunma. İkimizi de korkutuyorsun.
`, 'interior');
sequence('threatSeat', 8, 'quietSeated', 'seeChange', `
Sesini alçaltınca Sally ellerini masanın üzerine koyuyor.
`, 'interior');
sequence('staySeated', 8, 'room', 'lastQuiet', `
Bardağın gölgesi masada duruyor. Koridordaki ışık sönmesine rağmen gölge kaybolmuyor.
S Burada biraz daha bekleyebilir misin?
Sally fincanı iki eliyle kavrıyor.
`, 'interior');
story.staySeated_3.scene = 'close';
sequence('seeChange', 9, 'quietSeated', 'teaAfterglow', `
Sally fincanını bırakıyor.
S Biraz daha oturabilir miyiz?
Bir süre ikiniz de konuşmuyorsunuz.
Sally bakışlarını masaya indiriyor.
`, 'interior');
story.seeChange_4.nextWhen = [
  { next: 'highThreat', requires: ({ threat }) => threat >= 4 },
  { next: 'revealChoice', requires: ({ threat }) => threat >= 2 },
];
story.teaAfterglow = { chapter: 8, scene: 'quietSeated', atmosphere: 'interior', speaker: 'Sally', text: 'İyi ki son otobüsü beklememişiz.', choices: [
  { text: 'Fincanları toplamasına yardım et.', next: 'cupsTogether', friendship: 1 },
  { text: 'Elini yüzünü yıkamak için izin iste.', next: 'bathroomExcuse' },
] };
story.cupsTogether = { chapter: 8, scene: 'teaServe', atmosphere: 'interior', text: 'Fincanları alırken Sally gülümsüyor. Çaydanlık yeniden tıkırdamaya başlıyor.', choices: [
  { text: 'Sally çaydanlığa bakarken montunu al.', next: 'escapeDistract', requires: canSlipAway },
  { text: 'Fincanları bırakıp yüzünü yıkamaya git.', next: 'bathroomExcuse' },
] };
story.kitchenPortrait = { chapter: 9, scene: 'calmingFace', atmosphere: 'interior', text: 'Sally fotoğrafı görünce irkiliyor.', choices: [
  { text: 'Korktuğunu ama onu böyle de dinlemek istediğini söyle.', next: 'kitchenSincerity' },
  { text: 'Sally fotoğrafa bakarken kapıya yönel.', next: 'escapeWait' },
] };
story.kitchenSincerity = { chapter: 9, scene: 'settlingFace', atmosphere: 'interior', speaker: 'Sally', text: 'Beni gördükten sonra da mı?', next: 'escapeWait',
  nextWhen: [{ next: 'stayTogether', requires: scores => !!scores.bathroomOpened && trusts(scores) }] };
sequence('highThreat', 9, 'shift', 'deescalate', `
S Telefonunu çıkarma. Bana ne yapacağını söyle.
`, 'interior');
sequence('quietExit', 8, 'hall', 'escapeWait', `
Montuna uzandığında arkandan Sally’nin sesini duyuyorsun.
S Bu kadar erken mi? Biraz daha kal, daha yeni rahatlamıştık.
Sally çekmecenin başına dönüyor.
`, 'interior');
sequence('lastExit', 9, 'shift', 'escapeWait', `
S Pencereyi açarım. Burada kalırsan konuşmaya devam edebiliriz.
`, 'interior');
sequence('resolveEscape', 9, 'shift', 'escapeWait', `
Sally mutfağa dönerken ayaklarını sürüyor. Çaydanlığın kapağı titriyor.
`, 'interior');
story.escapeWait = { chapter: 8, scene: 'hall', atmosphere: 'interior', text: 'Koridor açık. Sally mutfaktan giriş kapısını görebiliyor.', choices: [
  { text: 'Çaydanlık kaynayana kadar bekle.', next: 'escapeDistract' },
  { text: 'Yüzünü yıkayıp düşünmek için tuvaleti sor.', next: 'bathroomMotivation' },
  { text: 'Şimdi kapıya koş.', next: 'caughtAtDoor', threat: 2 },
] };
story.escapeDistract = { chapter: 8, scene: 'kitchen', atmosphere: 'interior', text: 'Kapak tıkırdamaya başlıyor. Sally hâlâ sana bakıyor.', choices: [
  { text: 'Çaydanlığın taşmak üzere olduğunu söyle.', next: 'escapeChain' },
  { text: 'Fotoğrafın eğri durduğunu söyleyip arkasına bakmasını iste.', next: 'escapeChain', requires: found('photo') },
  { text: 'Sally sana bakarken kapı koluna uzan.', next: 'caughtAtDoor', threat: 2 },
] };
story.escapeChain = { chapter: 8, scene: 'hall', atmosphere: 'interior', text: 'Sally başını çeviriyor. Zincir hâlâ takılı.', choices: [
  { text: 'Önce zinciri çıkar, sonra kapıyı ağır ağır aç.', next: 'escapeOpening' },
  { text: 'Zincir takılıyken kapıya asıl.', next: 'caughtAtDoor', threat: 2 },
] };
sequence('bathroomMotivation', 8, 'hall', 'bathroomExcuse', `
(Biraz yalnız kalıp düşünmem lazım.)
`, 'interior');
sequence('bathroomExcuse', 8, 'hall', 'bathroomEntry', `
S Koridorun sonunda. İstersen ışığı yakarım.
`, 'interior');
sequence('bathroomEntry', 8, 'bathroom', 'bathroomHair', `
İçeri girip kapıyı kapatıyorsun. Tavandaki ampul titriyor.
`, 'interior');
sequence('bathroomHair', 8, 'bathroomSink', 'drawerOpportunity', `
Lavabonun giderine uzun saç telleri dolanmış.
`, 'interior');
story.bathroomKnock = { chapter: 8, scene: 'bathroomDoor', atmosphere: 'knock', speaker: 'Sally', text: 'İyi misin?',
  timer: { ms: 10000, next: 'bathroomKnockAgain' }, choices: [
    { text: 'Kapıyı aç.', next: 'bathroomOpening' },
    { text: 'Biraz daha beklemesini söyle.', next: 'bathroomKnockAgain' },
    { text: 'Sessiz kal.', next: 'bathroomKnockAgain', threat: 1 },
  ],
};
story.bathroomKnockAgain = { chapter: 8, scene: 'bathroomDoor', atmosphere: 'knockHard', text: '(Bu kez daha sert vuruyor.)',
  timer: { ms: 5000, next: 'bathroomPanic' }, choices: [
    { text: 'Şimdi kapıyı aç.', next: 'bathroomOpening', threat: 1 },
    { text: 'Kapıyı kapalı tut.', next: 'bathroomPanic' },
  ],
};
story.bathroomPanic = { chapter: 8, scene: 'bathroomDoor', atmosphere: 'knockPanic', text: '(Neden durmuyor?)',
  timer: { ms: 3600, next: 'bathroomSilent' },
};
story.bathroomSilent = { chapter: 8, scene: 'bathroomDoor', atmosphere: 'silence', text: '(Gitti mi?)',
  timer: { ms: 1800, next: 'bathroomAmbushEnd' },
};
story.bathroomOpening = { chapter: 9, scene: 'bathroomOpen', atmosphere: 'interior', text: 'Sally koridorda, kapının önünde bekliyor. Yüzü az öncekinden farklı.',
  choices: [
    { text: 'İyiyim, seni beklettiğim için üzgünüm.', next: 'bathroomApology', threat: -1, bathroomOpened: true },
    { text: 'Sen iyi misin?', next: 'bathroomConcern', friendship: 1, bathroomOpened: true },
    { text: 'Çığlık at.', next: 'bathroomDeathEnd' },
  ],
};
sequence('bathroomApology', 9, 'bathroomOpen', 'bathroomCalm', `
S Bir an benim yüzümden içeri kapandığını sandım.
`, 'interior');
story.bathroomApology.nextWhen = [{ next: 'caughtAtDoor', requires: ({ threat }) => threat >= 4 }];
sequence('bathroomConcern', 9, 'bathroomOpen', 'bathroomCalm', `
S Bunu sorman iyi oldu. Yüzüme baktığında herkes aynı şeyi yapmıyor.
`, 'interior');
story.bathroomConcern.nextWhen = [{ next: 'caughtAtDoor', requires: ({ threat, friendship }) => threat >= 3 && friendship < 6 }];
sequence('bathroomCalm', 9, 'hall', 'bathroomCalmChoice', `
Sally salona doğru yürüyüp koltuğun bir ucuna oturuyor. Yanındaki yeri gösteriyor.
`, 'interior');
story.bathroomCalmChoice = {
  chapter: 9, scene: 'loungePale', atmosphere: 'interior', text: 'Yanına oturuyorsun. Sally’nin gözleri hâlâ soluk.', next: 'loungePeople',
};
story.loungePeople = { chapter: 9, scene: 'loungeCalm', atmosphere: 'interior', speaker: 'Sally', text: 'İnsanlarla kolay anlaşır mısın?', choices: [
  { text: 'Herkesle değil.', next: 'loungePeopleSelective', friendship: 1, sincerity: 'honest' },
  { text: 'İnsanlara alışmam biraz zaman alıyor.', next: 'loungePeopleSlow', friendship: 2, sincerity: 'honest' },
  { text: 'Senin gibi biriyle anlaşmamak mümkün mü?', next: 'loungePeoplePraise', sincerity: 'flattery' },
] };
sequence('loungePeopleSelective', 9, 'loungeWarm', 'loungeSelf', `
S Ben de herkese ne söyleyeceğimi bilmiyorum. Bazen susmak daha kolay.
`, 'interior');
sequence('loungePeopleSlow', 9, 'loungeWarm', 'loungeSelf', `
S İyi ki acele etmiyorsun. Ben bazen insanları bekleyemiyorum.
S Senin yanında sessizlik olunca da hemen konuşmak istemiyorum.
`, 'interior');
sequence('loungePeoplePraise', 9, 'loungeWarm', 'loungeSelf', `
S Bunu söylemene sevindim. Ama sana kendini sormuştum.
`, 'interior');

story.loungeSelf = { chapter: 9, scene: 'loungeWarm', atmosphere: 'interior', speaker: 'Sally', text: 'Hiç birinin yanında kendin olamadığını hissettin mi?', choices: [
  { text: 'Evet, bazen.', next: 'loungeSelfYes', friendship: 2, sincerity: 'honest' },
  { text: 'Herkes biraz rol yapıyor bence.', next: 'loungeSelfRoles', sincerity: 'honest' },
  { text: 'Senin yanında kendim olabiliyorum.', next: 'loungeSelfPraise', sincerity: 'flattery' },
] };
sequence('loungeSelfYes', 9, 'loungeWarm', 'loungeStrange', `
S Ben de bazen ne kadarını gösterebileceğimi kestiremiyorum.
`, 'interior');
sequence('loungeSelfRoles', 9, 'loungeDoubt', 'loungeStrange', `
S Belki. Ben yine de karşımda kimin oturduğunu bilmek isterim.
`, 'interior');
sequence('loungeSelfPraise', 9, 'loungeWarm', 'loungeStrange', `
S O zaman merak ettiğim bir şey daha var.
`, 'interior');
story.loungeSelfPraise.nextWhen = [
  { next: 'loungeDoubtSecondWarning', requires: ({ flatteryStreak }) => flatteryStreak === 2 },
  { next: 'loungeDoubtSecond', requires: ({ flatteryStreak }) => flatteryStreak > 2 },
];
sequence('loungeDoubtSecond', 9, 'loungeDoubt', 'loungeStrange', `
S Her söylediğime katılmak zorunda değilsin.
S Gerçekten böyle mi düşünüyorsun?
`, 'interior');

story.loungeStrange = { chapter: 9, scene: 'loungeCalm', atmosphere: 'interior', speaker: 'Sally', text: 'Sence ben tuhaf biri miyim?', choices: [
  { text: 'Biraz. Ama bu kötü bir şey değil.', next: 'loungeAccept', friendship: 2, threat: -1, sincerity: 'honest', empathy: true },
  { text: 'Seni henüz yeterince tanımıyorum.', next: 'loungeUnsure', sincerity: 'honest' },
  { text: 'Hayır, sen mükemmelsin.', next: 'loungeLastPraise', sincerity: 'flattery' },
  { text: 'Biraz korktum ama konuşmaya devam edebiliriz.', next: 'loungeFear', empathy: true, sincerity: 'honest' },
] };
sequence('loungeAccept', 9, 'loungeCalm', 'loungeExitChoice', `
S Bunu yüzüme söyleyebilmene sevindim.
`, 'interior');
sequence('loungeUnsure', 9, 'loungeWarm', 'loungeExitChoice', `
S Haklısın. Bu kadar kısa sürede insan birini tanıyamaz zaten.
`, 'interior');
sequence('loungeFear', 9, 'loungeCalm', 'loungeExitChoice', `
S Duymak istediğim bu değildi. Ama senin yerinde olsam ben de korkardım.
`, 'interior');
story.loungeFear.nextWhen = [
  { next: 'loungeFearAnger', requires: ({ threat, friendship }) => threat >= 3 && friendship < 7 },
];
sequence('loungeFearAnger', 9, 'loungeAngry', 'loungeExitChoice', `
S Biraz uzaklaşmamı ister misin?
`, 'interior');
sequence('loungeLastPraise', 9, 'loungeWarm', 'loungeExitChoice', `
S Mükemmel olmadığımı ikimiz de biliyoruz.
`, 'interior');
story.loungeLastPraise.nextWhen = [
  { next: 'loungeConfront', requires: ({ flatteryStreak }) => flatteryStreak >= 3 },
  { next: 'loungeDoubtFinalWarning', requires: ({ flatteryStreak }) => flatteryStreak === 2 },
];
sequence('loungeDoubtFinal', 9, 'loungeDoubt', 'loungeExitChoice', `
S Her söylediğime katılmak zorunda değilsin. Gerçekten böyle mi düşünüyorsun?
`, 'interior');
for (const next of ['loungeDoubtSecond', 'loungeDoubtFinal']) {
  story[`${next}Warning`] = { chapter: 9, scene: 'loungeDoubt', atmosphere: 'interior', speaker: 'Sally', text: 'Yalakalığı hiç sevmem, biliyor musun?', next };
}
sequence('loungeConfront', 9, 'loungeAngry', 'loungeLastChance', `
S Yalan söylüyorsun.
Sally sana doğru eğiliyor. Yüzü yeniden değişmeye başlıyor.
`, 'interior');
story.loungeLastChance = { chapter: 9, scene: 'loungeAngry', atmosphere: 'interior', text: 'Sally cevabını bekliyor.', choices: [
  { text: 'Korkudan ne söyleyeceğini şaşırdığını kabul et.', next: 'loungeRepair', friendship: 1, threat: -1, sincerity: 'honest' },
  { text: 'Gerçekten kusursuz olduğunu söyle.', next: 'loungeDeathEnd', sincerity: 'flattery' },
] };
sequence('loungeRepair', 9, 'loungeDoubt', 'loungeExitChoice', `
S Bunu başta söyleyebilirdin. Şimdi en azından seni duyabiliyorum.
`, 'interior');
story.loungeExitChoice = { chapter: 9, scene: 'loungeDoubt', atmosphere: 'interior', speaker: 'Sally', text: 'Sen de gideceksin, değil mi?', choices: [
  { text: 'Bunu neden sorduğunu öğrenmek iste.', next: 'bonusThreat' },
  { text: 'Su sesi başlayınca montunu almaya kalk.', next: 'bathroomWindow', requires: canLeaveQuietly },
] };
story.loungePortrait = { chapter: 9, scene: 'countdownForm', atmosphere: 'interior', text: 'Sally fotoğrafı görünce duraksıyor.', next: 'loungePortraitReply', shadow: 0.31 };
story.loungePortraitReply = { chapter: 9, scene: 'photoYearning', atmosphere: 'interior', speaker: 'Sally', text: 'Bunu nereden buldun?', shadow: 0.26, next: 'loungeNoteReply' };
story.loungeNoteReply = { chapter: 9, scene: 'photoYearning', atmosphere: 'interior', speaker: 'Sally', text: 'O yüzü özlüyorum. Aynaya bakınca hâlâ onu görmeyi bekliyorum.', shadow: 0.25, next: 'loungePhotoChoice' };
story.loungePhotoChoice = { chapter: 9, scene: 'photoYearning', atmosphere: 'interior', speaker: 'Sally', text: 'Keşke hep öyle kalabilseydim.', shadow: 0.25, choices: [
  { text: 'Burada daha güzelsin.', next: 'loungePhotoRejected' },
  { text: 'Önemli olan iç güzellik.', next: 'loungePhotoLie', sincerity: 'flattery' },
  { text: 'Senden korkmuyorum.', next: 'loungeSincerity', sincerity: 'honest' },
] };
story.loungePhotoRejected = { chapter: 9, scene: 'photoHurt', atmosphere: 'interior', speaker: 'Sally', text: 'Demek sen de o yüzü istiyorsun.', shadow: 0.39, next: 'loungeDeathEnd' };
story.loungePhotoLie = { chapter: 9, scene: 'photoAnger', atmosphere: 'interior', speaker: 'Sally', text: 'Yalan söylüyorsun!', shadow: 0.43, next: 'loungeDeathEnd' };
story.loungeSincerity = { chapter: 9, scene: 'photoSurprise', atmosphere: 'interior', speaker: 'Sally', text: 'Beni böyle gördükten sonra da mı?', next: 'loungeRevert', shadow: 0.22 };
sequence('bonusThreat', 9, 'loungeDoubt', 'bonusCountdown', `
S Seninle gerçekten güzel vakit geçirdim.
S Diğerleriyle konuşmak bu kadar keyifli değildi.
(Diğerleri mi?)
S Genelde buraya kadar geldiklerinde bir şeylerin ters gittiğini anlıyorlar.
S Sonra korkuyorlar. Gitmek istiyorlar.
S Sehpadaki eşyalar onlardan kaldı.
S Hiçbiri eve dönemedi.
S Ama senin biraz daha kalmanı istemiştim.
(Buraya kaç kişiyi getirdi?)
S Aslında seni gördüğümde ne yapacağıma çoktan karar vermiştim.
S Üzgünüm... Seni öldüreceğim.
`, 'interior');
for (let index = 0; index < 11; index++) {
  const beat = story[index === 0 ? 'bonusThreat' : `bonusThreat_${index + 1}`];
  beat.manual = true;
  beat.shadow = index * 0.036;
  if (index > 0) beat.subtleTension = true;
  if (index === 7) beat.scene = 'loungeUneasy';
  else if (index >= 8) beat.scene = 'confessionShift';
  else if (index >= 4) beat.scene = 'loungePale';
}
story.bonusCountdown = { chapter: 9, scene: 'countdownForm', atmosphere: 'bonusTension', text: '(Hareket etmeliyim.)', shadow: 0.4, timer: { ms: 10000, next: 'loungeDeathEnd' }, choices: [
  { text: 'SALDIR!', next: 'finalAttack' },
  { text: 'FOTOĞRAFI GÖSTER!', next: 'loungePortrait', requires: hasPortrait },
  { text: 'KAPIYA KOŞ!', next: 'finalDoor' },
] };
story.finalAttack = { chapter: 9, scene: 'countdownForm', atmosphere: 'interior', text: 'Yerinden fırlıyorsun.', shadow: 0.4,
  next: 'unarmedAttack', nextWhen: [{ next: 'bonusImpact', requires: hasDefense }] };
story.unarmedAttack = { chapter: 9, scene: 'countdownForm', atmosphere: 'interior', text: '(Saldıracak bir obje bulamadın. Neyine güvendin?)', shadow: 0.44, next: 'loungeDeathEnd' };
story.finalDoor = { chapter: 9, scene: 'hall', atmosphere: 'interior', text: 'Kapı kolu inmiyor. Kapı kilitli.', shadow: 0.29,
  next: 'lockedDoor', nextWhen: [{ next: 'keyEscape', requires: hasUnnoticedKey }] };
story.lockedDoor = { chapter: 9, scene: 'hall', atmosphere: 'interior', text: 'Arkandaki adımlar birden kesiliyor.', shadow: 0.4, next: 'loungeDeathEnd' };
story.keyEscape = { chapter: 9, scene: 'hall', atmosphere: 'interior', text: 'Anahtarı çevirip kendini dışarı atıyorsun.', next: 'escapeEnd' };
sequence('bonusImpact', 9, 'bonusImpact', 'bonusStrike', `
Sally sana doğru atılıyor. Şamdanı savuruyorsun.
`, 'interior');
sequence('bonusStrike', 9, 'stunnedSally', 'bonusFlight', `
Şamdan yere düşüyor. Sally doğrulmaya çalışırken ayağa kalkıyorsun.
`, 'interior');
sequence('bonusFlight', 9, 'bonusRain', 'bonusEnd', `
Yağmura çıkınca arkana bakmadan koşuyorsun.
`, 'rain');
story.bonusEnd = { chapter: 9, scene: 'bonusRain', atmosphere: 'rain', text: 'Yağmurun altında durup arkana bakıyorsun.', ending: 'bonus' };
sequence('loungeRevert', 9, 'photoSurprise', 'loungeNumber', `
Sally’nin omuzları gevşiyor. Gözleri yavaşça eski rengini alıyor.
S Yarın beni yine görmek ister misin?
Telefonunu Sally’ye uzatıyorsun.
`, 'interior');
story.loungeRevert_2.scene = 'friendRelief';
story.loungeRevert_3.scene = 'friendRelief';
story.loungeRevert.shadow = 0.16;
story.loungeRevert_2.shadow = 0.08;
story.loungeNumber = { chapter: 9, scene: 'loungePhone', atmosphere: 'interior', speaker: 'Sally', text: 'Numaramı kaydettim. İstersen bana yaz.', next: 'loungeFarewell' };
story.loungeFarewell = { chapter: 9, scene: 'friendRelief', atmosphere: 'interior', speaker: 'Sally', text: 'Sanırım evine gitme vaktin geldi.', next: 'loungeAtDoor' };
story.loungeAtDoor = { chapter: 9, scene: 'friendDoor', atmosphere: 'interior', text: 'Sally kapıyı açıyor. Birlikte dışarı çıkıyorsunuz.', next: 'loungeWhereTo' };
story.loungeWhereTo = { chapter: 9, scene: 'friendOutside', atmosphere: 'rain', speaker: 'Sen', text: 'Sen nereye?', next: 'loungeWink' };
story.loungeWink = { chapter: 9, scene: 'friendWink', atmosphere: 'rain', speaker: 'Sally', text: 'Durağa.', ending: 'good' };
story.bathroomWindow = { chapter: 8, scene: 'hall', atmosphere: 'interior', text: 'Mutfaktan su sesi geliyor. Sally seni şu an göremiyor.', choices: [
  { text: 'Su akarken zincire sessizce yaklaş.', next: 'escapeChain' },
  { text: 'Giriş kapısına koş.', next: 'caughtAtDoor', threat: 2 },
] };
sequence('escapeSlip', 9, 'hall', 'escapeEnd', `
Arkana bakmadan aralıktan sıyrılıyorsun. Merdivende Sally’nin seni çağırdığını duyuyorsun.
S Bir dakika. Seni bir daha görebilecek miyim?
`, 'interior');
story.escapeOpening = { chapter: 8, scene: 'hall', atmosphere: 'interior', text: 'Parmakların kapı koluna değiyor.',
  next: 'bathroomRequired', nextWhen: [{ next: 'escapeSlip', requires: ({ bathroomOpened }) => !!bathroomOpened }] };
story.bathroomRequired = { chapter: 8, scene: 'hall', atmosphere: 'interior', text: 'Bir an başın dönüyor. Çıkmadan önce yüzünü yıkamak istiyorsun.', next: 'bathroomExcuse' };
sequence('caughtAtDoor', 9, 'hall', 'escapeRecover', `
Zincir kapıya çarpıyor. Sally koridora çıkıyor ama henüz sana yaklaşmıyor.
`, 'interior');
story.escapeRecover = { chapter: 9, scene: 'hall', atmosphere: 'interior', speaker: 'Sally', text: 'Birden ne oldu? Lütfen bir dakika dur.', choices: [
  { text: 'İyi hissetmediğini söyle ve biraz su iste.', next: 'recoveryChance', threat: -2 },
  { text: 'Geri çekil ve sesini alçalt.', next: 'recoveryChance', threat: -1, requires: ({ friendship }) => friendship >= 5 },
  { text: 'Sally’yi itip kapıyı yeniden zorla.', next: 'deathEnd', threat: 2 },
] };
story.recoveryChance = { chapter: 9, scene: 'hall', atmosphere: 'interior', text: 'Mutfaktan bir fincanın tıkırtısı geliyor. Sally başını çeviriyor.', choices: [
  { text: 'Zinciri çıkar ve kapıyı sessizce aç.', next: 'escapeOpening' },
  { text: 'Kapı kolunu yeniden sertçe çek.', next: 'deathEnd', threat: 2 },
] };
sequence('stayTogether', 9, 'shift', 'soften', `
P Korkuyorum. Ama sen de istersen burada kalıp seni dinleyebilirim.
S Başta gitmeni istemememin başka bir nedeni vardı. Şimdi gitmek istersen seni durdurmayacağım.
Sally elini masadan çekiyor. Öteki eliyle bileğini tutuyor.
`, 'interior');
sequence('soften', 9, 'returnStep', 'friendConversation', `
Sally elini kaldırıyor. Bir gözündeki beyazlık yavaşça çekiliyor.
`, 'interior');
sequence('friendConversation', 9, 'returnHuman', 'friendEnd', `
Sally’nin yüzüne ve gözlerine renk geliyor.
S Yarın seni başka bir yerde görmeyi isterim. Telefonunu verir misin?
`, 'interior');

const sceneShadows: Partial<Record<Scene, number>> = {
  teaHair: 0.04, grip: 0.11, gripReaction: 0.16, uneasyFace: 0.21,
  kitchenPale: 0.12, kitchenAdvanced: 0.27, loungePale: 0.13,
  irateFace: 0.33, shift: 0.28, bathroomOpen: 0.13,
  calmingFace: 0.16, settlingFace: 0.07, returnStep: 0.12, returnHuman: 0.04,
  loungeCalm: 0.07, loungeDoubt: 0.12, loungeAngry: 0.3,
  keyDistress: 0.16, keyDistort: 0.39,
};
export function sceneShadow(node: StoryNode) {
  return node.shadow ?? sceneShadows[node.scene] ?? 0;
}
story.keyDoubt_2.shadow = 0.24;
story.keyDoubt_3.shadow = 0.34;
story.keyDoubt.scene = 'keyKitchen';
