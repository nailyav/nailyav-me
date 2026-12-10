import React from 'react';
import { MiniAppLayout } from 'shared';
import { MiniAppsSection } from 'widgets';

export const AppsPage: React.FC = () => (
    <MiniAppLayout backTo="/" backLabel="Вернуться на главную">
        <MiniAppsSection appBasePath="/apps" embedded />
    </MiniAppLayout>
);
