# Summit Updates: project instructions

## What this is

A browser prototype for Summit Retail Group: 5 stores, about 200 employees, mostly floor staff who don't check email. It is a first version to show Michael, the Operations Manager.

It does one workflow end to end:

1. A manager posts an update and marks it Must read.
2. Floor staff at the right stores see it on their phone and confirm it with one tap.
3. The manager sees, by name, who hasn't confirmed.

Two people shape every choice:

- Rachel, Store Manager: "Just posting something isn't enough." She must be able to identify who hasn't read an important update.
- Alex, Sales Associate: he already gets too many messages. It must be simple and must not interrupt his work.

## Rules for every change

- Plain HTML, CSS and JavaScript. No build step, no framework, no packages, no external links or CDNs.
- Files: `index.html`, `styles.css`, `app.js`, `data.js`. Use plain `<script src>` tags, not ES module imports, so the app works when `index.html` is opened directly from disk.
- Use relative paths only, so it also works on GitHub Pages under a sub-path.
- No backend and no sign-in. Keep all state in `localStorage` under one key. Seed it on first load.
- If `localStorage` is unavailable or its contents can't be read, fall back to the seed data in memory and keep working.
- Phone first. Design the employee feed at 390px wide. On a wide screen, show the feed in a centered phone-width column. Manager screens must work at phone and desktop widths.
- Use store language in the interface: "Got it", "Before your shift", "Updates", "Who's seen it", "Post an update", "Must read", "FYI". Never show technical words, IDs or raw error text.
- Render anything a person typed as text (`textContent`), never as HTML.
- Buttons are real `<button>` elements, at least 44px tall. Every input has a label. Text has readable contrast.
- Show times like "8:52 AM" and dates like "Thu, Dec 3".
- Build only the story I ask for. Don't add features, files or libraries I didn't ask for. If you think something is missing, tell me instead of building it.
- Before you write code, give me a short plan: which files you'll touch and what changes. Wait for my OK.
- After you write code, list how I can check each acceptance criterion by hand in the browser.
- Don't run `git commit` or `git push`. I make the commits.

## People and the "View as" switcher

There is no sign-in. A switcher in the top bar, labeled "Demo: view as", stands in for it.

| Persona | Role | Store | Sees |
| --- | --- | --- | --- |
| Michael Grant | Operations Manager | All stores | Post an update, Who's seen it |
| Rachel Torres | Store Manager | Downtown | Post an update, Who's seen it |
| Alex Rivera | Sales Associate | Downtown | Feed |
| Jordan Blake | Sales Associate | Northgate | Feed |

Switching persona discards any half-written post. The chosen persona survives a refresh.

## Data model

- `stores`: `{ id, name }`
- `people`: `{ id, name, role, storeId, addedAt }` where `role` is `associate`, `store_manager` or `ops_manager`. Michael's `storeId` is null.
- `posts`: `{ id, title, body, mustRead, storeIds, authorId, createdAt }`
- `confirmations`: `{ postId, personId, confirmedAt }`, at most one per post and person.

Rules:

- A post's audience is every associate whose store is in `storeIds`. Managers are not asked to confirm.
- "X of Y confirmed" is always computed live from the current audience. A person added later raises Y.
- Posts can't be edited or deleted in this version.

## Seed data

Stores: Downtown, Northgate, Eastside, Lakeside, Harbor.

Associates (18):

- Downtown (6): Alex Rivera, Priya Shah, Marcus Lee, Dana Kim, Tomás Ortiz, Bri Walker
- Northgate (3): Jordan Blake, Mei Chen, Sam Okafor
- Eastside (3): Lena Park, Chris Nguyen, Omar Haddad
- Lakeside (3): Tess Morgan, Devin Brooks, Ana Flores
- Harbor (3): Kyle Jensen, Ruth Abebe, Noah Patel

Managers: Rachel Torres (Store Manager, Downtown), Michael Grant (Operations Manager).

Posts. Set `createdAt` relative to the moment the data is seeded, so times always look recent.

1. **New closing checklist starts Monday.** Must read, all stores, from Michael, 2 days ago. Body: "Starting Monday, closers follow the new checklist posted by the back office door. The main changes: count the drawer with a second person, and check the stockroom door before setting the alarm." Confirmed by 11 of 18: Alex, Priya, Marcus, Dana, Mei, Sam, Lena, Chris, Tess, Devin, Kyle.
2. **Spill and wet-floor procedure updated.** Must read, Downtown only, from Rachel, yesterday. Body: "Put out a wet-floor sign before you go for the mop, not after. Signs are now kept behind register 2 as well as in the stockroom." Confirmed by 2 of 6: Priya, Marcus.
3. **Holiday hours for Dec 24 and Dec 26.** FYI, all stores, from Michael, 3 days ago. Body: "All stores close at 5 PM on Dec 24 and open at 8 AM on Dec 26. Schedules are posted in the break room."
4. **Employee discount extended through January.** FYI, all stores, from Michael, 4 days ago. Body: "The holiday employee discount now runs through Jan 31. Show your badge at the register as usual."

