/* ================================================================== LULLABY LANE: the words
   Everything the survivors say on the neighborhood map, and the map's zombies set (doors, perks, wall guns, windows).
   The rule for this story: NOBODY EXPLAINS IT. The four only say what they see and how it makes them feel; they guess, and
   they are often wrong. No note, sign or label says what happened here either. The weed is right out in the open (it is that kind of
   street); the plot is not. What really happened (for us, not for players):
   Lullaby Lane was a growers' street. Every house kept a few plants of one sleepy strain, LULLABY; at twenty past four every afternoon
   the twelve grown-ups met in a circle on the green, each on their own seat, and the milkman of No. 7 brought round green milk (warm
   milk, honey, one bud) for the grown-ups at bedtime. Then GREENLINE bought the round and its purple syrup went into the bottles instead.
   Now they got up asleep, at 4:20 in the morning, walked to the same circle and passed round something that was not there. No. 6 was
   never a home: people sat under it and watched. NAN of No. 3, the best grower on the lane, poured hers in the flower bed; the gap in the
   circle and the gap in the greenhouse row are hers. Wren, nine, her granddaughter, sat up at the window and counted them. The night the
   milk came purple Nan took Wren out through the drain, then came back alone for the others (the footprints: two out, one back). Both are
   alive. The children are never near the weed: not in Wren's room, not in the den, not in No. 5's classroom. Hers was always just milk.
   WHERE IT CAME FROM: Bayview, the last bus, MUNCHIES (the placemat in the watch room), then the truck runs dry here.
   WHERE IT GOES (threads left loose on purpose for later maps; none of them names a place):
     - nine hooks for nine delivery books at No. 7, and this lane is only one of them ("How many streets does he do?");
     - at dawn somebody far beyond the hedges plays the five notes back on a porch light (hoodquest.js 'hfar'), so somebody else is awake;
     - they leave with Nan's seed line (Lullaby) and the milk float, which is electric; Nan and Wren are one street ahead of them;
     - zmapStoryDone('lullaby') tells a later map that this story was finished; hfar is the flag for having seen the light.
   The puzzles are in hoodquest.js. */
const hsAt = (n, a, d, y = HD_F) => { const p = hdAt(n, a, d); return { x: p.x, z: p.z, y: +(HD_Y + y).toFixed(3) }; };
const hsWall = (n, a, d, f, y = HD_F) => Object.assign(hsAt(n, a, d, y), { q: hdFace(n, f) });
const HS_IN = { F: 'B', B: 'F', L: 'R', R: 'L' };        // a window in the front wall lets them climb toward the back
const hsWin = (n, f, u) => hsWall(n, f === 'F' || f === 'B' ? u : f === 'L' ? -6.5 : 6.5, f === 'F' ? 0 : f === 'B' ? 12 : u, HS_IN[f]);
const HS_WINDOWS = [[1, 'F', -4.4], [1, 'B', -3.6], [2, 'F', -3], [2, 'B', 3.6], [3, 'F', 0.4], [3, 'L', 3.4], [3, 'R', 9.6], [4, 'F', 4], [4, 'L', 3], [4, 'R', 8.6], [5, 'F', -3.4], [5, 'B', 3.6], [7, 'L', 9.6], [7, 'R', 9.6]].map(w => hsWin(...w));
const hsGate = (name, cost, c, a, b, o) => Object.assign({ name, cost, ax: 'x', c, a, b, y: HD_Y, h: 2.6 }, o || {});

