import { cookies } from "next/headers";
import { createToken, hashPassword } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export interface RegisterResult {
  ok: boolean;
  status: number;
  error?: string;
  user?: {
    id: string;
    email: string;
    username: string | null;
  };
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function registerUser(input: {
  email?: unknown;
  password?: unknown;
  username?: unknown;
}): Promise<RegisterResult> {
  if (typeof input.email !== "string" || typeof input.password !== "string") {
    return { ok: false, status: 400, error: "Email and password are required" };
  }

  const email = input.email.trim().toLowerCase();
  const password = input.password;
  const username =
    typeof input.username === "string" && input.username.trim().length > 0
      ? input.username.trim()
      : null;

  if (!EMAIL_RE.test(email)) {
    return { ok: false, status: 400, error: "Invalid email format" };
  }
  if (password.length < 8) {
    return {
      ok: false,
      status: 400,
      error: "Password must be at least 8 characters",
    };
  }

  if (!prisma) {
    return {
      ok: false,
      status: 503,
      error: "Database service is currently unavailable",
    };
  }

  const existingUser = await prisma.user.findUnique({ where: { email } });
  if (existingUser) {
    return { ok: false, status: 400, error: "Email already registered" };
  }

  const hashed = await hashPassword(password);
  const user = await prisma.user.create({
    data: {
      email,
      password: hashed,
      username,
    },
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

  return {
    ok: true,
    status: 201,
    user: { id: user.id, email: user.email, username: user.username },
  };
}
