/**
 * Ocean.io Service
 * Finds similar companies given a seed domain.
 * Limits results to 5 companies to conserve API credits.
 */

const OCEAN_API_BASE = "https://api.ocean.io/v3";

export interface SimilarCompany {
  domain: string;
  name: string;
}

export async function findSimilarCompanies(
  seedDomain: string
): Promise<SimilarCompany[]> {
  const token = process.env.OCEAN_API_TOKEN;
  if (!token) {
    console.error("  ✗ OCEAN_API_TOKEN not set");
    return [];
  }

  try {
    const response = await fetch(`${OCEAN_API_BASE}/search/companies`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Api-Token": token,
      },
      body: JSON.stringify({
        size: 5,
        fields: ["domain", "name"],
        companiesFilters: {
          lookalikeDomains: [seedDomain],
        },
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(
        `  ✗ Ocean.io API error (${response.status}): ${errorText}`
      );
      return [];
    }

    const data = await response.json();

    const companies: SimilarCompany[] = (data.companies || [])
      .slice(0, 5)
      .map((entry: any) => ({
        domain: entry.company?.domain || entry.domain || "",
        name: entry.company?.name || entry.name || "",
      }))
      .filter((c: SimilarCompany) => c.domain);

    return companies;
  } catch (error: any) {
    console.error(`  ✗ Ocean.io request failed: ${error.message}`);
    return [];
  }
}
