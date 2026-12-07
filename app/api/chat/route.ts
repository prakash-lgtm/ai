import { fireworks } from "@ai-sdk/fireworks";
import { google } from "@ai-sdk/google";
import { groq } from "@ai-sdk/groq";
import { streamText } from "ai";
import { createOllama } from "ollama-ai-provider-v2";
import { getSession } from "@/lib/auth";
import {
  extractTextFromMessageContent,
  normalizeMessages,
  type RawChatMessage,
} from "@/lib/chat-helpers";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    const session = await getSession();
    const userId = session?.userId;

    const body = await req.json().catch(() => null);
    if (!body || !Array.isArray(body.messages) || body.messages.length === 0) {
      return Response.json(
        { error: "A non-empty messages array is required" },
        { status: 400 },
      );
    }

    const messages = body.messages as RawChatMessage[];
    const selectedModel =
      typeof body.selectedModel === "string" ? body.selectedModel : "groq";
    let threadId =
      typeof body.threadId === "string" && body.threadId.length > 0
        ? body.threadId
        : undefined;

    if (selectedModel === "clipdrop") {
      if (!process.env.CLIPDROP_API_KEY) {
        return Response.json(
          { error: "CLIPDROP_API_KEY is not configured" },
          { status: 503 },
        );
      }

      const lastMessage = messages[messages.length - 1];
      const prompt =
        extractTextFromMessageContent(
          lastMessage?.parts ?? lastMessage?.content,
        ).trim() || "a futuristic city";

      const form = new FormData();
      form.append("prompt", prompt);

      const res = await fetch("https://clipdrop-api.co/text-to-image/v1", {
        method: "POST",
        headers: { "x-api-key": process.env.CLIPDROP_API_KEY },
        body: form,
      });

      if (!res.ok) {
        return Response.json(
          { error: "Image generation provider returned an error" },
          { status: 502 },
        );
      }

      const arrayBuffer = await res.arrayBuffer();
      const base64 = Buffer.from(arrayBuffer).toString("base64");
      const markdown = `![Generated Image](data:image/jpeg;base64,${base64})`;

      const stream = new ReadableStream({
        start(controller) {
          const textChunk = JSON.stringify(markdown);
          controller.enqueue(new TextEncoder().encode(`0:${textChunk}\n`));
          controller.close();
        },
      });

      return new Response(stream, {
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "X-Vercel-AI-Data-Stream": "v1",
        },
      });
    }

    let modelProvider: ReturnType<typeof groq>;
    if (selectedModel === "groq") {
      modelProvider = groq("llama-3.3-70b-versatile") as unknown as ReturnType<
        typeof groq
      >;
    } else if (selectedModel === "fireworks") {
      modelProvider = fireworks(
        "accounts/fireworks/models/llama-v3p3-70b-instruct",
      ) as unknown as ReturnType<typeof groq>;
    } else if (selectedModel === "ollama") {
      const ollamaProvider = createOllama({
        baseURL: process.env.OLLAMA_BASE_URL || "http://localhost:11434/api",
      });
      modelProvider = ollamaProvider(
        process.env.OLLAMA_MODEL || "llama3",
      ) as unknown as ReturnType<typeof groq>;
    } else {
      modelProvider = google(
        "gemini-1.5-flash-latest",
      ) as unknown as ReturnType<typeof groq>;
    }

    const normalizedMessages = normalizeMessages(messages);
    const lastUserMessage = normalizedMessages[normalizedMessages.length - 1];

    if (userId && lastUserMessage.role === "user") {
      if (threadId) {
        const ownedThread = await prisma.thread.findFirst({
          where: { id: threadId, userId },
          select: { id: true },
        });
        if (!ownedThread) {
          return Response.json({ error: "Thread not found" }, { status: 404 });
        }
      } else {
        const newThread = await prisma.thread.create({
          data: {
            userId,
            model: selectedModel,
            title:
              lastUserMessage.content.slice(0, 40) +
              (lastUserMessage.content.length > 40 ? "..." : ""),
          },
        });
        threadId = newThread.id;
      }

      await prisma.message.create({
        data: {
          threadId,
          role: "user",
          content: lastUserMessage.content,
        },
      });
    }

    const result = streamText({
      model: modelProvider,
      messages: normalizedMessages,
      onFinish: async ({ text }) => {
        if (userId && threadId) {
          try {
            await prisma.message.create({
              data: {
                threadId,
                role: "assistant",
                content: text,
              },
            });
            await prisma.thread.update({
              where: { id: threadId },
              data: { updatedAt: new Date() },
            });
          } catch (e) {
            console.error("Error saving assistant message:", e);
          }
        }
      },
    });

    const response = result.toUIMessageStreamResponse();
    if (threadId) {
      response.headers.set("x-thread-id", threadId);
    }
    return response;
  } catch (error) {
    console.error("Chat API Error:", error);
    return Response.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
