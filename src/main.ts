/**
 * Entry Point
 * Usage: npm start stripe.com
 */

import dotenv from "dotenv";
dotenv.config();

import { runPipeline } from "./services/pipeline.js";

async function main(): Promise<void> {
  const domain = process.argv[2];

  if (!domain) {
    console.error("Usage: npm start <domain>");
    console.error("Example: npm start stripe.com");
    process.exit(1);
  }

  // Clean domain input (strip protocol if provided)
  const cleanDomain = domain
    .replace(/^https?:\/\//, "")
    .replace(/\/+$/, "")
    .toLowerCase();

  console.log("\n╔══════════════════════════════════════╗");
  console.log("║    Outreach Pipeline                 ║");
  console.log("╚══════════════════════════════════════╝");

  const env = process.env.NODE_ENV || "development";
  console.log(`\nEnvironment: ${env}`);
  if (env !== "production") {
    console.log("Mail Provider: MailHog (localhost:8025)");
  } else {
    console.log("Mail Provider: Brevo SMTP");
  }

  await runPipeline(cleanDomain);
}

main().catch((error) => {
  console.error("\nFatal error:", error.message);
  process.exit(1);
});
