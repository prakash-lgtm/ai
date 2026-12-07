import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { Resend } from "resend";
import { isValidContact } from "@/lib/chat-helpers";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const rawContact =
      body && typeof body.contact === "string" ? body.contact.trim() : "";

    if (!rawContact) {
      return NextResponse.json(
        { error: "Contact info is required" },
        { status: 400 },
      );
    }

    const { valid, isEmail } = isValidContact(rawContact);
    if (!valid) {
      return NextResponse.json(
        { error: "Please enter a valid email address or phone number" },
        { status: 400 },
      );
    }

    const normalizedContact = isEmail ? rawContact.toLowerCase() : rawContact;

    if (isEmail && !process.env.RESEND_API_KEY) {
      return NextResponse.json(
        { error: "Email OTP delivery service is not configured" },
        { status: 503 },
      );
    }

    if (!isEmail) {
      return NextResponse.json(
        { error: "SMS OTP delivery is not enabled; please use email login" },
        { status: 503 },
      );
    }

    const otp = crypto.randomInt(100000, 1000000).toString();
    const otpExpires = new Date(Date.now() + 10 * 60 * 1000);

    const existingUser = await prisma.user.findFirst({
      where: { email: normalizedContact },
    });

    if (existingUser) {
      await prisma.user.update({
        where: { id: existingUser.id },
        data: { otp, otpExpires },
      });
    } else {
      await prisma.user.create({
        data: {
          email: normalizedContact,
          otp,
          otpExpires,
        },
      });
    }

    const resend = new Resend(process.env.RESEND_API_KEY);
    await resend.emails.send({
      from: "Quantum AI <onboarding@resend.dev>",
      to: normalizedContact,
      subject: "Your Quantum AI Access Key",
      html: `
        <div style="font-family: 'Inter', sans-serif; background-color: #050510; color: #ffffff; padding: 40px; border-radius: 20px; border: 1px solid rgba(255,255,255,0.1); max-width: 500px; margin: auto;">
          <h1 style="color: #60a5fa; font-size: 24px; margin-bottom: 20px; text-transform: uppercase; letter-spacing: 2px;">Quantum Key Active</h1>
          <p style="color: #ffffff; opacity: 0.7; font-size: 16px; line-height: 1.6;">Your identity verification protocol has been initiated. Use the key below to sign in to Quantum AI:</p>
          <div style="background: rgba(255,255,255,0.05); border: 1px dashed #60a5fa; color: #60a5fa; font-size: 42px; font-weight: 800; text-align: center; padding: 20px; margin: 30px 0; border-radius: 12px; letter-spacing: 12px;">
            ${otp}
          </div>
          <p style="color: #ffffff; opacity: 0.4; font-size: 12px;">This key expires in 10 minutes. If you did not request this, please ignore this message.</p>
        </div>
      `,
    });

    return NextResponse.json({
      message: "OTP sent to your email",
    });
  } catch (error) {
    console.error("OTP Request Error:", error);
    return NextResponse.json(
      { error: "Failed to process OTP request" },
      { status: 500 },
    );
  }
}
