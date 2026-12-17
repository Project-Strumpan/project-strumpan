import nodemailer, { type Transporter } from "nodemailer";

let transporter: Transporter | null = null;

export function isMailConfigured(): boolean {
  return Boolean(
    process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASSWORD && process.env.MAIL_FROM
  );
}

function getTransporter(): Transporter {
  if (!transporter) {
    // Loopia: mailcluster.loopia.se, 587 (STARTTLS) or 465 (SSL)
    const port = Number(process.env.SMTP_PORT) || 587;
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      requireTLS: port !== 465, // never send the password unencrypted
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD },
    });
  }
  return transporter;
}

export async function sendMail(mail: { to: string; subject: string; text: string; html?: string }) {
  if (!isMailConfigured()) {
    throw new Error("MAIL_NOT_CONFIGURED");
  }
  return getTransporter().sendMail({ from: process.env.MAIL_FROM, ...mail });
}
