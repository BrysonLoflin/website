/* bat-copy.js: EVERY line of text a player can read inside NIGHT FLIGHT, in Bryson's voice
   (rewritten 2026-09-03 from his samples: plain, friendly, says why, a little excited).

   HOW TO EDIT
   - Change any text between the quotes. Keep the {placeholders}: the game fills them in
     ({name}, {n}, {p} and so on; each key's comment says what they are). Keep the quotes and
     the comma at the end of the line. No em dashes.
   - Bold: <strong>...</strong>. Italics: <em>...</em>. Nothing else.
   - After editing: render the site (cd site && quarto render) or copy this file to
     site/_site/assets/js/. The readable sheet build_nightflight/COPY_SHEET.md is generated
     from this file by `node sim/copy-sheet.js` (run it after editing to keep the sheet current).
   - Keys the harness reads by name are marked "(test)"; renaming those breaks the tests.
   - Not in this file (edit there instead): the hero text and "How the odds work" in
     site/play-bat.qmd; cow names / cues / intel and rival names / tells in bat-data.js
     (COW_TABLE, RIVALS); roost names, descriptions and cues in bat-data.js (ROOST_TYPES);
     partner trait tags in bat-data.js (TRAITS). The sheet lists those too. */
const COPY = {

  /* ── Start of a run ── */
  startLog:      "It's dusk. You're in the hollow with {home} roost-mates. {others} other roosts nearby hold {n} bats you don't know yet. Groom them and they can become friends!",   // {home} {others} {n}
  newSeasonHead: "A new season has begun.",   // (test) shown when an old save can't continue
  newSeasonText: "The game changed while you were away, so that old night can't continue. Tonight you start fresh with the new odds.",
  newSeasonBtn:  "Begin the first night →",

  /* ── Dusk: the weather headline and text (head = the big line, text = the sentence under it) ── */
  condStormHead: "The storms are here.",   // (test)
  condStormText: "Hunting is harder for every bat. You get {stormTicks} dark hours tonight, not {ticks}, and an unfed night costs {burnHard} blood.",   // {stormTicks} {ticks} {burnHard}
  condStormLast: "Last storm night.",
  condStormMore: "",
  condSquallHead:"A squall is blowing in.",
  condSquallText:"Every bat's odds are worse tonight. An unfed night costs {burnHard} blood.",   // {burnHard}
  condRichHead:  "The herd moved into the near valley!",
  condRichText:  "Feeding is easier for everyone tonight!",
  condMore:      "(tap for more)",   // 12/11: the screen-reader end of a night headline that opens its sentence in a popup
  condBrightHead:"Bright moon tonight.",
  condBrightText:"Everyone's odds are worse tonight, since cows and predators can see you more easily.",
  condDimHead:   "A half moon.",
  condDimText:   "Hunting is only a bit harder.",
  condDarkHead:  "No moon tonight.",
  condDarkText:  "No moon tonight! Hunting will be easier since the cows can't see you coming.",
  stormWarn:     "The storms are two nights away! If you want friends who will feed you then, groom them now.",
  damper:        "Easier bite tonight.",   // (test)
  damperNote:    "{n} unfed nights in a row. Your next bite gets {mod} to its fail chance.",   // {n} {mod}
  savedInNight:  "{by} saved {name} while you slept!",   // P37 A10: a starving roost-mate you did not feed, saved by another bat; {by} {name}
  grief:         "<strong>{names}</strong> didn't wake up at dusk. They starved because nobody had blood to give.",   // {names}
  huntNight1Label:"Follow the colony out",
  huntNearLabel: "Hunt the near paddock",
  huntNearSub:   "one to five animals, the usual odds",
  huntFarLabel:  "Push to the far valley",
  /* P29, Bryson's own wording: "Meals worth 1.3x, less bats, cows are 7% harder to bite, lose 50
     blood if you don't feed." The numbers stay filled from the data so the card cannot drift. */
  huntFarStats:  "+{pts} points a meal. Meals worth {farYield}x (room for {room} more blood tonight), {farFree}% fewer bats. But cows are {farFail}% harder to bite, and you lose {burnHard} blood if you don't feed.",   // P37: Bryson's P29 line plus the points and the room; {pts} {farYield} {room} {farFree} {farFail} {burnHard}
  huntFarStatsScouted:"+{pts} points a meal. Meals worth {farYield}x (room for {room} more blood tonight), {farFree}% fewer bats. Cows are {odds} to bite (you scouted them from the outpost), and you lose {burnHard} blood if you don't feed.",   // {pts} {farYield} {room} {farFree} {odds} {burnHard}
  huntFarSub:    "fat animals (meals x{farYield}) and about {farFree}% fewer bats at the wounds. But your bite is {farFail}% more likely to fail, and a hungry night costs {burnHard} blood",   // {farFail} {burnHard}
  huntFarScouted:"{n} fat animals (meals x{farYield}), about {farFree}% fewer bats at the wounds. You scouted this herd from the outpost, so a bite is only {scoutPct}% more likely to fail than at home, not {farFail}%. A hungry night still costs {burnHard} blood",   // {n} {scoutPct} {farFail} {burnHard} ({scout} = the signed form, unused now)
  huntStormSub:  "one to three animals, {ticks} dark hours",   // {ticks}
  huntRainSub:   "the far valley is no place to be in this rain",
  desperate:     "risky",   // (test) the tag on high-variance options when your blood is low (P32: was "desperate hours", which nobody understood, and the amber border read as the recommended option)

  /* ── Dusk: the season block (first night only) ── */
  seasonHead:    "This season",
  cueContagionHi:"A cough is going around. Any bat you groom or feed can pass it on, so touch fewer bats.",
  cueContagionMid:"Some bats are sick, so think twice before grooming a coughing bat.",
  cueContagionLo:"Nobody's sick, so groom and share freely!",
  cueRescueConvex:"Blood is tight: when you run out, only close friends will feed you.",
  cueRescueMid:  "The closer the friend, the likelier she feeds you when you run out.",
  cueRescueConcave:"An open season: when you run out, even a half friend may feed you.",
  cueAttentionFew:"You can look after about {n} bonds; more than that and all of them fade faster.",   // {n}
  cueAttentionMid:"You can look after about {n} bonds at once before they all start to fade.",   // {n}
  cueAttentionMany:"A settled colony: about {n} bonds before any of them start to fade.",   // {n}
  cueSwitchHi:   "Bats keep changing roosts: a friend may not be where you left her.",
  cueSwitchMid:  "Bats mostly sleep where they always do, with the odd move.",
  cueSwitchLo:   "Bats are staying put, so who's here tonight is here tomorrow.",

  /* ── Dusk: choosing where to sleep ── */
  roostPickHead: "Where do you sleep?",   // (test) the flight-home scene
  roostPickBtn:  "Sleep here →",   // (test)
  roostPickWait: "Pick a roost first, on the picture",
  roostPickWaitShort: "Pick a roost first",   // P26: on a phone the cards are right under the button, so the long version is two wasted lines
  roostShortKnown: "{n} here tonight · {f} friends",   // the phone card's one stat line; {n} {f}
  roostShortKnownOne: "{n} here tonight · {f} friend",   // 12/10: the same line when {f} is 1; {n} {f}
  roostShortNew: "not visited yet",   // the disabled button before a pick
  helpRoostHead: "Choosing where to sleep",   // the one-time explainer on the first night you get the choice
  helpRoostText: "Every night from now on you choose where to sleep. Only the bats hanging beside you can feed you if you run out of blood. Tap a roost on the picture to size it up, then sleep there.",
  sleepNight1:   "Tonight you sleep where you were born. Tomorrow you can try the other roosts!",   // (test)
  sleepIntro:    "Only the bats hanging beside you can feed you if you run empty. Go back to the friends you have, or gamble on a roost full of bats you don't know yet?",
  roostTapHint:  "Tap a roost on the picture to size it up.",
  stormDusk:     "Nobody moves roosts in a storm, so tonight everyone stays put and you go home to the hollow.",   // (test)
  stormDuskAway: "Nobody moves roosts in a storm, so tonight everyone stays put and you ride it out at {roost}.",   // P37 A7: when a big storm has taken the hollow; {roost}
  roostHome:     "home",   // (test) tag
  roostYou:      "you slept here last",   // (test) tag
  roostKnownSub: "{n} residents you have met sleep here tonight",   // (test) keep "residents you have met"; P37 A4: counts tonight's sleepers; {n}
  roostUnknown:  "unknown",   // (test) tag
  roostRumor:    "A familiar voice from {roost}: {name} sleeps there tonight.",   // (test) {roost} {name}
  roostNoRumor:  "Nobody here can feed you yet.",   // (test)
  roostGuard:    "Nobody here will feed a stranger. Sleep here and you starve.",   // (test) P32: on a card whose beg pool is empty while your blood is 0
  roostFriends:  "your friends here: {names}",   // {names}
  roostSickHere: "you fell ill here",   // (test)
  roostHurtHere: "you were bitten here",   // (test)
  tradeNone:     "Nothing here helps you hunt.",   // P37: an away roost with no trade of its own
  tradeNoneShort:"No hunting edge",
  /* P37 roost trades: the card line (desktop) and its short form (the phone card). Every number is live. */
  tradeBarn:     "Tomorrow's bite +{near}%, a miss costs {burn} blood (not {usual}).",   // {near} {burn} {usual}
  tradeBarnRisk: "At least {p}% wound risk.",   // {p}
  tradeBarnSafe: "A friend there keeps you safe.",
  tradeBarnShort:"Bite +{near}%, miss {burn} 🩸, wound {p}%+",   // {near} {burn} {p}
  tradeMango:    "Big and warm ({n}+ bats): bonds grow {warm}x as fast, newcomers groom you back. About {p}% fever risk.",   // {n} {warm} {p}
  tradeMangoShort:"Bonds x{warm}, fever ~{p}%",   // {warm} {p}
  tradeCulvert:  "Fever and wounds clear here, coughs spread {contact}% less, no fights. At most {cap} bats.",   // {contact} {cap}
  tradeCulvertShort:"Heals you, max {cap} bats",   // {cap}
  tradeOutpost:  "Tomorrow far bites are {s}% likelier to land, a far miss costs {burn} blood (not {usualFar}). -{cold} blood by dawn.",   // {s} {burn} {usualFar} {cold}
  tradeOutpostShort:"Far bite +{s}%, cold -{cold} 🩸",   // {s} {cold}
  tradeOutpostSoon:"The far valley opens on night {n}.",   // {n}
  tradeMoon:     "Moon: {moon}.",   // {moon}
  moonWordDark:  "dark", moonWordDim:"half", moonWordBright:"bright",
  farHarder:     "{n}% harder", farEasier:"{n}% easier",   // P37: the far button's bite odds, from the outpost they can be easier than at home; {n}

  /* ── The flight out ── */
  skip:          "Skip →",

  /* ── The pasture ── */
  pastureLead:   "Pick a cow and try to feed!",   // P28: Bryson's line, and it replaces the counting prose below on every pasture
  pastureNear:   "{N} below you, spread along the fence line. Pick one and size it up.",   // {N} = "Three animals"
  pastureNearOne:"One animal below you, alone at the fence line. Size it up, or fly home.",
  pastureFar:    "{N} in the far valley.",   // (test) keep "in the far valley"
  pastureFarOne: "One animal in the far valley.",
  pastureStorm:  "{N} huddled in the rain on the near paddock.",
  pastureStormOne:"One animal standing in the rain on the near paddock.",
  intelHead:     "Size up an animal",
  intelEmpty:    "Tap an animal to size it up.",
  intelMeal:     "meal +{yield}",   // (test) {yield}
  intelMealFits: "",   // P37 A3: under the meal when your crop cannot take all of it; {fits}
  stageMealFits: "+{n}",   // 12/10: unused (the tag shows the whole meal, never what fits); {n}
  termSkill:     "your skill", termMoon:"{moon} moon", termSquall:"squall", termStorm:"storm", termRich:"easy night",
  termFar:       "far valley", termScout:"scouted", termHerd:"the herd is below you", termCalf:"thin calf skin", termWound:"open wound", termDamper:"unfed streak", termSick:"feverish",
  termHungry:    "hungry",   // (test) P10: an empty crop makes you a worse hunter
  occUnknown:    "another bat is already drinking here, and you don't know her.",   // (test)
  occKnown:      "a bat you know is already drinking here: {name}",   // {name}
  occStar:       "★ another bat is already feeding here, investigate?",   // P28: the small star on a picked animal that someone is already on (a bat the card does not name)
  occStarMate:   "★ {name} is already feeding here, investigate?",   // 12/10 Bryson: "if it is quinoa who is on that cow make that clearer"; {name} a roost-mate the game already names
  occBond:       "your bond with {name}",   // 12/10: the bond row under a roost-mate on the animal; {name}
  occTag:        "· a bat is drinking",   // (test) the tag under an occupied animal on the stage
  occDeal:       "",   // 12/10 Bryson: "get rid of the only sharing... etc text" (was "Only sharing the wound loses the fed-alone bonus.")
  occDealPlain:  "",   // P37: an occupied calf or steer (no fed-alone bonus to talk about)
  occLocked:     "this cow is done with you tonight",   // (test) keep "done with you"
  approach:      "Approach {name}",   // (test) keep "Approach the"; {name}
  approachDefault:"Approach",
  approachSub:   "one dark hour · one bite a night",
  occDealShort:  "",   // 12/10 Bryson: cut, as occDeal
  meterGetIn:    "get in {p}%",   // P37: the bar over an occupied animal, your best single try at getting to the wound; {p}
  approachNone:  "no dark hours left",
  flyHome:       "Fly home empty",
  flyHomeSub:    "an unfed night costs {burn} blood",   // (test) {burn}
  ticksTag:      "· {n} dark hours", ticksTagOne: "· {n} dark hour",   // P29: the hours as a tag on the round label, since the sentence went and P17 removed the HUD box; {n}
  ticksLeft:     "",   // {n}
  ticksLeftOne:  "",   // {n}; the same line when exactly one hour is left
  tickExhausted: "The sky is getting light. You're out of dark hours, so you head home with an empty stomach.",

  /* ── The encounter (another bat is at the wound) ── */
  encHeadMate:   "{name}.",   // (test) {name}
  encHeadMet:    "{name}, again.",   // (test) {name}
  encHeadStranger:"A stranger at the cow: {type}.",   // (test) keep "stranger"; {type} P37: named from her tell
  clsYoung:      "a young bat", clsAdult:"an adult", clsDominant:"a big dominant female",   // P37: a rival's type, read from her tell
  encAsk:        "How do you respond?",   // P29: the encounter's whole prose on a phone
  meetMate:      "It's {name}, from your roost. How do you respond?",   // {name}
  meetRival:     "A stranger won't share. How do you respond?",   // {tell} {type}
  meetRivalMet:  "How do you respond?",   // {name} {type} {tell}
  /* P28 (Bryson: the encounter buttons "are way too large. they should be condensed and can fit as
     just that text with a small X% Success for each or Odds unknown"). The long sentences are kept
     below because the desktop still has room for them; the phone gets these. */
  verbOdds:      "{p}% success",   // P28; {p}
  verbOddsCost:  "{p}%, costs bond",   // P28, the roost-mate case: pushing a friend off is not free; {p}
  joinLabel:     "Share the wound", joinShort:"Share", joinSub:"about {p}% {subj} lets you in, or this cow is done with you",   // {p} {subj} P37: offered only with roost-mates
  displaceLabel: "Shove", displaceShort:"Shove", displaceSub:"a loss costs the hour", displaceSubMate:"It costs your bond, and a loss takes the hour",   // (test) keep "costs" + "bond"
  waitLabel:     "Wait {obj} out", waitShort:"Wait", waitSub:"The wound runs slower after",   // {obj} {p} {subj}
  leaveLabel:    "Pick another animal", leaveShort:"Other animal", leaveSub:"no extra hour",
  leaveLabelHome:"Fly home", leaveShortHome:"Home", leaveSubBrief:"no hour lost", leaveSubBriefHome:"unfed",   // P37: the same button when no dark hours are left
  leaveSubNoHours:"no dark hours left: home with an empty stomach",   // (test) keep "empty"
  joinTolerated: "{Subj} lets you in. Shoulder to shoulder, you both feed.",   // (test) keep "shoulder to shoulder"
  rebuff:        "A rattling scream. This cow is done with all of you tonight.",   // (test) keep "rattling scream"
  displaceWin:   "{Subj} gives up the wound and lifts away. Nobody gets hurt.",   // 12/10: Bryson cut "That's how dominance usually works!"
  displaceLose:  "{Subj} rears up and knocks you back. The fight took the hour.",   // (test) keep "rears"
  waitSuccess:   "{Subj} finally has enough and flies off. Your turn!",
  waitStill:     "{Subj} is still there, and you lost a dark hour.",   // (test) keep "still there"
  leave:         "You circle back over the herd. No hour lost.",   // (test) keep "circle back"
  rollLine:      "Roll {r} against {p}: {result}.",   // (test) {r} {p} {result}
  rollTolerated: "tolerated", rollRefused:"refused", rollYields:"{subj} gives way", rollHolds:"{subj} holds", rollLeaves:"{subj} leaves", rollStill:"still there",   // (test)
  winJoin:       "lets you in", winShove:"gives way", winWait:"leaves this hour",   // P37: labels on the green chance-of-success bars under each verb
  /* P37 the wing-off (Bryson: "I like the tap one"): pressing Shove starts a two-second face-off */
  woHead:        "Wing-off! Tap in the red.",   // 12/10: the zone is red now (was "green")
  woIntro:       "Wing-off!",   // 12/10 DRAFT for Bryson (option 1 of 3): the intro card over the stage, set in capitals
  woIntroSub:    "",   // the intro card's small line under the title; empty = no line (options 2 and 3 fill it)
  woHeadStill:   "Tap to shove.",   // reduced motion: the marker sits still
  woBase:        "Your odds: {p}%.",   // {p}
  woPopTitle:    "Wing-off!",   // 12/11 (Bryson): the popup before a wing-off; the player presses OK to start
  woPopBody:     "Tap when the moving marker is in the red. A good tap makes her more likely to give up the wound.",
  woPopBodyStill:"Tap the bar when you are ready.",   // reduced motion: the marker stays still
  woWinTitle:    "You win the wound!",   // 12/11: the popup after a won wing-off
  woLoseTitle:   "{Subj} holds on",   // 12/11: the popup after a lost wing-off; {Subj}
  woCount:       "Get ready: {n}",   // 12/11: the 3-2-1 count before the wing-off bar moves; {n}
  woNoteStill:   "Reduced motion: the marker stays still and a tap rolls the shown odds, {p}%.",   // {p}
  woBarAria:     "Wing-off bar: tap, or press Space, while the marker is in the red",
  woIn:          "In the red: +{n}.", woOut:"Outside the red: {n}.", woNone:"No tap: the shown odds.", woStill:"The shown odds.",   // {n} points moved
  woOdds:        "Your odds now: {p}%.",   // {p}
  capWingoff:    "the wing-off",
  chipShoveLost: "{name} held on and the fight took the hour",   // P37 night summary: a lost shove on the last dark hour; {name}

  /* ── The bite and the flight home ── */
  fed:           "You feed on the cow's blood for twenty minutes, then fly home.",   // the h3 above it already says Success!
  miss:          "The cow's tail swats you and wakes the herd.",

  /* ── The night summary ── */
  /* P11: the night summary shows the h3 plus the chips below (chip*), so the long sentences in
     this group are no longer printed on the scene. They are kept because they carry the wording
     the chips were cut from: edit a chip to change what a player reads. COPY.fed and COPY.miss
     are still live (the bite scene, and the bite-roll chip's hover). */
  nightFedHead:  "Success!",   // (test) the h3 on a fed night
  biteRollLine:  "Bite roll {r} against a {p} fail chance: {result}.",   // (test) keep "Bite roll"; {r} {p} {result}
  rollFed:       "fed", rollWoke:"the cow woke",
  fedGave:       "{cow} gave you <strong>+{meal} 🩸</strong>",   // {cow} {meal}
  fedWaited:     " (a waited wound runs slower)",   // (test) keep "waited wound"
  cofedMate:     "shoulder to shoulder with {name}, from your roost",   // (test) {name}
  cofedRival:    "shoulder to shoulder with {name}, a stranger who let you in",   // {name}
  primeSoloNote: ", and feeding alone on a prime cow pays <strong>+{pts}</strong> on top",   // {pts}
  night1Fed:     " (Adult bats strike out on about {p} of nights. Young bats miss far more often.)",   // {p}
  learnNote:     " <em>The cuts come easier now. You're getting good at this!</em>",
  starvingOne:   "<strong>{name} is starving</strong> and may die unless someone feeds her.",   // {name}
  starvingMany:  "<strong>{n} roost-mates are starving</strong> and may die unless someone feeds them.",   // {n}
  begCount:      "<strong>{n} roost-mate{s} came home empty</strong>. Back at the roost, you could share.",   // {n} {s}
  allFed:        "Everyone else fed too, so nobody is begging tonight.",
  missHead:      "The cow woke up.",   // (test) h3 on a missed bite
  missStorm:     "The rain made it hard to see, and the cow wouldn't settle.",
  missBright:    "The moon was too bright, so the cow saw you coming.",
  night1Miss:    " (Adults strike out on about {p} of nights. Young bats miss far more often.)",   // {p}
  emptyHead:     "Home on an empty stomach.",   // (test) h3 on an unfed night with no bite
  leftEarly:     "You headed home before your dark hours ran out.",
  allLocked:     "Every wound you tried was claimed, and the herd is done with you tonight.",
  unfedNight:    "No blood tonight. An unfed night costs {burn} blood.",   // (test) keep "costs {burn} blood"
  unfedFar:      "No blood tonight, and the far valley is a long, cold commute: {burn} blood.",   // (test) keep "long, cold commute"
  consolation:   "You made it home. +{pts}.",   // {pts}
  reserveLine:   " Blood left: <strong>{n} night{s}</strong> of it. You can't share blood tonight, but you can still groom.",   // {n} {s}
  hungerWarn:    " <strong>One more unfed night and you'll be begging for your life.</strong>",
  mitesCost:     " The <strong>mites</strong> cost you an extra -{drain} 🩸 tonight.",   // {drain}
  mitesIn:       " Nobody has groomed you in too long: <strong>bat mites have moved in</strong>. They'll drain -{drain} 🩸 every night until a roost-mate grooms them off you.",   // {drain}
  nextDawn:      "Fly home →",   // 12/10 Bryson: "instead of fly home at dawn just say fly home"

  /* ── No blood left: saved, or not ── */
  rescueHead:    "Saved!",   // (test) keep "Saved"
  rescueBtn:     "On to the dawn →",   // P37 A11: the rescue card's button (you begged at the roost, so "Fly home at dawn" was wrong)
  rescueYoung:   "{name} fed you tonight because you're young. From night {n} on, you have to earn it.",   // P32; {name} {n}
  deathBtn:      "See how it went →",   // P32: the death card's button (it used to say Fly home at dawn)
  /* P29 the beg, played out one bat at a time (Bryson asked for anticipation). */
  begWaitHead:   "You have no blood left. You beg.",
  begWaitNone:   "Nobody here is close enough to ask.",
  begAsking:     "{name}?",   // {name}
  begRefused:    "{name} turns away.",   // {name}
  begYes:        "{name} comes.",   // {name}
  begAllRefused: "Nobody comes.",
  rescueStory:   "<strong>{name}</strong> brings up part of tonight's meal for you.",   // {name}
  realLife:      "In real life",
  rescueReal:    "Bats that have shared and groomed more get help from more donors when their luck runs out.",
  deathHead:     "No one came.",   // (test) keep "No one came"
  deathTried:    "You asked {names}.",   // (test) run-p4 matches "asked"; {names}
  deathNoOne:    "No one who fed tonight was close enough to try.",   // (test)
  starveLine:    "{tried} You fall asleep and never wake up.",   // {tried}
  deathReal:     "Starving is a real risk for vampire bats. Bats that have shared and groomed more get fed more often when their luck runs out.",

  /* ── Dawn events ── */
  squabble:      "{a} and {b} wake up tangled and hissing.",   // {a} {b}
  squabbleNote:  "Their bond took a hit. Groom either of them this dawn for {pct}% extra bond.",   // {pct}
  pup:           "{name} has a pup with her.",   // {name}
  pupNote:       "Grooming or blood, it all counts x{mult} toward your bond with her.",   // {mult}
  coldsnap:      "Frost at dawn, so the bats huddle close.",
  coldsnapNote:  "Huddling makes grooming easy, so it costs only {cost} stamina this dawn.",   // {cost}
  strangerClaim: "A new bat named {name} is sleeping where {old} used to sleep.",   // {old} {name}
  strangerNote:  "Real bats groom a new bat for a while before they ever share blood with her.",

  /* ── Dawn: the roost ── */
  dawnHead:      "Dawn. Who do you look after?",
  dawnAt:        "You hang at {roost}.",   // (test) keep "You hang at"; {roost}
  dawnNew:       "Your first dawn here. The bats here don't know you, so they groom you back half as often.",   // (test) keep "Your first dawn here"; P37 A8: the stranger beg rule has already passed by the time you read this
  dawnNewEase:   "Your first dawn here. It is a restless year, so nobody minds a stranger.",   // P37 A8: the same line in a restless year
  dawnCues:      "You notice: {cues}.",   // {cues}
  dawnAway:      "Away tonight: {names}. {isare} sleeping at another roost, so {they} cannot feed you if you run out.",   // (test) {names} {isare} {they}
  dawnVisitors:  "Visiting tonight: {names}.",   // (test) {names}
  dawnNeeds:     "Who needs you",
  needsMore:     "and {n} more on the web",   // P37: the strip shows six at most; {n}
  /* P28 (Bryson: the dawn paragraph "is way too long. there should just be a small stat that lists
     any friends you have in the colony, and that paragraph and the one saying you have x stamina
     should be taken away"). Phones get this line instead of both paragraphs. */
  dawnFriends:   "Friends: {names}",   // {names}
  dawnFriendsMore:"{names} and {n} more",   // {names} {n}
  dawnFriendsNone:"No friends yet. Groom someone.",
  dawnStamina:   "You have <strong>{n}% of your stamina</strong> before you sleep{weak}.",   // P26 reads as a percentage now, because the bars spend it that way; {n} {weak}
  dawnWeak:      " ({why} left you weak)",   // {why} e.g. "hunger and fever"
  dawnGroomShare:"",
  dawnNoShare:   " Groom to build bonds. No sharing tonight, you need every drop to get through the night.",   // P32: the give bar opens whenever you can keep a night of blood, fed or not
  mitesWarn:     "<strong>🕷 Mites!</strong> Get a roost-mate to groom you to clear them.",
  furWarn:       "Nobody has groomed you in a while (fur {hyg} of 1), and your mite risk is climbing.",   // {hyg}
  warnStarving:  "<strong>{names} {isare} starving.</strong> A starving bat nobody feeds today may not wake at dusk.",   // P37 A10: most are saved by somebody; about 1 in 8 is not   // {names} {isare}
  warnYouCould:  " You have blood to spare, so you could feed her.",
  warnOthersMight:" You cannot feed her this dawn, but her other friends might.",
  warnRefuse:    "{n} begging bat{s} will remember being refused (bond -{cost}{owe}).",   // {n} {s} {cost} {owe}
  warnRefuseShort:"{n} begging bat{s} will remember this (bond -{cost}).",   // P28 phones: the long one wrapped and clipped; {n} {s} {cost}
  warnOwe:       ", -{cost} for a bat who once saved you",   // {cost}
  sickDawn:      "You wake up feverish. You caught something here. For {n} dawns: {stam} less stamina, bats groom you back {back}% as often, your bite is {bite}% likelier to fail, and you can't bring up blood for anyone.",   // (test) keep "feverish"; P37 A8: every effect; {n} {stam} {back} {bite}
  sickOver:      "Your fever is gone!",
  hurtDawn:      "A bat bites you and drives you off. You lose {blood} blood, and your wing is stiff for {n} dawns.",   // (test) keep "drives you off"; {blood} {n}
  hurtOver:      "The wound has closed.",
  caughtFrom:    "You caught it from {name}. For {n} dawns: {stam} less stamina, bats groom you back {back}% as often, your bite is {bite}% likelier to fail, and you can't bring up blood for anyone.",   // (test) keep "caught it from"; P37 A8; {name} {n} {stam} {back} {bite}
  hudSick:       "Sick", hudHurt:"Wounded",   // (test) HUD chips

  /* ── P37 phones: a one-row status bar. The year and event icons, the mite risk and the sick or
     wounded chips sit behind a tap on the night cell, in this sheet ── */
  sheetKicker:   "Tonight and this year",
  shTonight:"Tonight", shNight:"Night", shNightOf:"{n} of {of}", shMites:"Mites", shLow:"Low", shRising:"Rising", shHigh:"High", shHealth:"You",   // 12/11: the status card rows
  shSurprise:"Surprise", shOneSurprise:"One night you will not see coming", shSurprises:"{n} nights you will not see coming",
  sheetYou:      "You",
  sheetEvents:   "This year and its events. Tap one to read it.",
  hudBloodTight: "🩸 {n}", hudStaminaTight:"⚡ {n}",   // phones with two or more flags on the night cell; {n}
  flagMites:     "mite risk is high", flagEvent:"something happened tonight",
  realLifeTap:   "tap to read",

  /* ── Dawn: the partner panel ── */
  panelPickHead: "Pick a roost-mate",
  panelPickText: "Tap a bat. Cream lines are <strong>your</strong> bonds, the bats most likely to feed you when a night goes wrong. Every bond fades -{decay} a night if you leave it alone, grooming builds it back up, and a bat you groom often grooms you back.",   // {decay}
  panelWarmFast: " The bats here take to you quickly.",
  panelWarmSlow: " The bats here are slow to take to you.",
  panelStarvWarn:"",   // P37 A10
  panelSpread:   "Spread thin: you are looking after {n} bonds and you can manage about {free}. Every one of them is fading {extra} faster.",   // (test) keep "Spread thin: you are looking after {n} bonds" + "manage about {free}"
  panelRescue:   "next time you come home empty, if she has eaten, she feeds you about {p}% of the time",   // (test) keep "about {p}%"; P37 A6: a forecast; {p}
  panelRescueYoung:"next time you come home empty, if she has eaten, she feeds you: the colony looks after a youngster on the first {n} nights",   // P32; P37 A6: only while the next night is a young one; {n}
  panelRescueFar:"not close enough to ask yet: you would need a bond of {t} for her to feed you",   // P32: bats below the beg pool's floor; {t}
  bondLabel:     "Bond {trust}",   // {trust}
  chipStarving:  "☠ starving: she may die if nobody feeds her",   // P37 A10: was "dies at dusk unless fed"; other bats save most of them
  chipBegging:   "she came home empty",
  chipFedWhy:    "She fed tonight, so she is one of the bats who can feed you if you run out.",   // (test)
  chipBeggingWhy:"She came home empty, so she has nothing to give you tonight, and she needs blood herself.",
  chipFed:       "she fed tonight",   // (test) her status, with the consequence on hover (the P24 pattern)
  /* P29 (Bryson: a chip that gets cut off on a phone should open a popup instead). Each chip that
     carries an explanation gets a title for the popup and, where the chip text alone is not an
     explanation, the sentence to show. */
  popClose:      "Close",   // P29: the X on a popup
  chipTapHead:   "What this means",
  chipCoughWhy:  "She has a cough. Grooming or feeding a coughing bat is how you catch it, and being ill costs you stamina, makes your bite worse and stops you sharing blood for a couple of dawns.",
  chipCatchWhy:  "This is your chance of catching her cough if you touch her tonight. It goes up the sicker the season is and the closer you get.",
  chipCough:     "coughing",   // (test)
  chipCatch:     "{p}% to catch her cough",   // (test) a chip in her row, beside the other things she carries; {p}
  chipCoughCatch:"coughing, {p}% to catch it",   // P26: was two chips side by side, "coughing" and "{p}% to catch her cough"; {p}
  chipCoughCatchShort:"coughing {p}%",   // P26 phones; {p}
  /* P31 (Bryson: "it says i have a 26% chance to catch any of their coughs, but dont think they
     should be sick"). He was right about the WORDING. Touching any bat can make you ill
     (season.contactSick x contagion); a visibly coughing one multiplies that by sickBatMult. So a
     healthy bat carries a real risk, and saying "her cough" about a bat with no cough was wrong. */
  chipCatchWellHead:"Catching something",
  chipCatchWell: "{p}% to fall ill from touching her",   // {p}
  chipCatchWellShort:"{p}% ill",   // {p}
  chipCatchWellWhy:"She is not coughing, but any close contact can pass something on. Grooming or feeding her carries this chance tonight, and it rises with how much sickness is going round this season. A bat who IS coughing is far riskier.",
  actCatchWell:  " · {p}% to fall ill",   // {p}
  chipStarvingShort:"☠ starving", chipBeggingShort:"came home empty", chipFedShort:"she fed",   // P26 phones, same reason
  actCatch:      " · {p}% to catch her cough",   // (test) appended to every action's cost line; {p}
  chipSavedYou:  "♥ has fed you when you needed it",
  chipSavedYouShort:"♥ has fed you",   // P27 phones: the long one was cut off mid-word in the chip row
  chipYouSaved:  "✚ you saved her life",
  chipVisiting:  "visiting from {roost}",   // (test) keep "visiting from"; {roost}
  chipBitYou:    "bit you · n{n}",   // (test) {n}
  chipGroomed:   "groomed tonight",
  chipShared:    "shared with tonight",
  chipDisplacedYou:"displaced you · n{n}",   // (test) {n}
  chipToleratedYou:"tolerated you",   // (test)
  chipYouDisplaced:"you displaced {obj} · n{n}",   // (test) {obj} {n}
  chipYielded:   "yielded to you",   // (test)
  chipRebuffed:  "rebuffed you · n{n}",   // {n}
  /* P21 phones (Bryson: the buttons and the web have to share one screen): the same five actions in
     a two-column grid, so each one is a short name over a cost line. Same numbers, fewer words. */
  /* P24 (Bryson, from player feedback: "unclear wording, like what it means for a bat to be
     tight-furred"). The tags in bat-data TRAITS always had a plain-language hint beside them; it
     was only ever shown as a one-off sentence the night you worked the bat out, and never for a
     far-ranger or a thin bat. Now the chip carries it on hover and the panel says it in words
     every time you look at her. {tag} {hint} */
  traitHint:     "{tag}: {hint}.",
  panelOneShare: "You can bring up one meal a dawn. ({n} left tonight, or a second one if you are still nearly full of blood.)",   // (test) P10 lever 3; {n}
  shareWhyOne:   "you have already given a meal this dawn",   // (test) P10 lever 3
  shareWhyNotHungry:"not hungry", shareWhyNoStamina:"not enough stamina", shareWhyLow:"you need enough blood to get through the night too",   // P32: the give bar no longer needs a fed night, only a night of blood in hand
  shareWhyFever: "feverish: you can't bring food back up",   // (test) keep "feverish"
  sleepBtn:      "Sleep until dusk →",
  /* P26 the two dawn bars. Both read as a percentage of what tonight left you, both stop every 5%,
     and neither will go past what you are actually holding. */
  nfSleepStarving: "Still starving: {names}. If nobody feeds them, they may not wake at dusk.",   // P37 A10
  nfNetworkKey: "Network key",
  nfKeyFriend: "Friend: a thicker green ring means a closer bond.",
  nfKeyHungry: "Light red ring: hungry, she came home empty.",   // P37 A2: hungry is crimson again, lighter than starving
  nfKeyStarving: "Deep red, filled and pulsing: starving.",
  nfKeyCough: "Amber ears and an amber outer ring: coughing, even when she is hungry too.",
  herRowBond:   "Bond", herRowFed:"Fed tonight", herRowBack:"Feeds you back", herRowHealth:"Health", herRowFriends:"Friends",   // 12/11: her story card rows
  herYes:       "Yes", herNo:"No", herOften:"Often", herSometimes:"Sometimes", herRarely:"Rarely", herNotYet:"Not yet", herHealthy:"Healthy", herNone:"None yet",
  nfTagHungry:  "Hungry",   // 12/11: the status tags beside her name on the roost panel
  nfTagStarving:"Starving",
  nfTagCough:   "Coughing",
  nfVisitTag:   "Visiting from {roost}",   // 12/11 (Bryson): beside her name on the roost panel, what the blue flag means; {roost}
  nfKeyVisitor: "V badge: visiting from another roost.",
  nfKeyUnknown: "Grey: a bat you barely know.",
  nfKeyLinks: "Faint lines: bonds between other bats.",
  nfAbout: "Her story",
  nfFullTag:     "full",   // 12/11: the tiny tag on the give bar's mark: past it she is full
  groomBackNote: "{name} groomed you back!",   // 12/11: the small happy note after a groom that is returned; {name}
  nfAboutName: "About {name} and your bond",
  nfRisk: "{p}% illness risk per contact",
  nfChoose: "How will you look after her?",
  nfGroomPurpose: "Build your bond",
  nfGivePurpose: "Help her feed",
  nfDonation: "{n} meal left; another only if you are nearly full.",
  nfStamina: "stamina spent",
  nfBond: "bond gained",
  nfBondMax: "bond gained (max)",   // P37 C1: the give bar is past the full-crop mark
  slGiveBondCap: "Past {mark}, more blood still helps her, but your bond stops growing.",   // P37 C1; {mark}
  nfGroomBack: "grooms you back",
  nfBloodLeft: "blood left",
  nfPoints: "points",
  nfSpendStamina: "Stamina to spend",
  nfSpendBlood: "Blood to give",
  nfLimit: "Limit {n} / 100",
  nfDawnAt: "Dawn {n} · {roost}",
  nfRoostInfo: "Roost details",
  slGroomLab:    "Groom her",
  slGiveLab:     "Bring up blood",
  slGiveLabSave: "Save her life",
  slPct:         "{pct}",   // P27: the bars read as a number out of 100, not a per cent
  slGroomSub:    "Bond +{gain}, and she grooms you back about {p}% of the time.",   // P27: the bar beside it already says how much; {gain} {p}
  slGiveSub:     "{blood} \ud83e\ude78, which leaves you {left} of {cap} and costs the same {pct} of tonight's stamina.",   // {blood} {left} {cap} {pct}
  /* P26 phones. The bar's own percentage sits right beside these lines, so repeating it there is
     wasted space; what is left is only what the bar cannot show you. */
  slGroomSubShort:"bond +{gain} · groom-back {p}%",   // P27 phones, as short as it can be and still say both; {gain} {p}
  slGiveSubShort:"leaves you {left} 🩸",   // P27 phones: the bar already says what you are giving; {left}
  slGivePts:     " Worth about {n} points.",   // {n}
  slGivePtsShort:" · {n} points",   // P26/P27 phones, joined into the same dot-separated strip; {n}
  slGiveSpill:   " She can only hold so much, so some of this would be wasted.",
  slGroomGo:     "Groom her",
  slGiveGo:      "Give blood",
  slGiveGoSave:  "Save her",
  slGroomCap:    "You have {have} of tonight's stamina, so the bar stops at {pct}.",   // P27: the bar only stops on 5s, so what you hold and where it stops are not always the same number; {have} {pct}
  slGiveCap:     "You need enough blood to get through the night too! You are holding {blood} \ud83e\ude78, so the bar stops at {pct}.",   // P32, Bryson's line; {blood} {pct}
  slNone:        "nothing left to spend tonight",
  slGroomShort:  "Groom", slGiveShort:"Give",
  groomBack:     " <strong>{name} grooms you back.</strong>",   // {name}
  mitesGone:     " The mites are gone!",
  actSave:       "{name} feeds from your mouth: {label}, -{blood} 🩸. <strong>You just saved her life!</strong> Bats remember that more than anything.",   // {name} {label} {blood}
  actShare:      "{name} feeds from your mouth: {label}, -{blood} 🩸. Bats remember how much you gave.",   // {name} {label} {blood}
  slAmount:      "{pct} of a full meal",   // P26/P27: what the tier labels used to say, now the bar's own reading; {pct}
  slGroomActShort:"You work through {name}'s fur.",   // P29 phones: the bar said how much, so this is only what happened; {name}
  slGroomAct:    "You spend {pct} of the night on {name}'s fur.",   // P26; {pct} {name}
  dawnFriendFed: "On the way in, <strong>{name}</strong> brought up part of her own meal for you. You came home empty and she noticed.",   // (test) P10 lever 1; {name}

  /* ── End of the season ── */
  seasonEnd:     "",
  endSurvived:   "You survived all {nights} nights!",   // {nights}
  endBitSaved:   "you saved {names} from starving",   // {names}
  endBitSaviors: "{names} once kept you alive",   // {names}
  endBitRank:    "you took {n} wound{s} by rank",   // {n} {s}
  endBitRoosts:  "you slept in {n} of the colony's {total} roosts",   // {n} {total}
  fullRoostLine: "every bat you started the season with is still hanging beside you",   // (test)
  endLostLine:   "the roost lost {names} along the way",   // {names}
  endAlong:      "Along the way {bits}.",   // {bits}
  endAvg:        "Final average bond {avg}.",   // {avg}
  endReal:       "Real vampire bats survive bad nights the same way, with help from their friends.",
  endLinksLead:  "Want the real thing?",   // P32: the end card's row of links to the rest of the site
  endLinkScience:"Read the science", endLinkPhotos:"See the bats I work with", endLinkResearch:"My research",
  shareBtn:      "Share this run", shareCopied:"Copied! Paste it anywhere.",
  shareText:     "I lasted {nights} nights as a vampire bat and scored {score}. Can you? {url}",   // {nights} {score} {url}
  shareTextDead: "I starved on night {nights} as a vampire bat, {score} points. Can you do better? {url}",   // {nights} {score} {url}
  deathVerdict:  "You starved on night {night}{storm}, at {roost}.{tried}",   // (test) keep "You starved on night"; {night} {storm} {roost} {tried}
  deathStorm:    ", with the storms overhead",   // (test) keep "storms overhead"
  deathSaved:    " You saved {names} before the end, and that counts in your score.",   // {names}
  deathAdvice:   " Next run, groom and share earlier so friends can feed you when the storms come.",
  deathAdviceDice:" You were making friends, but two bad bites in a row left you nothing. Next run, keep a night of blood in hand for the bad nights.",   // P32: when you groomed most dawns and the dice did it
  badgesLine:    " Badges: {list}.",   // (test) keep "Badges: "; {list}
  badges:{ survivor:"Survivor", bonded:"Bonded", connector:"The Connector", fullRoost:"Full Roost", rank:"Made of Rank" },   // (test)
  badgeRankLine: "You won your meals by rank.",

  /* ── Season events (two per game, shown top right of the status bar from night 1; {night} = the night it lands, {n} = the drawn amount) ── */
  evHeader:      "Night {night}",   // (test) the little header over each event badge; {night}
  evNow:         "Tonight!",   // (test) replaces the header on the night it lands
  evLeft:        "{n} night{s} left",   // {n} {s} while an effect is still running
  evDone:        "over",
  evHudTip:      "The year and its events. The first two icons are this year's two permanent changes, and the ? icons are surprises that land on nights you won't see coming. Hover an icon to read it, tap it to read it in full.",
  evPopKicker:   "Night {night} · something happened",   // (test) the popup header when a surprise lands; {night}
  evPopIcons:    "Its icon stays in the top right. Hover it to see how long it runs.",
  evHiddenHead:  "Surprise",   // (test) header on a hidden event before it lands
  evHiddenTitle: "Unknown event",
  evHiddenSub:   "lands on a night you won't see coming",
  evHuntersTitle:"Hunters came!",
  evHuntersHud:  "{pct}% of the bats",   // {pct}
  evHuntersText: "Many local people dislike bats because they can spread rabies. In anger, they killed {pct}% of the colony at random. <strong>{names}</strong> {isare} gone.",   // {pct} {names} {isare}
  evHuntersNone: "Many local people dislike bats because they can spread rabies. In anger, they came for the colony, but everyone you know got away.",
  evBigstormTitle:"Big storm!",
  evBigstormHud: "one roost falls",
  evBigstormText:"A huge storm tore through the valley and wiped out {roost}. Every bat that slept there is gone.",   // {roost}
  evBigstormYou: "A huge storm tore through the valley and wiped out {roost}, your own roost! Everyone who stayed is gone, and you'll sleep at {newRoost} from now on.",   // {roost} {newRoost}
  evCattleTitle: "Cattle disease!",
  evCattleHud:   "meals x{mult} for {n} nights",   // {mult} {n}
  evCattleText:  "All the cattle are sick. Their blood is only worth <strong>{mult}</strong> as much as before, for the next {n} nights.",   // {mult} {n}
  evPlagueTitle: "Plague!",
  evPlagueHud:   "everyone sick for {n} nights",   // {n}
  evPlagueText:  "A sickness sweeps the colony. Every bat is coughing, you included, for {n} dawns: less stamina, fewer groom-backs, a worse bite, and you can't share blood.",   // {n}  P37 A8: only you are stopped from sharing
  evDominantTitle:"Dominant bats move in!",
  evDominantHud: "angry bats everywhere, {n} nights",   // {n}
  evDominantText:"A dominant group has infiltrated the colony. For {n} nights every roost has an angry bat, and each dawn there is about a {bite}% chance she bites you, unless a bat you trust hangs beside you.",   // {n} {bite}  P37 A8: was "will probably hurt you" (it is about one dawn in ten)
  evDeafTitle:   "Injured ears!",
  evDeafHud:     "half your calls miss, {n} nights",   // {n}
  evDeafText:    "A loud noise has left you half deaf for the next {n} nights. Bats find each other by their calls, so half the time the bat you reach for at dawn turns out to be somebody else.",   // {n}
  evDeafMiss:    " You reached for {want}, but in the dark it was {got}.",   // {want} {got}
  evDriveTitle:  "Cattle drive!",
  evDriveHud:    "+{n} animals, {nights} nights",   // {n} {nights}
  evDriveText:   "A rancher moved a new herd into the valley. For {nights} nights there are {n} more animals within reach, and the big ones are twice as common.",   // {n} {nights}
  evDroughtTitle:"Drought!",
  evDroughtHud:  "thin herds, {n} nights",   // {n}
  evDroughtText: "A dry spell. The far valley is empty and the herds nearby are thin: no more than {max} animals within reach for {n} nights.",   // {max} {n}  P37 A8: no "company at every wound" (the wounds are no busier)
  evNewcomersTitle:"Newcomers!",
  evNewcomersHud:"+{n} strangers per roost",   // {n}
  evNewcomersText:"A wave of strangers has joined the colony: {n} new bats in every roost.",   // {n}
  evMitesTitle:  "Mite bloom!",
  evMitesHud:    "fur fouls x{mult}, {n} nights",   // {mult} {n}
  evMitesText:   "The wet weather brought a bloom of mites. For {n} nights your fur fouls twice as fast.",   // {n}
  evMoonTitle:   "Bright nights!",
  evMoonHud:     "full moon for {n} nights",   // {n}
  evMoonText:    "Clear skies and a full moon for {n} nights running. The cattle can see you coming.",   // {n}
  evColdsnapTitle:"Cold snap!",
  evColdsnapHud: "grooming costs {save}% less, {n} nights",   // {save} {n}
  evColdsnapText:"A cold front settles in for {n} nights. Everyone huddles tight, which makes grooming easy: every groom costs {save}% less stamina.",   // {save} {n}  P37 A8: there is no long groom any more

  /* ── The year (P9, 2026-09-03 evening): two permanent changes drawn at the start, read once in the
        first-dusk popup, then icons top right of the status bar for the whole season ── */
  yrKicker:      "The season ahead",   // (test) P37: the header of the year briefing, on the night-2 dusk now
  yrHead:        "Welcome to bat world!",   // (test) Bryson's words, 2026-09-04; P37: the night-1 flight's headline
  yrLead:        "The season ahead. Click to find out more.",   // (test) 12/11 Bryson's words, the only line now (was "These apply all season. Click to find out more."); 12/10 (was "These hold all season. Tap one for the numbers.")
  yrAgain:       "This applies all season. Tap its icon in the status bar to read it again.",   // (test) the note under a year popup
  yrHudHead:     "This year",   // (test) the header in a year icon's hover text
  yrRoughTitle:  "A rough year", yrRoughHud:"angry bats in every roost; animals x{occ} as likely to be taken",
  yrRoughText:   "Angry bats in every roost: without a trusted friend beside you, at least {bite}% of dawns end in a bite. But the cattle are less crowded: any animal is x{occ} as likely to have a bat on it.",   // {occ} {bite}  P37 A8: the real odds
  yrStingyTitle: "A stingy year", yrStingyHud:"only close friends feed you when you run out; grooming builds bonds {groom} times faster",
  yrStingyText:  "Only close friends will feed you when you run out, but every grooming builds a bond {groom} times faster.",   // {groom}
  yrSicklyTitle: "A sickly year", yrSicklyHud:"a cough that never leaves ({cough} times as many coughing bats); meals x{mult}",
  yrSicklyText:  "A cough sticks around all season, with {cough} times as many bats coughing, so every bat you touch is a risk. But the herds are fat: every meal is worth x{mult}.",   // {cough} {mult}
  yrQuietTitle:  "A quiet year", yrQuietHud:"small roosts; the bats there take to you quickly",
  yrQuietText:   "Roosts are {size} times the usual size: fewer bats to know or to feed you, but every bond builds quickly.",   // {size}
  yrGenerousTitle:"A generous year", yrGenerousHud:"any bat who knows you may feed you; meals x{mult}",
  yrGenerousText:"Even a half friend will feed you when you run out, but the cattle are thin: every meal is worth x{mult}.",   // {mult}
  yrRestlessTitle:"A restless year", yrRestlessHud:"{switch}% of bats change roost each night; nobody minds a stranger",
  yrRestlessText:"About {switch}% of the colony moves each night. But nobody minds a stranger, so at a new roost the bats groom you back as readily as anyone, and any bat who knows you a little may feed you.",   // {switch}  P37 A8: sickness and bites still find a newcomer
  yrCrowdedTitle:"A crowded year", yrCrowdedHud:"roosts {size} the usual size; {free} more bonds you can look after",
  yrCrowdedText: "Roosts are {size} times the usual size: more bats to know and {free} more bonds you can look after, but sickness spreads faster.",   // {size} {free}
  yrLeanTitle:   "A lean year", yrLeanHud:"never more than {max} animals, x{occ} as likely to be taken; meals x{mult}",
  yrLeanText:    "Never more than {max} animals in reach and each one x{occ} as likely to be taken already, but the ones left are fat: meals x{mult}.",   // {max} {occ} {mult}
  /* P37 (B1): one sentence per year for the night-2 briefing, no numbers (the numbers are one tap away) */
  yrRoughShort:  "Angry bats in every roost, but the cattle are less crowded.",
  yrStingyShort: "Only close friends feed you when you run out, but grooming works faster.",
  yrSicklyShort: "A cough goes around all year, but the herds are fat.",
  yrQuietShort:  "Small roosts, and the bats in them warm to you quickly.",
  yrGenerousShort:"Any bat who knows you may feed you, but the cattle are thin.",
  yrRestlessShort:"Bats change roosts often, and nobody minds a stranger.",
  yrCrowdedShort:"Big roosts: more friends to make, and sickness spreads faster.",
  yrLeanShort:   "Few animals and more bats on each, but every meal is fat.",
  yrTapMore:     "tap for the numbers",   // read out (not shown) on each year row that opens its popup

  /* ── P37 coach lines: the first two nights as a quick tutorial (one line each, shown only with tips on) ── */
  tipsToggle:    "Show tips for the first two nights",   // the switch under the Begin button
  coachHide:     "hide tips",   // the small control at the end of every coach line
  coachHideAria: "Hide the tips for the first two nights",
  coachFlight:   "You're a young vampire bat, and tonight you need a meal. Follow the colony out.",
  coachPasture:  "Tap an animal to size it up: calves are easy, prime cows are big.",
  coachApproach: "Tap Approach to bite. You get one bite a night.",
  coachNight:    "You can only go {n} day{s} without blood now. After that, your friends will have to save you.",   // {n} {s}; 12/11 follows Bryson's line below
  coachNightFull:"You can only go 3 days without blood. After that, your friends will have to save you.",   // 12/11 Bryson's exact words (was "Blood is your fuel: ...");   // P37: said only when the crop is full; {n} {s}
  coachNightEmpty:"You're out of blood, so you have to beg a roost-mate to feed you.",
  coachDawnGive: "{name} came home empty. Share blood with her: bats remember who fed them.",   // {name}
  coachDawnGroom:"Tap a bat to groom her",   // 12/11 Bryson's exact words
  coachDawnSleep:"Spend what you want then sleep until dusk.",   // 12/11 Bryson's exact words
  coachRoost:    "Your friends sleep at home, and only they can feed you.",
  coachDawn2:    "Grooming builds a bond; giving blood builds it faster.",   // 12/11 (Bryson): the storm-nights sentence is cut

  /* ── Popups (P9): the OK button, the dawn hazard popup, the dawn-event popup, the help popups ── */
  popOk:         "OK →",   // (test) every popup's button
  hzKicker:      "Dawn · a hard night",   // (test) the header of the hazard popup
  hzHeadSick:    "You wake up feverish.",
  hzHeadHurt:    "You wake up bleeding.",
  hzHeadBoth:    "You wake up feverish and bleeding.",
  hzHeadHealed:  "You wake up well.",   // P37: the culvert
  hzHealed:      "The cool air in the culvert cleared your fever and your wound.",   // P37
  deKicker:      "Dawn · at the roost",   // (test) the header of a dawn-event popup (squabble, pup, newcomer)
  helpKicker:    "How it works",   // (test)
  helpDawnHead:  "The roost at dawn",
  skillKicker:   "Your hunting",   // (test) the Skill popup header
  skillTitle:    "Feeding success on {who} tonight: about {p}%",   // (test) {p} {who}
  skillIntro:    "You get better with practice, and the night, the animal and any bat at the wound all change it too. A plus makes the bite likelier to fail, a minus makes it likelier to land.",
  skillFail:     "So about {p}% of your bites go wrong tonight and wake the animal.",   // {p}
  skillOwn:      "your skill {p}%",   // {p} the first item in the hover strip
  helpNightHead: "The night",
  helpNightText: "Your progress saves at the start of every night. At dusk you choose where to hunt. At the pasture you size up an animal, bite, and either eat or fly home hungry. On the way home you choose which roost to sleep in, and only the bats hanging there can help you. On your first two nights the colony always feeds a youngster who begs. After that, two hungry nights in a row and begging is all you have left, so groom and feed your friends before you need them.",
  creditModel:   'Bat model: "<a href="https://sketchfab.com/3d-models/bat-8719886cf8f645ca9d53d766976baf9c" target="_blank" rel="noopener">Bat</a>" by Dzimge (Sketchfab), <a href="http://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>',   // revamp 12/8 (Bryson approved the words): the CC BY credit of the 3D bat model; help popup and end card
  creditCattle:  'Cattle models: "<a href="https://sketchfab.com/3d-models/bull-d0f2ff31252a4c9cb084b1ac3a2e4d8b" target="_blank" rel="noopener">Bull</a>" by stealth86 and "<a href="https://sketchfab.com/3d-models/calffbx-7376659c08a24ffebf7d92523d6d499d" target="_blank" rel="noopener">calf(fbx)</a>" by shikimika (Sketchfab), <a href="http://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>.',   // revamp 12/8: the CC BY credit of the two cattle models (the calf and the humped prime cow on the stage); help popup
  creditSounds:  'Sounds: recordings by <a href="https://freesound.org/people/BenjaminNelan/" target="_blank" rel="noopener">BenjaminNelan</a>, <a href="https://freesound.org/people/LilMati/" target="_blank" rel="noopener">LilMati</a>, <a href="https://freesound.org/people/moodyfingers/" target="_blank" rel="noopener">moodyfingers</a>, <a href="https://freesound.org/people/jack_urbanski/" target="_blank" rel="noopener">jack_urbanski</a>, <a href="https://freesound.org/people/sgossner/" target="_blank" rel="noopener">sgossner</a>, <a href="https://freesound.org/people/egomassive/" target="_blank" rel="noopener">egomassive</a>, <a href="https://freesound.org/people/leonelmail/" target="_blank" rel="noopener">leonelmail</a>, <a href="https://freesound.org/people/GnoteSoundz/" target="_blank" rel="noopener">GnoteSoundz</a>, <a href="https://freesound.org/people/kyles/" target="_blank" rel="noopener">kyles</a>, <a href="https://freesound.org/people/Cloud-10/" target="_blank" rel="noopener">Cloud-10</a>, <a href="https://freesound.org/people/JarredGibb/" target="_blank" rel="noopener">JarredGibb</a>, <a href="https://freesound.org/people/OwlStorm/" target="_blank" rel="noopener">OwlStorm</a>, <a href="https://freesound.org/people/Breviceps/" target="_blank" rel="noopener">Breviceps</a>, <a href="https://freesound.org/people/PercussionFiend/" target="_blank" rel="noopener">PercussionFiend</a>, <a href="https://freesound.org/people/TurboFool/" target="_blank" rel="noopener">TurboFool</a>, <a href="https://freesound.org/people/Garuda1982/" target="_blank" rel="noopener">Garuda1982</a>, <a href="https://freesound.org/people/Defelozedd94/" target="_blank" rel="noopener">Defelozedd94</a>, <a href="https://freesound.org/people/felix.blume/" target="_blank" rel="noopener">felix.blume</a>, <a href="https://freesound.org/people/jmbphilmes/" target="_blank" rel="noopener">jmbphilmes</a>, <a href="https://freesound.org/people/DiArchangeli/" target="_blank" rel="noopener">DiArchangeli</a>, <a href="https://freesound.org/people/marc.om/" target="_blank" rel="noopener">marc.om</a>, <a href="https://freesound.org/people/BonnyOrbit/" target="_blank" rel="noopener">BonnyOrbit</a>, <a href="https://freesound.org/people/TheWandermiles/" target="_blank" rel="noopener">TheWandermiles</a> on <a href="https://freesound.org" target="_blank" rel="noopener">Freesound</a>, all <a href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noopener">CC0</a>.',   // 12/11: Bryson's sound picks (sound_candidates/credits.md)
  creditMoon:    'Moon: <a href="https://svs.gsfc.nasa.gov/4720" target="_blank" rel="noopener">NASA\'s Scientific Visualization Studio</a> (public domain).',
  creditIcons:   'Icons: Lorc, Delapouite and sbed (<a href="https://game-icons.net" target="_blank" rel="noopener">game-icons.net</a>), <a href="http://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener">CC BY 3.0</a>.',   // revamp 12/8: the icon credits, wording NOT yet approved by Bryson; help popup
  panelPickShort:"Tap a bat to groom her",   // 12/11 (Bryson: "make the tip just say Tap a bat to groom her")   // (test) the short line in the empty partner panel

  /* ── P11 (Bryson): the night summary is the outcome word plus a row of change chips.
     Every number the old prose carried is one chip; nothing else is on the screen. ── */
  chipMeal:      "+{meal} 🩸 from {cow}",   // (test) {cow} {meal}
  chipMealFull:  "+{meal} 🩸 from {cow}, and you are full",   // P37 A3: the meal was bigger than the room left; {meal} = what went in; {cow}
  chipPts:       "+{pts} points: you fed tonight",   // {pts}
  chipPrimeSolo: "+{pts} points: prime cow, fed alone",   // {pts}
  chipFarFed:    "+{pts} points: far valley meal",   // {pts}
  chipWaited:    "a waited wound runs slower",   // (test) keep "waited wound"
  chipCofedMate: "shoulder to shoulder with {name}",   // (test) keep "shoulder to shoulder"; {name}
  chipCofedRival:"shoulder to shoulder with {name}, a stranger",   // {name}
  chipDisplaced: "you pushed {name} off the wound",   // {name}
  chipWaitFree:  "the wound came free",
  chipLearned:   "the cuts come easier now",
  chipStarvOne:  "{name} is starving",   // {name}
  chipStarvMany: "{n} roost-mates are starving",   // {n}
  chipBegs:      "{n} roost-mate{s} came home empty",   // {n} {s}
  chipNoBegs:    "nobody is begging tonight",
  chipUnfed:     "unfed night costs {burn} blood",   // (test) keep "costs {burn} blood"; {burn}
  chipUnfedFar:  "a long, cold commute costs {burn} blood",   // (test) keep "long, cold commute"; {burn}
  chipConsolation:"+{pts} points: you made it home",   // {pts}
  chipNight:     "+{pts} points: another night survived",   // {pts}
  chipReserve:   "blood {n} of {cap} 🩸",   // (test) {n} {cap}
  chipHungry:    "one more unfed night and you beg for your life",
  chipMitesIn:   "🕷 mites moved in, -{drain} 🩸 a night",   // {drain}
  chipMitesCost: "🕷 mites took another -{drain} 🩸",   // {drain}
  chipDamper:    "easier bite tonight",
  chipRescueOdds:"the chance that one of them would save you was {p}",   // {p}
  chipSavedBy:   "{name} came through",   // {name}
  chipFriendFed: "{name} fed you +{n} 🩸",   // P32: a close friend brought up part of her meal on a hungry night, on both layouts; {name} {n}
  roundNoBlood:  "no meal, no blood left",   // P26: was a hard-coded "no meal, reserve empty" in bat-game.js, and "reserve" is a name for blood that P25 retired

  /* ── P11: the dawn network legend (one line under the web) ── */
  netLegend:     "Green ring: a friend, thicker means closer · light red: hungry · deep red, pulsing: starving · amber: coughing · V badge: visiting from another roost · grey: a bat you barely know (in a crowded roost, tap her for her name) · faint lines: their own bonds",

  /* ── P11: the log and exit buttons folded into the status bar ── */
  hudTipPrompt:  "Tap any bar to see what it means.",   // (test) P28: one line on a phone, where the old wording ran to three
  hudControls:   "Log · sound · help · exit",
  tipMenu:       "Log, sound, help, exit",   // the phone's one menu button
  menuKicker:    "Menu",
  menuLogShow:   "Show the night log", menuLogHide:"Hide the night log",
  menuSound:     "Sound settings",   // P37: opens the three switches
  sndKicker:     "Sound",   // P37 D3: the sound settings panel
  sndFx:         "Effects", sndFxSub:"bites, moos, wingbeats and clicks",
  sndMusic:      "Music", sndMusicSub:"soft piano music",
  sndAmb:        "Ambience", sndAmbSub:"crickets, wind, rain and the dawn birds",
  sndOn:         "On", sndOff:"Off",
  sndNote:       "Remembered on this device.",
  menuHelp:      "How it works",
  menuSheet:     "This year, events and mite risk",   // P37 phones: the same sheet the night cell opens
  menuExit:      "Exit to the start (progress is saved)",
  tipLog:        "Show or hide the running log of what happened tonight.",
  tipExit:       "Leave the game. Your progress saved at the start of this night.",

  /* ── HUD: labels and the hover explanations ── */
  /* P26: on a phone the night cell is about 95px wide and "Night (icon) . full moon" does not fit;
     the short form drops the word, the count below it still reads as the night, and the tip says so. */
  hudNightShort:"{cond}",   // {cond}
  hudNight:"Night {cond}", hudBlood:"Blood 🩸 {n}", hudStamina:"Stamina ⚡ {n}", hudMiteRisk:"Mite risk {n}%", hudMites:"🕷 Mites!", hudScore:"Score", hudEvents:"Year · events", hudSeason:"Season",   // {n} {p}
  tipNight:      "Which night of the season this is, and what the night is like. A fat herd adds +{rich} 🩸 to every meal; moonlight and rain make your bite likelier to fail. The last two nights are storms.",   // {rich}
  condTagStorm:  "· storm", condTagSquall:"· rain", condTagRich:"· fat herd",
  condTagBright: "· full moon", condTagDim:"· half moon", condTagDark:"· no moon",   // (test) the word beside the night's icon
  tipBlood:      "The blood you are carrying, out of {cap}. An unfed night costs you {burn} of it, and at zero you have to beg. A meal never takes you past {cap}, so anything above the end of the bar is spilled.",   // {cap} {burn}
  tipTicks:      "Dark hours left tonight. Approaching an animal costs one, waiting costs one. At zero you fly home.",
  tipStaminaNight:"Stamina is spent at dawn. What you see is what last dawn left; you get your new stamina when you land at a roost.",   // P37 A11: appended to the stamina tip during the night
  tipStamina:    "What you have left to spend on other bats this dawn, out of {full}. Grooming spends whatever you set the bar to, and bringing up blood spends the same again. You get the whole {full} back at the next dawn, so there is no saving it. You start short when you are hungry ({lowCost} less at {lowAt} blood or under), feverish ({sickCost} less) or carrying a wound ({hurtCost} less).",   // {full} {lowAt} {lowCost} {sickCost} {hurtCost}
  tipGroomed:    "Mite risk climbs the longer nobody grooms you. Past {thr}%, mites can move in and drain {drain} 🩸 every night. Being groomed BACK is the fix: groom a bat and she may return it, which brings your risk down.",   // {thr} {drain}
  tipMites:      "Mites are draining {drain} blood every night. Get a roost-mate to groom you to clear them.",   // {drain}  P37: read out of 100 like every other blood
  tipRoost:      "How many bats are hanging with you tonight, and where. Only bats present can feed you or be fed.",
  tipScore:      "Your score: nights survived, meals, shared wounds, lives saved, the blood you still carry and the bonds you hold at the end.",
  tipState:      "Sick: two dawns of fewer actions, fewer groom-backs, no sharing, and a worse bite. Wounded: two dawns of one less action.",
  tipSick:       "Feverish: {n} more dawn{s} of fewer actions, fewer groom-backs, no sharing, and a worse bite.",   // {n} {s}
  tipHurt:       "Wounded: {n} more dawn{s} of one less action.",   // {n} {s}
  tipSeason:     "What this season is like. Tap to read it in full.",
  tipSkill:      "Your feeding success tonight, on {who}. Every animal is different, so this number moves when you pick another one. Tap for the full breakdown.",   // (test) {who}
  skillWho:      "this {tier}",   // {tier} the picked animal's kind, e.g. "this prime cow"
  skillNoPick:   "a steer",   // nothing picked yet, so the number is against a plain steer
  skillNoPickTip:"You have not picked an animal, so this is a plain steer.",
  meterSick:     "Sickness", meterTight:"Tight blood", meterAttention:"Attention", meterSwitch:"Roost shuffling",   // the four season bars
  tipHelp:       "How the game works, again.",
  tipSound:      "Sound: effects, music and ambience, each on or off. Remembered on this device.",
  meterMeal:"meal {n} 🩸", meterMealFits:"meal {n} 🩸", meterBite:"feeding success {p}%",   // (test) P21 Bryson: the bars above a picked animal say what they are; {n} {cap} {p}
  mealSpill:     "you can only hold {cap}, so {spill} 🩸 of this one spills",   // (test) {cap} {spill}
  endLedgerHead: "Where the score came from",   // (test)
  endLedgerTotal:"Total",
  endLineNights: "Nights, meals and everything you did along the way",
  endLineSurvive:"You lived through the whole season",
  endLineBonds:  "{n} real bond{s}, counted the way this season counts them",   // {n} {s}
  endLineBest:   "Your closest friend, {name} (bond {trust})",   // {name} {trust}
  endLineNoBest: "No close friend to speak of",
  endLineRecip:  "{n} friend{s} who fed you when you needed it ({names})",   // {n} {s} {names}
  endLineNoRecip:"Nobody ever fed you",
  endLineBlood:  "Blood you still carry ({n} of {cap})",   // {n} {cap}   P27: both now read out of 100
  endLineRoost:  "Every bat from your home roost is still alive",
  endLineNoRoost:"Your home roost lost bats this season",

  /* ── Stage captions (the small amber line on the picture) ── */
  capLeaving:"dusk · leaving the roost", capPasture:"the pasture", capChoosing:"the pasture", capApproach:"the approach", capStandoff:"the standoff",
  capChased:"chased off", capShuffle:"shoulder to shoulder", capWoundFree:"the wound comes free", capYields:"the resident gives way",
  capFeeding:"feeding", capKicked:"kicked off", capHome:"home", };

