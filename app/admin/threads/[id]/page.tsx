import {
  Bot,
  Calendar,
  ChevronLeft,
  Cpu,
  Hash,
  MessageSquare,
  User,
} from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type React from "react";
import { getSession, isAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

async function getThreadDetail(id: string) {
  try {
    if (!prisma) return null;
    return await prisma.thread.findUnique({
      where: { id },
      include: {
        messages: {
          orderBy: { createdAt: "asc" },
        },
      },
    });
  } catch (e) {
    console.error("Database error", e);
    return null;
  }
}

export default async function ThreadDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getSession();
  if (!isAdminSession(session)) {
    redirect("/login");
  }

  const { id } = await params;
  const thread = await getThreadDetail(id);

  if (!thread) {
    return notFound();
  }

  return (
    <div className="min-h-screen bg-[#050510] text-white p-8 font-sans">
      <div className="mb-12 flex justify-between items-start">
        <div className="flex items-center gap-6">
          <Link
            href="/admin/threads"
            className="p-3 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 transition-colors group"
          >
            <ChevronLeft className="w-5 h-5 text-gray-400 group-hover:text-white transition-colors" />
          </Link>
          <div>
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-3xl font-bold tracking-tight">
                Conversation Detail
              </h1>
              <span
                className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                  thread.model === "groq"
                    ? "bg-green-500/10 text-green-400"
                    : "bg-pink-500/10 text-pink-400"
                }`}
              >
                {thread.model}
              </span>
            </div>
            <div className="flex items-center gap-4 text-xs text-gray-500 font-medium tracking-wider">
              <span className="flex items-center gap-1.5 uppercase">
                <Hash className="w-3 h-3" /> {thread.id}
              </span>
              <span className="flex items-center gap-1.5 uppercase">
                <Calendar className="w-3 h-3" />{" "}
                {new Date(thread.createdAt).toLocaleString()}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        <div className="space-y-6">
          <div className="rounded-3xl bg-white/5 border border-white/10 p-6 backdrop-blur-xl">
            <h3 className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-6 border-b border-white/5 pb-4">
              Session Metadata
            </h3>
            <div className="space-y-4">
              <MetaItem
                label="Model"
                value={thread.model || "Unknown"}
                icon={<Cpu className="w-4 h-4" />}
              />
              <MetaItem
                label="Total Messages"
                value={thread.messages.length.toString()}
                icon={<MessageSquare className="w-4 h-4" />}
              />
              <MetaItem
                label="Created At"
                value={new Date(thread.createdAt).toLocaleDateString()}
                icon={<Calendar className="w-4 h-4" />}
              />
            </div>
          </div>
        </div>

        <div className="lg:col-span-3 space-y-6">
          {thread.messages.map((message) => (
            <div
              key={message.id}
              className={`flex gap-6 p-8 rounded-[2rem] border transition-all duration-500 ${
                message.role === "user"
                  ? "bg-white/[0.03] border-white/10 ml-12"
                  : "bg-blue-500/[0.02] border-blue-500/10 mr-12"
              }`}
            >
              <div
                className={`shrink-0 w-12 h-12 rounded-2xl flex items-center justify-center border shadow-xl ${
                  message.role === "user"
                    ? "bg-white/5 border-white/10"
                    : "bg-blue-500/10 border-blue-500/20"
                }`}
              >
                {message.role === "user" ? (
                  <User className="w-6 h-6 text-gray-400" />
                ) : (
                  <Bot className="w-6 h-6 text-blue-400" />
                )}
              </div>
              <div className="flex-1">
                <div className="flex justify-between items-center mb-3">
                  <span
                    className={`text-[10px] font-black uppercase tracking-[0.2em] ${
                      message.role === "user"
                        ? "text-gray-500"
                        : "text-blue-400"
                    }`}
                  >
                    {message.role === "user" ? "User" : "Quantum AI Engine"}
                  </span>
                </div>
                <p className="text-gray-200 leading-relaxed whitespace-pre-wrap">
                  {message.content}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function MetaItem({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between text-xs">
      <span className="flex items-center gap-2 text-gray-500">
        {icon}
        {label}
      </span>
      <span className="font-mono text-gray-300">{value}</span>
    </div>
  );
}
