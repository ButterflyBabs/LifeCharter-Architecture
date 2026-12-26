// The replay of a broadcast from the Collective is recorded in the host's own
// browser as short, complete video files that upload while she is still live,
// so a crash or a sleeping computer loses seconds, not the session.

export const PART_SECONDS = 30;

export interface Part {
  seq: number;
  blob: Blob;
  seconds: number;
}

// MP4 first: it plays on every phone, iPhones included.
const TYPES = ["video/mp4;codecs=avc1.42E01E,mp4a.40.2", "video/mp4", "video/webm;codecs=vp8,opus", "video/webm"];

export const partPath = (sessionId: string, part: { seq: number; blob: Blob }) => `${sessionId}/${String(part.seq).padStart(5, "0")}.${part.blob.type === "video/mp4" ? "mp4" : "webm"}`;

export class PartRecorder {
  private rec: MediaRecorder | null = null;
  private stream: MediaStream | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private seq = 0;

  constructor(private onPart: (part: Part) => void) {}

  // Start recording, or carry on from a new source (camera to screen and back).
  use(stream: MediaStream) {
    this.stream = stream;
    this.roll();
  }

  // Finish the current file and begin the next. The new one starts first, so nothing is missed.
  private roll() {
    if (!this.stream) return;
    const old = this.rec;
    const mimeType = TYPES.find((t) => MediaRecorder.isTypeSupported(t));
    const rec = new MediaRecorder(this.stream, { mimeType, videoBitsPerSecond: 1_500_000, audioBitsPerSecond: 96_000 });
    const chunks: Blob[] = [];
    const seq = this.seq++;
    let began = 0;
    rec.ondataavailable = (e) => chunks.push(e.data);
    rec.onstop = () => {
      const type = (rec.mimeType || mimeType || "video/webm").split(";")[0];
      const blob = new Blob(chunks, { type });
      if (blob.size) this.onPart({ seq, blob, seconds: Math.max(0, (performance.now() - began) / 1000) });
    };
    rec.start(1000);
    began = performance.now();
    this.rec = rec;
    if (old && old.state !== "inactive") old.stop();
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => this.roll(), PART_SECONDS * 1000);
  }

  stop(): Promise<void> {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    this.stream = null;
    const rec = this.rec;
    this.rec = null;
    if (!rec || rec.state === "inactive") return Promise.resolve();
    return new Promise((done) => {
      rec.addEventListener("stop", () => done());
      rec.stop();
    });
  }
}

// Uploads parts one at a time, trying each several times. Nothing is dropped:
// a part that will not send stays in the queue until retry().
export class UploadQueue {
  private waiting: Part[] = [];
  private running: Promise<void> | null = null;
  failed = false;
  /** Seconds of video safely uploaded. */
  saved = 0;

  constructor(
    private send: (part: Part) => Promise<void>,
    private changed: () => void = () => {},
    private wait: (ms: number) => Promise<void> = (ms) => new Promise((r) => setTimeout(r, ms)),
    private tries = 6
  ) {}

  get pending(): readonly Part[] {
    return this.waiting;
  }

  add(part: Part) {
    this.waiting.push(part);
    this.waiting.sort((a, b) => a.seq - b.seq);
    if (!this.failed) this.run();
    this.changed();
  }

  retry() {
    this.failed = false;
    this.run();
    this.changed();
  }

  /** Resolves when everything has uploaded (true) or one part gave up (false). */
  async drain(): Promise<boolean> {
    while (this.running) await this.running;
    return this.waiting.length === 0;
  }

  private run() {
    if (this.running || !this.waiting.length) return;
    this.running = (async () => {
      while (this.waiting.length) {
        const part = this.waiting[0];
        let sent = false;
        for (let i = 0; i < this.tries && !sent; i++) {
          try {
            await this.send(part);
            sent = true;
          } catch {
            if (i < this.tries - 1) await this.wait(Math.min(15_000, 1000 * 2 ** i));
          }
        }
        if (!sent) {
          this.failed = true;
          break;
        }
        this.waiting.splice(this.waiting.indexOf(part), 1);
        this.saved += part.seconds;
        this.changed();
      }
    })().finally(() => {
      this.running = null;
      if (!this.failed) this.run(); // one may have arrived as the last finished
      this.changed();
    });
  }
}
