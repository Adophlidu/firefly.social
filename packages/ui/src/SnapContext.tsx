'use client';

import type { SnapAccentColor, SnapFieldValues } from '@dimensiondev/workers-snap';
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

/** Tailwind classes backed by `--snap-palette-*` (Farcaster snap spec, shipped in Snap.css). */
export const ACCENT_COLOR_MAP: Record<SnapAccentColor, string> = {
    gray: 'bg-[var(--snap-palette-gray)]',
    blue: 'bg-[var(--snap-palette-blue)]',
    red: 'bg-[var(--snap-palette-red)]',
    amber: 'bg-[var(--snap-palette-amber)]',
    green: 'bg-[var(--snap-palette-green)]',
    teal: 'bg-[var(--snap-palette-teal)]',
    purple: 'bg-[var(--snap-palette-purple)]',
    pink: 'bg-[var(--snap-palette-pink)]',
};

export const ACCENT_TEXT_MAP: Record<SnapAccentColor, string> = {
    gray: 'text-[var(--snap-palette-gray)]',
    blue: 'text-[var(--snap-palette-blue)]',
    red: 'text-[var(--snap-palette-red)]',
    amber: 'text-[var(--snap-palette-amber)]',
    green: 'text-[var(--snap-palette-green)]',
    teal: 'text-[var(--snap-palette-teal)]',
    purple: 'text-[var(--snap-palette-purple)]',
    pink: 'text-[var(--snap-palette-pink)]',
};

export const ACCENT_BORDER_MAP: Record<SnapAccentColor, string> = {
    gray: 'border-[var(--snap-palette-gray)]',
    blue: 'border-[var(--snap-palette-blue)]',
    red: 'border-[var(--snap-palette-red)]',
    amber: 'border-[var(--snap-palette-amber)]',
    green: 'border-[var(--snap-palette-green)]',
    teal: 'border-[var(--snap-palette-teal)]',
    purple: 'border-[var(--snap-palette-purple)]',
    pink: 'border-[var(--snap-palette-pink)]',
};

export const ACCENT_RING_MAP: Record<SnapAccentColor, string> = {
    gray: 'ring-[var(--snap-palette-gray)]',
    blue: 'ring-[var(--snap-palette-blue)]',
    red: 'ring-[var(--snap-palette-red)]',
    amber: 'ring-[var(--snap-palette-amber)]',
    green: 'ring-[var(--snap-palette-green)]',
    teal: 'ring-[var(--snap-palette-teal)]',
    purple: 'ring-[var(--snap-palette-purple)]',
    pink: 'ring-[var(--snap-palette-pink)]',
};

/** Resolves `progress.color` / `bar_chart.color` where the spec allows `"accent"` or a palette name. */
export function resolveSnapPaletteKey(
    color: SnapAccentColor | 'accent' | undefined,
    themeAccent: SnapAccentColor,
): SnapAccentColor {
    if (color === 'accent' || color === undefined) return themeAccent;
    return color;
}

interface SnapContextValue {
    accent: SnapAccentColor;
    fields: SnapFieldValues;
    setInput: (name: string, value: string) => void;
    setSlider: (name: string, value: number) => void;
    setSwitch: (name: string, value: boolean) => void;
    setToggleGroup: (name: string, value: string | string[]) => void;
    setCellGrid: (name: string, value: number | number[]) => void;
    loading: boolean;
}

const defaultFields: SnapFieldValues = {
    inputs: {},
    sliders: {},
    switches: {},
    toggleGroups: {},
    cellGrids: {},
};

const SnapContext = createContext<SnapContextValue>({
    accent: 'purple',
    fields: defaultFields,
    setInput: () => void 0,
    setSlider: () => void 0,
    setSwitch: () => void 0,
    setToggleGroup: () => void 0,
    setCellGrid: () => void 0,
    loading: false,
});

export function useSnapContext() {
    return useContext(SnapContext);
}

interface SnapContextProviderProps {
    accent?: SnapAccentColor;
    loading?: boolean;
    onFieldsChange?: (fields: SnapFieldValues) => void;
    children: ReactNode;
}

export function SnapContextProvider({
    accent = 'purple',
    loading = false,
    onFieldsChange,
    children,
}: SnapContextProviderProps) {
    const [fields, setFields] = useState<SnapFieldValues>(defaultFields);

    // keep the callback stable via ref so it doesn't re-trigger the effect
    const onFieldsChangeRef = useRef(onFieldsChange);
    onFieldsChangeRef.current = onFieldsChange;

    useEffect(() => {
        onFieldsChangeRef.current?.(fields);
    }, [fields]);

    const setInput = useCallback((name: string, value: string) => {
        setFields((prev) => ({ ...prev, inputs: { ...prev.inputs, [name]: value } }));
    }, []);

    const setSlider = useCallback((name: string, value: number) => {
        setFields((prev) => ({ ...prev, sliders: { ...prev.sliders, [name]: value } }));
    }, []);

    const setSwitch = useCallback((name: string, value: boolean) => {
        setFields((prev) => ({ ...prev, switches: { ...prev.switches, [name]: value } }));
    }, []);

    const setToggleGroup = useCallback((name: string, value: string | string[]) => {
        setFields((prev) => ({ ...prev, toggleGroups: { ...prev.toggleGroups, [name]: value } }));
    }, []);

    const setCellGrid = useCallback((name: string, value: number | number[]) => {
        setFields((prev) => ({ ...prev, cellGrids: { ...prev.cellGrids, [name]: value } }));
    }, []);

    const value = useMemo(
        () => ({ accent, fields, setInput, setSlider, setSwitch, setToggleGroup, setCellGrid, loading }),
        [accent, fields, setInput, setSlider, setSwitch, setToggleGroup, setCellGrid, loading],
    );

    return <SnapContext.Provider value={value}>{children}</SnapContext.Provider>;
}
