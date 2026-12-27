/* ================================================================== LULLABY LANE: the words
   Everything the survivors say on the neighborhood map, and the map's zombies set (doors, perks, wall guns, windows).
   The rule for this story: NOBODY EXPLAINS IT. The four only say what they see and how it makes them feel; they guess, and
   they are often wrong. No note, sign or label says what happened here either. What really happened (for us, not for players):
   a drinks company tested its syrup on one quiet street, in the milk, at twenty past four every morning; the milkman of the
   last house delivered it; the ones who drank it walked to the green in their sleep and stood in a ring. No. 6 was never a
   home: people sat under it and watched. Wren, nine, of No. 3 poured hers in the flower bed and stayed awake to count them.
   The night the milk came purple one of the watchers took her out through the drain and up to the road. She is alive.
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
      { name: 'TWENTY PAST FOUR', goal: 'not one light on the whole street. somebody here will have owned a generator.' },
      { name: 'EMPTIES', goal: 'the bottles are still out.', more: ['those belong back on the float.', 'there is a book hanging in the cab.'] },
      { name: 'READY OR NOT', goal: 'somebody is humming.' },
      { name: 'LULLABY', goal: 'the rabbit had a key sewn into it. a very small one.', more: ['it plays, and the porches answer. somebody should say good evening back.'] },
      { name: 'THE HOUSE THAT IS FOR SALE', goal: 'everything in here has a price on it. nearly everything.', more: ['somebody was comfortable down there.', 'an ordinary evening. everybody at home, all at once.'] },
      { name: 'THE GREEN', goal: 'let them pass. stay with them.' },
      { name: 'PINTS', goal: 'three wheels in the dark. each one belongs to somebody upstairs.' },
      { name: 'PLEASE RING FOR ATTENTION', goal: 'there is a bell on the counter.', more: ['THE MILKMAN', 'he has dropped something.'] },
      { name: 'WARM MILK', goal: 'somebody small kept a biscuit tin.', more: ['there is one gap in a very neat row.', 'a little water every morning. not twice in one day.', 'something sweet for it. somebody on this street would have had plenty.', 'one bottle down there was never touched.', 'the pan is out already. do not let it boil over.'] },
      { name: 'THE LAST ROUND', goal: 'seven doors.', more: ['it is getting light. go and see if anybody is up in the tree.'] },
      { name: 'MORNING', goal: 'stay as long as you like.' },
    ],
    scenes: [
      [['sparks', 'I checked the switches. I checked the other switches. The whole street is off!'], ['tank', 'Garage on the corner, the big blue house. Somebody was halfway through a repair.'], ['doc', 'A generator wants petrol and a spark. It has neither. So look around.'], ['smokes', 'Nice houses, man. Everybody left the front door open. Who does that?'], ['tank', 'Nobody. Nobody does that.']],
      [['sparks', 'There! Look at that! Every porch at once! Oh, it is pretty. Why is it so quiet?'], ['smokes', 'All these houses, and every clock in every one of them says the same thing.'], ['doc', 'Power cut. They stop together.'], ['tank', 'Doc. Some of those are wind-up.'], ['smokes', '... Anyway. Somebody left their milk bottles out. My grandma would have had a fit.']],
      [['tank', 'Seven names on that round. Six sets of bottles.'], ['doc', 'And one house takes a small one. A child, then.'], ['sparks', 'Shh! Shh. Did you hear that?'], ['smokes', 'I did not hear anything, man, and I would like to keep it that way.'], ['sparks', 'Somebody hummed. It was a little tune. It stopped when I stopped.']],
      [['smokes', 'Okay, that is a nursery. That is a kid\'s room, and the bed is made.'], ['doc', 'Every other bed on this street has the covers thrown back. This one has not been slept in for weeks.'], ['tank', 'There are scratches under the window. Bunches of five. Somebody sat in that chair and counted.'], ['sparks', 'Counted what?'], ['tank', 'You can see the whole street from there.']],
      [['smokes', 'The door just... opened. Nobody touched it. I was looking right at it.'], ['sparks', 'The fruit is wax! The TV is cardboard! I love it! I hate it!'], ['doc', 'It is a show home. Nobody has ever lived here.'], ['tank', 'Then who does this umbrella belong to? It is dripping.']],
      [['sparks', 'Um. Everybody. Front window. Do not shoot. Do NOT shoot.'], ['tank', 'They are not running. They are not even looking at us.'], ['doc', 'Bare feet. Nightclothes. Look at their eyes, they are... they are asleep.'], ['smokes', 'Where are they going, man?'], ['doc', 'I do not know. But they have been there before. They have worn a path.']],
      [['smokes', 'Eleven of them. They just stood there. That one lady was smiling.'], ['tank', 'Then the lid moved. You all saw that. It moved from underneath.'], ['sparks', 'There are wheels down there! With numbers on! I am good at wheels!'], ['doc', 'I keep thinking about that gap. Eleven people, and they left a space for one more.']],
      [['doc', 'White tiles. Drains in the floor. I have worked in places like this.'], ['tank', 'It is cold. The street has been dead for days and somebody is still keeping it cold.'], ['smokes', 'There is a bell. There is a little sign that says please. I am not ringing it. Somebody else ring it.'], ['sparks', 'Which of us is the least superstitious?'], ['tank', '... Give me room.']],
      [['tank', 'He never said a word. Not one. He was still trying to hand me a bottle.'], ['smokes', 'His keys have a little cow on them, man.'], ['doc', 'Sit down a minute. All of you. Drink some water. Not the milk.'], ['sparks', 'There was a tin. In the little den, behind the wall. I looked inside. It is not biscuits.'], ['smokes', 'Let me see. Oh. Oh, that kid knew what she was doing.']],
      [['smokes', 'Smell that. Honey, and a little green, and... that is it. That is just what my grandma made.'], ['doc', 'Seven bottles. While it is warm.'], ['tank', 'We are doing his round?'], ['doc', 'We are doing it properly.'], ['sparks', 'It is nearly light! Go, go, go! Mind the step at number three!']],
      [],
    ],
    tapes: [
      { at: hsAt(3, 2.3, 0.75, HD_U), title: 'A WINDOW SILL', lines: [['tank', 'Fives. All the way along. The last bunch only has four in it.']] },
      { at: hsAt(1, -5.8, 7.2), title: 'A FORM ON THE BEDROOM WALL', lines: [['doc', 'How did you sleep. Tick a box. There is a stack of these and every one is ticked very well.'], ['doc', 'The sheets are black with mud.']] },
      { at: hsAt(2, -1.5, 3), title: 'A NOTE FOR THE STEP', lines: [['smokes', 'One less today, please. Aw. Somebody went on holiday.'], ['tank', 'Their suitcases are upstairs, Smokes. Still on top of the wardrobe.']] },
      { at: hsAt(3, -1.3, 4.2), title: 'A TELEPHONE OFF THE HOOK', lines: [['sparks', 'Hello? Hello! ... It is not dead. It is not a tone, either. It just sounds like a room.']] },
      { at: hsAt(4, 0.9, 1.2), title: 'ELEVEN CLOCKS', lines: [['smokes', 'Man had eleven clocks and an alarm on every one of them.'], ['doc', 'You only do that when you are frightened of sleeping through something.']] },
      { at: hsAt(4, 1.3, 7.6), title: 'A BEE SUIT', lines: [['sparks', 'AAH! ... It is a suit. It is just standing there. Who leaves a suit standing up like that!']] },
      { at: hsAt(5, 1.6, 2.6), title: 'SHEET MUSIC', lines: [['doc', 'It is a lullaby. She has copied it out nine times. Every copy stops at the same bar.']] },
      { at: hsAt(5, -3.9, 9.8), title: 'SIX SMALL CHAIRS', lines: [['tank', 'Six chairs for the little ones, all in rows. Six coats still in the hall.']] },
      { at: hsAt(1, -0.6, 2.1), title: 'BRIDGE NIGHT', lines: [['smokes', 'Bridge night. Numbers one, two, four and five. Seven never comes.'], ['sparks', 'Nobody wrote down six!'], ['smokes', 'Nobody ever met six.']] },
      { at: { x: 21, z: 31.6, y: 0 }, title: 'A MODEL RAILWAY', lines: [['sparks', 'It is the street! It is this street! He made all the houses! He did the little people and everything!'], ['tank', 'Why are they all standing on the green?'], ['sparks', '... It is just a train set. Can it just be a train set?']] },
      { at: { x: -30.6, z: 14.2, y: HD_Y }, title: 'A SANDPIT', lines: [['tank', 'Bucket. Spade. Sand is dry on top and there is something poured out underneath. It has gone hard.']] },
      { at: { x: -20, z: -27.2, y: HD_Y }, title: 'A SMALL STONE', lines: [['smokes', 'It is for a cat. The cat got the leftovers, I guess.'], ['doc', 'Cats do love milk.']] },
      { at: { x: 23.6, z: -20.6, y: 0 }, title: 'SEVEN LINES', lines: [['doc', 'Seven lines on a chart. Six of them drop off together, every night, like somebody turned a dial.'], ['doc', 'The third one never does.']] },
      { at: hsAt(7, 4.4, 6.5), title: 'A CAP ON A HOOK', lines: [['tank', 'Four white coats, all pressed. One chair. No pictures, but there were.'], ['smokes', 'Seven beds upstairs, man. All made. All the same. He lived alone.']] },
      { at: { x: -14.6, z: 7.4, y: 0 }, title: 'A PAPER PLACEMAT', lines: [['smokes', 'I know this place. We have been to this place. With the shakes.'], ['tank', 'Everybody has been to that place.']] },
      { at: { x: -1.1, z: -14.4, y: 0 }, title: 'FOOTPRINTS', lines: [['tank', 'Two sets going this way. One big. One very small.'], ['doc', 'And coming back?'], ['tank', 'Just the one.']] },
    ],
    intro: [
      ['tank', 'That is it. That is the last of the petrol. End of the road.'],
      ['smokes', 'Literally, man. There is a sign.'],
      ['doc', 'It is a street. Seven houses. Somebody may be home.'],
      ['sparks', 'It is so nice here! Look, they have a milk cart! A real one!'],
      ['tank', 'Its lights are still on. How long do those batteries last?'],
      ['doc', 'Not as long as this. Stay close.'],
    ],
    end: [
      ['sparks', 'There is a new one. On the wall. This was not here before.'],
      ['doc', 'Four people and a truck. That one is you, Penny. She has given you a very big gun.'],
      ['smokes', 'She got my hair right.'],
      ['tank', 'The paint is wet.'],
      ['sparks', 'Then she was here! She was just here! She saw us! Do we go after her?'],
      ['doc', 'No. She has managed perfectly well without us. Leave the rabbit where she can find it.'],
      ['tank', 'Listen.'],
      ['smokes', 'I do not hear anything.'],
      ['tank', 'Birds.'],
    ],
    rounds: {
      2: [['tank', 'They came out of the houses. In slippers.'], ['smokes', 'Do not tell me that, man.']],
      4: [['sparks', 'Is it me or does every lawn here have exactly the same grass?'], ['doc', 'Somebody mows them all.'], ['sparks', 'Who?']],
      6: [['smokes', 'I could live here. Little porch. Little chair. Something growing out the back.'], ['tank', 'You would last a week.'], ['smokes', 'It would be a good week.']],
      8: [['doc', 'Has anybody seen a single photograph from this year?'], ['tank', 'I have not seen a calendar that got past last month.']],
      9: [['sparks', 'The bins are out. All the bins are out. Except one house did not put its bin out.'], ['smokes', 'Maybe they had no rubbish.'], ['sparks', 'Everybody has rubbish!']],
      11: [['tank', 'When I was a kid we used to play out until the street lights came on.'], ['doc', 'And then?'], ['tank', 'Then you went home. That was the whole rule.']],
      13: [['smokes', 'Doc, you ever sleepwalk?'], ['doc', 'Once. My mother found me in the kitchen with my coat on.'], ['smokes', 'Where were you going?'], ['doc', 'I never knew. I remember being annoyed that she stopped me.']],
      16: [['sparks', 'I keep counting the houses. I keep getting seven. Then I keep getting six.'], ['tank', 'Stop counting the houses.']],
      20: [['doc', 'Round twenty. If this were a real street somebody would have complained about the noise.'], ['smokes', 'I would like to be complained at, man. I miss it.']],
    },
    text: {
      title: 'LULLABY LANE', place: 'A DEAD-END STREET · ZOMBIES', introSub: 'EVERY DOOR IS OPEN', introEm: 'twenty past four in the morning',
      boss: 'THE MILKMAN', bossDown: 'THE ROUND IS OVER', drop: 'A RING OF KEYS', dropLook: 'key',
      doneSub: 'every perk · upgraded gun · 5000 points', cont: 'GOOD MORNING', contSub: 'the street is yours for as long as you like',
      keyDone: 'ashfall.zstory.lullaby', keyTapes: 'ashfall.ztapes.lullaby', bossScale: 1.32, bossHp: 9000,
    },
  },
};
// what the others say when nothing has happened for a while: first a nudge, then something plainer
const HS_NUDGE = [
  [['sparks', 'Petrol! There is always petrol! In a shed, by a barbecue, behind the tyres...'], ['tank', 'One of us should check the sheds and garages for a can. And somebody on this street kept a spark plug in a jar, I would put money on it.']],
  [['smokes', 'You know what bugs me? The bottles. Just sitting on the steps like that.'], ['doc', 'One set of empties on every doorstep but one. Then back to the milk float at the end of the road.']],
  [['sparks', 'It is humming again! It is coming from... it keeps moving!'], ['doc', 'Follow the humming. And look for something red, floating.']],
  [['doc', 'That music box is still on her toy chest. Upstairs, the yellow door.'], ['tank', 'Watch which porch lights blink, in order. Then go and ring those bells, in that order.']],
  [['tank', 'The house with the prices. Look for things that somebody actually used.'], ['doc', 'A kettle, a piano, a record, a television. If all four were going at once, it would look like everybody was at home.']],
  [['smokes', 'They are on the green again, man. I think they want company.'], ['doc', 'Go and stand with them. Stay close until they are finished.']],
  [['sparks', 'The wheels have house numbers on! What numbers do houses have?'], ['doc', 'It is the delivery book. Turn each wheel to what that house was owed.']],
  [['tank', 'Somebody has to ring that bell.'], ['tank', 'He goes back to the tanks when he is hurt. The one with the light on. Empty it.']],
  [['smokes', 'That kid grew something. If it was me, I would put it with the others, under glass.'], ['doc', 'A seed in the greenhouse. Water it from the barrel, one new round at a time. Then honey from the hives, a clean bottle from the dairy, and the stove at number seven.']],
  [['sparks', 'Seven warm bottles, seven doorsteps! Run!'], ['doc', 'Take the bottles from the stove at number seven and get one to every house. Then the tree house.']],
  [],
];
