# Assumptions

The request from Michael was incomplete on purpose. These are the assumptions this first version is built on, and what would change each one.

| # | Assumption | Why | Would change if |
| --- | --- | --- | --- |
| 1 | Store managers are the main user. | They feel the problem most and do the follow-up. | Michael wants a head-office view first. |
| 2 | Employees open a web link on the phone they carry. Nothing to install. | Lowest barrier for about 200 floor staff. | Michael issues company phones or prefers a tablet in each store. The same link works on either. |
| 3 | No alerts in this version. Must-reads wait in "Before your shift". | Alex asked not to be interrupted. | Must-reads regularly sit unseen for days. |
| 4 | Required reading happens at the start of a shift, on the clock. | It keeps required reading on paid time and fits the pre-shift huddle. | Michael's payroll or HR policy says otherwise. |
| 5 | Confirming means "I saw this", not "I understood it". | It keeps confirming to one tap. | A safety update needs proof of understanding. |
| 6 | Two levels only: FYI and Must read. | Two levels keep "Must read" meaningful. | Managers need a separate safety level. |
| 7 | Updates are targeted by store, and each employee belongs to one store. | Store is the clearest line of relevance in the request. | Staff float between stores, or roles need different updates. |
| 8 | Store managers post to their own store. The Operations Manager posts to any or all. | It matches how Summit is organized and prevents cross-store mistakes. | District or regional managers exist. |
| 9 | Managers follow up in person, so the list of names can be copied for the next huddle. | It fits how stores already work, and nothing is faked. | Michael wants reminders sent for him. |
| 10 | Posts can't be edited. A manager posts a correction instead. | A confirmation must match the words the person saw. | Typos become a common complaint. |
| 11 | Someone hired after a must-read still has to confirm it. | Policy and safety updates apply to new hires too. | Michael wants old posts to expire. |
| 12 | A "view as" switcher stands in for sign-in. | The assignment allows it, and it keeps the time on the workflow. | A real rollout, which would use Summit's existing staff accounts. |

## Changes during the build

Add a line each time a decision changes, with the time.

| Time | What changed | Why |
| --- | --- | --- |
| Thu, Dec 3, 7:06 PM | The demo opens as Rachel Torres the first time. | Store managers are the main user (assumption 1). |
| Thu, Dec 3, 7:06 PM | "Reset demo data" restores the data but keeps the person you're viewing as. | A presenter isn't moved to another view mid-demo. |
| Thu, Dec 3, 7:06 PM | Seed posts are dated a set number of days back at a morning time, such as 7:45 AM, and confirmations come a few hours later. | Times read like real shifts, not whatever time the data happened to be seeded, such as 11:47 PM. |
| Thu, Dec 3, 7:06 PM | After a reset, a short "Demo data restored." line shows for a few seconds. | Nothing else on screen showed that the reset had worked. |
| Thu, Dec 3, 7:22 PM | The feed shows a line with the person's name and store at the top, such as "Alex Rivera · Downtown". | Without it nothing on screen says which store's feed you're seeing, which makes "other stores never appear" hard to follow in a demo. |
| Thu, Dec 3, 7:22 PM | For 0.6 seconds after a "Got it", other "Got it" taps are ignored. | The next must-read slides into the same spot, so a fast double tap could confirm a post the person never read. |
| Thu, Dec 3, 8:35 PM | Two tabs stay in step. Every change first reloads the latest saved data, and a tab redraws when another tab saves, keeping any half-written post. Each tab keeps its own persona in the browser's per-tab storage (sessionStorage), an exception to "one localStorage key". A newly opened tab starts on the last persona chosen. | With two tabs open, each saved over the other: a post made in one tab vanished when the other tab did anything, and switching persona in one tab changed the other. |
| Thu, Dec 3, 8:51 PM | In "Who's seen it", picking a store in the filter now changes the count and progress bar too, such as "2 of 3 confirmed at Northgate". With "All stores" picked, they show the whole post as before. Until now only the name lists followed the filter. | With a store picked, the whole-post count read as an error: "12 of 18 confirmed" sat right above "Everyone's confirmed." |
