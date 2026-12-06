export type RiskLevel = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL" | "UNKNOWN";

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
  severity: Exclude<RiskLevel, "UNKNOWN">;
  patterns: RegExp[];
};

const severityPoints: Record<RiskLevel, number> = {
  LOW: 8,
  MEDIUM: 18,
  HIGH: 32,
  CRITICAL: 48,
  UNKNOWN: 0,
};

const riskRules: RiskRule[] = [
  {
    title: "Upfront payment request",
    severity: "CRITICAL",
    explanation:
      "The message asks for money before joining. Genuine employers do not charge registration, training, security, or joining fees to give you a job.",
    patterns: [
      /\b(registration fee|joining fee|security deposit|training fee|processing fee|form fee|application fee|kit fee|uniform fee|pay to (apply|join|confirm)|payment required|pay rs\.?\s?\d)/i,
      /\b(रजिस्ट्रेशन फीस|जॉइनिंग फीस|प्रशिक्षण शुल्क|सुरक्षा जमा|फॉर्म फीस|पैसे (भेजो|जमा करो|पे करो))/i,
    ],
  },
  {
    title: "Sensitive financial information request",
    severity: "CRITICAL",
    explanation:
      "Requests for OTP, UPI PIN, CVV, net-banking password, or card details are fraud. Never share them with a recruiter.",
    patterns: [
      /\b(share your otp|send otp|otp भेजो|upi pin|cvv|net ?banking password|atm pin|card (number|details)|full aadhaar (otp|number) to confirm)/i,
    ],
  },
  {
    title: "Payment to a personal wallet or crypto",
    severity: "CRITICAL",
    explanation:
      "Asking you to send money to a personal UPI, PhonePe, GPay, Paytm, or crypto wallet is a strong scam signal.",
    patterns: [
      /\b(gpay|google pay|phonepe|paytm|bhim upi|upi id|send (money|amount) to)\b/i,
      /\b(bitcoin|usdt|crypto wallet|binance|gift card)\b/i,
    ],
  },
  {
    title: "Guaranteed selection without assessment",
    severity: "HIGH",
    explanation:
      "Claims of guaranteed selection, 100% placement, or hiring without any interview are commonly used in fake recruitment.",
    patterns: [
      /\b(100%\s*(guaranteed|placement|selection)|guaranteed (selection|job|placement)|direct (joining|selection) without interview|no interview (required|needed)|selected without interview)\b/i,
      /\b(गारंटीड|100% चयन|बिना इंटरव्यू)\b/i,
    ],
  },
  {
    title: "Unrealistic pay for little work",
    severity: "HIGH",
    explanation:
      "Very high pay for data entry, part-time, or a few hours a day is a classic work-from-home scam pattern.",
    patterns: [
      /\b(earn|salary|stipend|income)\s*(of\s*)?(rs\.?|₹)?\s*\d{2,3}\s*(k|000)?\s*(per|\/)\s*(day|hour)\b/i,
      /\b(data entry|form filling|captcha|online job).{0,40}(work from home|wfh).{0,40}(\d{2,3}\s*k|₹\s?\d{2,})/i,
      /\b(2 hours? (a|per) day|part[- ]time).{0,30}(50000|50,000|80,000|1\s?lakh)/i,
    ],
  },
  {
    title: "Advance against salary or task-unlock deposit",
    severity: "HIGH",
    explanation:
      "Scams often ask for a small deposit so you can “unlock salary”, complete tasks, or receive a first payout.",
    patterns: [
      /\b(unlock (salary|payment|balance)|complete tasks? to withdraw|first deposit|recharge to (start|continue)|pay.{0,20}to (receive|get) (salary|amount))\b/i,
    ],
  },
  {
    title: "Courier / parcel reshipping pattern",
    severity: "HIGH",
    explanation:
      "Receiving parcels at home and forwarding them is a known mule/reshipping scam, not a normal job.",
    patterns: [
      /\b(receive (the )?parcel|reship|forward (the )?package|courier job from home|work as (a )?package handler from home)\b/i,
    ],
  },
  {
    title: "Personal email used as HR contact",
    severity: "HIGH",
    explanation:
      "HR writing from Gmail, Yahoo, or Outlook instead of a company domain is a warning, especially with other pressure tactics.",
    patterns: [
      /\b(hr|recruiter|talent|career)[^\n]{0,40}@(gmail|yahoo|hotmail|outlook|rediffmail)\.com\b/i,
      /\bfrom:\s*[^\n]*(gmail|yahoo|hotmail|outlook)\.com/i,
    ],
  },
  {
    title: "Unusual urgency",
    severity: "MEDIUM",
    explanation:
      "Fake offers often force you to act in minutes so you do not verify the company.",
    patterns: [
      /\b(urgent|immediately|within (1|one|2|two) hours?|limited slots|act now|last chance|today only|expires in \d+ (min|hour))\b/i,
      /\b(तुरंत|अभी पे करो|1 घंटे में)\b/i,
    ],
  },
  {
    title: "Personal messaging as the only channel",
    severity: "MEDIUM",
    explanation:
      "Legitimate processes usually include official email or a careers portal. WhatsApp/Telegram-only hiring deserves extra checks.",
    patterns: [
      /\b(contact (me |us )?(only )?on whatsapp|whatsapp (me|only|number)|telegram only|join (our )?telegram|dm me on instagram)\b/i,
      /\b(केवल व्हाट्सएप|व्हाट्सएप पर संपर्क)\b/i,
    ],
  },
  {
    title: "Documents demanded before any interview",
    severity: "MEDIUM",
    explanation:
      "Asking for Aadhaar, PAN, cheque, or bank passbook photos before a real interview can be identity-theft risk.",
    patterns: [
      /\b(send (your )?(aadhaar|aadhar|pan card|cancelled cheque|passbook|bank details|blank cheque) (copy|photo|scan)?)\b/i,
      /\b(aadhaar|aadhar|pan).{0,20}(before interview|to confirm selection)\b/i,
    ],
  },
  {
    title: "Vague company or unofficial portal",
    severity: "MEDIUM",
    explanation:
      "Missing company details, Google Form hiring, or “secret client” language can hide a fake recruiter.",
    patterns: [
      /\b(google form|fill this form to get offer|confidential client|cannot share company name|work for foreign client from home)\b/i,
    ],
  },
];

