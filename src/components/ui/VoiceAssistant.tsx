"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { GoogleGenAI, Modality, type LiveServerMessage, type Session } from "@google/genai";
import {
  Mic,
  MicOff,
  PhoneOff,
  Play,
  AlertCircle,
  MessageCircle,
  Mail,
  RotateCcw,
} from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import {
  PcmAudioPlayer,
  arrayBufferToBase64,
  startMicCapture,
  type MicCaptureHandle,
} from "@/lib/voice-audio";

export type VoiceStatus =
  | "idle"
  | "connecting"
  | "listening"
  | "speaking"
  | "error";

interface TranscriptEntry {
  id: string;
  role: "user" | "assistant";
  text: string;
}

interface VoiceTokenResponse {
  token: string;
  model: string;
  voiceName: string;
  expiresAt: string;
  maxSessionSeconds: number;
}

interface VoiceAssistantProps {
  hasGreetedRef: React.MutableRefObject<boolean>;
  onNavigateContact: () => void;
  onSwitchToText?: () => void;
}

const MAX_SESSION_SECONDS = 180;
const SILENCE_TIMEOUT_MS = 45_000;
const SPEECH_RMS_THRESHOLD = 0.015;

const STATE_STYLES: Record<
  VoiceStatus,
  { label: string; dotClass: string; badgeClass: string }
> = {
  idle: {
    label: "Idle",
    dotClass: "bg-muted-foreground",
    badgeClass: "bg-secondary/60 text-muted-foreground border-white/10",
  },
  connecting: {
    label: "Connecting...",
    dotClass: "bg-amber-400 motion-safe:animate-pulse",
    badgeClass: "bg-amber-500/10 text-amber-300 border-amber-500/30",
  },
  listening: {
    label: "Listening",
    dotClass: "bg-green-500 motion-safe:animate-pulse",
    badgeClass: "bg-green-500/10 text-green-300 border-green-500/30",
  },
  speaking: {
    label: "Speaking",
    dotClass: "bg-primary motion-safe:animate-pulse",
    badgeClass: "bg-primary/15 text-primary border-primary/30",
  },
  error: {
    label: "Error",
    dotClass: "bg-destructive",
    badgeClass: "bg-destructive/15 text-destructive border-destructive/30",
  },
};

