const TARGET_SAMPLE_RATE = 16000;
const CHUNK_SAMPLES = 512; // 32ms at 16kHz (within recommended 20-40ms window)

class PcmProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this._buffer = new Int16Array(CHUNK_SAMPLES);
    this._bufferOffset = 0;
    this._resampleCarry = 0;
    this._prevSample = 0;
    this._hasPrevSample = false;
    this._muted = false;

    this.port.onmessage = (event) => {
      if (event.data && typeof event.data.muted === "boolean") {
        this._muted = event.data.muted;
      }
    };
  }

  _pushSample(floatSample) {
    const clamped = Math.max(-1, Math.min(1, floatSample));
    this._buffer[this._bufferOffset++] =
      clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;

    if (this._bufferOffset >= CHUNK_SAMPLES) {
      let sumSquares = 0;
      for (let i = 0; i < CHUNK_SAMPLES; i++) {
        const normalized = this._buffer[i] / 0x8000;
        sumSquares += normalized * normalized;
      }
      const rms = Math.sqrt(sumSquares / CHUNK_SAMPLES);

      const copy = new Int16Array(this._buffer);
      this.port.postMessage({ pcm: copy.buffer, rms }, [copy.buffer]);
      this._bufferOffset = 0;
    }
  }

  process(inputs) {
    const input = inputs[0];
    if (!input || input.length === 0 || this._muted) {
      return true;
    }

    const channel = input[0];
    if (!channel || channel.length === 0) {
      return true;
    }

    // Native 16kHz path
    if (sampleRate === TARGET_SAMPLE_RATE) {
      for (let i = 0; i < channel.length; i++) {
        this._pushSample(channel[i]);
      }
      return true;
    }

    // Linear resampling from browser/OS sampleRate (e.g. 44.1kHz or 48kHz on Safari) to 16kHz
    const ratio = sampleRate / TARGET_SAMPLE_RATE;
    let pos = this._resampleCarry;

    while (pos < channel.length) {
      const idx = Math.floor(pos);
      const frac = pos - idx;
      const s0 =
        idx === 0 && this._hasPrevSample
          ? this._prevSample
          : channel[Math.max(0, idx)];
      const s1 =
        idx + 1 < channel.length ? channel[idx + 1] : channel[channel.length - 1];
      const interpolated = s0 + (s1 - s0) * frac;
      this._pushSample(interpolated);
      pos += ratio;
    }

    this._resampleCarry = pos - channel.length;
    this._prevSample = channel[channel.length - 1];
    this._hasPrevSample = true;

    return true;
  }
}

registerProcessor("pcm-processor", PcmProcessor);
