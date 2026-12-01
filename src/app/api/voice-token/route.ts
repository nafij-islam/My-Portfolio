import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI, Modality } from "@google/genai";
import { buildVoiceSystemInstruction } from "@/lib/voice-prompt";
import { checkVoiceRateLimit, isAllowedOrigin } from "@/lib/voice-rate-limit";

export const dynamic = "force-dynamic";

const LIVE_MODEL = "gemini-3.8-live";
const VOICE_NAME = "Aoede";
const MAX_SESSION_SECONDS = 180; // 3 minutes max per session
const NEW_SESSION_WINDOW_MS = 60 * 1000; // 60 seconds to open WebSocket
const TOKEN_LIFETIME_MS = (MAX_SESSION_SECONDS + 15) * 1000; // 3m15s hard token expiry

function isVoiceAssistantEnabled(): boolean {
  return (
    process.env.VOICE_ASSISTANT_ENABLED !== "false" &&
    process.env.NEXT_PUBLIC_VOICE_ASSISTANT_ENABLED !== "false"
  );
}

export async function GET() {
  return NextResponse.json(
    {
      enabled: isVoiceAssistantEnabled() && Boolean(process.env.GEMINI_API_KEY),
    },
    { status: 200 }
  );
}

export async function POST(req: NextRequest) {
  if (!isVoiceAssistantEnabled()) {
    return NextResponse.json(
      { error: "Voice assistant is currently disabled." },
      { status: 503 }
    );
  }

  if (!isAllowedOrigin(req)) {
    return NextResponse.json(
      { error: "Forbidden request origin." },
      { status: 403 }
    );
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "Voice assistant is not configured on the server." },
      { status: 503 }
    );
  }

  const rateLimit = await checkVoiceRateLimit(req);
  if (!rateLimit.allowed) {
    const message =
      rateLimit.reason === "daily_quota"
        ? "Today's voice assistant quota has been reached. Please contact Nafij directly."
        : "Too many voice session requests. Please wait a moment and try again.";

    return NextResponse.json(
      {
        error: message,
        reason: rateLimit.reason,
      },
      {
        status: 429,
        headers: rateLimit.retryAfterSeconds
          ? { "Retry-After": String(rateLimit.retryAfterSeconds) }
          : undefined,
      }
    );
  }

  try {
    const now = Date.now();
    const newSessionExpireTime = new Date(
      now + NEW_SESSION_WINDOW_MS
    ).toISOString();
    const expireTime = new Date(now + TOKEN_LIFETIME_MS).toISOString();
    const systemInstruction = buildVoiceSystemInstruction();

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { apiVersion: "v1alpha" },
    });

    const authToken = await ai.authTokens.create({
      config: {
        uses: 1,
        newSessionExpireTime,
        expireTime,
        liveConnectConstraints: {
          model: LIVE_MODEL,
          config: {
            responseModalities: [Modality.AUDIO],
            temperature: 0.4,
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: {
                  voiceName: VOICE_NAME,
                },
              },
            },
            inputAudioTranscription: {},
            outputAudioTranscription: {},
            systemInstruction,
          },
        },
      },
    });

    if (!authToken.name) {
      throw new Error("Empty ephemeral token received from Gemini API.");
    }

    return NextResponse.json(
      {
        token: authToken.name,
        model: LIVE_MODEL,
        voiceName: VOICE_NAME,
        expiresAt: expireTime,
        maxSessionSeconds: MAX_SESSION_SECONDS,
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate",
        },
      }
    );
  } catch (error) {
    console.error("Failed to create Gemini voice ephemeral token");
    const status =
      typeof error === "object" &&
      error !== null &&
      "status" in error &&
      typeof (error as { status?: unknown }).status === "number"
        ? (error as { status: number }).status
        : 500;

    if (status === 429) {
      return NextResponse.json(
        {
          error:
            "Gemini API quota limit reached. Please contact Nafij directly.",
          reason: "provider_quota",
        },
        { status: 429 }
      );
    }

    return NextResponse.json(
      { error: "Could not start voice session. Please try again later." },
      { status: 500 }
    );
  }
}
