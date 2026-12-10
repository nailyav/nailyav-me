import React from 'react';
import { MiniAppLayout } from 'shared';
import { useLocation, useParams } from 'react-router-dom';
import { apps } from 'entities';
import { appComponents } from 'entities';
import { DeckSaveStatus } from '../../app/auth/DeckSaveStatus';
import { useAppSession } from '../../app/auth/AppSession';

interface AppPageProps {
    backTo?: string;
}

export const AppPage: React.FC<AppPageProps> = ({ backTo = '/portfolio#mini-apps' }) => {
    const { search } = useLocation();
    const { session } = useAppSession();
    const { id } = useParams();
    const app = apps.find((app) => app.id === id);

    if (app) {
        if (session.kind === 'loading') return <p role="status">Проверяю вход…</p>;

        const deck = app.id === 'japanese' ? new URLSearchParams(search).get('deck') : null;

        return (
            <MiniAppLayout backTo={backTo} backLabel="Вернуться к приложениям"
                compact={deck === 'words' || deck === 'kanji'}
                toolbar={app.id === 'japanese' ? <DeckSaveStatus /> : undefined}>
                {appComponents[app.id]}
            </MiniAppLayout>
        );
    }
    return <div>Sorry page does not exist!</div>;
};
