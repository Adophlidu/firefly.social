/**
 * Redraws the share card shown in the share sheet onto a canvas and downloads it as a PNG. The texts and fonts are
 * read from the rendered card, so the image matches the page language; the layout mirrors `.share-card` in
 * wrapped.css, capped at 900px on the long edge so X keeps the PNG alpha channel instead of converting to JPEG.
 */

const SCALE = 3;
/** X converts PNGs larger than 900px on either edge to JPEG, which drops the transparent rounded corners. */
const MAX_EDGE = 900;
const WIDTH = 360;
const PAD = 18;
const INK = '#120a2a';
const BLUE = '#1e3cff';
const YELLOW = '#ffe23d';
const PINK_DEEP = '#d6186f';
/** Matches the `size` of the QR code on the card. */
const QR_SIZE = 60;

interface Cell {
    label: string;
    value: string;
    /** Category names use the text font, numbers the display one. */
    text: boolean;
}

interface QrPaths {
    x: number;
    y: number;
    width: number;
    height: number;
    paths: Array<{ d: string; fill: string }>;
}

function fontOf(element: Element | null, fallback: string) {
    return element ? getComputedStyle(element).fontFamily : fallback;
}

function textOf(card: HTMLElement, selector: string) {
    return card.querySelector(selector)?.textContent?.trim() ?? '';
}

/** Breaks `text` into lines that fit `width`, by word, or by character for CJK. */
function wrap(context: CanvasRenderingContext2D, text: string, width: number) {
    const tokens = text.match(/[　-鿿가-힯＀-￯]|[^\s　-鿿가-힯＀-￯]+|\s+/g) ?? [];
    const lines: string[] = [];
    let line = '';
    for (const token of tokens) {
        const next = line + token;
        if (line && context.measureText(next).width > width) {
            lines.push(line.trimEnd());
            line = token.trimStart();
        } else {
            line = next;
        }
    }
    if (line.trim()) lines.push(line.trimEnd());
    return lines;
}

function roundRect(context: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
    const radius = Math.min(r, w / 2, h / 2);
    context.beginPath();
    context.moveTo(x + radius, y);
    context.arcTo(x + w, y, x + w, y + h, radius);
    context.arcTo(x + w, y + h, x, y + h, radius);
    context.arcTo(x, y + h, x, y, radius);
    context.arcTo(x, y, x + w, y, radius);
    context.closePath();
}

