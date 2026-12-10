import React, { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { compoundReadingMarker } from './characters';
import { isKanji, Kanji, Word } from './model';
import styles from './JapaneseApp.module.scss';

function FloatingReading({ anchor, reading, onDismiss }: { anchor: HTMLElement; reading: string; onDismiss: () => void }) {
    const tooltip = useRef<HTMLSpanElement>(null);

    useLayoutEffect(() => {
        const element = tooltip.current;
        if (!element) return;

        const anchorRect = anchor.getBoundingClientRect();
        const { offsetWidth: width, offsetHeight: height } = element;
        const edge = 3;
        const gap = parseFloat(getComputedStyle(element).getPropertyValue('--reading-gap'));
        const left = Math.max(edge, Math.min(
            anchorRect.left + (anchorRect.width - width) / 2,
            document.documentElement.clientWidth - width - edge
        ));
        const above = anchorRect.top - height - gap;
        const top = above >= edge ? above : Math.max(edge, Math.min(
            anchorRect.bottom + gap,
            document.documentElement.clientHeight - height - edge,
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
        anchor.closest('main') ?? document.body,
    );
}

function useFloatingReading() {
    const [activeHint, setActiveHint] = useState<{ anchor: HTMLElement; reading: string }>();
    const dismiss = useCallback(() => setActiveHint(undefined), []);

    function hintEvents(reading?: string): React.HTMLAttributes<HTMLElement> {
        if (!reading) return {};

        return {
            onPointerEnter: (event) => {
                if (event.pointerType !== 'touch') setActiveHint({ anchor: event.currentTarget, reading });
            },
            onPointerLeave: dismiss,
        };
    }

    return {
        hintEvents,
        readingTooltip: activeHint && <FloatingReading {...activeHint} onDismiss={dismiss} />,
    };
}

export function WordReading({ word, openKanji, floating = false }: {
    word: Word;
    openKanji?: (character: string) => void;
    floating?: boolean;
}) {
    const { hintEvents, readingTooltip } = useFloatingReading();
    return (
        <span lang="ja">
            {Array.from(word.text).map((character, index) => {
                if (!isKanji(character)) return <React.Fragment key={index}>{character}</React.Fragment>;

                const reading = word.readings[index]?.reading.replace(compoundReadingMarker, '');
                if (!reading && !openKanji) return <React.Fragment key={index}>{character}</React.Fragment>;
                const content = <>{character}{reading && !floating && <span role="tooltip" className={styles.tooltip}>{reading}</span>}</>;
                const events = floating ? hintEvents(reading) : {};
                return openKanji ? (
                    <button key={index} type="button" className={styles.hint}
                        aria-label={reading ? `Открыть кандзи ${character} · ${reading}` : `Открыть кандзи ${character}`}
                        onClick={() => openKanji(character)} {...events}>
                        {content}
                    </button>
                ) : (
                    <span key={index} className={styles.hint} {...events}>
                        {content}
                    </span>
                );
            })}
            {floating && readingTooltip}
        </span>
    );
}

export function KanjiReading({ card, onOpen }: { card: Kanji; onOpen?: () => void }) {
    const reading = [card.on?.trim(), card.kun?.trim()].filter(Boolean).join(' · ');
    const { hintEvents, readingTooltip } = useFloatingReading();

    return (
        <>
            {onOpen ? (
                <button type="button" lang="ja" className={reading ? `${styles.tableCardLink} ${styles.hint}` : styles.tableCardLink}
                    aria-label={`Открыть карточку ${card.character}`} onClick={onOpen} {...hintEvents(reading)}>
                    {card.character}
                </button>
            ) : (
                <span lang="ja" className={reading ? styles.hint : undefined} {...hintEvents(reading)}>
                    {card.character}
                </span>
            )}
            {readingTooltip}
        </>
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
