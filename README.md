# Gloves Off: 3-Star Shootout

Mobile street hockey shootout. Pick three (Finisher, Enforcer, Goalie), play an overtime-style shootout vs the CPU, and settle things with fights. Landscape, twin-stick touch controls.

Current build: v0.10.7 prototype.

v0.10.7: controller wrist shot: snap the right stick UP from wherever it is (center or held out on a deke) and the shot fires the moment it hits the top, no release needed. Aim comes from how far left or right the stick is at the top (straight up = middle, plus the deke pull). Snap speed sets power. The old release flick still works as a fallback. Phone burst softened: 1.3x (was 1.45x) and kicks in after holding a direction 0.9s (was 0.65s); controller trigger burst unchanged at 1.45x. Tuning: padShot in pad.js, PHONE_BURST and PHONE_BURST_DELAY in rush.js.

v0.10.6: deke feel. Your skater now leans into the deke (body tilts up to about 14 degrees toward the puck) and the stick flips to whichever side the puck is on while the right stick is held. Deke reach scales with DEKE (about 23 wide at 1, 34 at 10, was a flat 24). Shooting off a deke pulls the shot toward the side the puck is on, extra for 0.6s after a deke lands, so a wide deke opens the angle. Tuning: reachX and dekeLean in rush.js, the pull block at the top of takeShot, lean factor in drawChibiSkater (players.js).

v0.10.5: controller fix. Both sticks shared the id "pad", so every right stick move (deke, flick) also wrote into the left stick and shoved the skater hard right, killing wide dekes. Right stick now uses its own id "padR" in pad.js.

v0.10.4: TUTORIAL button on the title screen. Offense (skate, burst, deke, shoot, live rep vs the goon) then defense (move your goon, body check, poke check, switch to the goalie, live rep). Each step is a short rush with an instruction card (phone or controller wording), moves on as soon as you do the move, retries a step up to 4 times. Runs on Rookie, uses your current squad if one is set. Tutorial steps live in flow.js (TUT_OFF, TUT_DEF); rush.js takes them as the tut argument (freezeE, freezeA, slowA, noShootA, check).

v0.10.3: BURST: holding one direction builds to cruising speed (1.06x), then a burst (1.45x) on a stamina meter shown above the left stick (about 1.1s full, refills in about 2s, needs a third of a tank to restart). Phone: burst kicks in on its own after holding a direction about 0.65s. Controller: either trigger bursts on demand. Works for your goon on defense too. Controller hit stick: a push never hits; pull the right stick all the way back (LOADED ring), then snap it through within a quarter second; snap direction is the hit direction. Tuning: BURST/STAM_USE/STAM_FILL in rush.js, padHit in pad.js.

v0.10.2: controller support (Gamepad API, src/pad.js). Rush: left stick skates, right stick dekes, flick right stick to shoot or body check, X/Square poke, B/Circle switch, Start pause, Back/Share exits practice. Fight: left stick moves, A/Cross punch, X/Square dodge, Y/Triangle parry. Menus: d-pad or left stick moves a gold cursor, A selects, B back/close, Y opens a player's full card, X random squad, Start drops the puck. Pregame A start / Y rules / B main menu, coin toss A flips. Button letters show on the on-screen buttons while a controller is connected. Rumble on big hits where the browser supports it.

v0.10.1: nicknames are back (Dash 'Flash' Novak, Bucky 'Buckin' Clapperton, Felix 'Feline' Silkmitts, Tommy 'Topshelf' Touffknuks, Paddy 'Thrice' Hatricks, Wallace 'WallMan' Vachon, Gus 'SchoolBus' Longreach, Rip 'n Dip' Callahan, Deacon Boardwalker, Morty 'The Mortician' Crozcek, Octavio 'OcNova' Ivanov, Sal 'Sally' Brickhouse, Frida 'FrostHound' Frostlund, Johnny 'No Chance' Zero, Maxi 'The Wing' Flamingeau). Benny Fivehole replaced by Frida (only female player, 3rd goalie, poke 10, 1ON1 7; Sal 1ON1 8). New flavor lines. Stat caps: Finishers max 7 in enforcer stats, 3 in goalie stats; Enforcers max 7 in finisher stats, 4 in goalie stats (Rip and Morty are the least bad in net; Buck is the only Finisher with enforcer value; Sal the only slightly viable goalie-as-enforcer). Squads are truly any three; slots auto-fill (NET = best goalie stats, GOON = best enforcer stats of the other two, SHOOTER = the last), shown on the roster screen. The empty-net code in rush.js (noG) is now unused since every squad has someone in net. CPU always picks one of each. ON FIRE doubles SPD/DEKE/SHOT/GRIT (cap 10). Detailed portrait faces for the headshots (drawPortrait in players.js, per-player face data in core.js). Crowd camera flashes pop at random seats instead of marching left.

