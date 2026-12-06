
import {
  NextRequest,
  NextResponse,
  connection,
} from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";
import { parseOfferGuidance } from "@/lib/analyze-offer";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Ensure this handler runs at request time
    await connection();

    // Require authentication
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        {
          success: false,
          error: "Please sign in to view analysis details.",
        },
        { status: 401 }
      );
    }

    const { id } = await params;

    if (!id || id.length > 100) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid analysis ID.",
        },
        { status: 400 }
      );
    }

    const analysis = await prisma.offerAnalysis.findFirst({
      where: {
        id,
        userId: session.user.id,
      },
      include: {
        indicators: {
          orderBy: {
            createdAt: "asc",
          },
        },
      },
    });

    if (!analysis) {
      return NextResponse.json(
        {
          success: false,
          error: "Analysis not found.",
        },
        { status: 404 }
      );
    }

    const guidance = parseOfferGuidance(analysis.guidance);

    return NextResponse.json({
      success: true,
      analysis: {
        id: analysis.id,
        companyName: analysis.companyName,
        roleTitle: analysis.roleTitle,
        inputText: analysis.inputText,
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
        status: analysis.status,
        indicators: analysis.indicators,
        createdAt: analysis.createdAt,
      },
    });
  } catch (error) {
    console.error("Analysis detail retrieval failed:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Unable to retrieve analysis details.",
      },
      { status: 500 }
    );
  }
}
