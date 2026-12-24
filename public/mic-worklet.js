// Turns microphone sound into 16 kHz, 16-bit chunks of about 100 ms.
class Mic extends AudioWorkletProcessor {
  constructor() {
    super();
    this.step = sampleRate / 16000;
    this.at = 0;
    this.sum = 0;
    this.count = 0;
    this.out = [];
  }
  process(inputs) {
    const input = inputs[0][0];
    if (!input) return true;
    for (let i = 0; i < input.length; i++) {
      this.sum += input[i];
      this.count++;
      this.at++;
      if (this.at >= this.step) {
        this.at -= this.step;
        const s = Math.max(-1, Math.min(1, this.sum / this.count));
        this.out.push(s < 0 ? s * 0x8000 : s * 0x7fff);
        this.sum = 0;
        this.count = 0;
        if (this.out.length === 1600) {
          const pcm = Int16Array.from(this.out);
          this.port.postMessage(pcm.buffer, [pcm.buffer]);
          this.out = [];
        }
      }
    }
    return true;
  }
}
registerProcessor("mic", Mic);
