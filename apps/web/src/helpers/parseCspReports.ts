/**
 * Turns a CSP violation report body into compact, user-data-free summaries.
 *
 * Browsers deliver violations in two shapes:
 * - `report-uri`: `application/csp-report`, one `{ "csp-report": { "blocked-uri": ... } }` object
 * - `report-to`: `application/reports+json`, an array of `{ type: "csp-violation", body: { blockedURL: ... } }`
 *
 * Only the fields needed to locate the violating resource are kept. URLs are reduced to
 * origin + path so query strings (e.g. `?sid=`) never reach the logs.
 */

const CSP_REPORT_CONTENT_TYPES = ['application/csp-report', 'application/reports+json'] as const;

const MAX_REPORTS = 10;
const MAX_FIELD_LENGTH = 512;
const MAX_SAMPLE_LENGTH = 40;

export interface CspViolationSummary {
    documentUrl?: string;
    effectiveDirective?: string;
    blockedUrl?: string;
    sourceFile?: string;
    lineNumber?: number;
    columnNumber?: number;
    disposition?: string;
    sample?: string;
}

type RawReport = Record<string, unknown>;

function isRecord(value: unknown): value is RawReport {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function pickString(raw: RawReport, keys: string[], maxLength = MAX_FIELD_LENGTH): string | undefined {
    for (const key of keys) {
        const value = raw[key];
        if (typeof value === 'string' && value) return value.slice(0, maxLength);
    }

    return undefined;
}

function pickNumber(raw: RawReport, keys: string[]): number | undefined {
    for (const key of keys) {
        const value = raw[key];
        if (typeof value === 'number' && Number.isFinite(value)) return value;
    }

    return undefined;
}

/** Keeps origin + path; drops query and hash. Non-URL values (`inline`, `eval`, `data`) pass through. */
function stripUrl(value: string | undefined): string | undefined {
    if (!value) return undefined;

    try {
        const url = new URL(value);
        return `${url.origin}${url.pathname}`.slice(0, MAX_FIELD_LENGTH);
    } catch {
        return value;
    }
}

function summarize(raw: RawReport): CspViolationSummary {
    return {
        documentUrl: stripUrl(pickString(raw, ['documentURL', 'document-uri'])),
        effectiveDirective: pickString(raw, ['effectiveDirective', 'effective-directive', 'violated-directive']),
        blockedUrl: stripUrl(pickString(raw, ['blockedURL', 'blocked-uri'])),
        sourceFile: stripUrl(pickString(raw, ['sourceFile', 'source-file'])),
        lineNumber: pickNumber(raw, ['lineNumber', 'line-number']),
        columnNumber: pickNumber(raw, ['columnNumber', 'column-number']),
        disposition: pickString(raw, ['disposition']),
        sample: pickString(raw, ['sample', 'script-sample'], MAX_SAMPLE_LENGTH),
    };
}

export function isCspReportContentType(contentType: string | null): boolean {
    if (!contentType) return false;
    const mediaType = contentType.split(';')[0].trim().toLowerCase();
    return (CSP_REPORT_CONTENT_TYPES as readonly string[]).includes(mediaType);
}

/**
 * Parses a report body. Returns an empty list for malformed input so the beacon endpoint can
 * always answer 204 without surfacing garbage to the logs.
 */
export function parseCspReports(text: string): CspViolationSummary[] {
    let parsed: unknown;
    try {
        parsed = JSON.parse(text);
    } catch {
        return [];
    }

    // report-uri (legacy): a single wrapped object
    if (isRecord(parsed) && isRecord(parsed['csp-report'])) {
        return [summarize(parsed['csp-report'])];
    }

    // report-to (Reporting API): an array of typed reports
    if (Array.isArray(parsed)) {
        return parsed
            .filter((report): report is RawReport => isRecord(report) && report.type === 'csp-violation')
            .slice(0, MAX_REPORTS)
            .map((report) => (isRecord(report.body) ? summarize(report.body) : {}));
    }

    return [];
}
