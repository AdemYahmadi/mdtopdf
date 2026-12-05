/**
 * Closes a modal overlay (shown with the "show" class) on Escape or on a
 * click on the backdrop outside its card.
 */
export function closeOnDismiss(overlay, close) {
  overlay.addEventListener("mousedown", (e) => {
    if (e.target === overlay) close();
  });
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && overlay.classList.contains("show")) close();
  });
}
