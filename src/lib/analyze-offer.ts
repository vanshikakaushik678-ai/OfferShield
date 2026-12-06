
export type RiskLevel =
  | "LOW"
  | "MEDIUM"
  | "HIGH"
  | "CRITICAL"
  | "UNKNOWN";

export type OfferIndicator = {
  title: string;
  explanation: string;
  severity: RiskLevel;
  evidence: string | null;
};

export type ExtractedOfferDetails = {
  emails: string[];
  phones: string[];
  salaryMentions: string[];
  channels: string[];
};

export type OfferAnalysisResult = {
  riskScore: number;
  riskLevel: RiskLevel;
  confidence: number;
  verdict: string;
  summary: string;
  companyName?: string;
  roleTitle?: string;
  indicators: OfferIndicator[];
  actions: string[];
  checksPassed: string[];
  extracted: ExtractedOfferDetails;
};

type RiskRule = {
  title: string;
  explanation: string;
  severity: Exclude<RiskLevel, "UNKNOWN" | "LOW">;
  patterns: RegExp[];
};

const severityPoints: Record<RiskLevel, number> = {
  LOW: 0,
  MEDIUM: 18,
  HIGH: 32,
  CRITICAL: 48,
  UNKNOWN: 0,
};

const taskFeeExplanation =
  "A task submission or review fee is mentioned. This is not automatically proof of recruitment fraud. Verify the official fee policy, refund terms, services provided, and payment recipient independently before paying.";

