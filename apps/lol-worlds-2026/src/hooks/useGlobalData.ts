import { useContext } from 'react';

import { GlobalDataContext } from '#/contexts/GlobalDataContext.js';

export function useGlobalData() {
    const context = useContext(GlobalDataContext);
    if (!context) {
        throw new Error('useGlobalData must be used within a GlobalDataProvider');
    }

    return context;
}
