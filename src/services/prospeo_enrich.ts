/**
 * Prospeo Enrich Service
 * Finds verified emails using Prospeo's enrich-person endpoint.
 * Does not fetch mobile numbers to conserve resources.
 */

const PROSPEO_API_BASE = "https://api.prospeo.io";

export interface VerifiedContact {
  name: string;
  role: string;
  email: string;
  companyDomain: string;
  companyName: string;
  linkedinUrl: string;
}

export async function enrichEmail(contact: {
  name: string;
  role: string;
  linkedinUrl: string;
  companyDomain: string;
  companyName: string;
}): Promise<VerifiedContact | null> {
  const apiKey = process.env.PROSPEO_API_KEY;
  if (!apiKey) {
    console.error("  ✗ PROSPEO_API_KEY not set");
    return null;
  }

  try {
    const response = await fetch(`${PROSPEO_API_BASE}/enrich-person`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-KEY": apiKey,
      },
      body: JSON.stringify({
        data: {
          linkedin_url: contact.linkedinUrl,
        },
        // Request only verified email, no mobile to save resources
        only_verified_email: true,
        enrich_mobile: false,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(
        `  ✗ Prospeo Enrich API error for ${contact.name} (${response.status}): ${errorText}`
      );
      return null;
    }

    const data = await response.json();
    const person = data.person;

    if (!person || !person.email) {
      return null;
    }

    const emailStr = typeof person.email === "object" ? person.email.email : person.email;
    if (!emailStr) {
      return null;
    }

    return {
      name: contact.name,
      role: contact.role,
      email: emailStr,
      companyDomain: contact.companyDomain,
      companyName: contact.companyName,
      linkedinUrl: contact.linkedinUrl,
    };
  } catch (error: any) {
    console.error(
      `  ✗ Prospeo Enrich request failed for ${contact.name}: ${error.message}`
    );
    return null;
  }
}
