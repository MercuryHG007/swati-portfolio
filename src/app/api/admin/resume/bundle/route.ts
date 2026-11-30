import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { buildResumeBundle } from "@/lib/resume-bundle";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    const zip = await buildResumeBundle();
    return new NextResponse(Buffer.from(zip), {
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": 'attachment; filename="resume-latex.zip"',
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    console.error("Résumé bundle failed:", error instanceof Error ? error.message : error);
    return NextResponse.json({ error: "Could not build the résumé." }, { status: 500 });
  }
}
