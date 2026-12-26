import { test } from "node:test";
import assert from "node:assert/strict";
import { parsePublishLink, webRtcPlayUrl } from "../src/lib/community/live";
import { UploadQueue, partPath, type Part } from "../src/lib/community/liveRecorder";

const host = "customer-abc123.cloudflarestream.com";
const secret = "0123456789abcdef0123456789abcdefk0123456789abcdef0123456789abcdef";

test("accepts only the go-live link, never the playback or stream-key forms", () => {
  const url = `https://${host}/${secret}/webRTC/publish`;
  assert.deepEqual(parsePublishLink(` ${url} `), { host, url });
  assert.equal(parsePublishLink(`https://${host}/${secret}/webRTC/play`), null);
  assert.equal(parsePublishLink(secret), null);
  assert.equal(parsePublishLink(`https://evil.example/${secret}/webRTC/publish`), null);
  assert.equal(parsePublishLink(`https://${host}.evil.example/${secret}/webRTC/publish`), null);
  assert.equal(webRtcPlayUrl(host, "aa"), `https://${host}/aa/webRTC/play`);
});

const part = (seq: number): Part => ({ seq, seconds: 30, blob: new Blob(["x"], { type: "video/mp4" }) });
const noWait = () => Promise.resolve();

test("replay parts upload in order and are retried", async () => {
  const sent: number[] = [];
  let failures = 2;
  const q = new UploadQueue(
    async (p) => {
      if (p.seq === 1 && failures-- > 0) throw new Error("offline");
      sent.push(p.seq);
    },
    () => {},
    noWait
  );
  [0, 1, 2].forEach((n) => q.add(part(n)));
  assert.equal(await q.drain(), true);
  assert.deepEqual(sent, [0, 1, 2]);
  assert.equal(q.saved, 90);
});

test("a part that will not send is kept, and goes when she tries again", async () => {
  let online = false;
  const sent: number[] = [];
  const q = new UploadQueue(
    async (p) => {
      if (!online) throw new Error("offline");
      sent.push(p.seq);
    },
    () => {},
    noWait,
    3
  );
  q.add(part(0));
  q.add(part(1));
  assert.equal(await q.drain(), false);
  assert.equal(q.failed, true);
  assert.equal(q.pending.length, 2);
  online = true;
  q.retry();
  assert.equal(await q.drain(), true);
  assert.deepEqual(sent, [0, 1]);
});

test("a part that arrives as the last one finishes is still sent", async () => {
  const sent: number[] = [];
  const q = new UploadQueue(async (p) => void sent.push(p.seq), () => {}, noWait);
  q.add(part(0));
  await Promise.resolve();
  q.add(part(1));
  await q.drain();
  assert.deepEqual(sent, [0, 1]);
});

test("part files sort in playing order", () => {
  assert.equal(partPath("s", part(7)), "s/00007.mp4");
});
