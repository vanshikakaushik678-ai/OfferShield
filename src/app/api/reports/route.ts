
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

const reportSchema = z.object({
  companyName: z.string().trim().max(150).optional(),
  offerUrl: z.string().trim().url().max(2048).optional().or(z.literal("")),
  description: z.string().trim().min(20).max(5000),
  evidence: z.string().trim().max(3000).optional(),
  riskLevel: z
    .enum(["LOW", "MEDIUM", "HIGH", "CRITICAL", "UNKNOWN"])
    .default("UNKNOWN"),
});

export async function GET(request: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        {
          success: false,
          error: "Please sign in to view community reports.",
        },
        { status: 401 }
      );
    }

    const params = request.nextUrl.searchParams;
    const riskLevel = params.get("riskLevel");
    const page = Math.max(1, Number(params.get("page")) || 1);
    const limit = Math.min(50, Math.max(1, Number(params.get("limit")) || 10));

    if (
      riskLevel &&
      !["LOW", "MEDIUM", "HIGH", "CRITICAL", "UNKNOWN"].includes(riskLevel)
    ) {
      return NextResponse.json(
        { success: false, error: "Invalid risk level." },
        { status: 400 }
      );
    }

    const where = riskLevel
      ? {
          riskLevel: riskLevel as
            | "LOW"
            | "MEDIUM"
            | "HIGH"
            | "CRITICAL"
            | "UNKNOWN",
        }
      : {};

    const [reports, total] = await prisma.$transaction([
      prisma.communityReport.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true,
          companyName: true,
          offerUrl: true,
          description: true,
          evidence: true,
          riskLevel: true,
          isVerified: true,
          createdAt: true,
        },
      }),
      prisma.communityReport.count({ where }),
    ]);

    return NextResponse.json({
      success: true,
      reports,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Community reports retrieval failed:", error);

    return NextResponse.json(
      { success: false, error: "Unable to retrieve community reports." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        {
          success: false,
          error: "Please sign in to submit a community report.",
        },
        { status: 401 }
      );
    }

    const body: unknown = await request.json();
    const parsed = reportSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid report details.",
          details: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    const { companyName, offerUrl, description, evidence, riskLevel } =
      parsed.data;

    const report = await prisma.communityReport.create({
      data: {
        userId: session.user.id,
        companyName: companyName || null,
        offerUrl: offerUrl || null,
        description,
        evidence: evidence || null,
        riskLevel,
        isVerified: false,
      },
      select: {
        id: true,
        companyName: true,
        offerUrl: true,
        description: true,
        evidence: true,
        riskLevel: true,
        isVerified: true,
        createdAt: true,
      },
    });

    return NextResponse.json(
      {
        success: true,
        message: "Community report submitted successfully.",
        report,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Community report submission failed:", error);

    return NextResponse.json(
      { success: false, error: "Unable to submit your report." },
      { status: 500 }
    );
  }
}
