import assert from "node:assert/strict";
import test from "node:test";
import {
  comparePassword,
  createToken,
  hashPassword,
  isAdminSession,
  verifyToken,
} from "../lib/auth-core.ts";

test("createToken requires a strong JWT_SECRET without fallback", async () => {
  const previous = process.env.JWT_SECRET;
  delete process.env.JWT_SECRET;

  await assert.rejects(
    () => createToken({ userId: "u1", email: "user@example.com" }),
    /JWT_SECRET environment variable must be set/,
  );

  process.env.JWT_SECRET = previous;
});

test("createToken and verifyToken round-trip valid sessions", async () => {
  const previous = process.env.JWT_SECRET;
  process.env.JWT_SECRET = "integration-test-jwt-secret-key-32-chars";

  const token = await createToken({
    userId: "user_123",
    email: "alice@example.com",
  });
  const payload = await verifyToken(token);

  assert.ok(payload);
  assert.equal(payload.userId, "user_123");
  assert.equal(payload.email, "alice@example.com");
  assert.equal(await verifyToken("invalid.token.value"), null);

  process.env.JWT_SECRET = previous;
});

test("hashPassword and comparePassword verify passwords accurately", async () => {
  const hash = await hashPassword("correct-horse-battery");
  assert.equal(await comparePassword("correct-horse-battery", hash), true);
  assert.equal(await comparePassword("wrong-password", hash), false);
});

test("isAdminSession enforces explicit admin role or ADMIN_EMAILS", () => {
  const previous = process.env.ADMIN_EMAILS;
  process.env.ADMIN_EMAILS = "admin@example.com, owner@quantum.dev";

  assert.equal(isAdminSession(null), false);
  assert.equal(
    isAdminSession({ userId: "u1", email: "regular@example.com" }),
    false,
  );
  assert.equal(
    isAdminSession({ userId: "u2", email: "ADMIN@EXAMPLE.COM" }),
    true,
  );
  assert.equal(
    isAdminSession({ userId: "u3", email: "staff@x.com", role: "admin" }),
    true,
  );

  process.env.ADMIN_EMAILS = previous;
});
