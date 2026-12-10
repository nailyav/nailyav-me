import React, { useEffect, useRef, useState } from 'react';
import { formatTime, readSessions, sessionPrefix, WorkSession, writeSession } from './history';
import { WorkHistory } from './WorkHistory';
import styles from './WorkTimerApp.module.scss';

type TimerStatus = 'idle' | 'running' | 'paused';

export const WorkTimerApp: React.FC = () => {
    const [seconds, setSeconds] = useState(0);
    const [status, setStatus] = useState<TimerStatus>('idle');
    const [lastSession, setLastSession] = useState<number | null>(null);
    const [history, setHistory] = useState(readSessions);
    const unsaved = useRef<WorkSession[]>([]);
    const [persistenceError, setPersistenceError] = useState(false);

    useEffect(() => {
        function refresh(event: StorageEvent) {
            if (event.storageArea === window.localStorage && (event.key === null || event.key.startsWith(sessionPrefix))) {
                setHistory([...readSessions(), ...unsaved.current]);
            }
        }

        window.addEventListener('storage', refresh);
        return () => window.removeEventListener('storage', refresh);
    }, []);

    useEffect(() => {
        if (status !== 'running') {
            return;
        }

        const interval = window.setInterval(() => {
            setSeconds((prev) => prev + 1);
        }, 1000);

        return () => {
            window.clearInterval(interval);
        };
    }, [status]);

    const formattedTime = formatTime(seconds);
    const workedMinutes = Math.floor(seconds / 60);

    const handleStart = () => {
        setLastSession(null);
        setStatus('running');
    };

    const handlePause = () => {
        setStatus('paused');
    };

    const handleResume = () => {
        setStatus('running');
    };

    const handleFinish = () => {
        const finishedAt = Date.now();
        const id = window.crypto.randomUUID?.() ?? `${finishedAt}-${Math.random().toString(36).slice(2)}`;
        const session = { id, finishedAt, seconds };
        try {
            writeSession(session);
        } catch {
            unsaved.current.push(session);
            setPersistenceError(true);
        }
        setHistory((current) => [...current, session]);
        setLastSession(seconds);
        setStatus('idle');
        setSeconds(0);
    };

    return (
        <>
            <section className={styles.timerCard} aria-labelledby="timer-title">
                <div className={styles.badge} data-status={status} role="status">
                    {status === 'idle' && '🌸 Готов к работе'}
                    {status === 'running' && '💻 Идёт работа'}
                    {status === 'paused' && '☕ Пауза'}
                </div>

                <h1 id="timer-title" className={styles.title}>Work Time Tracker</h1>
                <p className={styles.subtitle}>Запусти таймер и отслеживай, сколько времени ты уже в работе.</p>

                <div className={styles.clock}>
                    <span role="timer">{formattedTime}</span>
                </div>

                <div className={styles.stats}>
                    <div className={styles.statItem}>
                        <span className={styles.statLabel}>Минут в работе</span>
                        <span className={styles.statValue}>{workedMinutes}</span>
                    </div>
                    <div className={styles.statItem}>
                        <span className={styles.statLabel}>Статус</span>
                        <span className={styles.statValue}>
                            {status === 'idle' && 'Не начато'}
                            {status === 'running' && 'Работаю'}
                            {status === 'paused' && 'На паузе'}
                        </span>
                    </div>
                </div>

                {lastSession !== null && (
                    <div className={styles.sessionResult}>
                        <span className={styles.sessionTitle}>Последняя сессия</span>
                        <span className={styles.sessionTime}>{formatTime(lastSession)}</span>
                    </div>
                )}

                <div className={styles.actions}>
                    {status === 'idle' && (
                        <button type="button" className={`${styles.button} ${styles.primary}`} onClick={handleStart}>
                            Старт
                        </button>
                    )}

                    {status === 'running' && (
                        <>
                            <button type="button" className={`${styles.button} ${styles.secondary}`} onClick={handlePause}>
                                Пауза
                            </button>
                            <button type="button" className={`${styles.button} ${styles.ghost}`} onClick={handleFinish}>
                                Завершить
                            </button>
                        </>
                    )}

                    {status === 'paused' && (
                        <>
                            <button type="button" className={`${styles.button} ${styles.primary}`} onClick={handleResume}>
                                Продолжить
                            </button>
                            <button type="button" className={`${styles.button} ${styles.ghost}`} onClick={handleFinish}>
                                Завершить
                            </button>
                        </>
                    )}
                </div>
                {persistenceError && <p className={styles.subtitle} role="alert">Не удалось сохранить часть сессий в браузере.</p>}
            </section>
            <WorkHistory sessions={history} />
        </>
    );
};
