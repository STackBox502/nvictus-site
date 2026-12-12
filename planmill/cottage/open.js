// Start on the interactive view, retaining every original view and its context action.
document.querySelector('button[data-view="exterior"]').click()
parent.postMessage('cottage-open', location.origin)
// A fullscreen request can finish after Escape, especially inside an iframe.
document.addEventListener("fullscreenchange", () => {
  if (document.fullscreenElement && !document.body.classList.contains("present")) {
    document.exitFullscreen().catch(() => {})
  }
})

