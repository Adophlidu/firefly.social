import { parseJson } from '@dimensiondev/utils/parseJson';
import { bytesToHex, isAddress, isAddressEqual, recoverMessageAddress } from 'viem';

/** The `accountAssociation` block of a mini app manifest: a JSON Farcaster Signature (FIP-11). */
export interface FrameAccountAssociation {
    header: string;
    payload: string;
    signature: string;
}

interface JfsHeader {
    fid: number;
    type: string;
    key: string;
}

interface JfsPayload {
    domain: string;
}

function decodeBase64Url(input: string): Uint8Array {
    const base64 = input.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    return Uint8Array.from(atob(padded), (char) => char.charCodeAt(0));
}

function decodeJson<T>(input: string): T | undefined {
    return parseJson<T>(new TextDecoder().decode(decodeBase64Url(input)));
}

/**
 * Verifies the manifest's account association and returns the author's fid, or
 * null when anything does not check out. The manifest is fetched from the mini
 * app's domain, so on its own it only proves that the site claims a fid; the
 * signature over `header.payload` must recover to the fid's custody address and
 * the signed domain must be the one the manifest came from.
 */
export async function verifyFrameAccountAssociation(
    association: FrameAccountAssociation,
    expectedDomain: string,
    resolveCustodyAddress: (fid: string) => Promise<string>,
): Promise<number | null> {
    try {
        const header = decodeJson<JfsHeader>(association.header);
        const payload = decodeJson<JfsPayload>(association.payload);
        if (!header || !payload) return null;
        if (header.type !== 'custody' || !Number.isInteger(header.fid) || header.fid <= 0) return null;
        if (typeof header.key !== 'string' || !isAddress(header.key)) return null;
        if (typeof payload.domain !== 'string' || payload.domain.toLowerCase() !== expectedDomain.toLowerCase()) {
            return null;
        }

        const signature = decodeBase64Url(association.signature);
        if (signature.length !== 65) return null;

        const signer = await recoverMessageAddress({
            message: `${association.header}.${association.payload}`,
            signature: bytesToHex(signature),
        });
        if (!isAddressEqual(signer, header.key)) return null;

        const custody = await resolveCustodyAddress(`${header.fid}`);
        if (!isAddress(custody) || !isAddressEqual(signer, custody)) return null;

        return header.fid;
    } catch {
        return null;
    }
}
