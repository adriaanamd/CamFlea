import nodemailer from "npm:nodemailer@^9";

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

export function mfaEmailHtml(code: string) {
  const safeCode = escapeHtml(code);
  return `<!doctype html>
<html lang="en">
  <body style="margin:0;background:#f6f2ea;color:#18211d;font-family:Arial,Helvetica,sans-serif">
    <div style="padding:36px 16px">
      <table role="presentation" style="width:100%;max-width:560px;margin:0 auto;background:#fffdf8;border:1px solid #ded8ca;border-radius:18px;overflow:hidden">
        <tr><td style="padding:28px 32px 20px;background:#173d32;color:#fffdf8">
          <div style="font-size:13px;letter-spacing:2px;font-weight:700">CAMFLEA</div>
          <h1 style="margin:18px 0 0;font-size:28px;line-height:1.15">Confirm your sign-in</h1>
        </td></tr>
        <tr><td style="padding:32px">
          <p style="margin:0 0 18px;font-size:16px;line-height:1.6">Use this six-digit code to finish signing in to your CamFlea account:</p>
          <div style="margin:24px 0;padding:18px;border:1px solid #d8cdbb;border-radius:12px;background:#f4eee4;text-align:center;font-size:34px;letter-spacing:9px;font-weight:700;color:#173d32">${safeCode}</div>
          <p style="margin:0;font-size:14px;line-height:1.6;color:#5f6b64">This code expires in 10 minutes and can be used once. If you did not try to sign in, you can safely ignore this email and consider changing your password.</p>
          <p style="margin:26px 0 0;font-size:14px;line-height:1.6;color:#5f6b64">CamFlea Marketplace<br>Campus-to-campus, made safer.</p>
        </td></tr>
      </table>
    </div>
  </body>
</html>`;
}

export async function sendMfaEmail(to: string, code: string) {
  const user = Deno.env.get("GMAIL_SMTP_USER");
  const password = Deno.env.get("GMAIL_SMTP_APP_PASSWORD");
  const from = Deno.env.get("GMAIL_SMTP_FROM") || user;
  if (!user || !password || !from) {
    throw new Error("Email delivery is not configured.");
  }

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user,
      pass: password,
    },
  });
  await transporter.sendMail({
    from,
    to,
    subject: `${code} is your CamFlea sign-in code`,
    text: `Your CamFlea sign-in code is ${code}. It expires in 10 minutes and can be used once.`,
    html: mfaEmailHtml(code),
  });
}
