import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ user: null });
    }

    if (!prisma) {
      return NextResponse.json(
        { user: null, error: "Database not available" },
        { status: 503 },
      );
    }

    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      select: {
        id: true,
        email: true,
        username: true,
      },
    });

    return NextResponse.json({ user });
  } catch (error) {
    console.error("Me API error:", error);
    return NextResponse.json(
      { user: null, error: "Failed to load user profile" },
      { status: 500 },
    );
  }
}
