# THE LAST KILN — AAA Indie Studio Master Design & Production Plan

> **Role:** Studio Director, Lead Systems Designer & Technical Producer  
> **Project:** *The Last Kiln: The Bronze Age Collapse (c. 1192–1180 BCE)*  
> **Repository:** `takashammy/The-Last-Kiln`  
> **Document Purpose:** Translate the studio pitch blueprint into a concrete, buildable Game Design Document (GDD), Interaction Specification, Technical Architecture, and Art Direction Bible ready for Phase 1 engineering.

---

## 1. Studio Director's Assessment & Positioning

*The Last Kiln* has the exact DNA of a breakout **prestige indie strategy hit** (in the lineage of *Frostpunk*, *Suzerain*, *Papers, Please*, *Inscryption*, and *80 Days*). It solves the #1 commercial problem indie strategy games face: **differentiation**. You are not competing with *Civilization* on scope—you are inverting the core promise of strategy games into an unforgettable, intimate, high-tension 60-minute tragedy.

### The Three Creative North Stars
Every system, button, animation, and sound we build must pass this three-question studio gate:
1. **Does it reinforce *Fighting Gravity*?** Players should feel the tactile weight of dismantling a glorious Bronze Age palace piece by piece to buy one more season.
2. **Does it deepen *Systemic Interdependence*?** No resource exists in isolation. Hoarding grain starves Cyprus; starving Cyprus shuts down copper mines; no copper means bronze chariots rot; rotting chariots let raiders burn your harvest.
3. **Does it honor *Diegetic Authenticity*?** Nothing looks like a generic modern sci-fi dashboard. Every screen *is* a physical artifact on the Royal Palace Desk—limestone relief map, wet clay tablets, brass supply dials, cylinder seals, and a glowing brick kiln.

> [!IMPORTANT]
> **The Golden Rule of Studio Scope:** We will never add a mechanic that bloats campaign length past **45–75 minutes** or creates micro-management fatigue (no hex-by-hex unit movement, no tedious tactical battle grids, no city-builder tile placement). Every single click must be an agonizing **executive decision**, not clerical busywork.

---

## 2. Macro Game Structure & 12-Year Campaign Pacing

A full campaign spans **12 historical years × 4 seasons = 48 turns** (Spring 1192 BCE → Winter 1180 BCE). At roughly **60–90 seconds per turn**, a complete survival run lasts **50–70 minutes**, ideal for "just one more run" replayability across kingdoms and procedural seeds.

### The Three-Act Collapse Arc

| Act | Years (Turns) | Historical Atmosphere | Dominant Gameplay Loop & Player Emotion |
| :--- | :--- | :--- | :--- |
| **Act I: The Golden Fracture** | Years 1–4 (Turns 1–16) | Peak Late Bronze Age splendor; first droughts, faint rumors of Aegean cities burning, minor piracy. | **Confidence & Diplomatic Balancing.** Literacy is Tier 4 (crisp numbers, full telemetry). Players learn supply lines, honor Great King oaths, and make their first painful choice: invest early timber into the risky **Bloomery Iron Pivot** or double down on Bronze dominance? |
| **Act II: The Snapping Arteries** | Years 5–8 (Turns 17–32) | Mega-drought intensifies; earthquake storms crack walls; Eastern tin caravans die; Sea Peoples migrant columns spill across Anatolia and the Levant. | **Brutal Triage & First Pillar Falls.** Maintain every pillar and you will die. Players intentionally or involuntarily drop 1–2 pillars (e.g., melting temple bronze, abandoning outer farms, or conscripting scribes—triggering **UI Decay** to Tier 3/2). |
| **Act III: The Kiln & The Crucible** | Years 9–12 (Turns 33–48) | Regional superpowers collapse around you; ash drifts over the map; letters arrive from dead kings; massive combined Sea Peoples armadas hit the coast. | **Desperate Endgame Pivot.** Governing half-blind by rumor and tally notches (Tier 2/1), players commit to one of the **4 survival paths** (*Iron Dawn*, *Hollow Fortress*, *New Peoples*, *Exodus Fleet*)—or hold the palace until the final clay tablet bakes (*Kiln-Baked Silence*). |

### Seasonal Cadence Inside Each Year
Each of the four seasons modifies systemic rules so turns never blur together:
- **Spring (Sailing Opens):** Sea lanes reopen after winter storms; Sea Peoples raiding fleets launch; overland caravans depart Central Asia.
- **Summer (Heat & Siege):** Peak drought severity; highest wildfire/earthquake risk; peak military campaigning season.
- **Harvest (The Reckoning of Bread):** Annual **Grain Yield** arrives from Palace Agriculture (modified by drought + pillar tier). If Harvest fails, you enter Winter staring directly at famine.
- **Winter (Rough Seas & Council):** Sea trade suffers +30% storm attrition (discouraging maritime raids, giving breathing room); highest **Timber** burn (heating/kilns/forges); domestic unrest and palace conspiracies peak indoors.

---

## 3. Screen Layout & Spatial UX Architecture

To keep the player completely immersed without juggling nested menus, the entire game lives on **one continuous, tactile Royal Palace Desk** with smooth camera pans/overlays between the four phases.

```text
+---------------------------------------------------------------------------------------------------+
| [TOP ARCHIVE LEDGER BAR - Degrades live with Literacy Tier 4 -> 1]                                |
| [Year 4 • Spring (T13/48)] | GRAIN: 640 | COPPER: 90 | TIN: 14 | TIMBER: 120 | SILVER: 310 | BRONZE: 45 |
| [Legitimacy Wax Seal] [Scribes: 18] [Global Collapse Heat Meter]             [Archivist Toggle]   |
+-------------------+-----------------------------------------------------------+-------------------+
| LEFT RAIL:        |                                                           | RIGHT TRAY:       |
| 5 CIVILIZATIONAL  |                                                           |                   |
| PILLARS           |                  MAIN INTERACTIVE STAGE                   | [CLAY DISPATCH    |
|                   |                                                           |  BASKET]          |
| [1. Metallurgy T4]|   Switches seamlessly by Phase (or tabs to inspect):      |  • 3 Unread       |
| [2. Literacy   T4]|                                                           |    Tablets        |
| [3. Maritime   T3]|   • Phase 1: Kiln Desk (Clay Tablet Reading Slate)        |  • 1 Urgent Seal  |
| [4. Agricult.  T3]|   • Phase 2: Embossed Relief Map (Eastern Mediterranean)  |                   |
| [5. Diplomacy  T4]|   • Phase 3: Decree Table (Deficits & Cylinder Seal)      | [ALLOY CRUCIBLE / |
|                   |   • Phase 4: Reckoning Overlay (Crisis Stances & Domino)  |  IRON TRACK]      |
| (Click any pillar |                                                           |  Mini Furnace UI  |
|  to inspect tier  |                                                           |                   |
|  bonuses, upkeep, |                                                           | [THE ROYAL KILN]  |
|  or voluntary     |                                                           |  Glowing Firebox  |
|  dismantle)       |                                                           |  [FIRE KILN ->]   |
+-------------------+-----------------------------------------------------------+-------------------+
| [BOTTOM TIMELINE & PHASE STEPPER]                                                                 |
| (1) KILN DESK  --->  (2) RELIEF MAP  --->  (3) PALACE DECREES  --->  (4) SEASON'S RECKONING       |
+---------------------------------------------------------------------------------------------------+
```

