/**
 * AVERO — Reusable Authentication & Account Switching UI Component
 * By RaynTech
 */

import { createFormField, setFieldError } from "../components/forms.js";
import { openModal } from "../components/modal.js";
import { showToast } from "../components/toast.js";
import { syncQueueService } from "../pwa/sync-queue.service.js";
import {
  flushPendingSyncQueue,
  getLocalWorkoutHistory
} from "../services/cloud-sync.service.js";
import { getCompletedStretchingCount } from "../services/stretching.service.js";
import { clearElement, createElement } from "../utils/dom.js";
import { validateEmail, validatePassword } from "../utils/validation.js";
import { authService } from "./auth.service.js";

/**
 * Execute confirmed safe logout:
 * - Always asks for confirmation in a dialog first.
 * - Offers Sync & Log Out when unsynced local changes exist.
 * - Signs out via Supabase Auth without deleting any Supabase account or cloud data.
 * - Notifies caller cleanly so local temporary caches and UI reset to the welcome screen.
 * @param {() => void} [onSignedOut]
 */
export async function performSafeSignOut(onSignedOut) {
  const authState = authService.getState();
  const pending = syncQueueService.getQueue().length;
  const accountLabel = authState.user?.email
    ? `Signed in as ${authState.user.email}`
    : "Local session on this device";

  const executeSignOut = async () => {
    const res = await authService.signOut();
    if (res.ok) {
      showToast("Logged out. Your Supabase account & workout records remain safe.");
      if (typeof onSignedOut === "function") {
        await onSignedOut();
      }
    } else {
      showToast(res.error || "Sign-out failed.", "error");
    }
  };

  const cancelBtn = createElement("button", {
    className: "btn btn--ghost",
    text: "Cancel",
    attrs: { type: "button" }
  });

  if (pending > 0 && authState.isAuthenticated) {
    const syncAndOutBtn = createElement("button", {
      className: "btn btn--primary",
      text: "Sync & Log Out",
      attrs: { type: "button", "data-confirm-logout": "sync" }
    });
    const forceOutBtn = createElement("button", {
      className: "btn btn--secondary",
      text: "Log Out Anyway",
      attrs: { type: "button", "data-confirm-logout": "force" }
    });

    const modal = openModal({
      title: "Log Out of AVERO?",
      subtitle: `${accountLabel} · ${pending} unsynced local change(s).`,
      body: [
        createElement("div", {
          className: "notice-banner",
          children: [
            createElement("span", {
              className: "notice-title",
              text: "Unsynced Offline Changes"
            }),
            createElement("p", {
              className: "notice-text",
              text: "Logging out clears temporary cached session data from this device and returns to the welcome screen. Sync your pending updates first so they are saved in Supabase."
            })
          ]
        }),
        createElement("p", {
          className: "metric-sub",
          text: "Your Supabase account, profile, 3D character, and workout history are never deleted by logging out."
        })
      ],
      footerActions: [cancelBtn, forceOutBtn, syncAndOutBtn]
    });

    cancelBtn.addEventListener("click", () => modal.close());
    forceOutBtn.addEventListener("click", async () => {
      forceOutBtn.disabled = true;
      modal.close();
      await executeSignOut();
    });
    syncAndOutBtn.addEventListener("click", async () => {
      syncAndOutBtn.disabled = true;
      syncAndOutBtn.textContent = "Syncing...";
      const syncRes = await flushPendingSyncQueue();
      if (syncRes.remaining > 0) {
        syncAndOutBtn.disabled = false;
        syncAndOutBtn.textContent = "Sync & Log Out";
        showToast(
          "Could not sync all changes. Try again or choose Log Out Anyway.",
          "error"
        );
        return;
      }
      modal.close();
      await executeSignOut();
    });
    return;
  }

  const confirmLogoutBtn = createElement("button", {
    className: "btn btn--primary",
    text: "Confirm Logout",
    attrs: { type: "button", "data-confirm-logout": "true" }
  });

  const localWorkoutsCount = !authState.isAuthenticated ? getLocalWorkoutHistory().length : 0;
  const localStretchCount = !authState.isAuthenticated ? getCompletedStretchingCount() : 0;
  const hasLocalOnlyRecords = !authState.isAuthenticated && (localWorkoutsCount > 0 || localStretchCount > 0);

  const footerActions = [cancelBtn];
  if (hasLocalOnlyRecords) {
    const backupFirstBtn = createElement("button", {
      className: "btn btn--secondary",
      text: "Backup JSON First",
      attrs: { type: "button" }
    });
    backupFirstBtn.addEventListener("click", () => {
      modal.close();
      window.location.hash = "#backup";
    });
    footerActions.push(backupFirstBtn);
  }
  footerActions.push(confirmLogoutBtn);

  const modal = openModal({
    title: "Log Out of AVERO?",
    subtitle: accountLabel,
    body: [
      ...(hasLocalOnlyRecords
        ? [
            createElement("div", {
              className: "notice-banner",
              children: [
                createElement("span", {
                  className: "notice-title",
                  text: "Local-Only Activity Not Backed Up to Cloud"
                }),
                createElement("p", {
                  className: "notice-text",
                  text: `You have ${localWorkoutsCount} workout(s) and ${localStretchCount} stretching session(s) stored only on this browser. Export a JSON backup or create a Supabase account before clearing this local session.`
                })
              ]
            })
          ]
        : []),
      createElement("p", {
        text: "Logging out signs you out on this device, clears temporary session data from memory and storage, and opens the welcome screen for another person to log in or create an account."
      }),
      createElement("p", {
        className: "metric-sub",
        text: authState.isAuthenticated
          ? "Your Supabase account, profile, workout history, exercise preferences, and settings remain safely preserved and are never deleted by logging out."
          : "Once signed in with an account, cloud records are preserved safely across devices."
      })
    ],
    footerActions
  });

  cancelBtn.addEventListener("click", () => modal.close());
  confirmLogoutBtn.addEventListener("click", async () => {
    confirmLogoutBtn.disabled = true;
    confirmLogoutBtn.textContent = "Logging out...";
    modal.close();
    await executeSignOut();
  });
}

