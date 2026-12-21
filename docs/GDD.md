# Kill a Racist — Game Design Document (draft v0.1)

> Working title. Status: brainstorming. Last update: 2026-12-21.

## 1. Pitch
A cartoon pixel-art action game. Luigi, a Calabrian pizzaiolo living in Milan, travels across
European cities to dismantle **La Rete**, a fictional hate network. Each city is a different
gameplay style. Racists divide, Luigi unites.

## 2. Pillars
1. **Cartoon, not gore** — defeated enemies run away crying, poof into pigeons, etc.
2. **Variety** — every level plays differently.
3. **Culture as a weapon** — weapons come from Luigi's culture and from the allies he meets.
4. **Satire of mechanisms, not people** — bosses are original archetypes (propaganda, fear,
   social media), never real politicians, lookalikes, nicknames or catchphrases; no real party symbols.

## 3. Decisions
| Topic | Decision |
|---|---|
| Engine | Phaser (Vite + TypeScript) |
| Tone | Cartoon |
| Visual | Pixel art |
| Language | English first, Italian later — multilanguage from day one (all text in locale files, no hardcoded strings) |
| Platform | Desktop browser first (keyboard + mouse, optional gamepad) |

## 4. Story
Luigi's pizzeria in Milan is vandalized ("Terroni go home"). He discovers La Rete, spreading
city to city, and sets off to stop it. In each city he meets a victim of prejudice who becomes
an ally. The final source is online: the Algorithm that amplifies hate.

## 5. Levels
| # | City | Theme | Gameplay | Ally | Boss (fictional) |
|---|---|---|---|---|---|
| 1 | Milan | Anti-southern prejudice | Beat 'em up | — | The Megaphone (a demagogue whose megaphone grows with every lie) |
| 2 | Rome | Propaganda & institutions | Top-down shooter | Senegalese street vendor | The Poster Golem (made of propaganda posters; tear them off to expose its weak spot) |
| 3 | Amsterdam | Anti-immigrant | Bike chase on canals | Moroccan kebab maker | The Wall Builder (turns fear into brick walls across the canals) |
| 4 | Paris | Inherited nationalism | Platformer | Romanian builder | The Border Gate (a living customs gate that slams shut and multiplies) |
| 5 | Online | The source | Bullet hell | All | The Algorithm (AI made of hate comments; feeds on attention) |

## 6. Weapons & abilities
**Luigi:** pizza peel (melee spin), spinning pizza (boomerang), exploding moka (grenade),
peperoncino (flamethrower power-up), "Ma che vuoi?!" gesture (stun), Nonna with slipper (screen clear).

**Allies:** djembe (sound waves), döner skewer (lance), more TBD.

**Fusion mechanic (idea):** combining ingredients/abilities from different cultures creates
stronger attacks — the theme expressed as a mechanic.

## 7. Open questions
- [ ] Final title (EN / IT)
- [ ] Boss personalities & visual design (original characters)
- [ ] Ally for Paris / final level; are allies playable or support-only?
- [ ] Progression: upgrades between levels? Hub (Luigi's pizzeria)?
- [ ] Lives / continues / difficulty
- [ ] Art source: make pixel art, buy asset packs, or mix
- [ ] Music & SFX direction
- [ ] Scope of a first vertical slice (suggest: Level 2 Rome, top-down shooter — simplest)