### Spatial UX Rules
- **No Pop-Up Spam:** Letters, map allocations, and decrees feel like physical objects laid onto the limestone desk.
- **Persistent Context:** Even while reading a clay tablet in Phase 1, the Relief Map sits slightly dimmed underneath (or side-by-side on wide screens). Hovering a city name like **"Alashiya"** or **"Hattusa"** on a clay tablet pulses a warm bronze highlight ring directly on that city on the Relief Map!
- **Tablet & Mobile Adaptation:** On narrow viewports, the Left Pillar Rail and Right Tray collapse into crisp engraved bronze drawers along the edges, preserving full touch-drag ergonomics.

---

## 4. Minute-by-Minute Gameplay Loop & Exact Player Interactions

This section defines **exactly what the player sees, clicks, drags, hears, and decides** across all four phases of a single seasonal turn.

```mermaid
flowchart LR
    P1["Phase 1: The Kiln Desk\nRead delayed clay dispatches\nStamp diplomatic replies"]
    P2["Phase 2: The Relief Map\nRoute shipments & escorts\nSmelt Bronze vs Iron Pivot"]
    P3["Phase 3: Palace Decrees\nResolve deficits & unrest\nDismantle Pillars if broken"]
    P4["Phase 4: Season's Reckoning\nPick tactical crisis stances\nFire tablets in Royal Kiln"]
    NEXT["Next Season\nAdvance maritime transit\nApply decay & domino AI"]

    P1 --> P2 --> P3 --> P4 --> NEXT --> P1
```

---

### Phase 1: The Kiln Desk (Incoming Clay Dispatches)

**Purpose:** Absorb delayed intelligence, feel the human stakes of collapsing neighbors, and commit to diplomatic promises or betrayals before allocating resources.

#### Exact Player Interactions
1. **Tablet Arrival:** At turn start, 2 to 4 clay tablets slide into the **Right Dispatch Basket** with a dry terracotta scrape. Each tablet shows a **visual wax/clay stamp** indicating urgency and sender (e.g., *Winged Sun Disk = Egypt*, *Double-Headed Eagle = Hittites*, *Broken Amphora = Harbor Master*, *Flame Glyph = Coastal Beacon*).
2. **Picking Up & Reading:** The player clicks (or drags) a tablet onto the center reading slate.
   - **Strict 60–90 Word Rule:** Every tablet takes under 10 seconds to read. Mechanical stakes are visually embossed in bold terracotta or bronze ink (e.g., **Send 150 Grain**, **Loan 2 War Galleys**, **+20 Trust with Hattusa**).
   - **Realistic Maritime Lag Stamp:** Every foreign dispatch carries a **Transit Age Tag** in the top corner (e.g., *"Written: Winter Year 3 — 1 Season in Transit"*). If the sender city is under siege or communications are frayed, an ominous warning appears: *"No ship has cleared their harbor since this letter sailed."*
3. **Interactive Cross-Referencing:**
   - Hovering over a sender's city or resource term highlights the corresponding node and trade thread on the Relief Map behind the desk.
   - Clicking **"Peek Map"** (or holding `Space`) temporarily fades the clay tablet to 15% opacity so the player can inspect real-time smoke plumes, Sea Peoples tokens, and current stockpiles before answering.
4. **Responding (The Stylus Stamp):** Each actionable dispatch has **2 to 3 clear reply seals** etched along the bottom margin of the clay tablet. Clicking a choice impresses a crisp **Reply Seal** into the wet clay with a tactile stylus-tap sound:
   - *Accept / Promise Aid:* Creates a **Pending Shipment Obligation** on Phase 2's Relief Map (you must actually allocate the goods in Phase 2, or your oath breaks!).
   - *Conditional Counter / Extort:* (Signature to Ugarit & Alashiya) e.g., *"We will send 30 Copper—only if Egypt releases 200 Grain immediately."*
   - *Delay / Refuse / Ignore:* Costs Trust with that faction, may trigger a neighbor's collapse 2 turns later, or forces them to divert raiders toward your coast.
   - *Archive Only (Intel/Rumor):* Tap to stamp **"Noted by Scribe"** and slide it into the Kiln Queue.
5. **Phase Transition:** Once all **Mandatory Seal** tablets are answered (optional rumor tablets may be left or read), the **"Open Relief Map"** brass tab illuminates.

---

### Phase 2: The Relief Map (Supply-Chain, Alloy & Naval Triage)

**Purpose:** The strategic heart of the game. Allocate finite **Grain, Copper, Tin, Timber, Silver, Galleys, and Bronze Armaments** across an interconnected, decaying Eastern Mediterranean.

#### Exact Player Interactions
1. **Inspecting the Living Tabletop:**
   - The Eastern Mediterranean renders as an embossed limestone map with **Major Kingdom Nodes** (Ugarit, Hattusa, Carchemish, Alashiya/Cyprus, Pi-Ramesses/Egypt, Mycenae/Aegean, Assyria/East Tin Gate) and **Inlaid Metallic Trade Threads**:
     - *Copper-colored wire* = Copper ore route
     - *Silvery-white wire* = Central Asian Tin caravan
     - *Golden wheat wire* = Grain freight corridor
     - *Oxidized dark green / snapped wire* = Severed or pirated route
   - Hovering any trade thread reveals a crisp brass tooltip: **Cargo Flowing**, **Transit Delay (1–3 seasons)**, **Piracy/Bandit Attrition %**, and **Escort Coverage**.
