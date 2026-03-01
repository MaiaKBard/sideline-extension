console.log("pop up is running...") // - sanity check to make sure its actually running

// Query specific tab user is on
// Listen for click on button
// Send a message to content - id(for page targeting) and an object with enabled true

// Declare a variable - its tracking whether the ticker is currently on or off.
// Starts at false because when you first open the popup nothing is enabled yet.
// Lives outide the function so it doesnt reset everytime the function runs.
let sidelineActive = false 

// An async function because everything inside needs to wait for Chrome API's to respond.
// We named it getTabSendMsg becasue thats exactly what it does - gets the tab and sends a message!
async function getTabSendMsg() {
  // Just an options object we pass to Chrome - saying 'find me the tab that is currently active in the current window'
  const queryOptions = {active: true, currentWindow: true}

  // Asking Chrome 'which tab is the user on?' 
  // The await pauses here until Chrome responds
  // The [tab] destructures the first item out of the array Chrome returns
  const [tab] = await chrome.tabs.query(queryOptions)

  // Pulling the ID off the tab object
  // This is the specific number Chrome uses to identify the current tab - you it to know where to send your message
  let tabId = tab.id

  // Grabbing the button from the popup.html
  // Remember document here refers to the popup's HTML, not the webpage
  const btn = document.querySelector("button")
 
  // Three things happening on the click!
    // - sidelineActive = !sidelineActive - flips the state. If it was false it becomes true, if it was true it becomes false
    // - chrome.tabs.sendMessage - sends a message to the current tab 
    // - { enable: sidelineActive } - the message itslef, just an object with the current state
      // So it sends either { enable:  true } or { enable: false}
  btn.addEventListener('click', () => {
    sidelineActive = !sidelineActive
    chrome.tabs.sendMessage(tabId, {enable: sidelineActive})
    
  })
}

// Actually calls the function! Without this line the function is defined but never ran
getTabSendMsg()