import type {
  AwayEvent,
  AwayReason,
  EmergencyPause,
  SessionRecord,
  SessionStatus,
} from "../types/kairos";

export const SESSION_STATUSES: SessionStatus[] = [
  "completed",
  "skipped",
  "abandoned",
  "manual",
  "running",
  "paused",
];

const AWAY_REASONS: AwayReason[] = ["necessary", "unnecessary", "unclassified"];

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export function createSessionId(): string {
  return `session-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 10)}`;
}

export function createEventId(prefix = "evt"): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 9)}`;
}

export function getLocalDateString(inputDate: Date | string | number = new Date()): string {
  const d = inputDate instanceof Date ? inputDate : new Date(inputDate);
  if (Number.isNaN(d.getTime())) return "";
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function normalizeId(value: unknown): string | null {
  if (typeof value === "string") {
    const id = value.trim();
    return id || null;
  }
  if (typeof value === "number" && Number.isFinite(value)) {
    return String(value);
  }
  return null;
}

function normalizeText(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const text = value.trim();
  return text || null;
}

function normalizeStatus(value: unknown): SessionStatus {
  const status = normalizeText(value)?.toLowerCase() as SessionStatus | undefined;
  if (status && SESSION_STATUSES.includes(status)) return status;
  return "manual";
}

function toNonNegativeNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const num = typeof value === "string" ? Number(value.trim()) : value;
  if (typeof num !== "number" || !Number.isFinite(num) || num < 0) return null;
  return num;
}

function toDate(value: unknown): Date | null {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  if (typeof value === "number" && Number.isFinite(value)) {
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  if (typeof value === "string" && value.trim()) {
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  return null;
}

function normalizeTimestamp(value: unknown): string | null {
  const d = toDate(value);
  return d ? d.toISOString() : null;
}

export function normalizeAwayEvents(value: unknown): AwayEvent[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const events: AwayEvent[] = [];
  for (const item of value) {
    if (!isRecord(item)) continue;
    const id = normalizeId(item.id) || createEventId("away");
    if (seen.has(id)) continue;
    seen.add(id);
    const startedAt = normalizeTimestamp(item.startedAt);
    const endedAt = normalizeTimestamp(item.endedAt);
    let durationSeconds = toNonNegativeNumber(item.durationSeconds);
    if (durationSeconds === null && startedAt && endedAt) {
      const diff = Math.round(
        (new Date(endedAt).getTime() - new Date(startedAt).getTime()) / 1000
      );
      durationSeconds = diff >= 0 ? diff : 0;
    }
    const rawReason = normalizeText(item.reason)?.toLowerCase() as
      | AwayReason
      | undefined;
    const reason: AwayReason =
      rawReason && AWAY_REASONS.includes(rawReason) ? rawReason : "unclassified";

    events.push({
      id,
      startedAt,
      endedAt,
      durationSeconds: durationSeconds === null ? 0 : Math.round(durationSeconds),
      reason,
      note: normalizeText(item.note),
    });
  }
  return events;
}

export function normalizeEmergencyPauses(value: unknown): EmergencyPause[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const pauses: EmergencyPause[] = [];
  for (const item of value) {
    if (!isRecord(item)) continue;
    const id = normalizeId(item.id) || createEventId("pause");
    if (seen.has(id)) continue;
    seen.add(id);
    pauses.push({
      id,
      at:
        normalizeTimestamp(item.at) ||
        normalizeTimestamp(item.occurredAt) ||
        new Date().toISOString(),
      reason: normalizeText(item.reason),
    });
  }
  return pauses;
}

export function normalizeSessionRecord(record: unknown): SessionRecord {
  const source = isRecord(record) ? record : {};
  const startedAt = normalizeTimestamp(source.startedAt);
  const endedAt = normalizeTimestamp(source.endedAt);
  const inputDurationMinutes = toNonNegativeNumber(source.durationMinutes);
  const inputFocusedSeconds = toNonNegativeNumber(source.focusedSeconds);

  let elapsedSeconds: number | null = null;
  if (startedAt && endedAt) {
    const ms = new Date(endedAt).getTime() - new Date(startedAt).getTime();
    if (ms >= 0) elapsedSeconds = ms / 1000;
  }

  let durationMinutes = inputDurationMinutes;
  let focusedSeconds = inputFocusedSeconds;

  if (durationMinutes === null && focusedSeconds === null) {
    focusedSeconds = elapsedSeconds === null ? 0 : Math.round(elapsedSeconds);
    durationMinutes = Math.round(focusedSeconds / 60);
  } else if (durationMinutes === null && focusedSeconds !== null) {
    durationMinutes = Math.round(focusedSeconds / 60);
  } else if (focusedSeconds === null && durationMinutes !== null) {
    focusedSeconds = Math.round(durationMinutes * 60);
  }

  const emergencyPauses = normalizeEmergencyPauses(source.emergencyPauses);
  const providedEmergencyUsed = toNonNegativeNumber(source.emergencyPausesUsed);

  return {
    id: normalizeId(source.id) || createSessionId(),
    startedAt,
    endedAt,
    durationMinutes: durationMinutes ?? 0,
    focusedSeconds: focusedSeconds ?? 0,
    status: normalizeStatus(source.status),
    taskId: normalizeId(source.taskId),
    taskTitle: normalizeText(source.taskTitle),
    category: normalizeText(source.category) || "General",
    source: normalizeText(source.source) || "android",
    subject: normalizeText(source.subject),
    chapter: normalizeText(source.chapter || source.topic),
    plannedDurationMinutes: toNonNegativeNumber(source.plannedDurationMinutes),
    strictMode: source.strictMode === true,
    allowTabLeave: source.allowTabLeave === true,
    emergencyPausesUsed:
      providedEmergencyUsed !== null
        ? Math.floor(providedEmergencyUsed)
        : emergencyPauses.length,
    emergencyPauses,
    awayEvents: normalizeAwayEvents(source.awayEvents),
  };
}

export function createSessionRecord(input: Partial<SessionRecord> = {}): SessionRecord {
  return normalizeSessionRecord({
    ...input,
    id: normalizeId(input.id) || createSessionId(),
    startedAt: normalizeTimestamp(input.startedAt) || new Date().toISOString(),
  });
}

export function sortSessionsDescending(sessions: SessionRecord[]): SessionRecord[] {
  if (!Array.isArray(sessions)) return [];
  return [...sessions].sort((a, b) => {
    const tA = toDate(a.startedAt || a.endedAt)?.getTime() ?? 0;
    const tB = toDate(b.startedAt || b.endedAt)?.getTime() ?? 0;
    return tB - tA;
  });
}

/**
 * Matches web mergeSessionHistories 1:1 so Android and Web never overwrite
 * finalized sessions or lose awayEvents / emergencyPauses during Firestore sync.
 */
export function mergeSessionHistories(
  localSessions: SessionRecord[] = [],
  cloudSessions: SessionRecord[] = []
): SessionRecord[] {
  const mergedMap = new Map<string, SessionRecord>();
  const finalStatuses: SessionStatus[] = [
    "completed",
    "abandoned",
    "skipped",
    "manual",
  ];

  const processRecord = (record: unknown) => {
    if (!isRecord(record)) return;
    const normalized = normalizeSessionRecord(record);
    const existing = mergedMap.get(normalized.id);
    if (!existing) {
      mergedMap.set(normalized.id, normalized);
      return;
    }

    const isNewFinal = finalStatuses.includes(normalized.status);
    const isExistingFinal = finalStatuses.includes(existing.status);

    let winner = existing;
    if (isNewFinal && !isExistingFinal) {
      winner = normalized;
    } else if (!isNewFinal && isExistingFinal) {
      winner = existing;
    } else if ((normalized.focusedSeconds || 0) >= (existing.focusedSeconds || 0)) {
      winner = normalized;
    }

    const loser = winner === normalized ? existing : normalized;
    const unionById = <T extends { id: string }>(w: T[], l: T[]): T[] => {
      const byId = new Map<string, T>();
      for (const item of [...l, ...w]) {
        if (item?.id) byId.set(item.id, item);
      }
      return Array.from(byId.values());
    };

    const awayEvents = unionById(winner.awayEvents, loser.awayEvents);
    const emergencyPauses = unionById(
      winner.emergencyPauses,
      loser.emergencyPauses
    );

    mergedMap.set(normalized.id, {
      ...winner,
      subject: winner.subject || loser.subject || null,
      chapter: winner.chapter || loser.chapter || null,
      plannedDurationMinutes:
        winner.plannedDurationMinutes ?? loser.plannedDurationMinutes ?? null,
      strictMode: winner.strictMode || loser.strictMode,
      allowTabLeave: winner.allowTabLeave || loser.allowTabLeave,
      emergencyPauses,
      emergencyPausesUsed: Math.max(
        winner.emergencyPausesUsed || 0,
        loser.emergencyPausesUsed || 0,
        emergencyPauses.length
      ),
      awayEvents,
    });
  };

  localSessions.forEach(processRecord);
  cloudSessions.forEach(processRecord);

  return sortSessionsDescending(Array.from(mergedMap.values()));
}
