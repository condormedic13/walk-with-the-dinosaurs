# Walk with the Dinosaurs

A friendly first-person dinosaur game: play fetch with raptors, pet and ride the big ones, and explore six maps with over 1,300 dinosaurs.

Play it at https://walk-with-the-dinosaurs.vercel.app

It is a plain web page with no build step. To run it on your computer, serve this folder and open the address it prints:

```bash
npx serve .
```

## Credits

- T. rex model based on ["Tyrant King - Tyrannosaurus"](https://sketchfab.com/3d-models/tyrant-king-tyrannosaurus-6465a297fa784598adc49f6e0042d449) by [Marcel Schanz](https://sketchfab.com/mschanz), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Simplified, recoloured slightly and rigged for this game.
- Truidon model based on ["Troodon"](https://sketchfab.com/3d-models/troodon-7bf1f2410928400daf87296d9632bfe7) by [TheAquaticSpinosaurid](https://sketchfab.com/TheCyanSpino), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Simplified and rigged for this game.
- First-person hand based on ["Hand and arm for first person perspective"](https://sketchfab.com/3d-models/hand-and-arm-for-first-person-perspective-5f1beb235d0c409eb4f1ea0059ee8a91) by [Igor.Jop](https://sketchfab.com/Igor.Jop), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Simplified, brightened and given finger bones.
- Truidon and Cassidyodon are extra dinosaurs made up for this game. Other dinosaur names from the [Paleobiology Database](https://paleobiodb.org). Sizes are estimates.
- 3D drawing by [three.js](https://threejs.org).
- Multiplayer uses [PeerJS](https://peerjs.com) (MIT) to connect players directly to each other.
- When two networks cannot connect directly, `api/relay.js` passes the messages along as a Vercel Function.
- Sky, clouds, 72-wave water, bloom and film look follow the author's own [Valley flight](https://github.com/condormedic13/valley-flight); they live in `air.js`.
- Graphics: `pbr.js` holds the physically based materials; `gfx.js` holds instanced grass, volumetric fog, motion blur and colour grading. Quality steps down by itself on slow devices.
