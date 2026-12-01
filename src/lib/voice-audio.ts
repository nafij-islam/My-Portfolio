"use client";

export const GEMINI_INPUT_SAMPLE_RATE = 16000;
export const GEMINI_OUTPUT_SAMPLE_RATE = 24000;

type AudioContextConstructor = typeof AudioContext;

function getAudioContextConstructor(): AudioContextConstructor | null {
  if (typeof window === "undefined") return null;
  const win = window as Window & {
    webkitAudioContext?: AudioContextConstructor;
  };
  return window.AudioContext || win.webkitAudioContext || null;
}

export function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = "";
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode.apply(null, Array.from(slice));
  }
  return btoa(binary);
}

export function base64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Schedules and plays 24kHz 16-bit little-endian PCM chunks from Gemini Live API,
 * with clean interruption support for barge-in.
 */
export class PcmAudioPlayer {
  private ctx: AudioContext | null = null;
  private nextStartTime = 0;
  private activeSources = new Set<AudioBufferSourceNode>();
  private carryByte: number | null = null;
  private onPlaybackEmpty?: () => void;

  constructor(onPlaybackEmpty?: () => void) {
    this.onPlaybackEmpty = onPlaybackEmpty;
  }

  async ensureReady(): Promise<void> {
    const AudioCtx = getAudioContextConstructor();
    if (!AudioCtx) {
      throw new Error("Web Audio API is not supported in this browser.");
    }

    if (!this.ctx || this.ctx.state === "closed") {
      try {
        this.ctx = new AudioCtx({ sampleRate: GEMINI_OUTPUT_SAMPLE_RATE });
      } catch {
        // Safari fallback: allow native hardware sample rate (AudioBuffer handles 24kHz)
        this.ctx = new AudioCtx();
      }
    }

    if (this.ctx.state === "suspended") {
      await this.ctx.resume();
    }
  }

  get isPlaying(): boolean {
    return this.activeSources.size > 0;
  }

  enqueueBase64Pcm(base64Data: string): void {
    if (!this.ctx || this.ctx.state === "closed") return;

    const rawBytes = base64ToBytes(base64Data);
    if (rawBytes.length === 0) return;

    let bytes = rawBytes;
    if (this.carryByte !== null) {
      const merged = new Uint8Array(rawBytes.length + 1);
      merged[0] = this.carryByte;
      merged.set(rawBytes, 1);
      bytes = merged;
      this.carryByte = null;
    }

    if (bytes.length % 2 === 1) {
      this.carryByte = bytes[bytes.length - 1];
      bytes = bytes.subarray(0, bytes.length - 1);
    }

    const sampleCount = bytes.length / 2;
    if (sampleCount === 0) return;

    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const floatSamples = new Float32Array(sampleCount);
    for (let i = 0; i < sampleCount; i++) {
      floatSamples[i] = view.getInt16(i * 2, true) / 0x8000;
    }

    const audioBuffer = this.ctx.createBuffer(
      1,
      floatSamples.length,
      GEMINI_OUTPUT_SAMPLE_RATE
    );
    audioBuffer.copyToChannel(floatSamples, 0);

    const source = this.ctx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(this.ctx.destination);

    const now = this.ctx.currentTime;
    const startTime = Math.max(now + 0.01, this.nextStartTime);
    this.nextStartTime = startTime + audioBuffer.duration;

    this.activeSources.add(source);
    source.onended = () => {
      this.activeSources.delete(source);
      if (this.activeSources.size === 0) {
        this.onPlaybackEmpty?.();
      }
    };

    source.start(startTime);
  }

  interrupt(): void {
    this.carryByte = null;
    this.activeSources.forEach((source) => {
      source.onended = null;
      try {
        source.stop();
      } catch {
        // Source may have already stopped
      }
      source.disconnect();
    });
    this.activeSources.clear();
    if (this.ctx && this.ctx.state !== "closed") {
      this.nextStartTime = this.ctx.currentTime;
    } else {
      this.nextStartTime = 0;
    }
  }

  async close(): Promise<void> {
    this.interrupt();
    if (this.ctx && this.ctx.state !== "closed") {
      try {
        await this.ctx.close();
      } catch {
        // Ignore close errors during teardown
      }
    }
    this.ctx = null;
  }
}

export interface MicCaptureHandle {
  setMuted: (muted: boolean) => void;
  stop: () => Promise<void>;
}

/**
 * Captures single-channel microphone audio via AudioWorklet and emits
 * 16kHz 16-bit little-endian PCM buffers + RMS level.
 */
export async function startMicCapture(
  onPcmChunk: (pcmBuffer: ArrayBuffer, rms: number) => void
): Promise<MicCaptureHandle> {
  if (
    typeof navigator === "undefined" ||
    !navigator.mediaDevices?.getUserMedia
  ) {
    throw new Error("Microphone access is not supported in this browser.");
  }

  const AudioCtx = getAudioContextConstructor();
  if (!AudioCtx) {
    throw new Error("Web Audio API is not supported in this browser.");
  }

  const stream = await navigator.mediaDevices.getUserMedia({
    audio: {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
      channelCount: 1,
    },
  });

  let ctx: AudioContext | null = null;
  try {
    try {
      ctx = new AudioCtx({ sampleRate: GEMINI_INPUT_SAMPLE_RATE });
    } catch {
      // Safari / hardware fallback (worklet resamples down to 16kHz)
      ctx = new AudioCtx();
    }

    if (ctx.state === "suspended") {
      await ctx.resume();
    }

    if (!ctx.audioWorklet) {
      throw new Error("AudioWorklet is not supported in this browser.");
    }

    await ctx.audioWorklet.addModule("/worklets/pcm-processor.js");

    const source = ctx.createMediaStreamSource(stream);
    const workletNode = new AudioWorkletNode(ctx, "pcm-processor");
    const silentGain = ctx.createGain();
    silentGain.gain.value = 0;

    workletNode.port.onmessage = (
      event: MessageEvent<{ pcm?: ArrayBuffer; rms?: number }>
    ) => {
      if (event.data?.pcm) {
        onPcmChunk(event.data.pcm, event.data.rms ?? 0);
      }
    };

    source.connect(workletNode);
    workletNode.connect(silentGain);
    silentGain.connect(ctx.destination);

    return {
      setMuted(muted: boolean) {
        for (const track of stream.getAudioTracks()) {
          track.enabled = !muted;
        }
        workletNode.port.postMessage({ muted });
      },
      async stop() {
        workletNode.port.onmessage = null;
        try {
          workletNode.disconnect();
          source.disconnect();
          silentGain.disconnect();
        } catch {
          // Ignore disconnect errors
        }
        for (const track of stream.getTracks()) {
          track.stop();
        }
        if (ctx && ctx.state !== "closed") {
          try {
            await ctx.close();
          } catch {
            // Ignore close errors
          }
        }
      },
    };
  } catch (err) {
    for (const track of stream.getTracks()) {
      track.stop();
    }
    if (ctx && ctx.state !== "closed") {
      await ctx.close().catch(() => {});
    }
    throw err;
  }
}
