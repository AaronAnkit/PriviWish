/* PriviWish v2 — shared behavior across home and creator pages. */
const SUPABASE_URL = "https://vrjpculhkowdxxiylzfe.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_MUUBHn2e_n-zFdoZZWIR7g_dbFYDREg";
const db = window.supabase ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;
const $ = (id) => document.getElementById(id);
const themes = ["blush", "sunset", "midnight", "garden"];
const themeClasses = themes.map((t) => "theme-" + t);
let selectedTheme = "blush";
let authMode = "signin";
let currentUser = null;

function updatePreview() {
  const title = $("wish-title"), message = $("wish-message"), preview = $("wish-preview");
  if (!title || !message || !preview) return;
  $("preview-title").textContent = title.value.trim() || "A little reminder…";
  $("preview-message").textContent = message.value.trim() || "Write something from your heart and watch it come to life here.";
  preview.classList.remove(...themeClasses);
  preview.classList.add("theme-" + selectedTheme);
  if ($("char-count")) $("char-count").textContent = message.value.length + " / 3000";
}
$("wish-title")?.addEventListener("input", updatePreview);
$("wish-message")?.addEventListener("input", updatePreview);
document.querySelectorAll(".theme-option").forEach((button) => button.addEventListener("click", () => {
  selectedTheme = button.dataset.theme;
  document.querySelectorAll(".theme-option").forEach((b) => b.classList.toggle("active", b === button));
  updatePreview();
}));
document.querySelectorAll("[data-pick-theme]").forEach((button) => button.addEventListener("click", () => {
  window.location.href = "create.html?theme=" + encodeURIComponent(button.dataset.pickTheme);
}));

function openAuth(mode = "signin") {
  const dialog = $("auth-dialog");
  if (!dialog) return;
  authMode = mode;
  $("auth-heading").textContent = mode === "signin" ? "Welcome back." : "Make a little home.";
  $("auth-submit").textContent = mode === "signin" ? "Sign in" : "Create account";
  $("switch-auth").textContent = mode === "signin" ? "New here? Create an account" : "Already have an account? Sign in";
  $("auth-status").textContent = "";
  dialog.showModal();
}
$("open-auth")?.addEventListener("click", () => openAuth());
$("mobile-auth")?.addEventListener("click", () => openAuth());
$("switch-auth")?.addEventListener("click", () => openAuth(authMode === "signin" ? "signup" : "signin"));

$("auth-form")?.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!db) { $("auth-status").textContent = "Auth isn't connected yet. Check the Supabase setup."; return; }
  const email = $("auth-email").value.trim(), password = $("auth-password").value;
  $("auth-submit").disabled = true;
  $("auth-status").textContent = "One moment…";
  try {
    const result = authMode === "signin"
      ? await db.auth.signInWithPassword({ email, password })
      : await db.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin + window.location.pathname } });
    if (result.error) throw result.error;
    $("auth-status").textContent = authMode === "signup"
      ? "Check your email to confirm your account. After verification, return here and sign in if needed."
      : "You're signed in. Your wishes will be saved to your account.";
    if (authMode === "signin") {
      currentUser = result.data.user;
      if ($("open-auth")) $("open-auth").textContent = "My account";
      if ($("form-status")) $("form-status").textContent = "Signed in. Your wishes will be saved.";
      setTimeout(() => $("auth-dialog").close(), 800);
    }
  } catch (error) {
    $("auth-status").textContent = error.message || "Couldn't sign in. Please try again.";
  } finally { $("auth-submit").disabled = false; }
});

$("save-wish")?.addEventListener("click", async () => {
  const message = $("wish-message").value.trim();
  if (!message) { $("form-status").textContent = "Add a little message first. ♡"; $("wish-message").focus(); return; }
  if (!currentUser || !db) { $("form-status").textContent = "Sign in first to save your wish."; openAuth(); return; }
  $("save-wish").disabled = true;
  $("form-status").textContent = "Saving your wish…";
  try {
    const { data, error } = await db.from("wishes").insert({
      owner_id: currentUser.id,
      title: $("wish-title").value.trim() || "A little reminder…",
      message, theme: selectedTheme, status: "draft"
    }).select("id").single();
    if (error) throw error;
    $("form-status").textContent = "Saved to your drafts. Publishing and share links are the next step.";
  } catch (error) {
    $("form-status").textContent = error.message || "Couldn't save this wish. Check your Supabase setup.";
  } finally { $("save-wish").disabled = false; }
});

async function restoreSession() {
  if (!db) {
    if ($("form-status")) $("form-status").textContent = "Preview mode — connect Supabase to save wishes.";
    return;
  }
  db.auth.onAuthStateChange((event, session) => {
    currentUser = session?.user || null;
    if ($("open-auth")) $("open-auth").textContent = currentUser ? "My account" : "Sign in";
    if (event === "SIGNED_IN" && currentUser) {
      if ($("form-status")) $("form-status").textContent = "You're signed in! Your wishes will be saved. ♡";
      if ($("auth-dialog")?.open) $("auth-dialog").close();
    }
  });
  const { data, error } = await db.auth.getSession();
  if (error) { if ($("form-status")) $("form-status").textContent = "Couldn't restore your session: " + error.message; return; }
  currentUser = data.session?.user || null;
  if (currentUser && $("open-auth")) $("open-auth").textContent = "My account";
  const chosen = new URLSearchParams(window.location.search).get("theme");
  if (themes.includes(chosen)) {
    selectedTheme = chosen;
    document.querySelectorAll(".theme-option").forEach((b) => b.classList.toggle("active", b.dataset.theme === chosen));
  }
  updatePreview();
}
updatePreview();
restoreSession();