function formatTime(seconds: number): string {
  const clamped = Math.max(0, seconds);
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export default function VoiceAssistant({
  hasGreetedRef,
  onNavigateContact,
  onSwitchToText,
}: VoiceAssistantProps) {
  const [status, setStatus] = useState<VoiceStatus>("idle");
  const [isMuted, setIsMuted] = useState(false);
  const [remainingSeconds, setRemainingSeconds] = useState(MAX_SESSION_SECONDS);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);

  const sessionRef = useRef<Session | null>(null);
  const micRef = useRef<MicCaptureHandle | null>(null);
  const playerRef = useRef<PcmAudioPlayer | null>(null);
  const isStartingRef = useRef(false);
  const isClosingRef = useRef(false);
  const isMutedRef = useRef(false);
  const statusRef = useRef<VoiceStatus>("idle");
  const turnCompleteReceivedRef = useRef(true);
  const lastActivityAtRef = useRef(Date.now());
  const sessionTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const silenceTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const activeUserEntryIdRef = useRef<string | null>(null);
  const activeAssistantEntryIdRef = useRef<string | null>(null);
  const transcriptEndRef = useRef<HTMLDivElement>(null);

  const updateStatus = useCallback((next: VoiceStatus) => {
    statusRef.current = next;
    setStatus(next);
  }, []);

  const clearTimers = useCallback(() => {
    if (sessionTimerRef.current) {
      clearInterval(sessionTimerRef.current);
      sessionTimerRef.current = null;
    }
    if (silenceTimerRef.current) {
      clearInterval(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
  }, []);

  const appendTranscriptChunk = useCallback(
    (role: "user" | "assistant", chunk: string) => {
      if (!chunk) return;
      const activeRef =
        role === "user" ? activeUserEntryIdRef : activeAssistantEntryIdRef;
      const otherRef =
        role === "user" ? activeAssistantEntryIdRef : activeUserEntryIdRef;

      // Starting a new speaker turn closes the previous speaker's open bubble
      otherRef.current = null;

      setTranscript((prev) => {
        const activeId = activeRef.current;
        if (activeId) {
          const idx = prev.findIndex((item) => item.id === activeId);
          if (idx !== -1) {
            const updated = [...prev];
            updated[idx] = {
              ...updated[idx],
              text: `${updated[idx].text}${chunk}`,
            };
            return updated;
          }
        }
        const id = `${role}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        activeRef.current = id;
        return [...prev, { id, role, text: chunk }];
      });
    },
    []
  );

  const teardownSession = useCallback(
    async (nextStatus: VoiceStatus = "idle", notice?: string) => {
      isClosingRef.current = true;
      isStartingRef.current = false;
      clearTimers();

      const currentSession = sessionRef.current;
      sessionRef.current = null;
      if (currentSession) {
        try {
          if (!isMutedRef.current) {
            currentSession.sendRealtimeInput({ audioStreamEnd: true });
          }
        } catch {
          // Ignore send errors on closed socket
        }
        try {
          currentSession.close();
        } catch {
          // Ignore close errors
        }
      }

      const currentMic = micRef.current;
      micRef.current = null;
      if (currentMic) {
        await currentMic.stop();
      }

      const currentPlayer = playerRef.current;
      playerRef.current = null;
      if (currentPlayer) {
        await currentPlayer.close();
      }

      activeUserEntryIdRef.current = null;
      activeAssistantEntryIdRef.current = null;
      turnCompleteReceivedRef.current = true;
      isMutedRef.current = false;
      setIsMuted(false);
      setRemainingSeconds(MAX_SESSION_SECONDS);
      updateStatus(nextStatus);
      if (notice !== undefined) {
        setStatusNotice(notice);
      }
      isClosingRef.current = false;
    },
    [clearTimers, updateStatus]
  );

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [transcript, status]);

  useEffect(() => {
    const handleUnload = () => {
      void teardownSession("idle");
    };

    window.addEventListener("beforeunload", handleUnload);
    window.addEventListener("pagehide", handleUnload);
    return () => {
      window.removeEventListener("beforeunload", handleUnload);
      window.removeEventListener("pagehide", handleUnload);
      void teardownSession("idle");
    };
  }, [teardownSession]);

  const handleServerMessage = useCallback(
    (message: LiveServerMessage) => {
      const sc = message.serverContent;
      if (!sc) return;

      if (sc.interrupted) {
        playerRef.current?.interrupt();
        activeAssistantEntryIdRef.current = null;
        turnCompleteReceivedRef.current = true;
        lastActivityAtRef.current = Date.now();
        updateStatus("listening");
        return;
      }

      if (sc.inputTranscription?.text) {
        lastActivityAtRef.current = Date.now();
        appendTranscriptChunk("user", sc.inputTranscription.text);
      }

      if (sc.outputTranscription?.text) {
        lastActivityAtRef.current = Date.now();
        appendTranscriptChunk("assistant", sc.outputTranscription.text);
      }

      const parts = sc.modelTurn?.parts;
      if (parts && parts.length > 0) {
        for (const part of parts) {
          const inlineData = part.inlineData;
          if (
            inlineData?.data &&
            (!inlineData.mimeType || inlineData.mimeType.startsWith("audio/"))
          ) {
            turnCompleteReceivedRef.current = false;
            lastActivityAtRef.current = Date.now();
            updateStatus("speaking");
            playerRef.current?.enqueueBase64Pcm(inlineData.data);
          }
        }
      }

      if (sc.turnComplete) {
        turnCompleteReceivedRef.current = true;
        activeAssistantEntryIdRef.current = null;
        lastActivityAtRef.current = Date.now();
        if (!playerRef.current?.isPlaying) {
          updateStatus("listening");
        }
      }
    },
    [appendTranscriptChunk, updateStatus]
  );

  const startSession = async () => {
    if (isStartingRef.current || sessionRef.current) return;
    isStartingRef.current = true;
    isClosingRef.current = false;
    setErrorMessage(null);
    setStatusNotice(null);
    updateStatus("connecting");

    try {
      // Unlock playback AudioContext inside direct Start click gesture (required for Safari)
      const player = new PcmAudioPlayer(() => {
        if (
          !isClosingRef.current &&
          turnCompleteReceivedRef.current &&
          statusRef.current === "speaking"
        ) {
          lastActivityAtRef.current = Date.now();
          updateStatus("listening");
        }
      });
      await player.ensureReady();
      playerRef.current = player;

      // Request microphone capture only after explicit Start click
      const mic = await startMicCapture((pcmBuffer, rms) => {
        const activeSession = sessionRef.current;
        if (!activeSession || isMutedRef.current) return;

        if (rms > SPEECH_RMS_THRESHOLD) {
          lastActivityAtRef.current = Date.now();
        }

        const base64Audio = arrayBufferToBase64(pcmBuffer);
        try {
          activeSession.sendRealtimeInput({
            audio: {
              data: base64Audio,
              mimeType: "audio/pcm;rate=16000",
            },
          });
        } catch {
          // Ignore transient send errors during disconnect
        }
      });
      micRef.current = mic;

      // Request single-use short-lived ephemeral token from server
      const tokenRes = await fetch("/api/voice-token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });

      const tokenPayload = (await tokenRes.json().catch(() => ({}))) as Partial<
        VoiceTokenResponse & { error?: string; reason?: string }
      >;

      if (!tokenRes.ok || !tokenPayload.token || !tokenPayload.model) {
        throw new Error(
          tokenPayload.error ||
            "Could not connect to the voice assistant. Please try again or contact Nafij directly."
        );
      }

      const ai = new GoogleGenAI({
        apiKey: tokenPayload.token,
        httpOptions: { apiVersion: "v1alpha" },
      });

      const session = await ai.live.connect({
        model: tokenPayload.model,
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName: tokenPayload.voiceName || "Aoede",
              },
            },
          },
          inputAudioTranscription: {},
          outputAudioTranscription: {},
        },
        callbacks: {
          onmessage: handleServerMessage,
          onerror: () => {
            if (!isClosingRef.current) {
              setErrorMessage(
                "Voice connection lost. Please contact Nafij via WhatsApp or the Contact page."
              );
              void teardownSession("error");
            }
          },
          onclose: (event) => {
            if (!isClosingRef.current && statusRef.current !== "error") {
              const reason =
                event.code && event.code !== 1000
                  ? "Voice session disconnected."
                  : "Voice session ended.";
              void teardownSession("idle", reason);
            }
          },
        },
      });

      // Guard if panel closed while connecting
      if (isClosingRef.current) {
        session.close();
        await teardownSession("idle");
        return;
      }

      sessionRef.current = session;
      const maxSeconds = tokenPayload.maxSessionSeconds || MAX_SESSION_SECONDS;
      setRemainingSeconds(maxSeconds);
      lastActivityAtRef.current = Date.now();
      updateStatus("listening");

      // Trigger one brief greeting only on the first session open (never repeat on reconnect)
      if (!hasGreetedRef.current) {
        hasGreetedRef.current = true;
        session.sendClientContent({
          turns: [
            {
              role: "user",
              parts: [
                {
                  text: "Greet the visitor warmly in one short sentence as Nafij's AI assistant and ask how you can help them learn about Nafij.",
                },
              ],
            },
          ],
          turnComplete: true,
        });
      }

      const startedAt = Date.now();
      sessionTimerRef.current = setInterval(() => {
        const elapsed = Math.floor((Date.now() - startedAt) / 1000);
        const left = Math.max(0, maxSeconds - elapsed);
        setRemainingSeconds(left);
        if (left <= 0) {
          void teardownSession(
            "idle",
            "Session ended after the 3-minute limit."
          );
        }
      }, 1000);

      silenceTimerRef.current = setInterval(() => {
        if (statusRef.current === "speaking") {
          lastActivityAtRef.current = Date.now();
          return;
        }
        if (Date.now() - lastActivityAtRef.current >= SILENCE_TIMEOUT_MS) {
          void teardownSession(
            "idle",
            "Session ended automatically after 45 seconds of silence."
          );
        }
      }, 1000);
    } catch (err) {
      const errorObj = err as { name?: string; message?: string };
      let friendlyMessage =
        errorObj?.message ||
        "Unable to start voice chat. Please contact Nafij directly.";

      if (
        errorObj?.name === "NotAllowedError" ||
        errorObj?.name === "PermissionDeniedError"
      ) {
        friendlyMessage =
          "Microphone access was blocked. Please allow mic permissions in your browser or contact Nafij below.";
      } else if (
        errorObj?.name === "NotFoundError" ||
        errorObj?.name === "DevicesNotFoundError"
      ) {
        friendlyMessage =
          "No microphone was found on this device. You can message Nafij via WhatsApp or the Contact page.";
      }

      setErrorMessage(friendlyMessage);
      await teardownSession("error");
    } finally {
      isStartingRef.current = false;
    }
  };

  const handleToggleMute = () => {
    const nextMuted = !isMutedRef.current;
    isMutedRef.current = nextMuted;
    setIsMuted(nextMuted);
    micRef.current?.setMuted(nextMuted);

    if (nextMuted && sessionRef.current) {
      try {
        sessionRef.current.sendRealtimeInput({ audioStreamEnd: true });
      } catch {
        // Ignore if session already closed
      }
    } else {
      lastActivityAtRef.current = Date.now();
    }
  };

  const handleEndSession = () => {
    void teardownSession("idle", "Voice session ended.");
  };

  const isSessionActive =
    status === "connecting" || status === "listening" || status === "speaking";
  const badge = STATE_STYLES[status];

  return (
    <div className="flex-1 flex flex-col min-h-0">
      {/* Status & Timer Bar */}
      <div className="px-4 py-2.5 border-b border-white/10 flex items-center justify-between bg-background/40">
        <span
          className={`inline-flex items-center gap-2 px-2.5 py-1 rounded-full text-xs font-medium border ${badge.badgeClass}`}
        >
          <span
            aria-hidden="true"
            className={`w-2 h-2 rounded-full ${badge.dotClass}`}
          />
          {badge.label}
        </span>

        <div className="flex items-center gap-3">
          {isSessionActive && (
            <span
              className="text-xs font-mono text-muted-foreground"
              aria-label="Remaining session time"
            >
              {formatTime(remainingSeconds)}
            </span>
          )}
          {onSwitchToText && !isSessionActive && (
            <button
              type="button"
              onClick={onSwitchToText}
              className="text-xs text-muted-foreground hover:text-primary transition-colors inline-flex items-center gap-1"
            >
              <MessageCircle size={13} />
              Text chat
            </button>
          )}
        </div>
      </div>

      {/* Transcript / Pre-Start / Error Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 scrollbar-thin">
        {transcript.length === 0 && status !== "error" && (
          <div className="space-y-3 my-auto pt-2">
            <div className="p-3.5 rounded-xl bg-secondary/40 border border-white/10 space-y-2">
              <p className="text-sm font-medium text-foreground">
                Talk with Nafij&apos;s AI Voice Assistant
              </p>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Ask in English or Bangla about Nafij&apos;s skills, services,
                Shopify &amp; Bubble.io projects, experience, or contact details.
              </p>
            </div>

            {!isSessionActive && (
              <div className="p-3 rounded-xl bg-primary/5 border border-primary/20">
                <p className="text-xs text-muted-foreground leading-relaxed">
                  This is an AI assistant for users 18+. Audio is processed by
                  Google AI. Please don&apos;t share sensitive information.
                </p>
              </div>
            )}

            {statusNotice && !isSessionActive && (
              <p className="text-xs text-center text-muted-foreground pt-1">
                {statusNotice}
              </p>
            )}
          </div>
        )}

        {transcript.map((entry) => (
          <div
            key={entry.id}
            className={`flex ${
              entry.role === "user" ? "justify-end" : "justify-start"
            }`}
          >
            <div
              className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-xs sm:text-sm leading-relaxed ${
                entry.role === "user"
                  ? "bg-primary text-primary-foreground rounded-tr-none"
                  : "bg-secondary/70 text-foreground border border-white/10 rounded-tl-none"
              }`}
            >
              <span className="block text-[10px] opacity-75 font-medium mb-0.5">
                {entry.role === "user" ? "You" : "AI Assistant"}
              </span>
              {entry.text}
            </div>
          </div>
        ))}

        {status === "error" && errorMessage && (
          <div className="p-3.5 rounded-xl bg-destructive/10 border border-destructive/30 space-y-3">
            <div className="flex items-start gap-2.5">
              <AlertCircle
                size={18}
                className="text-destructive shrink-0 mt-0.5"
              />
              <p className="text-xs text-foreground leading-relaxed">
                {errorMessage}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <a
                href="https://wa.me/8801633003462"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-green-500 text-white text-xs font-medium hover:bg-green-600 transition-colors"
              >
                <FaWhatsapp size={14} />
                WhatsApp
              </a>
              <Link
                href="/contact"
                onClick={onNavigateContact}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-secondary text-foreground border border-white/10 text-xs font-medium hover:border-primary/40 transition-colors"
              >
                <Mail size={14} />
                Contact Page
              </Link>
              <button
                type="button"
                onClick={() => void startSession()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary/15 text-primary border border-primary/30 text-xs font-medium hover:bg-primary/25 transition-colors"
              >
                <RotateCcw size={13} />
                Try Again
              </button>
            </div>
          </div>
        )}

        <div ref={transcriptEndRef} />
      </div>

      {/* Bottom Action Controls */}
      <div className="p-3.5 border-t border-white/10 bg-background/90 flex items-center justify-center gap-3">
        {!isSessionActive ? (
          <button
            type="button"
            onClick={() => void startSession()}
            className="w-full py-2.5 px-4 rounded-xl bg-primary text-primary-foreground font-medium text-sm inline-flex items-center justify-center gap-2 glow-primary hover:opacity-95 transition-opacity"
          >
            <Play size={16} />
            Start Voice Chat
          </button>
        ) : (
          <>
            <button
              type="button"
              onClick={handleToggleMute}
              disabled={status === "connecting"}
              className={`flex-1 py-2.5 px-3 rounded-xl text-sm font-medium inline-flex items-center justify-center gap-2 border transition-colors disabled:opacity-50 ${
                isMuted
                  ? "bg-amber-500/15 text-amber-300 border-amber-500/40"
                  : "bg-secondary/70 text-foreground border-white/10 hover:border-primary/40"
              }`}
            >
              {isMuted ? <MicOff size={16} /> : <Mic size={16} />}
              {isMuted ? "Unmute" : "Mute"}
            </button>

            <button
              type="button"
              onClick={handleEndSession}
              className="flex-1 py-2.5 px-3 rounded-xl bg-destructive text-destructive-foreground text-sm font-medium inline-flex items-center justify-center gap-2 hover:opacity-95 transition-opacity"
            >
              <PhoneOff size={16} />
              End
            </button>
          </>
        )}
      </div>
    </div>
  );
}