const riskRules: RiskRule[] = [
  {
    title: "Task submission or review fee",
    severity: "MEDIUM",
    explanation: taskFeeExplanation,
    patterns: [
      /\b(task submission|task review|task evaluation|assignment review|assignment evaluation)\b.{0,80}\b(fee|fees|charge|charges)\b/gi,
      /\b(fee|fees|charge|charges)\b.{0,80}\b(task submission|task review|task evaluation|assignment review|assignment evaluation)\b/gi,
      /\b(task submission|task review|assignment review)\b.{0,60}\b(₹|rs\.?|inr)\s?[\d,]+\b/gi,
    ],
  },
  {
    title: "Upfront payment request",
    severity: "CRITICAL",
    explanation:
      "The offer requests payment to secure selection, employment, onboarding, or joining. Verify the demand through independently published company contact details. Never pay a recruiter into a personal account.",
    patterns: [
      /\b(registration|joining|security|onboarding|application|interview|verification|documentation|refundable|kit|uniform)\s+(fee|fees|charge|charges|deposit|payment|amount)\b/gi,
      /\b(pay|paying|transfer|deposit|submit|send)\b.{0,50}\b(registration fee|joining fee|security deposit|onboarding fee|application fee|interview fee|selection fee|job confirmation fee)\b/gi,
      /\b(refundable|non[- ]refundable)\s+(registration|joining|security|onboarding|application)\s+(fee|deposit|amount|payment|charge)\b/gi,
      /\b(pay\s+(rs\.?|inr|₹)?\s?[\d,]+\s?(to secure|to confirm|for selection|before joining))\b/gi,
      /\b(₹|rs\.?|inr)\s?[\d,]+\s?(registration|joining|security|onboarding)\s+(fee|deposit|charge)\b/gi,
      /\b(रजिस्ट्रेशन फीस|जॉइनिंग फीस|सुरक्षा जमा|पैसे भेजो|पैसे जमा करो)\b/gi,
    ],
  },
  {
    title: "Sensitive financial information request",
    severity: "CRITICAL",
    explanation:
      "Requests for OTP, UPI PIN, CVV, net-banking passwords, ATM PIN, or complete card credentials are dangerous. Never share these with a recruiter.",
    patterns: [
      /\b(share|send|provide|tell|enter|submit|verify|confirm)\b.{0,40}\b(otp|one[- ]time password|upi pin|cvv|atm pin|net ?banking password|card password)\b/gi,
      /\b(otp भेजो|upi pin|cvv|atm pin|बैंक पासवर्ड)\b/gi,
      /\b(enter|share|send)\b.{0,30}\b(card number|card details|banking password)\b/gi,
    ],
  },
  {
    title: "Payment to a personal wallet or crypto",
    severity: "CRITICAL",
    explanation:
      "Recruitment-related payments to personal wallets, UPI IDs, or cryptocurrency accounts are strong warning signs.",
    patterns: [
      /\b(send|transfer|pay|deposit)\b.{0,50}\b(gpay|google pay|phonepe|paytm|upi id|personal wallet|crypto wallet|bitcoin|usdt)\b/gi,
      /\b(bitcoin|usdt|crypto wallet|binance|gift card)\b/gi,
    ],
  },
  {
    title: "Guaranteed selection without assessment",
    severity: "HIGH",
    explanation:
      "Guaranteed selection, 100% placement, or hiring without any interview or assessment can indicate misleading recruitment.",
    patterns: [
      /\b(100%\s*(guaranteed|placement|selection)|guaranteed\s+(selection|job|placement)|direct\s+(joining|selection)\s+without\s+(interview|assessment)|no interview required|selected without interview)\b/gi,
      /\b(गारंटीड|100% चयन|बिना इंटरव्यू)\b/gi,
    ],
  },
  {
    title: "Unrealistic salary or stipend claims",
    severity: "HIGH",
    explanation:
      "Very high compensation claims for basic data-entry, form-filling, or limited-hours work may indicate a misleading offer. Salary amount alone is not proof of fraud.",
    patterns: [
      /\b(data entry|form filling|captcha|typing job)\b.{0,100}\b(₹|rs\.?|inr)?\s?[\d,]+\s*(k|000)?\s*(per month|\/month|pm|monthly|per day|\/day)?\b/gi,
      /\b(2 hours?|3 hours?|few hours?|part[- ]time)\b.{0,80}\b(₹|rs\.?|inr)?\s?[\d,]+\b/gi,
      /\b(₹|rs\.?)\s?[\d,]+\s*(lpa|per annum|annual)\b/gi,
    ],
  },
  {
    title: "Advance salary or task-unlock deposit",
    severity: "HIGH",
    explanation:
      "Requests to recharge an account, deposit money, or unlock salary before receiving payment are common task-scam patterns.",
    patterns: [
      /\b(unlock\s+(salary|payment|balance)|complete tasks?\s+to withdraw|first deposit|recharge\s+to\s+(start|continue)|pay.{0,30}to\s+(receive|get|unlock)\s+(salary|amount|payment))\b/gi,
      /\b(deposit|recharge|top up)\b.{0,40}\b(withdraw|salary|earnings|commission|task)\b/gi,
    ],
  },
  {
    title: "Courier or parcel reshipping pattern",
    severity: "HIGH",
    explanation:
      "Jobs involving receiving and forwarding packages from home can expose candidates to stolen goods and reshipping fraud.",
    patterns: [
      /\b(receive\s+(the\s+)?parcel|reship|forward\s+(the\s+)?package|courier job from home|package handler from home)\b/gi,
    ],
  },
  {
    title: "Personal email used as HR contact",
    severity: "HIGH",
    explanation:
      "Recruiters using personal email services instead of a verifiable company domain deserve additional verification, especially when other warning signs exist.",
    patterns: [
      /\b(hr|recruiter|talent|career|hiring|interview)\b[^\n]{0,50}\b[\w.+-]+@(gmail|yahoo|hotmail|outlook|rediffmail)\.com\b/gi,
      /\b[\w.+-]+@(gmail|yahoo|hotmail|outlook|rediffmail)\.com\b/gi,
    ],
  },
  {
    title: "Unusual urgency or pressure",
    severity: "MEDIUM",
    explanation:
      "Artificial deadlines and pressure to accept immediately can prevent candidates from independently verifying an employer.",
    patterns: [
      /\b(urgent|immediately|within\s+(1|one|2|two|three|3)\s+hours?|limited slots|act now|last chance|today only|expires in\s+\d+\s*(min|minutes|hour|hours)|confirm.{0,30}within\s+\d+\s+hours?)\b/gi,
      /\b(तुरंत|अभी पे करो|1 घंटे में|जल्दी फैसला करो)\b/gi,
    ],
  },
  {
    title: "Personal messaging as the only recruitment channel",
    severity: "MEDIUM",
    explanation:
      "WhatsApp or Telegram-only recruitment without a verifiable company contact or official careers process deserves additional checks.",
    patterns: [
      /\b(contact|communicate|apply|interview)\b.{0,40}\b(only on whatsapp|whatsapp only|telegram only)\b/gi,
      /\b(whatsapp me|dm me on instagram|join our telegram|telegram only)\b/gi,
      /\b(केवल व्हाट्सएप|व्हाट्सएप पर संपर्क)\b/gi,
    ],
  },
  {
    title: "Sensitive documents requested prematurely",
    severity: "MEDIUM",
    explanation:
      "Requests for Aadhaar, PAN, bank passbook, cheque, or bank details before a verified hiring process can create identity-theft risks.",
    patterns: [
      /\b(send|share|upload|submit|provide)\b.{0,40}\b(aadhaar|aadhar|pan card|cancelled cheque|passbook|blank cheque|bank details)\b/gi,
      /\b(aadhaar|aadhar|pan card)\b.{0,40}\b(before interview|before selection|to confirm selection|immediately)\b/gi,
    ],
  },
  {
    title: "Vague company or unofficial hiring portal",
    severity: "MEDIUM",
    explanation:
      "Unverifiable company details, unexplained confidential clients, or unofficial forms can hide the identity of a recruiter.",
    patterns: [
      /\b(google form|fill this form to get offer|confidential client|cannot share company name|secret client|unofficial hiring portal)\b/gi,
    ],
  },
  {
    title: "Suspicious recruitment link",
    severity: "MEDIUM",
    explanation:
      "Unverified shortened links or unrelated domains used for recruitment may lead to phishing or fake application pages.",
    patterns: [
      /\b(bit\.ly|tinyurl\.com|cutt\.ly|rb\.gy|t\.co)\b/gi,
      /\b(download|install|open|click)\b.{0,40}\b(apk|application link|unknown link|verification link)\b/gi,
    ],
  },
  {
    title: "Suspicious training or certification requirement",
    severity: "HIGH",
    explanation:
      "Mandatory paid training or certification from an unverified recruiter before selection can be a disguised recruitment fee.",
    patterns: [
      /\b(mandatory|compulsory|required)\b.{0,50}\b(paid training|training payment|certification fee|course fee)\b/gi,
      /\b(pay|purchase|buy)\b.{0,40}\b(training course|certification|job course)\b/gi,
    ],
  },
];

