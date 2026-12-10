import React, { useMemo, useState } from 'react';
import site from '../../../../shared/ui/SiteLayout/SiteLayout.module.scss';
import { formatTime, Period, summarizeSessions, WorkSession } from './history';
import styles from './WorkHistory.module.scss';

const periods: [Period, string][] = [['day', 'По дням'], ['month', 'По месяцам'], ['year', 'По годам']];
const perPage = 8;
const dateTime = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'medium', timeStyle: 'short' });

export function WorkHistory({ sessions }: { sessions: WorkSession[] }) {
    const [period, setPeriod] = useState<Period>('day');
    const [periodLimit, setPeriodLimit] = useState(perPage);
    const [sessionLimit, setSessionLimit] = useState(perPage);
    const ordered = useMemo(() => [...sessions].sort((a, b) => b.finishedAt - a.finishedAt), [sessions]);
    const summary = useMemo(() => summarizeSessions(ordered, period), [ordered, period]);
    const total = useMemo(() => sessions.reduce((sum, entry) => sum + entry.seconds, 0), [sessions]);

    return (
        <div className={styles.history}>
            <section className={styles.panel} aria-labelledby="work-stats-title">
                <h2 id="work-stats-title">Статистика</h2>
                <div className={styles.totals}>
                    <div><span>Всего времени</span><strong>{formatTime(total)}</strong></div>
                    <div><span>Сессий</span><strong>{sessions.length}</strong></div>
                </div>
                <div className={`${styles.periods} ${site.slidingSegments}`} role="group" aria-label="Период статистики">
                    {periods.map(([value, label]) => (
                        <button type="button" key={value} aria-pressed={period === value} onClick={() => {
                            setPeriod(value);
                            setPeriodLimit(perPage);
                        }}>{label}</button>
                    ))}
                </div>
                {summary.length ? (
                    <>
                        <p className={styles.note}>По дате завершения сессии</p>
                        <table className={styles.table} aria-label="Рабочее время по периодам">
                            <thead><tr><th scope="col">Период</th><th scope="col">Сессий</th><th scope="col">Время</th></tr></thead>
                            <tbody>{summary.slice(0, periodLimit).map(({ key, label, count, seconds }) => (
                                <tr key={key}><th scope="row">{label}</th><td>{count}</td><td>{formatTime(seconds)}</td></tr>
                            ))}</tbody>
                        </table>
                        {periodLimit < summary.length && (
                            <button className={styles.more} type="button" onClick={() => setPeriodLimit((limit) => limit + perPage)}>
                                Показать ещё периоды
                            </button>
                        )}
                    </>
                ) : <p className={styles.note}>Статистика появится после первой завершённой сессии.</p>}
            </section>

            <section className={styles.panel} aria-labelledby="work-history-title">
                <h2 id="work-history-title">История сессий</h2>
                {ordered.length ? (
                    <>
                        <table className={styles.table} aria-label="Завершённые сессии">
                            <thead><tr><th scope="col">Дата и время</th><th scope="col">Длительность</th></tr></thead>
                            <tbody>{ordered.slice(0, sessionLimit).map(({ id, finishedAt, seconds }) => (
                                <tr key={id}>
                                    <td><time dateTime={new Date(finishedAt).toISOString()}>{dateTime.format(finishedAt)}</time></td>
                                    <td>{formatTime(seconds)}</td>
                                </tr>
                            ))}</tbody>
                        </table>
                        {sessionLimit < ordered.length && (
                            <button className={styles.more} type="button" onClick={() => setSessionLimit((limit) => limit + perPage)}>
                                Показать ещё сессии
                            </button>
                        )}
                    </>
                ) : <p className={styles.note}>Здесь будут дата и длительность каждой сессии.</p>}
            </section>
        </div>
    );
}