/** Lays the card out; with `draw` false it only measures and returns the height. */
function layout(
    context: CanvasRenderingContext2D,
    card: {
        brand: string;
        edition: string;
        headline: string;
        hatLine: string;
        cells: Cell[];
        footer: string;
        qr: QrPaths | null;
        numFont: string;
        sansFont: string;
    },
    height: number,
    draw: boolean,
) {
    const inner = WIDTH - PAD * 2;

    if (draw) {
        roundRect(context, 1.5, 1.5, WIDTH - 3, height - 3, 20);
        context.save();
        context.clip();
        context.fillStyle = BLUE;
        context.fillRect(0, 0, WIDTH, height);
        context.fillStyle = YELLOW;
        context.beginPath();
        context.arc(WIDTH * 0.94, height * 0.06, 44, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = PINK_DEEP;
        context.beginPath();
        context.arc(WIDTH * 0.1, height * 0.95, 110, 0, Math.PI * 2);
        context.fill();
        context.restore();
    }

    let y = PAD;

    // Head: brand on the left, edition pill on the right.
    context.font = `900 11px ${card.sansFont}`;
    const pillWidth = context.measureText(card.edition).width + 16;
    if (draw) {
        roundRect(context, WIDTH - PAD - pillWidth, y, pillWidth, 20, 10);
        context.fillStyle = YELLOW;
        context.fill();
        context.lineWidth = 2;
        context.strokeStyle = INK;
        context.stroke();
        context.fillStyle = INK;
        context.textBaseline = 'middle';
        context.fillText(card.edition, WIDTH - PAD - pillWidth + 8, y + 10.5);
        context.font = `12px ${card.numFont}`;
        context.letterSpacing = '1.2px';
        context.fillStyle = '#fff';
        context.fillText(card.brand, PAD, y + 10.5, inner - pillWidth - 8);
        context.letterSpacing = '0px';
    }
    y += 20 + 10;

    // Headline and the hat line, wrapped.
    context.font = `900 26px ${card.sansFont}`;
    context.textBaseline = 'top';
    for (const [text, color] of [
        [card.headline, '#fff'],
        [card.hatLine, YELLOW],
    ] as const) {
        for (const line of wrap(context, text, inner)) {
            if (draw) {
                context.fillStyle = color;
                context.fillText(line, PAD, y);
            }
            y += 30;
        }
    }

    // Stat grid, two columns; long values wrap and the row grows to its taller cell.
    y += 12;
    const cellWidth = (inner - 8) / 2;
    const cells = card.cells.map((cell) => {
        const lineHeight = cell.text ? 21 : 26;
        context.font = cell.text ? `900 18px ${card.sansFont}` : `24px ${card.numFont}`;
        const lines = wrap(context, cell.value, cellWidth - 20);
        return { ...cell, lines, lineHeight, height: 9 + 15 + lines.length * lineHeight + 9 };
    });
    for (let row = 0; row < cells.length; row += 2) {
        const rowHeight = Math.max(...cells.slice(row, row + 2).map((cell) => cell.height));
        cells.slice(row, row + 2).forEach((cell, column) => {
            if (!draw) return;
            const x = PAD + column * (cellWidth + 8);
            roundRect(context, x, y, cellWidth, rowHeight, 12);
            context.fillStyle = 'rgba(255, 255, 255, 0.95)';
            context.fill();
            context.lineWidth = 2.5;
            context.strokeStyle = INK;
            context.stroke();
            context.fillStyle = '#5d5676';
            context.font = `800 11px ${card.sansFont}`;
            context.fillText(cell.label, x + 10, y + 9, cellWidth - 20);
            context.fillStyle = INK;
            context.font = cell.text ? `900 18px ${card.sansFont}` : `24px ${card.numFont}`;
            cell.lines.forEach((line, index) => context.fillText(line, x + 10, y + 24 + index * cell.lineHeight));
        });
        y += rowHeight + 8;
    }
    y -= 8;

    // Footer: the text, with the QR code box on the right when there is one.
    y += 12;
    const qrBox = card.qr ? QR_SIZE + 10 + 5 : 0;
    context.font = `700 12px ${card.sansFont}`;
    const footerLines = wrap(context, card.footer, inner - (qrBox ? qrBox + 12 : 0));
    const footerHeight = Math.max(footerLines.length * 16, qrBox);
    if (draw) {
        const textTop = y + (footerHeight - footerLines.length * 16) / 2;
        context.fillStyle = 'rgba(255, 255, 255, 0.9)';
        footerLines.forEach((line, index) => context.fillText(line, PAD, textTop + index * 16));
        if (card.qr) {
            const x = WIDTH - PAD - qrBox;
            roundRect(context, x + 1.25, y + 1.25, qrBox - 2.5, qrBox - 2.5, 10);
            context.fillStyle = '#ffffff';
            context.fill();
            context.lineWidth = 2.5;
            context.strokeStyle = INK;
            context.stroke();
            context.save();
            context.translate(x + 7.5, y + 7.5);
            context.scale(QR_SIZE / card.qr.width, QR_SIZE / card.qr.height);
            if (card.qr.x || card.qr.y) context.translate(-card.qr.x, -card.qr.y);
            for (const path of card.qr.paths) {
                context.fillStyle = path.fill;
                context.fill(new Path2D(path.d));
            }
            context.restore();
        }
    }
    y += footerHeight;

    if (draw) {
        roundRect(context, 1.5, 1.5, WIDTH - 3, height - 3, 20);
        context.lineWidth = 3;
        context.strokeStyle = INK;
        context.stroke();
    }
    return y + PAD;
}

/**
 * Reads the rendered QR SVG's vector paths so the canvas draws them directly via `Path2D`.
 * Avoids `data:image/svg+xml` `<Image>` draws, which can taint the canvas in mobile WebViews
 * and make `toDataURL()` throw `SecurityError`.
 */
function readQrPaths(card: HTMLElement): QrPaths | null {
    if (typeof Path2D === 'undefined') return null;
    const svg = card.querySelector('.sc-qr svg');
    if (!svg) return null;
    const parts = (svg.getAttribute('viewBox') ?? '')
        .trim()
        .split(/[\s,]+/)
        .map(Number);
    if (parts.length !== 4) return null;
    const [x, y, width, height] = parts;
    if (
        x === undefined ||
        y === undefined ||
        width === undefined ||
        height === undefined ||
        !Number.isFinite(x) ||
        !Number.isFinite(y) ||
        !Number.isFinite(width) ||
        !Number.isFinite(height) ||
        width <= 0 ||
        height <= 0
    ) {
        return null;
    }
    const paths = Array.from(svg.querySelectorAll('path'))
        .map((path) => ({ d: path.getAttribute('d') ?? '', fill: path.getAttribute('fill') ?? '' }))
        .filter((path) => path.d && path.fill);
    if (!paths.length) return null;
    return { x, y, width, height, paths };
}

/** Draws the rendered share card within `MAX_EDGE`; null when the browser has no 2D canvas. */
async function renderShareCard(card: HTMLElement) {
    await document.fonts?.ready.catch(() => undefined);
    const data = {
        brand: textOf(card, '.sc-brand'),
        edition: textOf(card, '.demo-pill'),
        headline: textOf(card, '.sc-headline'),
        hatLine: textOf(card, '.sc-hat-line'),
        cells: Array.from(card.querySelectorAll('.sc-cell')).map((cell) => ({
            label: cell.querySelector('.l')?.textContent?.trim() ?? '',
            value: cell.querySelector('.v')?.textContent?.trim() ?? '',
            text: cell.querySelector('.v')?.classList.contains('text') ?? false,
        })),
        footer: textOf(card, '.sc-footer'),
        qr: readQrPaths(card),
        numFont: fontOf(card.querySelector('.sc-cell .v:not(.text)'), 'sans-serif'),
        sansFont: fontOf(card, 'sans-serif'),
    };

    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context) return null;
    const height = layout(context, data, 0, false);
    const scale = Math.min(SCALE, MAX_EDGE / Math.max(WIDTH, height));
    canvas.width = Math.floor(WIDTH * scale);
    canvas.height = Math.floor(height * scale);
    context.scale(scale, scale);
    layout(context, data, height, true);
    return canvas;
}

/** Downloads the card as a PNG; false when it cannot be drawn. */
export async function saveShareCard(card: HTMLElement, fileName: string) {
    const canvas = await renderShareCard(card);
    const blob = canvas ? await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png')) : null;
    if (!blob) return false;
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return true;
}

/** The card as a `data:image/png;base64,` URL, which the host's Compose takes and uploads itself. */
export async function shareCardDataUrl(card: HTMLElement) {
    return (await renderShareCard(card))?.toDataURL('image/png') ?? null;
}