With this data, Alex starts with exactly one open must-read (post 2) and Jordan starts with exactly one (post 1).

## Screens

### Feed (associates)

- **Before your shift**: open must-reads for my store, newest first. Each card shows a "Must read" tag, the title, the full message, who posted it and when, and one "Got it" button.
- **Updates**: FYI posts for my store and must-reads I've already confirmed, newest first. A confirmed must-read shows "Confirmed 8:52 AM".
- When there are no open must-reads, "Before your shift" says "You're all caught up."
- No badges, counters, pop-ups or sounds.

### Post an update (managers)

- Fields: Title (required, up to 80 characters), Message (required, up to 600 characters), Stores, and a "Must read" switch that is off by default.
- Stores: Michael sees a checkbox per store plus "All stores". Rachel sees "Downtown" as fixed text.
- Inline messages when something is missing: "Add a title.", "Add a message.", "Pick at least one store." Text made only of spaces counts as empty.
- On success: clear the form, go to "Who's seen it" with the new post on top, and show one line such as "Posted to Downtown."

### Who's seen it (managers)

- A list of posts, newest first. Each must-read shows its title, its stores, "2 of 6 confirmed" and a simple progress bar. FYI posts show an "FYI" tag and no count.
- Rachel sees posts that include Downtown, with counts and names for Downtown only. Michael sees every post, with counts across all its stores.
- Opening a must-read shows two lists: "Not confirmed (4)" with each name and store, and "Confirmed (2)" with each name and time.
- A store filter appears when the viewer can see more than one of the post's stores.
- "Copy names" copies the not-confirmed names, one per line, and shows "Copied 4 names". If copying isn't available, show the names in a selectable box instead.
- When everyone has confirmed, show "Everyone's confirmed." instead of an empty list.
- With no posts at all, show "No updates yet. Post your first one."

### Demo controls

A small footer area labeled "Demo controls", visually separate from the product:

- **Reset demo data**: restores the seed data.
- **Add a new hire**: adds one new associate to Downtown (for example "Casey Reed"). They appear as not confirmed on every must-read that includes Downtown.

## Stories and acceptance criteria

### Story 0. Shell

- The page loads with seed data, the "Demo: view as" switcher and "Reset demo data".
- Each persona lands on a placeholder screen that names who they are and their store.
- Data and the chosen persona survive a refresh.
- It works when `index.html` is opened directly from disk.

### Story 1. As a store manager, I can post an update to the right stores and mark it Must read.

- A title and a message are required; a store must be selected.
- Rachel's store is fixed to Downtown. Michael can pick any stores or all.
- The new post appears at once in "Who's seen it" and in the feeds of the right stores only.

### Story 2. As a floor employee, I see only my store's updates and confirm a must-read in one tap.

- Open must-reads sit in "Before your shift". FYI items sit in "Updates".
- "Got it" confirms once, moves the item to "Updates" and shows the time.
- Posts for other stores never appear.

### Story 3. As a store manager, I can see who hasn't confirmed and take the names to my huddle.

- Each must-read shows "X of Y confirmed", counting only people in its stores that I can see.
- Opening it lists not confirmed and confirmed, with a store filter where it applies, and "Copy names".
- FYI posts show no count.

## Edge cases that must hold

Empty screens:

- A feed with no open must-reads says "You're all caught up."
- "Who's seen it" with no posts invites the first post.
- A must-read that everyone has confirmed says "Everyone's confirmed."

Bad input:

- An empty title or message blocks posting with a plain message.
- A title or message made only of spaces counts as empty.
- No store selected blocks posting.
- A very long message or a long unbroken word wraps at phone width.
- Text containing `<` or `>` shows as typed.

Conflicts:

- A fast double tap on "Got it" records one confirmation.
- Jordan at Northgate never sees a Downtown-only post.
- A new hire shows as not confirmed on open must-reads for their store, and the total goes up by one.
- A refresh keeps posts and confirmations.
- "Reset demo data" restores the starting state.
- Switching persona mid-form doesn't post a half-written update.

## Out of scope: do not build

- Questions, comments or feedback on posts
- Alerts, notifications or reminders of any kind
- Targeting by role
- Sign-in or accounts
- Confirm-by dates or expiring posts
- Editing or deleting posts
- A backend, a database or analytics
