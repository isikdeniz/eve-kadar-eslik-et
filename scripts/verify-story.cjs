const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createRequire } = require('node:module');
const ts = require('typescript');

const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const data = new Map();
const storage = {
  multiGet: async keys => keys.map(key => [key, data.get(key) ?? null]),
  setItem: async (key, value) => { data.set(key, value); },
  multiSet: async entries => { for (const [key, value] of entries) data.set(key, value); },
};

function loadSource(file, imports = {}) {
  const { outputText } = ts.transpileModule(read(file), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  });
  const module = { exports: {} };
  const fileRequire = createRequire(path.join(root, file));
  new Function('require', 'module', 'exports', outputText)(
    id => Object.hasOwn(imports, id) ? imports[id] : fileRequire(id),
    module, module.exports,
  );
  return module.exports;
}

const storyModule = loadSource('src/story.ts');
const { story, endings, chapters, startingScores, choose, nextNode, expiredTimerTarget, autoReadDelay, clues, sceneShadow } = storyModule;
const save = loadSource('src/save.ts', {
  './story': storyModule,
  '@react-native-async-storage/async-storage': storage,
});

const assets = Object.fromEntries(
  Array.from(read('App.tsx').matchAll(/(\w+): require\('\.\/(assets\/scenes\/[^']+)'\)/g),
    ([, scene, file]) => [scene, file]),
);
for (const node of [...Object.values(story), ...Object.values(endings)]) {
  assert.ok(assets[node.scene] && fs.existsSync(path.join(root, assets[node.scene])), node.scene);
}

const reached = new Set();
const exercised = new Set();
const memo = new Map();
const exploring = new Set(['search', 'inspectFish', 'inspectPhoto', 'inspectShoes', 'inspectIdentity', 'inspectPlants', 'inspectHall']);
const afterBathroom = /^(bathroom|lounge|bonus|finalAttack|finalDoor|lockedDoor|unarmedAttack|keyEscape)/;
function traverse(id, scores, entered = false, passedChain = false) {
  // The bathroom and lounge branches use only the clue threshold and whether the hall was inspected.
  const known = scores.clues.filter(clue => clue !== 'portrait' && clue !== 'defense');
  const evidence = exploring.has(id) ? [...scores.clues].sort()
    : [Math.min(known.length, 2), known.includes('hall'), !afterBathroom.test(id) && known.includes('identity'),
      !afterBathroom.test(id) && known.includes('photo')];
  const keyCheckFrom = scores.pocketKey || id === 'keyThanks' ? scores.keyCheckFrom : undefined;
  const key = JSON.stringify([id, Math.min(scores.friendship, 8), scores.threat, scores.praise, scores.flatteryStreak,
    evidence, scores.memory, !!scores.portrait, !!scores.defense, !!scores.empathy, !!scores.pocketKey, keyCheckFrom, !!scores.bathroomOpened,
    !!scores.usedFlattery, entered, passedChain]);
  if (memo.has(key)) {
    const previous = memo.get(key);
    assert.ok(previous, `Tekrar eden yol: ${id}`);
    return previous;
  }
  memo.set(key, null);
  const node = story[id];
  assert.ok(node && chapters[node.chapter] && (node.text || node.ending === 'bad'), id);
  reached.add(id);
  if (node.scene === 'shoes') assert.ok(node.chapter >= 7 && entered);
  if (node.scene === 'hands' || id === 'indoorHandChoice') assert.ok(entered && node.chapter === 8, id);
  const ms = node.timer ? Math.min(node.timer.ms, node.choices ? 4500 : node.timer.ms)
    : Math.ceil(node.text.length / 2) * 30 + (node.choices ? 4500 : autoReadDelay(node.text.length));
  const result = {};
  if (node.ending) {
    assert.ok(endings[node.ending], id);
    if (node.ending === 'good' || node.ending === 'bad') assert.ok(entered, id);
    if (node.ending === 'escape') assert.ok(entered && passedChain, id);
    if (node.ending !== 'bad' && node.ending !== 'safe') assert.ok(scores.bathroomOpened, id);
    result[node.ending] = { min: ms, max: ms, paths: 1 };
  } else {
    const options = node.choices?.filter(choice => !choice.requires || choice.requires(scores))
      ?? (node.timer ? [] : [{ next: nextNode(node, scores) }]);
    if (node.timer) options.push({ next: node.timer.next });
    assert.ok(options.length, id);
    for (const option of options) {
      if (option.text) exercised.add(option);
      const following = traverse(option.next, choose(scores, option), entered || id === 'enter', passedChain || id === 'escapeSlip' || id === 'keyEscape');
      for (const [ending, range] of Object.entries(following)) {
        const branch = result[ending] ??= { min: Infinity, max: 0, paths: 0 };
        branch.min = Math.min(branch.min, range.min + ms);
        branch.max = Math.max(branch.max, range.max + ms);
        branch.paths += range.paths;
      }
    }
  }
  memo.set(key, result);
  return result;
}

