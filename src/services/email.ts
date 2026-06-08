/**
 * Email Service
 * Single service that sends emails via Nodemailer.
 * Development: MailHog (localhost:1025)
 * Production: Brevo SMTP
 */

import nodemailer from "nodemailer";
import type { VerifiedContact } from "./prospeo_enrich.js";

export interface OutreachEmail {
  contact: VerifiedContact;
  subject: string;
  body: string;
}

function getCompanyNameFromDomain(domain: string): string {
  if (!domain) return "Our";
  const part = domain.split(".")[0];
  if (!part) return domain;
  return part.charAt(0).toUpperCase() + part.slice(1);
}

export function generateStaticEmail(
  contact: VerifiedContact,
  senderCompanyDomain: string
): OutreachEmail {
  let companyName = contact.companyName || contact.companyDomain;
  if (companyName.endsWith(".")) {
    companyName = companyName.slice(0, -1);
  }
  const senderName = getCompanyNameFromDomain(senderCompanyDomain);

  const subject = `Quick question regarding ${companyName}`;
  const body = `Hi ${contact.name},

I hope you're having a great week.

I was looking at companies in your space and came across ${companyName}. I noticed you are the ${contact.role} there.

We have been building some tools at ${senderCompanyDomain} that help companies like yours streamline their operations and scale faster. I'd love to learn more about your current goals and see if there might be a fit to collaborate.

Do you have 10 minutes for a brief introductory chat next Tuesday or Thursday?

Best regards,

The ${senderName} Team
${senderCompanyDomain}`;

  return {
    contact,
    subject,
    body,
  };
}

function createTransporter(): nodemailer.Transporter {
  const isDev = process.env.NODE_ENV !== "production";

  if (isDev) {
    // MailHog SMTP
    return nodemailer.createTransport({
      host: "localhost",
      port: 1025,
      secure: false,
    });
  }

  // Brevo SMTP (Production)
  return nodemailer.createTransport({
    host: "smtp-relay.brevo.com",
    port: 587,
    secure: false,
    auth: {
      user: process.env.BREVO_API_KEY || "",
      pass: process.env.BREVO_SMTP_KEY || "",
    },
  });
}

export async function sendEmail(email: OutreachEmail): Promise<boolean> {
  try {
    const transporter = createTransporter();

    const isDev = process.env.NODE_ENV !== "production";
    const from = isDev
      ? "outreach@localhost"
      : process.env.BREVO_SENDER_EMAIL || "outreach@yourdomain.com";

    await transporter.sendMail({
      from,
      to: email.contact.email,
      subject: email.subject,
      text: email.body,
    });

    return true;
  } catch (error: any) {
    console.error(
      `  ✗ Failed to send email to ${email.contact.email}: ${error.message}`
    );
    return false;
  }
}
