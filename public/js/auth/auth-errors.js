/** User-facing text for a Supabase auth error. */
export function mapAuthError(err) {
  const msg = (err && err.message) || "";
  const m = msg.toLowerCase();
  if (m.includes("invalid login credentials"))
    return "Incorrect email or password.";
  if (m.includes("user already registered") || m.includes("already registered"))
    return "An account with that email already exists.";
  if (m.includes("email not confirmed"))
    return "Please confirm your email before signing in.";
  if (m.includes("password should be at least") || m.includes("at least 6"))
    return "Password must be at least 6 characters.";
  if (m.includes("rate limit") || m.includes("too many"))
    return "Too many attempts. Try again in a moment.";
  if (m.includes("failed to fetch") || m.includes("network"))
    return "Network error — check your connection and try again.";
  if (m.includes("valid email")) return "Enter a valid email address.";
  return "Something went wrong. Please try again.";
}
