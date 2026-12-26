// Send video to, or play it from, Cloudflare Stream in the browser (WHIP/WHEP).

const CONFIG: RTCConfiguration = { iceServers: [{ urls: "stun:stun.cloudflare.com:3478" }], bundlePolicy: "max-bundle" };

export interface Link {
  pc: RTCPeerConnection;
  close: () => void;
}

// Give the browser a moment to list its network routes before sending the offer.
function gathered(pc: RTCPeerConnection, ms = 2000) {
  return new Promise<void>((done) => {
    if (pc.iceGatheringState === "complete") return done();
    const finish = () => {
      clearTimeout(timer);
      pc.removeEventListener("icegatheringstatechange", check);
      done();
    };
    const check = () => pc.iceGatheringState === "complete" && finish();
    const timer = setTimeout(finish, ms);
    pc.addEventListener("icegatheringstatechange", check);
  });
}

// Swap descriptions with Cloudflare; returns how to hang up.
async function negotiate(url: string, pc: RTCPeerConnection): Promise<() => void> {
  await pc.setLocalDescription(await pc.createOffer());
  await gathered(pc);
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/sdp" }, body: pc.localDescription!.sdp });
  if (!res.ok) throw new Error(`Cloudflare answered ${res.status}`);
  const location = res.headers.get("location");
  await pc.setRemoteDescription({ type: "answer", sdp: await res.text() });
  const session = location ? new URL(location, url).toString() : null;
  return () => {
    if (session) void fetch(session, { method: "DELETE", keepalive: true }).catch(() => {});
    pc.close();
  };
}

function connected(pc: RTCPeerConnection, ms = 15_000) {
  return new Promise<void>((resolve, reject) => {
    const check = () => {
      if (pc.connectionState === "connected") finish(resolve);
      else if (pc.connectionState === "failed" || pc.connectionState === "closed") finish(() => reject(new Error("The connection failed")));
    };
    const finish = (then: () => void) => {
      clearTimeout(timer);
      pc.removeEventListener("connectionstatechange", check);
      then();
    };
    const timer = setTimeout(() => finish(() => reject(new Error("The connection timed out"))), ms);
    pc.addEventListener("connectionstatechange", check);
    check();
  });
}

export async function publish(url: string, stream: MediaStream): Promise<Link & { replaceVideo: (track: MediaStreamTrack) => Promise<void> }> {
  const pc = new RTCPeerConnection(CONFIG);
  const senders = stream.getTracks().map((track) => pc.addTransceiver(track, { direction: "sendonly", streams: [stream] }).sender);
  let close = () => pc.close();
  try {
    close = await negotiate(url, pc);
    await connected(pc);
  } catch (e) {
    close();
    throw e;
  }
  return {
    pc,
    close,
    replaceVideo: async (track) => {
      await senders.find((s) => s.track?.kind === "video")?.replaceTrack(track);
    },
  };
}

export async function watch(url: string): Promise<Link & { media: MediaStream }> {
  const pc = new RTCPeerConnection(CONFIG);
  const media = new MediaStream();
  pc.ontrack = (e) => media.addTrack(e.track);
  pc.addTransceiver("video", { direction: "recvonly" });
  pc.addTransceiver("audio", { direction: "recvonly" });
  try {
    return { pc, media, close: await negotiate(url, pc) };
  } catch (e) {
    pc.close();
    throw e;
  }
}
