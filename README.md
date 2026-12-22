# Our Christmas Picture

**Play: https://michelkluger.github.io/family-christmas/**

![The village, with fireworks once seven people have joined](docs/village.png)

| Quilt | Giant tree | Star sky |
|---|---|---|
| ![Quilt](docs/quilt.png) | ![Giant tree](docs/tree.png) | ![Star sky](docs/sky.png) |

<img src="docs/phone.png" width="260" alt="The village on a phone">

The people in these pictures are made-up samples.

A family makes four pictures together: a village, a quilt, a tree and a night sky. In the sky, everyone draws in their own colour. Every picture has a full-screen button, and on a phone the village is biggest held sideways.

**Everything here is public**, including nicknames, wishes and memories, and it stays in the git history. Use nicknames and leave out private details.

Anyone with the page address can add art. There is no login.

The microphone button uses the browser's own speech recognition, which may send the sound to Google or Apple to turn it into text. The game keeps only the text.

## How saving works

1. The page drops each change in a small mailbox, a Cloudflare Worker (`mailbox/`). Open pages look there every 5 seconds.
2. The "Merge family art" Action reads the mailbox every few minutes, checks each change and adds it to `data/events.json` on `main`.
3. A page that opens later reads `main` plus the last two days of the mailbox.

To deploy the mailbox: `cd mailbox && npx wrangler deploy`, then put its address in `src/rules.ts` and in the `connect-src` line of `site/index.html`.

GitHub switches scheduled Actions off after 60 days without activity in the repository.

## Change things

- Players add themselves, up to 24 (`MAX_PEOPLE` in `src/rules.ts`). The last surprise arrives at 7 people (`FAMILY`).
- Start empty: put `{"events": [], "rejected": []}` in `data/events.json`.
- Try it on your computer: `npm install`, then `npm start`. This is practice mode and sends nothing.
