import { t } from '@lingui/core/macro';

/**
 * Translates the live game period Polymarket sends as English text ("End Q3", "Halftime").
 * Unknown values, and short codes that read the same in every locale ("Q3", "OT"), pass through.
 */
export function formatSportPeriod(period: string | undefined): string | undefined {
    if (!period) return period;
    const value = period.trim();

    const endOf = /^End (Q|P)(\d)$/i.exec(value);
    if (endOf) {
        const segment = `${endOf[1].toUpperCase()}${endOf[2]}`;
        return t`End of ${segment}`;
    }

    switch (value.toLowerCase()) {
        case 'ht':
        case 'halftime':
        case 'half time':
            return t`Halftime`;
        case '1h':
        case '1st half':
        case 'first half':
            return t`1st Half`;
        case '2h':
        case '2nd half':
        case 'second half':
            return t`2nd Half`;
        case 'penalty shootout':
            return t`Penalty shootout`;
        default:
            return value;
    }
}