ZMAPCFG.lullaby = {
  chapter: 'LULLABY LANE', mapLine: 'the truck ran dry at the end of a dead-end street',
  info: 'Seven houses, and you can walk into nearly all of them. Buy the roadblocks to open the street, search every room, and find the GUN UPGRADER (5000) at the last house on the lane.',
  spawnTop: HD_Y + 1,
  doors: [
    { name: 'THE FALLEN TREE', cost: 1000, ax: 'x', c: 19.5, a: -5.8, b: 5.8, y: HD_Y, h: 2.4, wide: true, path: true, kind: 'tree' },
    hsGate('WEST GARDEN GATE', 750, 19.5, -37.45, -35.55, { kind: 'gate' }),
    hsGate('EAST GARDEN GATE', 750, 19.5, 35.55, 37.45, { kind: 'gate' }),
    { name: 'THE REMOVAL VAN', cost: 1250, ax: 'x', c: -3.5, a: -5.8, b: 5.8, y: HD_Y, h: 2.6, wide: true, path: true, kind: 'sofas' },
    hsGate('PARK GATE', 1000, -3.5, -32.95, -31.05, { kind: 'gate' }),
    hsGate('POND GATE', 1000, -3.5, 31.05, 32.95, { kind: 'gate' }),
    { name: 'THE LAST HOUSE', cost: 1250, ax: 'x', c: -33.95, a: 1.9, b: 3.3, y: HD_Y + HD_F, h: 2.2, path: true, kind: 'boards' },
    { name: 'THE STORM DRAIN', cost: 1250, ax: 'z', c: 8, a: 29.8, b: 32.2, y: 0, h: 2.9, kind: 'boards' },
  ],
  walls: HS_WINDOWS.map(w => { const out = w.q % 2, u = out ? w.z : w.x; return { ax: out ? 'z' : 'x', c: out ? w.x : w.z, a: +(u - 0.7).toFixed(2), b: +(u + 0.7).toFixed(2), y: w.y, h: 2.5, ghost: true }; }),
  path: [[1.2, 32, HD_Y], [1.2, 28, HD_Y], [1.2, 23.5, HD_Y], [1.2, 18, HD_Y], [1.2, 13, HD_Y], [1.2, 8, HD_Y], [1.2, 3, HD_Y], [1.2, -2, HD_Y], [2.4, -7, HD_Y], [4.6, -13, HD_Y], [4.9, -19, HD_Y], [4.2, -25, HD_Y], [2.6, -30, HD_Y], [2.6, -34.8, HD_Y + HD_F], [1.8, -37.6, HD_Y + HD_F], [0.4, -39.35, HD_Y + HD_F], [-1.9, -39.5, HD_Y + HD_F], [-3, -41.4, HD_Y + HD_F]],
  up: { x: -5.6, z: -42.1, y: HD_Y + HD_F }, strips: [],
  perks: {
    revive: hsWall(1, -0.4, 12.62, 'B', 0), double: hsWall(3, 0.6, 12.62, 'B', 0), quick: hsWall(4, -0.4, 12.62, 'B', 0),
    zoom: hsWall(5, 0.6, 12.62, 'B', 0), tank: hsWall(6, 0.6, 12.62, 'B', 0), munch: { x: 25.2, z: 32.4, y: 0, q: 3 },
  },
  pads: [],
  stash: [
    Object.assign({ gun: 'viper', cost: 1000 }, hsWall(1, 6.62, 5.8, 'R', 0)),
    Object.assign({ gun: 'breacher', cost: 1500 }, hsWall(2, -6.62, 6.2, 'L', 0)),
    Object.assign({ gun: 'striker', cost: 1300 }, hsWall(3, 6.62, 5.6, 'R', 0)),
    Object.assign({ gun: 'marc', cost: 2000 }, hsWall(4, 6.62, 5.8, 'R', 0)),
    Object.assign({ gun: 'hailstorm', cost: 2500 }, hsWall(5, 6.62, 5.6, 'R', 0)),
  ],
  windows: HS_WINDOWS,
  story: {
    // more: the goal line changes inside a chapter (hoodquest.js picks one: hqSub)
    chapters: [
      { name: 'TWENTY PAST FOUR', goal: 'not one light on the whole street. and all these plants are sitting in the dark.' },
      { name: 'EMPTIES', goal: 'the doorsteps are bare. nobody here throws a good bottle away.', more: ['those belong back on the float.', 'there is a book hanging in the cab.'] },
      { name: 'READY OR NOT', goal: 'somebody is humming.' },
      { name: 'LULLABY', goal: 'the rabbit had a key sewn into it. a very small one.', more: ['it plays, and the porches answer. somebody should say good evening back.'] },
      { name: 'THE HOUSE THAT IS FOR SALE', goal: 'everything in here has a price on it. nearly everything.', more: ['somebody was comfortable down there.', 'an ordinary evening. everybody at home, all at once.'] },
      { name: 'THE CIRCLE', goal: 'let them pass. stay with them.', more: ['something small is going round.'] },
      { name: 'PINTS', goal: 'three wheels in the dark. each one belongs to somebody upstairs.' },
      { name: 'PLEASE RING FOR ATTENTION', goal: 'there is a bell on the counter.', more: ['THE MILKMAN', 'he has dropped something.'] },
      { name: 'GREEN MILK', goal: 'the cushion on the green matches a room somewhere.', more: ['there is one gap in a very neat row.', 'it will say what it wants. one thing at a time.', 'it was always made with something sweet.', 'one bottle down there never went purple.', 'low and slow. do not let it boil over.'] },
      { name: 'THE LAST ROUND', goal: 'seven doors.', more: ['it is getting light. go and see if anybody is up in the tree.'] },
      { name: 'MORNING', goal: 'stay as long as you like.' },
    ],
    scenes: [
      [['sparks', 'I checked the switches. I checked the other switches. The whole street is off!'], ['smokes', 'Man, there are plants in EVERY window. Look at them. Poor things. In the dark.'], ['tank', 'Garage on the corner, the big blue house. Somebody was halfway through a repair.'], ['doc', 'A generator wants petrol and a spark. It has neither. So look around.'], ['smokes', 'I am doing this for the plants. I want that written down.']],
      [['sparks', 'There! Every porch at once! And the grow lamps! The whole lane just went purple! Oh, it is pretty.'], ['smokes', 'I have found it. This is where I retire. Seven houses and every one of them is a grower.'], ['doc', 'Then why has nobody come out to say hello?'], ['tank', 'Every clock says twenty past four. Some of those are wind-up.'], ['smokes', 'That is just good manners, man. ... Hey. The milk bottles. There are rings on the step and no bottles.']],
      [['tank', 'Seven names on that round. Six sets of bottles.'], ['smokes', 'Milk to the door, at bedtime, on a street like this? That was not just milk, man. My grandma had that every evening. One bud and some honey. She slept like a stone.'], ['doc', 'And one house takes a small one, separate. For a child. That one was just milk.'], ['sparks', 'Shh! Shh. Somebody hummed. It was a little tune. It stopped when I stopped.']],
      [['smokes', 'Okay, that is a kid\'s room, and the bed is made.'], ['doc', 'Every other bed on this street has the covers thrown back. This one has not been slept in for weeks.'], ['tank', 'There are scratches under the window. Bunches of five. Somebody sat in that chair and counted.'], ['sparks', 'Counted what?'], ['tank', 'You can see the whole street from there. You can see the green.']],
      [['smokes', 'The door just... opened. Nobody touched it. I was looking right at it.'], ['sparks', 'The fruit is wax! The TV is cardboard! The pot plant is PLASTIC! It has four leaves!'], ['smokes', 'Four. On this street. Somebody should have noticed that.'], ['doc', 'It is a show home. Nobody has ever lived here.'], ['tank', 'Then who does this umbrella belong to? It is dripping.']],
      [['sparks', 'Um. Everybody. Front window. Do not shoot. Do NOT shoot.'], ['tank', 'They are not running. They are not even looking at us.'], ['doc', 'Bare feet. Nightclothes. They are... they are asleep.'], ['smokes', 'Where are they going, man?'], ['doc', 'I do not know. But they have been there before. They have worn a path. They have brought cushions.']],
      [['smokes', 'That was a rotation. They were asleep, and they still kept the rotation. Nobody hogged it. Nobody!'], ['tank', 'Then the lid moved. You all saw that. It moved from underneath.'], ['sparks', 'There are wheels down there! With numbers on! I am good at wheels!'], ['doc', 'Twelve seats. Eleven people. And the one with the cushion is empty.']],
      [['doc', 'White tiles. Drains in the floor. I have worked in places like this.'], ['smokes', 'Those are buds on that line. Purple all the way through. I have never said this in my life, man, but do not touch the weed.'], ['tank', 'The street has been dead for days and somebody is still keeping this place cold.'], ['smokes', 'There is a bell. There is a little sign that says please. I am not ringing it.'], ['tank', '... Give me room.']],
      [['tank', 'He never said a word. He was still trying to hand me a bottle.'], ['smokes', 'His keys have a little cow on them, man.'], ['doc', 'Sit down a minute. All of you. Drink some water. Not the milk.'], ['sparks', 'If the milk used to be nice, could we not just... make it nice again? The way it was?'], ['smokes', 'My grandma\'s way. One bud, honey, clean milk. But not a bud off that line. We would want somebody\'s own.'], ['tank', 'There is a cushion out there nobody sat on. Start with whoever that belongs to.']],
      [['smokes', 'Smell that. Honey, and a little green. That is it. That is my grandma\'s kitchen, right there.'], ['doc', 'Seven bottles. While it is warm. Leave the small one plain.'], ['tank', 'We are doing his round?'], ['doc', 'We are doing it properly.'], ['sparks', 'It is nearly light! Go, go, go! Mind the step at number three!']],
      [],
    ],
    tapes: [
      { at: hsAt(3, 2.3, 0.75, HD_U), title: 'A WINDOW SILL', lines: [['tank', 'Fives. All the way along. The last bunch only has four in it.']] },
      { at: hsAt(1, -5.8, 7.2), title: 'A FORM ON THE BEDROOM WALL', lines: [['doc', 'How did you sleep. Tick a box. There is a stack of these and every one is ticked very well.'], ['doc', 'The sheets are black with mud.']] },
      { at: hsAt(2, -1.5, 3), title: 'A NOTE FOR THE STEP', lines: [['smokes', 'One less today, please. Aw. Somebody went on a tolerance break.'], ['tank', 'Their suitcases are upstairs, Smokes. Still on top of the wardrobe.']] },
      { at: hsAt(3, -1.3, 4.2), title: 'A TELEPHONE OFF THE HOOK', lines: [['sparks', 'Hello? Hello! ... It is not dead. It is not a tone, either. It just sounds like a room.']] },
      { at: hsAt(4, 0.9, 1.2), title: 'ELEVEN CLOCKS', lines: [['smokes', 'Man had eleven clocks and an alarm on every one of them.'], ['doc', 'You only do that when you are frightened of sleeping through something.'], ['smokes', 'Or if you really, really care about twenty past four.']] },
      { at: hsAt(4, 1.3, 7.6), title: 'A BEE SUIT', lines: [['sparks', 'AAH! ... It is a suit. It is just standing there. Who leaves a suit standing up like that!']] },
      { at: hsAt(5, 1.6, 2.6), title: 'SHEET MUSIC', lines: [['doc', 'It is a lullaby. She has copied it out nine times. Every copy stops at the same bar.']] },
      { at: hsAt(5, -3.9, 9.8), title: 'SIX SMALL CHAIRS', lines: [['tank', 'Six chairs for the little ones, all in rows. Six coats still in the hall.']] },
      { at: hsAt(1, -0.6, 2.1), title: 'TWENTY PAST', lines: [['smokes', 'On the green, bring a cushion. One, two, three, four, five. And seven brings the milk! That is a club, man. That is the best club I ever heard of.'], ['sparks', 'Nobody wrote down six!'], ['smokes', 'Nobody ever met six.']] },
      { at: { x: 21, z: 31.6, y: 0 }, title: 'A MODEL RAILWAY', lines: [['sparks', 'It is the street! It is this street! He made all the houses! He did the tiny plants and everything!'], ['tank', 'Why are they all standing on the green?'], ['sparks', '... It is just a train set. Can it just be a train set?']] },
      { at: { x: -30.6, z: 14.2, y: HD_Y }, title: 'A SANDPIT', lines: [['tank', 'Bucket. Spade. Sand is dry on top and there is something poured out underneath. It has gone hard. It has gone purple.']] },
      { at: { x: -20, z: -27.2, y: HD_Y }, title: 'A SMALL STONE', lines: [['smokes', 'It is for a cat. The cat got the leftovers, I guess.'], ['doc', 'Cats do love milk.']] },
      { at: { x: 23.6, z: -20.6, y: 0 }, title: 'SEVEN LINES', lines: [['doc', 'Seven lines on a chart. Six of them drop off together, every night, like somebody turned a dial.'], ['doc', 'The third one never does.']] },
      { at: hsAt(7, 4.4, 6.5), title: 'A CAP ON A HOOK', lines: [['tank', 'Four white coats, all pressed. One chair. No pictures, but there were.'], ['smokes', 'Seven beds upstairs, man. All made. All the same. He lived alone.']] },
      { at: { x: -14.6, z: 7.4, y: 0 }, title: 'A PAPER PLACEMAT', lines: [['smokes', 'I know this place. We have been to this place. With the shakes.'], ['tank', 'Everybody has been to that place.']] },
      { at: { x: -1.1, z: -14.4, y: 0 }, title: 'FOOTPRINTS', lines: [['tank', 'Two sets going this way. One in sensible shoes. One very small.'], ['doc', 'And coming back?'], ['tank', 'Just the sensible shoes.']] },
      { at: hsAt(3, -3.4, 10.4, HD_U), title: 'READING GLASSES', lines: [['smokes', 'Look at those jars. Labelled, dated, cured. Whoever slept here was the best grower on this lane and I would like to shake their hand.'], ['doc', 'The chair has no cushion.'], ['sparks', 'It has that one.'], ['doc', 'It had two.']] },
      { at: hsAt(7, -4.4, 6.4), title: 'NINE HOOKS', lines: [['tank', 'Eight books, all different colours. One hook with nothing on it.'], ['sparks', 'That one is ours! It is out in the cab!'], ['smokes', 'Then what are the other eight for? ... How many streets does he do, man?']] },
    ],
    intro: [
      ['tank', 'That is it. That is the last of the petrol. End of the road.'],
      ['smokes', 'Literally, man. There is a sign.'],
      ['doc', 'It is a street. Seven houses. Somebody may be home.'],
      ['smokes', 'Hold on. Hold on. Does anybody else smell that? That is not hedges.'],
      ['sparks', 'It is so nice here! Look, they have a milk cart! A real one!'],
      ['tank', 'Its lights are still on. How long do those batteries last?'],
      ['doc', 'Not as long as this. Stay close.'],
    ],
    end: [
      ['sparks', 'There is a new one. On the wall. This was not here before.'],
      ['doc', 'Four people and a truck. That one is you, Penny. You have been given a very big gun.'],
      ['smokes', 'My hair is right.'],
      ['tank', 'The paint is wet.'],
      ['sparks', 'Then somebody was here! They were just here! They saw us! Do we go after them?'],
      ['doc', 'They have managed perfectly well without us. Leave the rabbit where it can be found.'],
      ['smokes', 'I would like to meet whoever grew that plant, though. That was somebody\'s life\'s work, man.'],
      ['tank', 'Listen.'],
      ['smokes', 'I do not hear anything.'],
      ['tank', 'Birds.'],
    ],
    rounds: {
      2: [['tank', 'They came out of the houses. In slippers.'], ['smokes', 'Do not tell me that, man.']],
      4: [['sparks', 'Is it me or does every lawn here have exactly the same grass?'], ['smokes', 'Front gardens, sure. Have you looked round the BACK?']],
      6: [['smokes', 'I could live here. Little porch. Little chair. Something growing out the back.'], ['tank', 'You would last a week.'], ['smokes', 'It would be a good week.']],
      8: [['doc', 'Has anybody seen a single photograph from this year?'], ['tank', 'I have not seen a calendar that got past last month.']],
      9: [['sparks', 'Every garden has a compost heap. Except one house. One house has a bin with NOTHING in it.'], ['smokes', 'Maybe they had no rubbish.'], ['sparks', 'Everybody has rubbish!']],
      11: [['tank', 'When I was a kid we used to play out until the street lights came on.'], ['doc', 'And then?'], ['tank', 'Then you went home. That was the whole rule.']],
      13: [['smokes', 'Doc, you ever sleepwalk?'], ['doc', 'Once. My mother found me in the kitchen with my coat on.'], ['smokes', 'I did it once. They found me in the fridge.'], ['doc', 'That was not sleepwalking, Leroy.']],
      16: [['sparks', 'I keep counting the houses. I keep getting seven. Then I keep getting six.'], ['tank', 'Stop counting the houses.']],
      20: [['doc', 'Round twenty. If this were a real street somebody would have complained about the noise.'], ['smokes', 'Or the smell. I would like to be complained at, man. I miss it.']],
    },
    text: {
      title: 'LULLABY LANE', place: 'A DEAD-END STREET · ZOMBIES', introSub: 'EVERY DOOR IS OPEN', introEm: 'twenty past four in the morning',
      boss: 'THE MILKMAN', bossDown: 'THE ROUND IS OVER', drop: 'A RING OF KEYS', dropLook: 'key',
      doneSub: 'every perk · upgraded gun · 5000 points', cont: 'GOOD MORNING', contSub: 'the street is yours for as long as you like',
      keyDone: 'ashfall.zstory.lullaby', keyTapes: 'ashfall.ztapes.lullaby', bossScale: 1.32, bossHp: 9000,
    },
  },
};
// a line each time the ember comes round to the gap
const HS_PASS = [
  ['smokes', 'Uh. Thank you? ... There was nothing in it, man. My fingers are warm, but there was nothing in it.'],
  ['doc', 'They are breathing in together. All eleven of them. Keep going.'],
  ['tank', 'The lady on my left patted my arm. She did not look at me. She just patted my arm.'],
  ['sparks', 'I think this was the good bit of their day.'],
];
// the end of it all: a minute on the milk float, and a light a long way off
const HS_SMOKE = [
  ['smokes', 'There were four. On the dash. Rolled better than I roll. I checked them, Doc. They are green all the way through.'],
  ['doc', 'Go on, then. One. For medical reasons.'],
  ['sparks', 'It tastes like honey! It tastes like that kitchen!'],
  ['tank', '...'],
  ['smokes', 'Tank? You good?'],
  ['tank', 'I am thinking about how a milk float runs on batteries.'],
  ['sparks', 'And we have a generator.'],
  ['tank', 'And we have a generator.'],
];
const HS_FAR = [
  ['sparks', 'Over there. Past the hedges. Past ALL the hedges. That is somebody\'s porch.'],
  ['tank', 'Five blinks. Then it waits. Then five blinks.'],
  ['doc', 'I know that tune. We rang those bells.'],
  ['smokes', 'Man... somebody is saying good evening back.'],
];
// what the others say when nothing has happened for a while: first a nudge, then something plainer
const HS_NUDGE = [
  [['sparks', 'There is always petrol! In a shed, by a barbecue, behind the tyres...'], ['smokes', 'I have been going through the stash jars. For research. One of them rattled, man.']],
  [['smokes', 'You know what bugs me? Rings on the steps, no bottles. What would I do with a spare bottle? ... Do not answer that.'], ['doc', 'Go indoors and look at what each house was keeping things in. Then the milk float, at the end of the road.']],
  [['sparks', 'It is humming again! It is coming from... it keeps moving!'], ['doc', 'Follow the humming. And look for something red, floating.']],
  [['doc', 'That key is far too small for a door. What else do you wind up?'], ['tank', 'The porches blink in an order. Somebody could ring the bells in the same one.']],
  [['tank', 'The house with the prices. Somebody has been using it. People leave things.'], ['doc', 'We watched four houses having an ordinary evening. All at the same time.']],
  [['smokes', 'They are on the green again, man. I think they want company.'], ['smokes', 'It is a circle. You know how a circle works. When it gets to you, you pass it on.']],
  [['sparks', 'The wheels have house numbers on! And there are bottle tops on the ledge! Somebody was keeping count!'], ['doc', 'That number is in the delivery book. Every house was owed something.']],
  [['tank', 'Somebody has to ring that bell.'], ['tank', 'He goes back to the tanks when he is hurt. One of them has a light on.']],
  [['smokes', 'Whoever sat on that cushion grew something. You can tell. Look for a room with the same colours.'], ['smokes', 'Plants tell you what they want, man. Is it dry? Is it leaning? Is something eating it? Then honey, and milk that is actually white, and somebody\'s stove.']],
  [['sparks', 'Seven warm bottles, seven doorsteps! Run!'], ['doc', 'They are on the table at number seven. One each. And then I would look in on the tree house.']],
  [],
];
