console.log('content script is running...')

/* 
Listen for message
if enable is true:
fetch ESPN API
loop through events
build ticker HTML
inject ticker into page
setInterval to refresh every 30 seconds

if enable is false:
remove ticker from page
clear the interval
*/

// Tracks the auto-refresh interval so we can clear it when disabled
let intervalId = null

// MESSAGE LISTENER
// Listens for messages from the popup.js
// Enables or disbales the ticker based on message
chrome.runtime.onMessage.addListener(async (message) => { // Creates callback as asyc
  if (message.enable === true) {
    clearInterval(intervalId) // clear any exsisting interval before starting a new one
    buildTicker() // build immediatly on enable
    intervalId = setInterval(buildTicker, 60000) // then refresh every 60 seconds (keep progress of games updated)
  }

  if (message.enable === false) {
    const ticker = document.getElementById('sideline-ticker') // finds the ticker element on the page by its ID
    if(ticker) ticker.remove() // remove ticker from page
      clearInterval(intervalId) // stop auto refresh
  }
})

// POPULATE SCORES
// Fetches live NBA data from ESPN's unofficial API
// Builds a span element for each game and appends it to the scrollContent
// Called by builderTicker on first load and every 60s on refresh
// Accepts scrollContent as a parameter so it can be called in both contexts
async function populateScores(scrollContent) {
  // Fetch todays NBA scoreboard from ESPN
  // Two awaits needed - one for the network request, one to parse the response into a JS object
  const response = await fetch('https://site.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard')
  const data = await response.json()
  const events = data.events // array of todays games

  // Loop through every game and create a span element for each one
  for (let i = 0; i < events.length; i++) {
    // span is an inline element - keeps all games on one horizontal line inside scrollContent
    const game = document.createElement('span')

    // Convert UTC date from API to readbale local time for scheduled games
    // ESPN returns dates like '2026-02-28T20:30Z' - not human readable
    // new Date() converts it to a JS Date object
    // toLocalTimeString() converts it to '7:30 PM' based on users timezone
    const tipoff = new Date(events[i].date)
    const tipOffTime = tipoff.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })

    if (events[i].status.type.description === 'Scheduled') {
      // Game hasnt started - show matchup and tipoff time, no scores yet
      game.textContent = `${events[i].shortName} • ${tipOffTime} | `
    } else if (events[i].status.type.description === 'Halftime') {
      // Game is at halftime - show matchup + scores + Halftime label
      game.textContent = `${events[i].shortName} • ${events[i].competitions[0].competitors[0].score} • ${events[i].competitions[0].competitors[1].score} • Halftime | `
    } else if (events[i].status.type.description === 'In Progress') {
      // Game is live - show matchup + scores + current quarter + game clock
      game.textContent = `${events[i].shortName} • ${events[i].competitions[0].competitors[0].score} • ${events[i].competitions[0].competitors[1].score} • Q${events[i].status.period} ${events[i].status.displayClock} | `
    } else {
      // Game is Final - show matchup + final scores + Final label
      game.textContent = `${events[i].shortName} • ${events[i].competitions[0].competitors[0].score} • ${events[i].competitions[0].competitors[1].score} • ${events[i].status.type.description} | `
    }

    // Append each game span to scrollContent
    // By end of loop all games sit in one horizontal line ready to scroll
    scrollContent.appendChild(game)
  }
}

