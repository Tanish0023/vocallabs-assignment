/**
 * Prospeo Service
 * Finds one high-level decision maker per company.
 * Preferred roles: CEO, Founder, CTO, VP Engineering.
 *
 * Workflow:
 *   1. search-person — find people by company domain + role filter
 *   2. Returns person_id, name, linkedin_url, current_job_title
 */

const PROSPEO_API_BASE = "https://api.prospeo.io";

export interface DecisionMaker {
  name: string;
  role: string;
  linkedinUrl: string;
  companyDomain: string;
  companyName: string;
}

export async function findDecisionMaker(
  companyDomain: string,
  companyName: string
): Promise<DecisionMaker | null> {
  const apiKey = process.env.PROSPEO_API_KEY;
  if (!apiKey) {
    console.error("  ✗ PROSPEO_API_KEY not set");
    return null;
  }

  try {
    const response = await fetch(`${PROSPEO_API_BASE}/search-person`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-KEY": apiKey,
      },
      body: JSON.stringify({
        filters: {
          company: {
            websites: {
              include: [companyDomain],
            },
          },
          person_job_title: {
            include: ["CEO", "Founder", "CTO", "VP Engineering"],
            match_mode: "SIMILAR",
          },
        },
      }),
    });

    if (!response.ok) {
      if (response.status === 400) {
        return null;
      }
      const errorText = await response.text();
      console.error(
        `  ✗ Prospeo API error for ${companyDomain} (${response.status}): ${errorText}`
      );
      return null;
    }

    const data = await response.json();

    const rawResults = data.results || data.data || data.records || [];
    const people = rawResults.map((r: any) => r.person || r);

    if (people.length === 0) {
      return null;
    }

    const best = people[0];

    const linkedinUrl =
      best.linkedin_url || best.linkedin || best.profile_url || "";

    if (!linkedinUrl) {
      return null;
    }

    const name =
      best.full_name ||
      `${best.first_name || ""} ${best.last_name || ""}`.trim();

    return {
      name,
      role: best.current_job_title || best.title || best.job_title || "Unknown",
      linkedinUrl,
      companyDomain,
      companyName,
    };
  } catch (error: any) {
    console.error(
      `  ✗ Prospeo request failed for ${companyDomain}: ${error.message}`
    );
    return null;
  }
}
