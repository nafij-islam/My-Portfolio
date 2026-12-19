"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import {
  ArrowUp,
  FileText,
  FolderKanban,
  Mail,
  MessageSquare,
  Mic,
  ShieldAlert,
} from "lucide-react";

import { detectAssistantActions } from "@/components/apps/assistant/assistant-intents";
import VoiceAssistant, { type VoiceStatus } from "@/components/ui/VoiceAssistant";
import { profile } from "@/data/profile";
import { useOSStore } from "@/store/os-store";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
}

const SUGGESTION_CHIPS = [
  "What do you do?",
  "Show me your best projects",
  "Do you do Shopify work?",
  "How can I hire you?",
] as const;

const VOICE_ASSISTANT_ENABLED =
  process.env.NEXT_PUBLIC_VOICE_ASSISTANT_ENABLED !== "false";

const HEADER_STATUS_BADGES: Record<
  VoiceStatus,
  { label: string; dotClass: string; textClass: string; activeBars: boolean }
> = {
  idle: {
    label: "Idle",
    dotClass: "bg-[var(--text-3)]",
    textClass: "text-[var(--text-2)]",
    activeBars: false,
  },
  connecting: {
    label: "Connecting",
    dotClass: "bg-[var(--text-2)]",
    textClass: "text-[var(--text)]",
    activeBars: true,
  },
  listening: {
    label: "Listening",
    dotClass: "bg-[var(--accent)]",
    textClass: "text-[var(--text)]",
    activeBars: true,
  },
  speaking: {
    label: "Speaking",
    dotClass: "bg-[var(--accent)]",
    textClass: "text-[var(--text)]",
    activeBars: true,
  },
  error: {
    label: "Error",
    dotClass: "bg-[var(--error)]",
    textClass: "text-[var(--error)]",
    activeBars: false,
  },
};

function VoiceWaveform({
  active,
  speaking,
}: {
  active: boolean;
  speaking: boolean;
}) {
  const heights = active
    ? speaking
      ? [10, 18, 14, 20, 12]
      : [8, 13, 10, 15, 9]
    : [6, 8, 6, 8, 6];

  return (
    <span
      aria-hidden="true"
      className="flex h-7 w-7 shrink-0 items-center justify-center gap-[2.5px] rounded-[6px] bg-[var(--fill)]"
    >
      {heights.map((h, i) => (
        <span
          key={i}
          className={`w-[2px] rounded-full transition-[height] duration-300 ${
            speaking
              ? "bg-[var(--accent)]"
              : active
                ? "bg-[var(--text)]"
                : "bg-[var(--text-3)]"
          }`}
          style={{ height: `${h}px` }}
        />
      ))}
    </span>
  );
}

function renderMessageContent(text: string) {
  const linkRegex = /\[([^\]]+)\]\(([^)]+)\)/g;
  const parts: Array<string | JSX.Element> = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = linkRegex.exec(text)) !== null) {
    const [, linkText, url] = match;
    const index = match.index;

    if (index > lastIndex) {
      parts.push(text.substring(lastIndex, index));
    }

    parts.push(
      <a
        key={`${index}-${url}`}
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="text-[var(--accent)] underline font-medium hover:opacity-80 transition-opacity"
      >
        {linkText}
      </a>
    );

    lastIndex = linkRegex.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(text.substring(lastIndex));
  }

  return parts.length > 0 ? parts : text;
}