const ranges = traverse('start', startingScores);
assert.ok(reached.has('drawerSearch'));
assert.ok(!reached.has('kitchenPortrait'));
// Older saves can already hold the photo before reaching the kitchen.
traverse('revealChoice', { ...startingScores, friendship: 10, memory: 'radio', portrait: true, empathy: true, bathroomOpened: true }, true);
assert.equal(reached.size, Object.keys(story).length);
const activeChoices = [...reached].flatMap(id => story[id].choices ?? []);
assert.equal(exercised.size, activeChoices.length);
assert.deepEqual(Object.keys(ranges).sort(), ['bad', 'bonus', 'escape', 'good', 'safe']);
for (const [id, { text: line }] of [...Object.entries(story), ...Object.entries(endings)]) {
  const sentenceEnds = line.replace(/\.\.\./g, '…').match(/[.!?](?=\s|$)/g) ?? [];
  assert.ok(sentenceEnds.length <= 2 && line.length <= 145, id + ': ' + line);
  assert.doesNotMatch(line, /mandalin|ekme[kğ]|somun|tost|çekirdek/i);
}
for (const ending of ['good', 'bad']) assert.ok(ranges[ending].max > ranges.escape.min, ending);
for (const id of ['earlyStop', 'streetExit', 'thresholdExit']) {
  assert.deepEqual(Object.keys(traverse(id, startingScores)), ['safe']);
}
for (const id of ['quietExit', 'lastExit']) {
  assert.deepEqual(Object.keys(traverse(id, startingScores, true)).sort(), ['bad', 'bonus', 'escape', 'good']);
}
assert.equal(story.enter.atmosphere, 'interior');
assert.equal(story.deathEnd.atmosphere, 'transformation');
assert.equal(story.deathEnd.text, '');
assert.equal(endings.bad.text, "Sally'nin ziyafeti oldun.");
assert.equal(endings.escape.text, 'Bu gecelik kurtuldun.');
assert.equal(story.inspectPlants.scene, 'plants');
assert.equal(story.friendConversation.scene, 'returnHuman');
assert.equal(story.friendEnd.scene, 'phone');
assert.equal(story.roadStart.scene, 'streetSally');
assert.equal(story.homeQuestion.scene, 'streetSally');
assert.equal(story.teaHairCheck.text, '(Saçları az önce de bu kadar uzun muydu?)');
assert.equal(story.teaSip_2.text, '(O çay kaynar değil miydi?)');
assert.equal(story.gripTight_2.text, '(Elimi bırakmıyor...)');
for (const id of ['gripTight', 'gripTight_2', 'gripAlarm', 'gripReaction', 'handCompliment', 'handCalm', 'handRecovery']) {
  assert.equal(story[id].scene, 'hands');
}
assert.equal(story.gripReaction.choices[0].next, 'pullAway');
assert.equal(story.pullAway.scene, 'gripReaction');
assert.equal(story.bathroomKnock.timer.ms, 10000);
assert.equal(story.sitAlone.next, 'sugarQuestion');
assert.equal(story.hallArrival.next, 'entryKey');
assert.equal(story.entryKey.choices[1].text, 'Dokunma.');
assert.equal(story.bathroomHair.next, 'drawerOpportunity');
assert.ok(story.drawerOpportunity.choices.some(choice => choice.next === 'bathroomKnock'));
const [takeDefense, takePhoto] = story.drawerSelect.choices;
for (const pick of [takeDefense, takePhoto]) assert.equal(pick.next, 'bathroomKnock');
const defenseOnly = choose(startingScores, takeDefense);
const photoOnly = choose(startingScores, takePhoto);
assert.equal(choose(defenseOnly, takePhoto).portrait, false);
assert.equal(choose(photoOnly, takeDefense).defense, false);
assert.ok(story.drawerSelect.choices.every(choice => !choice.take || (!choice.requires(defenseOnly) && !choice.requires(photoOnly))));
assert.equal(nextNode(story.teaHairCheck, startingScores), 'guestSeat');
const withKey = choose(startingScores, story.entryKey.choices[0]);
assert.equal(nextNode(story.teaHairCheck, withKey), 'guestSeat');
assert.equal(nextNode(story.keyArrival, withKey), 'teaServed');
assert.equal(nextNode(story.keyArrival, startingScores), 'teaServed');
assert.equal(nextNode(story.keyArrival, { ...withKey, keyCheckFrom: 'tea' }), 'keyQuestion');
assert.equal(nextNode(story.itemKeyCheck, { ...withKey, keyCheckFrom: 'table' }), 'keyQuestion');
assert.equal(nextNode(story.homeCheck, { ...withKey, keyCheckFrom: 'home' }), 'keyQuestion');
assert.equal(nextNode(story.itemKeyCheck, startingScores), 'idDecision');
assert.equal(nextNode(story.homeCheck, startingScores), 'seeChange');
assert.equal(story.entryKey.choices[0].next, 'pocketKeyThought');
assert.equal(story.entryKey.choices[1].next, 'teaPreparation');
assert.equal(story.pocketKeyThought.speaker, 'İç ses');
assert.equal(story.pocketKeyThought.text, 'Anahtarı aldığıma göre dikkat çekmemeliyim.');
assert.equal(story.pocketKeyThought.next, 'teaPreparation');
const returned = choose(withKey, story.keyQuestion.choices[1]);
assert.equal(returned.pocketKey, false);
assert.ok(returned.friendship > withKey.friendship);
assert.deepEqual(Object.keys(traverse('keySilence', withKey, true)), ['bad']);
assert.equal(expiredTimerTarget(story.bathroomKnock, 10000, 9999), undefined);
assert.equal(expiredTimerTarget(story.bathroomKnock, 10000, 10000), 'bathroomKnockAgain');
assert.equal(story.bathroomSilent.timer.next, 'bathroomAmbushEnd');
assert.equal(story.bathroomOpening.choices[2].next, 'bathroomDeathEnd');
assert.deepEqual(Object.keys(traverse('bathroomAmbushEnd', startingScores, true)), ['bad']);
assert.deepEqual(Object.keys(traverse('bathroomDeathEnd', startingScores, true)), ['bad']);
assert.deepEqual(Object.keys(traverse('loungeDeathEnd', startingScores, true)), ['bad']);
const firstFlattery = choose(startingScores, story.loungePeople.choices[2]);
const secondFlattery = choose(firstFlattery, story.loungeSelf.choices[2]);
const thirdFlattery = choose(secondFlattery, story.loungeStrange.choices[2]);
assert.equal(firstFlattery.flatteryStreak, 1);
assert.equal(nextNode(story.loungeSelfPraise, secondFlattery), 'loungeDoubtSecondWarning');
assert.equal(nextNode(story.loungeLastPraise, secondFlattery), 'loungeDoubtFinalWarning');
for (const next of ['loungeDoubtSecond', 'loungeDoubtFinal']) {
  assert.equal(story[`${next}Warning`].text, 'Yalakalığı hiç sevmem, biliyor musun?');
  assert.equal(story[`${next}Warning`].next, next);
}
assert.equal(nextNode(story.loungeLastPraise, thirdFlattery), 'loungeConfront');
assert.equal(thirdFlattery.threat, 2);
assert.equal(choose(secondFlattery, story.loungeStrange.choices[0]).flatteryStreak, 0);
assert.equal(story.loungeLastChance.choices[1].next, 'loungeDeathEnd');
assert.equal(nextNode(story.loungeAccept, { ...startingScores, friendship: 9 }), 'loungeExitChoice');
assert.equal(nextNode(story.loungeAccept, { ...startingScores, friendship: 4 }), 'loungeExitChoice');
assert.deepEqual(Object.keys(traverse('bathroomCalm', { ...startingScores, bathroomOpened: true }, true)).sort(), ['bad', 'escape']);
assert.deepEqual(Object.keys(traverse('bathroomCalm', { ...startingScores, friendship: 9, bathroomOpened: true }, true)).sort(), ['bad', 'escape']);
assert.equal(nextNode(story.handCompliment, { ...startingScores, praise: 3 }), 'praiseDoubt');
assert.equal(nextNode(story.handCompliment, { ...startingScores, friendship: 8, praise: 1 }), 'handRecovery');
assert.deepEqual(story.indoorHandChoice.choices.map(choice => choice.text), ['Elini tut.', 'Elini tutma.']);
assert.ok(story.refuseHand.choices.some(choice => choice.text === 'Kapıya doğru koş.' && choice.next === 'caughtAtDoor'));
assert.deepEqual(Object.keys(traverse('caughtAtDoor', startingScores, true)).sort(), ['bad', 'bonus', 'escape', 'good']);
assert.equal(nextNode(story.escapeOpening, startingScores), 'bathroomRequired');
assert.equal(nextNode(story.escapeOpening, { ...startingScores, bathroomOpened: true }), 'escapeSlip');
assert.deepEqual(Object.keys(traverse('bathroomExcuse', startingScores, true)).sort(), ['bad', 'bonus', 'escape', 'good']);
const sincere = { ...startingScores, friendship: 10, memory: 'radio', portrait: true, empathy: true, bathroomOpened: true };
assert.deepEqual(Object.keys(traverse('bathroomExcuse', sincere, true)).sort(), ['bad', 'escape', 'good']);
assert.deepEqual(Object.keys(traverse('bonusCountdown', { ...startingScores, defense: true, bathroomOpened: true }, true)).sort(), ['bad', 'bonus']);
assert.deepEqual(Object.keys(traverse('bonusCountdown', startingScores, true)), ['bad']);
assert.equal(story.bonusCountdown.timer.ms, 10000);
let confession = 'bonusThreat';
let previousShadow = -1;
while (confession !== 'bonusCountdown') {
  assert.equal(story[confession].manual, true);
  assert.equal(story[confession].timer, undefined);
  assert.ok(sceneShadow(story[confession]) > previousShadow);
  previousShadow = sceneShadow(story[confession]);
  confession = story[confession].next;
}
assert.deepEqual(story.bonusCountdown.choices.filter(choice => !choice.requires || choice.requires(photoOnly)).map(choice => choice.text), ['SALDIR!', 'FOTOĞRAFI GÖSTER!', 'KAPIYA KOŞ!']);
assert.deepEqual(story.bonusCountdown.choices.filter(choice => !choice.requires || choice.requires(defenseOnly)).map(choice => choice.text), ['SALDIR!', 'KAPIYA KOŞ!']);
assert.equal(expiredTimerTarget(story.bonusCountdown, 10000, 9999), undefined);
assert.equal(expiredTimerTarget(story.bonusCountdown, 10000, 10000), 'loungeDeathEnd');
const finalAttack = story.bonusCountdown.choices.find(choice => choice.text === 'SALDIR!');
const finalDoor = story.bonusCountdown.choices.find(choice => choice.text === 'KAPIYA KOŞ!');
const finalPhoto = story.bonusCountdown.choices.find(choice => choice.text === 'FOTOĞRAFI GÖSTER!');
for (const pocketKey of [false, true]) {
  for (const item of [startingScores, defenseOnly, photoOnly]) {
    const inventory = { ...item, pocketKey, bathroomOpened: true };
    assert.equal(nextNode(story[finalAttack.next], inventory), item.defense ? 'bonusImpact' : 'unarmedAttack');
    assert.equal(nextNode(story[finalDoor.next], inventory), pocketKey ? 'keyEscape' : 'lockedDoor');
    assert.equal(finalPhoto.requires(inventory), !!item.portrait);
    assert.equal(expiredTimerTarget(story.bonusCountdown, 10000, 10000), 'loungeDeathEnd');
    assert.deepEqual(Object.keys(traverse('bonusCountdown', { ...sincere, ...inventory, portrait: !!item.portrait, empathy: true, memory: 'radio', friendship: 10 }, true)).sort(),
      ['bad', ...(item.defense ? ['bonus'] : []), ...(pocketKey ? ['escape'] : []), ...(item.portrait ? ['good'] : [])]);
  }
}
assert.equal(nextNode(story.finalDoor, returned), 'lockedDoor');
assert.equal(nextNode(story.finalDoor, { ...withKey, keyCheckFrom: 'home' }), 'lockedDoor');
assert.equal(endings.bonus.text, 'Bu gece huzurlu uyuyamayabilirsin.');
assert.deepEqual(
  ['escapeWait', 'escapeDistract', 'escapeChain'].map(id => story[id].choices.some(choice => choice.next === 'caughtAtDoor')),
  [true, true, true],
);
assert.ok(Object.values(story).filter(node => node.scene === 'reveal').every(node => node.ending === 'bad'));
const reveal = story.revealChoice.choices;
const friend = reveal.find(option => option.next === 'kitchenPortrait');
assert.equal(friend.requires({ ...startingScores, friendship: 12 }), false);
assert.equal(friend.requires(sincere), true);
assert.equal(nextNode(story.kitchenSincerity, sincere), 'stayTogether');
for (const missing of [{ portrait: false }, { empathy: false }, { memory: undefined }, { threat: 3 }, { friendship: 5 }]) {
  assert.equal(nextNode(story.kitchenSincerity, { ...sincere, ...missing }), 'escapeWait');
}
const photoReplies = story.loungePhotoChoice.choices;
assert.deepEqual(photoReplies.map(choice => choice.text), ['Burada daha güzelsin.', 'Önemli olan iç güzellik.', 'Senden korkmuyorum.']);
const distrustful = { ...startingScores, portrait: true, bathroomOpened: true, threat: 5, usedFlattery: true };
assert.deepEqual(photoReplies.map(choice => Object.keys(traverse(choice.next, choose(distrustful, choice), true))), [['bad'], ['bad'], ['good']]);
assert.equal(story.loungePhotoLie.text, 'Yalan söylüyorsun!');
assert.equal(story.loungeNumber.next, 'loungeFarewell');
assert.equal(story.loungeFarewell.text, 'Sanırım evine gitme vaktin geldi.');
assert.equal(story.loungeWhereTo.text, 'Sen nereye?');
assert.equal(story.loungeWink.text, 'Durağa.');
assert.equal(choose(startingScores, story.search.choices.find(option => option.clue === 'hall')).threat, 0);
assert.equal(story.search.choices.filter(option => option.clue).length, 6);
assert.ok(story.search.choices.some(option => option.next === 'afterExploration' && !option.requires));
const [askHome, askThings, stayQuiet] = story.afterExploration.choices;
const investigatedWithKey = { ...withKey, clues: ['identity'] };
for (const question of [askHome, askThings]) {
  assert.equal(question.requires(startingScores), false);
  assert.equal(question.requires(investigatedWithKey), true);
  const questioned = choose(investigatedWithKey, question);
  assert.ok(questioned.threat > investigatedWithKey.threat);
  let id = question.next;
  while (id !== 'explorationKeyCheck') id = nextNode(story[id], questioned);
  assert.equal(nextNode(story[id], questioned), 'keyQuestion');
  assert.equal(nextNode(story[id], { ...questioned, pocketKey: false }), 'sugarQuestion');
  const gaveBack = choose(questioned, story.keyQuestion.choices[1]);
  assert.equal(gaveBack.pocketKey, false);
  assert.equal(nextNode(story.keyThanks, gaveBack), 'sugarQuestion');
  assert.deepEqual(Object.keys(traverse(story.keyQuestion.choices[0].next, questioned, true)), ['bad']);
}
const keptQuiet = choose(investigatedWithKey, stayQuiet);
assert.equal(stayQuiet.next, 'sugarQuestion');
assert.equal(nextNode(story.keyArrival, keptQuiet), 'teaServed');
assert.equal(nextNode(story.finalDoor, keptQuiet), 'keyEscape');
for (const option of story.search.choices.filter(option => option.clue)) {
  assert.equal(choose(startingScores, option).threat, startingScores.threat);
  assert.equal(story[option.next].next, 'search');
}
const askAboutIdentity = story.drawer.choices.find(option => option.next === 'whoIsIt');
const firstQuestion = choose(startingScores, askAboutIdentity);
const backingOff = choose(firstQuestion, story.idDecision.choices[0]);
const pressing = choose(firstQuestion, story.idDecision.choices[1]);
assert.equal(backingOff.threat, 0);
assert.ok(pressing.threat > firstQuestion.threat);
assert.ok(sceneShadow(story.itemPressure) < sceneShadow(story.itemWarning));
assert.ok(sceneShadow(story.itemWarning) < sceneShadow(story.itemBreaking));
assert.deepEqual(Object.keys(traverse('itemBreaking', startingScores, true)), ['bad']);
const quietDeparture = story.loungeExitChoice.choices.find(option => option.next === 'bathroomWindow');
assert.equal(quietDeparture.requires(startingScores), false);
assert.equal(quietDeparture.requires({ ...startingScores, clues: ['hall'] }), true);
assert.equal(reveal.find(option => option.next === 'resolveEscape').requires(startingScores), false);
assert.equal(reveal.find(option => option.next === 'resolveEscape').requires({ ...startingScores, clues }), true);
for (const [node, target, clue] of [['drawer', 'whoIsIt', 'identity'], ['whyAsk', 'photoAnswer', 'photo']]) {
  const option = story[node].choices.find(choice => choice.next === target);
  assert.equal(option.requires(startingScores), false);
  assert.equal(option.requires({ ...startingScores, clues: [clue] }), true);
}

