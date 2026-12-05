/**
 * Shows or hides a preview empty state. The message is "Title — details";
 * pass a falsy message to hide it.
 */
export function setEmptyState(root, message) {
  if (!message) {
    root.classList.remove("show");
    return;
  }
  const [title, ...rest] = message.split(" — ");
  root.querySelector(".empty-title").textContent = title;
  root.querySelector(".empty-sub").textContent = rest.join(" — ");
  root.classList.add("show");
}
