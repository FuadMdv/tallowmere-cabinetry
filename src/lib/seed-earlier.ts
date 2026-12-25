import type { MonthTotals } from "./sales-months";

// Made-up sales from before this program, which started on January 12, 2026. Answers to older quotes
// still came in until the end of February, so the first two months of 2026 are here as well.

const month = (name: string, quoted: number, ordered: number, lost: number): MonthTotals => ({ month: name, quoted, ordered, lost });

export const EARLIER_MONTHS: MonthTotals[] = [
  month("2025-01", 186_240, 97_310, 104_650),
  month("2025-02", 231_580, 84_720, 92_180),
  month("2025-03", 312_900, 118_460, 141_390),
  month("2025-04", 287_450, 142_080, 167_240),
  month("2025-05", 268_300, 126_930, 173_510),
  month("2025-06", 243_760, 131_640, 118_270),
  month("2025-07", 118_420, 94_150, 126_830),
  month("2025-08", 139_870, 61_290, 72_460),
  month("2025-09", 352_600, 73_840, 88_920),
  month("2025-10", 318_250, 137_560, 182_340),
  month("2025-11", 246_900, 151_270, 159_080),
  month("2025-12", 171_330, 128_450, 134_710),
  month("2026-01", 118_460, 141_720, 87_350),
  month("2026-02", 0, 122_860, 38_940),
];