export default function AssistantApp() {
  const openApp = useOSStore((s) => s.openApp);
  const pendingAssistantPrompt = useOSStore((s) => s.pendingAssistantPrompt);
  const clearPendingAssistantPrompt = useOSStore(
    (s) => s.clearPendingAssistantPrompt
  );

  const [mode, setMode] = useState<"voice" | "text">(
    VOICE_ASSISTANT_ENABLED ? "voice" : "text"
  );
  const [voiceStatus, setVoiceStatus] = useState<VoiceStatus>("idle");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const hasGreetedRef = useRef(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesRef = useRef<ChatMessage[]>([]);
  const isLoadingRef = useRef(false);
  const dispatchedPromptIdRef = useRef<number | null>(null);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    isLoadingRef.current = isLoading;
  }, [isLoading]);

  useEffect(() => {
    if (mode === "text" && messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isLoading, mode]);

  const handleSendMessage = useCallback(async (textToSend: string) => {
    const clean = textToSend.trim();
    if (!clean || isLoadingRef.current) return;

    const userMessage: ChatMessage = {
      id: `${Date.now()}-user`,
      role: "user",
      content: clean,
    };

    const updatedMessages = [...messagesRef.current, userMessage];
    messagesRef.current = updatedMessages;
    setMessages(updatedMessages);
    setInput("");
    isLoadingRef.current = true;
    setIsLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: updatedMessages.map(({ role, content }) => ({
            role,
            content,
          })),
        }),
      });

      if (!response.ok) throw new Error("Failed to connect to assistant");

      const reader = response.body?.getReader();
      if (!reader) throw new Error("No response reader available");

      const decoder = new TextDecoder();
      let done = false;
      let assistantText = "";
      const assistantMessageId = `${Date.now() + 1}-assistant`;

      setMessages((prev) => [
        ...prev,
        { id: assistantMessageId, role: "assistant", content: "" },
      ]);

      while (!done) {
        const { value, done: doneReading } = await reader.read();
        done = doneReading;
        if (value) {
          const chunk = decoder.decode(value, { stream: !done });
          assistantText += chunk;
          setMessages((prev) =>
            prev.map((msg) =>
              msg.id === assistantMessageId
                ? { ...msg, content: assistantText }
                : msg
            )
          );
        }
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `${Date.now()}-err`,
          role: "assistant",
          content:
            "Sorry, I had trouble connecting. Please try again or contact Nafij directly at sahariannafis70@gmail.com.",
        },
      ]);
    } finally {
      isLoadingRef.current = false;
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!pendingAssistantPrompt) return;
    if (dispatchedPromptIdRef.current === pendingAssistantPrompt.id) return;

    dispatchedPromptIdRef.current = pendingAssistantPrompt.id;
    const question = pendingAssistantPrompt.question;
    clearPendingAssistantPrompt();
    setMode("text");
    setVoiceStatus("idle");
    void handleSendMessage(question);
  }, [clearPendingAssistantPrompt, handleSendMessage, pendingAssistantPrompt]);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void handleSendMessage(input);
  };

  const activeStatusBadge =
    mode === "text"
      ? isLoading
        ? {
            label: "Responding",
            dotClass: "bg-[var(--accent)]",
            textClass: "text-[var(--text)]",
            activeBars: true,
          }
        : {
            label: "Idle",
            dotClass: "bg-[var(--text-3)]",
            textClass: "text-[var(--text-2)]",
            activeBars: false,
          }
      : HEADER_STATUS_BADGES[voiceStatus];

  return (
    <div className="flex h-full min-h-0 flex-col bg-[var(--bg)] text-[var(--text)]">
      {/* Native macOS Messages Contact Header */}
      <div className="os-sidebar flex flex-wrap items-center justify-between gap-2.5 border-r-0 border-b border-[var(--separator)] px-4 py-2.5 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="relative h-8 w-8 shrink-0 overflow-hidden rounded-full border border-[var(--separator)]">
            <Image
              src={profile.avatar128Url}
              alt={profile.avatarAlt}
              width={32}
              height={32}
              sizes="32px"
              className="h-full w-full object-cover"
            />
          </div>
          {mode === "voice" && (
            <VoiceWaveform
              active={activeStatusBadge.activeBars}
              speaking={voiceStatus === "speaking"}
            />
          )}

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-[13px] font-semibold text-[var(--text)] truncate">
                Nafij&apos;s Assistant
              </h2>
              <span
                aria-live="polite"
                className={`inline-flex items-center gap-1.5 text-[11px] font-medium ${activeStatusBadge.textClass}`}
              >
                <span
                  aria-hidden="true"
                  className={`h-1.5 w-1.5 rounded-full ${activeStatusBadge.dotClass}`}
                />
                {activeStatusBadge.label}
              </span>
            </div>
            <p className="text-[11px] text-[var(--text-2)] truncate">
              Messages · Voice &amp; Portfolio AI
            </p>
          </div>
        </div>

        {/* Voice / Text Segmented Control */}
        <div
          role="tablist"
          aria-label="Assistant mode"
          className="inline-flex items-center rounded-[6px] border border-[var(--separator)] bg-[var(--bg)] p-0.5"
        >
          {VOICE_ASSISTANT_ENABLED && (
            <button
              type="button"
              role="tab"
              aria-selected={mode === "voice"}
              onClick={() => setMode("voice")}
              className={`os-focus-ring inline-flex items-center gap-1.5 rounded-[4px] px-2.5 py-1 text-[12px] font-medium transition-colors ${
                mode === "voice"
                  ? "bg-[var(--accent)] text-primary-foreground"
                  : "text-[var(--text-2)] hover:text-[var(--text)]"
              }`}
            >
              <Mic size={12} aria-hidden="true" />
              Voice
            </button>
          )}
          <button
            type="button"
            role="tab"
            aria-selected={mode === "text"}
            onClick={() => {
              setMode("text");
              setVoiceStatus("idle");
            }}
            className={`os-focus-ring inline-flex items-center gap-1.5 rounded-[4px] px-2.5 py-1 text-[12px] font-medium transition-colors ${
              mode === "text"
                ? "bg-[var(--accent)] text-primary-foreground"
                : "text-[var(--text-2)] hover:text-[var(--text)]"
            }`}
          >
            <MessageSquare size={12} aria-hidden="true" />
            Text Chat
          </button>
        </div>
      </div>

      {/* Mode Content */}
      {VOICE_ASSISTANT_ENABLED && mode === "voice" ? (
        <VoiceAssistant
          hasGreetedRef={hasGreetedRef}
          onNavigateContact={() => openApp("mail")}
          onSwitchToText={() => {
            setMode("text");
            setVoiceStatus("idle");
          }}
          onStatusChange={setVoiceStatus}
          onOpenApp={(appId) => openApp(appId)}
        />
      ) : (
        <div className="flex flex-1 min-h-0 flex-col bg-[var(--bg)]">
          <div className="os-scroll flex-1 overflow-y-auto px-4 py-3 space-y-3">
            <p className="text-center text-[11px] font-medium text-[var(--text-3)]">
              Messages · Today
            </p>

            {messages.length === 0 ? (
              <div className="mx-auto max-w-md space-y-3 pt-1">
                <div className="flex items-end gap-2">
                  <Image
                    src={profile.avatar128Url}
                    alt={profile.avatarAlt}
                    width={24}
                    height={24}
                    sizes="24px"
                    className="h-6 w-6 shrink-0 rounded-full object-cover"
                  />
                  <div className="os-card max-w-[85%] rounded-[14px] rounded-bl-[4px] px-3.5 py-2.5 text-[13px] text-[var(--text)] leading-relaxed">
                    Hi! I&apos;m Nafij&apos;s AI assistant. Ask me anything about his
                    Full Stack, Shopify, or Bubble.io work — or tap a prompt below.
                  </div>
                </div>

                <div className="os-card flex items-start gap-2 px-3 py-2 text-[11px] text-[var(--text-2)] leading-relaxed">
                  <ShieldAlert
                    size={14}
                    className="mt-0.5 shrink-0 text-[var(--text-2)]"
                    aria-hidden="true"
                  />
                  <span>
                    This is an AI assistant for users 18+. Audio is processed by
                    Google AI. Please don&apos;t share sensitive information.
                  </span>
                </div>

                <div className="space-y-2">
                  <p className="os-sidebar-header px-0.5">
                    Suggested questions
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {SUGGESTION_CHIPS.map((question) => (
                      <button
                        key={question}
                        type="button"
                        onClick={() => void handleSendMessage(question)}
                        className="os-card-interactive os-focus-ring px-3 py-2 text-left text-[12px] font-medium text-[var(--text)]"
                      >
                        {question}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <>
                {messages.map((message) => {
                  const actions =
                    message.role === "assistant"
                      ? detectAssistantActions(message.content)
                      : [];
                  const isUser = message.role === "user";

                  return (
                    <div
                      key={message.id}
                      className={`flex flex-col ${
                        isUser ? "items-end" : "items-start"
                      }`}
                    >
                      <div
                        className={`flex items-end gap-2 max-w-[88%] ${
                          isUser ? "justify-end" : "justify-start"
                        }`}
                      >
                        {!isUser && (
                          <Image
                            src={profile.avatar128Url}
                            alt={profile.avatarAlt}
                            width={24}
                            height={24}
                            sizes="24px"
                            className="h-6 w-6 shrink-0 rounded-full object-cover"
                          />
                        )}
                        <div
                          className={`rounded-[14px] px-3.5 py-2 text-[13px] whitespace-pre-wrap leading-relaxed ${
                            isUser
                              ? "rounded-br-[4px] bg-[var(--accent)] text-primary-foreground"
                              : "os-card rounded-bl-[4px] text-[var(--text)]"
                          }`}
                        >
                          {renderMessageContent(message.content)}
                        </div>
                      </div>

                      {actions.length > 0 && (
                        <div className="mt-1.5 flex flex-wrap gap-2">
                          {actions.map((act) => (
                            <button
                              key={act.appId}
                              type="button"
                              onClick={() => openApp(act.appId)}
                              className="os-btn-secondary os-focus-ring inline-flex items-center gap-1.5 px-2.5 py-1 text-[12px]"
                            >
                              {act.appId === "photos" ? (
                                <FolderKanban size={12} className="text-[var(--text-2)]" aria-hidden="true" />
                              ) : act.appId === "resume" ? (
                                <FileText size={12} className="text-[var(--text-2)]" aria-hidden="true" />
                              ) : (
                                <Mail size={12} className="text-[var(--text-2)]" aria-hidden="true" />
                              )}
                              {act.label}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </>
            )}

            {isLoading && messages[messages.length - 1]?.role === "user" && (
              <div className="flex justify-start">
                <div className="os-card flex items-center gap-1.5 rounded-[14px] rounded-bl-[4px] px-3.5 py-2.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-[var(--text-2)]" />
                  <span className="h-1.5 w-1.5 rounded-full bg-[var(--text-2)]" />
                  <span className="h-1.5 w-1.5 rounded-full bg-[var(--text-2)]" />
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Messages Input Bar */}
          <form
            onSubmit={handleSubmit}
            className="os-sidebar flex shrink-0 items-center gap-2 border-r-0 border-t border-[var(--separator)] px-3 py-2"
          >
            <div className="os-input flex flex-1 items-center pl-3 pr-1.5 py-1">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Message"
                disabled={isLoading}
                aria-label="Message Nafij's AI Assistant"
                className="flex-1 bg-transparent text-[13px] text-[var(--text)] placeholder:text-[var(--text-3)] focus:outline-none disabled:opacity-50"
              />
              <button
                type="submit"
                aria-label="Send message"
                disabled={isLoading || !input.trim()}
                className="os-btn-primary os-focus-ring ml-2 flex h-6 w-6 shrink-0 items-center justify-center rounded-[4px]"
              >
                <ArrowUp size={14} strokeWidth={2.25} aria-hidden="true" />
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
