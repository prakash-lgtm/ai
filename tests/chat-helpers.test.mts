import assert from "node:assert/strict";
import test from "node:test";
import {
  extractTextFromMessageContent,
  isValidContact,
  normalizeMessages,
} from "../lib/chat-helpers.ts";

test("extractTextFromMessageContent supports strings and structured parts", () => {
  assert.equal(extractTextFromMessageContent("hello world"), "hello world");
  assert.equal(
    extractTextFromMessageContent([
      { text: "Hello " },
      { content: "Quantum" },
      "!",
    ]),
    "Hello Quantum!",
  );
  assert.equal(extractTextFromMessageContent(undefined), "");
});

test("normalizeMessages normalizes roles and empty content", () => {
  const normalized = normalizeMessages([
    { role: "user", parts: [{ text: "Explain CAP theorem" }] },
    { role: "system", content: "" },
  ]);

  assert.deepEqual(normalized, [
    { role: "user", content: "Explain CAP theorem" },
    { role: "assistant", content: " " },
  ]);
});

test("isValidContact accepts valid emails and numeric phone numbers", () => {
  assert.deepEqual(isValidContact("user@example.com"), {
    valid: true,
    isEmail: true,
  });
  assert.deepEqual(isValidContact("+919876543210"), {
    valid: true,
    isEmail: false,
  });
  assert.deepEqual(isValidContact("not-an-email"), {
    valid: false,
    isEmail: false,
  });
});