function unique(values: string[], limit = 20) {
  return [
    ...new Set(values.map((value) => value.trim()).filter(Boolean)),
  ].slice(0, limit);
}

function snippet(text: string, match: RegExpMatchArray) {
  const start = Math.max(0, (match.index ?? 0) - 45);
  const end = Math.min(
    text.length,
    (match.index ?? 0) + match[0].length + 45
  );

  return text.slice(start, end).replace(/\s+/g, " ").trim();
}

function extractDetails(text: string): ExtractedOfferDetails {
  const emails = unique(
    text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi) ?? []
  );

  const phones = unique(
    text.match(/(?:\+91[\s-]?)?[6-9]\d{9}\b/g) ?? []
  );

  const salaryMentions = unique(
    text.match(
      /(?:ctc|salary|stipend|pay|earn|income|compensation)[^\n]{0,60}(?:₹|rs\.?\s?|inr\s?)?[\d,]+(?:\s*(?:k|000|lpa|per month|\/month|pm|per day|monthly))?/gi
    ) ?? []
  );

  const channels: string[] = [];

  if (/\bwhatsapp\b/i.test(text) || /व्हाट्सएप/.test(text)) {
    channels.push("WhatsApp");
  }

  if (/\btelegram\b/i.test(text)) {
    channels.push("Telegram");
  }

  if (/\b(email|e-mail)\b/i.test(text) || emails.length) {
    channels.push("Email");
  }

  if (/\blinkedin\b/i.test(text)) {
    channels.push("LinkedIn");
  }

  return {
    emails,
    phones,
    salaryMentions,
    channels: unique(channels),
  };
}

function guessCompany(text: string) {
  const labeled = text.match(
    /(?:company(?:\sname)?|organization|employer|issued by)\s*[:\-]\s*([^\n,]{2,80})/i
  );

  if (labeled?.[1]) return labeled[1].trim();

  const letterhead = text.match(
    /\b([A-Z][A-Za-z0-9&.\- ]{2,50}(?:Pvt\.?\s*Ltd\.?|Private Limited|Limited|Technologies|Solutions|Labs|Inc\.?))\b/
  );

  return letterhead?.[1]?.trim();
}

function guessRole(text: string) {
  const labeled = text.match(
    /(?:position|role|designation|job title|offered (?:role|position))\s*[:\-]\s*([^\n,]{2,80})/i
  );

  if (labeled?.[1]) return labeled[1].trim();

  const intern = text.match(
    /\b((?:software|frontend|backend|full[- ]stack|data|marketing|hr|sales|graphic)?\s*(?:developer|engineer|intern|analyst|associate|executive)(?:\s+intern)?)\b/i
  );

  return intern?.[1]?.replace(/\s+/g, " ").trim();
}

/**
 * Detects explicit statements that deny or waive a payment.
 * Example: "There is no registration fee."
 */