2. **Setting Trade Shipments & Commitments:**
   - Clicking any **Active Trade Artery** opens an attached **Brass Dispatch Dial** right alongside the route (no full-screen modal).
   - **Dragging Cargo Chits / Clicking Step Steppers (`-50 / +50`):** The player allocates outgoing shipments (e.g., fulfilling Hattusa's 150 Grain plea from Phase 1, or buying 15 Tin from Carchemish for 120 Silver).
   - **Real-Time Projection Preview:** As the player turns the dial, the Top Archive Bar immediately previews projected end-of-turn balances (`640 → 490` at Literacy Tier 4; `~650 → ~500` at Tier 3; amber amphora drop at Tier 2).
3. **Assigning Naval Escorts & Caravan Guards:**
   - Along the bottom of the map sits your **Fleet & Garrison Dock** displaying bronze miniature tokens representing your **War Galleys** (Maritime Pillar) and **Chariot/Militia Detachments** (Metallurgy Pillar).
   - **Click-and-Drag Tokens directly onto Map Lanes or Harbors:**
     - Drop a **War Galley** onto the *Ugarit ↔ Alashiya Strait*: Sea lane piracy drops from `40%` to `10%`, ensuring your copper arrives.
     - Drop a **Chariot Corps** onto your *Northern Mountain Pass*: Detains overland Sea Peoples ox-cart columns, reducing raid damage by 50%.
     - *The Catch:* Every deployed Galley or Chariot unit consumes **Bronze Gear Upkeep** and **Grain** this season—and leaves your home capital's walls thinner!
4. **Operating the Foundry & Alloy Crucible (The Copper-Tin / Iron Dilemma):**
   - Clicking your **Citadel Foundry** icon (or the Right Tray Crucible widget) opens the tactile **Smelting Bench**:
     - **Bronze Smelting Slot:** Shows the exact historical ratio—e.g., **`9 Copper + 1 Tin + 2 Timber → 10 Bronze Ingots`**. The player drags a slider to decide how many batches to smelt this turn. If Tin is 0, you can toggle **Salvage/Arsenical Scrap** (if Metallurgy ≤ Tier 3), yielding weaker bronze at lower combat value.
     - **Bloomery Iron Research Track (The Great Gamble):** A separate **Charcoal Bloomery Furnace** slot. To advance Iron Forging by +1 progress pip (needs **12 pips total** to complete the Iron Pivot), the player must lock in **40 Timber + 2 Smiths/Artisans** this season.
     - *Visual Feedback:* Feeding the Bloomery glows angry orange-red and visibly starves your Bronze Crucible of Timber and labor—creating agonizing turn-by-turn tension.
5. **Allocating Domestic Citadel Labor (Food, Scribes, Fortifications):**
   - Clicking your **Home Capital Citadel** opens a clean 3-ring radial allocation dial:
     - **Granary Dole** (Full Rations / Tight Rations / Starvation Rationing → controls Unrest & Legitimacy)
     - **Scribal Archive Maintenance** (Assigning Silver/Grain to keep Scribes fed → directly preserves **Literacy Pillar Stability**)
     - **Wall & Harbor Repair** (Assigning Timber/Labor to mend quake cracks before raids arrive)
6. **Phase Transition:** Clicking **"Convene Palace Council"** locks your allocations and moves to Phase 3. (You can click back to Phase 2 anytime before firing the kiln to adjust numbers.)

---

### Phase 3: Palace Decrees (Reverse-Tech Triage & Hard Choices)

**Purpose:** Confront deficits your map allocations couldn't solve, sign brutal laws into clay, and deliberately or forcibly step down the **Reverse Tech Tree**.

#### Exact Player Interactions
1. **The Deficit & Crisis Ledger:**
   - The center desk displays a **Clay Accounting Tablet** summarizing any red shortfalls from Phase 2:
     - e.g., *Unmet Grain Upkeep: -90 Grain*
     - e.g., *Hittite Overlord Tribute Unpaid: -25 Diplomacy Stability*
     - e.g., *Scribe Guild Underfunded: Literacy Pillar at Risk!*
2. **Issuing Emergency Decrees (The Royal Cylinder Seal):**
   - Available **Palace Decrees** appear as etched clay strips (3–5 relevant options based on current crises and Kingdom). Examples:
     - *"Melt the Temple of Baal Bronze Statues"* → **`+25 Bronze immediately`**, **`-20 Legitimacy`**, permanently records sacrilege in the Archive.
     - *"Conscript Junior Scribes to the Harbor Wall"* → **`+2 Militia Units`**, **`-35 Literacy Pillar Stability`** (pushes UI closer to Tier 3/2 decay!).
     - *"Seize Foreign Merchant Hulls in Port"* → **`+120 Grain, +15 Copper`**, **`-30 Diplomatic Order`**, snaps Alashiya trade pact.
     - *"Abandon the Outer Farming Hamlets"* → **`-40% Grain Upkeep`**, **`-1 Palace Agriculture Tier`**, spawns +150 refugees who may join the Sea Peoples next year.
   - **Tactile Interaction:** To enact a decree, the player **clicks and drags the Royal Cylinder Seal** horizontally across the clay strip (or clicks & holds for 0.6s for accessibility/fast mode). A wet clay impression rolls out beneath the stone cylinder with a deeply satisfying grinding sound, locking the decree in permanently—**no undo after sealing**, creating *Frostpunk*-level gravity!
3. **The Pillar Downgrade Ceremony (The Reverse Tech Tree Moment):**
   - Whenever any of the 5 Civilizational Pillars drops to `0 Stability` (or if the player clicks **"Voluntarily Dismantle"** on the Left Pillar Rail to extract massive one-time emergency salvage before a collapse hits):
     - A dramatic focal panel slides onto the desk showing the **Carved Stone Pillar Relief**.
     - The player clicks **"Break the Seal of [Pillar Name]"**.
     - **Visceral Feedback:** A resonant stone-fracture crack echoes; bronze rivets snap off the pillar badge; the tier drops (e.g., `Tier 4 → Tier 3`), and **if Literacy dropped, the entire UI visibly degrades in real time right before the player's eyes** (ink bleeds over sharp numbers, hairline SVG cracks split the top bar, or digits morph into pictograms!).
     - Some transitions offer a **Descent Choice** (e.g., when Metallurgy falls from Tier 2 → Tier 1: choose *Bloomery Iron Pivot* if Iron research is ≥ 75% ready, or fall into *Scrap Scavenger Spears*).
4. **Endgame Pivot Decrees (Act II–III):**
   - Players who unlock specific conditions can also sign monumental **Pivot Projects** here: *Charter the Exodus Fleet* (requires building 4 Ark Hulls over 6 turns), *Sign the Federate Settlement Edict* (integrate Sea Peoples), or *Seal the Delta Gates* (Hollow Fortress path).

---

### Phase 4: Season's Reckoning (Crises, Raids & Firing the Kiln)

**Purpose:** Resolve the season's natural shocks, military threats, and regional dominoes—then bake this season's choices into archaeological history.

#### Exact Player Interactions
1. **Crisis Stance Resolution (Fast, High-Stakes Tactical Decisions):**
   - If the season triggers a **Sea Peoples Landing**, **Earthquake Storm**, **Labor Strike (Deir el-Medina)**, or **Palace Conspiracy**, the camera zooms smoothly to the affected region on the Relief Map and presents a **Crisis Vignette Card** (woodcut-style cylinder-seal artwork + exact threat strength vs. your local defense).
   - Instead of bogging down in a 15-minute minigame, the player selects **1 of 3–4 Tactical Stance Cards** dynamically enabled by their current Pillar Tiers and Phase 2 allocations:
     - *Counter-Attack at Sea* (Requires Maritime ≥ Tier 3 & 1+ Galley stationed) → High chance to shatter the raiding fleet; risks losing precious bronze hulls.
     - *Draw the Harbor Chains & Hold the Citadel* (Requires Maritime ≥ Tier 2) → Protects inner palace & kiln; sacrifices outer warehouses and docks to fire.
     - *Parley & Offer Frontier Land* (Requires Diplomatic Order ≥ Tier 2) → Stops bloodshed; settles raiders as armed *Federates* (advances *The New Peoples* ending, raises Palace Coup risk).
     - *Bribe with Silver & Point North* → Pays 150 Silver to divert the fleet toward a rival kingdom (saves you now, accelerates your trading partner's collapse!).
   - Click a stance card → immediate crisp animated resolution (shield clash / fire plume / green verdigris wave) with clear outcome summary.
2. **The Systemic Domino Sequence (Watch the World Collapse):**
   - Over 2–4 crisp seconds (skippable/fast-forwardable), the map animates regional world events:
     - Ships in transit move one leg closer (or sink with a brief bronze chime if piracy rolls a hit).
     - Neighboring AI kingdoms process their own Copper/Tin/Grain checks. If **Mycenae** or **Hattusa** falls, its city icon cracks and turns ash-black, its inlaid trade wires snap into green oxidized verdigris, and **animated ox-cart / galley migrant tokens** visibly spill out of its borders onto the map—feeding the **Living Sea Peoples Confederation**!
3. **The End-of-Turn Ritual — Firing the Royal Kiln:**
   - To finish the season, the player clicks/pulls the glowing **Kiln Bellows Lever** in the bottom-right corner.
   - This season's signed clay decrees slide into the bright terracotta kiln aperture.
   - A 1-second **Kiln Flash** glows across the desk with crackling fire audio; a single crisp line stamps into your **Excavation Timeline** (e.g., *"Tablet #13 Fired: Melted the Temple of Baal; Refused Hattusa's Grain Plea."*).
   - **Dramatic Payoff:** Every tablet you fire now literally becomes the primary source evidence archaeologists excavate 3,000 years later in your Ending Report!

---

### Concrete Worked Walkthrough: Year 4, Spring (Turn 13) — Playing as Ugarit

To show exactly how tight and gripping a single 75-second turn feels:

1. **Setup:** You are **Ammurapi, Last King of Ugarit**. Your stockpiles: `420 Grain`, `65 Copper`, `8 Tin`, `90 Timber`, `240 Silver`, `32 Bronze`. Pillars: Metallurgy T4, Literacy T4, Maritime T3, Agriculture T3, Diplomacy T4.
2. **Phase 1 (Kiln Desk):** Three clay tablets slide in:
   - *Tablet A (Hattusa — 2 seasons old):* *"My son, the mountain harvest failed. Send **200 Grain** and **1 War Galley** to Lukka waters, or our chariot garrisons starve."* → You hover "Hattusa" and see amber drought haze over Anatolia. You stamp **"Promise 200 Grain, Refuse Galley"** (`+10 Trust`, `-15 Overlord Authority`).
   - *Tablet B (Alashiya/Cyprus — 1 season old):* *"Seven enemy ships were sighted off our copper port. Send **1 War Galley** to guard the ore lane or copper shipments halt."* → You stamp **"Dispatch Escort Galley"**.
   - *Tablet C (Ugarit Smelter Master — Immediate):* *"The experimental iron bloomery consumed our cedar stocks. Give us **40 Timber** now, or extinguish the furnace forever."* → You pin it to consider in Phase 2.
3. **Phase 2 (Relief Map):**
   - You only have **2 War Galleys** total. You drag **1 Galley** onto the *Alashiya Copper Lane* (piracy drops `45% → 12%`) and keep **1 Galley** at *Ugarit Harbor* because coastal beacons show a Tjeker raider flotilla 1 season away.
   - You click the *Northern Caravan Route* and dial **200 Grain** north to Hattusa (`Grain: 420 → 220`).
   - You open the **Foundry Crucible**: Your 8 Tin can smelt `80 Bronze`, which needs `72 Copper` (you only have `65`, so you smelt `60 Bronze` using `54 Copper + 6 Tin + 12 Timber`). You look at your remaining `78 Timber`—feeding **40 Timber** to the **Iron Bloomery** advances Iron to `4/12 pips`, leaving barely enough timber to repair your harbor palisade. You commit it anyway!
4. **Phase 3 (Palace Decrees):**
   - Your Grain reserve (`220`) won't survive Summer if drought worsens, and your Scribal Archive needs `50 Silver` + `60 Grain` upkeep.
   - You open the Decree Table and roll your **Royal Cylinder Seal** over **"Impose Temple Grain Tithe"** (`+90 Grain`, `-12 Legitimacy`). You refuse to conscript scribes—protecting your precious Tier 4 Literacy for one more season.
5. **Phase 4 (Season's Reckoning):**
   - **Tjeker Raiders strike your outer docks!** With only 1 Galley home, *Sally the Fleet* shows `65% Heavy Loss Risk`. You pick **"Draw Harbor Chains & Hold Citadel"** (Maritime T3). Your citadel holds with zero scribe casualties, but outer docks burn (`-15% Maritime Trade Capacity` until repaired).
   - **Domino Check:** Your Grain caravan leaves for Hattusa (arrives in Summer); your Galley successfully brings `50 Copper` back from Alashiya. Meanwhile, in the Aegean, **Pylos falls**—its icon darkens to ash and a fresh **Denyen Migrant Fleet** spawns moving east toward Cyprus.
   - You pull the **Kiln Bellows Lever**. Tablet #13 bakes in glowing clay. **Spring Year 4 ends; Summer begins.**

---

### Side-by-Side Visualization: The Diegetic UI Decay (Literacy Tier 4 → Tier 1)

This is our signature "word-of-mouth hook" (like *Inscryption*'s shifting cabin or *Papers, Please*'s cluttered booth). Here is how the **exact same stockpiles** (`Grain: 142`, `Tin: 2`, `Raider Threat: 85%`) transform on screen as your Scribal Guild collapses:

| Literacy Tier | Top Resource Ledger Display | Map & Dispatch Telemetry | Visual & Aesthetic Layer | Player Cognitive Experience |
| :--- | :--- | :--- | :--- | :--- |
| **Tier 4: Palace Zenith** | `GRAIN: 142 (-80/turn)`<br>`TIN: 2 (CRITICAL)`<br>Crisp tabular numerals, exact forecast delta. | Exact enemy fleet count (`7 Galleys, Arrives: Summer`). Clear courier transit dates. | Pristine cream papyrus, 1px hairline brass borders, sharp serif headings, golden wax seals. | Feels like a master bureaucrat commanding a living civilization. |
| **Tier 3: Strained** | `GRAIN: ~150 (Falling)`<br>`TIN: Scant`<br>Values round to nearest 50; deltas become text trends. | Fuzzy threat window (`~6–9 hulls, Soon`). Minor ink smudges over exact numbers. | Subtle ink blotches, slight clay wear on panel corners, muted sepia tones, faded margin notes. | Uneasy—you can still budget, but margins of error start biting you. |
| **Tier 2: Fractured** | `[Half-Cracked Amphora Icon]`<br>`[1 Tiny Tin Ingot Glyph]`<br>Text headers partially swap to stylized Bronze Age pictograms. | Fog-of-war creeps over distant kingdoms; trade wires show qualitative glow (bright/dim/snapped) instead of `%`. | SVG hairline clay cracks split UI panels; rough charcoal-ruled dividers; darker parchment grain. | Tense & tactile—you read the *health* of icons rather than spreadsheets. |
| **Tier 1: Remnant (Oral Rumor)** | **Zero digits.** Carved cuneiform **tally notches** (`III`), shattered/bleeding amphora icons, crimson wax alarm seals. | Conflicting oral rumors ("Merchants swear Alashiya burns... another captain claims the mines still smoke!"). Map relies on **visible smoke plumes & beacon fires**. | Flickering warm kiln-ember vignette closing around edges; charcoal marks on dark fired clay; crackling hearth audio rises. | Haunting, unforgettable survival-by-instinct. |

> [!TIP]
> **Preventing Frustration (The Studio UX Safety Net):** At Tier 2 and Tier 1, we **never** hide *whether you are about to die*—we shift from *exact arithmetic* to *unmistakable visceral cues* (a grain amphora visibly cracks when < 2 turns of food remain, and turns pulsing crimson when starvation hits next turn). Plus, an accessible **Archivist Clarity** toggle in Settings lets players keep faint marginal numbers if they need cognitive/visual assistance.

---

## 5. Core Systemic Mechanics & Simulation Specification

### A. Resource Economy & The 90/10 Copper–Tin Engine

Every kingdom runs on **5 Physical Commodities**, **1 Processed Strategic Good**, and **3 State Gauges**:

- **Physical Commodities:**
  1. `Grain` — Feeds population, armies, scribes, and starving allies. Harvested annually in Harvest season; decays slightly if granaries break.
  2. `Copper` — Abundant primarily in **Alashiya (Cyprus)** and minor Anatolian veins. Required in bulk (`9 parts`) for bronze.
  3. `Tin` — The ultimate strategic bottleneck! Arrives **only** via long overland caravans from Central Asia (entering through Assyria/Carchemish). Required (`1 part`) for high-grade bronze.
  4. `Timber` — Cedar/pine needed for ships, wall repairs, kiln fuel, winter heating, and **massively consumed by the Bloomery Iron Pivot**.
  5. `Silver` (or Gold for Egypt) — Liquid currency for trade, bribing raiders, hiring mercenaries, and funding Scribal guilds.
- **Processed Strategic Good:**
  - `Bronze` — Produced in Foundries: `9 Copper + 1 Tin + 2 Timber → 10 Bronze`. Maintains Chariots, War Galleys, and Elite Armor. Without Tin, Tier 3 allows *Temple Salvage* (finite), and Tier 2 forces *Arsenical Copper* (`12 Copper + 2 Timber → 8 Brittle Gear`, `-30% combat effectiveness`).
- **State Gauges:**
  - `Legitimacy (0–100)` — Low legitimacy triggers Worker Strikes, Harem/Palace Conspiracies, or Vassal Rebellions.
  - `Scribal Corpus` — Drives Literacy stability and dispatch decryption speed.
  - `Refugee / Unrest Pressure` — Hungry citizens or settled migrants raise domestic volatility.

### B. Complete Reverse Tech Tree Matrix (5 Pillars × 4 Tiers)

Each pillar has a `Stability` meter (`0–100`). Failing upkeep, issuing harsh decrees, or taking raid hits drains Stability. At `0`, the pillar **permanently drops 1 Tier** (cannot be rebuilt back up to Bronze Age zenith—only pivoted!).

| Pillar | Tier 4: Zenith | Tier 3: Strained | Tier 2: Fractured | Tier 1: Remnant |
| :--- | :--- | :--- | :--- | :--- |
| **1. Metallurgy** | Elite Bronze Chariots (`1.0x` combat, `1.0x` upkeep); full armor forge. | Salvaged Bronze unlocked (melt votives/relics); `0.85x` combat. | Arsenical Copper fallback (no tin needed, `0.65x` combat, high casualties). | **Bloomery Iron Pivot** (if researched: `0.75x → 0.95x` combat, `0 Tin`, high Timber) OR *Bone/Scrap Militia* (`0.40x` combat). |
| **2. Literacy & Archive** | Exact numbers, 2-turn forecasts, encrypted spy intel, fast dispatch relay. | Rounded `~50` numbers, trend arrows only, 1-season spy delay. | Pictograms + cracked borders, partial map fog-of-war, no forecasts. | Oral rumor only, tally notches, conflicting reports, ember vignette. |
| **3. Maritime Network** | Long-range fleets, allied escort sharing, low shipping attrition (`5%`). | Coastal cabotage only; piracy attrition jumps (`+20%`); repair costs rise. | Harbor chains & local skiffs; cannot project galleys to distant straits. | Landlocked isolation; sea lanes permanently erased; coastal raids strike unopposed. |
| **4. Palace Agriculture** | Irrigated estates + multi-year granaries (`100%` harvest, low spoilage). | Rationed grain dole (`80%` harvest); artisans pulled onto farms (`-20%` forge speed). | Terraced subsistence plots (`55%` harvest); outer villages abandoned. | Famine spiral (`30%` harvest); starving subjects defect to Sea Peoples bands every turn. |
| **5. Diplomatic Order** | Club of Great Kings treaties, mutual defense oaths, credit trade lines. | Silver-upfront transactional pacts only; allies demand immediate payment. | Mercenary bribes only; former vassals turn opportunistic raiders. | Every Gate Alone; foreign dispatches stop arriving; local warbands only. |

### C. The Bloomery Iron Pivot State Machine

To make the Iron Pivot feel historically thrilling and mathematically sharp:
- **Cost:** Requires **12 Research Pips** (`40 Timber + 2 Forge Labor` per pip; Hattusa starts at `4/12`, Ugarit `1/12`, Egypt `0/12`, Alashiya `2/12`).
- **The Valley of Death:** While researching Iron in Years 2–7, you starve your shipyards and walls of Timber. Even once unlocked at `12/12`, **Early Iron (`Stage 1`)** has `0.75x` combat strength (historically soft wrought bloomery iron—inferior to 10% tin-bronze!).
- **The Late-Game Payoff:** After 4 seasons of field smithing (hardening/quenching experience), **Tempered Iron (`Stage 2`)** hits `0.95x` combat strength while requiring **ZERO Tin and ZERO Copper**—making your state immune to the Year 8 Tin Collapse and unlocking the **Iron Dawn** true victory!

### D. The Living Sea Peoples Confederation AI

```mermaid
flowchart TD
    DROUGHT["Mega-Drought & Quakes"] --> FALL["AI City / Province Starves or Falls"]
    HOARD["Player Hoards Grain / Refuses Aid"] --> FALL
    FALL --> SNAP["Inlaid Trade Thread Snaps to Verdigris"]
    FALL --> MIGRATE["Spawns Displaced Migrant Wave\nSherden • Peleset • Tjeker • Lukka • Denyen"]
    MIGRATE --> MARCH["Overland Ox-Carts & Raider Fleets\nMove Toward Nearest Food-Rich Coast"]
    MARCH --> CHOICE{"Player Stance Choice"}
    CHOICE -->|Crush| LOSS["Heavy Bronze & Manpower Cost\nReduces Threat"]
    CHOICE -->|Settle / Federate| HYBRID["Gains Frontier Warriors\nRaises Coup Risk & New Peoples Path"]
    CHOICE -->|Bribe & Divert| SABOTAGE["Saves Capital Now\nAccelerates Neighbor Collapse"]
    SABOTAGE --> FALL
```

Every named historical group has distinct mechanical behavior:
- **Sherden:** Sea-borne armored raiders targeting Copper lanes & Cyprus; can be hired as elite royal bodyguards (historically served Ramses III!).
- **Peleset:** Massive overland + sea family migration (ox-carts + ships); hardest to defeat militarily, but highest upside if peacefully settled along the Levantine coast.
- **Lukka:** Anatolian coastal pirates preying specifically on merchant escorts and burning granaries.
- **Tjeker & Denyen:** Combined armada waves that surge in Act III if Aegean/Anatolian states collapse early.

### E. Four Asymmetric Playable Kingdoms

| Kingdom | Starting Pillars (M/L/Mar/Ag/Dip) | Unique Signature Mechanic | Bespoke Crisis Chain | Primary Strategic Puzzle |
| :--- | :--- | :--- | :--- | :--- |
| **Ugarit** *(Signature / Recommended First Run)* | `3 / 4 / 4 / 3 / 4` | **The Great Archive:** Can cross-broker 3-way trade deals between Egypt, Hattusa, and Cyprus for silver margins; can secretly stockpile an **Exodus Fleet**. | *The Unsent Letter to Alashiya* (historical Ugarit oven tablets!) & Hittite Overlord Fleet Seizure. | Zero strategic depth, tiny army; stay indispensable to superpowers until you pivot to Iron or evacuate by sea. |
| **Hattusa (Hittites)** *(Hard)* | `4 / 3 / 2 / 3 / 4` | **Iron Head-Start (`4/12` pips) & Chariot Levy:** Strongest early land army, but landlocked and totally reliant on coastal grain lifelines. | *The Mountain Famine* & *Tarhuntassa Civil War* (rebellious royal cousins). | Ruthlessly prune outer Anatolian vassals before civil war and starvation hollow out the capital. |
| **New Kingdom Egypt (Ramses III)** *(Tactical Defense)* | `4 / 4 / 3 / 4 / 3` | **Nile Flood Reliability & Delta Chokepoints:** Immune to total breadbasket collapse, huge gold vaults, unique **Nile Mouth Ambush** preparation meter. | *Deir el-Medina Workers' Strike* (Year 5) & *The Royal Harem Conspiracy* (Year 9). | Fight a two-front war (Libyans + Sea Peoples) while keeping domestic legitimacy from detonating inside the palace. |
| **Alashiya (Cyprus)** *(Economic Thriller)* | `3 / 3 / 4 / 2 / 3` | **Copper Monopoly Leverage:** Can dynamically set Copper Export Embargoes / Price Gouging to force desperate empires to pay in Grain, Tin, and Naval Escorts. | *The Corsair Blockade* & *Mine Shaft Tremors*. | Every empire needs your ore, but your coasts are exposed and your island cannot feed itself. |

### F. Procedural Collapse Seeds, 5 Legacy Endings & The Kiln Epilogue

- **Deterministic Collapse Seeds (`KILN-XXXX`):** Every run seeds timing, epicenter, and intensity for three systemic shocks:
  1. *300-Year Mega-Drought* (shifts between Anatolian epicenter vs. Levantine epicenter)
  2. *Aegean Earthquake Storm* (randomizes fault-line tremors damaging walls, kilns, and harbors)
  3. *Eastern Tin Severance* (caravans collapse anywhere from Year 6 to Year 9—or Year 3 with *Tin Embargo* Omen)
- **The 5 Legacy Endings:**
  1. **The Iron Dawn (True Victory):** Survive to Year 12 Winter + Bloomery Iron Completed + Literacy ≥ Tier 2.
  2. **The Hollow Fortress (Pyrrhic Survival):** Survive to Year 12 Winter with Citadel intact, but Maritime or Diplomacy collapsed to Tier 1 (closed borders, isolated remnant).
  3. **The New Peoples (Cultural Synthesis):** Survive to Year 12 Winter with ≥ 2 settled Sea Peoples federations integrated into your court/frontier without suffering a coup.
  4. **The Exodus Fleet (Strategic Survival):** Complete 4 Ark Hulls and trigger the planned Maritime Evacuation decree carrying scribes, seeds, and silver west before the capital falls.
  5. **The Kiln-Baked Silence (Tragic Legacy):** Your citadel breaches before Year 12 Winter. Scored on **Refugees Evacuated**, **Years Endured**, and **Archive Integrity** (how truthfully your fired clay tablets survived).
- **The Archaeological Excavation Epilogue (3,000 Years Later):**
  - Styled as an authentic **1929 / Modern Museum Field Dossier** (*"Excavation Trench IV — Royal Oven Chamber"*).
  - Displays 4–6 **rendered clay tablet fragments** quoting your *actual* decrees, broken oaths, and final fired dispatches—with chipped/missing corners (`[...damaged...]`) wherever your Literacy Pillar had degraded to Tier 2 or Tier 1!
  - Includes a crisp curator's verdict summarizing how history remembers your dynasty, plus a shareable **"Excavation Summary Card"** (image export for social/community sharing!).

---

## 6. 2D vs. 3D Strategic Verdict

### Studio Verdict: **2.5D Tactile Tabletop Relief (Hybrid 2D DOM/SVG + Canvas 2D / WebGL2 Shaders)** — **NOT Full 3D**

As studio director and technical lead, I strongly advise **against** a full 3D engine (Unity 3D, Unreal, or Three.js 3D terrain/models) and **decisively in favor of a bespoke 2.5D Tactile Relief presentation**.

| Evaluation Axis | Full 3D (Three.js / Unity 3D) | **2.5D Tactile Relief (DOM/SVG + Canvas/WebGL2)** | Studio Winner |
| :--- | :--- | :--- | :--- |
| **Diegetic UI Decay (Core Pillar #3)** | Awkward to blend crisp editorial typography, ink bleeds, and CSS/SVG clay fractures cleanly over 3D viewports. | Native superpower: CSS custom properties + SVG `<feDisplacementMap>` & masks morph the live UI seamlessly across Tiers 4→1 at native Retina/4K DPI. | **2.5D Relief** |
| **Art Quality-to-Budget Ratio** | Mid-budget 3D models (chariots, ships, walls) age quickly and scream "amateur indie" unless funded like a \$5M+ studio. | Museum-grade carved limestone relief, inlaid metallic splines, and woodcut cylinder-seal art looks **indistinguishable from AAA prestige indie** (*Pentiment*, *Cultist Simulator*, *Suzerain*). | **2.5D Relief** |
| **Map Readability & Strategy Clarity** | Camera rotation, clipping, and perspective distortion obscure supply chains and trade arteries. | Zero-friction bird's-eye museum tabletop clarity; shimmering copper/tin threads and ash plumes read instantaneously in 1 second. | **2.5D Relief** |
| **Performance, Load Speed & Platforms** | 150MB+ builds, heavy GPU fans on laptops, poor mobile/tablet ergonomics. | Sub-2-second load, whisper-quiet on laptops/tablets, native PWA + crisp 10MB Tauri Steam build. | **2.5D Relief** |
| **Tactile "Depth" Illusion** | True geometric depth, often unneeded in epistolary/supply strategy. | Achieved effortlessly via directional drop shadows, pre-baked normal/relief limestone shading, subtle mouse-parallax on tabletop objects, and flickering kiln firelight shaders! | **2.5D Relief** |

> [!TIP]
> **How we make 2D feel luxuriously physical ("2.5D"):** We layer **real surface physics**—directional tabletop lighting over an embossed Mediterranean topographic relief, subtle specular shimmer running along inlaid copper and silver wires, drop-shadow elevation when you pick up a clay tablet off the desk, and a live GLSL/Canvas 2D ember + ash + heat-haze atmospheric layer. It will look like an artifact you can reach out and touch.

---

## 7. Production Tech Stack & Software Architecture

### Core Architectural Principle: Total Decoupling of Simulation and Presentation

```mermaid
flowchart LR
    subgraph SIM["packages/sim (Pure Headless TypeScript)"]
        PRNG["Deterministic PRNG\nSeeded xoshiro128**"]
        STATE["Immutable GameState\nResources, Pillars, Graph"]
        ENGINE["Turn Phase Reducer\nSupply, Alloy, Sea Peoples AI"]
        DECK["Zod-Validated Dispatch Decks\n& Epilogue Generator"]
        PRNG --> ENGINE
        STATE <--> ENGINE
        DECK --> ENGINE
    end

    subgraph TOOLS["packages/balance (Node CLI)"]
        MC["Monte Carlo Harness\n10,000 Runs in Seconds"]
        REPLAY["Deterministic Replay\n& Regression Verifier"]
        MC --> ENGINE
        REPLAY --> ENGINE
    end

    subgraph CLIENT["packages/client (React 19 + Vite)"]
        STORE["Zustand Bridge\nSnapshot + Optimistic Previews"]
        UI["Editorial Desk UI\nCSS Decay Tiers 4 to 1"]
        MAP["Interactive Relief Map\nSVG Routes + Canvas/WebGL2 FX"]
        AUDIO["Adaptive Web Audio\nLyre, Clay Foley, Kiln Crackle"]
        STORE --> UI
        STORE --> MAP
        STORE --> AUDIO
    end

    ENGINE <--> STORE
    CLIENT --> PWA["Web / PWA Build\nitch.io & Tablet"]
    CLIENT --> TAURI["Tauri v2 Native Wrapper\nSteam Win/Mac/Linux"]
```

### Recommended Tech Stack (Locked & Production-Proven)

| Layer | Recommended Choice | Exact Studio Rationale |
| :--- | :--- | :--- |
| **Language & Monorepo** | **TypeScript 5.x (strict)** + **pnpm workspaces** | Shared types across simulation, narrative decks, balance scripts, and UI with zero drift. |
| **Headless Simulation Core** | Pure TypeScript (`packages/sim`) — **zero DOM/framework imports** | Runs at 1,000+ campaigns/sec in Node.js for automated Monte Carlo balancing; supports instant deterministic replays from a 6-character seed + action log. |
| **Frontend Framework** | **React 19 + Vite 6 + Zustand** | Best-in-class SVG/DOM ecosystem, mature drag-and-drop/accessibility primitives, clean one-way state binding from `packages/sim`, instant HMR. |
| **Styling & UI Decay Engine** | **CSS Custom Properties + CSS Modules (or Tailwind CSS v4)** + **Inline SVG Filters** | A root attribute `data-literacy-tier="4|3|2|1"` automatically cascades typography, border fractures, ink-bleed SVG filters, pictogram swaps, and ember vignettes across the entire app without branching React component trees. |
| **Relief Map & Shader FX** | **Layered SVG (geographic nodes, crisp inlaid trade spline paths, click/hover hit targets) + Canvas 2D / lightweight WebGL2 overlay** | Crisp vector interaction & infinite zoom sharpness from SVG, paired with buttery 60fps ash particles, water ripples, fire plumes, verdigris corrosion animation, and flickering kiln light on Canvas/WebGL2. |
| **Motion & Tactile Polish** | **Motion (Framer Motion)** | Spring physics for picking up clay tablets, rolling the Royal Cylinder Seal, snapping Pillar emblems, and smooth Desk ↔ Map transitions. |
| **Narrative & Epilogue Data** | **TypeScript / JSON Dispatch Decks validated with Zod** | Human-editable, cleanly localizable, strictly type-checked against resource/pillar IDs at build time (prevents typo bugs in 180+ letters!), and directly runnable inside the headless Monte Carlo simulator. |
| **Audio Engine** | **Web Audio API (layered stems + procedural Foley mixer)** | Dynamically crossfades ambient Hurrian lyre motifs, Anatolian wind, and kiln crackle intensity tied smoothly to `Global Collapse Index`—with zero audio clipping. |
| **Testing & QA** | **Vitest** (sim invariants + replay tests) + **Playwright** (visual snapshots across Tiers 4→1 and desktop/tablet viewports) | Guarantees zero soft-locks, verified 25–40% first-run survival rate, and readable UI even at Literacy Tier 1. |
| **Distribution & Packaging** | **Vite PWA** (web/tablet/itch.io) + **Tauri v2** (Steam desktop builds) | Tauri produces tiny ~10MB native builds for Windows/macOS/Linux (vs. 150MB+ Electron) with full Steamworks SDK support via Rust. |

### Proposed Repository Directory Blueprint (`The-Last-Kiln/`)
```text
The-Last-Kiln/
├── packages/
│   ├── sim/                     # Pure headless simulation engine (zero UI deps)
│   │   ├── src/
│   │   │   ├── types/           # GameState, Action, Kingdom, Pillar, Dispatch schemas
│   │   │   ├── prng/            # Deterministic seeded xoshiro128** PRNG
│   │   │   ├── economy/         # Copper/Tin alloy crucible, harvest, upkeep, trade graph
│   │   │   ├── ai/              # Neighbor collapse dominoes & Sea Peoples Confederation AI
│   │   │   ├── pillars/         # Reverse Tech Tree state machine & Iron Pivot tracker
│   │   │   ├── narrative/       # Dispatch selection, transit delay queue, Epilogue builder
│   │   │   ├── data/            # 4 Kingdoms, Map Graph, 180+ Dispatches, Decrees, Omens
│   │   │   └── engine.ts        # Pure reducer: applyAction(state, action) -> nextState
│   │   └── tests/               # Unit & replay invariant tests (Vitest)
│   ├── balance/                 # Headless Monte Carlo CLI (10,000-run telemetry & CSV reports)
│   └── client/                  # React + Vite + SVG/Canvas presentation layer
│       ├── src/
│       │   ├── components/
│       │   │   ├── desk/        # Kiln Desk, Clay Tablet Renderer, Cylinder Seal stamper
│       │   │   ├── map/         # Embossed Relief Map (SVG arteries + Canvas FX)
│       │   │   ├── pillars/     # Reverse Tech Rail & Dismantle Ceremony modal
│       │   │   ├── foundry/     # Copper-Tin Crucible & Bloomery Iron Bench
│       │   │   ├── kiln/        # Royal Kiln Bellows & Archaeological Epilogue Dossier
│       │   │   └── chrome/      # Top Archive Bar with Tier 4->1 diegetic formatters
│       │   ├── audio/           # Web Audio mixer & adaptive soundscape
│       │   ├── styles/          # Design tokens & data-literacy-tier CSS/SVG decay pipeline
│       │   └── store/           # Zustand bridge + LocalStorage / Save-file manager
├── docs/                        # GDD, balance logs, historical references
└── pnpm-workspace.yaml
```

---

## 8. Art Direction, Diegetic UI & Sound Bible

### Visual Identity: *"The Excavated Editorial Archive"*
Think **British Museum Bronze Age exhibition table** × **Swiss International Typographic precision** × **tactile kiln-fired archaeology**. Every color is grounded in real ancient pigments and metals—zero neon sci-fi blues, zero muddy generic dark-fantasy greys.

### Core Material & Color Palette

| Role | Material Inspiration | Hex Token | Gameplay Meaning |
| :--- | :--- | :--- | :--- |
| **Primary Desk Ground** | Carved Limestone & Unbleached Papyrus | `#EAE2D1` / `#DDD2BC` | Neutral sunlit museum surface; keeps ink crisp and readable for hours. |
| **Deep Ink & Basalt** | Obsidian Ink & Fired Slate | `#1D1A17` / `#2E2823` | Primary typography, engraved relief contours, charcoal Tier 1 tallies. |
| **Burnished Bronze** | Polished 90/10 Tin-Bronze | `#B8863B` / `#D4A857` | Healthy trade threads, active military strength, Palace Zenith accents. |
| **Oxidized Verdigris** | Weathered Copper Patina | `#3D7A6E` / `#265149` | Mediterranean sea depths, **snapped/corroded trade wires**, slow systemic decay. |
| **Kiln Terracotta** | Sun-Baked & Fired Clay | `#B94E2C` / `#D9683A` | Clay tablets, Royal Kiln glow, Bloomery Iron furnace heat, ash embers. |
| **Crimson Wax Seal** | Hematite & Royal Wax | `#8E2420` | Unmet deficits, imminent starvation, Sea Peoples attacks, broken oaths. |
| **Lapis Lazuli** | Imported Afghan Lapis | `#28466E` | Great King diplomatic seals, Egyptian/Hittite royal correspondence. |

### Typography & Tactile Asset Pipeline
- **Font Pairing (Web-safe / Open-License):**
  - *Display / Kingdom Headers & Decrees:* **Cinzel** or **Cormorant Garamond** (monumental chiseled serif feel).
  - *Dispatch Prose:* **Newsreader** or **EB Garamond** (warm editorial book legibility at 60–90 words per tablet).
  - *Tabular Ledger Numerals (Tier 4→3):* **IBM Plex Mono** or **JetBrains Mono** with `font-variant-numeric: tabular-nums` so numbers align like museum catalog tables before they degrade.
- **Asset Creation Strategy (Lean & Ultra-High Craft):**
  1. **Relief Map Base:** Custom vector-sculpted Eastern Mediterranean elevation map exported with baked ambient occlusion + paper grain noise overlay so it looks physically carved in sandstone.
  2. **Cylinder-Seal Faction Emblems & Crisis Vignettes:** Bespoke duotone/engraved vector illustrations inspired by real Ugaritic, Hittite, and Medinet Habu temple reliefs (crisp at 4K, lightweight SVG/PNG).
  3. **Custom Bronze Age Pictogram Icon Set (~32 Glyphs):** Grain amphora (4 crack states), ox-hide copper ingot, tin bar, cedar log, silver shekel, war galley, bronze chariot, iron bloom, scribe stylus, wax seal, broken pillar, hearth flame. These icons serve double duty as crisp UI markers at Tier 4 and **primary language replacements at Tier 2–1**.

### Acoustic Soundscape (Web Audio API)
Every interaction must have tactile physical weight:
- **Music Bed:** Sparse, non-repetitive generative phrases played on **plucked Hurrian lyre** and **ancient bone flute**, inspired by *Hurrian Hymn No. 6* (discovered at real Ugarit!). As Global Collapse rises, musical intervals grow sparser and drift into dry Anatolian wind.
- **Tactile Foley:**
  - Picking up a tablet → dry terracotta slide on stone.
  - Stamping a reply → crisp wooden stylus pressing into wet clay.
  - Rolling the Royal Cylinder Seal → heavy stone rolling texture + decisive thud.
  - Smelting Bronze / Iron → bright resonant bronze anvil ping vs. dull heavy iron hammer thud & bellows hiss.
  - Pillar Downgrade → low seismic limestone fracture crack.
  - Firing the Kiln → warm whoosh of furnace air + crackling embers (which subtly persists louder in the background as Literacy drops to Tier 1).

---

## 9. Studio Production Roadmap & Milestone Gates (20 Weeks)

| Phase | Weeks | Key Concrete Deliverables | Strict Exit Gate (Playtest Standard) |
| :--- | :--- | :--- | :--- |
| **Phase 1: Headless Core & Wireframe Playtest** | **Weeks 1–4** | Monorepo scaffold (`sim`, `balance`, `client`), seeded PRNG, Copper/Tin/Grain supply graph, 5-Pillar Reverse Tech state machine, 20 starter Ugarit dispatches, stark functional HTML/SVG wireframe UI. | Playtesters feel genuine agonizing tension over every trade shipment and first pillar downgrade—even with zero final art. |
| **Phase 2: Ugarit Vertical Slice (6-Year Arc)** | **Weeks 5–9** | Embossed Eastern Mediterranean SVG+Canvas Relief Map, **full live Tier 4→1 UI Literacy Decay pipeline**, cylinder-seal stamping UX, Sea Peoples dynamic spawning, 45 core Ugarit dispatches, first audio Foley pass. | Playable 6-year Ugarit slice proving the **UI decay is eerie, unmistakable, and readable** (not frustrating). |
| **Phase 3: Full 12-Year Content & 4 Kingdoms** | **Weeks 10–16** | Full 48-turn arc, **Hattusa, New Kingdom Egypt, and Alashiya** campaigns + unique mechanics, Bloomery Iron Pivot balancing, **180+ dispatches**, all **5 Legacy Endings**, and the **Archaeological Excavation Epilogue** generator. | All 4 kingdoms playable start-to-finish with radically different winning strategies and every ending reachable. |
| **Phase 4: Telemetry, Audio, Polish & Ship** | **Weeks 17–20** | 10,000-run Monte Carlo balance pass (targeting **25–40% first-run survival**), full Hurrian lyre adaptive soundscape, 4 *Omens of the Eclipse* challenge modifiers, Archivist Clarity accessibility mode, Playwright QA, PWA + Tauri Steam wrapper builds. | Zero soft-locks, <2s load time, smooth desktop & tablet play, shareable Excavation Epilogue card ready for demo/launch. |

---

## 10. Studio Director's Key Decisions Before Phase 1 Kickoff

Before we write the first line of code in `takashammy/The-Last-Kiln`, let's lock in four quick executive preferences so our scaffold matches your exact vision:

1. **Map Visual Fidelity in Phase 1:** Should we jump straight into building a **clean stylized SVG Eastern Mediterranean Relief Map** during Phase 1 alongside the headless simulation, or keep Phase 1 strictly wireframe-only until the supply-chain math feels razor-sharp? *(Studio Recommendation: Build the headless simulation + clean playable SVG map right away in Phase 1 so we can playtest spatial trade routes visually from Week 1.)*
2. **Frontend Stack Lock-In:** Confirm **React 19 + TypeScript + Vite + Zustand + pnpm monorepo** (paired with SVG + Canvas 2D shaders and Tauri v2 later), or would you prefer **Svelte 5**? *(Studio Recommendation: React 19 + Vite + Zustand.)*
3. **Campaign Length & Speed Options:** Should we include a **Standard 12-Year Campaign (48 turns, ~60 min)** plus a **Quick Collapse Mode (6-Year / 24-turn accelerated arc, ~25 min)** for rapid web demo/playtesting? *(Studio Recommendation: Yes—build the 24-turn Ugarit slice first for Phase 2, which also doubles as a killer free Steam Next Fest / itch.io demo!)*
4. **Save this Plan to the Repo:** Would you like me to commit this Master Plan into [`/home/antigravity/takashammy/The-Last-Kiln/docs/MASTER_DESIGN_PLAN.md`](file:///home/antigravity/takashammy/The-Last-Kiln/docs/MASTER_DESIGN_PLAN.md) and immediately begin scaffolding **Phase 1**?

---

## 11. Dual-Horizon Grand Campaign & DLC-Ready Architecture (Phase 3 Update)

To deliver both **tight replayable crisis runs** and **multi-hour grand strategy campaigns**—while keeping the engine cleanly extensible for future expansions—Base Game Phase 3 introduces:

1. **Three Campaign Horizons:**
   - **6-Year Accelerated Slice** (`24 turns`, ~20 min demo / rapid playtest).
   - **12-Year Collapse** (`48 turns`, ~60 min signature crisis arc).
   - **24-Year Grand Collapse & Rebirth** (`96 turns`, 3–5 hrs): Adds **Act IV: Iron Rebirth** starting on Turn 49 (`era: 'iron_rebirth'`), letting surviving players invert the Reverse Tech Tree with upward Iron Age projects (*Alphabet Revival*, *Iron Trade League*, *Citadel Renaissance*).
2. **Citadel Districts (5 Buildable / Cannibalizable Quarters):**
   - *Foundry Quarter*, *House of Tablets*, *Harbor Quay*, *Royal Terraces*, and *Envoy Hall*. Players fortify them in Phase 2 for passive bonuses or cannibalize them in Phase 3 for desperate one-time salvage.
3. **5-Minister Living Royal Court:**
   - Culturally authentic advisors per kingdom (*Chief Archivist, Harbor Admiral, Master Foundryman, Granary Steward, Chariot Marshal*) tied directly to the 5 Pillars. Dismantling a Pillar or cannibalizing a District erodes its Minister's loyalty (`loyal → disgruntled → plotting`), elevating Palace Conspiracy crisis odds unless granted favor or exiled.
4. **Historical Ugarit (Ironman) Omen:**
   - Pins catastrophe timings (Mega-Drought, Earthquake Storm, Tin Severance) to a fixed historical schedule and escalates late-game Sea Peoples pressure if Hattusa falls.
5. **DLC-Ready `ScenarioPack` & `ChronicleSnapshot` Contracts:**
   - Full expansion roadmap documented in [`docs/DLC_AND_EXPANSION_ROADMAP.md`](./DLC_AND_EXPANSION_ROADMAP.md).
   - Every completed campaign exports a portable **`ChronicleSnapshot` JSON** ready to seed post-collapse sequel expansions (such as *The Phoenician Dawn*), and `.desk-shell` exposes `data-writing-script` & `data-era` theming hooks for future DLC scripts (`linear_b`, `hieratic`, `phoenician`, `nomad_tallies`).

