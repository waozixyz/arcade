// The Love canvas is attached after the browser downloads the ZX image.
// Fit the first frame to the viewport and accept keyboard input immediately.
function attachLauncher() {
  const canvas = document.getElementById("ziran-love-canvas");
  if (canvas) {
    observer.disconnect();
    canvas.setAttribute("aria-label", "Arcade");
    window.dispatchEvent(new Event("resize"));
    if (document.activeElement === document.body) {
      canvas.focus({ preventScroll: true });
    }
  }
}

const observer = new MutationObserver(attachLauncher);
observer.observe(document.body, { childList: true });
attachLauncher();
