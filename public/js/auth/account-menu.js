import { supabase } from "./supabase-client.js";
import { getSession, isSessionLoading, isSignedIn } from "./session.js";
import { applyAuthModeConfig } from "./auth-modal.js";
import { showDocumentsNotice } from "../documents/notice.js";

const accountSkeleton = document.getElementById("accountSkeleton");
const signinTrigger = document.getElementById("signinTrigger");
const accountControl = document.getElementById("accountControl");
const accountTrigger = document.getElementById("accountTrigger");
const accountMenu = document.getElementById("accountMenu");
const accountMenuEmail = document.getElementById("accountMenuEmail");
const accountAvatar = document.getElementById("accountAvatar");
const signOutBtn = document.getElementById("accountSignOut");

function openAccountMenu() {
  const rect = accountTrigger.getBoundingClientRect();
  accountMenu.style.top = `${rect.bottom + 6}px`;
  accountMenu.style.right = `${window.innerWidth - rect.right}px`;
  accountMenu.hidden = false;
  accountControl.classList.add("open");
  accountTrigger.setAttribute("aria-expanded", "true");
}

export function closeAccountMenu() {
  accountMenu.hidden = true;
  accountControl.classList.remove("open");
  accountTrigger.setAttribute("aria-expanded", "false");
}

/** Shows the header state for the current session. */
export function renderAccountUI() {
  const loading = isSessionLoading();
  const signedIn = isSignedIn();
  accountSkeleton.hidden = !loading;
  signinTrigger.hidden = loading || signedIn;
  accountControl.hidden = loading || !signedIn;
  if (signedIn) {
    const label = getSession().user.email || "";
    accountAvatar.textContent = label[0] ? label[0].toUpperCase() : "?";
    accountAvatar.title = label;
    accountMenuEmail.textContent = label;
  } else if (!loading) {
    closeAccountMenu();
    applyAuthModeConfig();
  }
}

export function initAccountMenu() {
  accountTrigger.addEventListener("click", (e) => {
    e.stopPropagation();
    accountMenu.hidden ? openAccountMenu() : closeAccountMenu();
  });
  document.addEventListener("click", (e) => {
    if (!accountControl.contains(e.target) && !accountMenu.contains(e.target))
      closeAccountMenu();
  });
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !accountMenu.hidden) closeAccountMenu();
  });

  signOutBtn.addEventListener("click", async () => {
    closeAccountMenu();
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
    } catch (err) {
      console.error(err);
      showDocumentsNotice("Couldn't sign out. Try again.");
    }
  });
}
