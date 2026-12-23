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
| ` | Admin panel |

On a touch screen the buttons appear by themselves.

## Run it

```sh
npm install
npm run dev
```

`npm run build` writes a static site to `dist/`. `npm run map` rebuilds the map data.

## Credits

- Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors (ODbL)
- Voices are AI-generated with [svara-tts-v1](https://huggingface.co/kenpath/svara-tts-v1) (Apache-2.0); the scripts are in `tools/voice`
- [three.js](https://threejs.org), [PeerJS](https://peerjs.com), Baloo Bhai 2, Hind Vadodara and Rasa fonts (OFL)

An original parody, not affiliated with any company, brand or public body shown in it. Names and logos belong to their owners. Prices, fees and job listings are invented.

- Surfaces and trees use CC0 scans from [Poly Haven](https://polyhaven.com)
- People are avatars from the [Microsoft Rocketbox library](https://github.com/microsoft/Microsoft-Rocketbox) (MIT licence, see public/people/LICENSE.txt)