function isNegatedPaymentMatch(
  text: string,
  match: RegExpExecArray
): boolean {
  const index = match.index;

  const before = text.slice(Math.max(0, index - 120), index);
  const after = text.slice(index, index + 120);

  const lastBoundary = Math.max(
    before.lastIndexOf("."),
    before.lastIndexOf("\n"),
    before.lastIndexOf("!"),
    before.lastIndexOf("?"),
    before.lastIndexOf(";")
  );

  let localBefore = before.slice(lastBoundary + 1);

  // A contrast such as "no registration fee, but a joining fee is required"
  // must not suppress the actual payment demand after "but".
  const contrastMatches = [
    localBefore.toLowerCase().lastIndexOf(" but "),
    localBefore.toLowerCase().lastIndexOf(" however "),
    localBefore.toLowerCase().lastIndexOf(" although "),
  ];

  const lastContrast = Math.max(...contrastMatches);

  if (lastContrast >= 0) {
    localBefore = localBefore.slice(lastContrast);
  }

  const negatedBefore =
    /\b(no|not|never|without|zero|does not|doesn't|is not|isn't|are not|aren't|will not|won't|waived)\b/i.test(
      localBefore
    );

  const negatedAfter =
    /\b(not required|not applicable|not needed|not charged|not payable|waived|is not required|isn't required|are not required|will not be charged)\b/i.test(
      after
    );

  return negatedBefore || negatedAfter;
}

function isTaskReviewFeeOnly(text: string) {
  const hasTaskReviewFee =
    /\b(task submission|task review|task evaluation|assignment review|assignment evaluation)\b.{0,80}\b(fee|fees|charge|charges)\b/i.test(
      text
    ) ||
    /\b(fee|fees|charge|charges)\b.{0,80}\b(task submission|task review|task evaluation|assignment review|assignment evaluation)\b/i.test(
      text
    ) ||
    /\b(task submission|task review|assignment review)\b.{0,60}\b(₹|rs\.?|inr)\s?[\d,]+\b/i.test(
      text
    );

  const hasSeriousPaymentDemand =
    /\b(refundable|security deposit|registration fee|joining fee|onboarding fee|job confirmation fee|selection fee|pay to secure|payment to confirm selection|personal upi|personal wallet|crypto)\b/i.test(
      text
    );

  return hasTaskReviewFee && !hasSeriousPaymentDemand;
}

function buildActions(level: RiskLevel, indicators: OfferIndicator[]) {
  const titles = new Set(indicators.map((item) => item.title));

  const actions: string[] = [
    "Verify the company on its official website and careers page, not only on WhatsApp.",
    "Search the exact company name plus scam or fraud before replying.",
  ];

  if (
    titles.has("Upfront payment request") ||
    titles.has("Payment to a personal wallet or crypto")
  ) {
    actions.unshift(
      "Do not pay any registration, onboarding, equipment, training, or refundable fee."
    );
  }

  if (titles.has("Task submission or review fee")) {
    actions.push(
      "Check whether the task review fee is explicitly listed on the official company website and confirm the refund policy and payment recipient."
    );
  }

  if (titles.has("Sensitive financial information request")) {
    actions.unshift(
      "Never share OTP, UPI PIN, CVV, ATM PIN, or banking passwords."
    );
  }

  if (titles.has("Sensitive documents requested prematurely")) {
    actions.push(
      "Do not share identity or banking documents until the employer and hiring process are independently verified."
    );
  }

  if (level === "CRITICAL" || level === "HIGH") {
    actions.push(
      "Stop the conversation if the recruiter pressures you to decide immediately."
    );
    actions.push(
      "Report suspicious messages on the platform and keep screenshots as evidence."
    );
  } else if (level === "MEDIUM") {
    actions.push(
      "Request an official offer letter and verify the recruiter through a company-domain email."
    );
    actions.push(
      "Confirm the recruiter's identity using the company's published contact details."
    );
  } else {
    actions.push(
      "Confirm joining date, compensation breakup, and reporting manager in writing."
    );
  }

  return unique(actions, 8);
}

function buildChecksPassed(text: string, indicators: OfferIndicator[]) {
  const checks: string[] = [];

  const hasPayment = indicators.some((item) =>
    /payment|wallet|crypto|fee/i.test(item.title)
  );

  const hasSecrets = indicators.some((item) =>
    item.title.includes("Sensitive financial")
  );

  if (!hasPayment) {
    checks.push("No clear request for an upfront job fee was detected.");
  }

  if (!hasSecrets) {
    checks.push("No request for OTP, PIN, or card secrets was detected.");
  }

  if (
    /\b(ctc|compensation|salary breakup|joining date|date of joining|place of posting)\b/i.test(
      text
    )
  ) {
    checks.push(
      "Contains structured offer details (pay or joining information)."
    );
  }

  if (
    /@[a-z0-9.-]+\.(com|in|org)\b/i.test(text) &&
    !/@(gmail|yahoo|hotmail|outlook)\.com/i.test(text)
  ) {
    checks.push("Mentions a non-personal email domain.");
  }

  return checks;
}

