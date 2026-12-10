import { matchPath } from 'react-router-dom';
import { apps } from '../../entities/app/model/apps';

export function appLoginPath(destination: string) {
    return `/login?${new URLSearchParams({ next: destination })}`;
}

export function appDestination(value: string | null) {
    if (!value?.startsWith('/') || value.startsWith('//') || value.includes('\\')) return '/apps';
    const pathname = value.split(/[?#]/)[0];
    if (['/', '/apps', '/portfolio', '/portfolio/projects/:id'].some((path) => matchPath(path, pathname))) return value;
    const match = matchPath('/apps/:id', pathname) ?? matchPath('/portfolio/apps/:id', pathname);
    return apps.some(({ id }) => id === match?.params.id) ? value : '/apps';
}
