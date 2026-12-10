import React, { useEffect, useRef, useState } from 'react';
import { CopyIcon, EmailIcon, PhoneIcon, TelegramIcon, WhatsappIcon } from 'shared';
import styles from './ContactsSection.module.scss';

const email = 'nailyavaliull1409@gmail.com';
const phone = '+7 (987) 221-72-85';

function ContactLinkArrow() {
    return (
        <span aria-hidden="true">
            <svg viewBox="0 0 18 18" fill="none">
                <path d="M5 13l8-8M8.5 5H13v4.5" stroke="#817F91" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
        </span>
    );
}

export function ContactsSection() {
    const [notice, setNotice] = useState('');
    const timer = useRef<number>(undefined);

    useEffect(() => () => window.clearTimeout(timer.current), []);

    async function copy(text: string, label: string) {
        window.clearTimeout(timer.current);
        try {
            await navigator.clipboard.writeText(text);
            setNotice(`${label} — скопировано`);
        } catch {
            setNotice('Не удалось скопировать. Выделите и скопируйте текст вручную.');
        }
        timer.current = window.setTimeout(() => setNotice(''), 2600);
    }

    return (
        <section id="contacts" className={styles.section} aria-labelledby="contacts-title">
            <div>
                <h2 id="contacts-title">Контакты</h2>
                <p>Если хотите обсудить проект или задать вопрос, напишите мне.</p>
            </div>
            <div>
                <ul className={styles.contacts}>
                    <li>
                        <button type="button" onClick={() => void copy(email, 'Почта')} aria-label={`Скопировать почту ${email}`}>
                            <EmailIcon /><span>{email}</span><CopyIcon />
                        </button>
                    </li>
                    <li>
                        <button type="button" onClick={() => void copy(phone, 'Номер телефона')} aria-label={`Скопировать номер ${phone}`}>
                            <PhoneIcon /><span>{phone}</span><CopyIcon />
                        </button>
                    </li>
                    <li>
                        <a href="https://t.me/nailyavv" target="_blank" rel="noreferrer">
                            <TelegramIcon /><span>Telegram · @nailyavv</span><ContactLinkArrow />
                        </a>
                    </li>
                    <li>
                        <a href="https://wa.me/79872217285" target="_blank" rel="noreferrer">
                            <WhatsappIcon /><span>WhatsApp · {phone}</span><ContactLinkArrow />
                        </a>
                    </li>
                </ul>
                <p className={styles.notice} role="status">{notice}</p>
            </div>
        </section>
    );
}
