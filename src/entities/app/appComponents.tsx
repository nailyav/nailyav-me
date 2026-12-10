import { ComponentType } from 'react';
import { JapaneseApp } from './ui/JapaneseApp/JapaneseApp';
import { WorkTimerApp } from './ui/WorkTimerApp/WorkTimerApp';

export const appComponents: Record<string, ComponentType<{ redesigned?: boolean }>> = {
    japanese: JapaneseApp,
    'work-timer': WorkTimerApp,
};
