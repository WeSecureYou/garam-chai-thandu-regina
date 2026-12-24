# ગરમ ચા, ઠંડું રેજાઈના (Garam Chai, Thandu Regina)

An open-world browser game. A crew from Vadodara, Gujarat tries to make it through winter in Regina, Saskatchewan: chai stalls, rickshaws, rent, room-mates, −35 °C.

**Play: https://garam-chai-thandu-regina.vercel.app**

- The real street map of Regina, with its landmarks and businesses, from OpenStreetMap
- Story missions, jobs with interviews, banking, bills, rent, investing, heists, police, court and jail
- Conversations in Gujarati (English subtitles) where you choose the reply and people remember it
- An in-game phone with calls, FaceTime, messages, maps, radio and YouTube
- Play with friends: phone → Game Center → create a room and share the link

## Controls

| Key | Action |
| --- | --- |
| WASD / arrows | Walk, drive |
| E | Talk, open, use |
| F | Get in or out of a vehicle |
| 1 2 3 | Choose a reply |
| P | Phone |
| Y / N | Answer or decline a call |
| N | Neutral gear while driving (free-rev engine) |
| X | Nitro, in a car that has it |
| T | Chat with everyone in your room |

On a touch screen the buttons appear by themselves.

## Run it

```sh
npm install
npm run dev
```

`npm run build` writes a static site to `dist/`. `npm run map` rebuilds the map data.

### Winter lighting

Choose **Settings → Time of day** to compare the same street at four times. The game clock continues from your choice.

| Lighting | In-game time | Local preview |
| --- | --- | --- |
| Day | 11:30 | [Day](http://127.0.0.1:5173/?q=high&time=day) |
| Afternoon | 16:00 | [Afternoon](http://127.0.0.1:5173/?q=high&time=afternoon) |
| Evening | 17:30 | [Evening](http://127.0.0.1:5173/?q=high&time=evening) |
| Night | 22:00 | [Night](http://127.0.0.1:5173/?q=high&time=night) |

The links assume Vite is listening on 127.0.0.1 port 5173. Omit `q=high` for automatic quality on a fresh profile. Each fresh load picks a new starting stall.

High uses 1024² normal maps baked from the Poly Haven scans with [FSRCNN ×2](https://github.com/Saafke/FSRCNN_Tensorflow) (Apache-2.0). Medium and Low use 512² and 256² normals. The game loads the finished textures locally. To rebuild the optional High set, install NumPy and opencv-contrib-python and run `python tools/bake_normals.py`. The script downloads pinned model weights and checks their SHA-256 digest. Run `node --test tools/daylight.test.mjs` to check the clock and sky shader integration.

## Accounts, saved games and servers

`api/cloud.js` keeps accounts, saved games (money, home, jobs, cars, missions, settings, playlists) and named servers in Postgres ([Neon](https://neon.com)). Set `DATABASE_URL` and run `node --env-file=.env.local tools/db.mjs` once to make the tables. Passwords are stored as scrypt hashes, there is no email, and "Delete everything about me" removes the lot. Without a database the game still saves in the browser.

A named server is a shared world with a password. Whoever is in runs it, and the next player takes over when they leave; time, weather, chat, crew and each member's own progress are there when the group comes back.

## Numbers

`src/pulse.js` reports play time, frame rate, counters and errors every few minutes under a random device id: no names, no texts, no locations, no addresses. `api/pulse.js` adds them up and `stats.html` shows them to the owner. Lines spoken by the live voice are kept in the `clips` table, so no line is bought twice; run `tools/db.mjs` again after updating to add the new tables.

## Credits

- Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors (ODbL)
- Recorded voices are AI-generated with [svara-tts-v1](https://huggingface.co/kenpath/svara-tts-v1) (Apache-2.0); the scripts are in `tools/voice`. Lines added later, the lines for women players and answers made up on the spot use Google Cloud Text-to-Speech (Chirp 3 HD, Gujarati): `tools/voice/google` and `api/say.js`, which needs `GOOGLE_TTS_KEY` and stops at 900,000 letters a month
- Live conversations run on [Groq](https://groq.com) (gpt-oss-120b, then Qwen) through `api/talk.js`. Set `GROQ_API_KEY` on the server to use your own; without it people fall back to the written talks. What you type to a character is sent to Groq to get an answer
- [three.js](https://threejs.org), [PeerJS](https://peerjs.com), Baloo Bhai 2, Hind Vadodara and Rasa fonts (OFL)

An original parody, not affiliated with any company, brand or public body shown in it. Names and logos belong to their owners. Prices, fees and job listings are invented.

- The SaskTel logo is the vector file from [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:SaskTel_logo.svg); the trademark belongs to SaskTel, which has no part in this game
- Cars, cabins, the 777, the train and the cow are CC BY 4.0 models by Sketchfab artists, listed with links in [CREDITS.md](public/models/CREDITS.md). The BMW M5 CS (F90) exterior is adapted from "2021 Bmw M5cs" by RADMATTER12 (CC BY 4.0, https://sketchfab.com/3d-models/238f73474e984021ad598f483f197c1f)
- Shops, airlines and Cornwall Centre are shown by name for realism only. They have not endorsed this game; menus, fares and prices are invented
- Surfaces and trees use CC0 scans from [Poly Haven](https://polyhaven.com)
- Exhaust, engine, skid, air-brake and crash sounds are cut from real openly licensed recordings on Wikimedia Commons and Freesound (CC BY 3.0, CC BY 4.0 and CC0): BMW M5 (F10) by 06GCars06; backfires from "Audi R8 Idling Reving Backfire" by Jonas_Jocys (Freesound 457733, CC BY 4.0); BMW 330i & M3 Fi Exhaust by Foot to Pedal and FiExhaust; Mercedes-AMG C 63, G 63 and GT by FiExhaust and cabal_89; Audi RS 6 MTM by Hi_5; Porsche 911 Turbo S by ARMYTRIX; Lamborghini Huracán Performante by Auto-chippen.nl; Honda Accord by djindoe; Ford Taurus SHO 3.5L EcoBoost V6 by Karz Kreated; Ford Mustang GT 5.0L V8 & F-150 by Cestni dirkač, DigPro120 and kyles; Citroën 2CV & VW Polo by QuickSilver Sound Architects and Lettuce550; MAN SG 220 city bus by Work With Sounds and carthach; heavy diesel truck, air brakes, auto rickshaw, Vespa scooter, Royal Enfield 350cc Bullet, single-cylinder diesel, small diesel van, tyre squeal, gravel/snow skids and layered crash hits from Freesound CC0 contributors (kyles, YellowJacketStudios, rabbydaw, azdipu, derjuli, lartti, rsn267, ashimda, jameswrowles, Garuda1982, audible-edge, Bidone, magnuswaker, squareal, Logicogonist, qubodup)
- The tuning garages are real Regina businesses shown by name only. They have not endorsed this game, and its parts and prices are invented
- People are avatars from the [Microsoft Rocketbox library](https://github.com/microsoft/Microsoft-Rocketbox) (MIT licence, see public/people/LICENSE.txt)
