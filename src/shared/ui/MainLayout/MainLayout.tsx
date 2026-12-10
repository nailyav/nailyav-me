import React from 'react';
import { GradientBackground } from 'shared';
import { Outlet } from 'react-router-dom';
import { Header } from 'widgets';

import styles from './MainLayout.module.scss';

export const MainLayout: React.FC = () => {
    return (
        <>
            <GradientBackground />
            <div className={styles.layout} id="about">
                <Header />
                <Outlet />
            </div>
        </>
    );
};
