import { supabase } from "./supabase-client.js";

let session = null;
let sessionLoading = true;

export function getSession() {
  return session;
}

export function isSessionLoading() {
  return sessionLoading;
}

export function isSignedIn() {
  return !!session && !sessionLoading;
}

/**
 * Starts tracking the session:
 * - onLoaded() once the stored session is known
 * - onRecovery() when the user arrives from a password reset link
 * - onChanged({ signedIn, signedOut }) on every other auth event; the flags
 *   mark a transition between signed out and signed in
 */
export function watchSession({ onLoaded, onRecovery, onChanged }) {
  supabase.auth.onAuthStateChange((event, sess) => {
    if (event === "PASSWORD_RECOVERY") {
      session = sess;
      sessionLoading = false;
      onRecovery();
      return;
    }
    const wasSignedIn = !!session;
    session = sess;
    sessionLoading = false;
    onChanged({
      signedIn: !!session && !wasSignedIn,
      signedOut: !session && wasSignedIn,
    });
  });

  supabase.auth.getSession().then(({ data }) => {
    session = data.session;
    sessionLoading = false;
    onLoaded();
  });
}
