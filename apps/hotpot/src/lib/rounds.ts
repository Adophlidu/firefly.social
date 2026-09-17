/** Planned draw rounds when winners for that round are not published yet (FW-8193). */
export const ROUND_SCHEDULE = [
    { roundNo: 1, unlockLabel: 'Sept 30', voucherCount: 130 },
    { roundNo: 2, unlockLabel: 'Oct 2', voucherCount: 130 },
    { roundNo: 3, unlockLabel: 'Oct 5', voucherCount: 130 },
] as const;

export function getRoundSchedule(roundNo: number) {
    return (
        ROUND_SCHEDULE.find((round) => round.roundNo === roundNo) ?? {
            roundNo,
            unlockLabel: `Round ${roundNo}`,
            voucherCount: 130,
        }
    );
}
