// The live room's player address, as copied from Cloudflare Stream (a link or
// the whole embed code). Only Cloudflare's own player hosts are accepted.
const PLAYER = /(?:^|\/\/)(customer-[a-z0-9]+\.cloudflarestream\.com)\/([a-f0-9]{32})(?=$|[/?#"'\s])/i;

export function parsePlayerLink(text: string): { host: string; inputId: string } | null {
  const m = (text || "").trim().match(PLAYER);
  return m ? { host: m[1].toLowerCase(), inputId: m[2].toLowerCase() } : null;
}

export const playerUrl = (host: string, id: string) => `https://${host}/${id}/iframe`;

export interface LiveSession {
  id: string;
  video_uid: string;
  player_host: string;
  title: string;
  started_at: string;
  ended_at: string | null;
}

export interface LiveState {
  configured: boolean;
  live: boolean;
  session: LiveSession | null;
}
