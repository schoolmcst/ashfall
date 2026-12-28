# Working on ASHFALL (notes for Claude)

The owner (GitHub `schoolmcst`) asks for changes in chat; you make them, test them and ship them as a patch.

## Build and test
- `bash game/build.sh` concatenates `game/src/*` (order is in the script) into `game/ashfall.html` and syntax-checks it.
- Tests: `node game/test/run.js game/test/s_weapons.js` (also `s_modes.js`, `s_boot.js`). They need the global Playwright
  and Chromium at `/opt/pw-browsers`; the page is loaded with `#debug`, which exposes `window.__A` (game internals).
- Multiplayer: `node game/test/mp2.js` runs three players with real WebRTC and a local stand-in signalling server
  (`sigserver.js`); `game/test/mp.js` tests the claude.ai `room` version.

## Ship a patch (every installed app downloads it on next launch)
**The game is in BETA.** Every release is a beta: the title screen, version tag and patch-notes popup say BETA. Keep it that way until the owner says otherwise.
**The owner tests every change before players get it. Always two steps:**
1. Make the change in `game/src`, build, run the tests.
2. `tools/release.sh test <next version> "note" ...` then commit + push. This updates `release-test/`, which only the
   owner's separate **TEST APP** reads (installed from `Downloads\TEST APP Setup`, built with
   `CHANNEL=test app/pack.sh`; its package.json has `"channel": "test"`, so it reads release-test/, keeps its own saves
   and shows a TEST APP tag). Tell the owner to open TEST APP.
3. Only when the owner says it is good: `tools/release.sh public`, commit + push. Every player gets it on next launch.
- Online matches only pair players on the same game version (the version is part of the match slot names).
- Only `app/main.js` / `app/preload.js` changes need a new app download (`app/pack.sh`, then upload the zips to a
  GitHub Release); raise `minApp` in `release/version.json` if a patch depends on a new app.

## Game architecture (short)
- Three.js r128 (from cdnjs; the app swaps in a local `three.min.js`). Coordinates: x right, y up, -z forward.
- Maps: `maps.js` (registry, `loadMap`, building kit: blk/slab/wall/stairs/ramp/rail/container...), one file per map
  (`map_docks.js`, `map_town.js`, `map_metro.js`; the original is `buildWorld` in `world.js`, id `ruins`). Each map has a
  `layout` (spawns, hardpoints, flags, sites; points can carry `y`), `env` (sky/sun/fog), `navPts` for tests.
  `nav.js` is a 0.5 m grid with up to 3 floors per cell; stairs/ramps are flagged so bots climb them only head-on.
  Boxes can have a bottom (`y`) so you can walk under floors. Check a map with `MAP=<id> node game/test/run.js
  game/test/s_map.js` (plan + views + reachability) and `s_navsim.js` (bots walking between points).
- Online: the host picks the map (`netSwitchMap`), publishes `mp`/`ho` in presence; others follow; it rotates each round.
- `armory.js` 32 guns (`ARMORY`, `ARM[id]`); `HQDATA` (in `hqdata.js`, generated) holds the Blender meshes; `attach.js`
  attachments, loadout menu and 3D preview; `match.js` modes and bots; `net.js` online play; `p2p.js` WebRTC transport for
  the app (host-star, Quick Play slots, host migration); `ui.js` screens, input, main loop.
- Online: each player publishes their own state as "presence"; the victim's game owns its health (hits are records in the
  shooter's presence). In the app the host also runs bots that fill teams to 6 (FFA 8) and sends them as extra players.

## Blender models
- Scripts in `hq/` run inside Blender on the owner's second monitor. `watcher.py` (started once in Blender's Python
  console) runs any `Documents\ashfall\hq\jobs\*.py`. Drop job files through the device bridge; never click on or take
  focus from the owner's main monitor — they game on it.
