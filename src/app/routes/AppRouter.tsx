import { AppPage, AppsPage, HomePage, NotFoundPage, ProjectCardPage, StartPage } from 'pages';
import React from 'react';
import { createBrowserRouter, Navigate, RouterProvider, useLocation } from 'react-router-dom';
import { MainLayout } from 'shared';
import { AppLogin } from '../auth/AppLogin';
import { AppSessionProvider } from '../auth/AppSession';

const PortfolioRedirect = () => {
    const { pathname, search, hash } = useLocation();

    return <Navigate to={`/portfolio${pathname}${search}${hash}`} replace />;
};

export const AppRouter = () => {
    const router = createBrowserRouter([
        {
            path: '/',
            element: <MainLayout />,
            children: [{ index: true, element: <StartPage /> }],
        },
        {
            path: '/portfolio',
            element: <MainLayout />,
            children: [
                {
                    index: true,
                    element: <HomePage />,
                },
                {
                    path: 'projects',
                    element: <Navigate to="/portfolio" replace />,
                },
                {
                    path: 'apps',
                    element: <Navigate to="/portfolio" replace />,
                },
                {
                    path: 'projects/:id',
                    element: <ProjectCardPage />,
                },
                {
                    path: 'apps/:id',
                    element: <AppPage />,
                },
                { path: '*', element: <NotFoundPage /> },
            ],
        },
        {
            path: '/login',
            element: <MainLayout />,
            children: [{ index: true, element: <AppLogin /> }],
        },
        { path: '/projects', element: <PortfolioRedirect /> },
        { path: '/projects/:id', element: <PortfolioRedirect /> },
        {
            path: '/apps',
            element: <MainLayout />,
            children: [
                { index: true, element: <AppsPage /> },
                { path: ':id', element: <AppPage backTo="/apps" /> },
            ],
        },
        {
            element: <MainLayout />,
            children: [{ path: '*', element: <NotFoundPage /> }],
        },
    ]);

    return (
        <AppSessionProvider>
            <RouterProvider router={router} />
        </AppSessionProvider>
    );
};
