/**
 * AVERO — Supabase Authentication Service
 * By RaynTech
 *
 * Manages Supabase Authentication (Email/Password + Google OAuth),
 * strict session lifecycle, account switching, and clean local token cleanup.
 */

import { isSupabaseConfigured, SUPABASE_CONFIG } from "../config/supabase.config.js";
import { getSafeErrorMessage, logServiceError } from "../utils/helpers.js";
import { validateEmail, validatePassword } from "../utils/validation.js";

const SUPABASE_SDK_URL = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

/**
 * Remove any cached Supabase session/PKCE verifier keys from Web Storage on explicit sign-out
 * so switching accounts never auto-resumes a stale browser session.
 */
function scrubSupabaseBrowserTokens() {
  const cleanStore = (store) => {
    if (!store) return;
    try {
      const toRemove = [];
      for (let i = 0; i < store.length; i += 1) {
        const key = store.key(i);
        if (key && /^sb-.*-(auth-token|code-verifier)/.test(key)) {
          toRemove.push(key);
        }
      }
      for (const k of toRemove) {
        store.removeItem(k);
      }
    } catch (_) {
      // Safe fallback in restricted contexts
    }
  };
  if (typeof window !== "undefined") {
    cleanStore(window.localStorage);
    cleanStore(window.sessionStorage);
  }
}

class AuthService {
  constructor() {
    this.client = null;
    this.user = null;
    this.session = null;
    this.loading = false;
    this.error = "";
    this.initialized = false;
    this.signedOutExplicitly = false;
    this.lastEvent = "";
    this.authUnsubscribe = null;
    this.listeners = new Set();
  }

  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  notify() {
    const snapshot = this.getState();
    for (const listener of this.listeners) {
      listener(snapshot);
    }
  }

  getState() {
    return {
      configured: isSupabaseConfigured(),
      initialized: this.initialized,
      loading: this.loading,
      error: this.error,
      user: this.user,
      session: this.session,
      isAuthenticated: Boolean(this.user),
      signedOutExplicitly: this.signedOutExplicitly,
      lastEvent: this.lastEvent
    };
  }

  getClient() {
    return this.client;
  }

  setClient(customClient) {
    this.client = customClient || null;
  }

  async _ensureReadyClient() {
    if (!isSupabaseConfigured() && !this.client) {
      return {
        ok: false,
        error:
          "Supabase authentication is not configured yet. Add your Supabase URL and publishable anon key in js/config/supabase.config.js."
      };
    }

    if (!this.client) {
      await this.init();
    }

    if (!this.client) {
      return {
        ok: false,
        error: this.error || "Authentication client could not be initialized."
      };
    }

    return { ok: true, client: this.client };
  }

  _bindAuthListener(client) {
    if (!client?.auth?.onAuthStateChange || this.authUnsubscribe) return;
    const subRes = client.auth.onAuthStateChange((event, session) => {
      this.lastEvent = event || "";
      if (session?.user) {
        this.signedOutExplicitly = false;
      }
      this.session = session || null;
      this.user = session?.user ?? null;
      this.notify();
    });
    if (subRes?.data?.subscription?.unsubscribe) {
      this.authUnsubscribe = () => subRes.data.subscription.unsubscribe();
    }
  }

  async init() {
    if (this.initialized && (this.client || !isSupabaseConfigured())) {
      return this.getState();
    }

    if (!isSupabaseConfigured() && !this.client) {
      this.initialized = true;
      this.notify();
      return this.getState();
    }

    this.loading = true;
    this.error = "";
    this.notify();

    try {
      if (!this.client) {
        const { createClient } = await import(SUPABASE_SDK_URL);
        this.client = createClient(SUPABASE_CONFIG.url, SUPABASE_CONFIG.anonKey, {
          auth: {
            persistSession: true,
            autoRefreshToken: true,
            detectSessionInUrl: true
          }
        });
      }

      const { data, error } = await this.client.auth.getSession();
      if (error) {
        this.error = error.message;
        logServiceError("auth.getSession", error);
      } else {
        this.session = data?.session || null;
        this.user = data?.session?.user ?? null;
      }

      this._bindAuthListener(this.client);
    } catch (error) {
      logServiceError("auth.init", error);
      this.error = getSafeErrorMessage(
        error,
        "Unable to connect to authentication service."
      );
    } finally {
      this.loading = false;
      this.initialized = true;
      this.notify();
    }

    return this.getState();
  }

