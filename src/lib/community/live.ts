// The live room's player address, as copied from Cloudflare Stream (a link or
// the whole embed code). Only Cloudflare's own player hosts are accepted.
const PLAYER = /(?:^|\/\/)(customer-[a-z0-9]+\.cloudflarestream\.com)\/([a-f0-9]{32})(?=$|[/?#"'\s])/i;

export function parsePlayerLink(text: string): { host: string; inputId: string } | null {
  const m = (text || "").trim().match(PLAYER);
  return m ? { host: m[1].toLowerCase(), inputId: m[2].toLowerCase() } : null;
}

export const playerUrl = (host: string, id: string) => `https://${host}/${id}/iframe`;

// The private address the Collective's own Go live button sends video to
// ("WebRTC (WHIP) URL" on the live input). It works like a password.
const PUBLISH = /^https:\/\/(customer-[a-z0-9]+\.cloudflarestream\.com)\/[a-z0-9_-]{20,200}\/webRTC\/publish\/?$/i;

export function parsePublishLink(text: string): { host: string; url: string } | null {
  const url = (text || "").trim();
  const m = url.match(PUBLISH);
  return m ? { host: m[1].toLowerCase(), url } : null;
}

// Where members watch a broadcast sent from the Collective.
export const webRtcPlayUrl = (host: string, inputId: string) => `https://${host}/${inputId}/webRTC/play`;

export interface LiveSession {
  id: string;
  /** "browser" was sent from the Collective; "stream" came from Zoom or other software. */
  kind: "stream" | "browser";
  video_uid: string | null;
  player_host: string;
  title: string;
  started_at: string;
  ended_at: string | null;
}

export interface LiveState {
  configured: boolean;
  live: boolean;
  session: LiveSession | null;
  /** Set while a broadcast from the Collective is on air. */
  play?: string | null;
}
