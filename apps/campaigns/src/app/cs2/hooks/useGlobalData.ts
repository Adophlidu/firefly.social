import { useContext } from 'react';

import { GlobalDataContext } from '#/app/cs2/contexts/GlobalDataContext.js';

export function useGlobalData() {
    const context = useContext(GlobalDataContext);
    if (!context) {
        throw new Error('useGlobalData must be used within a GlobalDataProvider');
    }

    return context;
}
