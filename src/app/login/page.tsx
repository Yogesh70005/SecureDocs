"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Check,
  Eye,
  EyeOff,
  KeyRound,
  LockKeyhole,
  Mail,
  Moon,
  ShieldCheck,
  Sun,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  DEFAULT_AUTH_EMAIL_NOTICE,
  isEmailNotConfirmed,
  resendSignupConfirmation,
} from "@/lib/supabase/auth-email";
import { LiquidButton } from "@/components/ui/liquid-glass-button";
import { pulseSpace } from "@/lib/space-store";
import {
  GoogleAuthProvider,
  OAuthProvider,
  getRedirectResult,
  signInWithRedirect,
} from "firebase/auth";
import { getFirebaseAuth } from "@/lib/firebase/client";

type AuthMode = "signin" | "signup" | "reset";
type SocialProvider = "google" | "apple" | "linkedin_oidc";

const providerLabels: Record<SocialProvider, string> = {
  apple: "Apple",
  google: "Google",
  linkedin_oidc: "LinkedIn",
};

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [verificationEmail, setVerificationEmail] = useState("");
  const [theme, setTheme] = useState<"light" | "dark">("light");

  useEffect(() => {
    const savedTheme = window.localStorage.getItem("securedocs-theme");
    const rememberedEmail = window.localStorage.getItem("securedocs-remember-email");
    const authError = new URLSearchParams(window.location.search).get("authError");
    if (authError) {
      window.setTimeout(() => {
        setMessage(
          authError === "missing-config"
            ? "Supabase authentication is not configured completely."
            : "Social sign-in could not be completed. Please try again.",
        );
      }, 0);
    }
    if (rememberedEmail) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setEmail(rememberedEmail);
      setRememberMe(true);
    }
    const nextTheme =
      savedTheme === "dark" ||
      (!savedTheme &&
        window.matchMedia("(prefers-color-scheme: dark)").matches)
        ? "dark"
        : "light";
    setTheme(nextTheme);
    document.body.dataset.theme = nextTheme;

    const firebaseAuth = getFirebaseAuth();
    getRedirectResult(firebaseAuth)
      .then((result) => {
        if (!result?.user) return;
        window.localStorage.setItem(
          "securedocs-firebase-user",
          JSON.stringify({
            uid: result.user.uid,
            email: result.user.email,
            displayName: result.user.displayName,
          }),
        );
        pulseSpace("secured", 1200);
        router.push("/");
      })
      .catch((error: unknown) => {
        const description = error instanceof Error ? error.message : "";
        if (!description) return;
        window.setTimeout(() => {
          if (description.includes("unauthorized-domain")) {
            setMessage(
              "Google/Apple/LinkedIn redirect needs Firebase authorized domains: add localhost, 127.0.0.1 and securedocs-phi.vercel.app.",
            );
          } else if (description.includes("popup-blocked") || description.includes("cancelled-popup")) {
            setMessage("Provider sign-in was cancelled or blocked.");
          }
        }, 0);
      });
  }, [router]);

  const toggleTheme = () => {
    const nextTheme = theme === "light" ? "dark" : "light";
    setTheme(nextTheme);
    document.body.dataset.theme = nextTheme;
    window.localStorage.setItem("securedocs-theme", nextTheme);
  };

  const changeMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setMessage("");
    setVerificationEmail("");
  };

  const resendVerification = async () => {
    setBusy(true);
    setMessage("");
    try {
      await resendSignupConfirmation(
        email,
        `${window.location.origin}/auth/callback`,
      );
      setMessage(`Verification email requested. ${DEFAULT_AUTH_EMAIL_NOTICE}`);
    } catch (error) {
      pulseSpace("error", 1300);
      setMessage(error instanceof Error ? error.message : "Could not resend the verification email.");
    } finally {
      setBusy(false);
    }
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setMessage("");

    try {
      const supabase = createClient();

      if (mode === "reset") {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${window.location.origin}/auth/callback`,
        });
        if (error) throw error;
        setMessage(`Password reset email requested. ${DEFAULT_AUTH_EMAIL_NOTICE}`);
        pulseSpace("secured", 1200);
        return;
      }

      if (mode === "signup") {
        setVerificationEmail("");
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback`,
          },
        });
        if (error) throw error;
        if (data.session) {
          setVerificationEmail("");
          pulseSpace("secured", 1200);
          router.push("/");
        } else {
          setVerificationEmail(email.trim());
          setMessage(`Verification email requested. ${DEFAULT_AUTH_EMAIL_NOTICE}`);
          pulseSpace("secured", 1200);
        }
        return;
      }

      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) throw error;

      setVerificationEmail("");
      pulseSpace("secured", 1200);
      window.localStorage.setItem(
        "securedocs-remember-email",
        rememberMe ? email.trim() : "",
      );
      router.push("/");
    } catch (error) {
      pulseSpace("error", 1300);
      if (isEmailNotConfirmed(error)) {
        setVerificationEmail(email.trim());
        setMessage(`Confirm your email before signing in. ${DEFAULT_AUTH_EMAIL_NOTICE}`);
      } else {
        setMessage(error instanceof Error ? error.message : "Authentication failed.");
      }
    } finally {
      setBusy(false);
    }
  };

  const signInWithProvider = async (provider: SocialProvider) => {
    setBusy(true);
    setMessage("");

    try {
      const firebaseAuth = getFirebaseAuth();
      const firebaseProvider =
        provider === "google"
          ? new GoogleAuthProvider()
          : provider === "apple"
            ? new OAuthProvider("apple.com")
            : new OAuthProvider("oidc.linkedin");

      firebaseProvider.setCustomParameters?.({ prompt: "select_account" });
      await signInWithRedirect(firebaseAuth, firebaseProvider);
    } catch (error) {
      pulseSpace("error", 1300);
      const description =
        error instanceof Error ? error.message : "Could not start provider sign-in.";
      if (description.includes("unauthorized-domain")) {
        setMessage(
          `${providerLabels[provider]} sign-in needs Firebase domain authorization. Add 127.0.0.1, localhost and securedocs-phi.vercel.app in Firebase Authentication → Settings → Authorized domains.`,
        );
      } else if (description.includes("popup-blocked") || description.includes("cancelled-popup")) {
        setMessage("The provider popup was blocked or closed. Allow popups and try again.");
      } else if (description.includes("provider") && description.includes("enabled")) {
        setMessage(
          `${providerLabels[provider]} sign-in is not enabled in Firebase Authentication. Enable the provider in Firebase Console.`,
        );
      } else {
        setMessage(`${providerLabels[provider]} sign-in failed: ${description}`);
      }
      setBusy(false);
    }
  };

  const heading =
    mode === "signup"
      ? "Create your account"
      : mode === "reset"
        ? "Reset your password"
        : "Welcome back";

  const subtitle =
    mode === "signup"
      ? "Create a secure place for every document."
      : mode === "reset"
        ? "We will send a secure reset link to your email."
        : "Please enter your details to sign in.";

  return (
    <main className="login-screen">
      <div className="login-actions">
        <button
          type="button"
          className="login-icon-button"
          aria-label="Go back"
          onClick={() => {
            router.push("/");
          }}
        >
          <ArrowLeft size={18} />
        </button>
        <button
          type="button"
          className="login-icon-button"
          aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
          onClick={toggleTheme}
        >
          {theme === "light" ? <Moon size={18} /> : <Sun size={18} />}
        </button>
      </div>

      <section className="login-card" aria-labelledby="login-title">
        <div className="login-brand" aria-label="SecureDocs">
          <ShieldCheck size={23} strokeWidth={2} />
        </div>

        <div className="login-heading">
          <span className="login-kicker">SECUREDOCS</span>
          <h1 id="login-title">{heading}</h1>
          <p>{subtitle}</p>
        </div>

        {mode !== "reset" && (
          <div className="login-providers" aria-label="Social sign-in">
            <button type="button" onClick={() => void signInWithProvider("apple")} disabled={busy}>
              <span className="provider-mark provider-apple" aria-hidden="true">A</span>
              Apple
            </button>
            <button type="button" onClick={() => void signInWithProvider("google")} disabled={busy}>
              <span className="provider-mark provider-google" aria-hidden="true">G</span>
              Google
            </button>
            <button type="button" onClick={() => void signInWithProvider("linkedin_oidc")} disabled={busy}>
              <span className="provider-mark provider-linkedin" aria-hidden="true">in</span>
              LinkedIn
            </button>
          </div>
        )}

        {mode !== "reset" && <div className="login-divider"><span>OR</span></div>}

        <form className="login-form" onSubmit={submit}>
          <label>
            <span>Email address</span>
            <div className="login-input">
              <Mail size={16} />
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                required
              />
            </div>
          </label>

          {mode !== "reset" && (
            <label>
              <span>Password</span>
              <div className="login-input">
                <LockKeyhole size={16} />
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder={mode === "signup" ? "Create a strong password" : "Enter your password"}
                  autoComplete={mode === "signup" ? "new-password" : "current-password"}
                  minLength={6}
                  required
                />
                <button
                  type="button"
                  className="password-toggle"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword((visible) => !visible)}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </label>
          )}

          {mode === "signin" && (
            <div className="login-options">
              <label className="remember-option">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(event) => setRememberMe(event.target.checked)}
                />
                <span><Check size={11} /></span>
                Remember me
              </label>
              <button type="button" onClick={() => changeMode("reset")}>Forgot password?</button>
            </div>
          )}

          {message && <div className="login-message" role="status">{message}</div>}

          {verificationEmail && verificationEmail === email.trim() && (
            <button
              type="button"
              className="login-resend"
              onClick={() => void resendVerification()}
              disabled={busy}
            >
              {busy ? "Sending..." : "Resend verification email"}
            </button>
          )}

          <LiquidButton className="login-submit" type="submit" disabled={busy}>
            {busy ? (
              <><span className="login-spinner" /> Please wait...</>
            ) : (
              <><KeyRound size={16} />{mode === "signin" ? "Sign in" : mode === "signup" ? "Create account" : "Send reset link"}</>
            )}
          </LiquidButton>
        </form>

        <div className="login-switch">
          {mode === "signin" && (
            <>Don&apos;t have an account yet? <button type="button" onClick={() => changeMode("signup")}>Sign up</button></>
          )}
          {mode === "signup" && (
            <>Already have an account? <button type="button" onClick={() => changeMode("signin")}>Sign in</button></>
          )}
          {mode === "reset" && (
            <button type="button" onClick={() => changeMode("signin")}>Back to sign in</button>
          )}
        </div>

        <div className="login-security-note">
          <ShieldCheck size={13} />
          <span>Private access protected by SecureDocs</span>
        </div>
      </section>
    </main>
  );
}