/* ── Achievements: label + description; secret ones stay hidden until earned ── */
const ACHIEVEMENTS = [
  {key:"firstNight", label:"First light",          desc:"Survive your first night."},
  {key:"night5",     label:"Night 5",        desc:"Reach night 5 alive."},
  {key:"survivor",   label:"Wet season",           desc:"Survive all ten nights!"},
  {key:"far",        label:"Far valley",       desc:"Feed in the far valley."},
  {key:"primeSolo",  label:"Best blood",       desc:"Feed alone on a prime cow."},
  {key:"cofeed",     label:"Shoulder to shoulder", desc:"Get let in at another bat's wound."},
  {key:"rank",       label:"Shoved",              desc:"Push another bat off a wound."},
  {key:"stormFed",   label:"Rain hunter",          desc:"Feed on both storm nights."},
  {key:"firstShare", label:"A sip for a friend",   desc:"Share blood for the first time."},
  {key:"lifesaver",  label:"Lifesaver",            desc:"Save a starving bat with your blood."},
  {key:"saved",      label:"Rescued",          desc:"Beg with no blood left, and get fed."},
  {key:"lookedAfter",label:"Looked after",         desc:"Get fed by a close friend on a hungry night."},
  {key:"bonded",     label:"Bonded",               desc:"Take a bond to 0.8 or higher."},
  {key:"connector",  label:"The connector",        desc:"End a season with the Connector badge."},
  {key:"fullRoost",  label:"Full roost",           desc:"End the season with every hollow resident alive."},
  {key:"explorer",   label:"Explorer",          desc:"Sleep in three different roosts in one season."},
  {key:"homebody",   label:"Born here",            desc:"Survive the season without ever leaving the hollow."},
  {key:"fever",      label:"Sick but alive",    desc:"Fall sick and still survive the season."},
  {key:"scarred",    label:"Scarred",              desc:"Get bitten at a roost and still survive the season."},
  {key:"forgiveness",label:"Fed a biter",          desc:"Share blood with the bat who bit you.", secret:true},
  {key:"patience",   label:"Patience",             desc:"Wait twice at one wound and still feed there.", secret:true},
  {key:"ghost",      label:"Ghost",            desc:"Survive the season without grooming anyone.", secret:true},
  {key:"struckTwice",label:"Unlucky",         desc:"Starve on night 1 or 2.", secret:true} ];
