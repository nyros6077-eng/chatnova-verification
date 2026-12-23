const FIREBASE_API_KEY = "AIzaSyAZvha0M927rp4s6iBxVM73dQaFrQt5pAA";
const FIREBASE_API = "https://identitytoolkit.googleapis.com/v1";

const icon = document.getElementById("status-icon");
const title = document.getElementById("title");
const message = document.getElementById("message");
const eyebrow = document.getElementById("eyebrow");
const actionButton = document.getElementById("action-button");
const resetForm = document.getElementById("reset-form");
const retryButton = document.getElementById("retry");

let pendingCode = "";
let pendingMode = "";

class FirebaseApiError extends Error {
  constructor(code) {
    super(code);
    this.name = "FirebaseApiError";
  }
}

const actions = {
  verifyEmail: {
    eyebrow: "EMAIL VERIFICATION",
    title: "Verify your ChatNova email",
    prompt: "Confirm your email address to activate your ChatNova account.",
    button: "Verify email",
    success: "Your ChatNova email is confirmed. You can return to the app and sign in.",
  },
  resetPassword: {
    eyebrow: "PASSWORD RESET",
    title: "Choose a new password",
    prompt: "Enter a new password for your ChatNova account.",
  },
  recoverEmail: {
    eyebrow: "EMAIL RECOVERY",
    title: "Restore your previous email",
    prompt: "Confirm to restore the previous email address on your ChatNova account.",
    button: "Restore email",
    success: "Your previous email address has been restored.",
  },
  verifyAndChangeEmail: {
    eyebrow: "EMAIL CHANGE",
    title: "Confirm your new email",
    prompt: "Confirm this change to update the email address on your ChatNova account.",
    button: "Confirm email change",
    success: "Your new email address has been confirmed.",
  },
};

function setState(state, heading, detail, options = {}) {
  icon.className = `status-icon is-${state}`;
  title.textContent = heading;
  message.textContent = detail;
  eyebrow.textContent = options.eyebrow || "CHATNOVA ACCOUNT";
  actionButton.hidden = !options.showAction;
  resetForm.hidden = !options.showResetForm;
  retryButton.hidden = !options.canRetry;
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
    case "WEAK_PASSWORD":
      return "Choose a stronger password and try again.";
    default:
      return "We couldn't complete this request. Please try again or request a new link from ChatNova.";
  }
}

async function requestFirebase(path, payload) {
  const response = await fetch(
    `${FIREBASE_API}/${path}?key=${encodeURIComponent(FIREBASE_API_KEY)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      referrerPolicy: "no-referrer",
    }
  );
  const result = await response.json();

  if (!response.ok) {
    const errorCode = result?.error?.message?.split(":")[0] || "";
    throw new FirebaseApiError(errorCode);
  }

  return result;
}

function showActionPrompt(action) {
  setState("ready", action.title, action.prompt, {
    eyebrow: action.eyebrow,
    showAction: true,
  });
  actionButton.textContent = action.button;
}

async function completeAction() {
  if (!pendingCode) {
    setState(
      "error",
      "Action link missing",
      "Open the latest email from ChatNova and use its action link."
    );
    return;
  }

  const action = actions[pendingMode];
  if (!action) {
    setState("error", "Action not supported", "Open the latest email from ChatNova and follow its instructions.");
    return;
  }

  try {
    setState("loading", action.title, "Please wait while Firebase securely processes this request.", {
      eyebrow: action.eyebrow,
    });
    await requestFirebase("accounts:update", { oobCode: pendingCode });
    pendingCode = "";
    setState("success", "Done!", action.success, { eyebrow: action.eyebrow });
  } catch (error) {
    if (error instanceof FirebaseApiError) {
      pendingCode = "";
      setState("error", "This link couldn't be used", getErrorMessage(error.message), {
        eyebrow: action.eyebrow,
      });
    } else {
      setState("error", "Connection problem", "Check your connection and try again.", {
        eyebrow: action.eyebrow,
        canRetry: true,
      });
    }
  }
}

async function preparePasswordReset() {
  if (!pendingCode) {
    setState("error", "Reset link missing", "Open the latest password reset email from ChatNova.");
    return;
  }

  try {
    const result = await requestFirebase("accounts:resetPassword", { oobCode: pendingCode });
    const accountLabel = result.email ? ` for ${result.email}` : "";
    setState(
      "ready",
      "Choose a new password",
      `Set a new password${accountLabel}. Your password is sent only to Firebase Authentication.`,
      { eyebrow: "PASSWORD RESET", showResetForm: true }
    );
  } catch (error) {
    if (error instanceof FirebaseApiError) {
      pendingCode = "";
      setState("error", "Reset link couldn't be used", getErrorMessage(error.message), {
        eyebrow: "PASSWORD RESET",
      });
    } else {
      setState("error", "Connection problem", "Check your connection and try again.", {
        eyebrow: "PASSWORD RESET",
        canRetry: true,
      });
    }
  }
}

async function resetPassword(event) {
  event.preventDefault();
  const newPassword = document.getElementById("new-password").value;
  const confirmPassword = document.getElementById("confirm-password").value;

  if (newPassword !== confirmPassword) {
    setState("error", "Passwords don't match", "Enter the same password in both fields.", {
      eyebrow: "PASSWORD RESET",
      showResetForm: true,
    });
    return;
  }

  try {
    setState("loading", "Updating password", "Please wait while Firebase securely updates your password.", {
      eyebrow: "PASSWORD RESET",
    });
    await requestFirebase("accounts:resetPassword", {
      oobCode: pendingCode,
      newPassword,
    });
    pendingCode = "";
    resetForm.reset();
    setState("success", "Password updated", "Your ChatNova password has been changed. You can return to the app.", {
      eyebrow: "PASSWORD RESET",
    });
  } catch (error) {
    if (error instanceof FirebaseApiError && error.message === "WEAK_PASSWORD") {
      setState("error", "Choose a stronger password", getErrorMessage(error.message), {
        eyebrow: "PASSWORD RESET",
        showResetForm: true,
      });
    } else if (error instanceof FirebaseApiError) {
      pendingCode = "";
      resetForm.reset();
      setState("error", "Password couldn't be updated", getErrorMessage(error.message), {
        eyebrow: "PASSWORD RESET",
      });
    } else {
      setState("error", "Connection problem", "Check your connection and try again.", {
        eyebrow: "PASSWORD RESET",
        showResetForm: true,
      });
    }
  }
}

const params = new URLSearchParams(window.location.search);
pendingMode = params.get("mode") || "";
pendingCode = params.get("oobCode") || "";
cleanAddressBar();

actionButton.addEventListener("click", completeAction);
retryButton.addEventListener("click", () => {
  if (pendingMode === "resetPassword") {
    preparePasswordReset();
  } else {
    completeAction();
  }
});
resetForm.addEventListener("submit", resetPassword);

const action = actions[pendingMode];
if (!action || !pendingCode) {
  pendingCode = "";
  setState(
    "error",
    "Link not recognized",
    "Open the latest email from ChatNova and follow the action link."
  );
} else if (pendingMode === "resetPassword") {
  preparePasswordReset();
} else {
  showActionPrompt(action);
}
