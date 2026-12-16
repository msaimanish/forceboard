# Forceboard

A static Codeforces practice dashboard for msaimanish. Run `python3 -m http.server 8080 --directory dist` and open http://localhost:8080. No build or API key is required.

The dashboard fetches user.info and user.status on load and refresh. The first OK verdict for each contest ID and index counts once, using India time. Select a heatmap square to inspect that day. Streaks include yesterday if today is still open.

The dated practice counters are manual. Easy, Medium and Hard have daily goals of 3, 5 and 2. Counts, theme and the last successful sync stay in browser storage. Clearing site data removes them. There is no Todoist connection.

To customize the profile, replace msaimanish in the profile link, displayed name and API calls. Start with an empty seed and clear the browser cache for the previous profile.
