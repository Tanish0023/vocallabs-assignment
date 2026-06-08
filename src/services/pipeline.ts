/**
 * Pipeline Orchestrator
 * Executes the full outreach pipeline:
 *   Seed Domain → Ocean.io → Prospeo → Eazyreach → Static Email → Safety Check → Send
 */

import * as readline from "readline";
import { findSimilarCompanies } from "./ocean.js";
import { findDecisionMaker, type DecisionMaker } from "./prospeo.js";
import { enrichEmail, type VerifiedContact } from "./prospeo_enrich.js";
import { sendEmail, generateStaticEmail, type OutreachEmail } from "./email.js";

function askUser(question: string): Promise<string> {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.trim().toLowerCase());
    });
  });
}

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function runPipeline(seedDomain: string): Promise<void> {
  console.log(`\nInput Domain:\n  ${seedDomain}\n`);

  // ── Step 1: Find similar companies ──
  console.log("Finding similar companies...");
  const companies = await findSimilarCompanies(seedDomain);
  if (companies.length === 0) {
    console.log("  ✗ No similar companies found. Pipeline terminated.");
    return;
  }
  console.log(`  ✓ ${companies.length} found\n`);

  // ── Step 2: Find decision makers ──
  console.log("Finding decision makers...");
  const decisionMakers: DecisionMaker[] = [];
  for (let i = 0; i < companies.length; i++) {
    if (i > 0) await delay(1500);
    const dm = await findDecisionMaker(companies[i].domain, companies[i].name);
    if (dm) {
      decisionMakers.push(dm);
    }
  }
  if (decisionMakers.length === 0) {
    console.log("  ✗ No decision makers found. Pipeline terminated.");
    return;
  }
  console.log(`  ✓ ${decisionMakers.length} found\n`);

  // ── Step 3: Resolve verified emails ──
  console.log("Resolving emails...");
  const verifiedContacts: VerifiedContact[] = [];
  for (let i = 0; i < decisionMakers.length; i++) {
    if (i > 0) await delay(1500);
    const contact = await enrichEmail(decisionMakers[i]);
    if (contact) {
      verifiedContacts.push(contact);
    }
  }
  if (verifiedContacts.length === 0) {
    console.log("  ✗ No emails verified. Pipeline terminated.");
    return;
  }
  console.log(`  ✓ ${verifiedContacts.length} verified\n`);

  // ── Step 4: Generate outreach emails ──
  console.log("Generating outreach...");
  const emails: OutreachEmail[] = [];
  for (let i = 0; i < verifiedContacts.length; i++) {
    const email = generateStaticEmail(verifiedContacts[i], seedDomain);
    emails.push(email);
  }
  if (emails.length === 0) {
    console.log("  ✗ No emails generated. Pipeline terminated.");
    return;
  }
  console.log(`  ✓ completed\n`);

  // ── Step 5: Safety check ──
  console.log("Ready to send.\n");
  console.log(`Companies Found: ${companies.length}`);
  console.log(`Verified Contacts: ${verifiedContacts.length}`);
  console.log(`Emails Ready: ${emails.length}`);
  console.log("--------------------------------");

  for (const email of emails) {
    console.log(`\n${email.contact.name}`);
    console.log(`${email.contact.role}`);
    console.log(`${email.contact.companyDomain}`);
    console.log(`\n${email.contact.email}`);
    console.log(`\nSubject:\n${email.subject}`);
    console.log(`\nBody:\n${email.body}`);
    console.log("\n--------------------------------");
  }

  const answer = await askUser("\nSend emails? (y/n) ");

  if (answer !== "y") {
    console.log("\nTerminated. No emails sent.");
    return;
  }

  // ── Step 6: Send emails ──
  console.log("");
  for (const email of emails) {
    const success = await sendEmail(email);
    if (success) {
      console.log(`  ✓ Email sent to ${email.contact.email}`);
    } else {
      console.log(`  ✗ Failed to send to ${email.contact.email}`);
    }
  }

  console.log("\nPipeline completed.");
}
