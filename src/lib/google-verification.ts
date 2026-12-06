
export type VerificationStatus =
  | "VERIFIED"
  | "CAUTION"
  | "UNVERIFIED";

export type CompanyVerification = {
  companyName: string | null;
  status: VerificationStatus;
  score: number;
  checks: {
    label: string;
    status: "PASS" | "WARNING" | "UNKNOWN";
    details: string;
  }[];
  searchQueries: string[];
  disclaimer: string;
};

type VerificationInput = {
  companyName?: string;
  emails?: string[];
  offerText: string;
};

function normalizeDomain(email: string) {
  const parts = email.trim().toLowerCase().split("@");
  return parts.length === 2 ? parts[1] : null;
}

function extractWebsiteDomain(text: string) {
  const match = text.match(
    /\b(?:https?:\/\/)?(?:www\.)?([a-z0-9-]+(?:\.[a-z0-9-]+)+)\b/i
  );

  if (!match) return null;

  const domain = match[1].toLowerCase();

  const ignored = [
    "gmail.com",
    "yahoo.com",
    "outlook.com",
    "hotmail.com",
    "example.com",
    "example.invalid",
  ];

  return ignored.includes(domain) ? null : domain;
}

function isPersonalEmail(domain: string) {
  return [
    "gmail.com",
    "yahoo.com",
    "outlook.com",
    "hotmail.com",
    "rediffmail.com",
    "icloud.com",
    "protonmail.com",
  ].includes(domain);
}

function buildSearchQueries(
  companyName: string | undefined,
  offerText: string
) {
  if (!companyName) return [];

  return [
    `"${companyName}" official website`,
    `"${companyName}" careers recruitment`,
    `"${companyName}" scam fraud complaints`,
    `"${companyName}" fake job offer`,
  ];
}

export function verifyCompany(
  input: VerificationInput
): CompanyVerification {
  const companyName = input.companyName?.trim() || null;

  const checks: CompanyVerification["checks"] = [];

  const emails = input.emails ?? [];

  const emailDomains = [
    ...new Set(
      emails
        .map(normalizeDomain)
        .filter((domain): domain is string => Boolean(domain))
    ),
  ];

  const websiteDomain = extractWebsiteDomain(input.offerText);

  if (companyName) {
    checks.push({
      label: "Company name",
      status: "UNKNOWN",
      details:
        "Company name extracted. Independent business registration and ownership have not yet been verified.",
    });
  } else {
    checks.push({
      label: "Company identity",
      status: "WARNING",
      details:
        "No reliable company name could be identified from the offer.",
    });
  }

  if (emails.length === 0) {
    checks.push({
      label: "Recruiter email",
      status: "UNKNOWN",
      details: "No recruiter email address was detected.",
    });
  } else {
    const personalDomains = emailDomains.filter(isPersonalEmail);

    if (personalDomains.length > 0) {
      checks.push({
        label: "Recruiter email domain",
        status: "WARNING",
        details:
          "A personal email provider was detected. Ask for confirmation through an independently verified company contact.",
      });
    } else {
      checks.push({
        label: "Recruiter email domain",
        status: "UNKNOWN",
        details:
          "A non-personal email domain was found, but its ownership by the claimed company has not been verified.",
      });
    }
  }

  if (websiteDomain) {
    checks.push({
      label: "Website mentioned",
      status: "UNKNOWN",
      details:
        `The offer mentions ${websiteDomain}. Its ownership and relationship to the claimed company have not been verified.`,
    });
  } else {
    checks.push({
      label: "Official website",
      status: "UNKNOWN",
      details:
        "No identifiable company website was found in the offer text.",
    });
  }

  const warningCount = checks.filter(
    (check) => check.status === "WARNING"
  ).length;

  const unknownCount = checks.filter(
    (check) => check.status === "UNKNOWN"
  ).length;

  const score = Math.max(
    0,
    100 - warningCount * 25 - unknownCount * 10
  );

  const status: VerificationStatus =
    warningCount > 0
      ? "CAUTION"
      : "UNVERIFIED";

  return {
    companyName,
    status,
    score,
    checks,
    searchQueries: buildSearchQueries(
      companyName ?? undefined,
      input.offerText
    ),
    disclaimer:
      "This is a preliminary local verification. No live Google search, government registry lookup, or independent company authentication has been performed.",
  };
}
