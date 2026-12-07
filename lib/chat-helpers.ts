export interface RawMessagePart {
  text?: string;
  content?: string;
}

export interface RawChatMessage {
  role?: string;
  content?: string | Array<string | RawMessagePart>;
  parts?: string | Array<string | RawMessagePart>;
}

export interface NormalizedMessage {
  role: "user" | "assistant";
  content: string;
}

export function extractTextFromMessageContent(
  messageContent: RawChatMessage["content"] | RawChatMessage["parts"],
): string {
  if (Array.isArray(messageContent)) {
    return messageContent
      .map((part) => {
        if (typeof part === "string") return part;
        if (part && typeof part === "object") {
          if (typeof part.text === "string") return part.text;
          if (typeof part.content === "string") return part.content;
        }
        return "";
      })
      .join("");
  }
  if (typeof messageContent === "string") {
    return messageContent;
  }
  return "";
}

export function normalizeMessages(
  messages: RawChatMessage[],
): NormalizedMessage[] {
  return messages.map((message) => {
    const rawContent = message.parts ?? message.content;
    const text = extractTextFromMessageContent(rawContent);
    return {
      role: message.role === "user" ? "user" : "assistant",
      content: text || " ",
    };
  });
}

export function isValidContact(contact: string): {
  valid: boolean;
  isEmail: boolean;
} {
  const trimmed = contact.trim();
  const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
  if (isEmail) {
    return { valid: true, isEmail: true };
  }
  const isPhone = /^\+?[0-9]{7,15}$/.test(trimmed);
  return { valid: isPhone, isEmail: false };
}
