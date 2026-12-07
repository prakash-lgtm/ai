import { cookies } from "next/headers";
import { type SessionPayload, verifyToken } from "./auth-core";

export {
  comparePassword,
  createToken,
  hashPassword,
  isAdminSession,
  type SessionPayload,
  verifyToken,
} from "./auth-core";

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get("auth-token")?.value;
  if (!token) return null;
  return verifyToken(token);
}