export function createGoogleSignInButton({
  label = "Continue with Google",
  className = "btn btn--secondary",
  onStateChange
} = {}) {
  const authState = authService.getState();
  const btn = createElement("button", {
    className,
    text: authState.loading ? "Connecting..." : label,
    attrs: { type: "button", "data-auth-google": "true" }
  });
  if (authState.loading) btn.disabled = true;

  btn.addEventListener("click", async () => {
    btn.disabled = true;
    btn.textContent = "Connecting...";
    const res = await authService.signInWithGoogle();
    if (!res.ok) {
      btn.disabled = false;
      btn.textContent = label;
      showToast(res.error || "Unable to sign in with Google.", "error");
    }
    if (typeof onStateChange === "function") {
      onStateChange();
    }
  });

  return btn;
}

/**
 * Reusable Account Portal supporting Log in, Create new account, and Google Sign-In.
 * @param {Object} [options]
 * @param {"login"|"signup"} [options.initialMode="login"]
 * @param {boolean} [options.accountSwitchedNotice=false]
 * @param {boolean} [options.compact=false]
 * @param {(res: Object) => void} [options.onAuthenticated]
 * @param {() => void} [options.onContinueLocal]
 */
export function createAuthPortalCard({
  initialMode = "login",
  accountSwitchedNotice = false,
  compact = false,
  onAuthenticated,
  onContinueLocal
} = {}) {
  let mode = initialMode === "signup" ? "signup" : "login";
  let statusBannerMsg = accountSwitchedNotice
    ? "Signed out cleanly. Log in to your account, create a new account, or continue with Google."
    : "";
  let prefillEmail = "";

  const authState = authService.getState();
  const card = createElement("article", {
    className: compact
      ? "auth-portal-card auth-portal-card--compact"
      : "auth-portal-card",
    attrs: { "data-auth-portal": "true" }
  });

  function render() {
    clearElement(card);

    const tabLogin = createElement("button", {
      className: "tab-btn",
      text: "Log in",
      attrs: {
        type: "button",
        role: "tab",
        "data-auth-tab": "login",
        "aria-selected": String(mode === "login"),
        "aria-pressed": String(mode === "login")
      }
    });

    const tabSignup = createElement("button", {
      className: "tab-btn",
      text: "Create new account",
      attrs: {
        type: "button",
        role: "tab",
        "data-auth-tab": "signup",
        "aria-selected": String(mode === "signup"),
        "aria-pressed": String(mode === "signup")
      }
    });

    tabLogin.addEventListener("click", () => {
      mode = "login";
      render();
    });
    tabSignup.addEventListener("click", () => {
      mode = "signup";
      render();
    });

    const headerChildren = [
      createElement("span", {
        className: "page-eyebrow",
        text: "Account & Cloud Sync"
      }),
      createElement("h2", {
        className: "card-title",
        text: mode === "signup" ? "Create Your AVERO Account" : "Log in to AVERO"
      })
    ];

    const bodyChildren = [];

    if (statusBannerMsg) {
      bodyChildren.push(
        createElement("div", {
          className: "notice-banner",
          children: [
            createElement("span", { className: "notice-title", text: "Account Session" }),
            createElement("p", { className: "notice-text", text: statusBannerMsg })
          ]
        })
      );
    }

    if (!authState.configured && !authService.getClient()) {
      bodyChildren.push(
        createElement("p", {
          className: "card-meta",
          text: "Cloud authentication activates once Supabase credentials are configured in js/config/supabase.config.js."
        })
      );
    }

    bodyChildren.push(
      createElement("div", {
        className: "tab-group auth-portal__tabs",
        attrs: { role: "tablist", "aria-label": "Account access mode" },
        children: [tabLogin, tabSignup]
      })
    );

    const formErrorEl = createElement("p", {
      className: "form-error",
      attrs: { role: "alert" }
    });

    if (mode === "login") {
      const emailField = createFormField({
        id: compact ? "modal-login-email" : "auth-login-email",
        label: "Email address",
        type: "email",
        value: prefillEmail,
        placeholder: "you@example.com"
      });
      emailField.input.setAttribute("autocomplete", "email");

      const pwdField = createFormField({
        id: compact ? "modal-login-password" : "auth-login-password",
        label: "Password",
        type: "password",
        placeholder: "Enter your password"
      });
      pwdField.input.setAttribute("autocomplete", "current-password");

      const submitBtn = createElement("button", {
        className: "btn btn--primary btn--block",
        text: "Log in",
        attrs: { type: "submit", "data-auth-submit": "login" }
      });

      const loginForm = createElement("form", {
        className: "form-stack",
        attrs: { novalidate: "true", "data-auth-form": "login" },
        children: [
          emailField.group,
          pwdField.group,
          formErrorEl,
          submitBtn
        ]
      });

      loginForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        formErrorEl.textContent = "";
        setFieldError(emailField.input, emailField.errorEl, "");
        setFieldError(pwdField.input, pwdField.errorEl, "");

        const emailCheck = validateEmail(emailField.input.value);
        if (!emailCheck.valid) {
          setFieldError(emailField.input, emailField.errorEl, emailCheck.error);
          emailField.input.focus();
          return;
        }
        const pwdCheck = validatePassword(pwdField.input.value, { minLength: 1 });
        if (!pwdCheck.valid) {
          setFieldError(pwdField.input, pwdField.errorEl, pwdCheck.error);
          pwdField.input.focus();
          return;
        }

        submitBtn.disabled = true;
        submitBtn.textContent = "Logging in...";
        const res = await authService.signInWithEmail({
          email: emailCheck.value,
          password: pwdCheck.value
        });
        submitBtn.disabled = false;
        submitBtn.textContent = "Log in";

        if (!res.ok) {
          formErrorEl.textContent = res.error || "Unable to log in.";
          return;
        }
        showToast(`Signed in as ${res.user?.email || emailCheck.value}`);
        if (typeof onAuthenticated === "function") {
          onAuthenticated(res);
        }
      });

      bodyChildren.push(loginForm);
    } else {
      const nameField = createFormField({
        id: compact ? "modal-signup-name" : "auth-signup-name",
        label: "Preferred name (Optional)",
        type: "text",
        placeholder: "e.g. Aanya"
      });
      nameField.input.setAttribute("autocomplete", "name");

      const emailField = createFormField({
        id: compact ? "modal-signup-email" : "auth-signup-email",
        label: "Email address",
        type: "email",
        placeholder: "you@example.com"
      });
      emailField.input.setAttribute("autocomplete", "email");

      const pwdField = createFormField({
        id: compact ? "modal-signup-password" : "auth-signup-password",
        label: "Create password",
        type: "password",
        placeholder: "At least 6 characters"
      });
      pwdField.input.setAttribute("autocomplete", "new-password");

      const confirmField = createFormField({
        id: compact ? "modal-signup-confirm" : "auth-signup-confirm",
        label: "Confirm password",
        type: "password",
        placeholder: "Re-enter password"
      });
      confirmField.input.setAttribute("autocomplete", "new-password");

      const submitBtn = createElement("button", {
        className: "btn btn--primary btn--block",
        text: "Create Account",
        attrs: { type: "submit", "data-auth-submit": "signup" }
      });

      const signupForm = createElement("form", {
        className: "form-stack",
        attrs: { novalidate: "true", "data-auth-form": "signup" },
        children: [
          nameField.group,
          emailField.group,
          pwdField.group,
          confirmField.group,
          formErrorEl,
          submitBtn
        ]
      });

      signupForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        formErrorEl.textContent = "";
        setFieldError(emailField.input, emailField.errorEl, "");
        setFieldError(pwdField.input, pwdField.errorEl, "");
        setFieldError(confirmField.input, confirmField.errorEl, "");

        const emailCheck = validateEmail(emailField.input.value);
        if (!emailCheck.valid) {
          setFieldError(emailField.input, emailField.errorEl, emailCheck.error);
          emailField.input.focus();
          return;
        }
        const pwdCheck = validatePassword(pwdField.input.value, { minLength: 6 });
        if (!pwdCheck.valid) {
          setFieldError(pwdField.input, pwdField.errorEl, pwdCheck.error);
          pwdField.input.focus();
          return;
        }
        if (confirmField.input.value !== pwdField.input.value) {
          setFieldError(
            confirmField.input,
            confirmField.errorEl,
            "Passwords do not match."
          );
          confirmField.input.focus();
          return;
        }

        submitBtn.disabled = true;
        submitBtn.textContent = "Creating account...";
        const res = await authService.signUpWithEmail({
          email: emailCheck.value,
          password: pwdCheck.value,
          displayName: nameField.input.value.trim()
        });
        submitBtn.disabled = false;
        submitBtn.textContent = "Create Account";

        if (!res.ok) {
          formErrorEl.textContent = res.error || "Unable to create account.";
          return;
        }

        if (res.requiresEmailConfirmation) {
          prefillEmail = emailCheck.value;
          statusBannerMsg = `Account created for ${emailCheck.value}. Check your inbox to confirm your email, then log in.`;
          mode = "login";
          render();
          return;
        }

        showToast("Account created! Complete your profile setup to personalize AVERO.");
        if (typeof onAuthenticated === "function") {
          onAuthenticated(res);
        }
      });

      bodyChildren.push(signupForm);
    }

    const googleBtn = createGoogleSignInButton({
      label: "Continue with Google",
      className: "btn btn--secondary btn--block"
    });

    bodyChildren.push(
      createElement("div", { className: "auth-divider", text: "or" }),
      googleBtn
    );

    if (typeof onContinueLocal === "function") {
      const localBtn = createElement("button", {
        className: "btn btn--ghost btn--sm btn--block",
        text: "Continue without account (this device only)",
        attrs: { type: "button", "data-auth-local-only": "true" }
      });
      localBtn.addEventListener("click", onContinueLocal);
      bodyChildren.push(localBtn);
    }

    card.append(...headerChildren, ...bodyChildren);
  }

  render();
  return card;
}

