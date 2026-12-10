import { AppPage, AppsPage, HomePage, NotFoundPage, ProjectCardPage, StartPage } from 'pages';
import React from 'react';
import { createBrowserRouter, Navigate, RouterProvider, useLocation } from 'react-router-dom';
import { SiteLayout } from '../../shared/ui/SiteLayout/SiteLayout';
import { AppLogin } from '../auth/AppLogin';
import { AppSessionProvider } from '../auth/AppSession';

const PortfolioRedirect = () => {
    const { pathname, search, hash } = useLocation();

    return <Navigate to={`/portfolio${pathname}${search}${hash}`} replace />;
};

export const AppRouter = () => {
    const router = createBrowserRouter([
        {
            element: <SiteLayout />,
            children: [
                { path: '/', element: <StartPage /> },
                { path: '/login', element: <AppLogin /> },
                { path: '/apps', element: <AppsPage /> },
                { path: '/apps/:id', element: <AppPage /> },
                {
                    path: '/portfolio',
                    children: [
                        { index: true, element: <HomePage /> },
                        { path: 'projects', element: <Navigate to="/portfolio" replace /> },
                        { path: 'apps', element: <Navigate to="/portfolio" replace /> },
                        { path: 'projects/:id', element: <ProjectCardPage /> },
                        { path: 'apps/:id', element: <AppPage portfolio /> },
                        { path: '*', element: <NotFoundPage backTo="/portfolio" /> },
                    ],
                },
                { path: '*', element: <NotFoundPage /> },
            ],
        },
        { path: '/projects', element: <PortfolioRedirect /> },
        { path: '/projects/:id', element: <PortfolioRedirect /> },
    ]);

    return (
        <AppSessionProvider>
            <RouterProvider router={router} />
        </AppSessionProvider>
    );
};
