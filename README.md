# Sideline - NBA Score Ticker Chrome Extension
## What is this
A Chrome extension that injects a live NBA score ticker into every webpage I visit using the ESPN unofficial API.
Status

- [x] Project setup
- [x] Manifest
- [x] Popup
- [x] Content script / ticker UI
- [x] ESPN API fetch
- [x] Display scores
- [x] Auto refresh
- [x] Toggle on/off
- [x] Tipoff time for scheduled games
- [x] Quarter and game clock for live games
- [x] Halftime display
- [x] No flash on refresh

## ESPN API
https://site.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard
Data lives at: data.events - each event has competitions[0].competitors[0 & 1] → .team.location and .score
## Notes
add as I go...

- sidelineActive lives outside the async function so it persists between clicks
- chrome.tabs.query is async - always await it before using tab.id
- document in popup.js refers to popup.html not the webpage

- setInterval keeps running even after disable — always clearInterval before setting a new one
- ESPN API returns dates in UTC format — use new Date() and toLocaleTimeString() to convert to readable local time
- await is needed twice for fetch — once for the network request, once for .json()
- Making the listener callback itself async (async (message) =>) is cleaner than making an inner async function
- Content scripts can't run on chrome:// pages — always test on real websites
- Reload extension AND refresh page after any changes

- To avoid flash on refresh — check if ticker exists first, if yes just clear innerHTML and repopulate, if no build from scratch
- populateScores is a separate function so it can be called both on first build and on refresh without duplicating code
- scrollContent needs an ID so it can be found by getElementById on refresh cycles

## Known Limitations
- NBA only for now — could extend to NFL, NHL, MLB by changing ESPN endpoint
- Free unofficial ESPN API may lag a few minutes behind real time
- State doesnt persist across tabs without chrome.storage
- Extension must be reloaded and page refreshed during development after changes

## Stretch Features
- Multi-sport support with sport selector in popup
- chrome.storage to persist state across tabs
- Winning team highlighted in different color
- Scroll speed control in popup
- Draggable ticker position