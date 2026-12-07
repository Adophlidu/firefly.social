/**
 * A complete `.eth` name, Basenames and other subnames included. Loose on purpose:
 * the ENS worker does the real normalization and rejects invalid names.
 */
export function isEnsName(value?: string): value is string {
    return !!value && /^[^\s/]+\.eth$/i.test(value);
}
