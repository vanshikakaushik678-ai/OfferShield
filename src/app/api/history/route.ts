
import {
  NextRequest,
  NextResponse,
  connection,
} from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { auth } from "@/auth";

const querySchema = z.object({
  q: z.string().trim().max(100).optional().default(""),
  riskLevel: z
    .enum(["LOW", "MEDIUM", "HIGH", "CRITICAL", "UNKNOWN"])
    .optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export async function GET(request: NextRequest) {
  try {
    // Ensure execution happens at request time
    await connection();

    // Require authentication
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        {
          success: false,
          error: "Please sign in to view your analysis history.",
        },
        { status: 401 }
      );
    }

    const params = Object.fromEntries(
      request.nextUrl.searchParams.entries()
    );

    const parsed = querySchema.safeParse(params);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid query parameters",
          details: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    const { q, riskLevel, page, limit } = parsed.data;

    const where = {
      userId: session.user.id,
      ...(riskLevel ? { riskLevel } : {}),
      ...(q
        ? {
            OR: [
              { companyName: { contains: q } },
              { roleTitle: { contains: q } },
            ],
          }
        : {}),
    };

    const [analyses, total] = await prisma.$transaction([
      prisma.offerAnalysis.findMany({
        where,
        orderBy: {
          createdAt: "desc",
        },
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true,
          companyName: true,
          roleTitle: true,
          riskScore: true,
          riskLevel: true,
          verdict: true,
          summary: true,
          sourceType: true,
          fileName: true,
          status: true,
          createdAt: true,
          _count: {
            select: {
              indicators: true,
            },
          },
        },
      }),

      prisma.offerAnalysis.count({ where }),
    ]);

    return NextResponse.json({
      success: true,
      analyses,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("History retrieval failed:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Unable to retrieve analysis history.",
      },
      { status: 500 }
    );
  }
}
