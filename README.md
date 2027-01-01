# Forceboard

[Open Forceboard](https://forceboard.vercel.app) to track your Codeforces and LeetCode solves, streak and daily practice goals. No sign-in, API key or installation required.

## Switch platforms

Choose **Codeforces** or **LeetCode** in the header, then use **Settings** to change the active username. Forceboard remembers your choice. Each platform has separate profiles, goals, time zones, saved problems and challenges. Theme and display settings are shared.

LeetCode uses its own Easy, Medium and Hard labels. Adaptive picks target the median tracked difficulty, starting at Medium. Recommendations exclude premium problems and known solves. Contests include Weekly and Biweekly filters.

**History coverage** — LeetCode provides lifetime totals and up to 20 recent accepted submissions plus 20 recent attempts per sync. Forceboard merges them in this browser, counting each problem on its earliest observed acceptance. Gaps between syncs and older solves can affect charts, streaks, retries, exports and suggestions. Clearing browser storage removes accumulated history.

The LeetCode endpoint sends the public username to LeetCode without account cookies. Run `node scripts/leetcode.cjs` to refresh the bundled catalog before deploying. New problems missing from the catalog still appear in the log without a difficulty until the next catalog update.

## Use your own Codeforces profile

1. Open **Settings** at the top of the dashboard.
2. Replace `msaimanish` with your public Codeforces handle, without the @ or profile URL.
3. Choose your Easy, Medium and Hard targets. Set a category to zero to skip it. Keep at least one target above zero.
4. Choose **Device time** for your local calendar or **India time** for IST, then select **Save changes**.

Forceboard checks the handle with Codeforces before switching. If the request fails, check the spelling and retry after a few seconds. By default, the visible dashboard checks for updates about once a minute. Use the refresh button for an immediate sync.

## Daily problem

After a successful Codeforces sync, Forceboard picks one rated programming problem for your handle and day. It excludes accepted IDs and matching problem names. In **Settings → Daily problem difficulty**, choose Easy, Medium or Hard to use your configured rating ranges. The default Adaptive mode targets roughly 100 points above the median rating of your last 20 solves and avoids the previous 30 picks when possible. Changing difficulty can replace today's unfinished pick. A completed challenge stays in place until the next day in your selected time zone.

Open **History** to filter past challenges and see your current and best streaks. Only a first acceptance on the assigned day extends a streak. Late solves show their completion date. Forceboard stores assignments per handle in this browser and checks them against Codeforces on sync. Days without an assignment break the streak. Clearing site data removes this history.

### English recommendations

The daily challenge and Find problems use an English statement index. Problem links request English with `?locale=en`. An unfinished pick outside the index is replaced on sync. Completed challenges and past history stay intact.

The index contains IDs only. It matches the [walk-alone Codeforces statement dataset](https://huggingface.co/datasets/walk-alone/codeforces-problems) to the [Codeforces catalog](https://codeforces.com/api/problemset.problems?lang=en) by unique title and problem index. It excludes Cyrillic text and requires several common English words in the statement. This conservative heuristic can miss newer problems, ambiguous titles and short statements. To regenerate the index, download the dataset’s `problems.csv` and the catalog JSON, then run `python3 scripts/english.py problems.csv catalog.json`.

## Contests

Open **Contests** for live and upcoming Codeforces rounds, start times in your selected time zone, countdowns and division filters. Select a round to open the Codeforces contest schedule and check registration or import the **Calendar** download into your calendar app for a 15-minute reminder. Download a fresh event if the schedule changes.

## Customize practice

Open **Practice list → Edit goals & ratings** or **Settings**. Daily goals are problem counts. Minimum ratings are inclusive and must increase from Easy to Medium to Hard. Changing Medium to 1200 makes 1100 Easy. The preview shows the resulting ranges before you save. **Reset rating limits** restores the configured defaults. Saving recalculates historical progress, including heatmap goal markers, for the selected handle.

Use **Find problems** to choose up to three unsolved Codeforces problems. The picker starts with the first unfinished difficulty for today, and you can change difficulty, filter by topic and shuffle. Star a suggestion or library entry to keep it in **Problems → Saved**. Bookmarks stay in this browser per handle, even after you solve the problem.

## Explore the dashboard

- **Profile** shows your public Codeforces photo and falls back to initials if unavailable.
- **3D viewer** has a dashboard dropdown for all nine structures. **Auto-cycle** is off by default. Choose 10, 20, 30 or 60 seconds to switch automatically. Use the sliders button beside **Auto-cycle** to select which of the nine structures to include and set the interval. The same checklist is available in Settings. The progress line pauses during playback, dragging, dialogs and while the viewer is offscreen. Switching structures resets the demonstration. Your manual selection, interval and playback speed persist in this browser.
- **Auto-rotate** in Settings controls the camera independently of auto-cycle. Reduced-motion preferences disable camera rotation and the theme reveal. The theme button switches palettes with a circular reveal in browsers supporting View Transitions.
- **Insights** compares your selected activity period with the preceding period of equal length. It includes active days, longest streak within each window, days meeting your current goals, and difficulty mix. Select a topic to practice unsolved problems with that tag. One solve may count toward several topics.
- **Problems → Solved** searches first accepted solves by ID, name or tag. **To retry** lists attempted problems without an accepted submission, with failed attempt counts and the most recent failure. A successful sync removes solved problems from this list. Filter by difficulty or topic, sort by date or rating and export the current results as CSV.
- **Settings** also lets you hide the visualization, set the default chart range and choose manual refresh or a 1, 5 or 15 minute interval.

## Try an algorithm

Drag to rotate, or focus the visualization and use the arrow keys. For traversal and heap construction, use **Run** for playback, **Step** to advance one operation, the curved arrow to step back, the speed menu for 0.5×, 1× or 2× playback, and **Reset** to return to the initial view.

| Structure | Controls |
| --- | --- |
| Graph | Pick a starting vertex by clicking it or pressing 1–9. Compare breadth-first and depth-first traversal. |
| Binary tree | Compare inorder, preorder, postorder and level order. The visit sequence appears above the tree. |
| Binary heap | Choose min or max heap. Each step performs one bottom-up heap construction swap and updates the array above the heap. |
| Stack | Push and pop at the top. The demo holds five nodes. |
| Queue | Enqueue at the back and dequeue from the front. The demo holds seven nodes. |
| Linked list | Append a node, remove the head or reverse the links. The demo holds seven nodes. |
| Trie | Follow a word lookup in the CAR, CAT, DOG and DOT trie. Try CA for a prefix or CAP for a miss. |
| Segment tree | Step through a one-based range sum on [2, 5, 3, 7]. Highlighted subtrees contribute to the running sum. |
| AVL tree | Select LL, RR, LR or RL and follow the insertion and single or double rotation that restores balance. |

## Read your progress

- **Solve activity** counts each problem once, on the date of its first accepted submission. Hover or focus a square for its total. Select it to see that day's problems, times, links and available ratings. The current streak can end yesterday while today is still in progress.
- **Practice list** follows the selected heatmap cell, date picker or expanded daily log entry. Each sync recalculates progress from accepted solves. Totals keep increasing past 10. **Goal reached** appears when every category meets or exceeds its target. The bar shows progress toward that mix, so extra Easy solves cannot replace missing Hard solves.
- **Weekly activity** shows the selected Monday–Sunday week. Hover a bar for the difficulty breakdown or select a day to update both panels. A gold dot on the heatmap marks days that meet all current goals.
- **Settings** remembers goals and time zone per handle. Changing the time zone regroups both views.

| Goal | Default target | Default rating |
| --- | ---: | --- |
| Easy | 3 | 800 ≤ R < 1100 |
| Medium | 5 | 1100 ≤ R < 1500 |
| Hard | 2 | R ≥ 1500 |

Unrated problems and ratings below the Easy minimum count toward daily totals only. A newly assigned rating can change practice progress on the next sync.

The daily challenge shows today's saved assignment immediately and checks submission status in the background. New assignments wait for a successful solve sync. The problem picker and daily card share a browser cache of the public catalog for up to three days.

The contest card loads independently using a compact schedule cached on Vercel for five minutes, with stale responses allowed during revalidation. It falls back to the public Codeforces API on static hosts or if the schedule endpoint is unavailable. The endpoint processes no handles or submissions.

The selected handle, preferences and last successful profile snapshot live in browser storage. Clearing site data resets preferences. Solve history and practice counts are rebuilt from Codeforces.

## Run locally

Use Node.js 20 or newer to serve the dashboard and both API routes.

```sh
git clone https://github.com/msaimanish/forceboard.git
cd forceboard
node scripts/serve.cjs
```

Open [127.0.0.1:8080](http://127.0.0.1:8080). No build step or dependencies are required.

## Deploy your own copy

Fork the repository, then edit [dist/config.js](dist/config.js) to choose the defaults for new visitors. For example, to start with a five-problem goal in local time, replace the handle below with yours.

```js
window.defaults = {
  handle: 'your_handle',
  leetcodeHandle: 'your_leetcode_username',
  goals: [2, 2, 1], // Easy, Medium, Hard
  limits: [800, 1100, 1500], // Minimum ratings
  timezone: 'local' // or 'Asia/Kolkata'
}
```

Import your fork into Vercel, select **Other** as the framework, set **Root Directory** to `dist`, leave the build command empty and deploy. Static-only hosts support Codeforces. LeetCode requires the included API function. Test new defaults in a fresh browser profile because saved preferences take priority.

## License

[MIT](LICENSE)
