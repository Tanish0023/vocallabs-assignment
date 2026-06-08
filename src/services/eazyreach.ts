/**
 * Eazyreach Service
 * Resolves verified work emails from LinkedIn URLs.
 * One email per company.
 *
 * API: https://api.superflow.run/b2b/
 * Auth flow: POST /createAuthToken with clientId + clientSecret → Bearer token
 * Email:     POST /linkedin-emails with linkedinUrl → email
 */

const EAZYREACH_API_BASE = "https://api.superflow.run/b2b";

export interface VerifiedContact {
  name: string;
  role: string;
  email: string;
  companyDomain: string;
  companyName: string;
  linkedinUrl: string;
}

// Cache the auth token for the lifetime of the process
let cachedAuthToken: string | null = null;

async function getAuthToken(): Promise<string | null> {
  if (cachedAuthToken) return cachedAuthToken;

  const clientId = process.env.EAZYREACH_CLIENT_ID;
  const clientSecret = process.env.EAZYREACH_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    console.error("  ✗ EAZYREACH_CLIENT_ID or EAZYREACH_CLIENT_SECRET not set");
    return null;
  }

  try {
    const response = await fetch(`${EAZYREACH_API_BASE}/createAuthToken/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ clientId, clientSecret }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`  ✗ Eazyreach auth failed (${response.status}): ${errorText}`);
      return null;
    }

    const data = await response.json();
    cachedAuthToken = data.authToken || data.auth_token || data.token || null;

    if (!cachedAuthToken) {
      console.error("  ✗ Eazyreach auth returned no token");
      return null;
    }

    return cachedAuthToken;
  } catch (error: any) {
    console.error(`  ✗ Eazyreach auth request failed: ${error.message}`);
    return null;
  }
}

export async function resolveEmail(contact: {
  name: string;
  role: string;
  linkedinUrl: string;
  companyDomain: string;
  companyName: string;
}): Promise<VerifiedContact | null> {
  const authToken = await getAuthToken();
  if (!authToken) return null;

  try {
    // The API expects the LinkedIn URL without the protocol prefix
    const linkedinUrl = contact.linkedinUrl
      .replace(/^https?:\/\//, "")
      .replace(/\/$/, "");

    const response = await fetch(`${EAZYREACH_API_BASE}/linkedin-emails`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({ linkedinUrl }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(
        `  ✗ Eazyreach API error for ${contact.name} (${response.status}): ${errorText}`
      );
      return null;
    }

    const data = await response.json();

    if (!data.success) {
      return null;
    }

    const email = data.email || null;

    if (!email) {
      return null;
    }

    return {
      name: contact.name,
      role: contact.role,
      email,
      companyDomain: contact.companyDomain,
      companyName: contact.companyName,
      linkedinUrl: contact.linkedinUrl,
    };
  } catch (error: any) {
    console.error(
      `  ✗ Eazyreach request failed for ${contact.name}: ${error.message}`
    );
    return null;
  }
}
