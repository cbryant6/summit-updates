# Summit Updates

Summit Updates is a first-version prototype for Summit Retail Group, a five-store retailer whose floor staff don't check email. Managers post updates, floor staff confirm must-reads with one tap, and managers see by name who hasn't.

**Live:** https://cbryant6.github.io/summit-updates/

## Run it

Open the link, or open `index.html` in a browser. No install, no sign-in. Use **Demo: view as** at the top to switch between Michael (Operations Manager), Rachel (Store Manager, Downtown), Alex (Downtown) and Jordan (Northgate). Everything is saved in your browser only, so each browser has its own copy.

## Try it in 1 minute

1. As **Rachel**, open **Post an update**, add a title and message, turn on **Must read** and post it.
2. As **Alex**, tap **Got it** on it under "Before your shift".
3. Back as **Rachel**, open the post in **Who's seen it**: Alex is under "Confirmed", the rest of Downtown under "Not confirmed".

Tip: open two windows of the same browser side by side, Rachel in one and Alex in the other, to watch updates arrive live.

## Demo controls

- **Reset demo data** puts back the starting posts, confirmations and staff.
- **Add a new hire** adds a new Downtown associate, who shows as not confirmed on every Downtown must-read.

## User stories

1. As a store manager, I can post an update to the right stores and mark it Must read.
2. As a floor employee, I see only my store's updates and confirm a must-read in one tap.
3. As a store manager, I can see who hasn't confirmed and take the names to my huddle.

## Key decisions

- **No alerts:** Alex asked not to be interrupted.
- **Must-reads wait in "Before your shift":** required reading fits the start of a shift, on paid time.
- **One tap means "I saw it":** it keeps confirming to a single tap.
- **Updates go to stores:** the store is the clearest line of who an update is for.
- **No editing after posting:** a confirmation must match the words the person saw, so managers post a correction instead.
- **A web link, nothing to install:** the lowest barrier for about 200 floor staff on the phones they carry.

The full list, and every change made during the build, is in [ASSUMPTIONS.md](ASSUMPTIONS.md).

## Left out on purpose

Questions on posts, reminders and alerts, targeting by role, sign-in, and a backend.

## What I'd build next

Confirm-by dates, a reminder at the start of a shift, and questions on posts.

## How it was built

The decisions, CLAUDE.md, ASSUMPTIONS.md, the repo and GitHub Pages were prepared before the 3-hour build; then each story was built with Claude Code, tested by hand and committed separately.

The build itself took about 2 hours 25 minutes, from 6:50 to 9:15 PM PT on Dec 3.
