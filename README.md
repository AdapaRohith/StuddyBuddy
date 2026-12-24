# StudyBuddy

Plan study sessions, track focus time, share resources and work with study groups. Plain HTML, CSS and JavaScript with a small Node server. No build step.

## Run it

Needs Node.js 16 or newer.

```bash
npm start
```

There is nothing to install. Your browser opens at http://localhost:4321, or the next free port if that one is taken. Keep the terminal open while you use the site.

You can also open `index.html` directly, or put the folder on any static host.

## What's inside

| Screen | Features |
| --- | --- |
| Today | Study timer, 25 minute Pomodoro, 15 minute break, today's schedule on a 24 hour line, tasks, goals, live updates, quick stats, notes, calculator, flashcards, daily quote |
| Groups | Search and filter, create, join with an access code, members, shared files, messages, admin controls, share, report, leave |
| Library | Upload with category check, tags, download, video playback, drag and drop |
| Calendar | Month and week views, filters, two-step session form, repeats, reminders, weekly goals |
| Insights | Weekly chart, subject breakdown, focus score, detailed report, JSON export |
| Profile | Photo and bio, stats, 12 achievements, settings, export, clear and reset |

## How it stores data

The app starts empty. Everything you add stays in the browser: `localStorage` for tasks, sessions, groups and profile, IndexedDB for uploaded files. There is no database or account server yet, so groups are visible only in your own browser.

These parts are simulated:

- Sign in and sign up accept any details. Passwords are never stored.
- Video and audio calls show the interface only.

## Files

```
index.html         page shell
css/style.css      all styles
js/core.js         storage, dialogs, messages, icons
js/turn.js         page turn between screens
js/flip.js         flip clock timer
js/tracker.js      tasks, timer, statistics
js/today.js        js/groups.js    js/library.js
js/calendar.js     js/insights.js  js/profile.js
js/app.js          routing and page transitions
js/data.js         one-time clean start
server.js          static server
```

Animations are reduced automatically when the system asks for less motion.

## License

MIT