function unique(values: string[], limit = 8) {
  return [...new Set(values.map((value) => value.trim()).filter(Boolean))].slice(
    0,
    limit
  );
}

function snippet(text: string, match: RegExpMatchArray) {
  const start = Math.max(0, (match.index ?? 0) - 24);
  const end = Math.min(text.length, (match.index ?? 0) + match[0].length + 24);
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
      /(?:ctc|salary|stipend|pay|earn)[^\n]{0,40}(?:₹|rs\.?\s?)?[\d,]{3,}(?:\s*(?:lpa|per month|\/month|pm|per day))?/gi
    ) ?? []
  );

  const channels: string[] = [];
  if (/\bwhatsapp\b/i.test(text) || /व्हाट्सएप/.test(text)) channels.push("WhatsApp");
  if (/\btelegram\b/i.test(text)) channels.push("Telegram");
  if (/\b(email|e-mail)\b/i.test(text) || emails.length) channels.push("Email");
  if (/\blinkedin\b/i.test(text)) channels.push("LinkedIn");

  return { emails, phones, salaryMentions, channels: unique(channels) };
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

function buildActions(level: RiskLevel, indicators: OfferIndicator[]) {
  const titles = new Set(indicators.map((item) => item.title));
  const actions = [
    "Verify the company on its official website and careers page, not only on WhatsApp.",
    "Search the exact company name plus “scam” or “fraud” before you reply.",
  ];

  if (titles.has("Upfront payment request") || titles.has("Payment to a personal wallet or crypto")) {
    actions.unshift("Do not pay any fee. Legitimate jobs do not require payment to join.");
  }
  if (titles.has("Sensitive financial information request")) {
    actions.unshift("Do not share OTP, UPI PIN, CVV, or banking passwords with anyone.");
  }
  if (level === "CRITICAL" || level === "HIGH") {
    actions.push("Stop the conversation if they pressure you to decide immediately.");
    actions.push("Report the sender on the platform and keep screenshots as evidence.");
  } else if (level === "MEDIUM") {
    actions.push("Ask for an official offer letter on company letterhead and a company-domain email.");
    actions.push("Confirm the recruiter’s identity on LinkedIn or by calling the company’s published number.");
  } else {
    actions.push("Still confirm joining date, compensation breakup, and reporting manager in writing.");
  }

  return unique(actions, 6);
}

