export interface WorkSession {
    id: string;
    finishedAt: number;
    seconds: number;
}

export type Period = 'day' | 'month' | 'year';

export const sessionPrefix = 'nailyav.work-timer.session.';

function readSession(key: string, value: string): WorkSession | undefined {
    try {
        const { finishedAt, seconds } = JSON.parse(value);
        if (Number.isSafeInteger(finishedAt) && finishedAt >= 0 && finishedAt <= 8.64e15
            && Number.isSafeInteger(seconds) && seconds >= 0) {
            return { id: key.slice(sessionPrefix.length), finishedAt, seconds };
        }
    } catch {
        // Ignore damaged entries without losing the rest of the history.
    }
}

export function readSessions(): WorkSession[] {
    try {
        const storage = window.localStorage;
        return Object.keys(storage).filter((key) => key.startsWith(sessionPrefix)).flatMap((key) => {
            const value = storage.getItem(key);
            const session = value === null ? undefined : readSession(key, value);
            return session ? [session] : [];
        });
    } catch {
        return [];
    }
}

export function writeSession({ id, finishedAt, seconds }: WorkSession) {
    // A key per session lets two tabs finish at once without overwriting each other.
    window.localStorage.setItem(sessionPrefix + id, JSON.stringify({ finishedAt, seconds }));
}

export function formatTime(value: number) {
    const hours = Math.floor(value / 3600);
    const minutes = Math.floor((value % 3600) / 60);
    const seconds = value % 60;

    return [hours, minutes, seconds].map((part) => String(part).padStart(2, '0')).join(':');
}

const periodFormatters: Record<Period, Intl.DateTimeFormat> = {
    day: new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }),
    month: new Intl.DateTimeFormat('ru-RU', { month: 'long', year: 'numeric' }),
    year: new Intl.DateTimeFormat('ru-RU', { year: 'numeric' }),
};

export function summarizeSessions(sessions: WorkSession[], period: Period) {
    const buckets = new Map<string, { label: string; count: number; seconds: number }>();
    for (const session of sessions) {
        const date = new Date(session.finishedAt);
        const parts = [date.getFullYear()];
        if (period !== 'year') parts.push(date.getMonth());
        if (period === 'day') parts.push(date.getDate());
        const key = parts.join('-');
        const bucket = buckets.get(key) ?? { label: periodFormatters[period].format(date), count: 0, seconds: 0 };
        bucket.count += 1;
        bucket.seconds += session.seconds;
        buckets.set(key, bucket);
    }

    return Array.from(buckets, ([key, value]) => ({ key, ...value }));
}
