import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { createToken } from "@/lib/auth";
import { isValidContact } from "@/lib/chat-helpers";
import { prisma } from "@/lib/prisma";

function constantTimeMatch(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const rawContact =
      body && typeof body.contact === "string" ? body.contact.trim() : "";
    const otp = body && typeof body.otp === "string" ? body.otp.trim() : "";

    if (!rawContact || !/^\d{6}$/.test(otp)) {
      return NextResponse.json(
        { error: "Valid contact and 6-digit OTP are required" },
        { status: 400 },
      );
    }

    const { isEmail } = isValidContact(rawContact);
    const normalizedContact = isEmail ? rawContact.toLowerCase() : rawContact;

    const user = await prisma.user.findFirst({
      where: isEmail
        ? { email: normalizedContact }
        : { phone: normalizedContact },
    });

    if (!user || !user.otp || !user.otpExpires) {
      return NextResponse.json(
        { error: "Invalid or expired OTP" },
        { status: 400 },
      );
    }

    if (
      !constantTimeMatch(user.otp, otp) ||
      user.otpExpires.getTime() < Date.now()
    ) {
      return NextResponse.json(
        { error: "Invalid or expired OTP" },
        { status: 400 },
      );
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { otp: null, otpExpires: null },
    });

    const token = await createToken({ userId: user.id, email: user.email });
    const cookieStore = await cookies();
    cookieStore.set("auth-token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24,
      path: "/",
    });

    return NextResponse.json({
      message: "Login successful",
      user: { id: user.id, email: user.email },
    });
  } catch (error) {
    console.error("OTP Verification Error:", error);
    return NextResponse.json(
      { error: "Failed to verify OTP" },
      { status: 500 },
    );
  }
}
