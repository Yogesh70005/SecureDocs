import { createClient } from "@/lib/supabase/client";

export const DEFAULT_AUTH_EMAIL_NOTICE =
  "Supabase's default email service only sends to project team addresses and is limited to 2 emails per hour. Other recipients need custom SMTP.";

export async function resendSignupConfirmation(
  email: string,
  redirectTo: string,
): Promise<void> {
  const { error } = await createClient().auth.resend({
    type: "signup",
    email: email.trim(),
    options: { emailRedirectTo: redirectTo },
  });

  if (error) throw error;
}

export function isEmailNotConfirmed(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "email_not_confirmed"
  );
}
