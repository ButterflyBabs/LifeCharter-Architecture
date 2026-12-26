import { test } from "node:test";
import assert from "node:assert/strict";
import { parsePlayerLink } from "../src/lib/community/live";

const id = "0123456789abcdef0123456789abcdef";
const host = "customer-abc123.cloudflarestream.com";

test("reads the player link from any form Cloudflare offers", () => {
  const want = { host, inputId: id };
  assert.deepEqual(parsePlayerLink(`https://${host}/${id}/iframe`), want);
  assert.deepEqual(parsePlayerLink(`https://${host}/${id}/manifest/video.m3u8`), want);
  assert.deepEqual(parsePlayerLink(`<iframe src="https://${host}/${id}/iframe" allowfullscreen></iframe>`), want);
});

test("refuses other sites, stream keys and lookalike hosts", () => {
  assert.equal(parsePlayerLink("rtmps://live.cloudflare.com:443/live/"), null);
  assert.equal(parsePlayerLink(id), null);
  assert.equal(parsePlayerLink(`https://evil.example/${host}/${id}/iframe`), null);
  assert.equal(parsePlayerLink(`https://${host}.evil.example/${id}/iframe`), null);
});
