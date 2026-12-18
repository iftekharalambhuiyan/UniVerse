import nodemailer from "nodemailer";
import { Resend } from "resend";
import { q } from "./db";
import { fail, hashCode, newCode } from "./http";

const DEFAULT_RESEND_FROM = "UniVerse BD <onboarding@resend.dev>";
const DEFAULT_GMAIL_USER = "universebdofficial@gmail.com";

function escapeHtml(text: string) {
  return text.replace(/[&<>"']/g, (ch) => {
    switch (ch) {
      case "&":
        return "&amp;";
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case '"':
        return "&quot;";
      default:
        return "&#39;";
    }
  });
}

export type CodePurpose = "verify" | "reset";

function buildOtpMessage(email: string, code: string, purpose: CodePurpose = "verify") {
  const reset = purpose === "reset";
  const subject = reset ? "Reset your UniVerse BD password" : "Your UniVerse BD verification code";
  const text = reset
    ? `Your UniVerse BD password reset code is ${code}.\n\nThis code expires in 10 minutes. If you didn't ask to reset your password, ignore this email; your password stays the same.`
    : `Your UniVerse BD verification code is ${code}.\n\nThis code expires in 10 minutes. If you didn't request this, you can safely ignore this email.`;
  const heading = reset ? "Reset your password" : "Verify your university email";
  const intro = reset
    ? `Enter this 6-digit code on the sign-in page to choose a new password for <strong>${escapeHtml(email)}</strong>:`
    : `Enter this 6-digit code to finish creating your account for <strong>${escapeHtml(email)}</strong>:`;
  const footer = reset
    ? "This code expires in 10 minutes. If you didn't ask to reset your password, ignore this email; your password stays the same."
    : "This code expires in 10 minutes. If you didn't request it, you can safely ignore this email.";
  const html = `<div style="font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#0f172a;background:#ffffff">
  <p style="margin:0 0 12px;font-size:14px;font-weight:600;color:#1d4ed8">UniVerse BD</p>
  <h1 style="margin:0 0 12px;font-size:20px;font-weight:600">${heading}</h1>
  <p style="margin:0 0 20px;font-size:15px;line-height:1.5;color:#475569">${intro}</p>
  <div style="margin:0 0 20px;padding:16px 20px;border-radius:12px;background:#eff6ff;border:1px solid #bfdbfe;text-align:center;font-size:32px;font-weight:700;letter-spacing:0.25em;color:#1d4ed8">${code}</div>
  <p style="margin:0;font-size:13px;line-height:1.5;color:#64748b">${footer}</p>
</div>`;
  return { subject, text, html };
}

async function deliverOtpEmail(email: string, code: string, purpose: CodePurpose) {
  const { subject, text, html } = buildOtpMessage(email, code, purpose);

  // Prefer Gmail SMTP (App Password) when SMTP_PASS is configured, defaulting to universebdofficial@gmail.com
  const smtpUser = process.env.SMTP_USER?.trim() || DEFAULT_GMAIL_USER;
  const smtpPass = process.env.SMTP_PASS?.replace(/\s+/g, "");
  if (smtpUser && smtpPass) {
    try {
      const host = process.env.SMTP_HOST?.trim() || "smtp.gmail.com";
      const port = Number(process.env.SMTP_PORT || 465);
      const transporter = nodemailer.createTransport({
        host,
        port,
        secure: port === 465,
        auth: { user: smtpUser, pass: smtpPass },
      });
      await transporter.sendMail({
        from: process.env.SMTP_FROM?.trim() || `UniVerse BD <${smtpUser}>`,
        to: email,
        subject,
        text,
        html,
      });
      return;
    } catch (error) {
      console.error("[otp] SMTP delivery failed:", error);
      fail(502, "Could not send verification email. Try again.");
    }
  }

  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    if (process.env.NODE_ENV !== "production") {
      console.log(`[otp] ${email}: ${code}`);
      return;
    }
    fail(500, "Email delivery is not configured.");
  }

  const from = process.env.RESEND_FROM?.trim() || DEFAULT_RESEND_FROM;
  const resend = new Resend(apiKey);
  const { error } = await resend.emails.send({ from, to: email, subject, text, html });

  if (error) {
    console.error("[otp] Resend delivery failed:", error);
    fail(502, "Could not send verification email. Try again.");
  }
}

export type PendingSignup = {
  email: string;
  username: string;
  name: string;
  university: string;
  department: string;
  year: string;
  passwordHash: string;
  gender: string;
};

// Failed tries carry over a resend until the code row expires, so resending never gives more than 5 guesses per 10 minutes.
export async function sendCode(email: string, pending?: PendingSignup | null, purpose: CodePurpose = "verify") {
  const code = newCode();
  const sent = await q(
    `INSERT INTO otp_codes (email, code_hash, attempts, expires_at, pending, purpose)
     VALUES ($1, $2, 0, now() + interval '10 minutes', $3::jsonb, $4)
     ON CONFLICT (email) DO UPDATE SET
       code_hash=$2,
       purpose=$4,
       expires_at=now() + interval '10 minutes',
       pending=COALESCE($3::jsonb, otp_codes.pending),
       attempts = CASE WHEN otp_codes.expires_at < now() THEN 0 ELSE otp_codes.attempts END
     WHERE otp_codes.attempts < 5 OR otp_codes.expires_at < now() RETURNING 1`,
    [email, hashCode(code), pending ? JSON.stringify(pending) : null, purpose],
  );
  if (!sent.length) fail(429, "Too many wrong codes. Try again in 10 minutes.");
  await deliverOtpEmail(email, code, purpose);
}

export async function checkCode(email: string, code: string, purpose: CodePurpose = "verify"): Promise<PendingSignup | null> {
  const [o] = await q<{ code_hash: string; attempts: number; ok: boolean; pending: PendingSignup | null }>(
    "UPDATE otp_codes SET attempts=attempts+1 WHERE email=$1 AND purpose=$2 RETURNING code_hash, attempts, expires_at>now() AS ok, pending",
    [email, purpose],
  );
  if (!o || !o.ok || o.attempts > 5) fail(400, "That code has expired. Request a new one.");
  if (o.code_hash !== hashCode(code)) fail(400, "That code is wrong.");
  await q("DELETE FROM otp_codes WHERE email=$1", [email]);
  return o.pending ?? null;
}
