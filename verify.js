const FIREBASE_API_KEY = "AIzaSyAZvha0M927rp4s6iBxVM73dQaFrQt5pAA";
const VERIFY_ENDPOINT =
  `https://identitytoolkit.googleapis.com/v1/accounts:update?key=${encodeURIComponent(FIREBASE_API_KEY)}`;

const icon = document.getElementById("status-icon");
const title = document.getElementById("title");
const message = document.getElementById("message");
const retryButton = document.getElementById("retry");

let pendingCode = "";

function setState(state, heading, detail, canRetry = false) {
  icon.className = `status-icon is-${state}`;
  title.textContent = heading;
  message.textContent = detail;
  retryButton.hidden = !canRetry;
}

function cleanAddressBar() {
  const cleanUrl = new URL(window.location.href);
  cleanUrl.search = "";
  cleanUrl.hash = "";
  window.history.replaceState(null, document.title, cleanUrl);
}

function getErrorMessage(errorCode) {
  switch (errorCode) {
    case "EXPIRED_OOB_CODE":
      return "This verification link has expired. Request a new email from ChatNova.";
    case "INVALID_OOB_CODE":
    case "INVALID_CODE":
      return "This verification link is invalid or has already been used. Request a fresh link from ChatNova.";
    case "USER_DISABLED":
      return "This account is currently disabled. Please contact ChatNova support.";
    case "TOO_MANY_ATTEMPTS_TRY_LATER":
      return "There have been too many attempts. Please wait a while and try again.";
    default:
      return "We couldn't verify this email right now. Please try again or request a new link.";
  }
}

async function completeVerification() {
  if (!pendingCode) {
    setState(
      "error",
      "Verification link missing",
      "Open the latest email verification link sent by ChatNova."
    );
    return;
  }

  setState("loading", "Verifying your email", "Please wait while we securely confirm your email address.");

  try {
    const response = await fetch(VERIFY_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ oobCode: pendingCode }),
      referrerPolicy: "no-referrer",
    });
    const result = await response.json();

    if (!response.ok) {
      const errorCode = result?.error?.message?.split(":")[0] || "";
      pendingCode = "";
      setState("error", "Verification couldn't be completed", getErrorMessage(errorCode));
      return;
    }

    pendingCode = "";
    cleanAddressBar();
    setState(
      "success",
      "Email verified!",
      "Your ChatNova email is confirmed. You can return to the app and sign in."
    );
  } catch {
    setState(
      "error",
      "Connection problem",
      "We couldn't reach the verification service. Check your connection and try again.",
      true
    );
  }
}

const params = new URLSearchParams(window.location.search);
const mode = params.get("mode");
pendingCode = params.get("oobCode") || "";
cleanAddressBar();

retryButton.addEventListener("click", completeVerification);

if (mode !== "verifyEmail") {
  pendingCode = "";
  setState(
    "error",
    "Verification link not recognized",
    "Open the email verification link from ChatNova. This page only completes email verification."
  );
} else {
  completeVerification();
}
