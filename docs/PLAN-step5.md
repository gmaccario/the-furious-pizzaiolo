# Step 5 — Polish the Rome slice

> **Archived.** The early checklist for polishing the first playable Rome prototype, kept for
> history; the boxes were never ticked. Nearly all of it is in the game, some of it done
> differently than planned: all art and sound are drawn in code (no asset packs, no Tiled, no
> CREDITS file; the only asset is the Press Start 2P font), mute is V, the moka is M / right-click
> and Nonna is N, a boss falls to one hit on its weak spot after two rounds of armour, and the
> game shipped on itch.io. What the game does now is in `docs/GDD.md` and `README.md`.

> Goal: turn the playable rectangle prototype into something that *feels* like a game.
> Rule (same as always): every sub-step ends playable. Order = most impact for least effort first.

## 5.1 Game feel ("juice") — no assets needed
- [ ] Pause menu: `Esc`/`P` → Resume / Restart / Main menu
- [ ] Hit-stop: freeze 40–60 ms on boss hits and on losing a heart
- [ ] Particles: tomato splat on pizza hit, paper shreds on poster tear, dust on boss slam
- [ ] Floating score numbers (`+10`, `+5`, `+1000`)
- [ ] Enemy knockback + white flash on hit
- [ ] Luigi bobbing while walking, squash when throwing
- [ ] Decide boss HP granularity (3 HP vs 12 HP with poster damage) — see open question

## 5.2 Audio
- [ ] Sound effects: throw, hit/poof, pigeon flap, poster rip, Luigi hurt, boss slam, core hit, victory, game over
  - Generate quickly with jsfxr / ChipTone, or CC0 packs (Kenney)
- [ ] Music: menu loop, Rome level loop, boss theme (CC0 / OpenGameArt, or commission later)
- [ ] `AudioManager`: mute toggle (`M`), music & SFX volume, saved in localStorage
- [ ] Settings line in the menu: language, music, SFX

## 5.3 Art — pixel art
- [ ] Pick one consistent style + palette (e.g. 16×16 or 32×32 characters)
- [ ] Source: free packs first (Kenney CC0, itch.io), keep `docs/CREDITS.md` with licences
- [ ] Luigi spritesheet: idle, walk (4 dirs or rotate), throw, hurt
- [ ] Racist spritesheet: walk, shout; defeat → pigeon animation
- [ ] Lady Bufala (final boss): body, poster pieces, core, stomp/throw frames
- [ ] Rome piazza map built in **Tiled** (cobblestones, fountain, columns, Vespas)
- [ ] Pixel font for all text (replace `monospace` in `src/ui.ts`)
- [ ] Boot scene loads real assets with a progress bar; placeholders stay as fallback

## 5.4 Gameplay depth
- [ ] Enemy variety (all fictional):
  - **Runner** — fast, low HP
  - **Bruiser** — slow, takes 3 pizzas
  - **Shouter** — keeps distance, throws slogan bubbles
- [ ] Waves mix enemy types (`waveComposition` in `game/Waves.ts`)
- [ ] Power-up drops:
  - **Moka** — grenade, area damage after a hiss
  - **Peperoncino** — 5 s flamethrower / rapid fire
  - **Extra heart** (rare)
- [ ] **Nonna** special: meter fills with kills, `Shift`/right-click → slipper sweep clears the screen

## 5.5 Rome arena
- [ ] Obstacles with collisions (fountain, columns, parked Vespa) — cover from flyers
- [ ] Enemies path around obstacles (simple steering, no full pathfinding yet)
- [ ] Spawn points at streets entering the piazza instead of random edges

## 5.6 Ship it
- [ ] Production build + deploy (itch.io HTML5 or GitHub Pages)
- [ ] Favicon, title screen art, short "how to play"
- [ ] Basic playtest checklist (both languages, keyboard-only, mouse, restart flows)

## Open questions
- Boss HP: 3 big hits, or 12 HP with posters dealing chip damage?
- Art: 16×16 or 32×32? Top-down or ¾ view?
- Do we do 5.4 before 5.3 (gameplay first, art later)?