  /**
   * Create a new user account via Supabase Email + Password authentication.
   * @param {{ email: string, password: string, displayName?: string }} params
   */
  async signUpWithEmail({ email, password, displayName = "" } = {}) {
    const emailCheck = validateEmail(email);
    if (!emailCheck.valid) {
      return { ok: false, error: emailCheck.error };
    }
    const pwdCheck = validatePassword(password, { minLength: 6 });
    if (!pwdCheck.valid) {
      return { ok: false, error: pwdCheck.error };
    }

    const ready = await this._ensureReadyClient();
    if (!ready.ok) {
      return { ok: false, error: ready.error };
    }

    this.loading = true;
    this.error = "";
    this.notify();

    try {
      const cleanName = typeof displayName === "string" ? displayName.trim().slice(0, 40) : "";
      const redirectTo =
        typeof window !== "undefined"
          ? `${window.location.origin}${window.location.pathname}`
          : undefined;

      const { data, error } = await this.client.auth.signUp({
        email: emailCheck.value,
        password: pwdCheck.value,
        options: {
          data: cleanName ? { full_name: cleanName } : {},
          ...(redirectTo ? { emailRedirectTo: redirectTo } : {})
        }
      });

      if (error) {
        this.error = error.message;
        logServiceError("auth.signUpWithEmail", error);
        return { ok: false, error: error.message };
      }

      // Supabase returns identities=[] if email already exists when confirmation is on
      if (
        data?.user &&
        Array.isArray(data.user.identities) &&
        data.user.identities.length === 0
      ) {
        const msg = "An account with this email already exists. Please log in instead.";
        this.error = msg;
        return { ok: false, error: msg };
      }

      if (data?.session && data?.user) {
        this.signedOutExplicitly = false;
        this.lastEvent = "SIGNED_IN";
        this.session = data.session;
        this.user = data.user;
        return {
          ok: true,
          user: data.user,
          session: data.session,
          requiresEmailConfirmation: false
        };
      }

      return {
        ok: true,
        user: data?.user || null,
        session: null,
        requiresEmailConfirmation: true
      };
    } catch (error) {
      logServiceError("auth.signUpWithEmail", error);
      const msg = getSafeErrorMessage(error, "Account creation failed.");
      this.error = msg;
      return { ok: false, error: msg };
    } finally {
      this.loading = false;
      this.notify();
    }
  }

  /**
   * Sign into an existing Supabase account using Email + Password.
   * @param {{ email: string, password: string }} params
   */
  async signInWithEmail({ email, password } = {}) {
    const emailCheck = validateEmail(email);
    if (!emailCheck.valid) {
      return { ok: false, error: emailCheck.error };
    }
    const pwdCheck = validatePassword(password, { minLength: 1 });
    if (!pwdCheck.valid) {
      return { ok: false, error: pwdCheck.error };
    }

    const ready = await this._ensureReadyClient();
    if (!ready.ok) {
      return { ok: false, error: ready.error };
    }

    this.loading = true;
    this.error = "";
    this.notify();

    try {
      const { data, error } = await this.client.auth.signInWithPassword({
        email: emailCheck.value,
        password: pwdCheck.value
      });

      if (error) {
        this.error = error.message;
        logServiceError("auth.signInWithEmail", error);
        return { ok: false, error: error.message };
      }

      this.signedOutExplicitly = false;
      this.lastEvent = "SIGNED_IN";
      this.session = data?.session || null;
      this.user = data?.session?.user || data?.user || null;

      return {
        ok: true,
        user: this.user,
        session: this.session
      };
    } catch (error) {
      logServiceError("auth.signInWithEmail", error);
      const msg = getSafeErrorMessage(error, "Sign-in failed.");
      this.error = msg;
      return { ok: false, error: msg };
    } finally {
      this.loading = false;
      this.notify();
    }
  }

  async signInWithGoogle() {
    const ready = await this._ensureReadyClient();
    if (!ready.ok) {
      return { ok: false, error: ready.error };
    }

    this.loading = true;
    this.error = "";
    this.notify();

    try {
      const redirectTo = `${window.location.origin}${window.location.pathname}`;
      const { error } = await this.client.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo,
          queryParams: {
            prompt: "select_account"
          }
        }
      });

      if (error) {
        this.error = error.message;
        logServiceError("auth.signInWithGoogle", error);
        return { ok: false, error: error.message };
      }

      return { ok: true };
    } catch (error) {
      logServiceError("auth.signInWithGoogle", error);
      const msg = getSafeErrorMessage(error, "Google sign-in failed.");
      this.error = msg;
      return { ok: false, error: msg };
    } finally {
      this.loading = false;
      this.notify();
    }
  }

  /**
   * Sign out the current authenticated user through Supabase Auth,
   * clear local session tokens, and never delete remote Supabase data.
   */
  async signOut() {
    this.signedOutExplicitly = true;
    this.lastEvent = "SIGNED_OUT";
    this.error = "";

    if (!this.client) {
      this.user = null;
      this.session = null;
      scrubSupabaseBrowserTokens();
      this.notify();
      return { ok: true };
    }

    this.loading = true;
    this.notify();

    try {
      const { error } = await this.client.auth.signOut();
      if (error) {
        logServiceError("auth.signOut", error);
        // Ensure local browser tokens are revoked even if network signOut failed offline
        try {
          await this.client.auth.signOut({ scope: "local" });
        } catch (_) {
          // Safe fallback handled below
        }
      }
      this.user = null;
      this.session = null;
      scrubSupabaseBrowserTokens();
      return { ok: true };
    } catch (error) {
      logServiceError("auth.signOut", error);
      try {
        await this.client.auth.signOut({ scope: "local" });
      } catch (_) {}
      this.user = null;
      this.session = null;
      scrubSupabaseBrowserTokens();
      return { ok: true };
    } finally {
      this.loading = false;
      this.notify();
    }
  }
}

export const authService = new AuthService();
