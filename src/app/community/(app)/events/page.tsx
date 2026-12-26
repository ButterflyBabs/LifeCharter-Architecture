"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { CalendarPlus, CalendarX, ChevronLeft, ChevronRight, Film, Paperclip, Pencil, PlayCircle, Plus, Repeat, Trash2, Video, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useCommunity } from "@/lib/community/context";
import { dayRange, daysCovered, eventWhen, fileSize, isMultiDay, lastDay } from "@/lib/community/format";
import { LiveRoom } from "@/components/community/LiveRoom";
import { replayKey, replaysFor, sessionsBetween, upcomingEvents, type Session } from "@/lib/community/events";
import { describeRule, icsLocal, rrule, ruleChoices, type RecurFreq } from "@/lib/community/recurrence";
import { uploadCommunityFile, useFileUrl } from "@/lib/community/storage";
import { EVENT_KIND_LABELS, type CommunityEvent, type EventKind, type EventReplay } from "@/lib/community/types";
import { EventAfter, useEventAfterData } from "@/components/community/MemberAi";
import { Badge, Button, Card, EmptyState, ErrorNote, Heading, Input, Label, Modal, PageLoading, RichText, TextArea } from "@/components/community/ui";

type Rsvp = "going" | "maybe" | "not_going";
type View = "upcoming" | "past" | "calendar";

