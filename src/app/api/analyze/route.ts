
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { analyzeOfferText, parseOfferGuidance } from "@/lib/analyze-offer";
import {
  DocumentExtractError,
  extractOfferDocument,
} from "@/lib/extract-document";
import { verifyCompany } from "@/lib/google-verification";

const analyzeSchema = z.object({
  text: z.string().trim().max(20000).optional().default(""),
  companyName: z.string().trim().max(150).optional(),
  roleTitle: z.string().trim().max(150).optional(),
});

function serializeGuidance(result: ReturnType<typeof analyzeOfferText>) {
  return JSON.stringify({
    actions: result.actions,
    checksPassed: result.checksPassed,
    extracted: result.extracted,
  });
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        {
          success: false,
          error: "Please sign in to analyse an offer.",
        },
        { status: 401 }
      );
    }

    const contentType = request.headers.get("content-type") ?? "";
    let text = "";
    let companyName: string | undefined;
    let roleTitle: string | undefined;
    let sourceType = "PASTE";
    let fileName: string | undefined;

    if (contentType.includes("multipart/form-data")) {
      const form = await request.formData();

      const parsed = analyzeSchema.safeParse({
        text: form.get("text") ?? "",
        companyName: form.get("companyName") || undefined,
        roleTitle: form.get("roleTitle") || undefined,
      });

      if (!parsed.success) {
        return NextResponse.json(
          {
            success: false,
            error: "Invalid input",
            details: parsed.error.flatten(),
          },
          { status: 400 }
        );
      }

      text = parsed.data.text;
      companyName = parsed.data.companyName;
      roleTitle = parsed.data.roleTitle;

      const file = form.get("file");

      if (file instanceof File && file.size > 0) {
        const extracted = await extractOfferDocument(file);
        text = [extracted.text, text].filter(Boolean).join("\n\n");
        sourceType = "FILE";
        fileName = extracted.fileName;
      }
    } else {
      const body: unknown = await request.json();
      const parsed = analyzeSchema.safeParse(body);

      if (!parsed.success) {
        return NextResponse.json(
          {
            success: false,
            error: "Invalid input",
            details: parsed.error.flatten(),
          },
          { status: 400 }
        );
      }

      text = parsed.data.text;
      companyName = parsed.data.companyName;
      roleTitle = parsed.data.roleTitle;
    }

    if (text.trim().length < 20) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Paste the offer message or upload an offer letter with at least 20 characters of text.",
        },
        { status: 400 }
      );
    }

    const result = analyzeOfferText({
      text,
      companyName,
      roleTitle,
    });

    // Community reports: verified and unverified reports are handled separately.
    if (result.companyName) {
      const relatedReports = await prisma.communityReport.findMany({
        where: {
          companyName: {
            contains: result.companyName,
          },
        },
        take: 3,
        orderBy: { createdAt: "desc" },
        select: {
          description: true,
          riskLevel: true,
          isVerified: true,
        },
      });

      if (relatedReports.length > 0) {
        const verifiedReports = relatedReports.filter(
          (report) => report.isVerified
        );

        const unverifiedReports = relatedReports.filter(
          (report) => !report.isVerified
        );

        const hasVerifiedHighRiskReport = verifiedReports.some(
          (report) =>
            report.riskLevel === "CRITICAL" ||
            report.riskLevel === "HIGH"
        );

        const hasVerifiedMediumRiskReport = verifiedReports.some(
          (report) => report.riskLevel === "MEDIUM"
        );

        // Unverified community claims can never create a HIGH indicator.
        const communitySeverity = hasVerifiedHighRiskReport
          ? "HIGH"
          : hasVerifiedMediumRiskReport || unverifiedReports.length > 0
            ? "MEDIUM"
            : "LOW";

        const evidenceReport =
          verifiedReports[0] ?? relatedReports[0];

        const explanationParts: string[] = [];

        if (verifiedReports.length > 0) {
          explanationParts.push(
            `${verifiedReports.length} verified community report(s) mention this company.`
          );
        }

        if (unverifiedReports.length > 0) {
          explanationParts.push(
            `${unverifiedReports.length} unverified community report(s) mention this company. These are user-submitted claims, not confirmed facts.`
          );
        }

        result.indicators.unshift({
          title: "Community reports mention this company",
          explanation:
            explanationParts.join(" ") +
            " Treat reports as additional context, not final proof of fraud.",
          severity: communitySeverity,
          evidence: evidenceReport?.description.slice(0, 140) ?? null,
        });

        // Only verified reports can influence the numerical risk score.
        if (verifiedReports.length > 0) {
          const scoreIncrease =
            verifiedReports.length >= 2 ? 18 : 12;

          result.riskScore = Math.min(
            100,
            result.riskScore + scoreIncrease
          );
        }

        // Update risk level using the verified evidence and final score.
        if (result.riskScore >= 65 && result.riskLevel !== "CRITICAL") {
          result.riskLevel = "HIGH";
        } else if (
          result.riskScore >= 45 &&
          result.riskLevel === "LOW"
        ) {
          result.riskLevel = "MEDIUM";
        }

        if (
          hasVerifiedHighRiskReport &&
          result.riskLevel === "LOW"
        ) {
          result.riskLevel = "MEDIUM";
        }
      }
    }

    // Keep the summary count consistent with the final indicator list.
    const indicatorCount = result.indicators.length;

    result.summary =
      indicatorCount === 1
        ? "Found 1 warning indicator in this offer. Verify independently before you trust this offer."
        : `Found ${indicatorCount} warning indicators in this offer. Verify independently before you trust this offer.`;

    // Free local company verification.
    const extractedEmails =
      text.match(
        /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g
      ) ?? [];

    const verification = verifyCompany({
      companyName: result.companyName ?? undefined,
      emails: extractedEmails,
      offerText: text,
    });

    // Save analysis in database.
    const analysis = await prisma.offerAnalysis.create({
      data: {
        userId: session.user.id,
        inputText: text,
        companyName: result.companyName,
        roleTitle: result.roleTitle,
        sourceType,
        fileName,
        riskScore: result.riskScore,
        riskLevel: result.riskLevel,
        confidence: result.confidence,
        verdict: result.verdict,
        summary: result.summary,
        guidance: serializeGuidance(result),
        status: "COMPLETED",
        indicators: {
          create: result.indicators.map((item) => ({
            title: item.title,
            explanation: item.explanation,
            severity: item.severity,
            evidence: item.evidence,
          })),
        },
      },
      include: {
        indicators: true,
      },
    });

    const guidance = parseOfferGuidance(analysis.guidance);

    return NextResponse.json(
      {
        success: true,
        analysis: {
          id: analysis.id,
          companyName: analysis.companyName,
          roleTitle: analysis.roleTitle,
          sourceType: analysis.sourceType,
          fileName: analysis.fileName,
          riskScore: analysis.riskScore,
          riskLevel: analysis.riskLevel,
          confidence: analysis.confidence,
          verdict: analysis.verdict,
          summary: analysis.summary,
          actions: guidance.actions,
          checksPassed: guidance.checksPassed,
          extracted: guidance.extracted,
          indicators: analysis.indicators,
          createdAt: analysis.createdAt,
        },
        verification,
        disclaimer:
          "This is an automated preliminary screening, not proof of fraud or authenticity. Independently verify all opportunities.",
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof DocumentExtractError) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 400 }
      );
    }

    console.error("Offer analysis failed:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Unable to analyse this offer right now.",
      },
      { status: 500 }
    );
  }
}
