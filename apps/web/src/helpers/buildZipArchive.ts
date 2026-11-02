/* eslint-disable no-plusplus -- CRC-32 and ZIP binary packing use index math. */
/* eslint-disable no-bitwise -- CRC-32 and little-endian ZIP fields need bit ops. */

/** CRC-32 (ISO 3309 / ZIP) lookup; built once for STORED zip writers. */
const CRC_TABLE = (() => {
    const table = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
        let c = i;
        for (let k = 0; k < 8; k++) {
            c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
        }

        table[i] = c >>> 0;
    }

    return table;
})();

function crc32(data: Uint8Array): number {
    let c = 0xffffffff;
    for (const byte of data) {
        c = CRC_TABLE[(c ^ byte) & 0xff]! ^ (c >>> 8);
    }

    return (c ^ 0xffffffff) >>> 0;
}

function writeUint16LE(view: DataView, offset: number, value: number) {
    view.setUint16(offset, value, true);
}

function writeUint32LE(view: DataView, offset: number, value: number) {
    view.setUint32(offset, value, true);
}

export interface ZipArchiveEntry {
    readonly path: string;
    readonly content: Uint8Array;
}

/**
 * Builds an uncompressed (STORED) zip. Enough for small text exports; no
 * Deflate dependency.
 */
export function buildZipArchive(entries: readonly ZipArchiveEntry[]): Uint8Array {
    const encoder = new TextEncoder();
    const locals: Uint8Array[] = [];
    const centrals: Uint8Array[] = [];
    let offset = 0;

    for (const entry of entries) {
        const nameBytes = encoder.encode(entry.path);
        const data = entry.content;
        const checksum = crc32(data);
        const size = data.byteLength;

        const local = new Uint8Array(30 + nameBytes.length + size);
        const localView = new DataView(local.buffer);
        writeUint32LE(localView, 0, 0x04034b50);
        writeUint16LE(localView, 4, 20);
        writeUint16LE(localView, 6, 0);
        writeUint16LE(localView, 8, 0); // STORED
        writeUint16LE(localView, 10, 0);
        writeUint16LE(localView, 12, 0);
        writeUint32LE(localView, 14, checksum);
        writeUint32LE(localView, 18, size);
        writeUint32LE(localView, 22, size);
        writeUint16LE(localView, 26, nameBytes.length);
        writeUint16LE(localView, 28, 0);
        local.set(nameBytes, 30);
        local.set(data, 30 + nameBytes.length);
        locals.push(local);

        const central = new Uint8Array(46 + nameBytes.length);
        const centralView = new DataView(central.buffer);
        writeUint32LE(centralView, 0, 0x02014b50);
        writeUint16LE(centralView, 4, 20);
        writeUint16LE(centralView, 6, 20);
        writeUint16LE(centralView, 8, 0);
        writeUint16LE(centralView, 10, 0);
        writeUint16LE(centralView, 12, 0);
        writeUint16LE(centralView, 14, 0);
        writeUint32LE(centralView, 16, checksum);
        writeUint32LE(centralView, 20, size);
        writeUint32LE(centralView, 24, size);
        writeUint16LE(centralView, 28, nameBytes.length);
        writeUint16LE(centralView, 30, 0);
        writeUint16LE(centralView, 32, 0);
        writeUint16LE(centralView, 34, 0);
        writeUint16LE(centralView, 36, 0);
        writeUint32LE(centralView, 38, 0);
        writeUint32LE(centralView, 42, offset);
        central.set(nameBytes, 46);
        centrals.push(central);

        offset += local.length;
    }

    const centralSize = centrals.reduce((sum, part) => sum + part.length, 0);
    const end = new Uint8Array(22);
    const endView = new DataView(end.buffer);
    writeUint32LE(endView, 0, 0x06054b50);
    writeUint16LE(endView, 4, 0);
    writeUint16LE(endView, 6, 0);
    writeUint16LE(endView, 8, entries.length);
    writeUint16LE(endView, 10, entries.length);
    writeUint32LE(endView, 12, centralSize);
    writeUint32LE(endView, 16, offset);
    writeUint16LE(endView, 20, 0);

    const total = offset + centralSize + end.length;
    const out = new Uint8Array(total);
    let cursor = 0;
    for (const part of locals) {
        out.set(part, cursor);
        cursor += part.length;
    }

    for (const part of centrals) {
        out.set(part, cursor);
        cursor += part.length;
    }

    out.set(end, cursor);
    return out;
}
