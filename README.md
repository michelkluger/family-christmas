# Our Christmas Picture

A family makes four pictures together: a village, a quilt, a tree and a night sky.

**Everything here is public**, including nicknames, wishes and memories, and it stays in the git history. Use nicknames and leave out private details.

## How saving works

1. The page sends each change as a GitHub issue.
2. The "Merge family art" Action checks it, adds it to `data/events.json` on `main`, and closes the issue.
3. Every open page reads `main` again every 20 seconds.

## Set up

1. Push this folder to `main` in a **public** GitHub repository.
2. In Settings > Pages, set Source to **GitHub Actions**. Then run "Publish the page" from the Actions tab.
3. Make a [fine-grained token](https://github.com/settings/personal-access-tokens/new): **only this repository**, permission **Issues: Read and write**, expiry in early January.
4. Send the family this link in a private chat: `https://OWNER.github.io/REPO/#key=TOKEN`

Never commit the token. Anyone with the link can add art, and can open or edit issues in this repository as you. To stop it, delete the token.

## Change things

- Players add themselves, up to 24 (`MAX_PEOPLE` in `src/rules.ts`). The last surprise arrives at 7 people (`FAMILY`).
- Start empty: put `{"events": [], "rejected": []}` in `data/events.json`.
- Try it on your computer: `npm install`, then `npm start`. This is practice mode and sends nothing.
