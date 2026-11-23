/**
 * Gives a Hyperliquid coin SVG a fixed square size, keeping its drawing area as the viewBox.
 *
 * The coin files come in every shape: some state only a viewBox thousands of units wide, some
 * only a width and height. Rasterizing them as they are yields anything from a 56px to an
 * 8000px bitmap. Returns null when the root element states neither.
 */
export function normalizeCoinIconSvg(svg: string, size: number): string | null {
    const root = /<svg\b[^>]*>/i.exec(svg);
    if (!root) return null;
    const tag = root[0];

    const attribute = (name: string) => new RegExp(`\\s${name}\\s*=\\s*["']([^"']*)["']`, 'i').exec(tag)?.[1];
    const width = Number.parseFloat(attribute('width') ?? '');
    const height = Number.parseFloat(attribute('height') ?? '');
    const viewBox = attribute('viewBox') ?? (width > 0 && height > 0 ? `0 0 ${width} ${height}` : undefined);
    if (!viewBox) return null;

    const stripped = tag.replace(/\s(?:width|height|viewBox)\s*=\s*["'][^"']*["']/gi, '');
    const sized = stripped.replace(/^<svg/i, `<svg width="${size}" height="${size}" viewBox="${viewBox}"`);
    return svg.slice(0, root.index) + sized + svg.slice(root.index + tag.length);
}