function calculateRiskScore(indicators: OfferIndicator[]) {
  return Math.min(
    100,
    indicators.reduce(
      (total, item) => total + severityPoints[item.severity],
      0
    )
  );
}

function calculateConfidence(text: string, indicators: OfferIndicator[]) {
  const score =
    38 +
    Math.min(30, indicators.length * 7) +
    Math.min(16, Math.floor(text.length / 280) * 4) +
    (indicators.some((item) => item.severity === "CRITICAL") ? 8 : 0);

  return Math.min(92, score);
}

function determineRiskLevel(
  score: number,
  indicators: OfferIndicator[]
): RiskLevel {
  const hasCritical = indicators.some(
    (item) => item.severity === "CRITICAL"
  );

  const hasHigh = indicators.some(
    (item) => item.severity === "HIGH"
  );

  if (hasCritical) return "CRITICAL";
  if (score >= 65 || (hasHigh && indicators.length >= 2)) return "HIGH";
  if (score >= 18) return "MEDIUM";

  return "LOW";
}

export type OfferGuidance = {
  actions: string[];
  checksPassed: string[];
  extracted: ExtractedOfferDetails | null;
};

export function parseOfferGuidance(value: string | null): OfferGuidance {
  if (!value) {
    return {
      actions: [],
      checksPassed: [],
      extracted: null,
    };
  }

  try {
    const parsed = JSON.parse(value) as OfferGuidance;

    return {
      actions: parsed.actions ?? [],
      checksPassed: parsed.checksPassed ?? [],
      extracted: parsed.extracted ?? null,
    };
  } catch {
    return {
      actions: [],
      checksPassed: [],
      extracted: null,
    };
  }
}

export function analyzeOfferText(input: {
  text: string;
  companyName?: string;
  roleTitle?: string;
}): OfferAnalysisResult {
  const text = input.text.replace(/\u0000/g, " ").trim();

  const extracted = extractDetails(text);
  const indicators: OfferIndicator[] = [];

  const taskReviewFeeOnly = isTaskReviewFeeOnly(text);

  for (const rule of riskRules) {
    if (
      rule.title === "Upfront payment request" &&
      taskReviewFeeOnly
    ) {
      continue;
    }

    let matched: OfferIndicator | null = null;

    for (const pattern of rule.patterns) {
      pattern.lastIndex = 0;

      let match: RegExpExecArray | null;

      while ((match = pattern.exec(text)) !== null) {
        if (
          rule.title === "Upfront payment request" &&
          isNegatedPaymentMatch(text, match)
        ) {
          continue;
        }

        matched = {
          title: rule.title,
          explanation: rule.explanation,
          severity: rule.severity,
          evidence: snippet(text, match),
        };

        break;
      }

      if (matched) break;
    }

    if (matched) {
      indicators.push(matched);
    }
  }

  const checksPassed = buildChecksPassed(text, indicators);

  const riskScore = calculateRiskScore(indicators);
  const riskLevel = determineRiskLevel(riskScore, indicators);
  const confidence = calculateConfidence(text, indicators);

  const verdict =
    riskLevel === "CRITICAL"
      ? "Do not proceed. This offer contains serious recruitment fraud warning signs."
      : riskLevel === "HIGH"
        ? "High risk. Do not pay or share private credentials."
        : riskLevel === "MEDIUM"
          ? "Verify independently before you trust this offer."
          : "No major scam patterns found. Still confirm the employer yourself.";

  const summary =
    indicators.length > 0
      ? `Found ${indicators.length} warning indicator${indicators.length === 1 ? "" : "s"} in this offer. ${verdict}`
      : "The current screening rules did not find typical scam patterns. This is not proof that the offer is genuine. Verify the employer independently.";

  return {
    riskScore,
    riskLevel,
    confidence,
    verdict,
    summary,
    companyName: input.companyName || guessCompany(text),
    roleTitle: input.roleTitle || guessRole(text),
    indicators,
    actions: buildActions(riskLevel, indicators),
    checksPassed,
    extracted,
  };
}
