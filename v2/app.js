/* PriviWish v2 foundation
 * Supabase URL and publishable key are intended for browser use.
 * Keep database passwords and secret/service_role keys out of this file.
 */
const SUPABASE_URL = "https://vrjpculhkowdxxiylzfe.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_MUUBHn2e_n-zFdoZZWIR7g_dbFYDREg";
const supabaseReady = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY && window.supabase);
const db = supabaseReady ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

const $ = (id) => document.getElementById(id);
let selectedTheme = "blush";
let authMode = "signin";
let currentUser = null;

const themeClasses = ["theme-blush", "theme-sunset", "theme-midnight", "theme-garden"];
const themeNames = { blush: "Blush", sunset: "Sunset", midnight: "Midnight", garden: "Garden" };

function updatePreview() {
  const title = $("wish-title").value.trim() || "A little reminder…";
  const message = $("wish-message").value.trim() || "Write something from your heart and watch it come to life here.";
  $("preview-title").textContent = title;
  $("preview-message").textContent = message;
  $("wish-preview").classList.remove(...themeClasses);
  $("wish-preview").classList.add("theme-" + selectedTheme);
  $("char-count").textContent = $("wish-message").value.length + " / 3000";
}
$("wish-title").addEventListener("input", updatePreview);
$("wish-message").addEventListener("input", updatePreview);
document.querySelectorAll(".theme-option").forEach((button) => {
  button.addEventListener("click", () => {
    selectedTheme = button.dataset.theme;
    document.querySelectorAll(".theme-option").forEach((b) => b.classList.toggle("active", b === button));
    updatePreview();
  });
});

function openAuth(mode = "signin") {
  authMode = mode;
  $("auth-heading").textContent = mode === "signin" ? "Welcome back." : "Make a little home.";
  $("auth-submit").textContent = mode === "signin" ? "Sign in" : "Create account";
  $("switch-auth").textContent = mode === "signin" ? "New here? Create an account" : "Already have an account? Sign in";
  $("auth-status").textContent = "";
  $("auth-dialog").showModal();
}
$("open-auth").addEventListener("click", () => openAuth());
$("switch-auth").addEventListener("click", () => openAuth(authMode === "signin" ? "signup" : "signin"));

$("auth-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!db) {
    $("auth-status").textContent = "Auth isn't connected yet. Check the Supabase project URL and publishable key in app.js, then try again.";
    return;
  }
  const email = $("auth-email").value.trim();
  const password = $("auth-password").value;
  $("auth-submit").disabled = true;
  $("auth-status").textContent = "One moment…";
  try {
    const result = authMode === "signin"
      ? await db.auth.signInWithPassword({ email, password })
      : await db.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin + window.location.pathname } });
    if (result.error) throw result.error;
    $("auth-status").textContent = authMode === "signup"
      ? "Check your email to confirm your account. After you click the link, PriviWish will sign you in automatically if the verification session is returned."
      : "You're signed in. Your wishes will be saved to your account.";
    if (authMode === "signin") {
      currentUser = result.data.user;
      $("open-auth").textContent = "Signed in";
      $("form-status").textContent = "Signed in. Create a wish to save it to your account.";
      setTimeout(() => $("auth-dialog").close(), 900);
    }
  } catch (error) {
    $("auth-status").textContent = error.message || "Couldn't sign in. Please try again.";
  } finally {
    $("auth-submit").disabled = false;
  }
});

$("save-wish").addEventListener("click", async () => {
  const message = $("wish-message").value.trim();
  if (!message) {
    $("form-status").textContent = "Add a little message first. The blank page is waiting on you. ♡";
    $("wish-message").focus();
    return;
  }
  if (!currentUser || !db) {
    $("form-status").textContent = "Sign in first to save your wish. Database connection is the next setup step.";
    openAuth();
    return;
  }
  $("save-wish").disabled = true;
  $("form-status").textContent = "Saving your wish…";
  try {
    const { data, error } = await db.from("wishes").insert({
      owner_id: currentUser.id,
      title: $("wish-title").value.trim() || "A little reminder…",
      message,
      theme: selectedTheme,
      status: "draft"
    }).select("id").single();
    if (error) throw error;
    $("form-status").textContent = "Saved! Wish ID: " + data.id + ". Sharing and QR codes are coming in the next step.";
  } catch (error) {
    $("form-status").textContent = error.message || "Couldn't save this wish. Check your Supabase setup.";
  } finally {
    $("save-wish").disabled = false;
  }
});

async function restoreSession() {
  if (!db) {
    $("form-status").textContent = "Preview mode — connect Supabase to enable accounts and saved wishes.";
    return;
  }

  // Listen first so we don't miss the SIGNED_IN event while Supabase
  // processes the email-verification callback from the URL.
  db.auth.onAuthStateChange((event, session) => {
    currentUser = session?.user || null;
    $("open-auth").textContent = currentUser ? "My account" : "Sign in";
    if (event === "SIGNED_IN" && currentUser) {
      $("form-status").textContent = "You're signed in! Your wishes will be saved to your account. ♡";
      if ($("auth-dialog").open) $("auth-dialog").close();
    }
  });

  // Supabase JS v2 detects and stores a returned auth session from the URL.
  const { data, error } = await db.auth.getSession();
  if (error) {
    $("form-status").textContent = "Couldn't restore your session: " + error.message;
    return;
  }
  currentUser = data.session?.user || null;
  if (currentUser) {
    $("open-auth").textContent = "My account";
    $("form-status").textContent = "You're signed in. Your wishes will be saved to your account. ♡";
  } else if (window.location.hash.includes("error")) {
    $("form-status").textContent = "Verification callback returned an error. Please request a fresh verification email.";
  }
}
updatePreview();
restoreSession();
