import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';

export const TIP_USDT_PRESETS = [1, 5, 10, 50] as const;
export const DEFAULT_TIP_USDT = 5;

export function normalizeTipUsdtPreset(value: number) {
    return (TIP_USDT_PRESETS as readonly number[]).includes(value) ? value : DEFAULT_TIP_USDT;
}

interface TipsPreferenceState {
    hasHydrated: boolean;
    selectedUsdtValue: number;
    setHasHydrated: () => void;
    setSelectedUsdtValue: (value: number) => void;
}

export const useTipsPreferenceStore = create<
    TipsPreferenceState,
    [['zustand/persist', unknown], ['zustand/immer', unknown]]
>(
    persist(
        immer((set) => ({
            hasHydrated: false,
            selectedUsdtValue: DEFAULT_TIP_USDT,
            setHasHydrated: () =>
                set((state) => {
                    state.hasHydrated = true;
                }),
            setSelectedUsdtValue: (value) =>
                set((state) => {
                    state.selectedUsdtValue = normalizeTipUsdtPreset(value);
                }),
        })),
        {
            name: 'firefly-tips-preferences',
            storage: createJSONStorage(() => localStorage),
            partialize: (state) => ({
                selectedUsdtValue: state.selectedUsdtValue,
            }),
            onRehydrateStorage: () => (state) => {
                state?.setHasHydrated();
            },
        },
    ),
);

useTipsPreferenceStore.persist.onFinishHydration((state) => {
    state.setHasHydrated();
});

if (useTipsPreferenceStore.persist.hasHydrated()) {
    useTipsPreferenceStore.getState().setHasHydrated();
}
