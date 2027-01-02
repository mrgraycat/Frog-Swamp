# Swamp Boss Frog — Design Brief and Pitch

**A top-down swamp survival arcade game for phones, tablets and desktop browsers.**
Run-based, one-thumb and one-key, an ecology you eat your way through, and a boss frog that grows with you.

This document is written to be handed to a studio or publisher as the complete description of the game as it exists today: what it is, how it plays, every number that drives it, what it is made of technically, what is already built, and where it could go next.

---

## 1. The pitch in one paragraph

You are a frog in a vast, dark, living swamp. Your only limb is your tongue: you aim it anywhere on the compass and lash bugs out of the air to score points and to heal. Everything that is smaller than you is food, everything bigger bites back, and the water and the mud each slow you differently, so where you stand decides whether you live. Fell the giant bullfrog that rules the deep water and the swamp itself levels up — it gets bigger, more crowded with predators, and the next bullfrog comes back bigger still. You have three lives, gems to spend on the tongue, and a rank to earn before the run is over. It is a fifteen-second learn, a five-minute run, and a "one more go" that lasts all evening.

## 2. What it is, in industry terms

| | |
|---|---|
| **Genre** | Top-down arcade survival / roaming predator game, run-based |
| **Session length** | 3–10 minutes per run; a run ends when three lives are spent |
| **Comparable titles** | Feeding Frenzy crossed with Snake, with the run-and-rank structure of a score-attack arcade game and the ecology pressure of a light survival roguelite |
| **Input** | Touch (portrait or landscape phone, tablet) and keyboard, both always on, no mode switch |
| **Platform** | HTML5 / WebGL browser game (Phaser 4), phone-first, runs offline from static files |
| **Players** | Single player, local only: no account, no backend, no live ops |
| **Monetisation today** | None served — no ad SDK, no IAP, no analytics. The optional rewards of a run are built behind one seam (`rewards.js`), so an ad network can be put behind them by changing that file alone |
| **Core fantasy** | Being the amphibian in the middle of a working food chain, in a world that does not care that you are there |

## 3. The hook: why this game is not a clone

1. **The tongue is the whole game.** It is the weapon, the hand and the tool, and it is aimed freely in any direction rather than pointing where you face. It is also **chargeable**: hold the button and the tongue winds back visibly in the frog's mouth, then flies out further and faster — far enough to reach across a channel at food that is out of reach of a quick flick.
2. **A swamp that runs itself.** Day and night, rain and mist, fireflies at night, lilies that open, logs drifting, a rival frog eating your food, a duck leading her ducklings, turtles patrolling the mud. Nothing waits for the player and nothing is scripted per level: it is one continuous simulated ecology, always running, and the player chooses when to commit to a part of it.
3. **The boss is a peer, not a level gate.** The bullfrog lives in the swamp with you, roams the deep water, and comes back ten seconds after you fell it — bigger, tougher, in a new colour, and eventually able to walk on land, lash its own tongue and hunt you down. Levels are a consequence of hunting, not a screen transition.
4. **The ground is the tactic.** Four terrain types with four movement multipliers, plus diving, hiding in bushes and riding logs: every decision in the game is a decision about where to be.
5. **It is honest about being small.** No cut-scenes, no menus full of currencies, no inventory. The whole meta is a best score, four records and six ranks.

## 4. The core loop, minute by minute

- **Second 1–3.** You start on dry ground in a clearing. Flies drift around you. A tap of the lash takes one; health rises a little, score rises, a pop of "+10" floats up.
- **Second 3–15.** You work outward. A dragonfly is worth more but moves twice as fast; it shies away only when you are almost on it, so a lash that is aimed a body-length ahead works. The chain counter appears beside the score as you eat quickly.
- **Second 15–40.** You meet the water. In the shallows you are at 60% speed, in the deep water 40%. Gators sit in the water and now notice you; leeches crawl in the deep. You learn to cross water in a straight line and to work the mud.
- **Minute 1.** A heron stands in the reeds and takes wing because you came too close. You outrun it on the mud — it has no tongue — and it lands again. The crown-marked arrow at the edge of the screen shows where the bullfrog is: you are not ready yet.
- **Minute 2–3.** You have gems. You pause, spend them on the tongue, and go back to hunting. The bullfrog is in the deep water. You fight it: it crouches, leaps at where you were, and croaks a shockwave you have to hop out of. Twelve flicks later it is down, and the swamp levels up: the frog grows, its health bar climbs, and the next bullfrog is bigger.
- **Later.** From level five the bullfrog follows you onto land. From level ten its own tongue comes at you from across a channel. Night has fallen, fireflies are glowing the way food glows, and the gators have become patient and quick. Three lives, a rank waiting at the end, and a best score to beat.

## 5. The signature mechanic: the lash