// One-off events download as a single calendar entry; series download with
// their repeat rule, in the event's own time zone, so they stay correct
// across daylight-saving changes.
function icsFor(s: Session) {
  const e = s.event;
  const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const esc = (t: string) => t.replace(/[\\,;]/g, (m) => "\\" + m).replace(/\n/g, "\\n");
  const rule = rrule(e);
  const first = new Date(e.starts_at);
  const firstEnd = e.ends_at ? new Date(e.ends_at) : new Date(first.getTime() + 60 * 60_000);
  const tz = e.timezone || "America/Denver";
  const timing = rule
    ? [
        `DTSTART;TZID=${tz}:${icsLocal(first, tz)}`,
        `DTEND;TZID=${tz}:${icsLocal(firstEnd, tz)}`,
        rule,
        ...(e.recur_exdates ?? []).map((d) => `EXDATE;TZID=${tz}:${d.replace(/-/g, "")}T${icsLocal(first, tz).slice(9)}`),
      ]
    : [`DTSTART:${fmt(s.start)}`, `DTEND:${fmt(s.end)}`];
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//LifeCharter//Collective//EN",
    "BEGIN:VEVENT",
    `UID:${e.id}@lifecharter-collective`,
    `DTSTAMP:${fmt(new Date())}`,
    ...timing,
    `SUMMARY:${esc(e.title)}`,
    `DESCRIPTION:${esc([e.description, e.join_url].filter(Boolean).join("\n\n"))}`,
    e.join_url ? `URL:${e.join_url}` : "",
    e.location ? `LOCATION:${esc(e.location)}` : "",
    "END:VEVENT",
    "END:VCALENDAR",
  ].filter(Boolean);
  const blob = new Blob([lines.join("\r\n")], { type: "text/calendar" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `${e.title.replace(/[^\w]+/g, "-").toLowerCase()}.ics`;
  a.click();
  URL.revokeObjectURL(a.href);
}

// RSVPs are per event — "Going" to a series means every session (with a
// reminder before each one).
function useRsvps(sessions: Session[] | null) {
  const { supabase, userId } = useCommunity();
  const [rsvps, setRsvps] = useState<Record<string, Rsvp>>({});
  const [going, setGoing] = useState<Record<string, number>>({});
  const key = Array.from(new Set((sessions ?? []).map((s) => s.event.id))).join(",");

  useEffect(() => {
    if (!key) return;
    void (async () => {
      const { data: r } = await supabase.from("cm_event_rsvps").select("event_id, user_id, status").in("event_id", key.split(","));
      const mine: Record<string, Rsvp> = {};
      const counts: Record<string, number> = {};
      for (const x of (r as { event_id: string; user_id: string; status: Rsvp }[]) ?? []) {
        if (x.user_id === userId) mine[x.event_id] = x.status;
        if (x.status === "going") counts[x.event_id] = (counts[x.event_id] ?? 0) + 1;
      }
      setRsvps(mine);
      setGoing(counts);
    })();
  }, [supabase, userId, key]);

  async function rsvp(e: CommunityEvent, status: Rsvp) {
    if (!userId) return;
    const prev = rsvps[e.id];
    setRsvps((r) => ({ ...r, [e.id]: status }));
    setGoing((g) => ({ ...g, [e.id]: (g[e.id] ?? 0) + (status === "going" ? 1 : 0) - (prev === "going" ? 1 : 0) }));
    await supabase.from("cm_event_rsvps").upsert({ event_id: e.id, user_id: userId, status }, { onConflict: "event_id,user_id" });
  }

  return { rsvps, going, rsvp };
}

// Replays attached to individual sessions of these events.
function useReplays(sessions: Session[] | null, reloadKey: number) {
  const { supabase } = useCommunity();
  const [replays, setReplays] = useState<Record<string, EventReplay>>({});
  const key = Array.from(new Set((sessions ?? []).map((s) => s.event.id))).join(",");
  useEffect(() => {
    if (!key) return setReplays({});
    let live = true;
    void replaysFor(supabase, key.split(",")).then((r) => live && setReplays(r));
    return () => {
      live = false;
    };
  }, [supabase, key, reloadKey]);
  return replays;
}

export default function EventsPage() {
  const { supabase, spaces, isAdmin, canModerate } = useCommunity();
  // "Lives" on Home links straight to the replays.
  const [view, setView] = useState<View>("upcoming");
  const live = usePathname() === "/community/live";
  useEffect(() => {
    if (window.location.pathname === "/community/live" || new URLSearchParams(window.location.search).get("view") === "past") setView("past");
  }, []);
  const [sessions, setSessions] = useState<Session[] | null>(null);
  const [editing, setEditing] = useState<Partial<CommunityEvent> | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [replaySession, setReplaySession] = useState<{ s: Session; replay?: EventReplay } | null>(null);
  const canCreate = isAdmin || spaces.some((s) => canModerate(s.id));
  const { rsvps, going, rsvp } = useRsvps(view === "calendar" ? null : sessions);
  const replays = useReplays(view === "calendar" ? null : sessions, reloadKey);
  const after = useEventAfterData(view === "past" ? sessions : null);

  const load = useCallback(async (): Promise<Session[] | null> => {
    if (view === "calendar") return null;
    if (view === "upcoming") return upcomingEvents(supabase, { limit: 60 });
    // Past: sessions from the last 18 months, newest first.
    const now = new Date();
    const past = await sessionsBetween(supabase, new Date(now.getTime() - 540 * 86_400_000), new Date(now.getTime() - 2 * 3600_000));
    return past.filter((s) => s.end.getTime() < now.getTime()).reverse().slice(0, 60);
  }, [supabase, view]);

  // A slower answer for a tab that was left must not replace the one showing.
  useEffect(() => {
    let current = true;
    setSessions(null);
    void load().then((list) => {
      if (current && list) setSessions(list);
    });
    return () => {
      current = false;
    };
  }, [load, reloadKey]);

  useEffect(() => {
    if (!sessions?.length || !window.location.hash) return;
    document.getElementById(window.location.hash.slice(1))?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [sessions]);

  const reload = () => setReloadKey((k) => k + 1);

  return (
    <div>
      <div className="flex items-start justify-between gap-3">
        <Heading sub={live ? "Watch live sessions and their replays." : "Alignment Anchors, office hours, workshops and more, shown in your time zone."}>{live ? "Live" : "Events"}</Heading>
        {canCreate && (
          <Button variant="gold" size="sm" onClick={() => setEditing({ kind: "session", space_ids: [] })}>
            <Plus className="h-4 w-4" /> New event
          </Button>
        )}
      </div>
      {live && <LiveRoom />}

      <div className="mb-4 inline-flex rounded-full bg-[var(--cm-ink-tint)] p-1">
        {(
          [
            ["upcoming", "Coming up"],
            ["past", "Replays"],
            ["calendar", "Calendar"],
          ] as [View, string][]
        ).map(([t, label]) => (
          <button
            key={t}
            onClick={() => setView(t)}
            className={cn("rounded-full px-3.5 py-1.5 text-[13.5px] font-semibold sm:px-4", view === t ? "bg-[var(--cm-surface)] text-[var(--cm-ink)] shadow-sm" : "text-[var(--cm-muted-2)]")}
          >
            {label}
          </button>
        ))}
      </div>

      {view === "calendar" ? (
        <MonthCalendar
          reloadKey={reloadKey}
          canCreate={canCreate}
          onNew={(day) => {
            const start = new Date(day);
            start.setHours(9, 0, 0, 0);
            setEditing({ kind: "session", space_ids: [], starts_at: start.toISOString() });
          }}
          onEdit={setEditing}
          onReplay={(s, replay) => setReplaySession({ s, replay })}
          onChanged={reload}
        />
      ) : sessions === null ? (
        <PageLoading />
      ) : sessions.length === 0 ? (
        <EmptyState icon="📅" title={view === "upcoming" ? "Nothing scheduled yet" : "No past events"}>
          {view === "upcoming" ? "New sessions will appear here." : "Replays will collect here after each session."}
        </EmptyState>
      ) : (
        <div className="space-y-3">
          {view === "upcoming" && (
            <p className="text-[11.5px] font-semibold uppercase tracking-[0.18em] text-[var(--cm-muted)]">
              {sessions.length} {sessions.length === 1 ? "event" : "events"} coming up
            </p>
          )}
          {sessions.map((s) => (
            <EventCard
              key={`${s.event.id}-${s.date}`}
              s={s}
              replay={replays[replayKey(s.event.id, s.date)]}
              rsvp={rsvps[s.event.id]}
              goingCount={going[s.event.id]}
              onRsvp={rsvp}
              onEdit={setEditing}
              onReplay={(s, replay) => setReplaySession({ s, replay })}
              onChanged={reload}
              after={view === "past" ? after : undefined}
            />
          ))}
        </div>
      )}

      {replaySession && (
        <ReplayEditor
          s={replaySession.s}
          initial={replaySession.replay}
          onClose={() => setReplaySession(null)}
          onSaved={() => {
            setReplaySession(null);
            reload();
          }}
        />
      )}

      {editing && (
        <EventEditor
          initial={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            reload();
          }}
        />
      )}
    </div>
  );
}

// "Starts in" boxes: days, hours, minutes and seconds, ticking.
function Countdown({ to }: { to: Date }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  if (now === null) return null;
  const left = Math.floor((to.getTime() - now) / 1000);
  if (left <= 0) return <p className="mt-2 text-[13px] font-semibold text-red-700">● Happening now</p>;
  const parts: [number, string][] = [
    [Math.floor(left / 86_400), "Days"],
    [Math.floor(left / 3600) % 24, "Hrs"],
    [Math.floor(left / 60) % 60, "Min"],
    [left % 60, "Sec"],
  ];
  return (
    <div className="mt-2" role="timer" aria-label={`Starts in ${parts[0][0]} days, ${parts[1][0]} hours and ${parts[2][0]} minutes`}>
      <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-[var(--cm-muted)]">Starts in</p>
      <div className="mt-1 grid max-w-[260px] grid-cols-4 gap-1.5" aria-hidden>
        {parts.map(([n, unit]) => (
          <span key={unit} className="rounded-lg bg-[var(--cm-ink-tint)] py-1 text-center">
            <span className="block text-[17px] font-bold tabular-nums leading-tight text-[var(--cm-ink)]">{String(n).padStart(2, "0")}</span>
            <span className="block text-[9.5px] font-semibold uppercase tracking-wider text-[var(--cm-muted)]">{unit}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

// "Watch the replay" — a link, or an uploaded recording read through a signed URL.
function WatchReplay({ replay }: { replay: EventReplay }) {
  const href = useFileUrl(replay.url || replay.storage_path);
  if (!href) return null;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      <Button size="sm" variant="gold">
        <PlayCircle className="h-4 w-4" /> Watch the replay
      </Button>
    </a>
  );
}

function EventCard({
  s,
  replay,
  rsvp,
  goingCount,
  onRsvp,
  onEdit,
  onReplay,
  onChanged,
  compact,
  after,
}: {
  s: Session;
  replay?: EventReplay;
  rsvp?: Rsvp;
  goingCount?: number;
  onRsvp: (e: CommunityEvent, st: Rsvp) => void;
  onEdit: (e: CommunityEvent) => void;
  onReplay: (s: Session, replay?: EventReplay) => void;
  onChanged: () => void;
  compact?: boolean;
  after?: ReturnType<typeof useEventAfterData>;
}) {
  const { supabase, spaces, isAdmin, canModerate } = useCommunity();
  const e = s.event;
  const upcoming = s.end.getTime() > Date.now();
  const started = s.start.getTime() <= Date.now();
  const soon = s.start.getTime() - Date.now() < 30 * 60_000 && upcoming;
  const ids = e.space_ids ?? [];
  const audience = ids.map((id) => spaces.find((x) => x.id === id)).filter(Boolean) as typeof spaces;
  const manage = isAdmin || (ids.length > 0 && ids.every((id) => canModerate(id)));
  const repeats = describeRule(e) ?? e.recurrence;
  const multiDay = isMultiDay(s.start, s.end);
  const last = lastDay(s.start, s.end);
  const sameMonth = last.getMonth() === s.start.getMonth();

  return (
    <Card className={cn("scroll-mt-24", compact ? "p-4" : "p-4 sm:p-5")}>
      <div id={e.id} className="flex gap-4">
        <div className="flex h-16 w-14 shrink-0 flex-col items-center justify-center rounded-xl bg-gradient-to-b from-[#123F47] via-[#1A2E44] to-[#1F2B59] px-1 text-white">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#E9D7A9]">
            {s.start.toLocaleDateString(undefined, { month: "short" })}
            {multiDay && !sameMonth && `–${last.toLocaleDateString(undefined, { month: "short" })}`}
          </span>
          <span className={cn("font-editorial font-semibold leading-none", multiDay ? "text-[18px]" : "text-[26px]")}>
            {s.start.getDate()}
            {multiDay && `–${last.getDate()}`}
          </span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge>{EVENT_KIND_LABELS[e.kind]}</Badge>
            {ids.length === 0 ? (
              <Badge tone="gray">Whole Collective</Badge>
            ) : (
              audience.map((x) => (
                <Badge key={x.id} tone="navy">
                  {x.emoji} {x.name}
                </Badge>
              ))
            )}
          </div>
          <h2 className="mt-1 font-editorial text-[22px] font-semibold leading-snug text-[var(--cm-ink)]">{e.title}</h2>
          <p className="text-[13.5px] text-[var(--cm-muted-2)]">{eventWhen(s.start.toISOString(), s.end.toISOString())}</p>
          {repeats && (
            <p className="mt-0.5 flex items-center gap-1 text-[12.5px] text-[var(--cm-muted)]">
              <Repeat className="h-3.5 w-3.5" /> {repeats}
            </p>
          )}
          {upcoming && !compact && <Countdown to={s.start} />}
          {e.description && !compact && <RichText text={e.description} className="mt-2 text-[14.5px]" />}
          {replay && (replay.title || replay.notes) && (
            <div className="mt-3 rounded-xl border border-[var(--cm-line-soft)] bg-[var(--cm-fill)] px-3 py-2.5">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--cm-muted-2)]">
                <Film className="h-3.5 w-3.5" /> This session&rsquo;s replay
              </p>
              {replay.title && <p className="mt-1 text-[14.5px] font-semibold text-[var(--cm-ink)]">{replay.title}</p>}
              {replay.notes && <RichText text={replay.notes} className="mt-1 text-[14px]" />}
            </div>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-2">
            {upcoming && e.join_url && (
              <a href={e.join_url} target="_blank" rel="noopener noreferrer">
                <Button size="sm" variant={soon ? "gold" : "navy"}>
                  <Video className="h-4 w-4" /> {soon ? "Join now" : "Join link"}
                </Button>
              </a>
            )}
            {replay ? (
              <WatchReplay replay={replay} />
            ) : (
              e.replay_url &&
              !e.recur_freq && (
                <a href={e.replay_url} target="_blank" rel="noopener noreferrer">
                  <Button size="sm" variant="gold">
                    <PlayCircle className="h-4 w-4" /> Watch the replay
                  </Button>
                </a>
              )
            )}
            {manage && started && (
              <Button size="sm" variant="outline" onClick={() => onReplay(s, replay)}>
                <Film className="h-4 w-4" /> {replay ? "Edit replay" : "Add replay"}
              </Button>
            )}
            {upcoming && (
              <>
                <div className="inline-flex overflow-hidden rounded-xl border border-[var(--cm-line-strong)]">
                  {(["going", "maybe"] as Rsvp[]).map((st) => (
                    <button
                      key={st}
                      onClick={() => onRsvp(e, rsvp === st ? "not_going" : st)}
                      title={e.recur_freq && st === "going" ? "You'll get a reminder before each session" : undefined}
                      className={cn("px-3 py-1.5 text-[13px] font-semibold", rsvp === st ? "bg-[var(--cm-navy)] text-white" : "bg-[var(--cm-surface)] text-[var(--cm-ink)] hover:bg-[var(--cm-fill)]")}
                    >
                      {st === "going" ? "Going" : "Maybe"}
                    </button>
                  ))}
                </div>
                <Button size="sm" variant="ghost" onClick={() => icsFor(s)}>
                  <CalendarPlus className="h-4 w-4" /> {e.recur_freq ? "Add series to calendar" : "Add to calendar"}
                </Button>
              </>
            )}
            {!!goingCount && <span className="text-[12.5px] text-[var(--cm-muted)]">{goingCount} going</span>}
            {manage && (
              <span className="ml-auto flex gap-1">
                {e.recur_freq && upcoming && (
                  <Button
                    size="sm"
                    variant="ghost"
                    aria-label="Skip this date"
                    title="Skip this date only"
                    onClick={async () => {
                      const label = s.start.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
                      if (!confirm(`Skip ${label}? The rest of the series stays on the calendar.`)) return;
                      await supabase
                        .from("cm_events")
                        .update({ recur_exdates: Array.from(new Set([...(e.recur_exdates ?? []), s.date])) })
                        .eq("id", e.id);
                      onChanged();
                    }}
                  >
                    <CalendarX className="h-4 w-4" />
                  </Button>
                )}
                <Button size="sm" variant="ghost" onClick={() => onEdit(e)} aria-label={e.recur_freq ? "Edit series" : "Edit event"}>
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  aria-label={e.recur_freq ? "Delete series" : "Delete event"}
                  onClick={async () => {
                    if (!confirm(e.recur_freq ? `Delete every session of “${e.title}”?` : `Delete “${e.title}”?`)) return;
                    await supabase.from("cm_events").update({ deleted_at: new Date().toISOString() }).eq("id", e.id);
                    onChanged();
                  }}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </span>
            )}
          </div>
          {after && !upcoming && !compact && <EventAfter s={s} manage={manage} recap={after.recapFor(s)} note={after.noteFor(s)} onChanged={after.reload} />}
        </div>
      </div>
    </Card>
  );
}

// ─── Month calendar ────────────────────────────────────────────────────────

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
const CHIP: Partial<Record<EventKind, string>> = {
  anchor: "bg-[var(--cm-navy)] text-white",
  masterclass: "bg-[#B8923F] text-white",
  workshop: "bg-[#2E7C83] text-white",
  office_hours: "bg-[#5E3B6C] text-white",
  summit: "bg-[#B8923F] text-white",
};

function MonthCalendar({
  reloadKey,
  canCreate,
  onNew,
  onEdit,
  onReplay,
  onChanged,
}: {
  reloadKey: number;
  canCreate: boolean;
  onNew: (day: Date) => void;
  onEdit: (e: CommunityEvent) => void;
  onReplay: (s: Session, replay?: EventReplay) => void;
  onChanged: () => void;
}) {
  const { supabase } = useCommunity();
  const today = new Date();
  const [month, setMonth] = useState(() => new Date(today.getFullYear(), today.getMonth(), 1));
  const [selected, setSelected] = useState<Date>(today);
  const [sessions, setSessions] = useState<Session[] | null>(null);
  const { rsvps, going, rsvp } = useRsvps(sessions);
  const replays = useReplays(sessions, reloadKey);

  // Six-week grid starting on the Sunday on or before the 1st.
  const gridStart = new Date(month);
  gridStart.setDate(1 - month.getDay());
  const days = Array.from({ length: 42 }, (_, i) => {
    const d = new Date(gridStart);
    d.setDate(gridStart.getDate() + i);
    return d;
  });
  const gridEnd = new Date(days[41]);
  gridEnd.setDate(gridEnd.getDate() + 1);

  useEffect(() => {
    setSessions(null);
    void sessionsBetween(supabase, gridStart, gridEnd).then(setSessions);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [supabase, month.getTime(), reloadKey]);

  // Multi-day events (a Summit) sit on every day they cover.
  const byDay = new Map<string, Session[]>();
  for (const s of sessions ?? []) {
    for (const day of daysCovered(s.start, s.end)) {
      const k = dayKey(day);
      if (!byDay.has(k)) byDay.set(k, []);
      byDay.get(k)!.push(s);
    }
  }
  // "9am" on the first day; "Day 2" on the days after.
  const chipLead = (s: Session, day: Date) => {
    if (dayKey(day) === dayKey(s.start)) return time(s.start);
    const first = new Date(s.start.getFullYear(), s.start.getMonth(), s.start.getDate());
    return `Day ${Math.round((day.getTime() - first.getTime()) / 86_400_000) + 1}`;
  };
  const selectedSessions = byDay.get(dayKey(selected)) ?? [];
  const shift = (n: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + n, 1));
  const time = (d: Date) => d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" }).replace(":00", "").replace(" ", "").toLowerCase();

  return (
    <div className="space-y-4">
      <Card className="overflow-hidden">
        <div className="flex items-center justify-between gap-2 border-b border-[var(--cm-line-soft)] px-3 py-3 sm:px-4">
          <button onClick={() => shift(-1)} aria-label="Previous month" className="rounded-lg p-2 text-[var(--cm-ink)] hover:bg-black/5">
            <ChevronLeft className="h-5 w-5" />
          </button>
          <div className="flex items-center gap-2">
            <h2 className="font-editorial text-[22px] font-semibold text-[var(--cm-ink)]">
              {month.toLocaleDateString(undefined, { month: "long", year: "numeric" })}
            </h2>
            {(month.getMonth() !== today.getMonth() || month.getFullYear() !== today.getFullYear()) && (
              <button
                onClick={() => {
                  setMonth(new Date(today.getFullYear(), today.getMonth(), 1));
                  setSelected(today);
                }}
                className="rounded-full border border-[var(--cm-line-strong)] px-2.5 py-0.5 text-[12px] font-semibold text-[var(--cm-ink)] hover:border-[#D4AF63]"
              >
                Today
              </button>
            )}
          </div>
          <button onClick={() => shift(1)} aria-label="Next month" className="rounded-lg p-2 text-[var(--cm-ink)] hover:bg-black/5">
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>

        <div className="grid grid-cols-7 border-b border-[var(--cm-line-soft)] bg-[var(--cm-fill)]">
          {WEEKDAYS.map((w) => (
            <div key={w} className="py-2 text-center text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--cm-muted)]">
              <span className="sm:hidden">{w[0]}</span>
              <span className="hidden sm:inline">{w}</span>
            </div>
          ))}
        </div>

        <div className={cn("grid grid-cols-7", sessions === null && "opacity-60")}>
          {days.map((d, i) => {
            const inMonth = d.getMonth() === month.getMonth();
            const isToday = dayKey(d) === dayKey(today);
            const isSel = dayKey(d) === dayKey(selected);
            const list = byDay.get(dayKey(d)) ?? [];
            return (
              <button
                key={i}
                onClick={() => setSelected(d)}
                aria-label={`${d.toDateString()}${list.length ? `, ${list.length} event${list.length > 1 ? "s" : ""}` : ""}`}
                aria-pressed={isSel}
                className={cn(
                  "flex min-h-[54px] flex-col items-stretch gap-1 border-b border-r border-[var(--cm-line-soft)] p-1 text-left transition sm:min-h-[104px] sm:p-1.5",
                  i % 7 === 6 && "border-r-0",
                  i >= 35 && "border-b-0",
                  inMonth ? "bg-[var(--cm-surface)]" : "bg-[var(--cm-fill)]",
                  isSel ? "ring-2 ring-inset ring-[#D4AF63]" : "hover:bg-[var(--cm-fill)]"
                )}
              >
                <span
                  className={cn(
                    "mx-auto flex h-6 w-6 items-center justify-center rounded-full text-[12.5px] font-semibold sm:mx-0",
                    isToday ? "bg-[var(--cm-navy)] text-white" : inMonth ? "text-[var(--cm-ink)]" : "text-[var(--cm-faint)]"
                  )}
                >
                  {d.getDate()}
                </span>
                {/* Phones: dots. Larger screens: time + title chips. */}
                {list.length > 0 && (
                  <span className="flex justify-center gap-0.5 sm:hidden">
                    {list.slice(0, 3).map((s) => (
                      <span key={`${s.event.id}-${s.date}`} className="h-1.5 w-1.5 rounded-full bg-[#B8923F]" />
                    ))}
                  </span>
                )}
                <span className="hidden flex-col gap-0.5 sm:flex">
                  {list.slice(0, 2).map((s) => (
                    <span
                      key={`${s.event.id}-${s.date}`}
                      title={`${chipLead(s, d)} ${s.event.title}`}
                      className={cn("truncate rounded-md px-1.5 py-0.5 text-[11.5px] font-semibold", CHIP[s.event.kind] ?? "bg-[var(--cm-gold-soft)] text-[var(--cm-gold-ink)]")}
                    >
                      {chipLead(s, d)} {s.event.title}
                    </span>
                  ))}
                  {list.length > 2 && <span className="px-1 text-[11px] font-semibold text-[var(--cm-muted)]">+{list.length - 2} more</span>}
                </span>
              </button>
            );
          })}
        </div>
      </Card>

      <div>
        <div className="mb-2 flex items-center justify-between gap-3">
          <h3 className="font-editorial text-[22px] font-semibold text-[var(--cm-ink)]">
            {selected.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}
          </h3>
          {canCreate && (
            <Button size="sm" variant="outline" onClick={() => onNew(selected)}>
              <Plus className="h-4 w-4" /> Add event
            </Button>
          )}
        </div>
        {selectedSessions.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-[var(--cm-line-strong)] bg-[var(--cm-surface)] px-4 py-6 text-center text-[14px] text-[var(--cm-muted)]">Nothing scheduled this day.</p>
        ) : (
          <div className="space-y-3">
            {selectedSessions.map((s) => (
              <EventCard
                key={`${s.event.id}-${s.date}`}
                s={s}
                compact
                replay={replays[replayKey(s.event.id, s.date)]}
                rsvp={rsvps[s.event.id]}
                goingCount={going[s.event.id]}
                onRsvp={rsvp}
                onEdit={onEdit}
                onReplay={onReplay}
                onChanged={onChanged}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Editor ────────────────────────────────────────────────────────────────

function toLocalInput(iso?: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

const selectClass = "w-full rounded-xl border border-[var(--cm-line-strong)] bg-[var(--cm-surface)] px-3 py-2.5 text-[15px]";

function EventEditor({ initial, onClose, onSaved }: { initial: Partial<CommunityEvent>; onClose: () => void; onSaved: () => void }) {
  const { supabase, userId, spaces, isAdmin, canModerate } = useCommunity();
  const [f, setF] = useState({
    title: initial.title ?? "",
    kind: (initial.kind ?? "session") as EventKind,
    audience: (initial.space_ids?.length ? "channels" : isAdmin ? "all" : "channels") as "all" | "channels",
    channelIds: initial.space_ids ?? [],
    starts: toLocalInput(initial.starts_at),
    ends: toLocalInput(initial.ends_at),
    repeat: (initial.recur_freq ?? "") as RecurFreq | "",
    until: initial.recur_until ?? "",
    join_url: initial.join_url ?? "",
    location: initial.location ?? "",
    replay_url: initial.replay_url ?? "",
    description: initial.description ?? "",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const spaceOptions = spaces.filter((s) => isAdmin || canModerate(s.id));
  const choices = ruleChoices(f.starts);
  const repeating = !!f.repeat;

  async function save() {
    if (!f.title.trim() || !f.starts) return setError("Title and start time are required.");
    if (f.audience === "channels" && f.channelIds.length === 0) return setError("Choose at least one channel, or show it to the whole Collective.");
    const start = new Date(f.starts);
    const end = f.ends ? new Date(f.ends) : null;
    if (end && end <= start) return setError("The end time needs to be after the start time.");
    if (repeating && end && end.getTime() - start.getTime() > 24 * 3600_000) {
      return setError("Repeating events can’t span several days. Set when this first session ends (the same day), and use “Repeat until” for the last date.");
    }
    if (repeating && f.until && f.until < f.starts.slice(0, 10)) return setError("“Repeat until” needs to be on or after the first session.");
    setBusy(true);
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const rule = {
      starts_at: start.toISOString(),
      timezone,
      recur_freq: (f.repeat || null) as RecurFreq | null,
      recur_until: repeating && f.until ? f.until : null,
    };
    const row = {
      title: f.title.trim(),
      kind: f.kind,
      space_ids: f.audience === "all" ? [] : f.channelIds,
      space_id: f.audience === "all" ? null : f.channelIds[0] ?? null,
      ...rule,
      ends_at: end ? end.toISOString() : null,
      recur_exdates: repeating ? initial.recur_exdates ?? [] : [],
      recurrence: describeRule(rule),
      join_url: f.join_url.trim() || null,
      location: f.location.trim() || null,
      replay_url: f.replay_url.trim() || null,
      description: f.description.trim() || null,
    };
    const { error } = initial.id
      ? await supabase.from("cm_events").update(row).eq("id", initial.id)
      : await supabase.from("cm_events").insert({ ...row, created_by: userId });
    setBusy(false);
    if (error) return setError(error.message);
    onSaved();
  }

  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });

  return (
    <Modal open onClose={onClose} title={initial.id ? (initial.recur_freq ? "Edit series" : "Edit event") : "New event"} wide>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Label>Title</Label>
          <Input value={f.title} onChange={set("title")} placeholder="Weekly Alignment Anchor" />
        </div>
        <div>
          <Label>Type</Label>
          <select value={f.kind} onChange={set("kind")} className={selectClass}>
            {Object.entries(EVENT_KIND_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </div>
        <fieldset className="sm:col-span-2">
          <legend className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--cm-muted-2)]">Who can see it</legend>
          <div className="space-y-2 rounded-xl border border-[var(--cm-line-strong)] bg-[var(--cm-surface)] p-3">
            {isAdmin && (
              <label className="flex items-center gap-2 text-[14.5px] text-[var(--cm-ink)]">
                <input type="radio" name="audience" checked={f.audience === "all"} onChange={() => setF({ ...f, audience: "all" })} />
                Whole Collective — every member
              </label>
            )}
            <label className="flex items-center gap-2 text-[14.5px] text-[var(--cm-ink)]">
              <input type="radio" name="audience" checked={f.audience === "channels"} onChange={() => setF({ ...f, audience: "channels" })} />
              Only members of these channels
            </label>
            {f.audience === "channels" && (
              <div className="ml-6 grid gap-1.5 sm:grid-cols-2">
                {spaceOptions.map((s) => (
                  <label key={s.id} className="flex items-center gap-2 text-[14px] text-[var(--cm-body)]">
                    <input
                      type="checkbox"
                      checked={f.channelIds.includes(s.id)}
                      onChange={(e) =>
                        setF({ ...f, channelIds: e.target.checked ? [...f.channelIds, s.id] : f.channelIds.filter((x) => x !== s.id) })
                      }
                    />
                    <span className="truncate">
                      {s.emoji} {s.name}
                    </span>
                  </label>
                ))}
              </div>
            )}
          </div>
        </fieldset>
        <div>
          <Label>{repeating ? "First session starts" : "Starts"}</Label>
          <Input type="datetime-local" value={f.starts} onChange={set("starts")} />
        </div>
        <div>
          <Label>{repeating ? "First session ends" : "Ends"}</Label>
          <Input type="datetime-local" value={f.ends} onChange={set("ends")} min={f.starts || undefined} />
        </div>
        {!repeating && (
          <p className="-mt-1 text-[12.5px] text-[var(--cm-muted)] sm:col-span-2">
            {f.starts && f.ends && new Date(f.ends) > new Date(f.starts) && isMultiDay(new Date(f.starts), new Date(f.ends))
              ? `Runs ${dayRange(new Date(f.starts), new Date(f.ends))} — it will show on every one of those days.`
              : "For a multi-day event like a Summit, set the end on the last day."}
          </p>
        )}
        <div>
          <Label>Repeats</Label>
          <select value={f.repeat} onChange={set("repeat")} className={selectClass} disabled={!f.starts}>
            {choices.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <Label>Repeat until (optional)</Label>
          <Input type="date" value={f.until} onChange={set("until")} disabled={!repeating} min={f.starts.slice(0, 10) || undefined} />
        </div>
        {repeating && (
          <p className="-mt-1 text-[12.5px] text-[var(--cm-muted)] sm:col-span-2">
            Each session runs at the same local time. Leave “Repeat until” empty to keep it going. To skip a single date later, use the{" "}
            <CalendarX className="inline h-3.5 w-3.5 align-[-2px]" /> button on that session.
          </p>
        )}
        <div className="sm:col-span-2">
          <Label>Join link (Zoom, etc.)</Label>
          <Input value={f.join_url} onChange={set("join_url")} placeholder="https://zoom.us/j/…" />
        </div>
        <div>
          <Label>Location (optional)</Label>
          <Input value={f.location} onChange={set("location")} placeholder="Online" />
        </div>
        {!repeating && (
          <div>
            <Label>Replay link (add after the session)</Label>
            <Input value={f.replay_url} onChange={set("replay_url")} placeholder="https://…" />
          </div>
        )}
        <div className="sm:col-span-2">
          <Label>Description</Label>
          <TextArea value={f.description} onChange={set("description")} />
        </div>
      </div>
      <div className="mt-3">
        <ErrorNote>{error}</ErrorNote>
      </div>
      <div className="mt-4 flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>
          Cancel
        </Button>
        <Button variant="gold" onClick={save} disabled={busy}>
          {busy ? "Saving…" : initial.recur_freq || repeating ? "Save series" : "Save event"}
        </Button>
      </div>
    </Modal>
  );
}

// ─── Replay for one session ────────────────────────────────────────────────

const MAX_UPLOAD = 50 * 1024 * 1024; // the Collective's file bucket limit

function ReplayEditor({ s, initial, onClose, onSaved }: { s: Session; initial?: EventReplay; onClose: () => void; onSaved: () => void }) {
  const { supabase, userId } = useCommunity();
  const [url, setUrl] = useState(initial?.url ?? "");
  const [title, setTitle] = useState(initial?.title ?? "");
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [file, setFile] = useState<File | null>(null);
  const [keepFile, setKeepFile] = useState(!!initial?.storage_path);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const label = s.start.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });

  async function save() {
    const link = url.trim();
    if (link && !/^https?:\/\//i.test(link)) return setError("The replay link needs to start with https://");
    if (!link && !file && !keepFile) return setError("Add a replay link or upload the recording.");
    setError(null);
    let media: Pick<EventReplay, "storage_path" | "file_name" | "file_size" | "mime_type"> = keepFile
      ? { storage_path: initial?.storage_path ?? null, file_name: initial?.file_name ?? null, file_size: initial?.file_size ?? null, mime_type: initial?.mime_type ?? null }
      : { storage_path: null, file_name: null, file_size: null, mime_type: null };
    try {
      if (file) {
        setBusy("Uploading…");
        const a = await uploadCommunityFile(file, `${userId}/replays`);
        media = { storage_path: a.path ?? null, file_name: a.name, file_size: a.size ?? null, mime_type: a.type || null };
      }
    } catch (err) {
      setBusy(null);
      return setError(err instanceof Error ? err.message : "Upload failed.");
    }
    setBusy("Saving…");
    const { error } = await supabase.from("cm_event_replays").upsert(
      {
        event_id: s.event.id,
        occurs_on: s.date,
        url: link || null,
        ...media,
        title: title.trim() || null,
        notes: notes.trim() || null,
        created_by: initial ? undefined : userId,
      },
      { onConflict: "event_id,occurs_on" }
    );
    setBusy(null);
    if (error) return setError(error.message);
    onSaved();
  }

  async function remove() {
    if (!initial || !confirm(`Remove the replay for ${label}?`)) return;
    setBusy("Removing…");
    const { error } = await supabase.from("cm_event_replays").delete().eq("id", initial.id);
    setBusy(null);
    if (error) return setError(error.message);
    onSaved();
  }

  return (
    <Modal open onClose={onClose} title={initial ? "Edit replay" : "Add replay"}>
      <p className="-mt-1 mb-3 text-[14px] text-[var(--cm-muted-2)]">
        <span className="font-semibold text-[var(--cm-ink)]">{s.event.title}</span> · {label}
        {s.event.recur_freq && <span className="block text-[12.5px] text-[var(--cm-muted)]">Only this session gets this replay.</span>}
      </p>
      <div className="space-y-3">
        <div>
          <Label>Replay link (Vimeo, Zoom, YouTube…)</Label>
          <Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://vimeo.com/…" inputMode="url" />
        </div>
        <div>
          <Label>Or upload the recording (up to 50 MB)</Label>
          <input
            ref={fileRef}
            type="file"
            accept="video/*,audio/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0] ?? null;
              e.target.value = "";
              if (f && f.size > MAX_UPLOAD) return setError("That file is over 50 MB. Upload it to Vimeo or YouTube and paste the link instead.");
              setError(null);
              setFile(f);
            }}
          />
          {file || keepFile ? (
            <div className="flex items-center gap-2 rounded-xl border border-[var(--cm-line-strong)] bg-[var(--cm-surface)] px-3 py-2 text-[14px] text-[var(--cm-ink)]">
              <Paperclip className="h-4 w-4 shrink-0 text-[var(--cm-muted)]" />
              <span className="min-w-0 flex-1 truncate">{file ? file.name : initial?.file_name ?? "Uploaded recording"}</span>
              <span className="shrink-0 text-[12.5px] text-[var(--cm-muted)]">{fileSize(file ? file.size : initial?.file_size)}</span>
              <button
                type="button"
                aria-label="Remove file"
                onClick={() => {
                  setFile(null);
                  setKeepFile(false);
                }}
                className="rounded-lg p-1 text-[var(--cm-muted)] hover:bg-black/5"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <Button size="sm" variant="outline" type="button" onClick={() => fileRef.current?.click()}>
              <Paperclip className="h-4 w-4" /> Choose a file
            </Button>
          )}
        </div>
        <div>
          <Label>Title (optional)</Label>
          <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Week 3 — Clearing the runway" />
        </div>
        <div>
          <Label>Notes (optional)</Label>
          <TextArea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="What we covered, timestamps, links…" />
        </div>
      </div>
      <div className="mt-3">
        <ErrorNote>{error}</ErrorNote>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
        {initial && (
          <Button variant="danger" onClick={remove} disabled={!!busy} className="mr-auto">
            <Trash2 className="h-4 w-4" /> Remove
          </Button>
        )}
        <Button variant="ghost" onClick={onClose}>
          Cancel
        </Button>
        <Button variant="gold" onClick={save} disabled={!!busy}>
          {busy ?? "Save replay"}
        </Button>
      </div>
    </Modal>
  );
}
