import React, { useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { compoundReadingMarker } from './characters';
import { isKanji, Word } from './model';
import styles from './JapaneseApp.module.scss';

function FloatingReading({ anchor, reading, onDismiss }: { anchor: HTMLElement; reading: string; onDismiss: () => void }) {
    const tooltip = useRef<HTMLSpanElement>(null);

    useLayoutEffect(() => {
        const element = tooltip.current;
        if (!element) return;

        const anchorRect = anchor.getBoundingClientRect();
        const { offsetWidth: width, offsetHeight: height } = element;
        const gap = 3;
        const left = Math.max(gap, Math.min(
            anchorRect.left + (anchorRect.width - width) / 2,
            document.documentElement.clientWidth - width - gap
        ));
        const above = anchorRect.top - height;
        const top = above >= gap ? above : Math.max(gap, Math.min(
            anchorRect.bottom + gap,
            document.documentElement.clientHeight - height - gap,
        ));
        element.style.left = `${left}px`;
        element.style.top = `${top}px`;

        window.addEventListener('scroll', onDismiss, true);
        window.addEventListener('resize', onDismiss);
        return () => {
            window.removeEventListener('scroll', onDismiss, true);
            window.removeEventListener('resize', onDismiss);
        };
    }, [anchor, reading, onDismiss]);

    return createPortal(
        <span ref={tooltip} className={`${styles.tooltip} ${styles.floatingReading}`} role="tooltip" lang="ja">{reading}</span>,
        document.body,
    );
}

export function WordReading({ word, openKanji, floating = false }: {
    word: Word;
    openKanji?: (character: string) => void;
    floating?: boolean;
}) {
    const [activeHint, setActiveHint] = useState<{ anchor: HTMLElement; reading: string }>();
    return (
        <span lang="ja">
            {Array.from(word.text).map((character, index) => {
                if (!isKanji(character)) return <React.Fragment key={index}>{character}</React.Fragment>;

                const reading = word.readings[index]?.reading.replace(compoundReadingMarker, '');
                const content = <>{character}{reading && !floating && <span role="tooltip" className={styles.tooltip}>{reading}</span>}</>;
                return openKanji ? (
                    <button key={index} type="button" className={styles.hint}
                        aria-label={reading ? `Открыть кандзи ${character} · ${reading}` : `Открыть кандзи ${character}`}
                        onClick={() => openKanji(character)}>
                        {content}
                    </button>
                ) : (
                    <span key={index} className={styles.hint}
                        onPointerEnter={floating && reading ? (event) => setActiveHint({ anchor: event.currentTarget, reading }) : undefined}
                        onPointerLeave={floating ? () => setActiveHint(undefined) : undefined}>
                        {content}
                    </span>
                );
            })}
            {floating && activeHint && <FloatingReading {...activeHint} onDismiss={() => setActiveHint(undefined)} />}
        </span>
    );
}

export function Example({ word, openKanji }: { word: Word; openKanji?: (character: string) => void }) {
    const characters = Array.from(word.text);

    function characterLink(character: string, index: number) {
        if (!openKanji) return <React.Fragment key={index}>{character}</React.Fragment>;
        return (
            <button
                key={index}
                type="button"
                className={styles.character}
                aria-label={[character, word.readings[index]?.reading].filter(Boolean).join(' · ')}
                onClick={() => openKanji(character)}
            >
                {character}
            </button>
        );
    }

    return (
        <span lang="ja" className={styles.example}>
            {characters.map((character, index) => {
                if (!isKanji(character)) return <React.Fragment key={index}>{character}</React.Fragment>;

                const reading = word.readings[index]?.reading;
                const sharedReading = reading?.endsWith(compoundReadingMarker);
                if (sharedReading && word.readings[index - 1]?.reading === reading) return null;

                const group = [characterLink(character, index)];
                if (sharedReading) {
                    for (let next = index + 1; word.readings[next]?.reading === reading && next < characters.length; next++) {
                        group.push(characterLink(characters[next], next));
                    }
                }

                return reading ? (
                    <ruby key={index}>
                        {group}
                        <rt>{sharedReading ? reading.replace(compoundReadingMarker, '') : reading}</rt>
                    </ruby>
                ) : group[0];
            })}
        </span>
    );
}
