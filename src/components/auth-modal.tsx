"use client";

import { useState, type FormEvent } from "react";
import type { User } from "@supabase/supabase-js";
import { CheckCircle2, KeyRound, LogOut, Mail, ShieldCheck, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  DEFAULT_AUTH_EMAIL_NOTICE,
  isEmailNotConfirmed,
  resendSignupConfirmation,
} from "@/lib/supabase/auth-email";
import { LiquidButton } from "@/components/ui/liquid-glass-button";
import { pulseSpace } from "@/lib/space-store";

type AuthModalProps = {
  open: boolean;
  user: User | null;
  onClose: () => void;
  onUserChange: (user: User | null) => void;
};

export default function AuthModal({
  open,
  user,
  onClose,
  onUserChange,
}: AuthModalProps) {
  const [mode, setMode] = useState<"signin" | "signup" | "reset">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [verificationEmail, setVerificationEmail] = useState("");

  if (!open) return null;

  const changeMode = (nextMode: "signin" | "signup" | "reset") => {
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
          onUserChange(data.user);
          pulseSpace("secured", 1200);
          setMessage("Your SecureDocs account is ready.");
        } else {
          setVerificationEmail(email.trim());
          setMessage(`Verification email requested. ${DEFAULT_AUTH_EMAIL_NOTICE}`);
        }
        return;
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) throw error;
      setVerificationEmail("");
      onUserChange(data.user);
      pulseSpace("secured", 1200);
      setMessage("Signed in successfully.");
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
  }

  const signOut = async () => {
    setBusy(true);
    setMessage("");
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      onUserChange(null);
      setMessage("Signed out.");
    } catch (error) {
      pulseSpace("error", 1300);
      setMessage(error instanceof Error ? error.message : "Could not sign out.");
    } finally {
      setBusy(false);
    }
  };

  const displayName =
    user?.user_metadata?.full_name ||
    user?.email?.split("@")[0] ||
    "SecureDocs account";

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section className="auth-modal" role="dialog" aria-modal="true" aria-labelledby="auth-title">
        <button className="modal-close" aria-label="Close dialog" onClick={onClose}>
          <X size={18} />
        </button>

        {user ? (
          <>
            <div className="auth-icon"><ShieldCheck size={22} /></div>
            <div className="modal-kicker">SECUREDOCS ACCOUNT</div>
            <h2 id="auth-title">{displayName}</h2>
            <p className="auth-description">{user.email}</p>
            <div className="auth-session"><CheckCircle2 size={16} /><span>Signed in securely</span></div>
            {message && <div className="auth-message">{message}</div>}
            <LiquidButton className="primary-button auth-submit" disabled={busy} onClick={signOut}>
              <LogOut size={15} /> {busy ? "Signing out..." : "Sign out"}
            </LiquidButton>
          </>
        ) : (
          <>
            <div className="auth-icon"><KeyRound size={22} /></div>
            <div className="modal-kicker">WELCOME TO SECUREDOCS</div>
            <h2 id="auth-title">
              {mode === "signin" && "Sign in"}
              {mode === "signup" && "Create account"}
              {mode === "reset" && "Reset password"}
            </h2>
            <p className="auth-description">
              {mode === "signin"
                ? "Access your private document workspace."
                : mode === "signup"
                  ? "Create a secure account for your documents."
                  : "Receive a secure password reset link."}
            </p>

            <form className="auth-form" onSubmit={submit}>
              <label>
                <span>Email address</span>
                <div className="auth-input-wrap">
                  <Mail size={15} />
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
                  <input
                    type="password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="At least 6 characters"
                    autoComplete={mode === "signup" ? "new-password" : "current-password"}
                    minLength={6}
                    required
                  />
                </label>
              )}

              {message && <div className="auth-message">{message}</div>}

              {verificationEmail && verificationEmail === email.trim() && (
                <button
                  type="button"
                  className="auth-resend"
                  onClick={() => void resendVerification()}
                  disabled={busy}
                >
                  {busy ? "Sending..." : "Resend verification email"}
                </button>
              )}

              <LiquidButton className="primary-button auth-submit" type="submit" disabled={busy}>
                {busy
                  ? "Please wait..."
                  : mode === "signin"
                    ? "Sign in"
                    : mode === "signup"
                      ? "Create account"
                      : "Send reset link"}
              </LiquidButton>
            </form>

            <div className="auth-switch">
              {mode === "signin" && (
                <>
                  <button onClick={() => changeMode("signup")}>Create account</button>
                  <button onClick={() => changeMode("reset")}>Forgot password?</button>
                </>
              )}
              {mode === "signup" && (
                <button onClick={() => changeMode("signin")}>Already have an account? Sign in</button>
              )}
              {mode === "reset" && (
                <button onClick={() => changeMode("signin")}>Back to sign in</button>
              )}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
