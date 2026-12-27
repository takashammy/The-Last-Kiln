# The Last Kiln — DLC & Expansion Roadmap

> **Studio Strategy:** Following the prestige indie playbook (*Frostpunk*, *Suzerain*, *Crusader Kings*), every DLC expansion for *The Last Kiln* **inverts the fantasy**, **shifts the map and writing script**, or **continues the timeline**—never cutting core mechanics out of the base game.
>
> **Architecture Guarantee:** As of **Base Game Phase 3**, `@last-kiln/sim` is **ScenarioPack-driven** and exports portable **`ChronicleSnapshot`** JSON saves so every expansion plugs into the same headless simulation core and React/SVG/Canvas presentation shell.

---

## 1. Planned Expansions

### Expansion 1: *The Oars of the Sea* — Playable Sea Peoples Migration
- **ScenarioPack ID:** `oars_of_the_sea`
- **Writing Script:** `nomad_tallies` (carved oar notches, painted shields, oral song-logs)
- **Core Inversion:** Flip the base game upside down. You have **no fixed capital**. Command a living **Sea Peoples Confederation** (*Peleset, Sherden, Tjeker, Denyen*)—a migrating city of war galleys and overland ox-carts carrying families, children, and smiths across a starving Mediterranean.
- **Signature Mechanics:**
  - Moving floating Citadel across coastal sea zones.
  - Raid burning harbors vs. hire yourself out as royal mercenaries to Great Kings.
  - Manage multi-tribe confederation cohesion through winter storms.
  - Carve out a permanent Iron Age homeland (*Philistine Pentapolis*, *Sardinia*, or *Cilicia*).

### Expansion 2: *Ashes of the Aegean* — Mycenae, Pylos & Troy (The Linear-B Collapse)
- **ScenarioPack ID:** `ashes_of_the_aegean`
- **Writing Script:** `linear_b` (Mycenaean palace clay ledgers fading into the Greek Dark Ages)
- **Era & Map:** Shifts west (c. 1210–1185 BCE) to the epicenter where the collapse began.
- **Playable Powers:**
  - **Mycenae:** Hold fractious Greek palace-lords together as overland trade snaps.
  - **Pylos:** Inspired by the excavated *"Thus the watchers are guarding the coastal regions"* Linear-B tablets baked in the palace fire.
  - **Wilusa (Troy):** Guard the Hellespont strait controlling Black Sea grain, timber, and amber.
- **Diegetic Twist:** Linear B historically vanished into a 400-year Dark Age—preserving it yields a rare alt-history legacy ending.

### Expansion 3: *The Eastern Gate* — Babylon, Assyria & Elam (Masters of the Tin Road)
- **ScenarioPack ID:** `eastern_gate`
- **Writing Script:** `cuneiform` (Akkadian / Kassite royal cylinder seals)
- **Era & Map:** Expands eastward down the Tigris & Euphrates to the empires controlling the **Central Asian Tin Corridor**.
- **Playable Powers:** **Kassite Babylon**, **Middle Assyria**, and **Elam**.
- **Signature Mechanics:**
  - **The Tin Tap:** Weaponize tin embargoes against desperate western kingdoms—or watch Aramean migrations sever your own caravan wells.
  - **Canal & Silt Warfare:** Manage irrigated river-canal salinization alongside imperial civil wars (*Tukulti-Ninurta's assassination* & the Elamite sack of Babylon).

### Expansion 4: *The Phoenician Dawn* — The Upward Re-Forging (1175–1000 BCE)
- **ScenarioPack ID:** `phoenician_dawn`
- **Writing Script:** `phoenician` (30-sign alphabetic spread rebuilding Literacy from rubble)
- **Era:** Post-collapse sequel era that **imports a completed Base-Game `ChronicleSnapshot` save** (preserving fallen cities, settled Sea Peoples states, surviving trade routes, and Exodus Fleet status!).
- **Playable Powers:** Rising decentralized merchant city-states (**Tyre, Sidon, Byblos**) or your surviving **Base-Game Successor State / Western Exodus Colony**.
- **Core Inversion:** Flips the Reverse Tech Tree **back upward** into an Iron Age renaissance—spreading the Phoenician Alphabet, harvesting **Tyrian Purple Murex dye**, sailing past the Pillars of Heracles to **Tartessos (Spain)** for *new Atlantic Tin*, and founding **Carthage**.

### Optional Supporter Pack: *The Curator's Vault*
- Annotated museum essays pairing in-game dispatches with real archaeological finds (*Amarna Letters*, *Ugarit RS 20.238*, *Medinet Habu reliefs*).
- Alternate tabletop material skins (*Lapis & Gold Royal Desk*, *Charred Excavated Limestone*, *Egyptian Papyrus Scroll*).
- Expanded acoustic Hurrian & Egyptian lyre soundtrack stems.

---

## 2. Technical Plug-In Contract (`@last-kiln/sim`)

To ensure zero engine rewrites when producing any DLC, every expansion plugs into two strict TypeScript contracts defined in [`packages/sim/src/types.ts`](../packages/sim/src/types.ts) and [`packages/sim/src/scenarios.ts`](../packages/sim/src/scenarios.ts):

1. **`ScenarioPack`**
   - `id`: `ScenarioPackId` (`'bronze_collapse_base' | 'oars_of_the_sea' | 'ashes_of_the_aegean' | 'eastern_gate' | 'phoenician_dawn'`)
   - `title`, `eraLabel`, `dlcBadge`, `description`
   - `defaultScript`: `WritingScript` (`'cuneiform' | 'linear_b' | 'hieratic' | 'phoenician' | 'nomad_tallies'`) — bound onto `.desk-shell[data-writing-script="..."]` so CSS decay visuals automatically theme per DLC!
   - `available`: `boolean` (`true` for Base Game, `false` for planned expansions in the registry)
   - `factionIds` & `supportedModes` (`'slice_6y' | 'full_12y' | 'grand_24y'`)

2. **`ChronicleSnapshot` (Cross-Era Save Import/Export)**
   - Exported from any completed campaign via [`exportChronicleSnapshot(state)`](../packages/sim/src/scenarios.ts) and downloadable from the Epilogue screen as `the-last-kiln-chronicle-<seed>.json`.
   - Captures `version`, `sourceScenario`, `kingdomId`, `seed`, `endingId`, `yearBceEnded`, `ironStage`, `literacyTier`, `settledFederates`, `refugeesSaved`, `fallenNodes`, `survivingRoutes`, `narrativeFlags`, and `firedTablets` so *The Phoenician Dawn* (or future Chronicle Chapters) can continue directly from your exact world state.

3. **CSS & UI Extension Hooks**
   - `.desk-shell[data-writing-script="..."]` allows per-DLC typography, fracture motifs, and tablet textures.
   - `.desk-shell[data-era="bronze_collapse | iron_rebirth"]` enables upward Iron Age Rebirth visual accents in Act IV of the 24-Year Grand Collapse and future post-collapse expansions.
