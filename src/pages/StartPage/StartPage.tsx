import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowIcon } from '../../shared/ui/Icons';
import type { mountRose, RoseControls } from './rose/scene';
import styles from './StartPage.module.scss';

export function StartPage() {
    const canvas = useRef<HTMLDivElement>(null);
    const scene = useRef<ReturnType<typeof mountRose>>(undefined);
    const [sceneStatus, setSceneStatus] = useState<'loading' | 'ready' | 'unavailable'>('loading');
    const [spread, setSpread] = useState(false);
    const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const [playing, setPlaying] = useState(!reducedMotion);
    const controls = useRef<RoseControls>({ spread, playing, reducedMotion });
    const ready = sceneStatus === 'ready';

    useEffect(() => {
        const host = canvas.current;
        if (!host) return;

        const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
        const applyPreference = ({ matches }: MediaQueryListEvent) => {
            setReducedMotion(matches);
            setPlaying(!matches);
        };
        preference.addEventListener('change', applyPreference);

        let active = true;
        void import(/* webpackChunkName: "rose" */ './rose/scene').then(({ mountRose }) => {
            if (!active) return;
            scene.current = mountRose(host, controls.current, (available) => {
                setSceneStatus(available ? 'ready' : 'unavailable');
            });
            if (!scene.current) setSceneStatus('unavailable');
        }).catch(() => {
            if (active) setSceneStatus('unavailable');
        });

        return () => {
            active = false;
            preference.removeEventListener('change', applyPreference);
            scene.current?.dispose();
            scene.current = undefined;
        };
    }, []);

    useEffect(() => {
        controls.current.spread = spread;
        controls.current.playing = playing;
        controls.current.reducedMotion = reducedMotion;
        scene.current?.refresh();
    }, [playing, reducedMotion, spread]);

    function lightPattern(event: React.PointerEvent<HTMLElement>) {
        if (event.pointerType === 'touch' || reducedMotion) return;
        const { currentTarget } = event;
        const { left, top } = currentTarget.getBoundingClientRect();
        currentTarget.style.setProperty('--glow-x', `${event.clientX - left}px`);
        currentTarget.style.setProperty('--glow-y', `${event.clientY - top}px`);
        currentTarget.style.setProperty('--glow-opacity', '1');
    }

    return (
        <main className={styles.page} onPointerMove={lightPattern}
            onPointerLeave={(event) => event.currentTarget.style.setProperty('--glow-opacity', '0')}>
            <div className={styles.pattern} aria-hidden="true" />
            <div className={styles.layout}>
                <div className={styles.copy}>
                    <h1>Привет,<br />я <em>Наиля!</em></h1>
                    <p className={styles.welcome}>
                        Добро пожаловать на nailyav.me! Здесь можно потыкать мини-приложения и заглянуть в моё портфолио.
                    </p>
                    <div className={styles.links}>
                        <Link to="/portfolio">Портфолио <ArrowIcon /></Link>
                        <Link to="/apps">Приложения <ArrowIcon /></Link>
                    </div>
                </div>
                <figure className={styles.exhibit} aria-label="Роза из деталей конструктора">
                    <div className={styles.stage} data-ready={ready}>
                        <div className={styles.orbit} aria-hidden="true" />
                        <img src="/rose-preview.webp" alt="" width="465" height="536" className={styles.poster} />
                        <div className={styles.canvas} ref={canvas} />
                    </div>
                    <figcaption className={styles.caption}>
                        {ready && (
                            <>
                                {(!reducedMotion || playing) && (
                                    <span className={styles.hint}>
                                        <span className={styles.pointerHint}>Наведи на детали</span>
                                        <span className={styles.touchHint}>Коснись деталей</span>
                                    </span>
                                )}
                                <div className={styles.sceneButtons}>
                                    <button type="button" onClick={() => setSpread((previous) => !previous)} aria-pressed={spread}>
                                        {spread ? 'Собрать' : 'Разобрать'}
                                    </button>
                                    <button type="button" onClick={() => setPlaying((previous) => !previous)}>
                                        {playing ? 'Пауза' : 'Вращать'}
                                    </button>
                                </div>
                            </>
                        )}
                        {sceneStatus === 'unavailable' && <span role="status">3D-сцена недоступна в этом браузере.</span>}
                    </figcaption>
                </figure>
            </div>
        </main>
    );
}
