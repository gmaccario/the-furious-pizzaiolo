# Contributing to The Furious Pizzaiolo

Thanks for wanting to help! Bug fixes, balance tweaks, new cities, new enemies, translations and
pixel art are all welcome.

## Run it

```bash
npm install
npm run dev        # open the address it prints
npm run build      # type check + production build (must pass before a pull request)
```

Handy while testing: `?level=amsterdam` starts Amsterdam, `?boss=rome` goes straight to Rome's boss,
`?ending` plays the ending, `?lang=it` switches to Italian (all in the README).

## How to propose a change

1. Open an issue first for anything bigger than a small fix, so we can agree on the idea.
2. Fork the repo, make your change on a branch, and open a pull request that says what it does
   and how you tested it (a screenshot or a GIF helps a lot for anything visual).
3. Keep the style of the code around you: TypeScript, art drawn in code (`src/art/`), sounds
   synthesized in code (`src/audio.ts`), every text in both `src/locales/en.json` and `it.json`.

## Content rules

The game is satire against racism. To keep it that way:

- **No real people.** No real politicians, no lookalikes, no real names, catchphrases, quotes or
  party symbols, also not "just a bit". Bosses and enemies are original characters.
  - *The one exception: dictators of the past.* A boss may parody a dictator of history
    (not a living person) as a cartoon animal, in the spirit of Chaplin's *The Great Dictator*:
    a pose, a moustache or a uniform's cut is fine. Still no real name, no real quotes or
    slogans, no party symbols, insignia or flags, and nothing that glorifies him: he is the
    joke. Der Maler, Berlin's boss, is the example.
- **The targets are the Haters: racists, fascists and nationalists**, never a nationality, an
  ethnic group, a religion or migrants. Enemies shout generic racist lines; the game shows them as ridiculous.
- **No assets from other games** (art, music, characters, levels) and no blackface or similar
  caricatures.
- Cartoon violence only: pizzas, slippers, mokas, pigeons.

Pull requests that break these rules will be closed, however good the code is.

## Licence of your contribution

The project is under the PolyForm Noncommercial License 1.0.0 (`LICENSE.md`): anyone may use,
change and share it for noncommercial purposes, while the owner (gmaccario) may also use it
commercially.

**By submitting a contribution (code, art, text, translations, anything) you confirm that you
wrote it yourself or have the right to submit it, and you grant gmaccario a perpetual, worldwide,
non-exclusive, royalty-free, irrevocable licence to use, modify, distribute, sublicense and sell
it, as part of the game or separately, under any licence, including commercially.** You keep the
copyright of your work; it is also published under the project's licence like the rest of the
code.

If you don't agree with this, please don't send a pull request.
