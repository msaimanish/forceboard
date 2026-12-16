# Forceboard

[Open Forceboard](https://forceboard.vercel.app) to track your Codeforces solves, streak and daily practice goals. No sign-in, API key or installation required.

## Use your own profile

1. Open **Settings** at the top of the dashboard.
2. Replace `msaimanish` with your public Codeforces handle, without the @ or profile URL.
3. Choose your Easy, Medium and Hard targets. Set a category to zero to skip it. Keep at least one target above zero.
4. Choose **Device time** for your local calendar or **India time** for IST, then select **Save changes**.

Forceboard checks the handle with Codeforces before switching. If the request fails, check the spelling and retry after a few seconds. By default, the visible dashboard checks for updates about once a minute. Use the refresh button for an immediate sync.

## Explore the dashboard

- **Profile** shows your public Codeforces photo and falls back to initials if unavailable.
- **Graph traversal** lets you drag to rotate a 3D graph and select a starting node. Choose breadth-first search (BFS) or depth-first search (DFS), then run, pause or step through the visit order. With the graph focused, arrow keys rotate it and keys 1–9 choose the starting node.
- **Problems** searches your first accepted solves by ID, name or tag. Combine a difficulty and topic filter, then export the matching rows as CSV.
- **Settings** can hide the graph, set the default chart range, or choose manual refresh or a 1, 5 or 15 minute interval. These display preferences apply across profiles in this browser.

## Read your progress

- **Solve activity** counts each problem once, on the date of its first accepted submission. Hover or focus a square for its total. Select it to see that day's problems, times, links and available ratings. The current streak can end yesterday while today is still in progress.
- **Practice list** follows the selected heatmap cell, date picker or expanded daily log entry. Each sync recalculates progress from accepted solves. Totals keep increasing past 10. **Goal reached** appears when every category meets or exceeds its target. The bar shows progress toward that mix, so extra Easy solves cannot replace missing Hard solves.
- **Weekly activity** shows the selected Monday–Sunday week. Hover a bar for the difficulty breakdown or select a day to update both panels. A gold dot on the heatmap marks days that meet all current goals.
- **Settings** remembers goals and time zone per handle. Changing the time zone regroups both views.

| Goal | Daily target | Problem rating |
| --- | ---: | --- |
| Easy | 3 | 800 ≤ R < 1100 |
| Medium | 5 | 1100 ≤ R < 1500 |
| Hard | 2 | R ≥ 1500 |

Unrated problems and ratings below 800 count toward daily totals only. A newly assigned rating can change practice progress on the next sync.

The selected handle, preferences and last successful profile snapshot live in browser storage. Clearing site data resets preferences. Solve history and practice counts are rebuilt from Codeforces.

## Run locally

Clone the repository and serve the static files with Python 3.

```sh
git clone https://github.com/msaimanish/forceboard.git
cd forceboard
python3 -m http.server 8080 --directory dist
```

Open [localhost:8080](http://localhost:8080). No build step or dependencies are required.

## Deploy your own copy

Fork the repository, then edit [dist/config.js](dist/config.js) to choose the defaults for new visitors. For example, to start with a five-problem goal in local time, replace the handle below with yours.

```js
window.defaults = {
  handle: 'your_handle',
  goals: [2, 2, 1], // Easy, Medium, Hard
  timezone: 'local' // or 'Asia/Kolkata'
}
```

Import your fork into Vercel, select **Other** as the framework, set **Root Directory** to `dist`, leave the build command empty and deploy. Any static host can serve the same directory. Test new defaults in a fresh browser profile because saved preferences take priority.

## License

[MIT](LICENSE)
