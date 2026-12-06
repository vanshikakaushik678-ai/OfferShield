import { NextRequest, NextResponse } from "next/server";


import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { analyzeOfferText, parseOfferGuidance } from "@/lib/analyze-offer";
import {
  DocumentExtractError,
  extractOfferDocument,
} from "@/lib/extract-document";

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
        result.indicators.unshift({
          title: "Community reports mention this company",
          explanation: `${relatedReports.length} community report(s) already mention a similar company name. Treat this as extra caution, not final proof.`,
          severity: relatedReports.some(
            (report) => report.riskLevel === "CRITICAL" || report.riskLevel === "HIGH"
          )
            ? "HIGH"
            : "MEDIUM",
          evidence: relatedReports[0]?.description.slice(0, 140) ?? null,
        });

        result.riskScore = Math.min(
          100,
          result.riskScore + (relatedReports.length >= 2 ? 18 : 12)
        );
        if (result.riskScore >= 45 && result.riskLevel === "LOW") {
          result.riskLevel = "MEDIUM";
        }
      }
    }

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