// BUILD TICKER
// Fetches NBA data from ESPN API
// Builds and injects the score ticker into the page
// Called on enable and every 30 seconds after
async function buildTicker() {
  const existing = document.getElementById('sideline-ticker')
  if (existing) {
    // ticker exsists - just update scores, fixes flash regenerate
    const scrollContent = document.getElementById('sideline-scroll-content')
    scrollContent.innerHTML = ''
    await populateScores(scrollContent)
    return // stop here
  }

  // CREATE ELEMENTS
  const ticker = document.createElement('div') // the outer wrapper bar fixed to the bootom of the screen
  ticker.id = 'sideline-ticker' 

  const label = document.createElement('div') // the 'NBA' badge on the left
  const scrollContainer = document.createElement('div') // clips the scrolling content so it stays inside the ticker
  const scrollContent = document.createElement('div') // the actual moving element that contains all the game scores
  scrollContent.id = 'sideline-scroll-content'
  const style = document.createElement('style') // a style tag to inject the CSS animation into the page

  //TICKER STYLES
  // These four lines together are what make the ticker 'float' at the bottom of every page
  ticker.style.position = 'fixed' // Removes the element from the normal page flow
  ticker.style.bottom = '0' // Pins it to teh very bottom edge of the screen
  ticker.style.left = '0' // Pins it to the left edge
  ticker.style.width = '100%' // Stretches it across the full width of the screen
  // Basic visual styling - dark background, white text, some breathing room with padding, clean readable font
  ticker.style.backgroundColor = '#1a1a1a'
  ticker.style.color = 'white'
  ticker.style.padding = '8px 0'
  ticker.style.fontFamily = 'Arial, sans-serif'
  ticker.style.fontSize = '13px'
  // zIndex - Important - Every webpage has elements layered on top of each other  - zIndex controls the stacking order
  // By setting it to 99999 youre telling the browser 'put this on top of literally everything on the page'
  // Without this the ticker might hide behind other elements on certain websites
  ticker.style.zIndex = '99999'
  ticker.style.overflow = 'hidden' // Clips anything that goes outisde the ticker's boundaries - Essential for scrolling effect - without words woud spill outside bar
  ticker.style.display = 'flex' // Makes the ticker a flex container so the label and scroll area sit side by side horizontally
  ticker.style.alignItems = 'center' // Vertically centers everything inside the ticker

  // NBA LABEL STYLING
  label.textContent = '🏀 NBA' // Sets the actual text content of the element
  label.style.backgroundColor = '#1d428a' // NBA blue background to make it stand out from sticker
  label.style.color = 'white' // White text color
  label.style.padding = '0 12px' // The 0 means no top/bottom padding, 12px on the left and right gives it breathing room
  label.style.fontWeight = 'bold' // Bold text
  label.style.whiteSpace = 'nowrap' // Prevents the label from wrapping onto a second line if the screen is narrow
  label.style.fontSize = '12px' // Size of text
  label.style.height = '100%' // Makes the label fill the full height of the ticker so the blue background stretches top to bottom
  // Vertically center the text inside the label
  label.style.display = 'flex' 
  label.style.alignItems = 'center'

  // SCROLL CONTAINER STYLING
  // This is key to the scrollign effect
  // The scrollContent moves left but anything outside this containers boundaries gets hidden
  // So you only see the part of the text thats currently inside the container
  scrollContainer.style.overflow = 'hidden' 
  // Tells this element to take up all remaining space after the label
  // So the label takes its natural width and scrollContainer fills everything else
  scrollContainer.style.flex = '1'

  // SCROLL CONTENT STYLING
  scrollContent.style.display = 'inline-block' // Makes the element only as wide as its content, which is important for animantion to work correctly
  scrollContent.style.whiteSpace = 'nowrap' // Keeps all the game scores on one single line so they scroll horizontally instead of wrapping
  scrollContent.style.animation = 'sideline-scroll 60s linear infinite' // Applies the CSS animation
  // - sideline-scroll - the name of the keyframe animation defined below
  // - 60s - takes 60 seconds to complete one full scroll across
  // - linear - moves at  constant speed no easing
  // - infinite - loops forever

  // CSS ANIMATION 
  // This is injecting a CSS animation directly into the page
  // Moves content from right side of screen to left continously
  style.textContent = `
  @keyframes sideline-scroll {
    0% { transform: translateX(100%); }
    100% { transform: translateX(-100%); }
  }`
  // - style.textContent - created a <style> element earlies, now filling it with actual CSS
  // - @keyframes sideline-scroll - defines the names animation called
  // - sideline-scroll - this is the name referenced in scrollContent.style.animation
  // - 0% { transform: translateX(100%) } - at the start of the animation, the content starts 100% to the RIGHT of its container - meaning completly off the screen
  // - 100% { transform: translateX(-100%) } - at the end, its moved 100% to the LEFT - completly off teh screen to the left

  // Together these two keyframes create the effect of text sliding in from the right and disappearing to the left continuously

  // INJECT INTO PAGE
  /*
  This is the DOM assembly - connecting all the pieces together and injecting them into the page
  Order matters here, think of it like building with lego
   - document.head.appendChild(style) - injects the CSS animation into the pages head so the browser knows about it
   - document.body.appendChild(ticker) - adds the ticker bar to the page
   - ticker.appendChild(label) - puts the NBA label inside the ticker
   - ticker.appendChild(scrollContainer) - puts the scroll container inside the ticker, next to the label
   - scrollCotainer.appendChild(scrollContent) - put the scroll content inside the container

   Final Structure:
   ticker
    - label (NBA)
    - scrollContainer
      - scrollContent(all the game scores scroll in here)
  */
  document.head.appendChild(style)
  document.body.appendChild(ticker)
  ticker.appendChild(label)
  ticker.appendChild(scrollContainer)
  scrollContainer.appendChild(scrollContent)
  
  // Handles creating of displayes scores
  await populateScores(scrollContent)
}