- Output JSON lands in `Documents\ashfall\hq\out\`; `hq/hqpack.py` packs them into `game/src/hqdata.js`.

## Where things stand (handoff, Nov 2026)
- TEST APP has 1.2.64 (zombies chapter 6 THE HIGH TIDE: map_tide.js, ZMAPCFG.hightide, THE DISCO BONG, THE CRUISE DIRECTOR)
  and 1.2.63 (BLOOM & COLOUR: post.js - bloom, grading, FXAA, sharpen; setting `post` off/low/high + `bloom`), on top of
  1.2.62 (THE MARY JANE), 1.2.61 (DISPENSARY ROW, SMOKE OUT, RE-UP, PUFF PUFF PASS) and 1.2.60 (Season 2, save codes...).
  The owner said "send it": 1.2.64 (with everything since 1.2.59) is promoted to release/ on the claude branch; it
  reaches players once that branch is merged into main.
- After that: 1.2.65 (frame-drop fix: post.js keeps its targets across dynamic resolution; SHADOW BRIGHTNESS), 1.2.66
  (scanned surface families in realtex.js: paintm/steelp/plaster/tile/fabric/planks, greyscale + matched roughness) and
  1.2.67 (GUNSMITH 2.0: 7 attachments, drag/zoom INSPECT on the preview, 8 weed charms; test s_gunsmith.js). All of it
  is PUBLIC as 1.2.67 (owner said "send it").
- 1.2.68 + 1.2.69 are PUBLIC (owner said send it).
- 1.2.68: growop.js (THE GROW OP), modes4.js (PROP HUNT ph/oph), map_hotbox.js (zombies ENDLESS, ZMAPCFG.hotbox.classic),
  map_night.js (4 night remasters in rotation), prestige 11-20 + PRES_CHARMS, replay theatre (RP_LIB in replay.js), feedback.js
  (hit markers, kill sounds, streak glow), accessibility (post.js COLOUR FILTER, subtitles, AIM ASSIST STRENGTH).
- 1.2.69: modes5.js LAST TOKE (battle royale 'br', offline only so far), crewhouse.js (CREW STASH HOUSE on the leaderboard
  CREW tab; crew points travel on friend cards: cp/ck/ckw), WATCH a friend (specWatch in net.js; spectators publish spec:1 and
  are skipped by inRoom). Prop Hunt online and WATCH are untested here (mp tests cannot reach the signalling server).
  Tests: s_growop, s_prophunt, s_zhotbox, s_theatre, s_crewhouse, s_lasttoke.
- 1.2.70-1.2.71 PUBLIC: online LAST TOKE (obr; host packs ['b', ...], players' opened crates in presence `bo`), Prop Hunt
  online pack code is 'q' (not 'h', that is hardpoint), optimize pass (warmShaders, light pool zlpMatch in MP, no canvas MSAA
  with post on, menu 60 fps cap, rpPlanShot renders off-screen).
- 1.2.72-1.2.74 PUBLIC (owner said send it). 1.2.72: onboard.js (WELCOME card + STASH YARD training for new players, READY card, NEW MODES card for returning players
  keyed `ashfall.newmodes`, menu tiles #featTile/#brTile, FEATURED THIS WEEK mode: FEAT_WEEKS, M.feat {lowgrav, bighead,
  pistols}, 2x XP), replay.js rpAutoClip (best multi-kill saved as a clip), growop.js growZRound/GROW_ZBOSS (zombies seeds).
- 1.2.73: map_stash.js STASH ISLAND (brOnly, arena 64 = 128 m nav grid, play +-60). ARENA is now a per-map `let`
  (world.js) set by setArena() in nav.js from map.arena (default 44); the ruins builder uses RUIN_A. On a big map
  flowField builds at most one new field a frame (FLOWB); callers walk straight that frame. pickMapFor sends LAST TOKE
  'random' to stashisle (offline and online via NET.mode). Menu cards (data-menu) close when a match starts.
- 1.2.74: vehicles.js GOLF CART + DIRT BIKE in LAST TOKE (VH_SPOTS per map, else 4 seeded spots). vhPlayer() takes over
  updatePlayer (and the camera) while driving; no shooting (isFiring); ram damage; crash and explosion damage (vhBlast in
  explode); online the driver sends presence `vh` = [id, x, z, yaw, speed, hp]. Bots do not drive. Tests: s_stashisle,
  s_vehicles, _isle_bots (no-render bot sim).
- 1.2.75 PUBLIC: LAST TOKE is 16 players (match.js and lobby.js capped FFA counts at 12). BR bots now really use brGoal
  (botGoal only called m2Goal for kc/dom/ru before: they ignored the circle and crates). Bots drive: vhBotWant (from brGoal
  when far from the circle), vhBotDrive (in the bots' loop, skips walking and shooting), vhPhys shared with the player;
  the host sends its bots' vehicles as presence `vb`. Free vehicles are white squares on the radar. Test: s_botdrive.
- 1.2.76 PUBLIC (owner asked; said send it): the plain UAV shows enemies on the minimap only (stkMarks needs STK.vuav; the ADVANCED UAV
  still marks them on screen). LAST TOKE loot crates are not drawn on the minimap (drawRadar skips t === 'LOOT'); their
  on-screen LOOT tags stay. Test: s_uavradar.
- 1.2.77 PUBLIC (owner said send it; menu and lobby too cluttered, keep everything): uicompact.js is a style sheet loaded last. Top bar has
  the logo + card on one line and every tab on a slim second line. Menu: MULTIPLAYER hero tile, CAMPAIGN/ZOMBIES/FEATURED/
  LAST TOKE 2x2, STASH YARD/REPLAY/SETTINGS(/EXIT in the app, class ex4) as small buttons; tile order is CSS `order`, so
  runtime-inserted tiles land right; NEWS is a small bottom-right panel. Lobby: slimmer rows, two-column roster (direct
  .ros-team children of .cod-roster only, not the party box), compact notes and chat; the zombies lobby (#lobby.zl, set in
  renderZLobby) lays its rows out in two columns, `.cod-row.wide` spans both. Pictures: _menushot.js, _applobshot.js.
- 1.2.78 PUBLIC: movement.js SLIDE (sprint + crouch; mvSlide takes over P.vx/vz while P.slideT > 0; slide-jump keeps speed)
  and MANTLE (jump at a ledge 0.55-2.15 m above the feet, with room on top; mvLedge/mvMantle, P.mantle animates the climb,
  no firing). The state object is MOV (MV is map voting). Test s_slidemantle steps updatePlayer at a fixed 60 fps.
- 1.2.79 PUBLIC: squads.js LAST TOKE DUOS / SQUADS (offline vs bots; the LAST TOKE tile opens sqPicker). M.squad = 2|4;
  squadmates share entry.team (floor(i / squad)), isFriend() counts M.squad. Downed instead of killed while a squadmate
  stands (sqPlayerDown from hurtPlayer, sqBotDown from damageEnemy; e.sqFinal skips it for the bleed-out kill), 15 s bleed,
  3.5 s revive (USE by me, sqBotGoal for bots), sqGroup lands squads together, last squad standing ends it in brUpdate.
  Online LAST TOKE is still solo. Test: s_squads.
- 1.2.80 PUBLIC: ping.js PINGS (bind 'ping' = Z, middle mouse, pad 14 D-PAD LEFT): pingPick aims at an enemy / loot crate /
  vehicle / the spot; markers go through markerList (ping: 1); bot teammates answer (lkp / goal) and botCallout pings for
  you; online in presence `pg` = [seq, kind, x, y, z], shown to team-mode teammates. Test: s_ping.
- 1.2.81 PUBLIC (owner said send it): duel.js THE HOTBOX DUEL (offline LAST TOKE on stashisle: first death before phase 2 -> a 1v1 in the walled
  pit DUEL_PEN at (54,-20) vs a dead bot, winner back to the island; duelTake from hurtPlayer; crates/spawns/grass skip
  the pit). Bots climb (mvBotTryClimb in the stuck check, mvBotClimb in the bots' loop, mvLedgeAt shared). buildSpawns
  covers the whole PLAYRECT now (was +-41). ONLINE LAST TOKE DUOS / SQUADS: modes obr2/obr4 (def.squad); squad from
  sqNetPick (presence tm), host bots via sqNetBotTeam; presence dn/rv/rb (sqNetPres/sqNetApply); host names the winner
  as winTxt 'SQ:<team>'. Online parts are untested against a real server. Tests: s_duel, s_botclimb, s_sqnet.
- 1.2.82 PUBLIC (owner said send it): online Prop Hunt and online LAST TOKE never applied the host's state on joiners (phUpdate / brUpdate did not
  call netObjApply): a joining hunter sat on a frozen 20 s blindfold, BR joiners never saw the cloud or crates. Fixed.
  partyRedirect (party.js): a party leader starting an offline mode with friends in the party takes everyone into the
  online version (quickPlay(only)). Squad hits from squadmates are ignored on the receiving side too.
- REAL MULTIPLAYER TESTS WORK HERE NOW: test/mp_lib.js (N browsers, WebRTC, the local sigserver). Chromium needs
  --disable-features=LocalNetworkAccessChecks (else ws://127.0.0.1 is blocked) and --no-proxy-server; the page is served
  as http://localhost:39990. mp_allmodes.js runs every online mode with 2 players (join, see, state sync, a kill);
  mp_ph.js (Prop Hunt timers through a swap), mp_partyfollow.js (party follows into quick play, out, and from a tile).
  The old mp_*.js / app_*.js tests still use game.test and fail to connect until moved onto mp_lib.js.
- 1.2.83 TEST (batch 1 of the owner's 60-item list): modes6.js ONE IN THE CHAMBER (oic/ooic) and HEADSHOTS ONLY (hso/ohso);
  rejoin.js (REJOIN tile from a saved slot when you drop out; stand-in bots take a leaver's name/team/score, rjJoined gives
  it back; own counts are NET.k/NET.d); social.js INVITE (socInvite sits in a friend's inbox with inv:1 -> JOIN toast);
  lcodes.js loadout codes (DZ1-…); photo.js PHOTO MODE from the pause menu (G.state 'photo'). Tests: s_m6, s_batch1,
  mp_rejoin, mp_invite. The owner asked for all 60 ideas ("do it all"): batches 2-7 follow (fights, LAST TOKE, weapons,
  modes, progress, the rest).
- 1.2.84 TEST (batches 2+3): wallbang.js (bullets through thin boxes, WB_PEN per class), breakable.js (seeded wooden cover
  on every MP map, BRK; presence bk), movement.js PRONE/DIVE (bind prone = B), fieldup.js FIELD UPGRADES (T; class.fu;
  cover = a BRK 'shield', presence fc), tactical.js DECOY / MOTION SENSOR / TROPHY (new EQUIP), movers.js JUMP PADS +
  ZIPLINES (stashisle only). lasttoke2.js: armor plates (bind plate = 4, G.armor), cash + BUY STATIONS (G.menuOpen stops the
  pause-on-unlock), contracts (bounty/scavenger), the storm (host presence wx), supply drops (BR tier 3), RANKED LAST TOKE
  'rbr' (rankMatch uses placement). Tests: s_wallbang, s_breakable, s_prone, s_fieldup, s_tactical, s_movers, s_lasttoke2.
- 1.2.85 PUBLIC (batches 4-7a): weapons2.js (CROSSBOW, THE BONG launcher, throwing knife EQUIP.knife, WATCHER and HOTBOX
  STRIKE streaks, BLUEPRINTS); modes7.js KNIFE FIGHT / ESCORT THE PLUG ('X') / THE HEIST ('Y') / GROW WARS (+ online o*).
  progress2.js TROPHIES screen (TRO state; 49 achievements in PROG.cnt/PROG.ach with 'ach_*' banners, tracers PROG.trc,
  kill effects PROG.kfx, emotes on J with presence em, podium on results, prestige tokens shop, heatmaps PROG.heat);
  G.killSrc ('wall'/'knife'/'bolt'/'veh') is set around those damageEnemy calls. crewhouse.js CREW WARS; Season 3 HIGH TIMES
  (BP3_ITEMS generated in progress.js). events2.js: FROSTY NUGS winter event + EVENTS CALENDAR (click the event strip),
  LIVING MAPS weather (AMB; ambTick in updateFx), STASH HOUSE RADIO (S.radio, radioStep; music loop steps at radioStepLen).
  tools.js AIM TRAINER (range pause menu) + HUD EDITOR (S.hud). rules.js custom match RULES (cfg.rules -> M.feat; wraps
  equipClass). tourney.js THE CUP (TOUR in ashfall.tour.v1; cfg.names/cfg.tour). touch.js, lang.js (S.lang, a
  MutationObserver swaps exact strings), squadvox.js (wraps sqBotDown/sqBotUp/sqPlayerDown/damageEnemy), clipshare.js
  (.dzclip files + webm video), zspecial2.js (SCREAMER/SPITTER/BRUTE, zombies TRIALS, ZOMBIES CUSTOM GAME ZCUS: Z.custom
  never sets a best), growbreed.js (6 HYBRIDS, g.breed), map_new.js THE TRIM HOUSE + SKATE PARK (6v6).
  Files loaded after ui.js (touch, lang, squadvox, clipshare) must not be named as consts in window.__A (TDZ).
  Tests: s_weapons2, s_modes7, s_progress2, s_tools, s_batch7.
- 1.2.86 PUBLIC (batch 7b, the last of the 60): map_stashw.js WINTER STASH ISLAND (same id 'stashisle', getters on env/
  grass/name/place; batches swapped to snow after build; by date Dec-Feb or FROSTY NUGS; ISLE_W.force for tests).
  crewwalk.js the WALK-IN STASH HOUSE (hidden map 'crewhouse', run as mode 'range' with cfg.house; rangeStart/rangeTick/
  rangeHud/musWanted wrapped; USE spots: door, radio, arcade = aim trainer, crew wars board). map_bay.js + zmap_bay.js
  ZOMBIES CHAPTER 7 BAYVIEW (the finale; same plan as the two ships so doors/perks/windows match; boss THE CHAIRMAN; text
  cont 'THE END'). editor.js MAP EDITOR (CUSTOM > MAP EDITOR; ashfall.maps.v1, 5 slots, DZM1- codes, plays as hidden
  'edit_map', offline only). camp_story2.js CAMPAIGN CHAPTER 2 SECOND HARVEST (c2m1 trimhouse, c2m2 skatepark, c2m3
  bayview; new CCHARS 'driver'). campcoop.js CAMPAIGN CO-OP for 2 (P2P.aside('code','camp','cc'+code); host runs the
  mission, the friend draws proxies (e.ccProx, no entry so updateBots skips them), hits go as hs records, hunting proxies
  shoot the friend locally, the friend follows CAMP.i and the end). Fixed: camp escort tick ran past its last waypoint.
  window.__A is built in ui.js BEFORE later files wrap functions: export lazy lambdas (ccPlayL etc.), not the functions.
  Tests: s_batch7b, s_zbay, s_editor, s_camp (MISSION=c2m1/2/3), mp_campcoop.
- 1.2.225 TEST (owner: "Keep everything you have but related to weed ... make sure there's room for other maps for the future with Easter eggs" and "it can be silly ... but make sure everything in the Easter egg relates to it
  and builds onto a story for the future"): LULLABY LANE'S STORY IS A WEED STORY NOW, same ten chapters. LORE (for us; full version on top of hoodstory.js; it replaces the 1.2.224 one below): a growers' street with one sleepy strain, LULLABY; at 4:20 every
  afternoon twelve grown-ups sat in a circle on the green and the milkman of No. 7 brought green milk (warm milk, honey, one bud). GREENLINE bought the round and put its purple syrup in the bottles; then they walked to the circle asleep at 4:20 at
  night and passed round something that was not there. NAN of No. 3 (best grower) took her granddaughter Wren out through the drain and came back for the others. CHILD RULE: Wren never grows or uses weed; none in her room, den, tree house or No. 5's classroom.
  THE KIT: zquest.js (before hoodquest) = everything not tied to one map. NEW MAP WITH AN EASTER EGG: header of zquest.js, 3 steps (defineMap + ZMAP_LIST, ZMAPCFG[id].story, ZQUEST[id] = { build, chapter, tick, ... }). s_zquest plays a tiny two-chapter one on another map.
  STEPS CHANGED: empties are inside the houses, one per house, two possible spots each (HQ_EMPTY), a clean ring on the doorstep of the ones to look in; the pump spark plug sits in a jar of buds; the show home's real thing is a burnt joint in a saucer; the sleepwalkers' circle:
  an ember goes round (hqLap), stops at the gap = your seat, take it and pass it on, 4 times (hpass1-4); valves by the foil bottle tops under the wheels; seed in Nan's tin (two decoys); the plant wants another thing each round (hwat1 water, hwat2 grow lamp on its rail, hwat3 the
  gnome out of its light); one bud; warm milk: turn the flame up / down (events s0 / s1, HQ.heat), bud and honey go in while warm, it boils over when left on high. AFTER THE END: four joints on the milk float (hsmoke), then a porch light far away blinks the tune (hfar).
  LOOSE ENDS FOR LATER MAPS: nine hooks for nine delivery books at No. 7, the far light, Nan and Wren one street ahead, the seed line and the electric float; zmapStoryDone('lullaby') / flag hfar.
  Helpers for props: hdJar, hdBong, hdTray, hdDry, hdTent, hdBush, hdCushion (map_hood.js). Tests: s_zhood (all of it), s_zquest, mp_zcoop2 (circle and pan with a friend too).
- 1.2.224 TEST (owner: "scrap all the zombies maps and make a new one that's a neighborhood use extreme detail ... Easter egg/story, make it in depth and long"). ZOMBIES HAS ONE MAP NOW: LULLABY LANE ('lullaby', zombiesOnly, arena 56).
  THE OLD ONES: TERMINAL 9, THE MARY JANE, THE HIGH TIDE, THE HOTBOX (ENDLESS) deleted; THE WORKS, MAUI WOWIE, BLACKWELL, BAYVIEW stay in the code only as campaign maps (m9, m10, m12, c2m3), map_shipkit.js holds the materials they shared. Their wonder weapons
  live on: the box deals any of ZWW's on this map (zwwGive(map, key), Z.wwKey), the story gives THE LEAF BLOWER (zww_hood.js: blows the dead over, uses leaves). Old saves keep their trophies.
  FILES: map_hood.js (street, yards, drain, dairy, materials 'hd*'), map_hood_homes.js (houses 1-7 inside, cellars, layout, env), hoodstory.js (ZMAPCFG / chapters / texts / voice lines), hoodquest.js (the quest: HQ, hqAdd(id, at, {on, use, txt}) items, hqTick, boss). HD_Y 3.2 = street height,
  below it (y 0) the storm drain, a cellar, the watch room and THE DAIRY. hsAt(n, a, d, y) = a spot in house n (a across, d deep). Doors look like what they are (fallen tree, removal van, gates).
  THE STORY (OLD, replaced in 1.2.225): a drinks company tested its syrup on one quiet street, in the milk, at 4:20 every morning; the milkman of the last house delivered it; the ones who drank it walked to the green in their sleep
  and stood in a ring. No. 6 was never a home: people sat under it and watched. Wren, nine, of No. 3 poured hers in the flower bed and stayed awake to count them. The night the milk came purple a watcher took her out through the drain. She is alive: the drawing in the tree house at dawn is new
  and the paint is wet. TASTE RULE (owner): clues are ordinary things in the wrong place; no note, sign, label or voice explains; the four only guess, and are often wrong.
  CHAPTERS (flags): power, empties hbook, rabbit hr5, music box + porch tune hsong, show home + screens + four evenings hroutine, sleepwalkers ring hring, three valves hvalve, bell + THE MILKMAN blood, warm milk hcook (plant grows over 3 rounds), last round + dawn hdawn + drawing hend.
  Random per game (HQ.seed; window.HQ_SEED in tests; the host sends it in co-op): which bottles, rabbit spots, tune, valve pressures, evening order. hqLampPools = painted light pools; the blackout has exposure x0.66; hqDawnTick turns night to morning.
  TESTS: s_zhood (whole story by walking and pressing; SEED, SHOTS), _hoodreach, _hoodflow (one-way steps), _hoodclassic (story off), _hood (pictures, V=...), mp_zcoop2 (co-op story sync), s_zspawn, s_zspecial, s_zextras, s_zww (WW=keys). In picture tests use NOSCAN=1.
- 1.2.223 TEST (owner sent an architect's floor plan of a fast-food restaurant: "make this a map"). map_munch.js = MUNCHIES ('munchies', core, play 76 x 64 m, arena 44): the plan built
  17% larger, walls placed from plan pixels (mAx / mAz = building, mBx / mBz = porch). All 9 legend areas: entry plaza, drive-through lane, outdoor dining, porch, power bikes, digital
  ordering street, indoor dining, front counter, kitchen (+ freezer, restrooms, bike store, car park). Sites A = front counter, B = by the bikes. Its own canvas textures (mn*); the slanted lane's
  hedge (mnHedge) is the boundary and spawnOk keeps spawns inside it. NOT in MCV_CFG (mapcover) or MPD_CFG (mapdress): it is indoor and dressed by hand. qa_modes.js: MAP=<id> plays every
  mode on that map. TEST LESSON: NOW only advances in the rAF loop, so a script that steps tick(1/30) itself must also do NOW += 1/30; else flowField returns null and bots walk into walls.
  THE SECOND STORY (owner: "Find the plans and blue prints of the second story" -> none exists -> "then make your own"): map_munch_up.js (BEFORE map_munch in build.sh: defineMap uses MN_U / MN_T).
  MN_U 4.48 = upstairs, MN_T 8.16 = roof; everything is built at height 0 inside mnLift(y, fn) (= BUILD_YOFF), lampLight after it at the real height (GL.lamps keeps the raw y). mnSlabs / mnFloor
  cut the openings (MN_VOID over the ordering street, MN_SA dining stair, MN_SB back stair, MN_SD roof stairwell, MN_SKY skylight). Rooms: sky lounge, party room, arcade, rooftop farm, office,
  cure vault, crew hall, crew room, stock room; outside the terrace on the porch roof and the kitchen roof. Ways up: dining stair, back stair, garden stair; to the roof: stairwell, steel stair.
  hp 5 is in the lounge (y). New map options: navCeil (nav.js lvC / navGap: open air above each floor, bots do not step over a railing into a stairwell or through a floor), posts (botroles.js
  powerSpots: where overwatch bots stand; without it bots guarded the stock room), clean (gfxmat.js: no rust / moss decals). match.js sameFloor(a, b): S&D plant / defuse, CTF flags (they keep y) and the
  heist bag need the same floor. optdraw.js odLampTick: lamps on another floor count as farther away. A thin shadow sheet inside each slab stops the ragged sun line where walls meet the ceiling.
  Measuring balance: your idle player makes team 0 a man short, so run a map both ways round (swap layout.spawn). qa_modes.js picks modes with ONLY=, not MODES=.
  THE ZOMBIES STORY (owner: "Add in details that connect it with the zombies sorry", read as "story"): MUNCHIES is where THE LAST BUS from Bayview stopped (zmap_bay tape THE BUS STOP). Lore: forty HIGH TIDE
  passengers with purple pre-rolls; GREENLINE's free Calm syrup was in the Purple Haze shake; NELL the night cook took it off the menu, chained the first one (4:20) in the freezer and pulled the bus's spark plugs (the
  third good person after the chief and the purser); eleven people lived upstairs four nights until the green rain; RAKE (campaign chapter 2) got off at seat 1A and walked back to Bayview; the four left JAR NO. 1 in the
  cure vault and planted the cure strain. OWNER ON THE FIRST VERSION: "Make some of the things more subtle like the bulletin board. That's way too direct."
  So the lore above is for US: nothing in the map says it. No note explains, no sign names the infection or the cure, tapes are named TAPE 1-6 and only wonder aloud. Clues are ordinary things in the wrong place (a rota where only one name
  keeps coming in, spark plugs in the pickle jar, a frame hung face to the wall, a sheet over a machine with a light on under it). The office corkboard mnsCork holds one scrap per zombies chapter among the staff notes; the only link is GREENLINE's
  mark mnsMark (a thin line with a dot). Keep new story props this way. map_munch_story.js (after map_munch_up, before map_munch) = props + drawn sheets: mnsSheet lays papers out on ONE canvas per kind (mnsP paper 2048, mnsD see-through paint, mnsG lit), mnsPut(id, x,
  y, z, w, face, tilt) places one (3 draw calls for all; MNS.full is set when a sheet runs over). mnsKeep(fn) marks colliders b.keep: polish190b leaves them whole. munchstory.js (after animbody) = the tick: freezer knocks (within 11 m), the scarecrow
  turns only while you look away, six tapes with USE through zsDialog (ashfall.ztapes.munchies). Local only, no points. mnCurved (round booths) had no inside wall: fixed. STEP LESSON: gravity pulls you down before the step test, so at 30 fps the highest
  step you can walk up is ~0.32 m, not 0.35: keep floors at 0.28-0.3. Test s_munchstory (tapes, knocks, scarecrow, walk through the bus).
- 1.2.222 PUBLIC (owner said send it) (owner: "Fix the reload flaws", four found in close-up pictures of 1.2.221). hands.js: the support hand is ONE connected hand built twice with the same vertices (hndTwo: HND_WRAP on the
  gun, HND_GRAB closed; pistols HND_PWRAP); hndCurl(hand, 0..1) blends between them, anim221 closes it as the hand leaves u.handHome; drumArm uncurls first. The right hand got first finger joints.
  makeHandL(x, y, z, fwd, ext): ext = extra sleeve (0.45 m on guns, the cut end showed on the HELLFIRE). MAGNUM: new part 'crane' (guns_e.py; hinge pin, yoke, ejector rod), u.crane / u.cylP: cylinder and
  crane turn 1.82 rad round the hinge. Things mounted in front of the hinge on break-open guns (COACH bead, muzzle parts) tilt with the barrels (u.a2Bk). A2_HOLD = height of a held round over the hand.
  KESTREL: the magazine goes up and left in the hand (magDir.y > 0.5), its rear sight stands on the housing (it hung in the air). qa_guns "hits the dummy" fails at random spots, also on old builds
  (GUNS=<ids> to rerun). Never run 2 full qa_guns + a third browser at once: out of memory.
- 1.2.221 PUBLIC (owner said send it) (owner: "tidy up fix or add any missing animations for things"). GUN PARTS: hqlib.py Gun.movers() + table MOVERS split the bolt / carrier (part bcg), charging handle (ch), hammers
  (ham, ham2) and the AWM's bolt out of the body on 21 guns (partcheck: 0 loose); hqGun userData has ch, bcg, ham, ham2, handRide (the hand that rides a pump / break-open barrels), frontAt (the RPG's
  front sight stands on the tube; it stood on the rocket and hung in the air once fired). anim221.js (after solhq, before perf216; state A2, table A2_G per gun): bolts cycle per shot, hand works the
  bolt / rack / lever, empty reloads rack the gun, shell-by-shell trips with real shells, speedloader, 2 shells (COACH), grenades (THUMPER), rocket (HELLFIRE); the reload lifts and turns the gun so the
  magazine change is in view; a2Swap = the old gun goes down before the new one comes up; a held grenade lowers the gun. Hands without a gun: A2_ACT (plate, nug, brownie, joint, streak tablet, field,
  work = bomb keypad / cutters, nail, hands, grab, build, ladder, swim, zip, float, crawl) picked by a2Want or a2Do(k, sec); left hand = the right one mirrored (scale.x < 0). Hands on the wheel / bars
  (a2Drive). LAST TOKE crates open (a2CrateOpen: lid, glow, sinks away) also for bots and online. animbody.js (state AB): bots kneel to plant / defuse / revive, sit and steer in the cart / on the bike,
  climb, crawl when downed, float, heal, tuck legs in the air, swim. Tests: s_anim221 (PART=a guns, actions, bots; b LAST TOKE); film strips _anim.js (WHAT=guns|act|body|swap) + _animsheet.py.
  Hooks: A2_OFF, A2_FORCE = {k, t, d}, A2_GET, AB_OFF, AB_FORCE. The crossbow and THE BONG keep their own animations (bowbong.js).
- 1.2.220 PUBLIC (owner said send it) (owner sent a photo of an AK drum: "some of the drum magazines are not facing the correct direction make it like this"). RPK (hailstorm) and MAULER drums were turned
  sideways: hqlib.py drum_mag(g, m, R, zf, zb, cy) = one drum for both + att_drum, axis along the barrel, flat face at zf toward the muzzle, 4 ribs, hub, lever, clip plate; without HQ2 a
  light version (~1.2-1.5k tris). hqadd.py takes gid:part (hailstorm:mag) to replace only that part in hqdata.js. attach.js drumArm(g, u): sleeves swing out (and the left hand up to 5 cm
  forward) so arms clear a drum; original geometry kept in DRUM_ARM (WeakMap). HORNET (mag in the grip) + drum = a 1.55x long mag (it showed nothing before).
  _gripcheck.js: ATT=slot:id works now, FRONT=1, HANDS=1.
- 1.2.219 PUBLIC (owner said send it) (owner: "make sure every grip is attached and nothing is facing through anything ... some of the rear grips on the shotguns a little off"). All 34 guns looked at
  from 6 sides with test/_gripcheck.js (GUNS=a,b,c TAG= SHOTS=dir -> gc_<tag>_<gun>.jpg; run at most 3 at once). hqparts.py: grip_loft params up (starts inside the receiver),
  flare (height, width+, front+, back+), ytop as a function of z (under(...) = the receiver's sloped underside); a2_grip(top=), zloft with monotone curves between keys and
  cap=(y, z, material) = flush grip cap, strap(g, m, g._at, z0, z1, ...) = metal tang following the wood, wood_checker = diamond checkering (all grooves of one direction
  in ONE cutter; one modifier per groove made the solver delete the whole stock). hqlib.py: save2 prints ERR PART SHRANK when a cut eats a piece, split_smears stops baked
  shade smearing over long triangles, place_marks looks every 1.4 mm (no stamp over a pin). Per gun: breacher / rampart / coach / mauler / wraith / longhorn stock joints,
  tangs, guards; anvil / titan / wasp / hornet / thumper / magnum / hawkeye / vanguard / arbiter / sentinel / gale / bulwark / sidearm fixes. gunhq2.js: gun wood no longer
  uses VM.wood's crate-planks map (its black board gaps looked like cracks); gw.a = 80/255 marks upright grain (wooden pistol grips; o['grain'] = 1 in Blender). hqdata.js (guns in
  other soldiers' hands) is unchanged: the light exports of today's scripts are 3-8x heavier. partcheck: 0 loose.
- 1.2.218 PUBLIC (owner said send it) (owner: "Fix the small flaws", "then add or fix gun models"). SOLDIERS: outfit.py gloves = slimmer wrist inside a camo cloth cuff that hangs on the
  'elbow' bone, bake.py no white specks (sleeve and webbing texels kept apart), hood clear of the skull; solhq.js hqsGlasses = 4 real glasses (curved lenses, frames, arms);
  EDIT SOLDIER button sits above the head. LOBBY BUG (was live in 1.2.217): optdraw / optmore skipped the animation of lobby soldiers (arms hanging, gun floating): the
  far / off-screen skip needs e.group.parent === scene. GUNS: hq/guns_f.py = CROSSBOW (compound bow twice: parts bowc drawn / bowd let go; cams, string, latch, bolt = part
  'rocket') and THE BONG (glass beaker, water, percolator, bowl, gas bottle with hemp cord, shell = 'rocket'); helpers yprism / sweep / ribbon / lathe_loop. HQ2=1 -> out2 ->
  hqpack2.py; without HQ2 a thinned light version -> hq/out -> hq/hqadd.py <ids> puts it into hqdata.js (guns in other soldiers' hands). bowbong.js (before solhq) = their
  materials in VM (bglass / gglass / bwater / bshell / bud / ember / cord / string / carbon / vane), leaf print, string pull in the reload, real bolt / shell in flight, no muzzle flash
  for the bolt. window.BB_GET. RAIL BUG: Gun.rail(z0, z1) given front to back made a flat rail without teeth on 6 guns (ANVIL, SPECTRE, HAWKEYE, WRAITH, RAMPART, MAULER):
  it swaps them now. attach.js: rear iron moves up to where the gun is tall enough (KESTREL's floated), tall shotgun beads stand on a clamped ramp, the MAULER aims
  2.4 cm higher with a rear ring. Tests s_bowbong (fixed 60 fps: fly, hit, stick, burst, bow states); pictures _bbfp.js (first person, GUNS MAP), _botgun.js (in a soldier's
  hands), _wrist.js. s_ads needs GUNS=[[id, optic]..]. s_weapons2 runs in real time: here its bolt / knife often have not landed yet (same on the old build).
- 1.2.217 PUBLIC (owner said send it) (owner: "then make new models for the people"): NEW SOLDIERS. hq/people/*.py (bpy venv) make them: human.py = MakeHuman CC0 body (MH env =
  its data folder; clone makehumancommunity/makehuman again in a fresh container), cloth.py = shirt / trousers cut from the 'helper-tights' surface and dropped with the
  cloth solver, gear.py / outfit.py = plate carriers, pouches, helmets, boots, gloves + extras (hats, beards, masks, paint, scars fitted to the head), bake.py <key> = light
  mesh (rifleman 18k tris), 3 levels of detail sharing the vertices (pip meshoptimizer), 1024 px normal / detail / AO-roughness bake, bone weights (cloth weights travel
  through the simplifier as vertex groups; pads half on each bone of the joint), pack.py -> game/src/soldata.js (6 MB). OUT=<dir> for all; never have OUT set when running
  game/build.sh. solhq.js (after utilhq): HQS state, wraps buildSoldierTemplates / cloneSoldier / splApply / seatGun / animEnemy / animZombie / splPose / makeRagdoll /
  makeZombie; 4 new bones (hands, feet); right-handed hold (trigger = armL at -x); hqsPatch shader (camo laid from two sides, tangent normals, zombie skin); LOD at 7 / 20 m
  (hqsShow); hqsBack = how far the back gear reaches (packs sit on it); hqsLegs = your own body when looking down; head hit sphere 5-6 cm lower at the top.
  window.HQS_OFF (run.js HQSOFF=1) = the old soldiers. Tools: test/_people.js (studio pictures: WHAT=pose,face,hand,zomb), _hqperf.js (draws, triangles, pose time),
  _hqhit.js (do the hit boxes cover the body). Measured with 11 bots in view: 128 draws (was 149), same logic time. run.js default timeout is 150 s now (slow container).
- 1.2.216 PUBLIC (owner said send it) (owner: "then do the map details"): perf216.js (before warm214 in build.sh): living-map pieces (MPL fans, hangs, doors, react, flag poles, P86B
  extinguishers, P87B radios, soft-wall tiles) are drawn as InstancedMeshes grouped by shape + surface; the originals stay in the scene (layers off) and
  p216Sync copies moves / hides / breaks each frame; a piece whose material is swapped is drawn alone again. Not instanced: neon signs, light shafts, flag
  cloths. Spire (seeded): world pass 571 -> 301 draws, shadow 90 -> 99. The mplAdd wrapper also fixes shot cans that stood still when 4+ equal ones had been
  merged by optdraw. window.P216_OFF / P216_GET. s_boot: its screenshot now waits up to 120 s (the public build timed out at 30 s here too).
- 1.2.215 PUBLIC (owner said send it) (owner: "do way more" after the stutter fix). perf215.js (last in build.sh) cuts draw calls: measured with $S/_draws.js
  (renderBufferDirect hook per pass + scene.add creator stack; seeded Math.random, PO=1 = P215_OFF) on spire tdm high: shadow 234 -> 90,
  world 643 -> 571. P1 bots: only the SkinnedMesh 'skin' casts (p215BotShadows every 15 ticks, re-run when a bot's node count changes).
  P2 p215Merge(root): rigid meshes merged per material, plain untextured standard materials into a shared vertex-colour material (P215_VC);
  originals hidden (userData.p215h); run on e.splG / e.spl3K after every splApply. P3 BRK groups (not soft/shield/prop) merged; softwall
  panels: tiles castShadow off + one shadow-only mesh per panel (P215_SH colorWrite/depthWrite false), rebuilt after brkBreak/brkReset.
  P4 scenery meshes < 0.25 m radius stop casting. optshadow.js: osCharHalf() = 'character' shadow redraw every 2nd frame below ULTRA.
  audio2.js at()/outNode: NaN source or listener = silent (a NaN listener threw "AudioParam non-finite"). window.P215_OFF / P215_GET.
  Tests passed: s_boot s_weapons s_modes s_softwall s_breakable s_utility2 s_plus156 s_plus157; $S/_sol215.js soldier pictures on/off identical.
- 1.2.214 PUBLIC (owner said send it) (owner: "fix the extreme amounts of lag and stuttering it is unplayable"). Measured in this container (no real GPU: test
  scripts in $S: _prof.js CPU profile, _spikefn.js = every top-level function wrapped with a self timer, slow ticks listed; _comp.js /
  _wprobe2.js = gl.linkProgram counter = shaders built mid-match; _glcount.js GL calls per frame; _scn.js lights/meshes in a match).
  (1) BOT PATHFINDING hitches: bots chasing you built a new whole-map flow field each time the target moved 0.5 m, 2-3 in one tick
  (10-30 ms each): logic p95 43 -> 5 ms (instrumented). nav.js flowField(x, z, y, soft): soft calls (match.js bot walking) snap the
  target to a 1 m grid and build at most one new field a frame (FLOWB, was only on big maps); hard calls (horde plant etc.) unchanged.
  (2) SHADERS BUILT MID-MATCH (a freeze each on Windows/ANGLE): warm214.js (last in build.sh) w214Warm = effect pools (rubble, litter,
  shards, drops, prints), crater material, every utility model in the world AND in vmScene, glow/flame sprites, your guns moved into
  the world scene, then renderer.compile (hidden objects compile too). Runs after loadMap, after startMatch, and from a tick wrapper
  whenever the scene's LIGHT SET (w214Lights: counts by type) differs from the warm-up's (pools/lamps add lights in the first frames;
  the menu room MD.g with 12 lights was still visible at load: hidden during the compile and at startMatch). W214.late caps mid-match
  re-warms at 3. Mid-match compiles in a scripted fight 15 -> 3. window.W214_OFF / W214_GET. utilhq: hands for held items built once
  and cloned (makeHandR/L took 7 ms a pull). (3) S&D: adding the bomb light mid-match rebuilt every shader: MQ.bombL goes in at
  startMatch when M.mode === 'snd' (mqBombLight). (4) gunlight.js: the reflection capture drew the whole map 6 times in one frame every
  few seconds while moving: now one cube face a frame (gltCapStep, far 45 m), blur on its own frame; AUTO = live only on ULTRA/ULTRA+.
  (5) p169c hcStreak read the radar's box every frame (forced layout): once a second.
- 1.2.213 PUBLIC (owner said send it) (owner: "do all" = 6 utility follow-ups). utilhq.js: (1) own hand moves: UT.lhKind 'press' (decoy / sensor: thumb on the LED
  button, chirp, light on), 'twist' (trophy: left hand turns UT.head half round 0.26-0.5, utRel() = 0.5), semtex = pin + red blink + beeps
  (UT.blink, UT.armed), knife spun twice in the fingers then a pinch grip (UT.base); UT_HOLD gy/gz move the whole hold (trophy lower).
  (2) quick tap: throwGrenade wrapper sets UT.quick / UT.forceK when the pull had not finished; utHeldTick plays it at x3.2 then swings.
  (3) bots: botThrowNade / p75BotSmoke wrappers take the new grenade out of grenadesInFlight and start e.utW (utBotStart: model on
  rig.elR at -SR.L2); utBotTick (updateGrenades wrapper) pulls the pin at 0.3 (ping via at()), pin drops 0.25 s later, releases the real
  grenade at 0.66 from the hand; killed / downed while the pin is out = utBotEnd(e, true) drops it LIVE at their feet. utBotPose (animEnemy
  wrapper, after srSeat): gun lowered, srIK both hands (chest, left hand to the top then out, right arm back, throw). Online: p75Pres /
  p75Read wrappers, x5.ut = [held kind+1, seq, kind, x, y, z, vx, vy, vz] (UT_KL); utNetRead starts the wind-up on R.bot while held and on a
  new seq spawns UT.vis (utVisAdd/utVisTick: looks only, boom = sfx + explosionFx; damage still comes from hit records). Before this, other
  players' grenades were not drawn online at all. (4) THROW BACK: utTbFind = a bot's frag/stun at rest within 1.9 m with fuse > 0.45; USE
  (kb('use') / pad.use, edge) -> utThrowBack (nadeLaunch velocity, g.by removed, p75tb so bots do not throw it again, +25). (5) the pulled
  pin drops by your feet (utPinDrop, utBit life 20; spoons 25; max 24 bits). (6) utCookTick: frag cooking ticks every second, every 0.25 s in
  the last second, rumble grows. Test s_utility2 (ALL OK); pictures $S/_botw.js (bot wind-up, TIMES), $S/_pin2.js (KINDS).
- 1.2.212 PUBLIC (owner said send it) (owner: "do the pin animation"). utilhq.js utHeldTick/utHeldBuild/utLeftTick: the held item is rebuilt each hold (pin in place);
  UT.pullT = seconds since it came up (window.UT_T overrides for pictures). A makeHandL (scale 0.75, rotation 0.9/-0.9/0 so the sleeve leaves
  bottom-left) reaches the ring 0-0.2 s (UT_FINGER = finger tip offset), hooks, at 0.26 L.attach(pin) + ping (tone/burst), pulls to 0.42, drops
  away with the pin to 0.75. Molotov (no pin): the hand holds a lighter (box + wheel + flame), flicks at 0.26, the rag flame UT.ragFlame at 0.34.
  Release = UT.thr throw swing 0.16 s (forward, up, wrist roll) then hidden. Pictures: $S/_pin.js (KINDS, TIMES, SHOTS -> pin_<kind>_<t>.png).
- 1.2.211 PUBLIC (owner said send it) (owner: "send it then do the same to the utility as well" = one-to-one models for the equipment). hq/utility.py (bpy venv, HQ2=1
  $S/runhq.sh hq/utility.py [fn,...]; then hqpack2.py) builds u_frag (M67 63.5 mm egg, band, label ring = anch label [y0,y1,r]), u_stun (M84 hex tube,
  24 ports, 2 pins), u_m18 (63.5 x 114 mm can; hotbox / skunk / healsmoke / puppet use it with their own top/band/label colours), u_semtex, u_decoy,
  u_sensor, u_trophy (part 'head' pivot y 0.296 turns), u_knife (229 mm, paracord), u_molotov (glass / fuel / rag / label). fuze() = body + part
  'spoon' + part 'pin'. partcheck: 0 loose parts on all 9. game/src/utilhq.js (last in build.sh): UT_MODEL / UT_LOOK / UT_BASE, labels drawn on a
  canvas (utLabelTex, u from atan2), colours convertSRGBToLinear, paint not gv2-patched (moire). updateGrenades wrapper swaps every new grenadesInFlight
  mesh (utSwap: pin hidden, spoon flies utSpoonFly, molotov flame); utRest lays a slow grenade on its side (offset applied in WORLD space; trophy /
  sensor stand). tacMesh wrapper = decoy / sensor / trophy models, tacTick turns the trophy head only. utHeldTick (animateViewmodel wrapper): while
  G.nadeHold the item (pin out) sits in front of a small makeHandR in vmCamera (UT_HOLD per kind). window.UT_GET / UT_MAKE. Tests s_utility (ALL OK),
  pictures test/_utstudio.js (KINDS, SHOTS, TAG).
- 1.2.210 PUBLIC (owner said send it) (owner: "make sure all the guns parts are fully attached and real"). hq/seat.py splits every exported part/material into islands
  (shared vertex positions) and joins two when their surfaces cross (BVH overlap), a vertex is within TOL 0.4 mm of the other or inside it;
  the biggest group is the gun. seat(data) moves each loose group with a gap <= SNAP 1.6 mm straight along one axis onto it (+0.3 mm bite);
  groups centred on x 0 only move in y/z (sights stay on the bore). hqlib.save2 runs it on every HQ2 export (SEAT=0 env = off; the import
  needs out2's folder on sys.path). hq/partcheck.py (bpy venv: . /opt/bpyenv/.venv/bin/activate; python hq/partcheck.py [ids]; ATT=1 adds
  attachments, SEAT=1 seats out2 in place, JSON=file) lists loose groups by gap: was 244, now 0 on all 32 guns and all attachments. Fixed in
  source: AR front post into its tower (frontPostZ -0.346 / gale -0.479), buis(fy=) front base down to its rail + post on it, m32 buis fy,
  scarh buis zf -0.323, rem700 + asval rail bases, m82 rear sight on the rail, m249 / m240 pins, feed tray, belts, titan handle + bipod
  block, AUG foregrip grooves (a through-cut sliced it), p90 round rows 6.2 mm + tip x, aa12 / benelli sight bases, a2_carry screws
  (z1-0.008: one sat in the window hole), MP5 trigger pins x 0.0147, M110 swivel loop, scope covers on a hinge block from the tube, eyecup
  ribs on the cup, holo ring on the glass, drum winding key + back plate, RPG swivels (band + sling slot). hqdetail passes off: talon
  __none19, viper/whisper __none20, warden __none21. attach.js sightInfo keeps tops (gun top near x 0 every 5 mm) + topAt(z, w): the
  drawn rifle rear sight, front post and pistol notch/post stand on it (the M249 rear sight floated over its cover; the revolver notch
  over the top strap); rifle rear sight z = the gun's own rear sight (si.rearZ) when it is >= 0.1 m behind the front (AUG: it was pushed
  behind the rail by the 0.2 m rule). Pictures: _gunstudio.js; partcheck does not see the game's drawn sights - look at close pictures.
- 1.2.209 PUBLIC (owner said send it): the last 8 guns one to one (all 32 are refitted now). VANGUARD = SCAR-H (guns_b scarh, reftrace of File:FN_SCAR-L_noBG.png, 889 mm,
  muzzle -0.582 for the photo; the 16 in H barrel runs on to -0.62). SENTINEL = M110 (guns_b m110: our M4-fitted AR lower/upper in tan + URX quad rail
  with oval holes and ladder covers to -0.429, gas block, suppressor collar, 20 in bull barrel, flash hider to -0.698, A2 stock with QD cup, SR-25
  20-round mag; File:M110_ECP_Left.jpg is shot from in front, so specs win where it disagrees: refgrid on a levelled copy (FLIP, ROT 2.4, bipod
  painted out)). ARBITER = Mk14 EBR (guns_b mk14, File:Mk14_EBR.png FLIP CROP=22,0,988,346 THR=0 = mask is the crop, 1000 mm, photo y - 0.068 = game y):
  silver 'grey' chassis + black M14 action, slots, rails, gas cylinder + lock, slotted suppressor, M14 guard, a2_grip(dz 0.042, dy -0.016) so hand_r
  is [0,-0.1,0.1], twin-tube stock + cheek riser + skeleton butt. WASP = MAC-10, BULWARK = UMP45 (450 mm folded: muzzle -0.3, stock to 0.36), HORNET =
  MP7A1 (stock in, muzzle -0.216) from published sizes (Commons answered 429 to searches): the old MAC-10 and MP7 had the trigger guard BEHIND the grip.
  THUMPER = M32A1 (barrel axis 0.026, cylinder axis -0.012, cyl part fluted with rounds), HELLFIRE = RPG-7V (File:RPG-7_detached.jpg + specs: 950 mm tube
  from muzzle -0.16 back to the venturi bell at 0.797, behind the shoulder; sights on the left at x -0.022; rocket part = PG-7V to -0.57).
  hqdetail passes off: __none12..18 (vanguard, arbiter, wasp, bulwark, hornet, thumper, hellfire); sentinel dropped from the _ar line.
  hq/refhand.py = a hand grid on photos with busy backgrounds (used for the Python in 1.2.208).
- 1.2.208 PUBLIC (owner said send it): pistols one to one. SIDEARM = Glock 17 Gen 4 (guns_a glock, traced with reftrace from File:Glock_17_(transparent_background).jpg FLIP=1
  CROP=570,170,1465,790, 202 mm, muzzle -0.146; trace y + DY 0.012 = game y; was 23 mm too tall): frame prof from the trace with the guard hole cut,
  grip_trace (19 deg, finger grooves), slide with top chamfer cuts + 9 serrations, irons, mag body inside the grip (keep it inside the grip_trace
  shell or it shows through). STINGER = glock(auto) with a raked 33-round mag. MAGNUM = Colt Python (guns_e python357, File:Colt_Python1.JPG read
  off a hand grid: hq has no mask for busy backgrounds -> hq/refhand.py; 4 in frame + the 6 in barrel, muzzle -0.2208): cylinder part pivot
  (-0.01,0.003,-0.049) with flutes/chambers/rounds, recoil shield disc, vent rib, shroud, wood grip_trace. DEADEYE = Desert Eagle Mark XIX from specs
  (273 x 159 mm, muzzle -0.19). guns_e honours EONLY=python357,deagle. hqdetail magnum/deadeye passes off (__none10/11; the magnum one still cut
  notches into the new rib). _gunstudio.js frames by the meshes' own boxes (hidden hand children no longer count) and fits short guns.
- 1.2.207 PUBLIC (owner said send it): WRAITH = Remington 700 (guns_d rem700, from specs 1006 mm, muzzle -0.68, butt 0.326): tan zloft H-S stock (grip bottom -0.1), round
  action + bolt part pivot (0,BORE,0.03), one-piece rail, buis; g.mark_ok = {'metal','steel','grey'} (hqlib find() honours it) keeps stamps off the stock.
  RAMPART = Benelli M4 (guns_d benelli, specs): railed receiver, twin pistons, knurled cap, polymer forend, trigger housing to z 0.1 so the grip_loft
  rubber grip joins it, telescoping stock, ghost rings. COACH = side-by-side (guns_d coach): barrels part 'brk' pivot (0,-0.016,-0.11), hammers, top
  tang, zloft walnut. MAULER = AA-12 (guns_d aa12, File:AA-12.jpg proportions, muzzle -0.62, butt 0.37): boxy body + vent slats, rails, 20-round drum
  part 'mag' pivot (0,-0.034,-0.088). hqdetail wraith/rampart/coach/mauler passes off (__none6-9). The AA-12 iron view looks along the long top rail
  (ironEye uses sightInfo.E from the posts, not anch sightY) - same as the real gun.
- 1.2.206 PUBLIC (owner said send it): HAWKEYE = AWM .338 (guns_d awm, from specs 1230 mm + File:AWM-338-white.jpg for detail; muzzle -0.803): od chassis with thumbhole, round action,
  rail + skeleton riser, fluted barrel, 3-port brake, folding butt + spacers + ribbed pad, monopod, 5-round mag. LONGHORN = Marlin 336-type lever action
  (guns_d marlin, File:Marlin_336W.png ROT=7.4, 1023 mm across the photo, photo y - 0.046 = game y, muzzle -0.6): NEW hqparts.zloft(g, m, [(z, ytop,
  ybot, width)...], round0, round1, taper) = rounded wood stocks / forends lofted along z (superellipse slices, evenly spaced by arc length; a kinked
  taper or uneven slices gave shading creases). Lever part pivot (0,-0.044,-0.038) with filleted trigger + finger loops cut out, port + bolt,
  loading gate, hammer, upper tang, tube + plug, barrel band, forend cap + swivels, buckhorn + hooded front (irons). BREACHER = 870 Wingmaster
  (guns_d rem870, File:Remington_870_Wmaster.jpg ROT=-0.8, 1050 mm across, photo y - 0.0805 = game y, muzzle -0.684): zloft stock + pump forend with
  18 grooves, port + bolt, loading port, guard, cross-bolt safety, knurled cap, barrel ring, vented pad. hqdetail longhorn/breacher passes are off
  (__none4/__none5). Dark stripes along the wood are the scanned grain texture, not geometry.
- 1.2.205 PUBLIC (owner said send it): ANVIL = M249 (guns_c m249; File:FN_Minimi_7.62_Fixed_Stock.jpg FLIP=1 ROT=-10.8, 1041 mm, muzzle -0.66, photo grid y + 0.052 = game y;
  angled photo, so shapes are read off refgrid by hand, not reftrace). TITAN = M240B (guns_c m240; File:M240B_Medium_Machine_Gun_(7414626696).jpg ROT=-13.6;
  the photo has a margin, so values are photo-grid numbers mapped by Z()/Y() in the function, x 1.1216). Both: soft 100-round pack (mag part) left of
  the feed tray with the belt, folded bipod, folded carry handle (a raised handle blocks the sights). saw() is no longer used; hqdetail _saw is off.
  SPECTRE = AS Val (guns_b asval; File:AS_Val_(541-03)_noBG.png ATHR=100, 875 mm, muzzle -0.52, grid y = game y): traced grip (grip_trace), mag,
  skeleton stock with its two holes; hqdetail _val is off (it cut vents into the old can). $S/tools/simp.py <reftrace output> <eps> simplifies
  reftrace's point lists (closed-loop RDP). AWM (hawkeye) is rebuilt in guns_d (thumbhole stock etc.) but not packed yet.
- 1.2.204 PUBLIC (owner said send it) (owner: "do everything don't ask finish everything"): one-to-one refits continue. hqparts.py grip_trace(g, m, pts, O, ang, L, width, ytop, ...) =
  grip_loft from a traced closed grip outline (front/back strap found along lines across the rake axis); a2_grip(g, m, dz, dy) can now be moved.
  VIPER/WHISPER = MP5A3 / SD3 (guns_c mp5, File:MP5side.png FLIP=1 CROP=30,20,1250,715 THR=300, 490 mm, muzzle -0.375): cocking tube + slot, claw
  recesses, drum rear sight, hooded post, grooved handguard, 3-lug collar, collapsing stock, traced curved mag. TALON = AUG A3 (guns_b aug,
  File:Steyr_AUG_5,56_mm_noBG.png FLIP=1 ERASE=0,0,1920,478, 790 mm, muzzle -0.515): od stock, traced grip + guard loop, folding foregrip, prong
  hider, clear mag with 30 staggered rounds. WARDEN = M82A1 (guns_d m82, File:Barrett_M82.jpg no FLIP, 1448 mm, muzzle -0.97; was 0.76 m): two rows
  of lightening holes, rail, A2-type grip (a2_grip dz 0.0905 dy -0.0377), skeleton butt with hand-cut windows (the photo's shadow fills them),
  fluted barrel, two-chamber brake, bipod rail (legs left off), 10-round mag; anchors hand_r [0,-0.085,0.135] stockZ 0.22.
- 1.2.203 PUBLIC (owner said send it): KESTREL = FN P90 traced from a Commons side-on photo ($S/ref/kestrel_dl.png, FLIP=1, 500 mm, muzzle z -0.26; refcmp overlay
  almost all grey). guns_c.p90: shell prof with the traced holes cut (fhole / thole), wider stock section, receiver band, barrel housing,
  ring-sight arch (optic trace + holes) with a sight body + glass, side rails, slotted flash hider (solid lathe + slots + bore: a closed-loop
  lathe with cap=False is not manifold and an EXACT boolean empties it), clear mag z -0.17..0.068 with 2 x 25 rounds across. hand_r moved to the
  column between the holes [0,-0.05,-0.062], hand_l on the front hook, railY 0.1088 (top of the sight). Its hqdetail block was removed.
  guns_c.py honours ONLY now (function names, e.g. p90).
- 1.2.202 PUBLIC (owner said send it) (owner: "the handle on the back next to the trigger doesn't look right"): the AR grip was a flat 26 mm plank traced from a 501 px photo.
  hqparts.py grip_loft(g, m, O, ang, L, depth(u), front(u), width(u), ytop, checker, cavity) = a pistol grip lofted from rounded superellipse
  slices along its rake axis (front(u) bumps the front strap only; depth(u) is the back strap from the axis; slices clamped flat at ytop;
  diamond checker pressed into the side panels; hollow bottom). a2_grip (25 deg, 29 mm, finger swell at u 0.047) replaces the prof grip in
  ar_lower (HQ2): marc, striker, gale, sentinel. _gunstudio.js GRIP=1 adds close grip views (gs_<tag>_<gun>_grip/grip2). Reuse grip_loft for other grips.
- 1.2.201 PUBLIC (owner said send it): AR family from the M4A1 fit (guns_a.py m4_body(g, muzzle, lug, carry, hg_end, stock); mk18 + m16a4 moved there from guns_b).
  STRIKER = Mk18 Mod 0 (10.3 in: muzzle -0.380, len 0.435, same carbine gas/front sight) with an A2 CARRY HANDLE (hqparts a2_carry) in its own
  part 'carry': armory hqGun userData.carry, attach.js shows it only with rifle irons, ironEye returns anch carryEye (0.077) and skips the drawn
  rear/front sights; coEyeFor uses sightInfo.E. The handle bar stays under the sight line (bar top eye - 0.0065; the eye is ~25 cm behind the
  tower, so the rear is two ears + a thin ring, not a solid tower). File:CQBR-alone.png is squashed (low res), so the CQBR follows real specs.
  GALE = M16A4 (20 in: muzzle -0.627, len 0.682, hg_end -0.463 rifle gas, frontPostZ -0.493, A2 stock to 0.3215 = 1003 mm). s_ads.js now
  uses GS_EV startMatch and waits for the loading screen. upload.wikimedia.org answered 429 to everything from this container for hours.
- 1.2.200 PUBLIC (owner said send it) (owner: "do it with all guns ... every detail ... the rear grip is the same"). KV-47 = milled AK-47 type II traced from
  File:AK-47_type_II_noBG.png (FLIP=1 ATHR=250, 870 mm, muzzle z -0.545 - was 0.615 -, railY 0.047): exact grip, lightening cuts, rivets, leaf
  sight, gas tube vents, cleaning rod, butt trap. HAILSTORM = RPK from File:7.62mm_light_machine_gun_RPK.png (FLIP=1 ROT=-10.4 ATHR=200
  ERASE=1095,300,1230,687 = the bipod, 1040 mm, len 0.734): club-foot stock, ribbed cover, left-only trunnion plates, folded bipod; keeps a
  real-size 75-round drum (armory says 75). New tools (env FLIP/ROT/CROP/ERASE/ATHR on all): hq/refgrid.py <photo> <mm> <muzzle z> <out> [z0,z1]
  (game-coordinate grid on the photo, GP px/mm), hq/refruns.py (mask y runs per z), hq/reftrace.py name:z0,z1,y0,y1[:eps] (cv2 outline -> (z,y)
  list; pip opencv-python-headless). Pick the muzzle z so the photo's grip lands on ours (keeps hand_r). hqparts rib_between (ribs along a curved
  mag). Commons downloads fail often (429): retry with long sleeps. Next guns in the same way.
- 1.2.199 PUBLIC (owner said send it) (owner: "look at real gun schematics and model it one to one"). hq/refcmp.py <gun id|json> <photo> <real length mm> <out.png>:
  lays the HQ2 side silhouette (hq/out2, /16000 = metres) over a side-on photo scaled to the real length, lined up at the muzzle (red photo only,
  cyan ours only, grey both) and prints top/bottom edge differences every 25 mm. Commons API rate-limits this address (429 / search busy);
  upload.wikimedia.org works when you compute the path (md5 of the file name: /wikipedia/commons/a/ab/Name). M4A1 (marc) fitted to
  File:M4A1_ACOG.jpg (US Army, public domain): barrel +22 mm (muzzle -0.487, len 0.542), A-frame front sight 8 mm back (post z -0.36),
  stock 10 mm longer and deeper, A2 grip raked (hqparts ar_lower: z += (-y - 0.03) * 0.26 in HQ2; hand_r z 0.058 on marc/gale/striker/
  sentinel), USGI magazine bodies 128 / 97 mm (stanag L) with less curve; side ribs only within the body. Now 838 mm = the real M4A1.
  Our sizes vs real (before): M249 -15%, M240B -21%, M82 -25%, MP7 -35%, Mk14 +12%, P90 +12%, Glock +15%, AK +9% (scratchpad dims2.py idea:
  bounding box of out2 parts at their pivots).
- 1.2.198 PUBLIC (owner said send it) (G5 + G8 of the owner's "do all"): optics.js (after gunmarks): optPatchLens patches VM.lens (an armoryMats wrapper) before
  tonemapping_fragment (r128 has NO output_fragment chunk): dark tinted glass (color 0x1a2a30), fresnel opacity + purple/green multicoat; head-on
  stays near-clear. atts.py scope() HQ2: thick flared rubber eyecup with ribs + flip-open covers hinged to the sides (objective left, eyepiece right).
  hands.js (last): makeHandR / makeHandL / pistolLeftHand replaced with the same placements: HB() = hndRound rounded boxes (exact normals) and
  long thin boxes split into 3 tapered finger joints; knuckle pads + velcro cuff in VM.glovePad (colour = glove x 0.55: VM colours are LINEAR);
  fabric weave chained onto VM.glove's existing onBeforeCompile (pbr fresnel rim). window.OPT_OFF / HND_OFF. Pictures: test/_optshot.js
  (ATTS, OPTOFF=1 = before), _gunstudio.js HANDS=1 keeps the gloves.
- 1.2.197 PUBLIC (owner said send it) (G3 of the owner's "do all"): GUN MARKINGS. hqlib.py place_marks (in save2) finds flat spots per gun in game coords with BVH rays
  from each side (15 x 9 sample grid within 0.7 mm, facing out, allowed materials, no other part in front): stamp (left), stampR, sel (metal, over
  the grip), serial (metal), mag (mag part), brl (steel/metal near the muzzle); exported as marks [kind, x, y, z, side, w, h, part] -> HQ2_INDEX mk.
  gunmarks.js (last in build.sh) wraps hqGun: gmkCanvas draws the text (ASHFALL ARMS + leaf, name + calibre from def.desc via gmkCal, STASH VALLEY
  WORKS / BATCH 420, SAFE/SEMI/AUTO white paint only for ar/smg/lmg/mr, SN AF<hash>, n RD + ticks), gmkGeo copies the part's facing triangles in the box
  as a decal mesh (uv by side, 4 px clear canvas border + clamp), added under '<part>_mesh' (moves with the mag). Materials transparent (camo skips them).
  window.GMK_OFF / GMK_GET. A real UV unwrap + baked atlas was not done: the per-vertex bake + triplanar scans already cover that look. Pictures:
  _gunstudio.js LEFT=1 (left side + left close views).
- 1.2.196 PUBLIC (owner said send it) (owner: "do all" of the 8 gun ideas: weighted normals, world lighting, baked maps + engravings, rounder shapes, optics, hands,
  photo-traced outlines (Wikimedia Commons allowed in the ashfall environment), Poly Haven guns). hqlib.py corner_normals = WEIGHTED NORMALS (faces
  >= WN_KEEP 0.45 of the biggest face at a corner decide it; WN=0 env = old). gunlight.js (after gunhq2): vmSun from the real sun in camera space,
  gltShade ray toward the sun over wallMeshes (invisible ray-chunk meshes count) 5/s -> sun x0.12 in shade, GL.indoor / GL.night scale vmHemi,
  hemi colours copied; 'live' = a 96 px CubeCamera capture at the eye -> PMREM -> vmScene.environment (spawn, moved 5 m, >= 4 s apart; loadMap
  resets). S.gunLight auto/live/basic/off (auto = basic on low presets). window.GLT_GET. Pictures test/_gunlight.js (GLON, MAP, TAG, SHOTS).
- 1.2.195 PUBLIC (owner said send it) (owner: "use more resources on the internet to make it even better"): gunscan.js (before gunhq2 in build.sh) embeds two
  512 px JPGs made by hq/gunscan.py from Poly Haven CC0 scans (hq/gunscan_w.jpg = Rosewood Veneer1 colour; gunscan_d.jpg = R rosewood
  height, G Green Metal Rust roughness (scratches/rubs), B Leather White height (polymer grain)). gunhq2.js GV2_SCAN per kind runs after
  GV2_SURF: triplanar in object space (vGn), tiles ~15 cm metal / 30 cm poly / 60 cm wood; wood keeps the material's own tint. GV2.scan
  uniform (0 until the images decode; window.GSCAN_OFF), window.GV2_GET. _gunstudio.js SCAN=0 = before pictures. Poly Haven also has
  two CC0 photoreal gun models (bolt_action_rifle_7_62, service_pistol) + stick_grenade / ammo_box: offered, not used yet.
- 1.2.194 PUBLIC (owner said send it) (owner: "use whatever you can to make the gun models as real as possible and extremely detailed"). BLENDER RUNS HERE NOW (headless pip bpy 5.0
  in a Python 3.11 venv: /opt/bpyenv/.venv; HOME=/opt/hqhome with Documents/ashfall/hq linked to the repo's hq/; a fresh container must set this up again with
  uv). HQ2=1 builds the high-detail versions: hqlib.py qseg/qbs (more segments), fillet/spline, g.cutting()/g.cut/g.slots (EXACT boolean cuts; cutters are
  'cut__' parts, never exported), rail2 (real picatinny teeth, side 2 = under), g.bore + autobore (drills every muzzle on the bore line), socket screws;
  hqparts.py HQ2 branches (AR lower/upper, grips, magwell, birdcage slots, M-LOK cuts, stanag top round); hqdetail.py DETAIL[gun id](g) runs in save()
  for the rest (g.find(mat, point) picks the piece to cut; round_z/round_x cartridges, mag_top, flutes, holes_ring, pins, screws). save2 exports hq/out2/<id>.json
  (gitignored) with per-vertex gw = [occlusion, convex, concave, 0]; hq/hqpack2.py packs them into game/src/hqdata2.js (HQ2_INDEX + one gzip base64 blob,
  ~5.3 MB js, 525k tris for 32 guns + attachments). gunhq2.js (last in build.sh) decodes it at boot (DecompressionStream), hq2For(id) gives geometries;
  armory.js hqPart/hqGun/hasHQ and attach.js hqAtt use them when present (else the old HQDATA). Materials: metal/steel use VM.metalStd/steelStd (pbr.js
  setGunShader skips userData.gv2), gv2Patch adds edge wear (screen-space curvature x baked convexity), cavity dirt, AO and procedural grain per kind (GV2 uniforms
  wear/dirt/on); camos patched as 'camo'. Bots keep the old light meshes (HQ2.lod while botGunVisual builds). window.HQ2_OFF (run.js HQ2OFF=1) = old guns.
  Rebuild: HQ2=1 run each hq/guns_*.py + atts.py through the bpy venv, then python3 hq/hqpack2.py. Pictures: test/_gunstudio.js (GUNS, TAG, CAMO, FP=1; views
  side/close/front/rear). three defines r1 as a macro: never name GLSL locals r1/r2.
- 1.2.192 + 1.2.193 PUBLIC (owner said send it) (1.2.193 = the final tune; owner: "go through every map, more than enough cover, more indoors than outdoors, a lot of maps are too open, hallways / lanes for
  natural gun fighting"). mapcover.js (before mapdress in build.sh; wraps the raw build of the 20 rotation maps in MCV_CFG, so mapdress dresses the new
  walls too). 0.5 m raster of the boxes (heights from each cell's floor; huge walkable blocks 2.6-5.2 m high, area > 400 = ground: metro's streets),
  mean 8-ray sightline per 2 m spot; greedy from the most open spot: HALL (roofed 3.2 m corridor along the long view, doorway + window each side),
  ROOM (6.6 / 5.2 m, two doors two windows), WALL (2.8 m with a window, across the view), then COVERED LANES (roof on posts grown over open ground
  up to 16 x 16 / 170 m2, roof 3.6 m or 1.7 m over the tallest thing under it (max 3.5 m tall, roof <= 5.2), until ~62% of open ground has a roof; sides facing open ground get a wall with doorways every ~4.5 m unless mcvCuts (2D
  flood from spawn 0) says it seals something; posts need 1.5 m clear), then waist-high COVER where nothing is within 4 m. Rules: 1.2 m gap to
  everything, off spawns 11 m (canopies 9), hp 5.5, flags 5, sites 5.5, 2 m round stairs/ramps (R.no), flat floor, MPD_CFG gnd (blackwater water);
  copied to the mirror (z flip / x flip / half turn, whichever matches the map best). No Math.random. Roofs of ours carry b.mcv. window.MCV_OFF
  (run.js MCVOFF=1) = old maps; MCV_STAT[id] {hall, room, wall, cover, canopy, before/after sight, in0/in1, list}. Measured (reachable ground):
  indoor share e.g. spire 12 -> 46%, ridgeline 3 -> 51, greenhouse 13 -> 55, metro_night 26 -> 54, carwash 0 -> 48; long (> 30 m) sightlines spire 57 -> 33%,
  blackwater 41 -> 25, metro 37 -> 21. Nothing walkable is cut off (test/_mcvreach.js; one 0.5 m nook on docks_night). Tools: _openness.js (indoor /
  sight / long lanes / bare per map), _mcvplan.js (plan pictures, SHOTS), _mcvstat.js, _mcvreach.js. qa_layout, qa_bots, s_navsim fine.
- 1.2.191 PUBLIC (owner said send it) (owner: "do it" = make barrels break too): polish190b.js p90bBarrelOf(a) = a P87B.leak barrel (r < 0.4, not a box)
  inside the prop; its barrel_* keys are not counted as hard, P86B_NEAR(a, skip) skips it, hp 170, metal. Break: p90bSpill (48 drops from
  p87bDrop, splash ring, dark oil / grey water puddle decal, glug) and the leak leaves P87B.leak (brkReset puts it back). Explosive red
  barrels (addExplosiveBarrel) are unchanged. s_p190 part b checks a barrel (pictures p190_barrel_*).
- 1.2.190 PUBLIC (owner said send it) (owner: "fix the mud and hay textures too and fix some of the weather is dropping inside. make it so every prop can be broken except concrete
  and things that cant be shot. fix the bots ... body twisting. make the effects better like the crater a grenade leaves. and add everything into old maps").
  BOTS: optdraw (far, every 3rd frame) and optmore (off-screen) skip the inner animEnemy and now set e._anSk; the outer wrappers (p172c, polish187a,
  polish188a, polish189b) used `+=` on bones animEnemy never resets and kept adding while skipped (torso z grew to 1.6 rad); they return when e._anSk.
  Dive / wade sink move rig.hips, not rig.root (= e.group: the whole bot sank). gfxchar sets hips/torso z absolutely. solreal blade smaller. test/_botpose.js.
  polish190a.js (P90): MAT.mud / graveMud -> the ground scan; MAT.hay / deadGrass / bark -> drawn canvas textures (were TEX.concrete = the wall photo).
  WEATHER: p90Roof(x,z) reads gfxmat's GM.roof height map; ambTick wrapper moves AMB drops under a roof back above it, ltStormFx wrapper hides LT.rain under
  roofs, ambPick wrapper returns '' on indoor maps even with GA.forceWx. CRATERS: explode wrapper p90Crater (skipped > 1.3 m above ground or over water):
  soft ground -> p90Burn writes t.burn on P89 tiles (p89Draw darkens soot); flat hard ground -> canvas pit decal (bump map, cracks, soot streaks; pool 14,
  95 s) + rim rubble InstancedMesh in the ground colour (p89bTexCol); otherwise a scorch decal at the real ground; wall scorch from 8 rays; smoulder smoke
  + embers 8-11 s. fx.js's y-0 scorch is suppressed (addDecal wrapper while explosionFx runs).
  polish190b.js (P90B) EVERY PROP BREAKS: loadMap -> clearWorld wrapper records batchAdd entries, rayAdd entries, boxes.push / wallMeshes.push (instance
  overrides while recording) with st = inside structure (wall slab stairs ramp rail building container jersey carWreck tree floorQuad skyline deck canopy
  flatRoof palm stashBld stashHall). flushBatches wrapper (runs swCut first) -> p90bExtract: small non-structure colliders (<= 2.6 x 2.6 x 2.5) unioned
  when touching (<= 3.2 m), dropped if something stands on them, pieces inside go with them; kept only with drawn + bullet pieces and < 25% hard
  material (P90B_HARD: concrete brick terracotta stone plaster tile glass lights screens car barrel tank ...) and not at P86B cars/vending or P87B
  leaks/TVs. Sorted ids P90B_ID 10000+ (BRK kind 'prop', online via bk). Drawn per 32 m cell + material with vertex ranges (collapse on break),
  bullet meshes per ray chunk with a triangle -> prop table and a custom raycast that returns u.proxy (userData.brk). hp 60-480 by size, metal x2.2,
  soft x0.7; blasts R*0.6. Break: fragments (pool 90, prop material, bounce + settle), dust/splinters/sparks, decals + MPL.react on it hidden, nav
  rebuilt 1.5 s later (ARENA <= 70). brkReset restores. Off in Prop Hunt / zombies / campaign / HORDE; not on zombiesOnly / hhOnly / crewhouse /
  edit_map / homestead / funfair; window.P90B_OFF. P90B.stat / P90B.why (reject counts). Counts: spire 67, town_night 216, docks_night 248, blackwell 667,
  carwash 20, ruins_night 3 (mostly concrete + barrels). Test s_p190 (PART=a,b, PMAPS=..., SHOTS=dir p190_*).
- 1.2.189 PUBLIC (owner said send it) (owner: "send it then I want you to add in more physics, like sand, water, etc."). polish189a.js (P89) SOFT GROUND: sand /
  snow / dirt / mud (p89Kind: 1 m cells, a down ray on flat ground meshes p89Floors - keys sand / snow / ground|mud|dirt.. (mud on wet maps or
  rain) / terrain by height; only bare ground, not box tops) is a height field in 8 m tiles of 96 x 96 cells (max 28, oldest dropped),
  drawn as a see-through skin (alpha + darkening from depth and slope; only the changed patch is re-uploaded, normals from height
  differences). Footsteps (you + bots within 26 m) dent it, slides plough grooves, hard landings, bullet pits (shots into bare ground
  now HIT: an invisible catcher plane / the terrain is pushed into wallMeshes only during shoot), blast craters (steep profile), body
  prints, golf cart / bike tyre tracks, grenades thud in and stop. Sand FLOWS: p89Slump moves material past the angle of repose
  (P89_K rep = rise per metre; sand 0.65, dirt 1.0, mud 1.6, snow 1.7). Grains InstancedMesh 700 fly and land back into the field.
  You sink a little in craters (camera), sand / deep snow slow you, wind streaks on sand/snow, step sounds per ground. Replaces gfxfx's
  flat footprint decals while on. FIX: MAT.snow shared TEX.concrete, so with the scanned photos the snow on whiteout / winter island
  showed the grey concrete-wall photo: p89SnowFix gives it a drawn snow texture. NOTE: tests swap every Poly Haven scan for
  test/fx/diff.jpg (looks like brick); for true pictures download the scans and run with PHCACHE=<dir>.
  polish189b.js (P89B): RUBBLE (InstancedMesh 360 chips from bullet hits on walls - colour = material colour x texture average
  p89bTexCol - and blasts near walls / hard ground; bounce, settle, sink in water, 18 s), LITTER (paper or leaves from blasts in the
  open, flutter down, lie flat, drift on water), blasts shake snow / leaves off P88B.trees, bodies sinking with bubbles, casings plop,
  dripping + wet prints + wet gun after wading, STASH ISLAND river CURRENT (p89bCurrent along STASH_RIVER; pushes you, grenades,
  floating sticks). WADE IN: on blackwater / ridgeline the water lies 0.7-0.8 m under the walkable floor (nobody ever waded in 1.2.188):
  p89bSink -> camera lowered (P89B.sinkP) and bots' rig.root lowered (animEnemy wrapper) so you stand in it; movement/nav unchanged;
  p88cWade sees the real depth. Settings GRAPHICS SAND & SNOW PHYSICS (S.p189Sand), DEBRIS PHYSICS (S.p189Debris). Test s_p189
  (SHOTS=dir p189_*, PHCACHE for real textures; also measures cost: 12 bots + you walking on sand ~0.04 ms/frame here).
- 1.2.188 PUBLIC (owner said send it) (owner: "think of more small details that big games have" -> "do all then add in glass and water physics"). polish188a.js (P88): pistol
  slide-stop click (the lock-back was already in game1.js), red dots p88Light (night/indoor/facing the sun -> AV.dotTop opacity/scale), #p88Ss scope
  shadow inside #scope, laser beams p88Beams (additive cylinders when p88Murky: rain/snow/dust outdoors, indoor dust, SMK.clouds on the line; bots
  with atts.underbarrel 'laser' too), p88Hiss (rain + GFL.heat), p88QuickDraw (empty + firing -> next gun with ammo, OUT OF AMMO), blast stagger
  (explode wrapper -> P88.stag, updatePlayer wrapper), p88Bump (friendly bots < 0.72 m), p88Slide sparks/dust by gfSurf, p88BotDoors (MPL.doors),
  flashed bots (animEnemy wrapper cover-eyes pose e.p88fk, p88Blind tracers without damage), pingAdd wrapper: nearest idle mate waves (e.p88sig).
  polish188b.js (P88B): damage-arc height chevrons (P6 arcs p88up/p88dn), #p88Rad SHOWN ON RADAR (left of the minimap) + rumble per gun cat P88_RUM,
  map stamp #p88St when the hold ends (p88bClock: hashes must use >>> - a >> gave "17:-9"), onKill tags BUZZER BEATER / FROM THE GRAVE / COMEBACK +
  team-mate streak lines p88s3/5/8, #p88Nm names under the crosshair, team-mates under fire = red cones on the radar (botShoot wrapper) + far
  sniper crack, p88bShotWorld (MPL.hangs swing, P88B.trees recorded from placeProp/blk -> leaves), blasts topple MPL.react, wet prints from
  MPL.puddles (P88B.wet is a Map), GA.dust pushed, moths + crickets on night maps, body-fall thuds (damageEnemy wrapper r === true), p88bCloth.
  polish188c.js (P88C): GLASS - p77ShotGlass replaced: light guns crack a pane first (canvas overlay per pane, max 16, P88C.crack), the 3rd hit or a
  sg/sr/mr/lmg/la round breaks it; p77Break wrapper -> p88cShatter: InstancedMesh pool of 240 shards (fly with the shot or away from the blast,
  spin, bounce + tinkle, settle flat; sink in water) + jagged frame pieces that drop after 0.5-3.5 s; brkReset clears. WATER - meshes drawn with
  MAT.water/sea/bayWater/tideWater/shipSea (P88C.wm); p88cWaterY = down ray on them, cached per 0.5 m, NaN when a box top or the TOP MAP is
  0.05-1.6 m above (p88cTopMap: one ortho render at load with a height ShaderMaterial as scene.overrideMaterial, water / transparent / blended
  (the p86clouds multiply plane covered the whole map) / skinned / huge meshes hidden, read back to P88C.top). Ripples: 96 x 96 wave grid over
  24 m following the camera, masked to one water level, 30 Hz; drawn as a see-through skin (alpha from slope). Impulses from bullets
  (hitEffects), blasts (explode: column of droplets + plume), wading (p88cWade slows you, slosh steps), bots wading, rain, grenades (slow + sink),
  shards; droplets InstancedMesh 260 with gravity; cans in MPL.react float and drift. Settings GRAPHICS GLASS PHYSICS (S.p188Glass) / WATER PHYSICS
  (S.p188Water). Maps with panes: blackwell 82, town_night 32, docks_night 25, whiteout 24...; water: blackwater, dustwater, ridgeline, docks_night,
  town_night. Test s_p188 (MAP=blackwell for glass, WMAP=blackwater; SHOTS=dir p188_*). Run real-time tests one at a time (two at once made
  s_p186's prone check miss).
- 1.2.187 PUBLIC (owner said send it) (owner: "think of more small details that big games have" -> "do all"; 30 more). polish187a.js (P87): FIRE MODE bind 'firemode' KeyK
  (P87.semi set of gun ids, p87FireApply flips w.auto with w._p87a; ar/smg/lmg only; #p87Fm AUTO/SEMI tag left of the ammo block), empty-reload
  slide snap at 86% (animateViewmodel wrapper), weight sway P87_WT by cat, heavier landing dip, SHELL BY SHELL for tube shotguns (startReload
  wrapper sets reloadDur, p87ShellTick adds shells, firing cancels; #p87Sh; S.p187Shell), gun AMMO SCREEN on ar/smg with p87Hash(id)%2===0
  (canvas plane on the gun's left, S.p187Disp), sprint/slide FOV eases (updatePlayer wrapper replaces the instant +5), GRASS cells from
  grassMesh (P87.grass; slows 12%, rustle, bots hear running 7 m), KICK DOORS (MPL.doors, sprint > 6.2 m/s or melee), bots: hurt pose +
  faster heal when backing off, bodies alert team-mates (P87.bodies -> lkp), flee / dive from live frag/semtex/molotov, SQV_LINES p87*,
  "Covering!" on your reload, HARD LANDING (v >= 8.5: dust, scorch decal, botsHear). polish187b.js (P87B): while a map builds records leaks
  (barrelAt non-explosive / mpdWaterTank / ibcTote) and 'screen' batches (P87B.tv; screens next to P86B.vend are vending glass and dropped);
  hitEffects wrapper (P86.inShoot): TYRES on P86B.cars corners (air jets), LEAKS (drop pool with gravity, max 6 holes), TVs (static canvas
  then a cracked black plane; offset th/2), RADIOS on MPL.rec.tops (max 2, in wallMeshes, square-wave tune within 26 m, S.p187Radio),
  WALL DUST (S.p187Dust); explode wrapper p87bBlast: lamps flicker (P87B.flick), < 8 m 15% p84bBreakLamp, MPL.hangs swing; RATS (pool 4 at wall
  feet 7-20 m away, flee from steps/shots/flashlight, P87_NORATS). polish187c.js (P87C): grenade arc bounce rings + red TOO CLOSE (#p87cNear;
  nadeStep wrapper counts ground bounces by vy sign), announcer p87cAnn (speechSynthesis, S.p187Ann): FIRST BLOOD (+50), LEAD TAKEN/LOST/
  TIED, TWO MINUTES / THIRTY SECONDS (p10Left), LAST ENEMY radar pulse after 20 s in no-respawn modes, #p87cPs THIS MATCH stats in the pause
  menu (bottom right), quiet zips for suppressed bots, team-mate "Reloading!", helmet ping / vest puff on hits, online IDLE warning
  (window.P87_IDLE || 60 s, then 15 s, toMenu). Test s_p187 (MAP=, SHOTS=dir p187_*): ALL OK on spire + carwash.
- 1.2.186 PUBLIC (owner said send it) (owner: "think of more small details that big games have" -> "do all"; 30 items). polish186a.js (P86, gun feel + HUD):
  gear rattle while running (p86Rattle; heavier cat = louder; botsHear ~6-8 m), last 5 rounds = orange tracers (own pool P86.tracers),
  PARTIAL RELOAD (reload cut off at >= 62% still fills: p86ReloadTick, #p9Rc says MAG IN), nadeAimShow wrapper shows nadeRing (S.p186Ring),
  prone muzzle dust, HELMET POP on headshot kills (P86.helmets pool of 6, bounces), KILL TAGS WALLBANG / NO-SCOPE / THROUGH SMOKE / MID-AIR /
  COLLATERAL / LONGSHOT n M (onKill wrapper -> p86AddTags merges into the feed .ft and the popup small; +25 for the special ones), fallen
  team-mate skulls on the radar 5 s (drawRadar wrapper), hit marker kinds #p86Hm brk/veh/arm (brkHit / vhDamage / BR armour while
  P86.inShoot), LENS DIRT #p86Dirt (explode within 10 m), SUPPRESSION #p86Sup (nmMiss wrapper computes the miss distance; S.p186Sup),
  HOLD RING #p86Hold (reads #ihold width, "NN%" in G.interactTxt, or P86.grabK). polish186b.js (P86B, world): while loadMap builds
  (P86B.rec) wrappers record cars (placeProp 'car' / blk key 'car') and vending / vendingPair; CAR ALARMS (p86bAlarm: 8 s, sprite lights,
  bots within 30 m get an lkp there), FIRE EXTINGUISHERS (p86bExtinguishers: up to 6 on tall thin ground walls, hashed spots, not
  hbOnly/brOnly; the body mesh is in wallMeshes with userData.p86ext; a hit or blast -> smkCloud 'hotbox' tinted white, life 10;
  startMatch puts them back; window.P86_NOEXT), vending glass + rolling cans (pool 14), water splash + ring (MAT.water), bright DENT
  decal on shiny metal (swaps the last decal's material), CLOUD SHADOWS (multiply plane over PLAYRECT, not night/indoor/terrain maps;
  P86_NOCLOUD), far muzzle flashes on night maps (botShoot wrapper, > 30 m), ambient dog / gust + leaves / gate creak every 20-42 s
  outdoors. polish186c.js (P86C, sound + flow): at() wrapper marks o.occ when gridClear says a wall is between (S.p186Muffle);
  outNode wrapper adds a low-pass for occ (650), low health < 25 (1300) and 2.4 s after death (420); low-health breathing; death hum +
  heartbeat; YOUR CALLOUTS p86cSay (speechSynthesis, S.p186Vox) on reload / last mag / grenade / kills; FINAL KILL SLOW MOTION
  (endMatch wrapper defers when a player kill was < 0.5 s ago and the bullet cam will not play; tick runs at x0.25 for 1.4 s REAL time;
  any key skips; S.p186Slo; SLO_OFF set by run.js / mp_lib unless SLO_ON); TAKE THEIR GUN (offline MP modes only, p86cGrabOk; drops
  last 20 s; hold USE 0.5 s within 1.7 m -> equipClass with that gun in p (or s for pistols), keeps grenades + the other gun's ammo;
  #p86Grab; S.p186Grab); flashlight on -> bots in its cone with sight botRemember you; REVENGE (P86C.nem from G.killer.entry) / SAVIOUR
  (botShoot wrapper marks e._p86sv when it shoots a team-mate) +50; MATCH POINT pulse while P10.mp; deaths by killer gun class
  PROG.p86d -> ptTips wrapper "You die most to shotguns ...". Test s_p186 (MAP=, SHOTS=dir p186_*).
- 1.2.185 PUBLIC (owner said send it) (owner: "spend two hours creating scripts and tests to test the game thoroughly"). THE QA SUITE: tools/qa.sh runs
  game/test/qa_*.js (JOBS=3 at a time; QUICK=1 shorter; names as args, s_*/mp_* mixed in pass on NO ERRORS; table in
  game/test/qa_out/report.txt, logs per test; qa_out is gitignored). qa_lib.js = shared helpers (ev in game scope, hook() records
  every error box/reportError with the current step, sane() NaN checks, check(), done()). Tests: qa_modes (every offline mode
  played SIM s with random input, results, back to menu; MAPS=1 every map), qa_guns (every gun factory + BUILDS random legal
  builds: whole mag, hits a dummy, reload, tactical +1, swap, melee, nade), qa_settings (every SCHEMA value in a match + every
  preset + every settings tab), qa_buttons (crawler: 22 screens, clicks every visible button, QA_SKIP for wipe/quit), qa_saves
  (bad data in every 'ashfall.*' key: boots + plays; save code round trip), qa_monkey (real keys/mouse mashing in live matches,
  MIN minutes), qa_pad (fake gamepad: D-pad walks the TV list, A opens, B back, focus kept; match fuzz; START/B), qa_carryover
  (leave in a special state -> the next match is clean), qa_equip (each equipment / field upgrade / scorestreak must DO its job),
  qa_economy (random shop/pack/case/equip steps: DZ whole and >= 0, owned ids exist, equips owned, reload keeps totals),
  qa_soak (N matches back to back: geometries/textures/scene/DOM/intervals/listeners/heap growth), qa_hud (HUD pieces inside
  the screen and not overlapping at 720p/1080p/ultrawide), qa_bots (every map: bots stuck / fell / left the map / in a wall),
  qa_lint.js (node only: duplicate top-level functions - the later one replaces the earlier everywhere -, var twice, duplicate
  ids, setInterval inside functions, localStorage writes outside try). NOTE for tests: s_* tests that only print results
  do not fail; the qa_* tests assert. Bots have a spawn shield (e.spawnProt): set 0 before damage checks.
  FIXED (found by the suite): (1) hudtac.js declared tacTick too, which replaced tactical.js's tacTick(dt) in the one scope:
  DECOY / MOTION SENSOR / TROPHY SYSTEM did nothing from 1.2.139 to 1.2.184 (HUD one is now tachTick). (2) leaving LAST TOKE
  during the victory dance left BRP.dance running: it took the camera in the NEXT match and then ended it (brpDanceStop in a
  leaveGame wrapper; done only runs for the same M). Same guard for the bullet cam. (3) prone / slide / mantle carried into
  the next match (resetGame clears them). (4) LOAD A SAVE removed the old save before writing the new one: a full storage
  lost both (now restored on failure). (5) zsWanted read only the lobby map: a zombies match on THE HOTBOX (ENDLESS, no
  chapters) after a story map built the story and zsHud threw (ZS_CHAPTERS[c] undefined); it checks curMap too + zsHud guard.
  (6) LAST TOKE #mqLeft overlapped the minimap's bottom (top 150 -> 174). Also qa_layout (every map's spawns/objectives:
  in the play area, on the ground, not in a wall, reachable from both spawns) and qa_zombies (every ZMAPCFG map, rounds,
  points, box). Note: metro site B's centre is 5 cm from a parked car (half the plant circle is free; left as is).
  Tests set ZL.map with startMatch('zomb', {map}) (the story follows ZL.map). MEMORY CHECK (owner: "fix the memory leak"): the OPEN soak note was a test mistake, not a leak. docks / town / metro / ruins / killhouse are hidden
  maps, so startMatch(mode, {map:'docks'}) loads a RANDOM map each time (pickMapFor) and the numbers compared different maps; and there was
  no gc(). run.js now starts Chromium with --js-flags=--expose-gc and qa_soak calls window.gc() before each snapshot, uses visible maps by
  default and fails if PLAN names a hidden one. Measured: 7 x tdm spire = heap 118 -> 110 MB, geometries 786 -> 769, scene/textures/
  listeners flat; a 4-map rotation x 3 comes back to the same numbers on each visit. Leftover finders: test/_leakwho.js (hooks scene.add,
  prints which code added what survives), _leakscene.js (scene children by kind), _leakdom.js (DOM per parent). qa_guns: shotgun / launcher dummy hits vary headless (notes, not failures). Full QUICK pass ~25 min with JOBS=3.
- 1.2.184 PUBLIC (owner said send it) (owner: "think of small details that other big games have" -> "do all and add a count down in the game before it starts make it
  noticeable"). polish184a.js: COUNTDOWN (matchHold wrapper adds P84.cd.ext 3 s to G.holdT when p84CdWanted: not BR/HH/zombies/camp/range/
  surv; #cdOv big 3-2-1 ring + punch + beeps, GO!; online the class pick closes at 3 s; S.p184Cd; CD_OFF set by run.js/mp_lib unless CD_ON),
  round-start voice P84_VOICE via mnuSay after GO, ONE IN THE CHAMBER (finishReload wrapper: tactical reload = magSize+1), MAG DROP (clone
  of u.mag into the world at 30% of the reload, clank by gfSurf), GUN DIP at team-mates < 7 m (shoot refused while P84.dip > 0.5), RAISE
  after spawn/GO/mantle, MOUNT (ADS, still, a ledge 0.9-1.5 m in 0.95 m: recoil x0.55, #p84Mount), WET GUN (AMB.kind rain without a roof
  or BRI.swim: glossy + drops on the gun), YOUR LEGS + SHADOW (fx180Ghost body at P, colourWrite-off materials = shadow only, looking
  down < -0.55 shows legs with the torso scaled away; S.p184Body), mantle hands + flash arm (meshes on vmCamera), out of breath after a
  3 s sprint, pain grunts. polish184b.js: smoke FLOWS (p84bFlood over gridClear, c.cells; smokeBlocks uses the cells) + bullet HOLES
  (q.hole), blasts push smoke; SHOOT LIGHTS (GL.lamps kind 2 + dark socket, MPL.hangs bulbs), ceiling DUST on blasts under a roof,
  GLASS SHARDS (p77Break wrapper, InstancedMesh 900) + crunch steps botsHear, GRASS BENDS (grassMesh shader uniform p84Push),
  casings land on upper floors / roll down slopes and steps. polish184c.js: SPOTTED red diamonds on the radar for 2 s after you hit
  someone (+ bot mates botRemember), ROOM CALLOUTS #p84Call (bot mates' tgt -> MPL_AREAS name, 7 s), n WATCHING #p84Watch (online x5.sw
  via p75Pres/p75Read wrappers; offline dead mates in no-respawn modes; P84_WATCH forces), SNIPER GLINT outside BR (brfgGlintTick),
  LAST TOKE PICK-UP COMPARE #p84Cmp (BRL.near gun vs held), SEASONAL BACK ROOM (P84C.force halloween/spring/summer/autumn; Dec-Feb none,
  XM keeps December), LOBBY INSPECT idle (RL_IDLE 'inspect'), BULLET CAM (offline match-ending sr/mr kill from 30 m+: endMatch deferred,
  tick frozen while the camera rides the bullet; S.p184Bc; BC_OFF in tests). Gun noise on the minimap was already in drawRadar. Test s_p184.
- 1.2.183 PUBLIC (owner said send it) (owner: "I loaded into one of the hotbox maps and everything was way too shiny; shiny is good but it shouldn't glare").
  Found with test/_glare.js (MAPS, MODE, PRESET, TAG, SHOTS: in-match pictures; blown-out share measured from the PNGs): THE DRYING ROOM
  used batch key 'planks' for its floor and shelf boards - no MAT.planks, so three drew them unlit white (~23% of the screen blown out) ->
  'wood'; its exposure 1.6 + grade bloom 0.5 -> 1.2 / bloom 0.32 th 0.92; rollingtray 1.5 / 0.55 -> 1.25 / 0.36 th 0.9. dryroom + nursery
  are indoor:true (ambPick gives no weather: the winter event settled snow on the barn floor). hbx2Strip/Purple emissive 1.0, hbx2Frame
  grey 0.7 rough, mylar/AC/water/panes rougher. gfxpost SSR k 0.06 + 0.3 wet (was 0.12 + 0.5), clamp 0.5 (was 0.85); gfxmat wet roughness
  floor 0.34 / puddles 0.1 (were 0.2 / 0.03). p177b flashlight 1.05, penumbra 0.85, decay 2 (was 2.2: town_night walls/snow went white).
  Batch keys missing from MAT: check with a batchAdd wrapper on loadMap (only dryroom had one). s_p177 can fail once on a race; re-run.
- 1.2.182 PUBLIC (owner said send it) (owner: "do 10 and 1 but instead of hatches, just some walls in strategic points that you can shoot and break open"). softwall.js
  BREAKABLE WALLS: while a map builds (clearWorld sets SW.rec) a blk wrapper records tall thin ground wall pieces (h >= 2.45, 0.12-1.0
  thick, >= 3 m long, not glass/fence/sign... SW_BAD); a flushBatches wrapper runs swCut first: swCands scans each piece (0.5 m kept at
  the ends, clear 0.55/1.5 m both sides - small clutter swSmall ignored and cleared -, not within 7 m of spawns), scored by distance to
  objectives/middle; swPick takes 2/4/6 by arena with mirror spots. The piece is rebuilt (left, right, lintel) with a 2 x 2.3 m hole and a
  wooden frame; a brkBuild wrapper fills each hole with 3 x 3 plaster tiles = BRK kind 'soft' (ids SW_ID 7500 + panel*9 + row*3 + col, so
  online brkPack/brkApply and brkReset just work; 95 hp, cracked texture under 55%). Two fully broken neighbouring columns rebuild the nav.
  window.SW_OFF / SW_GET. Not on HOT BOX maps, stackyard, whiteout, smokeout, metro_night (no suitable walls). net.js: a team-mate's hit
  record applies when M.hc. hardcore.js HARDCORE: modes hctdm/hcsnd/hckc/hcdom + online ohc* (cfg.hardcore = 30 hp; body.hcore hides the
  HUD incl. crosshair; friendly fire via hcFF around shoot/gbTick (M.myTeam -9); team kill = -100, no credit; MM_CATS 'hc' HARDCORE).
  Test s_softwall (MAP=..; pictures sw_before/sw_after); _swcount.js lists panels per map.
- 1.2.181 PUBLIC (owner said send it) (owner: "make 3 more hot box maps that have lots of lanes of cover and lots of rows or hallways"). hotbox2.js (after hotbox,
  before modemenu) pushes dryroom / nursery / lockup into HBX_MAPS; same frame as the others (40 x 40, HBX_R walls, arena 24, spawns z +-18,
  mirrored). THE DRYING ROOM (barn, night): hbx2Rack full-cover drying racks at x +-3.6/8.4/13.2, z 3.2-7.1 and 8.9-12.8 (gap half way) =
  5 hallways a side, trimming aisle across the middle. THE NURSERY (greenhouse, noon): hbx2Table waist-high rows at z +-4.6/9/13.2, gravel
  crossings x +-8.3, staggered tall shelves, water tank mid, glass walls (collider behind hbx2Pane). THE LOCK-UP (storage, dusk): hbx2Units
  3 m blocks x 2-7 / 11-16, z 3-7 / 9-13 (2 m alley), 4 m corridors at x 0 / +-9 / +-18, roll-up doors (canvas hbx2Roll), loading hall
  mid. Bots can mantle onto the unit roofs from dumpsters. _hbxshots.js VIEWS null = the map's own views. s_navsim 25/25, 34/34, 26/26
  (it is real-time: run it alone, parallel runs cut arrivals); s_hotbox covers all 6.
- 1.2.180 PUBLIC (owner said send it) (owner: "make menu pictures for the three hot box maps", then "make them bigger and use the real map shipment's core";
  told the owner the core is our own container-yard layout, not a copy of that map). hotbox.js: the three maps grew from 28 x 28 to
  40 x 40 m (walls at HBX_R 20.2, play +-19.6, arena 24, spawns z +-18); hbxYard(cols) adds shipping containers round the old middle
  (spawn band rows at z +-16.4 with the spawn gap in the middle, side lanes at x +-16.4, a stacked box, corner boxes). MAPSHOTS now has
  smokeshack / rollingtray / drivethru: test/_hbxshots.js (renders with the map's sky; the hidden maps are skipped by _mapshots.js;
  DRY=1, SHOTS=dir). s_navsim 32/32 on all three, s_hotbox, s_modemenu, s_boot pass.
- 1.2.179 PUBLIC (owner said send it out; includes 1.2.178) (owner: "separate the side game modes original to the game; classic modes in their own playlist
  you can toggle; a featured playlist with HOT BOX and any seasonal event"; then "move prop hunt and every side mode out of the classics").
  modemenu.js MM_CATS: FEATURED (hbx, HIGH NOON, f_week = featNow() card -> featPlay, f_event = evActive() card -> openEvCal; mmFeatCards
  in the renderPlaylist wrapper, keys 'f_*' via data-mmf), PINNED, CLASSICS (tdm ffa snd hp ctf dom kc only), PARTY MODES 'side' (gun oic
  hso kf ss inf ph gf), ASHFALL ORIGINALS (ru pp plug heist grow hk), RANKED, SOLO, THE FULL MENU. The playlist opens on FEATURED. .mm-bulk
  bar above the list: ADD ALL / REMOVE ALL (mmBulk; never empties the playlist). s_modemenu covers it.
- 1.2.178 PUBLIC (owner said send it) (owner sent a picture of a shooter's PLAYLISTS screen: "make a game mode menu like this but with our own spin"; our own
  layout/names). modemenu.js (last): the #modes and #playlist screens become THE MENU BOARD (mmDress builds once inside the old
  panel: .mm-cats | the old #modeGrid / #plGrid as rows | .mm-info). Categories MM_CATS: PINNED (S.pinModes, shared with p74's
  stars; F pins), THE HOUSE BLEND, HOT BOX, PARTY PACK, STREET JOBS, RANKED, SOLO, THE FULL MENU (mmCatOf; online keys map via
  mmBase, ohbx -> hbx). The old cards keep their onclick (p73 HIGH NOON, p74 pins still work); rows hidden by style.display.
  Info = "strain label": map picture (mmPicFor; HOT BOX maps have no MAPSHOTS so no picture), badge, desc, players, rules,
  STRENGTH pips MM_STR pace/teamwork/chaos, your record careerOf().modes[k], button (pick / add-remove), PLAY ONLY THIS NOW
  (quickPlay([k]); NET.app only). Search (/), Q/E or LB/RB (menuTab wrapper), hover changes category. Note: renderLobby forces
  an online playlist mode, so picking on GAME MODE puts the mode at the front of the playlist. Test s_modemenu; pictures
  test/_mmshot.js. s_backout: the first Escape on results may close the LEVEL UP card (test presses twice).
- 1.2.177 PUBLIC (owner said send it) (owner: "make sure the kill cam actually shows your death; make 3 maps like that famous tiny map but each its own design, a mode
  called HOT BOX"). fix180.js: KILLCAM REPLAY - startDeathCam wrapper takes the last FX180.len (2.4) s of POTG.buf (potg.js recording) and
  builds your soldier (fx180Ghost: makeEnemy + splApply(splLook()) + your class gun/atts/camo); updateDeathCam wrapper plays it before the
  old push-in (dc.rp; you move as recorded, the killer at his recorded spot via dc.kcPos, his shots in the last 0.62 s = flashes/tracers/
  sound, last 0.5 s slow), then fx180Die pushes you into `dying` (ragdoll when S.ragdoll); kcYou hidden while dc.rp. No recording (no
  frames, noRender tests) = the old killcam. window.FX180_OFF. hotbox.js: modes 'hbx' (offline, creditKill wrapper adds team score) and
  'ohbx' (online, base 'tdm'), 6v6, respawn 1.5, 50 kills, 5 min; maps HBX_MAPS smokeshack (backyard grow, dusk) / rollingtray (rooftop,
  night) / drivethru (kiosk lot, noon), all hidden + hbOnly, play +-13.6, arena 18, mirrored north/south; pickMapFor wrapper sends HOT BOX
  only to them; mvStart/mvWinner wrappers keep online votes on them. s_map's bot sim runs tdm, so on these maps it plays another map
  (ignore its sim numbers). Test s_hotbox; pictures test/_kcshot.js (walks you before the death now).
- 1.2.176 PUBLIC (owner said send it) (owner: "fix the kill cam it still looks funny" + "on controller you have to hold down B to prone, I am clicking it to crouch and proning").
  fix179.js (last): the KILLED BY card was thrown to the top as a full-width 4:1 block (pro163c/solplus3 set .kc-card position:relative
  over head.html's absolute) and the killer picture showed only legs: back to a small card at the bottom, picture on its right. Killcam:
  killcamView replaced (camera 2.05 m back, 0.82 side, 0.42 up, slow push in, look target 12% toward his head); the killer is pinned
  where he stood, turned to where you died, e.aim 1, no spawn-shield bubble (fx179Pin from killcamView + animEnemy and p8Bubble
  wrappers); body.fx179kc hides #hud/#cross/#tac*/#p9Kf, the respawn ring moves to the top. CONTROLLER: ui.js keeps pad.crouchHeld (the
  real button); movement.js prone hold reads it (before it read pad.crouch, which stays true after a TOGGLE tap, so every tap went prone
  after 0.45 s); B while prone = up to a crouch (pad.proneUp stops the hold re-proning until released). Test s_fix179 (fake gamepad,
  killcam card/pose/HUD); pictures test/_kcshot.js (MAP, DIST, TIMES, SHOTS -> kc_*.png).
- 1.2.175 PUBLIC (owner said send it) (owner: "check that everything works and you can back out of any screen; when I back out of the gunsmith I get put in the old one").
  fix178.js (last): l3Close wrapper: Escape / pad B in the GUNSMITH goes back to WEAPON SELECT, and from WEAPON SELECT straight out of
  the loadout screen (never the old class panel; L3_CLASSIC keeps the old way; drawers, perks and the class compare close as before).
  onbCard replaced: its Escape listener removes itself when the card is gone (cards closed by a script left capture listeners that ate
  every later Escape). Same isConnected guard on the key listeners of the level-up card (polish165), homecoming, lcodes lcBox, weapons2
  bpOpen, the emote wheel (progress2) and the boot splash (pro163c). goBack wrapper: #p74Arc (patch archive) closes, THE GROW OP and
  TROPHIES go back (they only had their own BACK buttons). Settings search: Escape on an empty box goes back. Test s_backout (every TV
  entry, 16 screens from the lobby, popups, gunsmith/drawer/perks/pad B, mode lobbies, pause, results). Re-ran the tests of the last 8
  days (37): all pass; s_p172/s_p175/s_p176 tests were flaky (live bots killed the player, spawn shields, a random map event, a coin
  flip in HOTBOX KING) and now reset that state first (prep()).
- 1.2.174 PUBLIC (owner said send it) (items 23-50 of the owner's 50, the rest; owner: "do everything dont stop and ask me"). map_p176.js THE LAUNDROMAT ('laundromat',
  flash 36x36, arena 22) + THE CAR WASH ('carwash', core 56x56, arena 34); navsim 41/41 + 28/28. p176a.js MODES (P76): SHARPSHOOTER 'ss'
  (everyone the same gun, swaps every 45 s; M.p76ss; uses ppSetup/ppEquipAll), HOTBOX KING 'hk' (one moving zone P76_HK, shrinks, 2x inside
  5 m; botGoal/markerList wrappers; HUD line p76Info from match.js updateModeHud), CONTACT HIGH extras (last survivor full ammo, infected
  lunge/leap), NIGHT rule (rulesRows; P76_NIGHT), zombies SPEEDRUN timer S.zRun (#p76Run, PROG.zrun[map]), LAST TOKE RESURGENCE (lobby row
  bl-rs, localStorage ashfall.p76rs; respawn 12 s me / 15 s bots in phases 0-2; brUpdate wrapper holds the end while one is pending).
  Offline only. p176b.js PROGRESS (P76B): 12 RIBBONS (PROG.rib, #p76Rib on results, +1 2X XP token per 5), career tabs RIBBONS + GUN STORIES
  (PROG.gst), milestone charms p76_ch500/1000, animated mastery cards bn_p76g/d/n, ranked season cards bn_p76r1..5 (PROG.p76rk), RETICLE
  S.reticle (P76_RET; swaps AV.dotTop), weekly BOUNTY BOARD (PROG.bty; WANTED markers; #p76Board in the lobby), 2X XP TOKENS (PROG.xpTok,
  PROG.xpOn 30 min). p177a.js MENUS (P77): controller LAYOUT PRESET S.padPreset (P77_PADS) + diagram #p77Pad, MENU COLOUR S.menuTheme
  (p77ThemeApply rewrites the green in the menu style sheets, originals in P77.css), crosshair preview #p77ChCv, MY STUFF #p77Stuff (lobby
  .p77sb + career), COMPARE with a friend #p77Cmp (socWire wrapper .p77cb), MUSIC PLAYER #p77Music (AUDIO action / M on menus, visualiser).
  p177b.js SOUND + LOOK (P77B): S.hitPack (P77_HIT), zombies THUNDERSTORM rounds (zombRound wrapper, round >= 4 ~26%, not dog rounds/indoor;
  window.P77_STORM forces), BREAKABLE GLASS (wall() wrapper builds windows with glass:false and records panes in P77B.pane -> one
  InstancedMesh; shoot wrapper p77ShotGlass, explode breaks nearby, brkReset restores; local only; P77_NOGLASS = old glass), CASINGS PILE UP
  (P77B.pile InstancedMesh ring of 300), FLASHLIGHTS on night maps (one SpotLight added only on night maps in a loadMap wrapper, L toggles,
  bot cone beams), PHOTO MODE 5 more filters + FRAMES (R; drawn on #p77Frame and the saved PNG; P74_NODL skips the download, P77B.lastShot).
  Tests s_p176, s_p177 (SHOTS=dir p176_* / p177_*).
- 1.2.173 PUBLIC (owner said send it) (owner: "think of 50 more" -> "do all"; items 1-22: A online/social, B gun play, C bots). p175a.js SOCIAL (P75): EMBLEM
  PROG.emb {p: 256 chars 0-3, c: 3 colours} (p75EmbOpen #p75Emb editor, USE THE LEAF; p75EmbUrl canvas, p75EmbPack 146 hex for the friend card
  eb / presence x5.eb -> en.p75eb; playerCard + nameHtml wrappers), LOOKING FOR CREW board + FRIEND ACTIVITY (PROG.feed from p75FeedScan of
  PROG.p75snap: mastery camos, prestige, level/10, trophies) in socialHtml via p75SocialExtra; friend cards lf/af/cm/eb (socMyCard wrapper,
  socPeek stores P75.cards); 1V1 CHALLENGE (p75Challenge: socPeek(code, {ch:'duel..'}), p75DuelGo private ffa room, receiver toast from
  inbox peers, p75DuelTick auto-starts), COMMENDS #p75Cm on results (PROG.cmd f/s/t; online in presence x5.cm by name; offline
  p75BotCommends), READY UP #p75Rdy in renderPlobby (x5.rd; all ready -> 5 s -> privStart), REMATCH #p75Rm (x5.rm; mvWinner wrapper keeps
  curMap on a majority). net.js: presence x5 = p75Pres(), remote read calls p75Read(R, pr). Online parts untested against a real server.
  p175b.js GUNS (P75B): ATT akimbo (pi underbarrel; twin = copy of the gun body filled lazily by p75TwinFill in the tick wrapper - the body is
  added after attachVisuals), ugl (ar; p75UglFire launchProjectile, 3 a life, bind 'ugl' KeyN, pad LB+RB, #p75Ugl), bayonet (melee wrapper
  reach 3.4 m, meleeT 0.36), dragon (sg ammo; damageEnemy wrapper while P75B.inShoot sets e.p75burnT, p75BurnTick). FU_TYPES.riot (vmScene
  shield, 600 hp, 25 s; hurtPlayer wrapper stops frontal non-explosive hits; no firing; melee = p75Bash). TACTICAL SPRINT double-tap (p75Speed
  multiplies the game1.js speed line). Laser: p75LaserTick -> botRemember 'P' for bots near the beam. REALISM rule (rules realism:
  body.p75real hides ammo, jams from GFL.heat, reload clears). p175c.js BOTS (P75C): smoke push p75BotSmoke ('hotbox' by the bot), buddy
  flank (e.p75flank / e.p75holdT through a botGoal wrapper), overheard SQV_LINES p75rl / p75weak, NEMESIS (die wrapper counts G.killer per
  name, 3 = entry.p75nem, killing it +250), throw-backs (P75_TB chance, default 0.3), dom: two nearest bots retake a lost flag for 20 s
  (P75C.lost), hp: rush a zone the other team holds; BOT SKILLS rule bmix mixed/rising/custom (bsk[8]; spawnBot wrapper). Test s_p175.
- 1.2.172 PUBLIC (owner said send it; includes 1.2.171) (items 23-50 of the owner's 50, the rest). p173a.js MODES + MAPS (P73): rulesRows wrapper adds WEATHER (P73_WX ->
  GA.forceWx + ambStart in a startMatch wrapper), ONE SHOT KILLS (hurtPlayer/damageEnemy wrappers 9999) and NO HUD (body.p73nohud);
  HIGH NOON p73Noon (ffa 1v1 pistols, first to 10, P73_NOON_MAPS; card [data-noon] on the PLAYLIST via renderPlaylist wrapper); map
  events once per offline match p73EvStart train/siren/blackout (#p73Dark/#p73Red; botsHear wrapper x0.45 in the train, p72StepTick
  muted in the siren; blackout night maps only); S&D FINAL KILLCAM (potgWanted/potgPlay wrappers, P73.final); S&D PRACTICE
  p73DrillStart plant|defuse from the range pause menu (aimPauseButtons wrapper, PROG.sndpr bests); zombies story tracker #p73Ee in
  the pause menu; MAP RECORDS PROG.mapRec (endMatch wrapper; career #p73Rec, lobby #lrMap line). p173b.js PROGRESS (P73B): THE PLUG'S
  TRACK P73_TRACK (wkPay wrapper, PROG.wkTot/wkGot, .p73tr on the weekly screen); FEAT trophies P73_FEATS in ACH (banners ach_ft_*,
  p73Feats at endMatch); mastery colour badge in the kill feed (feedLine wrapper, grindHas); SEASON RECAP #p73Sr (PROG.sr); GIFT A SKIN
  p73GiftMake -> DZG1- codes, p73GiftRedeem (PROG.giftIn), locker .p73gb; FIRST WIN OF THE DAY +2500 (progMatchXP wrapper, PROG.fwd, not
  zombies/surv); COLLECTION LOG #p73Col; kill milestones P73_MILES (achAdd wrapper). p174a.js MENUS (P74): CONTINUE (#ctTile first on
  the TV; ashfall.continue from a startMatch wrapper), pinned modes S.pinModes (.p74pin star, pinned first), SETTINGS PROFILES
  (#p74Prof, ashfall.sprof.v1), SCREENSHOT bind 'shot' F8 (renderFrame wrapper, no HUD; P74_NODL skips the download), PATCH NOTES
  ARCHIVE #p74Arc (search + marks; the news TV or the settings button), the news TV glows NEW after a patch (ashfall.seenver).
  p174b.js SOUND + LOOK (P74B): zombies music building through the round (S.zMusic), distant gunfire in MP, THE BACK ROOM WINDOW
  (p74bWindow, real hour; P74_HOUR overrides), bodies/dropped guns sink over their last 1.5 s (updateDying wrapper), rain drips +
  puddles growing (MPL.puddles), breath on snow maps and heat haze on dustwater (GA.shim[3]). Tests: tests go through GS_EV startMatch
  (window.__A.startMatch skips wrappers). Tests s_p173, s_p174.
- 1.2.171 PUBLIC (owner said send it) (owner: "think of 50 more" -> "do all"; items 1-22, A online / B gun play / C bots). p172a.js ONLINE (P72): MD_ITEMS gets
  REJOIN MATCH (#rjTile) + PLAY AGAIN (#paTile: leaveGame wrapper saves the online slot in ashfall.playagain for 120 s, p72PaGo joins it
  like rjGo); rejoin popup 3.5 s after launch; rjGo wrapper sets LA_OFF/FLY_OFF for 15 s and restores the class (ashfall.rj.cls);
  socPeekAll wrapper toasts "<name> IS ONLINE" + JOIN (partyJoin) after the first pass, peeks every 60 s on the menu; #p72Mid JOINING A
  MATCH IN PROGRESS (once per slot:ep when scores/kills > 0; hides by real time); MUTE span in p6RowTags (online real players; capture
  click listener, CHAT.muted + VOICE.muted); nameHtml wrapper colours [TAG] (p72TagCol hash); updateSpectate wrapper G.specView
  3p/1p/free (V or pad Y; free = P72.specFree, WASD/sticks + mouse). p172b.js GUN PLAY (P72B): LEAN bind 'lean' AltLeft (camera
  0.38 m sideways + roll after updatePlayer, wall ray, not sprinting/sliding); 2-step zoom (sr/mr scoped, F / pad 13 toggles P72B.zk
  1.8, adsSensMul wrapper divides); frag COOKING (nadeHold wrapper keeps held-0.3 s, throwGrenade wrapper cuts the fuse, #p72Cook ring,
  auto-throw at fuse-0.15); melee LUNGE 2.4-4.5 m (gridClear, 22 m/s); AMMO BOXES (matchBotKilled wrapper, not BR/HH/PH/OIC/knife/
  range/camp, 25 s, max 12, +1 mag per gun); FALL DAMAGE > 5.5 m ((drop-5.5)*16+10, crouch = roll x0.5; not BR/lowgrav/vehicles/
  movers/mantle); muzzle flash canvas textures per muzzle (comp/brake/flashhider/choke) in a shoot wrapper; RICOCHETS (hitEffects
  wrapper while P72B.inShoot, metal, |dot| < 0.34). p172c.js BOTS (P72C): buddies e.buddy (p72Pair every 2 s; botGoal wrapper keeps
  them close; matchBotKilled wrapper: buddy botRemembers the killer); ENEMY UAV (offline team modes when the bots trail, every 55-70 s,
  10 s of botRemember 'P', #p72Uav; SMOKE OUT blocks); footsteps botsHear 16/8 m (crouch/prone/dead silence 0); taunts (S.botTaunts,
  35%, kill feed + puff; die wrapper for kills on me); S.adaptBots (PROG.adapt last 5 offline K/D -> matchCfg wrapper skill); S.strainNames
  (BOT_NAMES swapped in place, P72_BOTN0); hit reactions (gbZoneMul wrapper notes the zone; leg = slowT + p72limp, head = p72snap, arm;
  animEnemy wrapper). Test s_p172 (SHOTS=dir p172_*).
- 1.2.170 PUBLIC (owner said send it; includes 1.2.169) (items 31-100 of the owner's 100; with 1.2.169 that is all 100). p170a.js MENUS (state MNU): hover pitch, breadcrumb
  #mnuCrumb, remembered tabs, changed-setting dot + reset, countdown voice, tip pictures (MAPSHOTS[map] is an array), card flip mnuFlip,
  locker right-click quick equip, shop OWNED filter + COLLECTION %, smooth scroll. p170b.js BOTS (BT): difficulty names SOBER..BLAZED,
  callouts via sqvSay, personalities (botRoleInit wrapper, window.BT_STYLE_OF), fair spawns, blast flinch, crouch near sites, corner
  check, reload after a kill, camper grenade, winners crouch. p170c.js MODES (MQ): zombies headshot stagger + limbs (mqLimbs) + chalk
  round #mqRound; LAST TOKE #mqLeft, TOP 10 / FINAL 3, loot glow discs + legendary beam; HORDE ring #mqHh + plant arrow #mqPlant; Prop
  Hunt whistles + PING taunt; S&D bomb light + whine; TURF WAR #mqCap; FFA 1 KILL TO WIN; range dummy health bars. p171a.js PROGRESS
  (PG7): NEXT UNLOCK #pg7Next, daily streak PROG.login (250/500/1000 DZ on days 3/5/7; PG7_NOLOGIN), charm physics, title PROG.ttl
  (prcTitle wrapper), kill counter plate PROG.kcg[gun], coins fly to the wallet, #bpScrub, prestige cinematic #prsCin, favourite camos
  PROG.favC + S.favRand. p171b.js SOUND (SND7): stance footsteps, music duck (ADS / low HP), ear ring S.earRing, rain on roof + room tone
  S.roomTone, S.uiVol / S.voiceVol, teammate death/spawn cues, results crowd, radio widget #sndRadio. p171c.js ACCESS + PERF (P7J):
  S.srSens, S.padToggleAds, S.enemyCol, S.hitSize, S.mono, S.lessFlash, HOLD TO SKIP (HSK, S.holdSkip, HSK_OFF; wraps updateHold/laSkip/
  tzSkip), stick test + button map #p7jPad, camo warm-up, saves skip identical JSON, memory guard, err box COPY ALL + last 3, STARTUP
  timings in lnReport, remote player extrapolation in netTick (max 0.2 s, untested online). Already there before: locker drag (61),
  rumble (85), prop culling (92), perf graph (96). Nav cache (95) measured not needed (buildNav ~20-50 ms). 99 faster rejoin not done.
  p169a: TURN BACK / area names only on MPD_CFG maps outside range/zombies/camp/hh/br. Tests s_p170, s_p171.
- 1.2.169 PUBLIC (owner said send it) (owner: "think of 100 small things to polish the game" -> "do all"; items 1-30 of 100, A maps / B gun feel / C HUD).
  p169a.js LIVING MAPS (S.mapLife, state MPL): wrappers record mapdress pieces (mpdWallAC, acUnit, ventStack, manhole, puddleD, posters,
  wallLamp, MPD_IT table tops; mapdress.js calls mpdDoorHook for doorways) and a loadMap wrapper runs mplBuild: spinning fans, steam,
  waving flags, swinging hanging lamps, hinged DOORS that rock when people pass (creak), SHOOTABLES (bottles/cans/paper; mplShot from a
  shoot wrapper), BIRDS (3 InstancedMeshes; mplBirdScare from shoot/botShoot/explode), night NEON words (dead letter, flicker), puddle
  rings on steps, day light shafts, edge fog + #mplEdge TURN BACK, #mplArea names (MPL_AREAS per theme, 3x3 grid), background plane/car/
  train/siren. mplTick in a tick wrapper (culled by camera distance). p169b.js GUN FEEL (state GFL): last-shot ping, heat + barrel smoke,
  indoor slap / outdoor tail echo, bolt rack on snipers, dry fire (startReload wrapper, #gfEmpty), mag check pose on a full mag, reload
  rattle by fill, casing sounds by surface (gfSurf raycast), ADS breathing, wall tuck. p169c.js HUD (state HCU; HC is hhcoop's): kill double
  tick, stacking damage numbers (brfgNum replaced), teammate tags + health (BT_STYLE_OF suffix when present), enemy RELOADING tags,
  grenade icons hcNades (edge-pinned, beep), compass #hcCmp (S.compass), streak bar, XP ticks (updateMatch wrapper), #hcLast LAST ALIVE in
  S&D, body.hcUrgent + heartbeat in the last 10 s of a close match. Test s_p169 (MAP, SHOTS=dir p169_*).
- 1.2.168 PUBLIC (owner said send it) (owner: "go over the maps and make them way better, full prop it out"). mapdress.js (after map_stashw, before breakable):
  wraps the build of every rotation map in MPD_CFG (18: the 14 day maps + 4 night remasters) and runs mapDress(id) after it, before
  flushBatches/buildNav. Per map a theme (MPD_THEMES urban/industrial/harbour/desert/snow/farm/office/ruins/grow) + wet/lamps/den/open/gnd.
  Passes: rooms that building() recorded but no map furnished (MPD_ROOMTH, fillBuildings max 7); WALL CLUTTER at the foot of every
  wall face >= 1.9 m on every floor (slots every 2.7 m from the face middle, decided by mpdH = furnHash(|x|,|z|) so mirrored maps stay
  mirrored; solid wall behind, a gap with wall again within 2.4 m = doorway -> 0.6 m clear, floor under it, 2 m in front free, 5/4/3.5 m
  round spawns/hardpoints/flags+sites, stair pad 1.5); WALL DETAIL on outside faces (canvas atlases MAT.mpdPoster 8 weed posters,
  MAT.mpdGraf 8 tags, MAT.mpdGrime alpha-map streaks/stains, wall AC units, meters, lamps on night maps, drainpipes; skipped on boxes
  thinner than 0.16 = fences); DOORWAYS (lamp, awning, mat); WIRES / string lights / washing lines between buildings; STREET FURNITURE
  on a 7 m grid centred on 0 (MPD_OPEN, 1.4 m clear of everything, objectives x1.3); ROOF clutter (AC, vents, dishes, water tanks,
  skylights); GROUND puddles (wet), stains, litter/leaves, manholes, cracks. Own 4 m box grid MPDG (furnish.js helpers walk every box).
  Hashes use >>> (a >> on a hash went negative once). blackwater: cfg.gnd keeps props off the water (the floor is y 0 everywhere).
  No Math.random. window.MPD_OFF (run.js MPDOFF=1) builds the old maps; MPD_STAT[id] counts. Bots: s_navsim arrivals unchanged
  (ridgeline's barn failures are old). Tools: test/_mapviews.js (LAY=1 eye-level views from spawns/hardpoints + an aerial, MPDOFF),
  test/_mpdstat.js (counts, no render), test/_mpdtris.js (triangles per material).
- 1.2.167 PUBLIC (owner said send it) (owner: "the play of the game ... all I see is my character's bottom half and the bots' bottom half, no guns, camo or bodies"). potg.js
  potgGhost built bare rigs (cloneSoldier + a few fields): animEnemy read e.flinch (undefined) -> torso/head/arm rotations NaN -> everything
  above the hips (body, arms, gun) vanished. Ghosts are now makeEnemy soldiers (every field set) dressed like the bot they stand for:
  POTG.src (id -> enemy, filled in potgTick) gives the skin material (uniform) and entry.loadout (gun, attachments, camo via
  botApplyGun + botGunVisual). Pictures: test/_potgshot.js (ghosts moved in front of you, prints bone angles); s_batchD still passes.
- 1.2.166 PUBLIC (owner said send it) (owner: "think of 20 more" -> "do all"). plus166a.js (loadout): pfStyle playstyle tag on the perk page class card (RUSHER/FLANKER/
  ANCHOR/MARKSMAN/SUPPORT/ALL-ROUNDER), COMPARE CLASSES overlay #pfCmp (state PFC; PF is gfxperf's), locked gunsmith parts show "n MORE KILLS" +
  bar (pfLockHtml, called from gsplus.js), FAVOURITE stars + SORT bar in weapon select (PROG.favG, PROG.l3sort; actions fav:/srt:), perk preview
  animations PF_ANIM in #pkInfo. plus166b.js (match): HOLD inspect = WEAPON SHOWCASE (IN; animateViewmodel wrapper, real-time hold, view locked,
  #inLab), near misses nmMiss (called from enemyShoot's miss branch: crack/whizz by miss distance, ricochet raycast on wallMeshes by material),
  MATCH MUSIC S.mxMusic (own scheduler MX, mxIntensity), DEATH RECAP #rcBox (RC; hurtPlayer/damageEnemy/die/respawnPlayer wrappers),
  HEADSHOT KILL PUNCH S.hsPunch (onKill wrapper; tick wrapper slows dt 70 ms offline; #hsPunch). plus166c.js: career TRENDS + HISTORY tabs
  (renderStats/statsTab wrappers; history ashfall.mh.v1 from the outermost showResults wrapper, mhRecord), trophy progress pops #apPop
  (achCheck wrapper, PROG.achNear), GUN LEVEL UP #glvRes (PROGRESS tab) + #glvPop (GLV.start from a startMatch wrapper), controller glyphs
  (PGL; PAD_NAMES switched in place to PlayStation names by pad id, PG_FORCE for tests; pgPass swaps pills/foot keys for .pgl spans), TEXT SIZE
  S.textSize (body.ts-* zooms .screen:not(#menu) and #hud), graphics previews #gvPv (drawn OFF/ON pictures gvPaint per GV_MAP kind; rows get
  data-gk), YOUR TIP on loading screens (ptTips; PROG.kr kill ranges by gun type from a statKillAt wrapper), RECENT PLAYERS tab on the
  leaderboard (PROG.recent; presence fk = friend code, net.js R.fk), December in THE BACK ROOM (XM: lights, leaf tree with a white star,
  frosty window + snow, stocking; mdTick wrapper; December or FROSTY NUGS, XM.force). Test s_plus166 (PART=a,b,c, SHOTS=dir p166_*).
- 1.2.165 PUBLIC (owner said send it; includes 1.2.163 + 1.2.164) (owner: "i want the perk menu to be diffrent and apart of the new gunsmith"). perkmenu.js (last in build.sh): L3.mode 'pk'
  PERKS & EQUIPMENT in the WEAPON SELECT / GUNSMITH style: class strip (LB/RB = selectClassQuiet), slot column PK_SLOTS (PERK 1-3,
  EQUIPMENT, FIELD UPGRADE c.fu; keys 1-5), grid of hexagon badge cards (PK_SVG line icons, pkBadge, tier colours), info panel
  (#pkInfo: hover preview, tags PK_TAGS, which classes run it), CLASS CARD (#pkClass: gun pictures, 5 badges). Wraps l3Render /
  l3Act ('cls' -> pk; pks/pko/pkc/pkold) / l3Hover / l3Close (Esc from pk -> weapon select) / loadoutTab / thumbTick / renderLoadout
  (old panel EQUIPMENT/PERK rows open pk; their onfocus re-render swallowed clicks, so it is removed). CLASS OPTIONS = the old panel
  (rename, codes, blueprints). window.PK_GET / PK_OPEN(slot). Test s_perkmenu (real mouse; W/H for 720p); s_l3, _clsclick updated.
- 1.2.164 PUBLIC (owner said send it) (owner: "it wont let me click on the perks tab in the weapons tab"): loadout3.js l3Close set L3.mode null but never emptied
  #l3, and the renderLoadout wrapper only re-rendered it while L3.mode was set, so the full-screen weapon select layer (z-index 60,
  hidden only by #l3:empty) stayed over the class / perks / equipment panel. l3Close empties #l3; the wrapper empties it whenever
  L3.mode is null. Test test/_clsclick.js (real mouse: CLASS · PERKS · EQUIPMENT, every class row under the mouse, PERK 1 click).
- 1.2.163 PUBLIC (owner said send it) (owner: "20 more things to make the game look more professional and polished" -> "do all"). :root --fh / --fb
  (head.html) = the one heading / body font; Rajdhani and system-ui pieces moved onto them. pro163a.js (LOOK): PRI_ICONS line icon
  set + priIcon(name, px); praPass(root) every 700 ms on the shown screen / toasts / overlays swaps 🔒 ✹ ★ ☆ ⚡ ✔ ◎ for icons,
  puts thousands separators on standalone 5+ digit numbers (not codes, versions, inputs, [data-raw]) and squeezes doubled
  spaces; feedLine wrapper swaps icons in the kill feed; praTrunc adds title + ellipsis to cut-off buttons; spacing tokens
  --sp1..4; button hover / pressed / disabled / focus-visible for every button; showScreen wrapper slides the screen's
  content in (.pra-in from the right, .pra-back from the left after goBack; not menu / lobby); PRA_EMPTY empty-state panels
  (.pra-empty) + the replay screen's own; shimmer on gun pictures still drawing. pro163b.js (MATCH): HUD FADE S.hudFade
  (body.prCalm after 4 s with nothing happening), MODE INTRO CARD #prIntro when the hold ends (not zombies/BR/HH/camp/range/
  surv), KILL MEDALS #prMed from popScore's tags, ROUND CARDS #prRound (startRound / sndRespawnMe wrappers), END-OF-MATCH
  CAMERA (outermost showResults wrapper: offline team/FFA modes hide the results 2.8 s while the camera sweeps the map, #prEnd
  VICTORY/DEFEAT, any key skips; polish165's level-up card now waits for the results screen). pro163c.js (FRONT END): BOOT
  SPLASH #prBoot once a launch (2.4 s, any key skips), animated smoke + grain behind .screen.center, player card title
  (prcTitle: SEEDLING..KINGPIN, LEGEND n with prestige) + hexagon level badge, killcam level badge (.prc-kl), tooltip pictures
  (p7TipShow wrapper: icon or gun picture), UI SOUND PASS (prcUi; p7Snd and sfx.ui replaced; tab clicks; DZ spent in the
  shop = till), MUSIC STINGERS prcSting win/lose/draw/level/mp. run.js / mp_lib set window.PRO_OFF (no boot splash, no end
  camera) unless PRO_ON. window.PRA_GET / PRB_GET / PRC_GET. Test s_pro163 (SHOTS=dir pictures p163_*); screen sizes
  test/_prsizes.js (SHOTS, SCR=list: every screen at 720p / 1080p / ultrawide, lists elements off the screen).
- 1.2.162 PUBLIC (owner said send it) (owner: "think of 20 more things to polish the game" -> "do all"). polish163.js (match): hit sounds by zone (gbZoneMul
  wrapper keeps the best zone + armour in P9; sfx.hit wrapper: head tink / body / limb knock / armour crunch), low ammo (body.p9low pulse
  at 25% of the mag, clicks on the last 3), reload bar #p9Rl + RELOAD CANCELLED #p9Rc (finishReload wrapper sets P9.rlDone), smart
  crosshair (#cross.p9en red / .p9fr blue: ray-height test + one wall ray every 2nd frame; tightens when still), FOOTSTEP MARKERS
  S.stepMarks (off by default; #p9Steps arcs), killcam slow motion (updateDeathCam wrapper, dt x0.38 between 50-85%) + red frame
  #p9Kf round the killer (hidden when too close), respawn screen #p9Rs (ring countdown, class, 1-5 / D-pad switch ACTIVE_CLASS while
  dead). polish164.js (HUD): drawRadar wrapper (view cone, N on the rim, objective letters), updateMarkers wrapper (arrow .p10a on
  edge-pinned markers), esBoardTop wrapper (.p10x: team bars to the limit, time left, YOUR RANK with change over 30 s), MATCH POINT
  banner (P10.mp per team) + #ttClock.p10low and ticks under 30 s. polish165.js (menus): LEVEL UP card #p11Lv on results
  (p11LevelUp), NEW dots on TV entries never opened + NEW tags on this patch's settings (ashfall.seen.v1), lobby ready ticks
  .p11rd + join chime, ESTIMATED FPS #p11Fps on the VIDEO tab (measured per preset in matches, ashfall.fpsm.v1), "?" tips for
  detail rows without a hint (P11_EXPL), RUMBLE ON HITS S.rumbleHits (fbMarker / explode wrappers). polish166.js: WEAPON SWAP FEEL
  S.swapFeel (switchWeapon wrapper; P12_SWAP by cat pi/smg/ar/sg/mr/sr/lmg/la + handling sounds), bots duck while reloading, dodge
  when hit, corner peek after losing sight (updateBots wrapper), lobby pre-warm (gun pictures via thumbOne, map picture decode),
  CRASH GUARD (P_GUARD names re-bound with eval to cgWrap: 3 failures turn that piece off with a toast; CG.log goes into lnReport).
  window.P9_GET / P10_GET / P11_GET / P12_GET / CG_GET. Test s_polish163 (SHOTS=dir pictures p162_*).
- 1.2.135 PUBLIC (owner sent a picture of an emerald AK with chrome parts: "make an emerald skin that looks just like this ... a new type of
  skin called green sprout ... you have to get green sprout on every gun. It's not a universal camo and make it pretty rare"). sprout.js
  (after mastery): gs_sprout (kind camo, r 3, sprout:1, pattern 'memerald' = two Voronoi layers of crystal facets, dark seams, lit rims,
  twinkling glints). Per gun like the grind camos: owned key 'gs_sprout@<gun>'; ownsFor/camoFor/openBox/locker (no EQUIP ON ALL, lk-all
  refuses)/bulk cards (gun name)/bkEquipBest know c.sprout; ownedCount/publicCount skip it. applyCamo wrapper turns VM.steel/steelStd
  and the HQ parts mag/irons/bolt/slide/cyl/lever (SPR_CHROME) into chrome. Drop: rollBox wrapper, SPR.p 0.5% of every box roll (bulk
  packs too) for a gun you lack it on; not in BOX_POOL/shop/packs. Odds strip .spr-odds on the cases, .spr-tag in the locker.
  window.SPR_GET / SPR_APPLY / SPR_LOCKER (lazy; __A.renderLocker is the unwrapped original). Test s_sprout; pictures _sprstudio.js
  (studio, GUNS=..), _sproutshot.js (first person).
- 1.2.161 PUBLIC (owner said send it) (owner: "make loading screen animations for the game when loading into games, make them in depth"). loadanim.js (last):
  a canvas #laCv inside #loadscr (between #lsImg and .ls-info) draws a scene per mode from the map really loading (boxes ->
  top-down plan cached per map/kind/rect in LA.plans, PLAYRECT, LAYOUT, TERR heights, M.hh rifts/plant, CAMP.m):
  mp/ph TACTICAL BRIEFING (scan-in plan, radar sweep, YOU + view cone, teammates, HOSTILE SPAWN hatch, objective boxes with a
  hopping reticle, compass, scale, typed intel, uplink bars), z OUTBREAK (zombies + surv: flicker, infection blobs, blood
  drips left of the plan, ECG + heartbeat, ROUND 1), br LAST TOKE (terrain-shaded island, POI names, THE HOTBOX CLOUD path,
  closing ring + NEXT, drop lines, 16 IN · 1 OUT), hh (vines climbing the plan frame, THE MOTHER PLANT, rifts with dashed
  paths), camp CASE FILE (VHS PLAY/timecode, paper file with the plan, YOU ARE HERE, CONFIDENTIAL stamp, typed brief + tasks).
  CRT power-on, READY/SURVIVE/DROP IN/DEFEND stamp in the left column, outro slices (hideLoadScreen wrapper), per-kind accent
  CSS via #loadscr[data-la]. Clock LA.gt is GAME time (advanced in the updateHold wrapper), not real time. With the MAP FLY-IN
  the loading screen now plays its 5 s first: FLY.t starts at -(LOAD_SECS - FLY_T.SHOW) and holdT/loadT grow by the same
  (LA.ext; the bar uses it). Zombies (LA_DZ 4.6) and the campaign (LA_DC 4.4, campaign card after it) get a hold + loading
  screen of their own (LA.quiet: no GO banner; Z.breakT pushed). Any key/click skips offline (laSkip). run.js / mp_lib set
  LA_OFF unless LA_ON; window.LA_GET / LA_AT(sec) (also holds loadT/holdT). Test s_loadanim (SHOTS=dir pictures, FLY=1).
- 1.2.160 PUBLIC (owner said send it) (owner: "think of 20 more things to polish the game" -> "do it all"). polish160.js (scoreboard + HUD): ASSISTS (damageEnemy
  wrapper keeps e._p6as entry -> time; on death everyone else who hurt it in 10 s, not its team, gets en.assists + 50; column A in
  endscreen.js esRows/esHead), connection bars (netPeers wrapper times presence updates, P6.pg) + BOT tags online (p6RowTags), PROGRESS
  tab count-up (esTab wrapper -> p6Count), MVP strip #p6Mvp before #esTabs (mp3Pic), kill feed boxes + headshot icon + gun outlines from
  cached gunThumb (feedLine wrapper), damage arcs #p6Dir (hurtPlayer wrapper; follow the shooter's spot; old #dmgdir hidden), red edge
  below 25% (body.p6low), ELIMINATED popups (popScore wrapper while onKill runs), smooth health number + #p6Drain bar, ammo pop.
  polish161.js (menus + sound): loading screen #p7Ls (objective, YOUR CLASS, 20-segment bar + %, TIP; showLoadScreen wrapper),
  settings search #p7Find (renderSettings wrapper uses a temporary SCHEMA.__S), toast2 replaced (#p7Toasts stack, red .err + buzz on
  refusals), tooltips #p7Tip for [data-lo-k]/[data-lo-e]/[data-tip] (class rows, class pick, streak cards), showScreen fade (.p7in,
  opacity only), MENU SOUNDS S.uiSfx (hover/back via goBack wrapper/error), music dips during the TV zoom (musWanted wrapper),
  pad hint fix-ups (p7KeyToPad via actName). polish162.js (gameplay + perf): spawn shield bubble on bots (e.p8b, fresnel material) +
  body.p8sh edge and bar for you (not during G.finT), CAMERA FEEL S.camFeel (updatePlayer wrapper: strafe lean, sprint sway, landing dip
  from G.landT), warm-up of feed gun pictures during the load (warmShaders wrapper, P8.warmQ), GPU CLEANUP: geometry/texture
  addEventListener('dispose') is hooked to know what three uploaded (P8_UP); 1.5 s after leaveGame p8Free disposes what scene/vmScene no
  longer use (not render-target textures). Measured before: +230 geometries / +30 textures per match (test/_leak.js). match.js
  updateBots: smoothed walk direction (e.smx/smz), calmer idle turning (dt*5, fights dt*9), stuck side-step picks the open side.
  Tests s_polish160, s_polish161; pictures _p160shot.js.
- 1.2.159 PUBLIC (owner said send it; includes 1.2.158) (owner: "make the menu diffrent take r6 as reference" -> "im taking about the score board and the after game screen";
  a HOME main menu was built first and taken back out). endscreen.js (last): scoreboardHtml replaced (.s6 rows: status, rank, name +
  MVP / YOU tags, SCORE/LEVEL, K, D, K/D, objective column; team rows tinted TEAM_COL, your row white; FFA .s6.ffa with the top 3
  marked; s6p1-3, NOT p1-3: progress2.js owns .p2), setScoreboard replaced (#board.s6b with .s6-top: team blocks + mode/map/clock;
  FFA: your place / leader). showResults wrapped: #esBan banner (team scores | VICTORY/DEFEAT/DRAW + mode, map, next-match timer
  mirrored from #resNext by an updateResNext wrapper | enemy; FFA your place / score) + #esTabs SCOREBOARD / PODIUM / YOUR MATCH /
  PROGRESS (.res-body data-es; CSS shows/hides: podium + .mp3-aw on PODIUM (tab hidden when none), #resMine/#resGun/#resRecap on
  YOUR MATCH, #resXP/#pkRes on PROGRESS); Q/E, 1-4, click, pad LB/RB. The old title/sub/next are hidden. window.ES_GET / ES_TAB.
  Test s_endscreen; pictures _sbshot.js (MODES=tdm,ffa TABS=1).
- 1.2.158 PUBLIC (owner: "i want all of the old menus to be re done to the theme of the lobbys"). menuthm.js (loaded last): every old
  menu screen in MT_SCR (menuroom.js: settings, howto, credits, custom, career, plobby, streaks, modes, playlist, classpick,
  leaderboard, replay, locker, rewards, bpass, weekly, growop, trophies, campaign, loadout) now shows THE BACK ROOM in lobby view
  (mdWant / mdTick treat them like 'lobby'; lsKind uses LS.last, default 'mp' = THE ARMORY) behind a vignette. body.mthm CSS turns
  them green like the lobbies (--accent #7dff9a per screen, green-black panels with a green left edge, h2 kicker from data-kick
  (MT_KICK), pill tab strip with LB/RB, light-green focus bars, green PLAY-style .btn.primary, the shop's --sh-blue green);
  pause / game over / results get the same panels. #mtFoot hint bar (pad A/B/LB RB, keys) on screens without their own foot
  (not loadout/campaign). MENU STYLE CLASSIC turns all of it off. window.MT_GET. Test s_menuthm; pictures _menushots2.js (TAG,
  every screen), _menushots3.js (pause + results).
- 1.2.157 PUBLIC (owner said send it) (owner: "do it all" to 12 follow-ups). gunplus3.js: GUN PRESTIGE at level 20 (PROG.gpres[gun] {n, b}: gsKills wrapper
  subtracts b, gsLocked false once prestiged, max 10, stars .gp3-st on weapon select), LEAF COUNTER charms gp_ch_1..5 (kill count
  drawn live on GP3.kcTex), BUILD LIKES (gp3:like:i in the BUILDS drawer; PROG.blk 'code|gun'; friend card bk; MOST LIKED .gp3-ml),
  PART COMPARE (hold C / pad LT on a part: #gp3Cmp TTK at 10/25/50 m), RANGE DRILLS GP3_DR heads/strafe/reload in the range pause
  menu (bests PROG.rch). solplus3.js: PROG.look2 {a face paint, m mask, k backpack, v gloves} (splLook is const, so a second store);
  SPL3_LOCK unlocks from zombies rounds 15/30, 5 HORDE wins, LONG NIGHT wave 10 (window.SPL3_ALL); packs hang off the back plate
  (models.js pack box at z -0.21, so g.position.z -0.15); colours via convertSRGBToLinear; presence so has 13 fields; killcam
  picture of the killer (spl3KillerPic -> img.kc-sol). roomlife3.js: the cat in every lobby set (RL3_PERCH, all inside the gap
  between the lobby panels ~x 560-1280 px of 1600), its name PROG.catName (N to rename, '{cat}' in chatter), LOBBY WEATHER lsWx
  (LS_WX forces; Dec / FROSTY NUGS = snow, else rain 30% / fog), JUKEBOX radio on the ARMORY table (click or R). matchplus2.js:
  HORDE + PROP HUNT fly-ins (FLY.hh / FLY.ph), team-mode AWARDS row .mp3-aw on results (MVP, SHARPSHOOTER, LONG SHOT, ON A ROLL,
  OBJECTIVE), WEEKLY RECAP (PROG.wr snapshot per wkKey, PROG.wrLast) on the patch-notes TV as YOUR WEEK (WR_FORCE for tests).
  Test s_plus157 (PART=guns,sol,room,match); pictures _sol3shot.js.
- 1.2.156 PUBLIC (owner said send it) (owner: "do it all" to 12 follow-ups). gunplus2.js: GUN LEVEL track (8 charms gl_ch_13..20 at levels 13-20, gs2Rewards,
  grindKill wrapper -> GUN LEVEL banner; drawer L3.drawer 'track' via .gs-lv / T), BUILD OF THE WEEK (gs2Weekly seeded by wkKey + gun)
  and FROM YOUR FRIENDS (friend card bd = top 3 guns' builds; social.js parses bd) in the BUILDS drawer, TTK chart (gs2Ttk / gs2Chart SVG
  in ADVANCED), range ZONE pops (gbZoneMul wrapper, GS2P) + DISTANCE dummy (gs2DistSet 5-80 m, [ ]). solplus2.js: HEADWEAR w / GLASSES g /
  PATCH p in PROG.look (presence so has 8 fields now), unlockable uniforms TOP SHELF (prestige) / SEASON STASH (pass 25) / TROPHY CASE (10
  trophies) (splUniLocked), bots get random hats/glasses, splPose(e, emote, T, k), splShot = off-screen soldier picture, podiumHtml
  wrapper puts posing soldiers on the podium (SPL_NOSHOT skips). roomlife2.js: the cat (hover looks, click meow/purr hearts, RL_KNOCK /
  30%: jumps on the counter and knocks a jar off, RL2.k phases go/jump/swipe/down; tzStart wrapper: 12% (RL_TVCAT) it sits on the big TV),
  lobby chatter (#rl2Bub, built-in voices, S.sqvox) + J emotes on your soldier (e.emo, mates answer), TIME OF DAY for THE LOOKOUT / THE
  BARN (lsTod, LS_TOD forces; lobbysets sets return sun/back/hemi/bulbM and moon/winM/hemi). matchplus.js: ZOMBIES fly-in (zombStart
  wrapper makes a hold of FLY_T.END, pushes Z.breakT; not in zombies co-op; data-z red style + heartbeat), THE CREW card (#mpCrew) when
  THE BONG HIT starts in squads, MATCH RECAP #resRecap after #resGun (rpAutoClip wrapper keeps the clip; WATCH IT opens it), settings
  MAP FLY-IN (S.flyIn) + ROOM LIFE (S.roomLife), pad: B closes #solEd (navModal wrapper), any button skips a fly-in, VIEW = BUILDS / PIN
  in the gunsmith, Y in a lobby opens EDIT SOLDIER. Test s_plus156 (PART=guns,sol,room,fly).
- 1.2.155 PUBLIC (owner said send it) (owner: "do it all" to 12 follow-ups of the last 3 days). gsplus.js (after solreal): SAVED BUILDS (PROG.blds[gun], 5 per
  gun, BUILDS drawer / B, DZB1- share codes), TEST FIRE (F in the gunsmith: startRange with that gun; toMenu wrapper goes back to the
  gunsmith via GS.tf), GUN LEVELS (level from grindStat k: need(L) = 5 L (L-1) / 2, max 20; gsPartLv round robin 2..12; locked parts
  preview but refuse; PROG.gsKeep keeps what old saves had on; window.GS_ALL unlocks all), PIN (P in weapon select: ADVANCED side by
  side), range band readout #gsBand (rangeTick wrapper). window.GS_EV(src) evals inside the game scope (tests use it: the game's names
  are not globals). solplus.js: bot faces (makeEnemy wrapper -> splApply: tone/uniform = atlas copy SPL.mats, beard/moustache/goatee/
  scar meshes on the head bone), YOUR SOLDIER PROG.look {b,t,f,h,s,u} (lobby EDIT SOLDIER / O, #solEd; lobby soldier rebuilt with the
  body type; charm via e.charm in botguns.js), online presence so (net.js solNetLook / solNetApply in netMakeBot), moves in srSeat
  (e.spd sprint carry, e.swapT swap dip, e.wallK high port from a 0.3 s ray, shot kick from flashT). roomlife.js: THE CAT (RL.cat on
  MD_L, RL_SPOTS), camera-feed channel flips (mdApplyLights wrapper), lobby idles (mag check / shoulder / shift / look). flyin.js: MAP
  FLY-IN during the loading hold (matchHold/updateHold/renderFrame wrappers; FLY_T; skipped in BR/HH/PH/camp/range/surv/zombies;
  run.js + mp_lib set FLY_OFF; FLY_AT(sec) for pictures). gunreport.js: GUN REPORT on results (#resGun; gbZoneMul wrapper counts
  MS.zones / wstat(gun).z; the showResults wrapper also hides #loadscr). body.flyOn hides #hud during the fly-in. Tests s_gsplus,
  s_plus155; pictures _grshot.js (report), _flyshot.js (MAP, TIMES).
- 1.2.154 PUBLIC (owner said send it; includes 1.2.152 + 1.2.153) (owner: "the gunsmith button didn't work with the mouse"): in WEAPON SELECT the 3D gun canvas (.l3-cv, later in the DOM)
  covered the info block, so a mouse click on EQUIP AND OPEN GUNSMITH hit the canvas (the G key worked). The panels (.l3-info/list/top/
  tabs/bars/left/foot) get z-index 3 and .l3-info passes pointer events through except on its buttons. test/_l3keys.js clicks every
  weapon select / gunsmith button with a real mouse click (no force).
- 1.2.153 PUBLIC (owner: "add an advanced tab to see the advanced stats; fix all of the player models and bot models, as realistic as possible
  and actually hold the gun right"; also "the weapons tab didn't change in the test game"). loadout3.js: the WEAPONS tab (openLoadout wrapper)
  now lands on WEAPON SELECT (primary); PRIMARY / SECONDARY / CLASS · PERKS · EQUIPMENT buttons in its header (actions row:p/s, cls = back to
  the old class panel); ADVANCED button (V; L3.adv, saved in ashfall.l3adv) shows #l3Adv = dmgRangeHtml + advStatsHtml + gbStatsHtml for the
  gun / hovered gun / hovered part (l3AdvFill from l3Side). window.L3_CLASSIC skips the auto-open. solreal.js (last): HOLD - botguns.js
  calls srGrips(g, holder, L) before merging: grip points from the view model's handR / handL gloves + the stock end, stored in
  tpl.userData.grips. seatGun is replaced by srSeat: stock in the shoulder pocket (aim level, relaxed low ready -0.46 rad), pistols out in
  front, torso bladed into the gun, then two-bone IK srIK (L1 0.28, L2 0.3, poles down/out) puts each hand on its grip; the support hand
  slides back along the handguard until reachable; reloads move it to the mag. BODY - a skinify wrapper (srDress) swaps the blocky
  Blender limbs ('upper','fore','thigh','shin' groups) for lathed muscle-shaped ones, gloved fists with fingers, elbow/knee pads, boots
  with soles/heel/laces, thigh pockets + holster, watch, collar, radio + antenna, helmet rails + NVG mount, face shapes (brow, nose,
  chin, ears) in the atlas, plus a vertex-coloured 'srFace' mesh on the head bone (eyes, irises, brows, lids, lips, stubble; colours
  convertSRGBToLinear). The helmet rim is at head-local y ~0.015, so the face sits below it (eyes y -0.012). gfxchar's blinking eyes
  moved there. TEST NOTE: renderer.info.autoReset is false in the game, so skinned meshes update once per info.reset(): picture
  scripts that render several times must call renderer.info.reset() before each render. Pictures: test/_soldiers.js (TAG, MAP,
  POSE=pistol|crouch|reload|run, MARK=1 shows hand/grip markers).
- 1.2.152 PUBLIC (owner sent two pictures of a shooter's weapon select + gunsmith: "make the loadout tab look like this ... add your own
  small things"; our own layout/art). loadout3.js (last): #l3 full-screen layer inside #loadout (#loadout.l3on hides the class
  panel). Clicking PRIMARY / SECONDARY WEAPON opens WEAPON SELECT (L3.mode 'ws': category tabs LB/RB, gun cards with silhouettes
  from gunThumb (thumbTick wrapper runs here), info + chips + bullets-to-kill + EQUIP AND OPEN GUNSMITH (G), the gun on a drawn
  workbench (l3Bench canvas: mat, brass, mag, rolling tray, grinder, jar), six bars ACCURACY..CONTROL (l3Bars) with +/- on hover).
  The ATTACHMENTS rows open the GUNSMITH (mode 'gs'): part boxes round the 3D gun (L3_SLOTPOS, guns point right), EQUIPPED n/5
  dots, a drawer (#l3Dr) per slot with pros/cons (hover previews on the gun and bars; 5 max), CUSTOMIZE tab CAMO / STICKER /
  CHARM (gunItems, per-gun PROG.equip/stk/chm.guns), RANDOM BUILD, DESELECT ALL (Y), CHANGE WEAPON. Wrappers: renderLoadout
  (row clicks), goBack + capture Escape (drawer, then screen), loadoutTab (LB/RB), actions lo-reset, openLoadout (resets).
  attach.js updatePreview draws into window.L3_CV with the canvas's data-w/h (render target rebuilt on size change).
  window.L3_GET / L3_OPEN(mode,row) / L3_ACT(a). Test s_l3 (+ pictures).
- 1.2.151 PUBLIC (owner said: send everything waiting when done; includes 1.2.148-1.2.150) (owner's balance list: TTK curves, stepped drop-off, body zones, bullet velocity/drop, class stat budgets, attachment
  limit (no wildcards: owner said leave them out), counterbalanced parts, stacking caps, recoil patterns, flinch/visual recoil).
  gunbal.js (before armory.js; gbDerive(d) runs in the ARMORY map before freeze, after BALANCE/RANGES): GB_TTK per class target
  close kill time (ms, upper torso) x (1 - 0.08 L) -> bullets-to-kill nearest that (gbShotTime handles bursts) -> gbDmgFor(n)
  (kills in exactly n with room for the +8% damage cap). GB_BANDS edges (scaled by the gun's RANGES reach and L): each band
  adds exactly one bullet; d.bandsAbs, live stats bands = [[m, k]] (gbBands, range parts stretch edges), dmgFall/botFall
  use gbFallAt. Zones GB_ZONE head/neck/upper/lower/limb per class (models.js has a neck hitbox now; gbZoneMul maps hitbox
  zone names). Snipers 101 upper (GB_SRZ: which one-shot the lower torso). Shotguns GB_SG [shots, pellet share]. GB_LEAN
  [L,H,C] per gun sums to 0 (H: ads, move, sprint-to-fire stf, aimed strafe; C: recoil, sway, velocity). GB_CAP caps the
  summed attachment mods (slug/flechette have conv:1 and are exempt); GB_PICKS 5 (attach.js equipped() ignores parts past
  the 5th in slot order; loadout refuses a 6th; .lo-picks counter). gbPattern(def) fixed recoil per gun (shoot() uses it).
  gunbal2.js (last): gbFire/gbTick ballistic rounds past w.hs (GB_HS) at w.vel (GB_VEL) with gravity, hits through gbHit
  (no wallbang); gbSwayTick aim sway (hold SPRINT while aimed with mr/sr = hold breath 4 s, then 2 s shaky); flinch by
  class (game1 hurt knock x w.flinch when aimed); G.kick x w.vkick; ui.js sprint-to-fire uses w.stf. BALANCE panel in the
  class editor (renderLoStats wrapper, .gb-box). window.GB_API / GB_GET. Test s_gunbal.
- 1.2.150 PUBLIC (owner: "a little dark; I meant the tone; about as bright as the main menu"): lobbysets.js LS_EXP per set multiplies the
  room exposure (menuroom.js renderFrame wrapper uses 0.9 * MD.expK), lighter/thinner fog, more ward fill light; tvzoom.js
  backgrounds lifted and a lighter vignette.
- 1.2.149 PUBLIC (owner: "make them last longer, darker and more serious, the names not shaking; the lobbies like the main screen but a
  different location per mode"). tvzoom.js: TZ_T longer (OPEN 4.0, END 5.4), darker palettes, steady titles (tzTitle: no RGB split or
  jitter) drawn last over a dark band tzBack, lower drones/sounds. lobbysets.js (after tvzoom): each lobby is its own room in MD.g
  (LS_OFF x 40/70/100/130): MP THE ARMORY (concrete, gun pegboard, map table, lockers), ZOMBIES THE WARD (tiles, rusty beds,
  boarded window, flickering tube), LAST TOKE THE LOOKOUT (deck over the island at dusk, string lights, balloon), HORDE THE BARN
  (grow table, lamps, hay, barricade, lantern). lsTick moves LR.g (the squad) into the set and hides LR's lamp/mat/ring; the other
  MD.g children are hidden while a set shows; mdCamera / renderFrame (fog/bg) / lrProject wrapped. The main menu room is unchanged.
  window.LS_GET / LS_FORCE(k). Pictures: test/_tvzoom.js (also shoots lob_<mode>.png).
- 1.2.148 PUBLIC (owner: "when you select a mode on the main menu the camera zooms into the TV and transitions into the lobby, each mode its
  own load-in animation"). tvzoom.js (after lobbyroom): an mdPick wrapper starts TZ.z for CAMPAIGN / MULTIPLAYER / ZOMBIES / LAST TOKE /
  HOTBOX HORDE (SETTINGS / QUIT unchanged); an mdCamera wrapper pushes the camera to 0.3 m in front of MD.scr.screen (fov 38) over
  TZ_T.ZOOM; at FLARE the full-screen #tzOv (canvas + scanlines + vignette + flare, z-index 250) fades in and TZ_DRAW[mode] draws
  (mp radar/brackets/typed title, z blood drips + heartbeat, br bong smoke puffs, hh vines + fan leaves, camp VHS); at OPEN the hidden
  tile is clicked (MD.vk snapped to 1 so the lobby camera is already there), then tzExitStyle per mode (wipe / slide down / smoke
  clears / leaves part (mask) / tape collapse) until END 3.35 s. Real time; any key / click / pad A-Y edge skips to the exit.
  run.js / mp_lib set window.TZ_OFF (tests click through instantly); window.TZ_GET / TZ_AT(sec) holds the clock / TZ_FREE.
  Pictures: test/_tvzoom.js SHOTS=dir WHAT=mp,z,br,hh,camp TIMES=.. (also checks each lands on its screen).
- 1.2.147 PUBLIC (owner said send it; includes 1.2.146) (owner sent two lobby pictures, a classic shooter lobby + a battle-royale lobby: "re do the lobby screens to match the theme";
  our own layout/art). The lobby now sits in THE BACK ROOM too: menuroom.js mdWant allows curScreen 'lobby', MD.lob / body.mdLob,
  MD.vk blends the camera from the TV view to the lobby view (mdCamera), the TV DOM is hidden. lobbyroom.js (after menuroom): a
  hanging grow lamp (SpotLight with shadows) over a mat with a green ring; your squad (me, or partyMembers() in the app, up to 4,
  LR_SLOTS) stands there as cloneSoldier rigs animated by animEnemy, holding your class gun (botGunVisual + ATTS + camoFor); name
  tags .lr-tag, INVITE boxes .lr-plus for empty online slots (focus #frCode); MP lobby map card #lrMap (rotation / random, cycles
  MAPSHOTS); bottom hint bar #lrFoot (pad or keyboard). All four lobbies (MP / zombies / LAST TOKE / HORDE) restyled by CSS under
  body.mdLob #lobby: tab strip with LB/RB pills (padnav), left option panel with light-green focus bars, roster on the right, a big
  green PLAY block bottom-right (.cod-go, disabled = dark grey). spatialFocus wrapper only steps the TV list when !MD.lob.
  window.LR_GET. Pictures: test/_lobshots.js SHOTS=dir WHAT=mp,z,br,hh.
- 1.2.146 PUBLIC (owner: "on controller some of the tabs are being skipped"). ui.js spatialFocus picks by on-screen boxes; the TV rows
  are drawn with a perspective matrix3d, their bounding boxes overlap the next row, so it was ruled out (along < -2) and the one
  after got focus. menuroom.js wraps spatialFocus: up/down while #mdList has buttons steps by list order (wraps); window.MD_STEP(d)
  for tests. s_menuroom checks every entry in order + wrap.
- 1.2.145 PUBLIC (owner said send it) (owner: "take out featured, stash yard, the stash tab; only campaign, multiplayer, zombies, last toke, hotbox horde,
  settings and quit"). menuroom.js MD_ITEMS has only those (REJOIN MATCH went too). Page 1 (the old STASH list: weapons, locker,
  shop, pass...) is still in the code (MD_PAGE(1)) but nothing on the TV opens it; CREATE A CLASS stays reachable from the lobbies.
- 1.2.144 PUBLIC (owner said send it; includes 1.2.142 + 1.2.143) (owner: "before the lights turn on there's a weird glare on the TV, it's not completely dark;
  make the animation as realistic as possible with lighting, shaders and materials"). The glare was post.js SHADOW BRIGHTNESS (lift) plus
  the map's grade/fog: the menuroom renderFrame wrapper now sets S.shadowLift 0, rtShadows/shafts/hfog/dof off, mblur 'off', a neutral
  GP.grade and OS.on false for the room draw (restored after); MD.fog/MD.bg colours scale with what is lit. mdSurf(kind) canvases
  (map + bump + roughness on one layout: wall/floor/plastic/metal) via mdSurfMat. The tube PointLight casts shadows (camera layers
  enable MD_L); renderer.shadowMap.autoUpdate is off in the room and the cube is drawn only the first 3 frames (MD.shN). Start-up
  MD_SEQ tube 0.6 (starter: orange MD.elec ends, 3 misfires, strike at +1.0, warm-up) ... END 5.6; TVs dot -> line -> open -> phosphor
  warm (c.warm over 1.4 s), DOM .pwr 1.6 s blur/dim, cam feeds show static (cm.snow) for 1.2 s. Pictures: INTRO=1 _menuroom.js
  (TIMES=..), _mrdiag.js (dark-frame brightness per effect). run.js now polls for boot itself: after a container restart
  page.waitForFunction hung (even waitForFunction(() => 1)) with Playwright 1.63 + chromium-1243.
- 1.2.143 PUBLIC (owner: "take away the bar at the top, patch notes on their own TV, no next event, plain main menu, darker, the
  lights flicker and the TVs turn on when you first load in, a lot of details"). menuroom.js: in body.mdOn #menu's .cod-top,
  #evStrip, .cod-foot and .cod-main are display:none (tiles and tabs are still clicked programmatically). TV list page 0 =
  MD_ITEMS (+ THE STASH ▸), page 1 = every #menu .cod-nav .cod-tab except PLAY/ZOMBIES/SETTINGS + BACK (mdPage, Escape / pad B);
  MD.rows hold {lab, el|fn}. #mdNews on the right rack's big set (MD.news) copies #newsBody and crawls. Start-up: MD.intro
  counts from 0 the first time the room shows in a launch (MD_SEQ times; mdApplyLights scales every light/emissive, sets power
  on with screen.scale.y + a CSS .pwr animation, sounds via tone/burst); any pointerdown/keydown skips. run.js and mp_lib set
  window.MD_NOINTRO unless INTRO=1. The list/news refresh runs on real time (the container renders ~1 fps). Pictures
  _menuroom.js (INTRO=1 for the sequence).
- 1.2.142 PUBLIC (owner sent a picture of a dark room with the menu text on an old CRT: "make the main menu look something like this
  but in a dispensary"; our own room). menuroom.js (loaded last): THE BACK ROOM - a group on layer MD_L (7) at y 600; while shown,
  renderFrame wrapper sets camera.layers to MD_L and swaps scene fog/background/environment/exposure for the draw only (the map is
  untouched); MD.g.visible = false outside the menu (its 8 lights cost nothing in a match). menuCamera wrapper = mdCamera (sway +
  mouse parallax). Props: big CRT with the menu (MD.scr), small CRT (MD.desc: what the highlighted entry is), 4 camera-feed CRTs
  (canvas, 12 fps round robin), red LED counter = PROG.dz, humidity scope, glass counter of jars, neon OPEN LATE (canvas, flickers),
  grow-room doorway canvas, tube flicker, red lamp. The menu is DOM: #mdTv/#mdList placed on the 3D screen with a matrix3d
  homography (mdMatrix from the 4 projected corners) each frame; each button clicks the hidden old tile (MD_ITEMS selectors), so
  every wrapper/action still applies. Only when curScreen === 'menu' and S.menuStyle !== 'classic' (setting MENU STYLE). Playwright
  hover/click on the TV needs mouse.move to coordinates (the element is never "stable"). Tests s_menuroom; pictures _menuroom.js;
  s_hhpad focuses the TV entry when the room is on.
- 1.2.141 PUBLIC (owner said send it) (owner: "remove kill streaks from campaign too"): streaks.js stkOn is also false when M.mode === 'camp'. The
  FIRING RANGE keeps them. Pictures of every mode's HUD: test/_hudmodes.js WHAT=<modes> (camp uses CAMP.sel 'm1').
- 1.2.140 PUBLIC (owner said send it) (owner: "fix the other game modes to have a similar hud and remove anything on it like kill streaks that don't
  apply to the mode"). streaks.js stkOn is false in LAST TOKE / HORDE / PROP HUNT (M.br / M.hh / M.ph; HORDE's D-UP crew orders
  are a stkUse wrapper that runs before stkOn). hudtac.js tacClean() every frame: zHud + mcHud (zombies points / candy) only in
  zombies, ltHud only in LAST TOKE, fuHud only when fuOn(), stkHud only when stkOn() - each mode's piece used to hide itself
  only while its own mode ran, so they leaked into the next mode. The strip: LAST TOKE = ALIVE / KILLS (labels data-l on the
  score blocks), FFA = YOU / LEADER, HORDE hides it (own top bar). Pictures test/_hudmodes.js WHAT=zomb,br,hh,camp,ph,range,tdm.
- 1.2.139 PUBLIC (owner said send it) (owner sent a picture of a tactical shooter's HUD: "make the game hud like this"; then "in team deathmatch you
  should only see your team mates or enemies like in snd, not modes like tdm"). hudtac.js (loaded last): the TACTICAL HUD (our
  own layout/art): #tacTop score strip (blue / orange score blocks, clock + mode under it, the mode line copied from #mhud .minfo;
  player tiles .tt-p only when !M.def.respawn = S&D / 2v2, dead = dark + slash), #tacHp (big number / max, thin bar, LAST TOKE
  plates), #tacAmmo (kills, equipment, held gun in a white block, other gun grey, RELOADING). updateHud / updateModeHud wrapped;
  the old #health #ammo #mhud get visibility:hidden under body.tachud (they still update). Setting S.hudStyle 'tac' (default) /
  'classic' in ui.js. hudApply wrapper moves the new pieces with the HUD editor offsets. The state is TACH (TAC is the tactical
  equipment object). window.TAC_GET. Tests s_tachud; pictures test/_tachud.js MODE=tdm|snd|ffa.
  1.2.138 was released from a worktree at the commit before the HUD (git worktree add <dir> <sha>; tools/release.sh test there;
  copy release-test/ashfall.html + version.json into release-test/ and release/): news.js is rebuilt from git history anyway.
- 1.2.138 PUBLIC (owner said send it) (owner: "fix an issue where I select the camo and it doesn't work"). Not reproduced in the locker itself (clicks,
  EQUIP, preview, held gun all fine: test/_lkclick.js, _camomatch.js, _lkprev.js). Found and fixed: EQUIP ON ALL WEAPONS kept
  every gun that had a secret / mastery / challenge / sprout pick or REMOVE CAMO ('none'), so the new camo never showed on those
  guns; shop EQUIP (shEquip) and pack EQUIP (pk3Equip) put per-gun camos in equip.all, where camoFor ignores them (EQUIPPED toast,
  no change). progress.js camoPerGun(c) + equipCamoAll(id, gun): ALL clears every per-gun pick; per-gun camos only go on the
  given gun (shop/pack without a gun: toast "EQUIP IT ON ITS GUN IN THE LOCKER"); refreshHeldCamos after each. Test s_equipfix.
- 1.2.137 PUBLIC (owner said send it) (owner: "make diamond, nova and gold more shiny; organise the locker and let me sort it; default = mastery and the
  camo grind camos at the top, then green sprout if that gun has it, then primes and other rare skins, then legendary down").
  mastery.js: lower roughness, gold metal 0.82 env 1.35 (pure metal went brown in shade, too much env bleached it white in sun),
  diamond 20% glints + emis 3, a thin clear coat on DIAMOND / NOVA / GREEN SPROUT via cosmPhys(id, m, ccRough, strength): the
  camo materials are MeshStandardMaterial, so sprout's old clearcoat line did nothing; cosmPhys swaps in a MeshPhysicalMaterial
  (COS_MAT + COS_ANIM updated). A full-strength coat bleaches side-on guns white. lksort.js (after sprout): gunItems wrapper sorts
  by LK.sort / PROG.lkSort (def, rd, ra, new, az, za); lkGroup: MASTERY (nova, diamond, gold), CAMO CHALLENGES (g_m by tier
  desc), GREEN SPROUT, PRIME & SECRET (r >= 4), then LEGENDARY..COMMON; headers .lks-h in the grid (hidden when a search
  empties them, lk3Filter wrapper); SORT select #lksSel in the filter bar. window.LKS_GET. Test s_lksort; pictures _mastshot.js
  now takes MAP=<id>.
- 1.2.136 PUBLIC (owner said send it; includes 1.2.135) (owner: "the box flashes and becomes transparent, it opens facing away, make the items 3d, each stash pack its own
  animation, the king tube: a joint pops out"; then "the case should be filled with the weed packaging in 3d, then you see what you
  got the regular way"). opening.js (after cosm4). The blink/see-through was the GLOBAL `.go` class (head.html: opacity blink) on
  #bkOv -> renamed bkgo; `.big` -> bkbig. BULK CASE: faces you, thumps on each beat, latches flip one by one, lid swings toward
  the back, opCaseFill puts one 3D package per pack (opPack: mylar/pouch bags, gummy/cart boxes from pkgCanvas art) in rows that
  pop up; then opCaseDone -> the normal bkPacks cards under the shrunk case (#bkOv.d3open). PACKS: jar keeps its pop, GRINDER
  grinds then the lid flips off, KING TUBE: push-and-turn, cap flies, a joint launches, lights, smokes; the item rises in 3D
  (opModel: gun wearing the camo / charm / swatch) and the card shows beside it (#pkOv.sj3-done grid). sj3Frame skips its shared
  states when M.own(dt,t) returns true, SJ3.preRender = opTick, SJ3.camV = camera offsets; safety timers are stall-based (skip
  when SJ3.manual). Pictures: test/_open3d.js WHAT=case|jar|grinder|king. s_bulk checks the case overlay stays opaque.
- 1.2.134 PUBLIC (owner: "start making 5000 different cosmetics, expanding upon some of the rarer items ... once done send out that
  update"). cosm4.js (after shop): cosm4Make(COSM) runs in progress.js right after cosm3Make. THE VAULT = exactly 5000 variants of the
  game's EPIC/LEGENDARY camos, finishes, charms and banners (493 "lines"; no secret/prime/grind/gold/diamond/level/prestige/trophy/
  grow/pack-master/sticker items). 24 styles ST (NOCTURNE ... SUNSET) recolour g.c / line / nebula / skin glow / banner em; style
  rounds go over every line (legendary lines first) until 5000, ~10 per line. Ids 'v4_<base>_<style>', rarity from a hash of the id
  (stable across versions); legendary lines 55/30/15 (L/E/R), epic lines 12/50/30/8; anim only on legendary; gold hues -> no metal;
  names unique (II/III). Items carry c4:1 and ln (base id); all are in BOX_POOL. COS4 {items, lines, byLine}. Shop tab THE VAULT
  (SH_TABS splice; shRender wrapper; actions rw-v4-line-<id> / rw-v4-back / rw-v4-more). Test s_vault (+ pictures).
- 1.2.133 PUBLIC (owner said send it) (owner sent 5 pictures: a black hard case + weed packaging; "make the box look like the first image ... when you open
  it you see weed themed packaging ... then you get your reward"; our own designs/names only). pkgart.js (after sj3d, before bulk):
  sj3Case() = 4th sj3d model 'case' (rugged black case: ribs, 2 latches hinged at the bottom, handle, red-ring valve, rear hinges,
  STASH CASE plate, size sticker M.setLabel(name, sub, col), pick foam, egg-crate lid foam, 7 packs hidden in the foam). Hinge
  models use hooks in sj3Frame: M.hinge, M.latch(a) (charge rattle), M.unscrew(u) (latches flip, lid cracks), M.popAnim(u) (lid
  swings back, packs rise), M.reset. sj3Run(maxR, ovId, onDone) = the shared opening (beats, open, pop, onDone ~1 s after the pop;
  a safety timer calls onDone anyway). sj3Snap(id, col, key, pre) caches per key (case_<bulk id> with its sticker). pkgCanvas(type,
  seed) 300x400: 'mylar' (common: black smell-proof bag, 58-62% HUMIDITY, icons, window of buds, tear line + scissors), 'pouch'
  (rare: STASHIES dessert flower pouch, 3.5G), 'gummy' (epic: SOUR STASH GUMMIES, 100MG), 'cart' (legendary+: holographic
  CLOUD CARTS box with a cartridge window); pkgFor(item) by rarity, window.PKG_URL. bulk.js: shelf cards show the 3D case picture;
  #bkOv (z-index 300) has a live 3D case (.bk3c, class d3) -> click -> sj3Run -> bkPacks: each card is its pack (two clipped
  copies: top 8.6% tears off .tear, the bag drops .flip, the reward card rises). Test s_bulk; pictures test/_case3d.js (CASE=id).
- 1.2.132 PUBLIC (owner said send it) (owner: change the loot boxes into bulk "flower packs like real dispensaries ... a case of packs with lower odds,
  cheaper, you get more"). bulk.js (after sj3d): a renderRewards wrapper replaces the .rw-boxes block (and its header/refund line)
  with BULK CASES: THE EIGHTH 3 packs 1,200 / THE QUARTER 7 for 2,400 (1 rare+ guaranteed) / THE HALF 15 for 4,500 (1 epic+) /
  THE ZIP 32 for 8,000 (1 legendary). Each pack is openBox() on hidden box ids BOXK.bulk (STANDARD odds, cost 0) and the last
  one on bulk1-3 (that rarity or better, same proportions, the two tiny top entries unchanged), so every box rule still applies;
  the case is paid once. Overlay #bkOv: a cardboard case with jar pictures (sj3Snap), click (rw-bk-crack) -> cards flip lowest
  rarity first, summary NEW / DUPLICATES +DZ / BEST (best NEW item, bkBest), EQUIP BEST (pk3Equip; per-gun items via the old
  rw-box-equip). Pass box tokens show as FREE PACKS FROM THE PASS (rw-tok-*). The old rw-box-* actions still work (s_locker,
  s_primepull call them through actions()). Test s_bulk (prices, counts, guarantees, pictures).
- 1.2.131 PUBLIC (owner said send it) (owner: "make the packs the more premium option compared to the loot boxes"). Packs cost more than the boxes and
  are better: STASH PACK 900 DZ 40/38/16/6 (STANDARD box 500), GRINDER 2,000 0/55/32/13 (ELITE 1,200), KING TUBE 4,000 0/0/65/35
  (PRESTIGE 2,500). Packs NEVER give a duplicate: stpPick(odds) (cosm3.js) takes an unowned item of the rolled rarity, else the next
  rarity up, then down; a dupe only when everything in range is owned. Earned packs (PROG.pkt) use the same roll. PREMIUM / NEVER A
  DUPLICATE / BETTER ODDS chips (.stp-prem) and a sheen on .stp/.sjp; the box header says LOOT BOXES · THE BUDGET OPTION. Boxes
  unchanged. Test s_sjpacks (prices, no dupes, rarity floors).
- 1.2.130 PUBLIC (owner said send it) (owner: "make the jar super detailed and add two more types of packs"). sj3d.js rewritten around 3 models on one
  stage (SJ3.models jar/grinder/tube, sj3Use(id); each {g, lid, lidY, mouth, beamW, look, dist, camY, turns, rise, fly, push}):
  stage = dark pedestal with a rarity-lit edge, dust motes, beam/sparks/smoke. JAR detail: rolled lip, thick base, neck thread,
  smudge roughness, ~60 buds merged into one mesh (sj3Merge: bodies + sugar leaves + orange hair tubes) + frost Points, printed
  label (leaf logo sj3LeafLogo, small print, barcode), holo seal, knurled lid (sj3Knurl), embossed top, foam liner, a SEALED strip
  that tears. New packs SJP: GRINDER PACK (600 DZ, odds 0/70/24/6, 4-piece purple grinder, teeth + ground flower inside) and
  KING TUBE (1500 DZ, odds 0/0/80/20, pre-roll tube, push-and-turn cap, the pre-roll slides up). Cards .sjp-row are appended to
  stpHtml (wrapper); actions rw-sjp-<id> (lockerAct wrapper) -> sjpOpen -> pk3Reveal with p.model; #pkOv data-model. DZ only;
  earned packs still open the jar. Snapshots per model (SJ3.imgs). Orange materials are kept dark (ACES turns bright orange cream).
  Tests: s_sjpacks, pictures _jar3d.js (PK=grinder|king, RAR=0-3).
- 1.2.129 PUBLIC (owner said send it) (owner: "make the jar 3d and make the open animation a lot better"). sj3d.js (after cosm3): its own small three.js
  renderer (preserveDrawingBuffer, ACES, PMREM studio env) draws a real 3D jar: lathed clear-coat glass, 42 lumpy vertex-coloured
  buds, navy label canvas, seal, ribbed navy lid with STASH on top, floor glow. pk3Reveal wrapper puts a live canvas (.sj3c,
  copied from the renderer each frame, radial CSS mask on the edges) in #pkOv for p.stash; pk3Crack wrapper: CHARGE beats
  (620 ms per rarity step, colour/rattle/sparks/camera creep), UNSCREW (2 turns, 1 s), POP (lid flies, beam, 160 sparks, smoke,
  flash .sj3-flash, shake), the item card 950 ms after the pop. sjHtml wrapper = a cached PNG snapshot (sj3Snap) on the PACKS tab,
  CSS jar if WebGL fails. Points need frustumCulled=false. Tests: window.SJ3_GET / SJ3_STEP(sec) (stops the loop, steps at 60 fps);
  pictures test/_jar3d.js (RAR=0-3).
- 1.2.128 PUBLIC (owner said send it) (owner sent a picture of a real brand's flower jar: "make the stash pack look like this + an opening animation";
  made our own design, no brand name/logo). cosm3.js sjHtml(): a CSS glass stash jar (.sj: navy ribbed screw lid "STASH", glass
  body with buds + hairs/frost, navy PREMIUM FLOWER / STASH label, round seal STASH PACK / 1 PULL / ANY ITEM, glow = --gc), used
  on the PACKS tab (.stp-pack) and in the #pkOv overlay when p.stash (#pkOv.stash): shake = sjTwist while the rarity colour
  climbs, then .open = sjUnscrew (lid twists up and flies off), sjPuff smoke (7 puffs), sjBeam light column; the item shows
  1.5 s after the open (event bundles keep the old box). Pictures: test/_jarshot.js (freezes the CSS animations to step frames).
- 1.2.127 PUBLIC (owner said send it) (owner: "make the packs in the store like the packs in R6 like the alpha pack, and bundles be like the packs you
  have now"). cosm3.js: THE STASH PACK (STP, stpOpen/stpRoll/stpHtml): one pack for every shop item (BOX_POOL minus stickers),
  COMMON 60 / RARE 27 / EPIC 10 / LEGENDARY 3, duplicates pay RAR refund back, 250 DZ or earned by playing (PROG.pkt, the
  PROG.pkc chance); it heads the PACKS tab (#rwBox .stp, actions rw-stp-open / rw-stp-buy) above the old chance boxes and opens
  in the same #pkOv crack overlay (pk3Reveal(p, it, fin, dup), p.stash). The 12 event packs are EVENT BUNDLES on the BUNDLES
  tab (pk3Html, PULL 250 each, every pull new, MASTER on completion; no free opens: rw-pkf-* now opens a STASH PACK), theme
  bundles below them. Featured hero says FEATURED BUNDLE / PULL ONE. Tests s_cosm3, s_shop updated.
- 1.2.126 PUBLIC (owner said send it) (owner sent 3 pictures: make GOLD / DIAMOND / the last mastery look like them): mastery.js (after gfxfix) gives
  g_gold / g_diamond / g_nova new g/m (MASTERY) and paints them itself (cosmPaint wrapper, types mgold = polished gold with
  scrollwork, mpave = jittered-grid crushed crystals with 3 faces, seams, pale rainbow stones and twinkling sparkles, mswirl =
  domain-warped blue/purple swirl with glowing ridges, scrolling). cosmMat wrapper sets envMapIntensity and tints pbr.js's
  white-blue fresnel rim with the camo colour (side-on faces were washing out to white). Cached COS_TEX/COS_MAT for the three
  are cleared at load. Pictures: test/_mastshot.js (MC = JSON [[camo, gun], ...]), test/_novadiag.js.
- 1.2.125 PUBLIC (owner said send it) (owner: prime video when bought; "i dont see the camo master camos in the test" -> both kinds): shBuy plays
  playSecretReveal(c.id) after buying a c.secret item (box drops already did). TEST APP only (shTestDz): shTestGrind owns every
  grind camo (g_m0-7, gold, diamond, nova) on every gun once a launch; shMastersHtml = PACK MASTERS row on FEATURED (the 12
  COS3.packs[].fin, 3,500 DZ each). window.SHT_GET for tests. Tests s_prime (video), s_testmasters.
- 1.2.124 PUBLIC (owner said send it) (owner: "add a prime camo into the shop for 5 minutes only in test app"): shop.js end - SHP {id, end}; when
  shTestDz() the FEATURED tab shows a LIMITED PRIME strip (shPrimeHtml: a random unowned r 5 camo, 25,000 DZ via SH_PRICE[5],
  clock from the first shop open of the launch, 5 min); shBuy refuses r >= 4 items unless shPrimeLive. window.SHP_GET for tests.
  Test s_prime.
- 1.2.123 PUBLIC (owner said send it) (owner: "in the test account give me infinite money"): shop.js end - shTestDz() is true only when
  window.ASHFALL_APP.channel === 'test' (or window.SH_TESTDZ for tests); every second PROG.dz is topped back to 999,999,999
  and saved. The live app never runs it (its channel is not 'test'). Test s_testdz.
- 1.2.122 PUBLIC (owner said send it) (owner sent a picture of a dark skin-marketplace site: "make it like this"). shop.js render rewritten (logic kept):
  #shLeft sidebar (wallet, STASH PACKS + chance, DEAL OF THE DAY, LAST PULLS), filter bar (search + TYPE/RARITY/PRICE/SORT selects,
  data-shf; typing on FEATURED jumps to the EVERYTHING tab), hero banner with the featured pack's top camo on a gun + a CTA strip
  (OPEN FREE / BUY A PACK / GET THEM ALL), #shSide BEST DEAL card (the deal of the day, or the selected item), HOT DEALS and grid
  cards (.sh-c: name, rarity, -% badge, the gun WEARING the skin, struck-out price, VIEW + BUY; rw-sh-qb-<id> buy (twice =
  confirm), rw-sh-qe-<id> equip). Navy panels, blue .sh-b buttons, orange discounts. Gun pictures: gunPic(gun, camo) / charms
  gunPic(gun, null, null, charm) on a showcase gun per item (SH_GUNS, hashed); thumbTick wrapper also runs on the shop screen and
  swaps img[data-pk] when the render is cached (this container renders ~1 gun a frame; a real GPU several). New tab EVERYTHING.
  __A.THUMB_GET / thumbTickL / thumbOneL.
- 1.2.121 PUBLIC (owner said send it) (owner: "make the rewards tab a shop" -> "make the shop like in Rainbow 6 but with what we have"; storefront layout,
  our items, DZ only - no real money). shop.js (after cosm3): the REWARDS screen is the SHOP (tab label, title; texts that said
  REWARDS now say SHOP; lang.js has SHOP). shLayout() rebuilds #rewards .rw-body once into #shMain + .sh-sec[data-sec] (packs
  holds #rwBox, free holds #rwDaily + #rwTrack, so the old renderRewards still fills them) + #shSide (detail panel); renderRewards
  wrapper = shLayout, original, shRender. Tabs SHOP.tab feat/packs/bundles/skins/charms/banners/free (rw-sh-tab-*). FEATURED:
  hero = pk3Featured (BUY / OPEN FREE / BUY THE WHOLE PACK = left x pack price x 0.8, grants the MASTER), DEAL OF THE DAY (epic+,
  x0.6) + 6 daily deals (x0.85) seeded by the date (shDeals), 3 bundles of the day. BUNDLES: one per c3 colour theme (2 camos,
  finish, charm, banner) at 70% of the unowned items' price. Browse = BOX_POOL by kind, search SHOP.q, rarity SHOP.rf, 60 at a
  time (rw-sh-more). Direct price SH_PRICE 400/900/1800/3500. Every purchase is PURCHASE -> CONFIRM (SHOP.conf); EQUIP by kind
  (shEquip). Test s_shop (every tab, buy/confirm/equip, bundle, whole pack, filters, pictures). __A.SHOP_GET.
- 1.2.120 PUBLIC (owner said send it) (owner: "packs like they are in Rainbow 6 and cheaper than boxes"; original names/look, mechanics only). cosm3.js
  pack shop rewritten: STASH PACKS are EARNED BY PLAYING - progMatchXP wrapper -> pk3AfterMatch(won): PROG.pkc chance (start 2%,
  +2% after a loss/draw, +1.5% after a win; every win rolls it; a pack resets it to 2%, 100% is certain), PROG.pkt = packs to
  open; the results screen shows #pkRes (showResults wrapper, from PK3.last). Earned packs open on any event pack ("OPEN FREE",
  rw-pkf-<id>); buying is 250 DZ (featured 188; the cheapest box is 500). Opening is its own overlay #pkOv (no reel): click the
  pack (rw-pkcrack) -> it shakes while --gc climbs RAR colours up to the item's rarity -> lid flies off -> item card; EQUIP
  (rw-pkeq) puts it in the slot for its kind (equip.all / chm.all / stk.all / banner). Every pull is unowned; finishing a pack
  adds its MASTER on the card. FIXED: the locker filter buttons were data-act lk3-* which ui.js never routes (only lk-/rw-);
  now lk-3r0..3 / lk-3ra / lk-3new. __A.PK3 has after/st/crack/equip/close.
- 1.2.119 PUBLIC (owner said send it) (owner: "add 1000 new skins and charms and cosmetics with event packs and more"). cosm3.js (after progress2):
  cosm3Make(COSM) is called from progress.js right before `const COS = ...` (a hoisted function; it uses no top-level consts of
  its file; `var COS3` has no initializer so it is not reset). Exactly 1000 items, ids c3_/c3s_/c3c_/c3b_ (general, c3:1, in
  BOX_POOL) and pk_<pack>_* (ev+pack, not in boxes): 360 camos (15 themes TH x 24 patterns), 160 finishes, 160 charms, 80
  banners, 12 EVENT PACKS x 20 (19 pulls + a MASTER finish on completion). Rarities 0-3 only; no gold-looking metal (finishes on
  hues 20-60 get metal 0.25, coins/crowns never metal). Pack shop on the REWARDS screen (pk3Html after renderRewards, actions
  rw-pk-<id> / rw-pks-<id> via a lockerAct wrapper): a pull is a BOXK['pk_<id>'] + BOX_FORCE so boxOpen's reel/reveal is reused;
  rollBox wrapper fills the reel with pack items; every pull is unowned; cost 800, the FEATURED pack (season by month, else
  weekly rotation) 600. Packs push TRACERS + KILLFX entries with need 'pack:<id>' (styleOk wrapper; progress2's needTxt const
  calls pk3Need). LOCKER: renderLocker wrapper adds search (LK.q), rarity filter (LK.rf), NEW (PROG.seen), count; lk3Filter
  hides tiles. __A.COS3_GET / __A.PK3. Test s_cosm3 (all 1000 draw, charms build, packs complete, pictures).
- 1.2.118 PUBLIC (owner said send it) (owner: "optimize everything you can"). test/_passcost.js times every drawing pass with a 1-pixel readback
  from the screen after each (gl.finish does NOT wait in this software renderer) and subtracts nested passes: on ULTRA the sun
  SHADOW MAP was ~75% of the drawing work on every map, the final post pass ~13%, bounce light ~8%, the world itself small.
  optshadow.js (after gfxfix, before gfxperf): S1 shadow cache - a renderer.shadowMap.render wrapper (only when it is given
  lights; three calls it for every post pass too) skips the redraw when nothing changed (osChanged: sun/box, every visible
  castShadow mesh's matrixWorld + instance version in a WeakMap of Float64Array - Float32 never compares equal -, caster count;
  skinned meshes inside the box = 'character' (<15 m every frame, farther every 2nd), small movers (<0.75 m) every 4th frame,
  a refresh every 60 frames). S2 updateSunFollow replaced: the box moves in 4 m steps and is 4 m bigger. S3 bounce light every
  2nd frame (GP.morePasses wrapper; GR.giOk). S4 soldiers: the 'skin' SkinnedMesh gets a 2.4 m bounding sphere and frustum
  culling while alive (osSkins in a tick wrapper; bodies in `dying` keep it off for ragdolls). Measured: alone, 118 of 120 shadow
  redraws skipped looking around or walking; a match: ~31% fewer draw calls on average (229-319 -> 90-324 by direction).
  A per-map reflection-map cache was tried and removed (no gain). Tests: _shcache.js (skips + same picture), _tris.js
  (heaviest meshes), _passcost.js. __A.OS_GET.
- 1.2.117 PUBLIC (owner said send it) (owner: "small black lines, like film grain, but grain is off"). test/_noise.js (fine-noise score + crops, one
  effect off at a time; NSETS env = JSON of setting sets, MAPS, VIEWI) found it: ULTRA+ had the UPSCALER on (QUALITY 77%: a
  checker pattern from the scale, CAS sharpening stacked on the normal sharpen = dark edge halos) and CHROMATIC ABERRATION on
  (colour fringes on edges). gfxfix.js: ULTRA+ now has upscale 'off' and chroma false (switched once for ULTRA+ players,
  S.fix117); GP.onFinal wrapper sets sharp 0 while the upscaler is on; gfxrt.js casK 0.15/0.3/0.45 (was 0.5/0.75/1).
  TEST NOTE: window.__A.applyPreset is the core.js original (ui.js builds __A before gfxpost/gfxlight/gfxchar wrap it), so
  it does NOT apply the effect presets: use __A.applyPresetL(k). Earlier picture tests that called applyPreset('ultraplus')
  really ran MEDIUM-like effects.
- 1.2.116 PUBLIC (owner said send it; includes 1.2.114 + 1.2.115) (owner: textures glitch while looking around; guns look see-through; gun too bright, camo glows; stuttering).
  gfxfix.js (loaded before gfxperf): ULTRA+ had MOTION BLUR 'low' (smears while turning) -> off in GP_PRESET.ultraplus and once
  for ULTRA+ players (S.fix116). Gun: vmSun 1.2 (was 1.6), gun materials envMapIntensity x0.6 (userData.gfEnv, via a
  gmPatchGun wrapper), camos/skins (cosmMat wrapper) env 0.55 and emissive x0.35 incl. COS_ANIM base; gfxmat gun wear edges
  subtler. SEE-THROUGH GUN: gfxpost's depth effects (AO/SSR/fog/shafts/GI/RT/DOF) used the world depth behind the gun; the gun
  mask (GP.mask, half size now) is drawn every frame and the final shader keeps l0 where the mask is (vmK). STUTTER (shader
  compiles mid-match, found with test/_stutter.js + test/_firsts.js): gpFin variants are cached (GP.finC) and DOF/ADSBLUR/
  SHIMMER no longer toggle defines; gun looks patched + vmScene compiled on equipClass/loadMap (gfxWarmGun), the scope glass
  swaps to GC.pipMat (gcPipMat) instead of editing VM.lens, scope picture every 2nd frame; explosion rings pooled (GX.ringPool);
  rings + decal mats compiled IN THE REAL SCENE at load (gfxWarmFx; r128 bakes light count + fog into every program, a temp
  scene compiles the wrong variant). Shadows every frame on HIGH too (even pacing; cadence only LOW/MEDIUM). gfxpost light-shaft
  sun position was overwritten by a shared temp vector (fixed). Garbage measured with test/_alloc.js: ~2 KB/frame (not a cause).
  Pictures: test/_gunshot.js (TAG=before/after).
- 1.2.115 PUBLIC: owner: "when I look around the textures bug, when I stop it fixes". gfxrt.js RT buffer now reprojects its history
  (prevVP; turning keeps the average, n capped at 5 instead of reset to 0, 2 rays a pixel while moving); bounce light uses a fixed
  noise seed (no crawl). Test _rtmove.js (frame-to-frame change while turning, RT on vs off). Cause not confirmed: asked the owner
  for the preset and which setting stops it.
- 1.2.114 PUBLIC (owner asked for NVIDIA ray tracing + DLSS: impossible from WebGL, so shader stand-ins; owner said "do all"): gfxrt.js
  (loaded after gfxchar). UPSCALER S.upscale off/quality .77/balanced .67/performance .5: a postTargets wrapper shrinks POST.dw/dh;
  the final pass (gpFin, `#ifdef UPSCALE` via GP.moreFin) samples Catmull-Rom + CAS sharpening instead of FXAA; gfxpost's
  postFrame no longer skips gpFin when only the upscaler is on. BOUNCE LIGHT S.ssgi (half-size gather from GP.lin + scene colour,
  depth-aware blur, `#ifdef GI`). RAY-TRACED SHADOWS S.rtShadows: grBuild packs `boxes` into float DataTextures (box min/max,
  4 m cell grid, max 24 boxes a cell; GR.dirty on loadMap / rebuildBoxGrid), GR_TRACE = xz DDA (40 cells) + slab tests; a half-size
  pass writes r = sun visibility (past SHADOW DISTANCE) and g = sky visibility (6 m hemisphere ray), averaged while the camera is
  still (GR.n, 16 frames; 1024 in photo). RAY TRACE button in PHOTO mode (GR.photo, #grRT, 4 rays a pixel a frame, 256 = done).
  Hooks in gfxpost.js: GP.moreD / moreFin / moreU / morePasses. GP_PRESET: ULTRA = bounce light, ULTRA+ = all three (QUALITY
  upscale). post.js POST_OK no longer skips post in the benchmark. Test: _rtcmp.js (SETS=new,rt,up,photo MAPS=..).
- 1.2.113 PUBLIC (owner said send it) (owner: "60 graphics things + 60 ways to optimize" -> "do it all and show pics"). Files load at the end of
  build.sh: gfxpost, gfxlight, gfxmat, gfxatmo, gfxfx, gfxchar, optdraw, optmore, gfxperf (gfxperf last: its renderer.render /
  tick / renderFrame timing wrappers are outermost).
  gfxperf.js O1-O5: BENCHMARK TOUR (pfbTour: BENCHX.map + BENCH_DUR in bench.js, 3 maps x 12 s, SCORE = (avg*0.6 + 1%low*0.4)*100,
  history ashfall.bench.v1, action 'perf-tour'), frame breakdown PF {logic, scene, shadow (renderer.shadowMap.render wrapped), vm,
  post, gpu}, renderer.info.autoReset = false and reset once per renderFrame (the counts were only the last pass before), GPU
  time from EXT_disjoint_timer_query_webgl2, AUTO steps the preset down after 40 s under 40 FPS (S.autoTier/autoGpu/autoSteps).
  gfxpost.js (A1-3, A10, B12, C21, C27, E45, F51-60): postTargets wrapper gives POST.rt a DepthTexture (no MSAA, FXAA instead)
  when a depth effect is on (GP_DEPTH); renderer.render wrapper copies depth to GP.lin (linear metres, half size, half float)
  right after the world and before the gun; passes AO (+contact), shafts (quarter), SSR, DOF (menus/photo; ADS gun blur via a
  vm mask), motion blur (full size, camW/prevVP); gpFin builds the final shader from post.js's fin with string replaces and
  #defines per setting (AO SHAFTS SSR FOG DOF ADSBLUR LENS CA FILMIC SHIMMER). New settings ao/shafts/ssr/hfog/dof/mblur/lensFx/
  chroma/tone (GP_PRESET per tier), presets ULTRA+ ('ultraplus') and LOW+ ('lowplus', optmore). GP_GRADE per-map tint.
  Night vision when scoped on night maps, damage edges, low-health blur, flashK (lightning), shim[4] (heat shimmer).
  gfxlight.js: sky shader adds stars/moon/low-sun (skyMat uniforms night/moonDir/low set in an applyEnv wrapper), night lamp
  flicker/broken (lampLight wrapper GL.lamps), neon spill (batchAdd wrapper records emissive spots; 3 pooled PointLights,
  DYNAMIC LIGHTS setting), indoor light (roof test via groundAt above the camera; scales hemi + exposure, never replaces).
  gfxmat.js: gmPatch on MAT (detail, cavity on brick/stone, wet + puddles + settling snow gated by a roof height map GM.roof
  built per map from groundAt), gun wear + fight grime (VM materials), glass, reflection map with ground + horizon, grime decals
  (merged, gmMerge), screens. gfxatmo.js: rain splashes (instanced), lens drops canvas, smoke extra/lit puffs, dust motes, cloth
  wind (MAT keys festBanner/awning/cloth...), paper, heat shimmer sources, lightning; GA.forceWx overrides ambPick (tests).
  gfxfx.js: muzzle smoke, more impacts by material, casings roll, explosion ring/dust/smoke + shake (S.shakeFx), fire smoke,
  decals shrink after 25 s, footprints (instanced), tracer glow + trails, additive effects toneMapped=false.
  gfxchar.js: soldier shader (skin/cloth/gear by colour) + rim, idle sway, scarf tail + eyes + head turn (HIGH+), live scope
  glass (S.scopePip renders the scene into VM.lens's emissiveMap), zombie skin + eyes, footstep dust/splash.
  KNOWN: muzzle light (fx.js), reload hands (game1.js), breathing (animEnemy), mipmaps, decal pooling, GPU choice were already there.
  Tests: s_gfx1 (counters/breakdown/tour), s_gfx3 (weather in a match), s_gfx4 (bots/effects), _gfxcmp.js (SETS=old,new,ao
  MAPS=.. SKY=1 RAIN=1 pictures), _optbench.js (fixed views: draws/tris/CPU ms per map + logic ms per tick).
  1.2.113 also has the optimisations: optdraw.js: flushBatches wrapper chunks heavy batches (>20k tris) into 80 m squares on maps
  wider than 150 m; odScan after a load: auto-instances identical small loose meshes (r < 1 m, 4+, no name/userData) and
  size-culls the rest; far-soldier detail + every-3rd-frame animation; grass shader shrinks far blades; particles (spritePool
  sprites and chunkPools meshes) drawn through 2 + 7 InstancedMeshes (originals hidden each frame); HORDE base pieces merged
  by material when settled (OD.hhGroups); shadows every 2nd frame below ULTRA; map lamps > 8 pooled to 6 nearest real lights;
  OD.lt = load-time breakdown per step. optmore.js: see its header (LOW/MEDIUM lite patches, renderer.compile at load,
  mediump passes, sharpen by resolution, no AO/SSR while scoped, decal texture cache, MEMORY info row, 32-voice sound cap,
  off-screen animation skip, unfocused-window frame cap, slow-part hints, LOW+). Terrain tiling was tried and removed (more
  draws, no saving: STASH ISLAND's triangles are terrain 97k + tree canopies 83k + grass 38k).
- 1.2.112 PUBLIC (owner said send it) (batch D = 29-36, the last of the owner's G/F/E/D picks): hhmis3.js + map_funfair.js. horde.js hhRun/hhHunt now
  read sets HH_RUNK / HH_HUNTK (stealth joins RUNK, escort HUNTK). New kinds: escort (H.svan drives on its own toField,
  stops while a burnout is within 3.2 m, mobs e.obj = van), twin (H.plant2 with its own field; hhMob wrapper sends half
  the mobs to it; either at 0 = loss), race (H.t 180, waves 3, +150 mats, 15 s preps via a hhWaveDone wrapper), retake
  (plant 35%, 12 e.retakeMob round it, H.t held until they are gone), stealth (hhSupplySetup run as 'wild', night, crew
  removed, e.sleep mobs by the plants (not within 16 m of the start); hhMobTick wrapper keeps them asleep; wake on
  distance (2.6 m crouched / 4.5 m), damage, or a shot (shoot wrapper, 26 m); H.quiet = +40% pay), endless THE LONG NIGHT
  (lobby button; waves 999, 25 s preps, boss every 5th via a hhWaveList wrapper, the plant's death = hhEnd(true) with pay
  x waves/5 through a hhPlantHit wrapper, s.longBest). H.noRec restores best/unl for endless and expedition missions.
  EXPEDITIONS HHM3.exp (3 missions on different maps; win -> the next starts 8 s after the results; 3 wins = cash x3;
  leaveGame ends it). HH_MISSIONS is 60: the old 28, then escort/twin/race/retake/stealth for the 4 old maps (28-47), then
  all 12 types on funfair (48-59). map_funfair.js THE OLD FUN FAIR (hidden + hhOnly; pickMapFor lets hhOnly maps load in
  hh): midway booths, carousel, big wheel, funhouse maze, coaster on pillars, ffMaterials (canvas sign). Test s_horde13.
- 1.2.111 PUBLIC (owner said send it) (batch E = 37-44): hhgear.js. Heroes BOTANIST (hhRate x1.25, plant heals near you, BLOOM) and ENGINEER (25% of a
  trap craft back, hhTrapDmg x1.2, DRONE: HHG.drone shoots the nearest burnout, by 'drone') via a hhAbility wrapper.
  OUTFITS s.outfit tint VM.sleeve/VM.glove while in HH (restored in hhClear). WORKBENCH: GUN MODS g.mods mag/scope/glue,
  SPECIAL AMMO s.ammo packs + s.ammoSel (H.ammo: fire = e.burnT, shock = 40% to the nearest other mob, sap = slow), CREW
  KIT s.ckit (crew maxHp +25%/lv, e.hhDmgK +15%/lv applied when the bot is `by`, botApplyGun + botGunVisual). GADGETS
  s.gadget (sprinkler/grapple/decoy, 2 a mission, key 'plate' = 4 / pad D-DOWN unless at an empty plot). BUDDY THE DOG s.dog
  (zdogRig + animDog, not an enemy; fetches H.loot orbs to you, barks + pingAdd 'BUDDY'). MORALE s.morale (+8 win, -12
  loss, FEED THE CREW +15; >=70 acc x1.1 work x1.3, <=30 acc x0.85 work x0.8). Test s_horde12.
- 1.2.110 PUBLIC (owner said send it) (owner's second 60, batches G + F; the owner picked G, F, E, D): hhqol.js (53-60): drawRadar wrapper (pieces,
  props, plant, mobs), wave preview H.nextQ (hhWaveList wrapper hands the rolled wave to hhStartWave; #hhPrev), damage
  numbers on in HH (brfgNumsOn), red cost .hhq-no + base edge ring (HHQ.ring), CUSTOM GAMES s.cus (waves/speed/mats, half pay,
  best/unl restored in a hhEnd wrapper, mats taken back at the end or in hhClear), SAVE BACKUP DZH1- codes (hhqExport/
  hhqImport; old save in ashfall.hh.bak), finished pieces get matrixAutoUpdate=false (no measurable change in this
  GPU-less container), TYPE MARKERS s.marks (canvas sprite badges per kind/trap; default on with a colour filter).
  fieldup.js fuOn is off in HH. hhprog.js (45-52): THE HORDE TRACK s.tx/s.tclaim (HHP_REW 50 tiers, outfits out1-5 at
  10/20/../50), HORDE trophies pushed into ACH (counters hhw/hhk/hhboss/hhcook/hhlv/hhcash/hhgrown/hhbuilt/hhcoop/hhpres/
  hhbook), COLLECTION BOOK s.col/s.colPaid, prestige s.hpres (hhPrice/hhGive wrappers +10% each), seasons hhpSeason()
  (HHS.force; strains frost/sun; snow/firefly Points; tinted mobs e.season; event seeds on wins), co-op extras through
  HC.extra (merged into hcPublish) + hcExtraRead(R, pr) (called from hcRead): lk likes (s.likes), gv gifts, rc/rd ready
  check, kick, pg pings. Leaderboard hz has 7 fields now (likes, prestige). FIXED: onKill's feed line crashed on HORDE
  kills by the player (e.type undefined) - every burnout the player killed raised the red error box.
  Tests: s_horde10, s_horde11, mp_hhcoop2.
- 1.2.108 + 1.2.109 PUBLIC (owner said send it; 1.2.102-1.2.107 too) (batch G = 56-60, the last of the 60): hhcoop.js HOTBOX HORDE CO-OP (up to 4; HOST CO-OP / JOIN code box in the HH
  lobby, P2P.aside('code','horde','hh'+code)). The host runs everything; a startMatch wrapper publishes st/gid/k/mp; friends
  follow with cfg.hcClient (H.client, phase 'client': no spawning, waves, raids, stations, plots or moving things). Host sends
  en (burnouts + nests as [id,x,z,y,yaw,kind,hp%]), pc/pv (piece records, synced by hcSyncPieces), ui (the top bar), bl (base
  props; a visit loads them through a hhLoad wrapper, H.noSave). Friends' hits = hs records, their builds = br requests (the
  friend pays). Avatars of friends on the host are makeEnemy + entry + e.net (bots skip them), pushed into enemies so burnouts
  target them; damageEnemy on an avatar becomes ht -> hurtPlayer on that friend. Friends replace crew bots. hhEnd on the host
  -> st 'done' -> friends run hhEnd for their own pay. hhpolish.js: LEADERBOARD tab HORDE (friend card hz = [earn, best diff,
  cleared, wins, kills]; s.earn counted in a hhSave wrapper), sounds (cash register, build clunks per material, trap snaps,
  wave horn, plant alarm, level-up jingle), FIRST STEPS card on first hhOpen (s.tutSeen) + #hhTut checklist in the base
  (s.tut, s.tutDone = +$500). Tests: s_horde9, mp_hhcoop (real WebRTC, 2 players).
  CONTROLLER pass (hhpad.js, replaces hhPadTick): outside build LB ability, D-UP crew orders (stkUse wrapper), D-DOWN seed strain at
  an empty plot; build mode D-LEFT category, Y material/turn, LB pick up, RB repair/upgrade (nadeHold blocked), LT door/window,
  B paint, VIEW undo, hold RT to drag; fuUse is off in HH (D-RIGHT is build); pad hints rewritten in a hhDomTick wrapper;
  station menus keep focus on redraw; B closes hhMenu / mission map / first-time card (padCloseBtn). core.js actName had
  'BUTTON undefined' on a pad for use/build/prone/heal: PAD_ALIAS maps them. Test s_hhpad (fake gamepad; taps must be long
  in this container, and aiming at new pieces needs rendering on).
- 1.2.107 PUBLIC (batch F = 45-55): hhhero.js. s.hx hero XP (hhHLv), s.sk[hero] armor/fire/craft (lobby hh-sk-*), abilities on
  FIELD (T) hhAbility (HH.abT, HH.burstT), crew orders on STREAK (X) HH.order -> hhGoal wrapper sets e.hhTask, hhCrewWork does
  harvest/fix/water. HH_GUNS gid (xbow/dmr/gl/bong; launchers equip as secondary), g.perk, repair, s.melee (HH_MELEE). Survivors
  s.surv (+3 per rescue win, NPCs at base, +5% buds each). Crew names s.crewN / levels s.crew. FIXED in match.js botGoal: M.hh was
  missing from the m2Goal condition, so crew bots never used hhGoal before. Supply extraction radius 6.5 m. Test s_horde8.
- 1.2.106 PUBLIC (batch E = 36-44): hhmis2.js. HH_MISSIONS is 28 (per map: defend, supply, wild, rescue, truck, signal,
  nests; stackyard defend = 7). hhHunt(kind) (horde.js) = no plant, phase 'run'; mobs use e.obj (target object with its own
  field) and hhObjHit. rescue (H.growers follow via navDir), truck (H.truck rolls on its field while you are within 12 m;
  mobs within 3.2 m hurt it), signal (H.boxes, 4 min), nests (hhNestMake at 4 spots). hhHuntSpawn trickle. H.mod daily
  modifier (hhModOf), daily mission (hhDailyMi, s.dailyDone), s.nightMis (hhNight), weekly s.wk (hhWk/hhWkAdd, claim in the
  lobby), mission map overlay (hhMissionMap, lobby MAP button). Test s_horde7.
- 1.2.105 PUBLIC (batch D = 29-35): hhmobs2.js. HH_KINDS shield (damageEnemy wrapper: x0.15 from the front), thrower (spit
  with q.rock / q.pdmg), bigbaked + cougher (mini: waves 3/4 via a hhWaveList wrapper; cough in a hhTick wrapper), rootking
  (raid to lv 5: roots slow, calls burnouts). Elites e.elite fast/armor/regen (10% from wave 2). NESTS: fake enemies
  {nest, rig:{hits:[pod]}} on each rift in defend + raids (hhSetup/hhRaidStart wrappers); hhNestHit intercepts damageEnemy;
  closed rifts skipped by hhPickRift (horde spawn line). Loot orbs dropped in the damageEnemy wrapper (hhLootDrop), picked
  up in the hhTick wrapper. Test s_horde6.
- 1.2.104 PUBLIC (batch C = 21-28): hhtraps2.js. HH_TRAPS pusher/ceilzap (hhSpec+hhValid wrappers: needs floor f(ix,iz,lv+1))/
  gas/turret (HH_TUSES uses, own timers p.cd2 in a hhTrapTick wrapper; turret uses gridClear LOS + addTracer) and barricade
  (wall-like piece from crafted stock, mat wood, removed after 12 s, never saved). hhTrapDmg(e, dmg, p) * (1 + 0.35 * s.tlv[id])
  (WORKBENCH TRAP LEVELS). Combo: damageEnemy wrapper x1.5 when e.slowT > 0 or e.inResin. Build-mode uses tags (hhMarkers).
  Closing a menu in the headless test leaves the game paused (no pointer lock): tests set G.state = 'playing' after it.
  Test s_horde5.
- 1.2.103 PUBLIC (batch B = 11-20): hhbuild2.js. Pieces half/rail (wall slots, h 1.5 / 1.0) and roof (thin walkable steps hidden
  under a sloped slab); horde.js hhPieceMake/hhSpec/hhAim/ghost know them. Wall rec.v (1 doorway, 2 window: hhWallParts),
  rec.c paint (HH_PAINT) via a hhPieceMake wrapper; build-mode keys STREAK=edit, PRONE=paint, U=undo (HH.undo from a hhPlace
  wrapper); drag = HH.drag (set in horde's mousedown) + hhTick wrapper. PLANS: blueprints s.bp[1-3] (hhBpSave/hhBpBuild),
  s.nightRaid (hhNight, 25% off), hhDefScore (also in the base HUD). Decor lamppost. Test s_horde4.
- 1.2.102 PUBLIC (owner: "think of 60 things" -> "do it all"; batch A = 1-10): hhgrow2.js. Plots grow step by step (st.p/lt,
  hhRate: sprinkler sp, greenhouse gh 1.4, wet wt 10 min else x0.5, bug x0.5, fed x1.5; hhGrowStep every 0.5 s), USE order:
  harvest / spray (1 sap) / water / feed. Stars hhStars -> s.bq. Hybrids 'x:a+b' (hhHybrid registers into HH_STRAINS; hhLoad
  wrapper). Props cure (s.cure, s.cbud), kitchen (s.brownie, s.eat -> 130 hp at mission start via hhTick wrapper), prices
  (canvas board), greenhouse (noBox/over). HH_BUYERS + hhPrice (day wobble, likes x1.4, stars, cured x1.5); buyer menu sell
  section replaced; hhContract (s.contract, 3 days). Test s_horde3. Batches B-G (11-60) follow.
- 1.2.101 PUBLIC (owner said send it) (owner: "add in more things"): hhmore.js. Build categories HH.cat (SWAP/Q in build mode, base only): BUILD /
  GROW (HH_GROWP: plot, sprinkler st.sp 1.3, lamp st.yb 1.3 within 3.5 m - set every 0.5 s in the hhBaseTick wrapper and
  used by hhGrowK/hhPlotUse; compost: rec.t0, hhCompostN, USE empties it via a hhMenuOpen wrapper; trimmer: hhPlotUse on
  ready plots within 5 m every 5 s) / DECOR (HH_DECOR, cost {cash}; hhPay/hhHas handle 'cash'). Bought props can be removed
  for half back (hhPropRemove wrapper). GRENADE (G) in build mode = hhFixLook: repair (5 of its material) or upgrade wood ->
  stone -> metal (piece remade). HH_KINDS drifter (fly: hhFlyTick, ignores walls) and bloater (hhBloat explodes on contact).
  Mission type 'wild' (WILD HARVEST; hhRun(kind) covers supply + wild; caches are hhWeed plants, 2 s to cut, buds + seeds).
  HH_MISSIONS is now 12 (per map: defend, supply, wild). THE BUYER's daily order (hhOrder by date; s.orderDone). Tests:
  s_horde2 (all of it), s_horde (plots are in category 1 now; defend mission index 3).
- 1.2.100 PUBLIC (owner said send it) (owner: everything movable, smaller plots placeable anywhere, smaller stations): hhbase.js PROPS (HH_PROPS
  plant/buyer/bench/plans/crate/plot; save base.props [{id,k,x,z,y,r}], plots keyed 'p<id>'; 1.2.99 grid plots migrate in
  hhBaseSetup). Props are free-placed (hhPropAim snaps 25 cm, on ground or floors; hhPropValid checks base radius, plot
  limit, every box, the player) with a walkable mkBox each (hhPropSet moves it, recomputes H.field for the plant). In build
  mode INSPECT (F, pad LB) = hhPickUp of what you look at (prop or grid piece) -> HH.carry; click hhCarryDrop, F/leaving
  build mode hhCarryCancel; R turns a carried/new prop. Grid pieces may not overlap props (hhPropHit). THE BUYER is a cart.
- 1.2.99 PUBLIC (owner said send it): HOTBOX HORDE 2.0 (owner: base on an open map with no fences; goal = grow weed and sell it to expand the base;
  separate missions for materials and crafting mats for traps and weapons; lots of ideas from that genre). map_homestead.js
  'homestead' (hidden, open field, pickMapFor lets mode hh load it). horde.js: save ashfall.hh.v1 now holds cash, inv
  (wood/stone/metal + scrap/wire/battery/nutri/sap), seeds/buds per HH_STRAINS, crafted traps (placing one uses one), arsenal
  (HH_GUNS, tier from bench level, dur 6 missions, eq), base {lv, pieces (records rebuilt by hhPieceMake(rec, quiet)),
  plots{key:{st,t0,fed}}, bench}. Kinds: cfg.hhKind 'base' | 'defend' | 'supply' (HH.lastKind for PLAY NOW). H.org = grid
  origin, H.plant can be null (supply). hhSpec(id,ix,iz,lv,dir,up) shared by ghost/place/load. hhbase.js: HH_STATIONS (THE
  BUYER van, WORKBENCH, THE PLANS) reserve cells; menus #hhMenu (hhMenuOpen/hhMenuDo, G.menuOpen); grow plots (piece 'plot',
  hhGrowK real time, HH.growK for tests, R picks the strain near an empty plot); RAID (hhRaidStart/hhRaidEnd: 2+lv waves,
  win = cash paid + base lv up; HH_BASELV radius/plots). Mission pay in hhEnd (fail = 35%), results card .hh-loot. Test
  s_horde (whole loop) + _hhd-style defend check.
- 1.2.98 PUBLIC (owner said send it): HOTBOX HORDE (horde.js; mode 'hh', def.squad 4 = me + 3 crew bots, players 4): co-op build-and-defend in the style
  the owner asked for ("like fortnite save the world", original names/look). Own lobby (HHL, hhRender/hhAct; renderLobby
  defers; menu tile #hhTile via a featTiles wrapper; actions -> hhAct before brlobAct). Save ashfall.hh.v1 (seeds, lv
  plant/trap/mats, hero, mis, diff, unl, stats). HH_MISSIONS on greenhouse/stackyard/dustwater/ruins_night. hhSpot puts
  THE MOTHER PLANT on the most open roofless spot near the middle (pot is a mkBox); flowField to it = H.field; 3 SMOKE RIFTS;
  30 harvest nodes (melee: hhHarvest on G.meleeT). Build: bind 'build' = H (pad D-pad right); 3 m grid round the plant
  (hhAim/hhValid/hhPlace; walls on cell edges with both edge keys, floors, 10-step stairs, traps spikes/zapper/resin);
  pieces are runtime addBox with cloned materials (hhPieceRemove + rebuildBoxGrid). Mobs (HH_KINDS) are non-entry
  enemies team 9 (crew bots target them), zombMat skin + tint, animZombie; hhMobTick: target near unit else plant, flowDir,
  stuck -> hhBlocker -> bash the piece; SPITTERS hhSpit. Waves hhWaveList; 5th has THE OVERGROWN. hhEnd -> seeds, unlocks,
  endMatch; results card via a showResults wrapper. M.hh cleared via HH.cur in hhClear (clearMatch + m3Setup). Rendering in
  the test container is ~40x slower than simulating, so s_horde runs waves with G.noRender. Test: s_horde. Online not done.
- 1.2.97 PUBLIC (owner said send it; includes 1.2.96) (owner: "make it more realistic"): NIGHTBLOOM revive remade - brxBloomMesh(bot) is a real hand (VM.sleeve forearm angled down, fingerless VM.glove, 3-joint fingers + thumb curl on +x), cupped vertex-coloured petals that break off (brxDropPetal -> BRX.fall), stamens, leaves; dust pollen with drag; the downed bot breathes, inhales, coughs, props up (e.revLift, read by sqBotDowned) and staggers after sqBotUp (BRX.stag); brxSnd crush/inhale/cough/gasp/beat; me revived = dark blurry #brxHaze clearing, soft flash (BRX.wake). s_bloom moves other mates away for pictures.
- 1.2.96 PUBLIC: THE NIGHTBLOOM REVIVE replaces the joint (brextra.js): a made-up drug (a glowing purple flower that grows in
  the Nightshade cloud), drawn in the world in front of the camera (the viewmodel scene washes colours out); crush, pollen
  (brxSparks toward the downed), twitching rig, brxBloomUp jolt from sqBotUp/sqPlayerUp, #brxHaze purple + heartbeat +
  #brxFlash when a bot revives me. The owner's limit talk: weed, psychedelics, alcohol, caffeine, made-up drugs and the
  crime/business side are fine; no real hard-drug use (heroin, cocaine, meth, fentanyl, pills) shown as a good thing.
  Test: s_bloom (jumps SQ.revT along for pictures).
- 1.2.95 PUBLIC (owner said send it): brextra.js WEED DECOY (EQUIP.puppet, brOnly; a see-through soldier clone runs 8 s, bots near it turn and fire
  tracers at it), AWARDS on the BR results (wraps showResults; damage from a damageEnemy wrapper, loot from brOpen/brlTake/
  briBoxTake wrappers, en.landT from brfLand/brfBot, en.firstKillT), THE JOINT REVIVE (a joint mesh on the viewmodel while
  SQ.revT runs or a bot revives me, the downed rig lifts its head/arm, #brxHaze). The owner asked for a heroin/cocaine
  revive: declined, did the joint instead. Fixed: groundAt's underground rule (and terrSlope's skip) only over the
  tunnels now (briUnder / BRI.tunRects) - before, anything pushed 2.5 m under the terrain fell through. Test: s_brextra.
- 1.2.94 PUBLIC (owner said send it): the follow-ups to 1.2.93. THE RIVER: map_stash2.js STASH_RIVER + STASH_LAKE (a lake at (-100,-24), west to
  the sea south of THE HOTEL; found by a grid path search clear of every place/building); stashHeight carves the bed to
  -2.6 with 12 m banks (stashHeight0 is the old height), a water ribbon + lake disc at -0.35, a sloped bridge in 2 m
  pieces where the x -110 road crosses (z -50..2: the lake's banks reach the road), stashBusy keeps trees/grass out.
  brnet.js: online STASH BOXES (each player sends their own death's box, the host its bots'; presence bn.sb/bn.st;
  items are marked taken, not spliced, so indexes match; online a swapped gun is left behind), online STASH CARDS (the
  host runs every card: bn.sc; players claim bn.scp, deliver bn.scr; the host re-ups bots itself and tells players with
  bn.sru; G.brReup lets respawnPlayer through the online late-join gate), online VAULT BOSSES (the host runs them and
  sends bn.vb; others draw stand-ins (e.proxyBoss) and send their damage as cumulative bn.vh; the boss shoots the
  nearest player: enemyShoot for the host, botShoot for others). Tests: s_river, mp_brnet.
- 1.2.93 PUBLIC (owner said send it): the rest of the owner's BR list (31-38, 39-44, 7, 22-30, 9-20, 45-51, 58-60, own lobby, loadout drops).
  Order in brSetup: brbVaultsBuild, brfgSetup, briSetup (before brlSetup: the vault and train loot is built inside
  brlBuild), brlSetup, brsqSetup + brpSetup, vhSetup, ltSetup. brUpdate ticks brlTick, brsqTick, brbTick, brfgTick,
  briTick, brpTick. The 'b' pack ends: ..crates, BRL.seed, brbVaultMask(), BRI.age (train clock).
  brsquad.js: STASH CARDS + RE-UP BEACONS (offline / host bots), callouts on the emote wheel (wraps emoteWheel), carry a
  downed bot (melee key; brsqSlow in the speed), SQ_REVIVE 2.4 with puffs, squad-first spectate (match.js; the spectate
  camera now follows y). brbots.js: 4 VAULTS (BRV_SPOTS, runtime addBox walls, steel door box removed on open; KEY
  CARDS are BRL items kind 'key'; VAULT BOSSES offline: non-entry enemies team 99, own AI in brbTick), bots take floor
  guns (brbLootGoal), heal, hide in buildings from phase 3 (brbHideGoal), +5% acc a phase, revive 1.5x, 'spot' callout,
  vhBotWant from 25 m. brfight.js: LADDERS (STASH_LADDERS from stashBld + the lighthouse; brfgLadder hook in
  updatePlayer; tunnel ladders too), WEED BALLOONS (BRF.lift in brfFloatTick), DAMAGE NUMBERS (wraps damageEnemy; S.dmgNums
  off/br/all), DEPLOYABLE COVER (BRL.covers; wraps fuUse; key 6 'deploy'), EQUIP.molotov / healsmoke (brOnly, hidden in
  the loadout; wraps detonate and smkCloud; SMK.out kind 2/3 online), floor-loot kinds 'throw' and 'cover', sniper
  glint, footsteps by surface (wraps sfx.step). brisle.js: STASH BOXES on death (local) with a take menu (#brBox), hold
  USE to swap guns, the moving cloud (phase 3+), GROW TENTS, plywood SHEDS (BRK kind 'boards', ids 7100+), day to night
  (briNight sets sky/sun/hemi/fog directly, no applyEnv rebuild), WIND in the float, TUNNELS at y -9 (groundAt: feetY
  more than 2.5 m under TH ignores the terrain; terrSlope skips there), THE BONG EXPRESS on z 134 x -92..61 (briGround in
  groundAt, briResolve in resolve), SWIMMING (groundAt floats you at BRI_SEA -1.15 over deeper water; briSwim speed).
  BRI/BRI_SEA are `var` (groundAt runs before brisle.js's line executes). brprog.js: stats ashfall.lt.v1, placement XP
  rows in progMatchXP, 3 dailies a day (brpEvt), crown (presence cr), float trails (S via stats.trail), victory dance
  (wraps endMatch offline), kill leader (markers + map), landing marker (BRF.land), warm-up gun pick (#brPick), BIG
  phases shorter, LOADOUT DROP (LT_BUY 'drop'), the LAST TOKE LOBBY (BRLOB; brlobAct before zombAct; renderLobby
  defers to it; BR modes filtered out of the MP lobby and the playlist). Tests: s_brsquad, s_brbots, s_brfight,
  s_brisle, s_brprog (+ s_brloot, mp_brloot, mp_brintro).
- 1.2.92 PUBLIC (owner said send it): LAST TOKE LOOT 2.0 (batch 1 of the owner's BR list: items 1,2,3,5,6). brloot.js: RARITY (BRL_RAR common/rare/
  epic/legendary; dmg/reload/recoil through a computeStats wrapper; the gun gets its own material copies with a faint
  emissive sheen, hands skipped, put back outside BR via an equipClass wrapper; HUD name coloured). KIT: ground
  attachments (BRL_KIT ids from ATTS) go in BRL.kit per slot and fit every gun (computeStats / buildAttachmentVisuals
  swap ATTS[def.id] while running). AMMO TYPES light/heavy/shells/sniper: BRL.ammo pools, brlAmmoSync makes each
  weapon's reserve the pool (a reload's drop is taken from it). HEALS nug/brownie/medical joint: key 5 ('heal' bind),
  D-pad up in BR when hurt (else the streak). FLOOR LOOT: brlFloorSpot = about half the loot spots by a position hash
  (host crates skip them); brlSet puts a TABLE / WALL RACK / SHELF against the nearest wall (brlWall; racks and shelves
  need a full-height wall), a PALLET in the open; items on them with a rarity light strip; gun models are templates
  (userData cleared: clone() JSON-copies it and gun defs have d.base = d) built at round start. Online: seed at the end
  of the 'b' pack (brlSeedIn), presence bl = {fl: taken ids, fd: guns put down}. Tests: s_brloot, mp_brloot.
- 1.2.91 PUBLIC (owner said do it): pickMapFor sends every LAST TOKE match to stashisle (except edit_map); a lobby map from another mode used to carry over and the owner never saw the island.
- 1.2.90 PUBLIC (owner said send it; includes 1.2.88 + 1.2.89): island v3 + map + controller + LAST TOKE intro.
  terrain.js: a height field (TERR, TH(x,z)) on maps that want one (only stashisle); groundAt starts from TH, buildNav uses
  it as the floor, terrSlope (in resolve(.., slope) and vehicles) stops climbs steeper than ~42 degrees, the ground mesh is
  added to the ray chunks. BUILD_YOFF raises everything placed while building a POI on its pad (mkBox, batchAdd, rayAdd,
  lampLight; NOT placeProp, it goes through batchAdd). map_stash2.js: STASH_POIS each sit on a flat pad at its own height
  (town 8, school 12, radio hill 26, estate 14 cliff, lighthouse 18 sea cliff, quarry pit 9 / rim 15, docks 1.2 ...),
  stashNat (coast, hills, peaks) + STASH_RAMPS (roads up). Crates go only on loot spots when a map has them (quality q).
  mapscreen.js: the MAP (M / D-pad down in LAST TOKE or on terrain): height-shaded picture, POI names, cloud now/next,
  squad, vehicles, pings; click/A sets a waypoint; a banner when you walk into a POI. padmore.js: controller on the map,
  emote wheel (hold D-pad left), map editor, HUD editor and B-closes for the newer overlays (s_pad uses a fake gamepad).
  brintro.js: LAST TOKE WARM-UP (B.phase -3, 20 s / 30 s online, random good gun, free respawns, kills reset after, no
  crates, USE skips offline) -> THE BONG HIT (B.phase -2: a cinematic on THE HOTBOX CLOUD at y 210 above the map, me or the
  squad passing it round, JUMP skips; all enemies hidden locally while it plays) -> THE FLOAT IN (B.phase -1: start ~150 m
  up, steer, CROUCH dives, soft landing; nobody can be hurt while floating; e.brFloat on bots, host-run; squads start and
  land together, so sqGroup is skipped). Tests skip it: run.js / mp_lib set window.BR_SKIPINTRO unless INTRO=1.
  Fixed: online remote players' height was clamped to 0-12 m (net.js), wrong on hills; the LAST TOKE line (alive, cloud)
  was never shown in the top bar. Tests: s_pad, mp_brintro (online intro), s_isle2.
- 1.2.89 PUBLIC: STASH ISLAND REMADE at 390.98 m square = 152,865 m² (STASH_A 200, STASH_H 195.49), original layout
  (not a copy of any other game's map). map_stash2.js: stashBld (2-3 storey buildings: rooms with 1.8 m doorways, a
  switchback stairwell along the north wall - north doors go at the east end of that wall -, open windows, walkable
  roofs with a parapet, loot spots in STASH_LOOT), stashHall (warehouses with a mezzanine), stashTiers/stashRamp
  (raised ground with visible ramps), the ESTATE cliff (solid pieces either side of a roofed tunnel + THE CELLAR rooms).
  Nav on huge maps (ARENA > 120): flow fields Int16, cache 12, BFS stops at 190 steps (~95 m). Crates have a height
  (brCrate y; the 'b' pack is 5 numbers a crate, up to 200); 120 crates, ~65% on loot spots. BR_PHASES_BIG (5 phases).
  Moved for the new island: DUEL_PEN, MOVERS.stashisle, VH_SPOTS (18), LT buy spots (6) and contracts (12), 90
  breakables. Test: s_isle2 (size, every loot spot reachable by bots, pictures).
- 1.2.88 PUBLIC: EDIT HUD button fixed (settings actions only reach lnAct for sv-/bk-/er-; hud-edit is now a ui.js case), also in the pause menu.
- 1.2.87 PUBLIC (the follow-ups): campaign co-op friend can finish action steps (CC_ACT go/use/multi/pick/carry/search/
  photo: the client's suppressed campStepDone sends rq [step, seq]; the host finishes it). MAP EDITOR online: pick MY MAP
  in a private match (plobby MAP list, edPrivPick); the host sends its code as presence ec every 10th update (edNetCode);
  clients edNetGot -> edDefine -> netSwitchMap. zww_bay.js THE GREEN LIGHTNING (BAYVIEW wonder weapon, chains up to 7 /
  12 upgraded; wraps zwwFire/zwwTick/zwwClear). Tests: mp_campcoop (GO by the friend), mp_editmap, mp_zcoop2 (zombies
  co-op on mp_lib; the old mp_zomb.js predates the Chromium network flags and can't connect), s_zwwbay.
- Poly Haven is reachable from the cloud environment `ashfall` (allowed hosts dl.polyhaven.org, api.polyhaven.com). To see
  real scans in tests, download them to a folder and run with PHCACHE=<folder>; `_texcmp.js` makes texture pictures.
- The apps download from **main**. Work done on a claude/* branch reaches TEST APP only once it is merged into main.
- Before/after graphics pictures: `MAPS=a,b SHOTS=dir node game/test/run.js game/test/_postcmp.js`.
- The owner asked for Unreal Engine once: not possible here (no editor; would be a full rewrite and break patching).
  The visual upgrade path is post.js, better materials and the Blender models instead.
- Cloud containers may lack the test paths: link /opt/node-tools/node_modules/playwright to
  /home/claude/.npm-global/lib/node_modules/playwright and the newest /opt/pw-browsers/chromium-*/chrome-linux64/chrome to
  /opt/pw-browsers/chromium-1194/chrome-linux/chrome. The mp_* tests could not reach the local signalling server there.
- Open: the owner saw red error boxes once. The error box now has COPY REPORT; ask for the pasted report.
- Owner's rules: everything stays BETA; weed/drug theme; built-in voices only; gold is only the weapon-grind reward;
  lots of pictures and time estimates in replies; never click or take focus on the owner's main monitor.
- Leave secretvids.js and the SECRET_PACK block in progress.js untouched and never bring them up.
- Tests that cover the newest work: s_ztide.js, s_season2.js, s_launch.js, s_modes3.js, mp_modes3.js, s_zship.js, s_zisle.js.