/**
 * Open a modal containing the full Log in / Create new account / Google switcher.
 */
export function openAuthModal({
  initialMode = "login",
  accountSwitchedNotice = false,
  onAuthenticated,
  onContinueLocal
} = {}) {
  let modalRef = null;
  const portal = createAuthPortalCard({
    initialMode,
    accountSwitchedNotice,
    compact: true,
    onAuthenticated: (res) => {
      if (modalRef) modalRef.close();
      if (typeof onAuthenticated === "function") onAuthenticated(res);
    },
    onContinueLocal:
      typeof onContinueLocal === "function"
        ? () => {
            if (modalRef) modalRef.close();
            onContinueLocal();
          }
        : undefined
  });

  const closeBtn = createElement("button", {
    className: "btn btn--ghost btn--sm",
    text: "Close",
    attrs: { type: "button" }
  });

  modalRef = openModal({
    title: "AVERO Account",
    subtitle: "Switch accounts, log in, or create a separate user profile.",
    body: [portal],
    footerActions: [closeBtn]
  });
  closeBtn.addEventListener("click", () => modalRef.close());
  return modalRef;
}

export function renderAuthAccountCard(
  container,
  { onSignedOutLocal, onAuthenticated } = {}
) {
  clearElement(container);
  const authState = authService.getState();

  const statusBadge = createElement("span", {
    className: authState.isAuthenticated ? "badge" : "badge badge--muted",
    text: authState.isAuthenticated
      ? "Signed In"
      : authState.configured
        ? "Signed Out"
        : "Local Only"
  });

  const bodyNodes = [];
  if (authState.error) {
    bodyNodes.push(
      createElement("p", { className: "form-error", text: authState.error })
    );
  }

  if (authState.isAuthenticated && authState.user) {
    bodyNodes.push(
      createElement("p", {
        className: "metric-sub",
        text: `Signed in as ${authState.user.email || "Google Account"}. Your profile, 3D character, exercise preferences, workout history, and settings sync securely under this account.`
      })
    );
    const signOutBtn = createElement("button", {
      className: "btn btn--secondary btn--sm",
      text: authState.loading ? "Signing out..." : "Log Out / Switch Account",
      attrs: { type: "button", "data-logout-btn": "profile" }
    });
    if (authState.loading) signOutBtn.disabled = true;
    signOutBtn.addEventListener("click", async () => {
      await performSafeSignOut(() => {
        renderAuthAccountCard(container, { onSignedOutLocal, onAuthenticated });
        if (typeof onSignedOutLocal === "function") onSignedOutLocal();
      });
    });
    bodyNodes.push(
      createElement("div", { className: "btn-group", children: [signOutBtn] })
    );
  } else {
    const loginTriggerBtn = createElement("button", {
      className: "btn btn--primary btn--sm",
      text: "Log in",
      attrs: { type: "button", "data-profile-login-btn": "true" }
    });
    loginTriggerBtn.addEventListener("click", () => {
      openAuthModal({
        initialMode: "login",
        onAuthenticated: (res) => {
          renderAuthAccountCard(container, { onSignedOutLocal, onAuthenticated });
          if (typeof onAuthenticated === "function") onAuthenticated(res);
        }
      });
    });

    const signupTriggerBtn = createElement("button", {
      className: "btn btn--secondary btn--sm",
      text: "Create new account",
      attrs: { type: "button", "data-profile-signup-btn": "true" }
    });
    signupTriggerBtn.addEventListener("click", () => {
      openAuthModal({
        initialMode: "signup",
        onAuthenticated: (res) => {
          renderAuthAccountCard(container, { onSignedOutLocal, onAuthenticated });
          if (typeof onAuthenticated === "function") onAuthenticated(res);
        }
      });
    });

    const googleBtn = createGoogleSignInButton({
      label: "Continue with Google",
      className: "btn btn--secondary btn--sm",
      onStateChange: () =>
        renderAuthAccountCard(container, { onSignedOutLocal, onAuthenticated })
    });

    bodyNodes.push(
      createElement("p", {
        className: "metric-sub",
        text: "Log in, create a separate account, or sign in with Google to store your profile, 3D character, and workouts in Supabase."
      }),
      createElement("div", {
        className: "btn-group",
        children: [loginTriggerBtn, signupTriggerBtn, googleBtn]
      })
    );
  }

  container.append(
    createElement("article", {
      className: "card",
      children: [
        createElement("div", {
          className: "card-header",
          children: [
            createElement("h2", { className: "card-title", text: "Account & Cloud Sync" }),
            statusBadge
          ]
        }),
        ...bodyNodes
      ]
    })
  );
}