v0.10.0: squads are any three superstars: Finisher + Enforcer + Goalie, or Finisher + 2 Enforcers with no goalie (second goon guards an empty net as a shot blocker; CPU does this about 15% of the time). Every player has all 12 stats (SPD DEKE SHOT GRIT CHECK REACH FISTS CHIN RFLX READ 1ON1 POKE); list shows the role's 4, double tap a card for all 12. New: Patty Hadricks (F), Mort Crosscheck (E), Benny Fivehole (G, poke king). Terry Forecheck is now Terry Topshelf, Deacon Okonkwo is now Deacon Boardwalker. COOL became 1ON1, an aura that drains a shooter once he is past the enforcer (Octavio everywhere, Sal up close, Johnny in clutch moments, Maxi far out and on the pipes). Goalies poke check with POKE (CPU goalies poke too, grit fights through). Deke makes goons bite, dangles mid-hit, slips stick checks. Reach widens shot angles and powers enforcer clappers. Fights: Finishers hit at 60% power but 1.25x faster, reach is punch range, grit shrinks every punch and shrugs off spam, chin shrinks the big ones, an enforcer fighting twice in a row gets 1.1x punch speed. First to 5, win by 2. Third man in only after a KO of a Finisher; win = +1 for the avenger's team (goal margin restored), lose = +1 for the other side. Bigger screen shake when you get flattened. New title screen, broadcast pregame (START / RULES / MAIN MENU) with all 6 headshots, headshots stay up during the coin toss. Soft arena music on menus from the first tap; game tracks start at START. Tonight's Rivals popup removed.

v0.9.1: moving camera for the rush. On attack it swings only when you enter the outer lanes and recenters in the middle; inside about 200 units of the net it rises and zooms so the finish feels close. On defense it sits tighter, follows whoever you control (goon or goalie) and swings as the shooter wraps around. Tuning lives in camTarget() in rush.js and CAM_EASE in view3d.js. Every round now opens with SCORE ON (goalie last name) or SHUT DOWN (shooter last name) during the light tree. Coin toss: flames/skull names gone; faces are a flying comet puck (shoot first) and a goalie mask over crossed goalie sticks (defend first); the coin freezes with a TAP COIN prompt; result just says SHOOT FIRST or DEFEND FIRST.

v0.9.0: fake 3D low camera for the rush: rink in perspective, players and puck scale with distance, 3D nets, boards and glass, puck arcs on shots.

v0.8.0: jumbotron coin toss intro, four-light countdown (green, green, yellow, red, GO), camera pulled back so the far boards, glass and an arcade crowd show, pause button top left (resume, restart, main menu), audio recovers when iOS interrupts it and plays with the silent switch on.

## Files

src/shell.html   page markup and CSS; the game JS is inserted at the /*@@GAME_JS@@*/ marker
src/core.js      helpers, roster (5 Finishers, 5 Enforcers, 5 Goalies, all 12 stats each, stat key comment at the top), fightKit, difficulty (Rookie/Pro)
src/audio.js     sound effects, the soft menu track (MENU_TRACK) and the three game tracks; startMusic('menu'|'game')
src/engine.js    screens and career record, canvas sizing, rotate overlay, game loop (pause), rink geometry, twin-stick input, banner and modal (matchGen abort on quit), rink and UI drawing, pause menu, arcade crowd
src/players.js   big-head player drawing, game state and HUD, drawPortrait (headshot faces)
src/view3d.js    fake 3D camera for the rush: CAMV moving camera (swing, rise, zoom, focus) and camFollow(); proj() maps rink x,y (+height) to screen; arena, boards, ice, nets, 3D player/puck/floats drawing
src/rush.js      THE RUSH (logic stays flat top-down; drawing goes through view3d): camTarget() camera rules, light tree countdown with SCORE ON / SHUT DOWN callout, skating, dekes, shooting, goalie and enforcer play, CPU attacks
src/fight.js     FIGHT: the post-goal and tiebreak fights (dodge and punch)
src/intro.js     MATCH INTRO: broadcast pregame (playPregame), squad headshots (drawSquads), jumbotron, coin drop, TAP COIN freeze, comet and mask coin faces
src/pad.js       CONTROLLER: Gamepad API polling (pollPad, called from the game loop), stick and button mapping, menu cursor
src/flow.js      match flow (challenges, third man in, win by 2), practice rink, squad picker (any three, double tap stat card), rules text
build            join everything into index.html: shell.html with the JS files concatenated (joined by newlines) at the marker, order core, audio, engine, players, view3d, rush, fight, intro, flow, pad

All the JS shares one script scope, so names defined in core.js are visible everywhere.

## How to work on it (keeps usage low)

Edit only the file that a change touches, rebuild, then publish index.html plus the changed src files.
Start a new chat per work session instead of one long thread. Open with: "Continue Gloves Off" and Claude picks up from the published artifact and this README.
Batch feedback from a play session into one message.