function buildChecksPassed(text: string, indicators: OfferIndicator[]) {
  const checks: string[] = [];
  const hasPayment = indicators.some((item) =>
    /payment|wallet|crypto|fee/i.test(item.title)
  );
  const hasSecrets = indicators.some((item) =>
    item.title.includes("Sensitive financial")
  );

  if (!hasPayment) checks.push("No clear request for an upfront job fee.");
  if (!hasSecrets) checks.push("No request for OTP, PIN, or card secrets.");
  if (/\b(ctc|compensation|salary breakup|joining date|date of joining|place of posting)\b/i.test(text)) {
    checks.push("Contains structured offer details (pay or joining information).");
  }
  if (/@[a-z0-9.-]+\.(com|in|org)\b/i.test(text) && !/@(gmail|yahoo|hotmail|outlook)\.com/i.test(text)) {
    checks.push("Mentions a non-personal email domain.");
  }

  return checks;
}

export type OfferGuidance = {
  actions: string[];
  checksPassed: string[];
  extracted: ExtractedOfferDetails | null;
};

export function parseOfferGuidance(value: string | null): OfferGuidance {
  if (!value) {
    return { actions: [], checksPassed: [], extracted: null };
  }

  try {
    const parsed = JSON.parse(value) as OfferGuidance;
    return {
      actions: parsed.actions ?? [],
      checksPassed: parsed.checksPassed ?? [],
      extracted: parsed.extracted ?? null,
    };
  } catch {
    return { actions: [], checksPassed: [], extracted: null };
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

  for (const rule of riskRules) {
    for (const pattern of rule.patterns) {
      const match = pattern.exec(text);
      if (match) {
        indicators.push({
          title: rule.title,
          explanation: rule.explanation,
          severity: rule.severity,
          evidence: snippet(text, match),
        });
        break;
      }
    }
  }

  let riskScore = Math.min(
    100,
    indicators.reduce((total, item) => total + severityPoints[item.severity], 0)
  );

  const hasCritical = indicators.some((item) => item.severity === "CRITICAL");
  const hasHigh = indicators.some((item) => item.severity === "HIGH");
  const checksPassed = buildChecksPassed(text, indicators);

  if (!hasCritical && checksPassed.length >= 3) {
    riskScore = Math.max(0, riskScore - 12);
  }

  const riskLevel: RiskLevel = hasCritical
    ? "CRITICAL"
    : riskScore >= 45 || (hasHigh && indicators.length >= 2)
      ? "HIGH"
      : riskScore >= 20
        ? "MEDIUM"
        : "LOW";

  const confidence = Math.min(
    92,
    38 +
      Math.min(30, indicators.length * 8) +
      Math.min(16, Math.floor(text.length / 280) * 4) +
      (hasCritical ? 12 : 0)
  );

  const verdict =
    riskLevel === "CRITICAL"
      ? "Do not proceed. This looks like a recruitment scam."
      : riskLevel === "HIGH"
        ? "High risk. Do not pay or share private credentials."
        : riskLevel === "MEDIUM"
          ? "Verify independently before you trust this offer."
          : "No major scam patterns found. Still confirm the employer yourself.";

  const summary =
    indicators.length > 0
      ? `Found ${indicators.length} warning sign${indicators.length === 1 ? "" : "s"} in this offer. ${verdict}`
      : "The current screening rules did not find typical scam patterns. That is not proof the offer is genuine — confirm the company through official channels.";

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
