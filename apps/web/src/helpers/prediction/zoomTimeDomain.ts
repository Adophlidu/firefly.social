export type TimeDomain = [number, number];

const maxZoomFactor = 100;

export function zoomTimeDomain(
    domain: TimeDomain,
    fullDomain: TimeDomain,
    anchorRatio: number,
    deltaPixels: number,
): TimeDomain {
    const fullSpan = fullDomain[1] - fullDomain[0];
    if (fullSpan <= 0 || deltaPixels === 0) return domain;

    const span = domain[1] - domain[0];
    const nextSpan = Math.min(fullSpan, Math.max(fullSpan / maxZoomFactor, span * Math.exp(deltaPixels * 0.002)));
    const anchor = domain[0] + span * anchorRatio;
    const start = Math.max(fullDomain[0], Math.min(anchor - nextSpan * anchorRatio, fullDomain[1] - nextSpan));
    return [start, start + nextSpan];
}
