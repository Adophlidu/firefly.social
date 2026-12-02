/**
 * Picks a readable text color (black or white) for the given background by computing
 * WCAG 2.x contrast ratios and returning whichever (black or white) has higher contrast.
 */
export function getReadableTextColor(hex: string): string {
    let normalized = hex.replace('#', '').trim();
    if (normalized.length === 3) {
        normalized = normalized
            .split('')
            .map((c) => c + c)
            .join('');
    }
    if (normalized.length !== 6) return '#ffffff';

    const r = parseInt(normalized.slice(0, 2), 16);
    const g = parseInt(normalized.slice(2, 4), 16);
    const b = parseInt(normalized.slice(4, 6), 16);
    if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return '#ffffff';

    // WCAG 2.x relative luminance: linearize sRGB channels, then apply coefficients
    const toLinear = (channel: number) => {
        const c = channel / 255;
        return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    };
    const luminance = 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);

    // Contrast ratio = (L1 + 0.05) / (L2 + 0.05), where L1 is the lighter color
    // White luminance = 1, black luminance = 0
    const contrastWithWhite = (Math.max(1, luminance) + 0.05) / (Math.min(1, luminance) + 0.05);
    const contrastWithBlack = (Math.max(luminance, 0) + 0.05) / (Math.min(luminance, 0) + 0.05);

    return contrastWithBlack > contrastWithWhite ? '#000000' : '#ffffff';
}
