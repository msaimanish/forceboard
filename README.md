# Forceboard

[Open Forceboard](https://forceboard.vercel.app) to track your Codeforces solves, streak and daily practice goals. No sign-in, API key or installation required.

## Use your own profile

1. Open **Settings** at the top of the dashboard.
2. Replace `msaimanish` with your public Codeforces handle, without the @ or profile URL.
3. Choose your Easy, Medium and Hard targets. Set a category to zero to skip it. Keep at least one target above zero.
4. Choose **Device time** for your local calendar or **India time** for IST, then select **Save changes**.

Forceboard checks the handle with Codeforces before switching. If the request fails, check the spelling and retry after a few seconds. Use the refresh button to fetch new submissions.

## Read your progress

- **Solve activity** counts each problem once, on the date of its first accepted submission. Select a green square to see that day's problems, times, links and available ratings. The current streak can end yesterday while today is still in progress.
- **Practice list** uses manual + and − counters for each date. The default split is 3 Easy, 5 Medium and 2 Hard. Codeforces submissions and Todoist tasks do not change these counters.
- **Settings** remembers goals and time zone per handle. Changing the time zone regroups submissions. Manual counts stay on their original dates.

The selected handle, preferences, counters and last successful profile snapshot live in browser storage. Other visitors cannot change your settings. Use the same browser and site address to keep your history. Clearing site data removes local progress. Codeforces data can be fetched again.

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