async function verifySave() {
  const previous = {
    nickname: 'Deniz', nodeId: 'finalChoice', friendship: 4, suspicion: 2,
    language: 'tr', history: [{ speaker: 'Sen', text: 'Merhaba' }],
  };
  data.set('dwhh-save-v1', JSON.stringify(previous));
  const { save: loaded } = await save.loadGame();
  assert.equal(loaded.nodeId, previous.nodeId);
  assert.deepEqual(loaded.history, previous.history);
  assert.deepEqual(loaded.clues, []);
  assert.equal(loaded.threat, 2);
  assert.equal(loaded.praise, 0);
  assert.equal(loaded.flatteryStreak, 0);
  assert.equal(loaded.memory, undefined);
  data.set('dwhh-save-v1', JSON.stringify({ ...previous, nodeId: 'emptyStop_2',
    history: [...previous.history, { speaker: 'Sally', text: 'Mandalina ister misin?' }] }));
  const { save: cutLine } = await save.loadGame();
  assert.equal(cutLine.nodeId, 'meet');
  assert.deepEqual(cutLine.history, previous.history);
  data.set('dwhh-save-v1', JSON.stringify({ ...previous, nodeId: 'heldHand_2' }));
  assert.equal((await save.loadGame()).save.nodeId, 'request');
  const newSave = { ...loaded, nodeId: 'inspectPhoto', threat: 1, memory: 'recipe',
    clues: ['photo', 'portrait'], portrait: true, defense: false, empathy: true, usedFlattery: true, pocketKey: true };
  await Promise.all([save.writeSave(newSave), save.writeInstant(true), save.writeMusicEnabled(false)]);
  const resumed = await save.loadGame();
  assert.deepEqual(resumed.save, newSave);
  assert.equal(resumed.instant, true);
  assert.equal(resumed.musicEnabled, false);
  const timedSave = { ...newSave, flatteryStreak: 2, nodeId: 'bathroomKnock', deadlineAt: Date.now() + 10000 };
  await save.writeSave(timedSave);
  const resumedTimer = (await save.loadGame()).save;
  assert.equal(resumedTimer.deadlineAt, timedSave.deadlineAt);
  assert.equal(resumedTimer.flatteryStreak, 2);
  await save.finishSave(['good', 'escape', 'bad', 'safe', 'bonus']);
  const finished = await save.loadGame();
  assert.equal(finished.save, null);
  assert.deepEqual(finished.seen, ['good', 'escape', 'bad', 'safe', 'bonus']);
}

verifySave().then(() => {
  console.log(`${reached.size} hikâye düğümü, ${exercised.size} seçim, ${Object.keys(assets).length} sahne görseli.`);
  for (const [ending, { min, max, paths }] of Object.entries(ranges)) {
    console.log(`${ending}: ${paths} rota, ~${Math.round(min / 60_000)}–${Math.round(max / 60_000)} dk.`);
  }
  console.log('Eski ve yeni kayıt, ayarlar ve sonlar galerisi doğrulandı.');
}).catch(error => {
  console.error(error);
  process.exitCode = 1;
});
