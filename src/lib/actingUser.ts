import { AsyncLocalStorage } from "async_hooks";

// Work done for a signed-in person who has no browser session: today, only the owner's own Telegram chat.
// Everything downstream (their AI key, their plan, approvals, their clock) asks authz.sessionUser() who is asking.
// ONLY lib/telegramServer.ts may call runAs, and only after it has checked Telegram's secret header AND that the
// message came from the one Telegram account linked in Settings.
export interface ActingUser {
  id: string;
  email: string | null;
  timeZone?: string | null;
}

const store = new AsyncLocalStorage<ActingUser>();

export const actingUser = (): ActingUser | null => store.getStore() ?? null;
export const runAs = <T>(user: ActingUser, fn: () => Promise<T>): Promise<T> => store.run(user, fn);
