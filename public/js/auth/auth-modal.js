import { supabase } from "./supabase-client.js";
import { mapAuthError } from "./auth-errors.js";
import { closeOnDismiss } from "../shared/dialog.js";

const authOverlay = document.getElementById("authOverlay");
const authCardClose = document.getElementById("authCardClose");
const authHead = document.getElementById("authHead");
const authSub = document.getElementById("authSub");
const authOauth = document.getElementById("authOauth");
const authDivider = document.getElementById("authDivider");
const oauthGithubBtn = document.getElementById("oauthGithubBtn");
const oauthGoogleBtn = document.getElementById("oauthGoogleBtn");
const loginForm = document.getElementById("accountLoginForm");
const emailField = document.getElementById("emailField");
const emailInput = document.getElementById("accountEmail");
const passwordField = document.getElementById("passwordField");
const passwordInput = document.getElementById("accountPassword");
const accountForgotBtn = document.getElementById("accountForgotBtn");
const accountSubmitBtn = document.getElementById("accountSubmitBtn");
const accountToggleBtn = document.getElementById("accountToggleBtn");
const accountHint = document.getElementById("accountHint");
const signinTrigger = document.getElementById("signinTrigger");

let authMode = "signin";
let afterSignIn = null;

const AUTH_MODE = {
  signin: {
    head: "Sign in",
    sub: "Save your documents to the cloud.",
    submit: "Sign in",
    loading: "Signing in…",
    showEmail: true,
    showPassword: true,
    showForgot: true,
    showOauth: true,
    toggle: "Don't have an account? Create one",
    toggleTarget: "signup",
  },
  signup: {
    head: "Create account",
    sub: "Save your documents to the cloud.",
    submit: "Create account",
    loading: "Creating account…",
    showEmail: true,
    showPassword: true,
    showForgot: false,
    showOauth: true,
    toggle: "Already have an account? Sign in",
    toggleTarget: "signin",
  },
  reset: {
    head: "Reset password",
    sub: "We'll email you a link to reset your password.",
    submit: "Send reset link",
    loading: "Sending…",
    showEmail: true,
    showPassword: false,
    showForgot: false,
    showOauth: false,
    toggle: "Back to sign in",
    toggleTarget: "signin",
  },
  recovery: {
    head: "Set a new password",
    sub: "Choose a new password to finish resetting your account.",
    submit: "Set new password",
    loading: "Updating…",
    showEmail: false,
    showPassword: true,
    showForgot: false,
    showOauth: false,
    toggle: null,
    toggleTarget: null,
  },
};

function setHint(text, kind) {
  accountHint.textContent = text;
  accountHint.className = "auth-hint" + (kind ? " " + kind : "");
}

const returnUrl = () => window.location.origin + window.location.pathname;

export function applyAuthModeConfig() {
  const cfg = AUTH_MODE[authMode];
  authHead.textContent = cfg.head;
  authSub.textContent = cfg.sub;
  authOauth.hidden = !cfg.showOauth;
  authDivider.hidden = !cfg.showOauth;
  emailField.hidden = !cfg.showEmail;
  emailInput.required = cfg.showEmail;
  passwordField.hidden = !cfg.showPassword;
  passwordInput.required = cfg.showPassword;
  passwordInput.placeholder =
    authMode === "recovery" ? "New password" : "••••••••";
  accountForgotBtn.hidden = !cfg.showForgot;
  accountSubmitBtn.textContent = cfg.submit;
  accountToggleBtn.hidden = !cfg.toggle;
  if (cfg.toggle) accountToggleBtn.textContent = cfg.toggle;
  setHint("");
}

export function setAuthMode(mode) {
  authMode = mode;
  applyAuthModeConfig();
}

function setSubmitLoading(loading) {
  const cfg = AUTH_MODE[authMode];
  accountSubmitBtn.disabled = loading;
  accountSubmitBtn.innerHTML = loading
    ? '<span class="spinner"></span>' + cfg.loading
    : cfg.submit;
  emailInput.disabled = loading;
  passwordInput.disabled = loading;
}

/** Opens the modal; afterSignIn runs if the user signs in from it. */
export function openAuthModal(mode, options = {}) {
  if (options.afterSignIn) afterSignIn = options.afterSignIn;
  if (mode) setAuthMode(mode);
  authOverlay.classList.add("show");
  setTimeout(() => emailInput.focus(), 0);
}

function closeAuthModal() {
  if (authMode === "recovery") return;
  authOverlay.classList.remove("show");
  afterSignIn = null;
}

/** Called once a sign-in completes: hides the modal, runs afterSignIn. */
export function completeSignIn() {
  authOverlay.classList.remove("show");
  const action = afterSignIn;
  afterSignIn = null;
  if (action) action();
}

async function signInWithOAuth(provider) {
  oauthGithubBtn.disabled = true;
  oauthGoogleBtn.disabled = true;
  setHint("");
  try {
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: returnUrl(),
      },
    });
    if (error) throw error;
  } catch (err) {
    setHint(mapAuthError(err), "error");
    oauthGithubBtn.disabled = false;
    oauthGoogleBtn.disabled = false;
  }
}

export function initAuthModal() {
  signinTrigger.addEventListener("click", () => openAuthModal("signin"));
  authCardClose.addEventListener("click", closeAuthModal);
  closeOnDismiss(authOverlay, closeAuthModal);

  accountForgotBtn.addEventListener("click", () => setAuthMode("reset"));
  accountToggleBtn.addEventListener("click", () => {
    const target = AUTH_MODE[authMode].toggleTarget;
    if (target) setAuthMode(target);
  });

  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    setSubmitLoading(true);
    setHint("");
    try {
      if (authMode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({
          email: emailInput.value.trim(),
          password: passwordInput.value,
        });
        if (error) throw error;
      } else if (authMode === "signup") {
        const { error } = await supabase.auth.signUp({
          email: emailInput.value.trim(),
          password: passwordInput.value,
        });
        if (error) throw error;
        setHint("Check your email to confirm your account.", "success");
      } else if (authMode === "reset") {
        const { error } = await supabase.auth.resetPasswordForEmail(
          emailInput.value.trim(),
          { redirectTo: returnUrl() },
        );
        if (error) throw error;
        setHint("Check your email for a reset link.", "success");
      } else if (authMode === "recovery") {
        const { error } = await supabase.auth.updateUser({
          password: passwordInput.value,
        });
        if (error) throw error;
        setAuthMode("signin");
        setHint("Password updated.", "success");
      }
    } catch (err) {
      setHint(mapAuthError(err), "error");
    } finally {
      setSubmitLoading(false);
    }
  });

  oauthGithubBtn.addEventListener("click", () => signInWithOAuth("github"));
  oauthGoogleBtn.addEventListener("click", () => signInWithOAuth("google"));
}