| | |
|---|---|
| **Reach** | 200 px at base, +60 px per *Longer reach* level, so up to 380 px |
| **Travel** | Out at 1,000 px/s (1,200 when fully wound), in 12-pixel steps so a fast lash cannot pass through a creature between two frames |
| **Retract** | 700 px/s at base; *Faster return* makes it 980, 1,260, then 1,540 px/s |
| **Cooldown** | 0.25 s after the tongue is back in the mouth, +0.45 s if the lash was wound |
| **Charge** | Hold up to 0.9 s: 1.2× reach and 1.2× speed at full wind |
| **Wind-up feel** | The tip is drawn pulled back into the mouth with a coil of rings and a glow; the HUD button shows a ring of ten dots filling while it is held (the ring is hidden while the button is idle, like the guard's); a hum starts once the hold passes 0.2 s so a quick tap is still just a lash; a haptic tap marks the moment it is fully wound |
| **Damage** | 1 hit for a quick flick, 2 for a fully wound lash, +1 per *Stronger lash* level, and +1 for every five bullfrogs felled |
| **Grab** | The tip grabs the first creature inside its radius (creature radius + 4 px, +10 px per *Wider grab* level) and drags it back to the mouth |
| **Aim** | Tap or click anywhere in the playfield to lash toward that world point; the tongue always leaves the frog's mouth |
| **Limit** | One tongue in the air at a time; a new lash cannot start until the last is home |

Additional rules that make the lash read and feel fair:

- A lash sweeps **every mosquito** at its tip at once, so a thick swarm gives three or four in a single lash.
- While the frog is **hidden** (under the water or inside a bush) the lash still goes out, but it takes nothing: hiding is safety, not a weapon.
- The **golden lily** and the **glowing lily flower** are taken by the lash before any creature, so a rescue is never lost to a fly in front of it.
- A **wound lash** shakes the camera and hits the haptics harder; both tell the player the hit was a heavy one.

## 6. The swamp: the world

| | |
|---|---|
| **Size** | 72 × 72 tiles of 120 px = **8,640 × 8,640 px** (roughly 20 phone screens across) |
| **Layouts** | Every place has its own, dealt from the run's seed: the **open bog** (one bayou river bending round the spawn bank), **Valles Ruins** (one great coolant canyon, four glowing coolant craters, small pools and the broken walls of ancient alien ruins standing on the red dust), and each of the other places its own ground, water and weather |
| **Spawn** | Always dry land, with a clearing of about three tiles around the start so the run never begins in a predator's mouth |
| **Camera** | Follows the frog closely; scenery more than 900 px outside the view is hidden four times a second so the big map stays cheap to draw |
| **Depth sorting** | Everything standing on the ground is sorted into a y-ordered depth band, so the frog passes behind a tree that is above it and in front of one below it |

### Terrain and movement

| Ground | Speed × | Frog speed (px/s) | What lives there |
|---|---|---|---|
| Moss | 1.0 | 185 | snakes, turtles, flies, bushes |
| Mud | 0.85 | 157 | snakes, turtles, flies |
| Shallow water | 0.6 | 135 | gators, herons, lilies, mosquitoes, turtles |
| Deep water | 0.4 | 105 | gators, leeches, logs, the bullfrog, the duck, turtles |

The frog alone walks and swims at its own pace (`PLAYER_PACE` in `src/world.js`): 185 on the moss, 157 in the mud, 135 in the shallows and 105 in the deep, bought up by *Swift feet*. Every predator, rival and the boss frog still read the `SPEED` multipliers above, and a hop keeps the **185 × SPEED** pace it has always had, so no hop reaches further and the Labyrinth's loaded wall-hop gate is untouched. Diving keeps its 0.55 multiplier, so a dive covers about two fifths more ground on the same breath.

Base roster in every swamp: **288 flies, 96 dragonflies, 80 fireflies, 24 beetles, 100 leeches, 45 snakes, 35 gators, 3 rival frogs in each of 3 colours (24 rivals), 15 snapping turtles, 4 standing herons, one duck with five ducklings, six drifting clouds of ten mosquitoes, 32 drifting logs, 900 trees, and hundreds of bushes, reeds, ferns, flowers, lily pads and stones** — each kind growing a little with the levels and stopping at its own cap (see Level scaling).

### Weather and time

| | |
|---|---|
| **Day / night** | 120 seconds each, cross-fading over 4 seconds. Night darkens everything standing on the ground; the flying bugs stay bright; fireflies become brighter and larger and 112 extra ones appear; gators see further and bite more often |
| **Rain** | Falls for 55–70 seconds, clears for 40–70, easing over 2.5 seconds. 120 drops sheet down the view, splash rings land on the water, the ground darkens, a hiss of rain rises and falls, and mist closes the view in so the minimap shows only what is within about 600 px instead of its usual 2,200 px |
| **Phase icon** | A sun or moon sits in the HUD so the player can read the change at a glance |

### Ways to be somewhere else

- **Dive.** Hold the dive control to sink: speed × 0.55, a dim outline, a breath meter that drains in about eight seconds, and nothing in the swamp can find you — leeches, snakes, gators, herons, the duck and the bullfrog all lose you. When the breath runs out you start losing health.
- **Crouch guard.** On the mud and the moss, hold the dive control (or C) and the frog crouches into its guard: it is planted (it does not walk, though it can still lash), and every bite or blow that lands is turned away whole — nothing is lost, the chain holds and the "without being bitten" goals hold. The catch: the guard only protects while its meter is **charging up** (1.1 s); once it fills it is spent, the frog stands, and the meter **charges all the way back down** (2.6 s) before it can guard again. Letting go early ends the guard and the meter winds down from where it was; a guard can only start on an empty meter, and a hop carries the frog out of it. It works on land only (not while diving or on a log), and it turns away damage only — a pull or a grip still holds the frog. The dive button shows it: a shield symbol, a gold glow and a ring of ten gold dots lighting as it charges up, then ten cool cyan dots coming back as it winds down.
- **Bushes.** Crawl into one and the frog sinks into the leaves: dimmed and hidden from every predator, at the cost of a tongue that catches nothing while it is in there.
- **Logs.** Thirty-two logs drift the deep water at 130 px/s, turning as they go. Swim into one and the frog climbs aboard anywhere along its length: faster than swimming, and **gators cannot bite a frog that is riding**. Steer along the log, and across it — its sides keep you on it, so you never fall off — and a step or a hop off either end drops you back in the water.
- **Hop.** A 0.9-second cooldown, 0.32 seconds of movement at 2.4× speed in the direction you are holding. While you are in the air nothing can bite you and the bullfrog's shockwave does nothing — hopping is the dodge.
- **A wound hop.** Holding the hop control winds it like the lash: a ring of ten dots fills at the frog's feet and on the hop button while it is held (hidden while the button is idle), the leap hums past 0.22 s, and letting go leaps **0.62 s at 3.6× speed** — about **410 px**, a channel crossed in one bound, with 1.4 s before the next hop. A quick tap is still the quick hop, and nothing but the frog's own footing limits a wound hop.

| Hop | Quick tap | Fully wound |
|---|---|---|
| Time in the air | 0.32 s | 0.62 s |
| Speed | 2.4 × 185 px/s | 3.6 × 185 px/s |
| Distance | about 140 px | about 410 px |
| Cooldown before the next | 0.9 s | 1.4 s |

## 7. The creatures: the full cast

| Creature | Where | Points | Heals (% of max) | Hits to fell | What it does |
|---|---|---|---|---|---|
| **Fly** | everywhere | 10 | 2% | 1 | Wanders; shies away only within 70 px and slowly, so it stays catchable. The staple food of the swamp |
| **Dragonfly** | everywhere | 15 | 2.5% | 1 | Twice the fly's speed; shies at the same range, so it needs a leading lash |
| **Firefly** | everywhere, brightest at night | 25 | 1% | 1 | Drifts slowly and pulses; at night it pulses brighter and larger, and 112 extra ones rise. Dawn takes it away unless it is on your tongue |
| **Beetle** | everywhere, rare | 30 | **30%** | 1 | Slow and rare, four wing colours; a hard heal — the biggest in the swamp — that is worth crossing the water for once the predators have grown |
| **Mosquito** | six drifting clouds over the water | 2 | 0.4% | 1 | A cloud is thick over the water and thin over land; each mosquito that lands on you takes half a percent of your health a second, and each one swallowed gives back a tiny heal. A sweep of the tongue takes a whole mouthful |
| **Leech** | deep water only | 20 | 3% | 1 | Finds any frog within 150 px and follows at 110 × the ground speed, biting every 0.7 s for 3% of your health. Slowly enough to be outrun, and edible if you turn and lash it |
| **Snake** | mud and moss | 40 | 6% | 2 | Finds you within 200 px and never backs off: it crawls at 110 × the ground speed and bites for 7% of your health every second. Two flicks fell it; it drops a gem on the way down |
| **Crocodile** | shallow and deep water | 150 | 10% | 5 | Three skins. Notices you within 130 px (240 at night) and comes at 70 px/s (95 at night), biting for 16% of your health at reach 92 px (more at night), every 1.6 s. The big prize: it can be felled for 2 gems and 150 points, and it cannot reach a frog riding a log |
| **Heron** | the shallows | 80 | 7% | 2 | Four stand folded in the reeds. Only a frog within 190 px rouses one: it takes wing at 125 px/s over any ground and stabs its beak for 18% of your health when it is 30 px away, then folds its wings again. Being a bird it has no tongue, so a frog on the mud outruns it. Felled, it leaves three gems |
| **Duck and ducklings** | the deep water | 120 / 25 | 8% / 2% | 3 / 1 | A duck paddles with five ducklings 40 px apart in a line. Taking a duckling is worth 25 points, a heal and a gem — and rouses her: she breaks the line and paddles at 150 px/s straight at you, pecking for 15% of your health, then calms and rounds up the line again. New ducklings trail in every 12 seconds; a felled duck returns after 25 |
| **Snapping turtle** | the land and the water | 70 | 7% | 2 | Three shell colours, fifteen a swamp, walking at 12 px/s and paddling at 8 px/s in the water. It turns after any frog within 300 px and closes slowly over the mud, the moss, the shallows or the deep water, biting for 18% of your health and then resting 1.2 s. It tucks into its shell for 1.8 s when you come near, and eight times in ten at the first lash while its shell is ready — not every time — and cannot be hurt at all while tucked in; out of it again, it cannot tuck in for 2.6 s. Two hits fell it for 2 gems. A dull green dot on the minimap |
| **Rival frog** | the land | 100 | 5% | 2 / 3 / 4 | Twenty-four of them, in three colours and in three sizes: small (0.8), the same (1.0) and big (1.3). Its health, the reach of its lash, the bite of its lash and the gems it leaves are all in proportion to its size — about 6% / 8% / 10% of your health a lash, and 1 / 2 / 3 gems. They hop the swamp lashing the flies and dragonflies — up to 130 px out at size 1 — so food is genuinely scarcer where they are. They never start anything and drift away after a while; lashed by you one turns on you for 7 s and fights back — its lash is its only attack, never the bullfrog's leap, grip or croak, and it never pulls you in. Only the killing lash pulls: your killing lash takes it in and swallows it; its killing lash reels you in. Predators will take them too |
| **Bullfrog (the boss)** | the deep water | 1,000 | 20% when felled | 8 quick lashes at level 1 (18 by level 200) | See below |

### The bullfrog

It is the giant frog of the swamp, always about half again as big as you and therefore always the bigger frog on screen.

- **Roams** the deep water. When you come within 260 px it crouches for 0.7 s, turns to you, and **leaps at the spot it marked**: below level 30 the landing spot is locked the moment the crouch starts and a **gold stomp ring** is drawn on it — a second ring closing in over the crouch — and the leap flies there (no further than its reach, 340 px/s, 468 px/s at most from level 60) and lands biting for 13% of your health at first, climbing to a fifth of the bar by level 48 — and no blow ever takes more than that, at any level. Every leap in a chain locks and rings its own spot.
- **From level 30 the leap stops marking its spot**: a gold ring of the leap's own reach (`dash × 0.5 s`) is drawn round the bullfrog with a second ring closing in over the crouch, and the landing spot is locked only as the crouch ends, where the frog is then. **From level 50 the leap leads** the frog's movement by 0.2 s (0.25 s from 75), so a straight line at the cue is caught and turning or hopping is missed. A hop still escapes it at any level; `bossUnlock(30)` and `bossUnlock(50)` say the two new rules as their levels begin.
- **Croaks a shockwave** when it lands: a ring starting at 150 px (1.0× its reach, 1.3× from 30, 1.35× from 50, 1.4× — 210 px — from 60) that spreads out at the pace it is drawn over 0.3 s at first and 0.21 s by level 100 (270 ms at 30, 250 at 40, 235 at 50, 220 at 60, 215 at 75) and hurts the frog only when the ring reaches it, for 15% of your health at first, climbing to just under a fifth by level 50 — unless you are hopping as it comes, which is the answer to it. No two of the bullfrog's blows land within 0.9 s of each other.
- **Every tell quickens with the level, down to its floor by 100**: the lash wind-up 0.55 → 0.50 (30) → 0.42 (40) → 0.38 (50) → 0.35 (60) → 0.32 (75) → 0.30 s; the leap crouch 0.70 → 0.60 → 0.52 → 0.47 → 0.42 → 0.37 → 0.32 s, and a chained leap's crouch is 0.8× that, never under 0.25 s; the counter wind 0.50 → 0.42 → 0.38 → 0.35 → 0.32 → 0.30 → 0.28 s; the croak ring as above. No tell is ever shorter than its floor, so every blow is still seen before it lands.
- **The tongue's catch strip widens with the level**: 34 px each side of its line at the first levels, 38 at 30, 42 at 50, 46 at 70 and 50 at 100. The ring drawn at the end of the wind-up line — and the ring round the tongue's tip in flight — is drawn at that same width, so what is shown is what catches; a hop is still the answer at any width.
- **Rest 2.5 seconds** between attacks (2.4 at 5, 2.3 at 10, 1.9 at 20, 1.6 at 50, 1.2 from 100 — never under 1.2 s), so the fight is a rhythm of lash, hop, lash.
- **Open after every attack**: for 1.1 s after a leap chain (0.9 s from 20, 0.7 s from 60) and after a lash ends, it is open — a **gold ring round it** — and a lash landed in that window counts one extra hit, as a wound lash does. It holds off its next move until the moment has passed.
- **Felled**, it bursts for 1,000 points and five gems, the swamp levels up at once, and the frog gets back a fifth of its health as a small top-up for the next level.
- **Returns ten seconds later**, far across the swamp (at least 2,000 px away), one level higher: **its health counted in your quick lashes** (8 at level 1, 9 at 5, 10 at 10, 11 at 20, 12 at 35, 13 at 50, 14 at 75, 15 at 100, 16 at 150, 18 at 200; each level of Stronger lash cuts the count by 7%, never under 6), bigger, and in a new colour (seven colours in rotation), with a faster leap and a steeper dash. Its bite, lash and croak shares of your health climb slowly and stop at their caps (20%, 15% and 19%), so below level 80 no blow can ever one-shot you at any level. The health bar climbs every level even so: the same count of harder lashes is more health in points.
- **From level 5** it walks out of the water onto the land after you.
- **From level 10** it lashes a heavy tongue of its own, 10% of your health at first and no more than a sixth of the bar. The first moment of the wind-up locks the line and **draws it on the water** for the whole wind-up (a thin pink line out from its mouth to a ring where the tip will arrive), and the tongue fires down that exact line; the catch strip widens with the level (34 px each side at the first levels, 38 at 30, 42 at 50, 46 at 70, 50 at 100) and the ring shows that width. A catch is a **grip**: the frog is reeled in to the bullfrog's mouth and held there, the bullfrog crouches over it and **a red ring closes on its feet** over each wind-up, and when it closes the bullfrog **chomps** for a heavy share of the bar — 22% at first, climbing to **30%** by level 60, 18.7% → 25.5% with Iron hide 3. It chomps again every grace (0.9 s) for as long as the frog is held, so staying to lash it down is a losing race (at level 100 with Iron hide 3, a full bar is gone on the fourth chomp); while it holds, the bullfrog does nothing else and is not open. **A hop breaks the grip at once** — the chomp in flight misses, and the bullfrog then rests and is **open** for its recovery window. Every lash must be charged before the next (1.8 s at 10, 1.75 at 30, 1.6 at 50, 1.2 from 100 — never under 1.2 s), so it never pulls the frog in twice in quick succession. Every hit the frog lands while it is not holding is answered at once, with a 0.5 s wind-up to read (and its own drawn line).
- **From level 20** it leaps twice, rests shorter, and rages under half its health (rest ×0.7, never under the floor) — and it can **slip your lash**: when its charge is ready it slides 110 px sideways out of the tongue's line over 0.22 s (a ripple ring where it leaves), and the lash runs on past it and comes back empty. It only slips while it is down to its roam — never while it is open, winding, with its tongue out, or holding the frog — so a lash landed in its opening or while its tongue is out always lands. The dodge costs it the counter and the open window: it is open for its recovery moment at once, and its charge (3.5 s at 20, 3.2 at 50, 3.0 at 75, 2.6 from 100) starts coming back at once.
- **From level 25** it stops roaming and hunts you across the whole swamp: the chase pace is 46 px/s at 25, 65 at 35, 95 at 50, 120 at 65, 145 at 80, 175 at 100, 185 at 125 and 200 at 150 — level with you on the moss at 125 and faster than you everywhere at 150 — and past 150 it keeps climbing 0.5 px/s a level with no top-out, so the gap closes for ever. Hide under the water or in a bush and it walks to the last spot it saw you and **waits 2 s there** before it goes back to wandering. While it hunts and is off screen, a **red arrow with a skull** at the edge of the screen points at it — told apart from the gold crown arrow that points at the boss at the earlier levels.
- **From level 35** it hops after you when you are beyond its leap's reach (260 px): the crouch is the tell — the leap's own pose, with no ring drawn — and it lands where you are going, the spot led by 0.2 s of your movement (0.25 s from 100), so a straight line is caught and turning, stopping or hopping as the crouch ends is missed. Its reach is 300 px at 35, 340 at 50, 380 at 65, 420 at 80, 460 at 100, 500 at 125 and 540 at 150; its cooldown 3.5 s → 1.4 s and its crouch 0.40 s → 0.28 s. Its landing is the leap's own bite and it rests and opens after it as the leap does.
- **The unlocks are announced** as the level begins: "The bullfrog can follow you onto the land." (5), "The bullfrog has learned to lash its tongue: hop free of its grip or be crushed." (10), "The bullfrog has learned to slip your lash: strike again while it is open." (20), "The bullfrog has become a hunter: it will find you." (25), "The bullfrog has learned to hop after you." (35), "The bullfrog's blows grow heavier with every level." (80), "The bullfrog's blows can kill you in one now." (220) and "The bullfrog's bite can fell you in one bite." (240); and at 30 and 50 the leap's two new rules are announced too.
- **From level 80 the wall**: the shares stop capping and **every level past 80 adds 0.5% of your bar to every blow** — its bite, its lash, its croak and the chomp of its grip (`bossHeft(level)`, `HEFT_STEP` 0.005; the printed share stops at 120%, and a share of the whole bar or more is lethal). A bite is 20% at 80, 25% at 90, 30% at 100, 40% at 120, 60% at 160 and 80% at 200 — with Iron hide 3, 17% / 21.25% / 25.5% / 34% / 51% / 68%; the chomp is 30% at 80, 50% at 120 and reaches the whole bar at about level 220 (256 with Iron hide 3), then the bite at 240, the croak at 242 and the lash at 250, so the blows that could never fell a frog begin to and the top of the game is a no-hit run. Iron hide still takes its 5% a level off every hit. **The landing croak now scatters the food it reaches** (flies, dragonflies, fireflies and beetles within the croak's ring bolt away from the bullfrog for 1.2 s at 1.4× their pace), so healing in the middle of a fight is not a given — the frog arrives healed or pays for the gap.
- **From level 30** its landing croak reaches wider, and **from level 31** its tongue grows longer every level. From level 40 it leaps three times in a row.
- **Past level 200 the fight never tops out**: one more quick lash every 40 levels, with no cap — 20 lashes at 280, 25 at 480, 30 at 680 and 50 at 1,480 (before the Stronger lash cut), and its health set in those lashes, so the fight stays exactly that many lashes however strong the frog's tongue has grown. No blow is any bigger, and every fight takes longer, so every fight has more chances to slip. `bossLashSlope(level)` gives the extra lashes and `bossUnlock(200)` says "The bullfrog's fight grows longer with every level."
- **From level 100 it feeds**: every 5 s in which the frog lands no lash on it, the bullfrog takes back one lash of its health — the health of one quick lash of the frog (`c.lashHp` = `quickLashHits`, so one lash of its bar) — shown as a small gold tick on its bar where the bar stood before it fed. It never heals above its full bar, it never feeds while the frog has it in its grip or while it is open after an attack, and every lash landed on it starts the wait over, so a frog that only dodges loses ground and the fight cannot be won by waiting. `bossUnlock(100)` says "The bullfrog's croak rouses the swamp, and it feeds whenever you leave it be."
- **Past level 600** — with all 20 stacks learned, it begins a **second tier** of boons, one every 50 levels with no top-out (650 → 1, 700 → 2, …), each a new trick with its own floor rather than another stack of the same: **Long arm** (+2 px tongue tip width a stack, 3), **Quick eye** (+0.03 s lash lead a stack, 3), **Restless** (−0.2 s dodge charge a stack, floor 2 s, 3), **Twin croak** (each stack leaves another croak ring a fifth of a second after the last at half the reach, 3), **Deep grip** (the grip takes one more hop to break, up to three hops, 2) and **Feeding** (a lash of its health back a second sooner, floor 3 s, 2). They show as paler gold pips after the twenty gold ones, the row drawn closer together so it still fits the bar. The ones that break a player's tool (the two-hop grip, the second ring) arrive late and are seen coming.
- **Past level 100** it learns a **boon every 25 levels**: one at 125, four at 200, and all 20 stacks by level 600. Never repeating until every boon that still has room has been learned once, and never a bigger blow: **Swift leap** (+8% leap dash, 3 stacks), **Tireless** (−0.1 s rest, 3; the ladder's floor is 1.2 s and the boons take it down to 0.9 s at the least), **Quick throat** (−0.1 s lash charge, 3; down to 0.9 s at the least), **Long croak** (+8% croak reach, 3), **Stalker** (+8% hunter pace, 3), **Chain** (+1 leap in a chain, up to 5, 2) and **Relentless** (−0.1 s recovery window, 3; never under 0.5 s). Each boon learned shows as a small gold pip over the bullfrog's health bar (all of them fit its width), and the boons live in the registry so a life spent keeps them and a new run begins with none.
- **Its state is always readable**: a health bar under the minimap with its health in numbers under it — in the frog's own health points, a quick lash worth a tenth of the frog's full bar, so its full is read on the same scale as the frog's own and is seen to climb with every level — its level in a gold badge beside it (growing with its number, so any level fits), and while it is away a countdown to its next level.

### Level scaling

Every felling raises the level, and every level brings:

- **Predators** — each kind grows at its own small rate from its base count and stops at its own cap: leech 100 +0.6%/level → 160, snake 45 +1% → 100, gator 35 +1.2% → 90, turtle 15 +1% → 40, heron 4 +2% → 8, mosquito clouds 6 +0.8% → 12.
- **Food** — grows far slower than the predators, since it is the healing supply: fly 288 +0.4%/level → 360, dragonfly 96 +0.5% → 130, firefly 80 +0.4% → 104, beetle 24 +0.3% → 32; the night's extra fireflies 112 +0.3% → 144.
- **A level up tops the swamp up at once**: up to six creatures of the kinds that are below their new count, each at least 400 px from the frog, and a new cloud of mosquitoes if the level asks for one — so the new weight is there when the fight ends and never an ambush.
- **Senses** — every predator notices the frog from further off a little more each level: +0.4% a level, capped at +25% from level 63 on (leech 150 → 188, snake 200 → 250, gator 130 → 163 by day and 240 → 300 by night, turtle 300 → 375, heron 190 → 238). **Past level 63 the cap is lifted**: the senses keep growing at **+0.25% a level with no top-out** (a gator's 130 px day sight is 175 px at 100, 207 at 200, 240 at 300 and 305 by level 500), so the swamp keeps getting more alert for ever even though the counts stay capped for frame rate. No extra creatures are added for it, and the 380 px spread the refill keeps makes sure nothing appears in the frog's lap.
- **Predators refill faster than food**: food comes back every three seconds, while a felled or eaten predator returns every 3 s at level 1, 2 s from level 25 and 1.5 s from level 75 — and then keeps easing below that towards **0.9 s by level 300** (1.43 s at 100, 1.17 s at 200), so the pressure keeps climbing at the top. No predator ever appears within 380 px of the frog, so a quicker return never lands in the frog's lap.
- **From level 100 the croak rouses the swamp**: the bullfrog's landing croak turns every gator, leech and turtle within its ring (210 px at the top) on the frog for 3 s, whatever they were going after — a rival nearby is forgotten — so the bullfrog's fight becomes the swamp's fight at the levels where the frog's own tools have stopped. A frog that dives or hides is still lost to them, and the rouse only turns them: none of them is faster or bolder than it always was. `bossUnlock(100)` says "The bullfrog's croak rouses the swamp against you."
- **The frog** — **+10 maximum health** a level to level 13 (100 at level 1, 220 from 13 on) and **+4 every level after that with no top-out** (368 at 50, 568 at 100, 968 at 200), **+4% size** (capped at 1.5×) and **+1 lash damage every five levels**. Felling the bullfrog is the only thing that grows the frog: eating heals it and scores, and never grows it.
- **The bullfrog** — bigger, tougher and more dangerous, as above.

## 8. Reward: points, the chain, the gems

- **Points** come from swallowing a creature, multiplied by the chain. Every score pops up where the creature was taken.
- **The chain** rises by one for every creature swallowed within **4 seconds** of the last, up to **×5**, and is shown as a small ×N beside the score that fades when it lapses. **Any predator's bite breaks it to zero.** This is the game's skill expression: eating fast in dangerous water is the high-scoring line.
- **Gems** are dropped by what you fell and are picked up by crawling over them (they also lift the run's gem tally for the records): a gator drops 2, a heron 3, a turtle 2, a duck 2, a snake 1 when swallowed, a duckling 1, a rival frog 1 / 2 / 3 by its size, the bullfrog 5.
- **Health** is restored by what you eat and what you put down: every creature heals a share of the frog's maximum health whether it is swallowed or felled, so a crocodile taken down gives back a tenth of the bar, a snapping turtle and a heron a little less and a duck a little more. The shares: mosquito 0.4%, firefly 1%, fly 2%, duckling 2%, dragonfly 2.5%, leech 3%, snake 6%, heron 7%, turtle 7%, duck 8%, gator 10% and the rare **beetle 30%** (the biggest heal in the swamp). There is no cap: any food, even a fly, heals all the way to a full bar. The lily flower gives 20%, and a felled bullfrog gives 20% as a small top-up. No predator heals back more than one of its own bites takes; a rival frog swallowed by the killing lash heals 5%.

### The pause-screen shop (gems only, run only)

Gems and upgrades last for the run, never across runs, which keeps every run a fresh economy.

| Row | Effect per level | Levels | Cost per level |
|---|---|---|---|
| **Longer reach** | +60 px tongue | 5 | 8 / 16 / 24 / 36 / 48 |
| **Faster return** | retract 700 → 980 → 1,260 → 1,540 → 1,820 → 2,100 px/s | 5 | 8 / 16 / 24 / 36 / 48 |
| **Wider grab** | +10 px grab radius | 5 | 8 / 16 / 24 / 36 / 48 |
| **Stronger lash** | +1 damage on every lash, and 7% fewer lashes on the bullfrog | 5 | 8 / 16 / 24 / 36 / 48 |
| **Longer hop** | +0.2 hop speed, +0.03 s hop time | 5 | 8 / 16 / 24 / 36 / 48 |
| **Iron hide** | −5% damage from every hit taken (25% at level 5) | 5 | 24 / 36 / 48 / 60 / 72 |
| **Swift feet** | +5% walking and swimming speed a level for the first three, +2% for the last two (19% at level 5); never a hop, the lash or a ride | 5 | 8 / 16 / 24 / 32 / 40 |
| **Firefly lure** | one light bought again and again: 12 gems lights it for 60 s, drawing food within 360 px to a point ahead of the frog and slowing the flies that usually bolt to 0.6×; buying again while lit adds another minute, up to 3:00 banked | repeatable | 12 |

Each row shows its level as pips (five on every track, drawn closer together so no row reaches its price) and its next price; a row the run cannot afford is dimmed. Every track has its own `max` in `src/upgrades.js`; a run carried across a lost life keeps its upgrades and any track it does not have yet starts at zero. **Every run starts with 8 gems** (`BEGIN_GEMS`, the price of the first level of any upgrade) for everyone — tutorial or not, any run, Daily — so nobody is left behind for skipping the lessons; the ad's 20 gems and the next-run reward's saved gems are **bonus gems on top**. The lure has a gold-ringed strip of its own under the rows (flame, name, price, a draining burn bar and the time left or "Not lit"), bought as one strip or with key 8, and its lit time carries across a lost life with the run's other gems.

### The two lilies

- **The lily flower** opens on a pad in the shallows, one at a time, at least 300 px from the frog, and returns 14–26 seconds after it is picked. Lashing it heals **a fifth of the frog's health** with a soft chime and the flower closes.
- **The golden lily** only exists while the frog is **down to its last life**. It opens somewhere in the water between 320 and 900 px away — one to four screens — so it has to be searched for; nothing points to it and it never shows on the minimap. Lashing it gives **a life back** and heals a fifth of the bar.

### The swamp's challenge

Each level sets **one short goal**, picked from a pool that grows with the level, so a level-3 swamp and a level-300 swamp are never asked for the same thing. It is said once at the foot of the screen when it is picked, then read on the pause card with its progress and its gems; nothing of it stays on the playfield. A goal that is done gives its gems at once with a gold line; one that can no longer be done is cleared without a word, so the swamp never scolds a player for it. No goal is ever impossible and none makes the frog play worse.

| Tier | From level | What it asks | Goals | Gems |
|---|---|---|---|---|
| 1 | 1 | eating, moving and hiding: flies (unbitten and plain), dragonflies, fireflies, beetle, chain, white lily, hops, dives, bush, a log, a full-wound lash | 12 | 5–8 |
| 2 | 10 | the swamp's teeth: gators unbitten, snakes, snapping turtles, heron, ducklings, gems, longer chains and dragonflies, dives, bushes, eating on a log, a whole night (unbitten or not) | 13 | 6–10 |
| 3 | 30 | the bullfrog's teeth: felled from the water, hopping free of its grip, landing in its open window, felled unbitten, dodging its lash, diving out of a lash, 20 chains, 40 flies, 5 gators, two nights | 10 | 8–11 |
| 4 | 100 | the top: the bullfrog unbeaten and untouched, 30 chains, 60 flies, 15 fireflies, 8 gators, three nights, 20 gems, two grips broken and two open hits in one fight | 9 | 11–12 |

A level draws only from the tiers it has opened, weighted to the newest: 1 at 1–9; 0.3 / 1 at 10–29; 0.1 / 0.4 / 1 at 30–99; 0.1 / 0.5 / 1 from 100; 0.05 / 0.25 / 1 from 200. It is never the key just decided, so two swamps in a row never ask the same thing. The counts climb with the level (1–9 / 10–29 / 30–99 / 100+): flies 10 (unbitten) or 20 / 20 / 40 / 60, dragonflies 3 / 5 / 7 / 10, chain 8 / 12 / 20 / 30, fireflies 5 / 8 / 12 / 15, gators 3 / 3 / 5 / 8, nights 1 / 1 / 2 / 3, gems 10 / 10 / 15 / 20, while hops (10), dives (3, 5), bushes (3), a log (3 s), snakes (2), turtles (2), ducklings (3), eating on a log (3), grips broken (2) and open hits (2) stay put. The guided first run sets a challenge too: its level stays at one until the last lesson, so every goal a new player meets is a tier-1 one, read on the pause card and said at the foot once the lessons are done (a goal finished during the lessons is flashed over the middle of the screen, since the lesson card owns the tip).

## 9. Stakes: lives, health, ranks, records

- **Three lives.** A death with lives left restarts the same run in a fresh swamp, **keeping the score, the gems, the upgrades and the bullfrog's level**. The run only restarts at level one when the third life is gone.
- **One health bar** for the run (100 at level 1), refilled by eating, raised by levelling; it is **not** refilled between levels, so levelling forces scavenging.
- **Death** shows the run summary: the frog, the rank badge, the rank in small gold capitals, the score in large type, the best under it, a new-best line, rows for gems, creatures eaten and time survived, and two pills (try again, title).
- **Ranks** are earned at the end of a run from `score + 600 × (level − 1) + 15 × creatures eaten`:

| Rank | At points |
|---|---|
| Tadpole | 0 |
| Boghopper | 500 |
| Reedstalker | 1,400 |
| Mudlurker | 3,000 |
| Swamp Lord | 5,500 |
| Swamp Boss | 9,000 |

- **Records**, kept on the device in local storage and shown on a records screen from the title: best score, longest run, most gems in one run, most creatures eaten in one run, and the best rank, whose badge also sits beside the best score on the title screen.
- **Skins.** The frog wears one skin for each rank, and a rank unlocks its skin the first time it is reached: the best rank the device has ever reached is what opens them, and the choice is kept on the device and drawn everywhere the frog appears. Skins are cosmetic only — no skin changes speed, health, reach, damage or anything else a number counts. Every skin is a colour and a pattern drawn in code, in the same frog drawing as the plain one.

| Rank needed | Skin | What it looks like |
|---|---|---|
| Tadpole (a first run) | Red-Eye Canopy | lime back with dark leaf-green spots and crimson eyes, royal blue along the inner limbs and orange hands and feet |
| Boghopper (500) | Copperwood | weathered bark-and-copper armor with dark wood grain, bright copper edges, teal verdigris veins and a seedpod crest, with warm amber eyes |
| Reedstalker (1,400) | Reedjade | cut jade facets with gold reed inlay, mint glints and glowing mint eyes |
| Mudlurker (3,000) | Mirejewel | cut amethyst facets with gold filigree bands and a gold-set gem crest between the eyes |
| Swamp Lord (5,500) | Duskstorm | deep sapphire storm hide with a silver collar, silver lightning down the flanks and diamond glints |
| Swamp Boss (9,000) | Swamp Boss | armored golden scales, ruby studs down the spine, a jewelled gold crown and a royal gold aura |

The title screen's picker shows all six swatches: the one worn is ringed in gold, the earned ones are drawn in their own colours with a mark of their pattern, and the ones not yet earned are greyed under a lock with the rank they wait for. Tapping a locked one says the rank it needs; the frog keeps the skin it has. A run that reaches a rank for the first time says **"New skin unlocked"** with the skin's name on the run summary.

## 10. Controls and platform

Both input methods are always live at once; there is no settings toggle.

**Touch** — a reserved 190 px band at the foot of the screen, outside the playfield, drawn in the game's own palette and symbols:

- **Left thumb:** an analogue pad (a ring with a thumb dot) that moves the frog in any direction at the drag's angle and distance.
- **Floating pad:** a press anywhere on the playfield that slides more than 16 px within 220 ms brings the pad up under the thumb — the corner pad's own ring and knob — and moves the frog from where the finger landed; letting go fades it away in a tenth of a second. A press that stays put is still a lash: a quick tap lashes, a held one winds and lets fly a charged lash. Nothing is drawn until the slide is seen, so a tap is never a pad, and the corner pad's thumb dot rests at its middle while a floating pad is held.
- **Right thumb, three round buttons:** the **tongue button** (a crosshair symbol: tap to lash at the point you tapped in the playfield, hold to wind the lash, with a ring of ten dots filling while it is held), **double arrows up** (hop: tap for a quick hop, hold to wind a long one, with a ring of ten dots filling while it is held), **double arrows down** (dive in water; on land, hold to crouch and guard — a shield symbol, a gold glow and a ring of ten gold dots lighting as the guard charges up, then ten cool cyan dots coming back as it winds down). All three rings are the same ten dots, gold on the dark line, and they are only drawn while their button is held or winding down, so the idle buttons stay clean.
- **Top right:** pause, and the sound toggle beside it.

**Keyboard** — the same intentions, nothing device-specific in gameplay:

| Key | Action |
|---|---|
| Arrows or WASD | Move |
| Space | Lash; hold to wind a long lash |
| Shift | Hop; hold to wind a long hop |
| C (hold) | Dive; on land, crouch and guard |
| P or Esc | Pause |
| M | Sound on and off |
| H | How to play |
| K | Skip the lesson being taught |
| + / − | The view nearer or farther — seven steps, about a ninth each, from ×0.71 to ×1.40 |
| 1–7 | Buy a row on the pause card |
| 8 | Light the firefly lure |
| L (while paused) | Tutorial on or off |
| V (while paused) | HUD displays on or off |
| R or Enter | Restart — opens a "Restart the run?" card first, so a key pressed by mistake cannot lose the run |
| T (while paused) | Back to the start screen — asks first, since the run ends |
| Esc (at the summary) | Back to the title |

**Layout rules.** The panel can be any shape and can change while the game is played: the game is a Phaser `RESIZE` canvas, so nothing is ever hardcoded to a screen size. Every screen measures one column from the top, sizes each part from the space that is left, and shrinks the whole column by one factor so that no part ever reaches another — the same approach for the title screen, the pause card, the run summary, the records screen and the how-to-play pages. The touch band is reserved and the playfield, the HUD and everything the player must see stay out of it. **On a tablet the controls and the readings are the panel's own size**: a scale of `min(1.6, max(1, width / 450))` above 600 px wide multiplies the pad, the buttons, the band, the HUD's words, the health bar, the minimap and the cards, so a thumb reaches them and an eye reads them at arm's length, while a phone below 600 px is drawn exactly as it always was.

## 11. Screens and flow

```
Title ──► Swamp (with the HUD over it) ──► Run summary ──► Swamp again
  │            │       ▲                                    or ► Title
  │            │       └── Pause card (shop, help, restart)
  │            └── How to play ──► back to the pause card
  ├──► Records ──► Title
  └──► How to play ──► Title
```

- **Title.** The frog bobbing on its lily pad under a gold halo, the name **Swamp Boss Frog**, the small-capitals tagline "EAT. HIDE. BECOME THE BOSS." directly under it, the subtitle "Hunt the swamp. Grow. Take out the boss frog.", a best-run card with its rank badge, the frog's skin chosen from six swatches under YOUR FROG (the unearned ones greyed under a lock with the rank they need), a gold Start pill, the Daily Swamp pill under it, **two small pills saying how the next run starts — "With tutorial" or "No tutorial"**, the chosen one in gold, a Records pill, a round how-to-play button top-right and the controls at the foot. The name is measured against the panel and shrinks to fit, so it never reaches an edge on a narrow screen. The tutorial choice is kept on the device (T on a keyboard), so a player who has learned the swamp can start hunting at once, and one who wants the lessons back can ask for them without opening the how-to-play pages.
- **HUD.** Health bar (always the same length, filling as a fraction of maximum health) with its health in numbers on it — what is left over the full, popping once and flashing gold when the full rises on a level —, breath meter underneath while diving, score with the chain multiplier beside it, the best score, day/night icon, lives as three hearts, a 96 px minimap drawn slightly transparent that shows the terrain and, within about 2,200 px of the frog, only what matters: the frog, the bullfrog and the predators that can bite, with the range closed in by mist, the bullfrog's health bar with "Boss" and its health in numbers under it, and its level in a gold badge beside it, code-drawn touch controls, **three small view buttons down the map's left edge — nearer, farther and back to the usual view — which step the camera's zoom through seven kept-on-the-device steps (×0.71, ×0.80, ×0.89, ×1.00, ×1.12, ×1.25, ×1.40), the one that cannot go further (or the reset, at the usual view) drawn quiet, the whole cluster moving to the screen's right edge, under the bullfrog's line, when the readings are put away**, a tip line for what the swamp is telling you, pause and sound. With HUD displays off only the bars, the score and the boss's badge (with "Boss") stand — both bars' numbers are put away.
- **Pause card.** Paused title, gem count, the swamp's challenge, six shop rows (and the lure) with pips and prices, a hint at the foot, and four small round buttons along its top: **how to play and restart side by side at the left**, and **the way home to the start screen beside the way out at the right** — the house and then the X, ringed in gold. Whichever of the two right-hand rings the tap is nearer answers it, so a thumb reaching for the way out never finds a home by mistake. The **way out** closes the menu and the run goes on where it was; the **way home** ends the run and returns to the title screen, where the frog's skin is chosen again, so it asks first in the same confirm card ("Back to the start screen?"), with any other tap cancelling. The restart opens "Restart the run?" with Restart and Cancel. From the keyboard, T asks the way home while paused, and R or Enter asks the restart. An answered question does what it asked: a Restart begins a new run from nothing — three lives, the bullfrog at level one, no gems, no tongue upgrades and the lessons from the first — and only a life spent on the water carries a run over. A Daily Swamp restarted is still the day's swamp.
- **How to play.** Seven short pages in plain words a young player can follow and start with — quick start, move, hop and dive, your tongue, the swamp, the predators, the boss frog, and gems and upgrades — each kept short enough to fit its card at an easy size, and spread over more sheets on a page too long for a card, with arrow buttons, page dots (or a fill bar when there are many sheets) and a close button, and a **Replay tutorial** pill under the card that teaches the guided first run again; it opens from the pause card and from the title screen, returns to wherever it was opened from, and is drawn over the paused swamp.
- **Run summary** and **Records** as described above; the summary also says when a run unlocked a skin, and offers the two optional rewards described below. A tap on empty space above the control band tries the swamp again, but never before the summary has been up for a moment (1.2 s): the frog dies with a thumb still on the lash, hop or dive button, and letting go of a button is never a new run. Its two pills and a reward's own buttons are the only ways on after that, and nothing in the band the touch controls sit in ever starts a run.
- **Optional rewards.** The summary offers one thing at a time, each once in a run, and it never pauses the run on its own to ask: first **"Revive with 1 heart"** — the run goes on where the frog fell, with full health, its score, its gems, its upgrades and the bullfrog's level kept — and, once that is taken or turned down, **"Start your next run with N bonus gems"** — the gems this run gathered are saved on the device (the key `frog-swamp-bonus-gems`) and the next run starts with them, then clears the saving, so the reward outlives the run it was earned in and is only ever given once. Each offer is a clear gold pill with **"No thanks"** beside it in the swamp's own green; only those two taps answer it, and a tap anywhere else on the summary is never taken as a yes. While the reward is being given (the short "Bonus!" moment) the offer is drawn in the swamp's greens and dimmer with "Bonus!" on it, "No thanks" waits with it, and Retry and Home wait too, so a thumb on the summary never throws the moment away.

## 12. Art and audio direction

**Look.** Dark swamp greens and wet blacks, with gold for anything that matters (score, best, ranks, the boss crown) and a soft cream for text. Round, hand-drawn shapes, no outline-heavy cartoon style, no pixel art: the swamp is painted in layered flat shapes with a few strokes for detail. Everything is legible at phone size: reading the frog's silhouette, the creature silhouettes and the four ground tones is all the player needs.

**Every frame of art is drawn in code.** There is not one image file in the game (only the app icon). At load, the game draws and bakes all its textures: the player's frog seen from directly above — a teardrop body with a broad head at the front, its back showing a lit stripe down the spine with darker spots either side, two gold frog eyes in dark rims standing out past the head, and its legs folded in a Z beside it — in six skins and in idle, hop, walk and swim poses with jointed animated legs; rival frogs; crocodiles, snakes and turtles in three skins each; herons; ducks; the bullfrog as the same frog drawn larger, darker and olive with a warty back, a scar and a gold crown; eight kinds of bugs; four tree variants, three bushes, three reeds, ferns, flowers, lily pads, lotus, grass, stones, snags, weeds, fog, gems, logs, lily blossoms; and every ground tile in four variants with water glints, mud cracks, moss clumps and feathered edges. Body animations are played from those frames (hop, walk, swim, slither, flap, paddle, hover, squirm), and the frog turns to face where it is going and turns to face the lash, so the tongue leaves its snout.

**Audio is built at runtime with Web Audio, with three recorded frog voices blended in.** Every effect is synthesised: the lash's swish scales with how hard it was wound, and there is a wind-up hum, a gulp, a bite, a chime for a lily, a gem chime, an upgrade chime, a croak, a hop, a dive, a soft crouch thump, a dull deflect tunk on the guard, a boss-down bell, a death fall, a dry rustle for pushing through reeds or leaves, and a UI tap. The swamp has a bed of its own that runs from the first touch on, on the title and in every run: a soft wash of water with a low rumble, a cricket chirping now and then with a frog answering it, a rain loop that rises and falls with the weather, and a water wash that follows the frog while it swims. That bed never stops for anything else: three recorded frog voices are blended quietly under it, at their own moments and always low — one real frog croak laid over the bullfrog's own croak in a fight, the frogs that come out after a spell of rain for a minute or so once it clears, and a chorus of frogs that closes in when the boss is near and eases away as it is left behind. The three recordings are free to use (two CC0, one public domain): `boss-croak.mp3` (betterchinese, Freesound), `frogs-after-rain.mp3` (Beetlemuse, Freesound) and `frogs-near-boss.mp3` (Lisa Redfern, SoundBible).

**Haptics** are defined as event patterns for the iPhone's Taptic Engine — a tick for a gem or a fully wound lash, a heavy impact for a wound lash, a charge hum while winding, a lash, a gulp, a bite, a deflect (a crisp tap with a small soft rebound) and a chime for a lily — each shaped for the thing it represents rather than one buzz reused. (Browsers cannot play haptics; the patterns are there for a native port.)

## 13. The build: what a buyer gets

**Technology.** Phaser 4.2.1 (MIT) with the Lucide icon set (ISC) vendored in; **zero build step**: plain ES modules loaded by the browser, no bundler, no npm, no package manager, no CDN, no network requests, no service dependencies. It runs from static files, offline, in a phone browser. Everything outside those two libraries is original — art, animation frames, sound synthesis, gameplay, UI, copy — apart from three recorded frog voices (two CC0, one public domain) shipped as three MP3s under `assets/sfx/` and blended under the game's own sound bed.

**Codebase.** About 7,600 lines across 19 modules, organised by responsibility:

| Module | What it holds |
|---|---|
| `world.js` | Tile grid, terrain generation (bog and maze), movement multipliers, scale curves, depth banding |
| `creatures.js` | Every creature's stats and behaviour, the tongue's collision and damage rules, the boss's phases and tongue, ducks, herons, turtles, rivals, mosquitoes |
| `scenes/SwampScene.js` | The run: state, the frog, the lash, charge, hop, dive, logs, weather, day and night, spawning and respawns, the two lilies, the boss, scoring, lives, death |
| `scenes/HudScene.js` | Health and breath, score and chain, lives, phase, minimap, boss bar, the pause card and shop, the restart question, the run summary, the touch controls |
| `scenes/TitleScene.js`, `RecordsScene.js`, `InstructionsScene.js` | Title, records and the how-to-play pages, each measured to fit any panel |
| `art.js` | Every texture and animation frame, drawn and baked at load |
| `sound.js` | The Web Audio synth, its mixers and loops, and the three recorded frog voices blended quietly under its bed |
| `haptics.js` | The haptic patterns |
| `scores.js`, `ranks.js`, `upgrades.js` | Records and storage, the six ranks, the shop's prices |
| `intent.js` | The one object the controls write and gameplay reads, so gameplay never looks at a device |
| `rewards.js` | The optional rewards' one seam: `requestReward(kind)` resolves yes or no, and nothing else in the game knows how the answer was got |
| `run.js`, `bonus.js` | What a fresh run is in the registry, and the bonus gems one run saves for the next (the key `frog-swamp-bonus-gems`) |

**Engineering notes worth knowing for a port or a sequel:**

- Nothing in gameplay reads touch or keyboard: everything writes one `intent` object. A native build only has to replace the two input fronts.
- No scene hardcodes a size: every screen relayouts on a resize event, so the game survives folding phones, split view and desktop windows.
- The map is generated, not authored: every place's layout, infinite variety, no content pipeline to maintain.
- Scenery culling and one shared visual budget keep the 8,640 px world at phone frame rates.
- State lives in the scene, the Phaser registry and four local-storage keys, so there is no backend, no account system and no privacy overhead.
- The optional rewards are one module wide: `requestReward(kind)` shows a short "Bonus!" moment and comes back with yes, so the whole of a reward is playable today with **no ad SDK in the build**. Putting a rewarded ad behind it means changing that one file; the run, the summary and the frog never learn how the answer was got.

## 14. Tuning snapshot (one table for the curious)

| | |
|---|---|
| Frog health | 100 at level 1, +10 a level to 13 (220), then +4 every level forever (368 at 50, 568 at 100, 968 at 200) |
| Frog speed | 185 px/s on moss, scaled by ground |
| Tongue | 200 px base, 380 px maxed, 456 px maxed and fully wound |
| Lives | 3, kept across a death that is not the last |
| Health by eating (share of max) | mosquito 0.4%, firefly 1%, fly 2%, duckling 2%, dragonfly 2.5%, leech 3%, snake 6%, heron 7%, turtle 7%, duck 8%, gator 10%, beetle 30%; lily 20%, felled bullfrog 20%; heals run all the way to a full bar |
| Hits to fell | fly/dragonfly/firefly/beetle/mosquito/leech 1, snake/turtle/heron 2, duck 3, gator 5, bullfrog 12 at level 1 |
| Bites (share of max health) | mosquito 0.5%/s, leech 3%, snake 7%, duck 15%, gator 16%, heron 18%, turtle 18%; bullfrog bite 13–20%, lash 10–15%, croak 15–19% (caps at levels 48, 45 and 50); no two bullfrog blows within 0.9 s |
| Boss health | counted in the frog's quick lashes: 8 at level 1 → 9 / 10 / 11 / 12 / 13 / 14 / 15 / 16 / 18 at levels 5 / 10 / 20 / 35 / 50 / 75 / 100 / 150 / 200; each level of Stronger lash cuts it 7%, never under 6 lashes |
| Chain | 4-second window, up to ×5 |
| Boss cycle | felled → 10 s away → back one level higher, 2,000 px away, in a new colour |
| Day / night | 120 s each, 4 s cross-fade |
| Rain | 55–70 s of rain, 40–70 s of clear, 2.5 s cross-fade |
| Dive | 8 s of breath, 14 health/s once it is gone |
| Shop | 8 / 16 / 24 / 36 / 48 a level on a track, Swift feet 8 / 16 / 24 / 32 / 40, Iron hide 24 / 36 / 48 / 60 / 72, lure 12 a minute |
| Iron hide | −5% damage per level, 3 levels (15% at most), applied in `damage()` to every hit: predators, the bullfrog, mosquitoes and the out-of-breath drain |
| Boss boons | one every 25 levels past 100 (125 → 1, 200 → 4), 20 stacks in all by level 600: leap / stalker / croak +8% each, tireless / throat / relentless −0.1 s each, chain +1 leap (max 2); held to the boon floors (rest 0.9 s, lash charge 0.9 s, recovery 0.5 s, on top of the ladder's own 1.2 s floors); shown as gold pips over the boss bar |
| Boss tells | the lash wind-up 0.55 s → 0.30 s, the leap crouch 0.70 → 0.32 s (a chained one ×0.8, floor 0.25 s), the counter wind 0.50 → 0.28 s and the croak wave 300 → 210 ms, all on the level ladder with their floors at 100; the tongue's catch strip 34 → 50 px each side (30/50/70/100), drawn at the width it catches; the leap 340 → 468 px/s from 60; from 30 the leap no longer marks its spot (the ring shows its reach and the spot is locked as the crouch ends), and from 50 it leads the frog's movement (0.2 s, 0.25 s from 75) |
| The grip | a catch at level 10 or more holds the frog at the bullfrog's mouth and chomps it every 0.9 s until a hop breaks it: the seize takes 10% → 15% of the bar and the first chomp lands 0.35 s later, then one every 0.9 s; the chomp takes 22% at first, climbing to 30% by level 60 (18.7% → 25.5% with Iron hide 3); while it holds the bullfrog is not open and does not counter; a hop breaks the grip at once, and the bullfrog then rests and is open for its recovery window |
| The dodge | from level 20 a lash that would land can be slipped: the bullfrog slides 110 px sideways out of the line over 0.22 s (a ripple ring where it leaves), the tongue cannot hit it while it dodges, the lash runs on and comes back empty, and the bullfrog is open for its recovery moment and does not counter; the charge is 3.5 s at 20, 3.2 at 50, 3.0 at 75 and 2.6 s from 100; never dodged while open, winding, lashing or gripping |
| The chase | from level 25 the hunt's pace is a ladder, 46 px/s at 25 → 65 (35) → 95 (50) → 120 (65) → 145 (80) → 175 (100) → 185 (125) → 200 (150), then +0.5 px/s a level with no top-out (225 at 200); from level 35 it hops after you when you are beyond its leap's reach (260 px): the crouch is the tell (no ring is drawn) and it lands where you are going, led by 0.2 s of your movement (0.25 s from 100), over its own reach of 300 px (35) → 340 → 380 → 420 → 460 (100) → 500 → 540 (150), a cooldown of 3.5 s → 1.4 s and a crouch of 0.40 s → 0.28 s; hiding resets the chase (2 s) |
| The wall | from level 80 every blow grows heavier with the level: +0.5% of the bar a level past 80 to the bite, the lash, the croak and the chomp (printed cap 120%), so a bite is 25% at 90, 30% at 100, 40% at 120 and 80% at 200; the chomp reaches the whole bar at about 220 (256 with Iron hide 3), the bite at 240, the croak at 242 and the lash at 250; Iron hide still takes 5% a level off every hit; the landing croak scatters the flies, dragonflies, fireflies and beetles it reaches for 1.2 s away from the bullfrog |
| The lashes slope | past level 200 the fight takes one more quick lash every 40 levels with no top-out — 18 lashes at 200, 20 at 280, 25 at 480, 30 at 680 and 50 at 1,480 (before the Stronger lash cut, 7% a level, floor 6); its health is set in those lashes, so no blow grows and the fight is simply longer |
| The swamp's pressure | senses +0.4% a level to the +25% cap at 63, then +0.25% a level with no top-out (a gator's 130 px day sight is 163 px at 63, 175 at 100, 207 at 200, 240 at 300 and 305 at 500); a predator's chase pace is unchanged to level 5, then +0.2% a level to +20% from level 105 (gators 70 / 95 px/s day / night, leeches and snakes 110 × SPEED), applied to pursuit alone and never to the Boss Frog; predators refill 3 s at 1 → 2 s at 25 → 1.5 s at 75 → 0.9 s at 300; from level 100 the landing croak rouses every gator, leech and turtle within its 210 px ring to turn on the frog for 3 s |
| The feed | from level 100 the bullfrog takes back one lash of health (one quick lash of the frog's, `quickLashHits`) every 5 s in which the frog lands no lash on it, never above its full bar and never while gripped or open; a gold tick on its bar marks the lash it took back, and a lash landed starts the wait over |
| The second tier | past 600, with all 20 stacks of the first tier learned, it learns a new trick every 50 levels (650 → 1 …) with no top-out: Long arm (+2 px tip a stack, 3), Quick eye (+0.03 s lash lead a stack, 3), Restless (−0.2 s dodge charge a stack, floor 2 s, 3), Twin croak (each stack another croak ring 0.2 s later at half the reach, 3), Deep grip (one more hop to break the grip, up to 3 hops, 2) and Feeding (a lash of health back a second sooner, floor 3 s, 2); paler gold pips after the twenty |

## 15. What is built, and what is specced but not yet built

**Built and playable now:** everything in sections 4 to 12 — the swamp and its places, all fourteen creature kinds, the bullfrog with its levels, the lash and its charge, hop, dive, bushes, logs, weather, day and night, the two lilies, the chain, gems and the shop, lives, health, ranks, records, the run summary with its two optional rewards, the pause card with its restart question, the how-to-play pages, the six frog skins unlocked by rank, the challenge goal pool (44 goals in four tiers, 12 / 13 / 10 / 9), the guided first run, and the synthesised audio.

**Nothing is queued:** every feature the roadmap describes is built. The work that could come next is the honest expansion list in section 16 — a native port is the first of them, since the haptics the game defines cannot play in a browser.

### The guided first run (built)

A player who has never finished the lessons is taught on their first run, one thing at a time, each in a short line in a card at the foot of the playfield:

| # | Lesson | Done when |
|---|---|---|
| 1 | "Drag the pad to move" | the frog has held a direction for a moment |
| 2 | "Tap the tongue button, or anywhere on the swamp, to lash a fly" | the first lash goes out |
| 3 | "Hold it to wind a long lash" | a lash goes out wound up |
| 4 | "Tap the up arrows to hop" | the first hop |
| 5 | "Hold the up arrows to jump further" | a hop goes out wound up |
| 6 | "Hold down: dive in water, crouch to guard on land" | the frog dives under, or crouches into its guard on land — either one |
| 7 | "Beaten creatures drop gems: pause and buy an upgrade" | the first upgrade is bought in the pause card (paid from the 8 gems every run starts with) |
| 8 | "Snakes keep to the land. Leeches and gators keep to the water" | read for a moment (3.2 s) |
| 9 | "Follow the gold arrow and lash the boss frog to grow" | the first lash lands on the bullfrog — not its felling |

- **Every lesson card carries a round skip button** (skip-forward symbol, key K) that passes the step at once, exactly as if it had been done: nothing is reset and no gems or score are lost, and skipping the last lesson finishes the tutorial for good. A tap on the skip button is never a lash. The button sits at the card's right end, thumb-sized and rimmed in gold, with the words wrapped short of it, and it is hidden with the card while paused or over.
- **Every run starts with 8 gems for everyone** (`BEGIN_GEMS`), whether or not the lessons are played, so the gems lesson can be done at once and playing or skipping the tutorial starts the very same pouch; the lesson gives nothing itself.
- **No predator exists in the swamp until lesson 8 is reached** (the predators-zone line): the opening swamp is food, scenery and rivals only, so a new player learns the moves before anything can bite. The predators then arrive where they would have been, and the run carries on with nothing reset.
- The card sits at the foot of the playfield upright, above the floating controls, so it never covers the joystick, the buttons or the minimap, and it leaves the middle of the screen — where the frog is — clear. **Sideways it runs along the top**, between the readings on the left and the minimap on the right (clear of both, and of the boss's level in the corner when the readings are kept to the bars and the score), out of the frog's way and still in plain sight. The HUD's tip line gives way to it, so only one line is ever said at the foot.
- The last lesson is the only place growth is taught: felling the bullfrog is what makes the frog bigger, with more health and a harder lash. The lesson itself is done with the first lash that lands on it, so the tutorial never waits on the fight; eating heals and scores, and never grows the frog, so a player cannot mistake eating for levelling.
- Lessons are finished once and kept as a flag on the device. A life spent mid-lesson keeps the lesson the player had reached; a run started from the title begins again at the first.
- **The title screen asks how the next run starts**: two small pills under the Daily Swamp, **With tutorial** and **No tutorial**, the chosen one in gold (T on a keyboard). The choice is the same flag the lessons use, so it is kept on the device: a player who has learned the swamp starts hunting at once, and one who asks for the lessons back is taught from the first, without going through the how-to-play pages. A Daily Swamp is always dealt without the lessons, since it is the same swamp for everyone, and its best score belongs to the day the swamp was dealt from: a run started before midnight and finished after it is kept under the day it began, never shown as the new day's best, and the title's line is read again every minute and whenever the screen wakes.
- **"Replay tutorial" sits under the how-to-play card** (or R): it asks for the lessons again and starts a fresh run, and the title's choice follows it, since both are the one flag.

## 16. Where it could go (the honest expansion list)

- **Native port** (iOS and Android): the input front is one file and the art and the sound synthesis are already generated at runtime, so a port is mostly a rendering and haptics exercise — plus the haptic patterns that already exist and cannot play in a browser, and the three recorded frog voices that would ship as bundled audio.
- **Meta progression:** unlocks that persist between runs (skins by rank is the first step), daily seeds, a puzzle-of-the-day swamp.
- **More swamp identities:** each layout already has its own feel; a third and fourth (a flooded ruin, a mangrove tangle) would be new rules rather than new art.
- **Boss variety:** the bullfrog's level ladder is already a framework for a second and third boss with their own tells.
- **Rewarded video behind the rewards already built:** the offers, their buttons, the revive and the doubled gems all exist; an ad SDK only changes `rewards.js`, and every offer stays optional, so a player who never watches one loses nothing.
- **Leaderboards and ghosts:** a run is fully deterministic in its inputs; a small backend would add global scores and rival frogs that are recordings of the player's best run.
- **Co-op:** rivals already lash the same food; a second player on the same swamp is a natural next step.

## 17. Commercial summary

- **Original IP with no licensing exposure.** The only third-party code is Phaser (MIT) and the Lucide icon set (ISC); every asset in the game is generated by the game's own code.
- **No backend, no live ops, no content pipeline.** Static files, offline play, generated maps, synthesised sound with three recorded frog voices: the game has nothing to host, patch or serve beyond the build itself.
- **Small and legible to a team.** 18 modules, one game scene and one HUD scene, a shared intent object and a generated art layer: a team can read the whole game in a day and change any of its numbers in a line.
- **Phone-first controls built for one hand**, with a keyboard scheme that comes free — a browser release, a native port and a desktop release from the same source.
- **Built to be extended**: every tuning value is a named constant at the top of its module, every creature is one function and one row in a table, every screen is a measured column.

## 18. The pitch to say out loud

**Five seconds.** "You are a frog in a living swamp: lash bugs with your tongue, get away from everything that bites, and level up by felling the giant bullfrog that runs the water."

**Sixty seconds.** "It is a top-down survival arcade game for phones. One thumb moves you, the other fires your tongue anywhere on the compass — tap for a quick lash, hold to wind a long one that reaches across a channel. Bugs score points and heal you; a chain multiplies everything you eat in four seconds; crocodiles, snakes, herons, turtles, ducks and the bullfrog bite you. The ground decides everything: you are fast on the moss, slow in the shallows, slower in the deep, and you can dive to vanish from everything for eight seconds of breath. Fell the giant bullfrog and the swamp levels up: you grow, the water fills with more predators, and the next bullfrog comes back bigger, in a new colour, and eventually hunting you across the whole map. Three lives, gems to spend on your tongue at the pause screen, six ranks from Tadpole to Swamp Boss, and a best score that stays on the phone. Everything you see and hear is generated by the game itself: no art files, no audio files, no server — it runs offline in a browser and is ready to be taken native."
