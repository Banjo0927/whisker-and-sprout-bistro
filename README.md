# 🐱🌱 Whisker & Sprout Bistro

A cozy farm-to-table cooking and gardening game for kids and adults. Grow veggies in the Sprout Meadow, cook them in your cat-run bistro, and serve a stream of adorable customers. Vanilla JS + Canvas + Web Audio, zero dependencies, installable as a PWA, mobile-first.

## Features
- Two-scene loop: Meadow (plant, water, harvest with swipes) and Bistro (cook, serve, earn)
- Honey-Paw Tip Jar with offline idle earnings (8h cap)
- Organic Compost → Golden Super-Crops (2× yield)
- Lucky Paw gift balloons, Chef's Wok Toss mini-game, rolling Cozy Quests
- Sticker Album of 9 cat friends, Recipe Mastery stars, collectible hats
- Day / Golden Hour / Starry ambiance with lanterns and fireflies
- Procedural kalimba lullaby music + SFX (Music+SFX / SFX / Mute)
- Autosave in `localStorage`; works offline with a system font stack

## Run
```bash
npm start        # http://localhost:8080
npm test         # engine tests (node:test)
npm run build:preview   # single-file build in dist/
```
Requires Node 18+. No dependencies.

## Structure
`public/` client (`js/data, engine, audio, sprites, renderer, main`), `server.js` static server, `tests/` engine tests.

## License
MIT
