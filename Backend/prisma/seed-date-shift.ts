import { SemesterStatus } from '../src/generated/prisma/client';

/**
 * Reference date around which all static seed fixtures were originally authored.
 * Shifting seed dates by (todayUTC - SEED_REFERENCE_DATE) keeps semesters,
 * deadlines, interviews, offers, and active placements current on any run date.
 */
export const SEED_REFERENCE_DATE = new Date('2026-11-10T00:00:00.000Z');
export const DAY_MS = 24 * 60 * 60 * 1000;

export function computeSeedDeltaDays(now = new Date()): number {
  const utcToday = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate(),
  );
  return Math.round((utcToday - SEED_REFERENCE_DATE.getTime()) / DAY_MS);
}

export function shiftSeedDate(date: Date, deltaDays: number): Date {
  return new Date(date.getTime() + deltaDays * DAY_MS);
}

export function shiftOptionalSeedDate(
  date: Date | null | undefined,
  deltaDays: number,
): Date | null {
  return date ? shiftSeedDate(date, deltaDays) : null;
}

export interface SemesterSeedItem {
  name: string;
  startDate: Date;
  endDate: Date;
  status: SemesterStatus;
}

export function buildSemestersSeedData(deltaDays: number): SemesterSeedItem[] {
  return [
    {
      name: 'Học kỳ 1 (2025 - 2026) - Kỳ Thu',
      startDate: shiftSeedDate(new Date('2025-09-01T00:00:00.000Z'), deltaDays),
      endDate: shiftSeedDate(new Date('2025-12-31T23:59:59.000Z'), deltaDays),
      status: SemesterStatus.COMPLETED,
    },
    {
      name: 'Học kỳ 2 (2025 - 2026) - Kỳ Xuân',
      startDate: shiftSeedDate(new Date('2026-01-01T00:00:00.000Z'), deltaDays),
      endDate: shiftSeedDate(new Date('2026-04-30T23:59:59.000Z'), deltaDays),
      status: SemesterStatus.COMPLETED,
    },
    {
      name: 'Học kỳ Hè (2025 - 2026)',
      startDate: shiftSeedDate(new Date('2026-05-01T00:00:00.000Z'), deltaDays),
      endDate: shiftSeedDate(new Date('2026-08-31T23:59:59.000Z'), deltaDays),
      status: SemesterStatus.COMPLETED,
    },
    {
      name: 'Học kỳ 1 (2026 - 2027) - Kỳ Thu [Hiện tại]',
      startDate: shiftSeedDate(new Date('2026-09-01T00:00:00.000Z'), deltaDays),
      endDate: shiftSeedDate(new Date('2026-12-31T23:59:59.000Z'), deltaDays),
      status: SemesterStatus.MONITORING,
    },
    {
      name: 'Học kỳ 2 (2026 - 2027) - Kỳ Xuân [Đang tuyển dụng]',
      startDate: shiftSeedDate(new Date('2026-12-01T00:00:00.000Z'), deltaDays),
      endDate: shiftSeedDate(new Date('2027-03-31T23:59:59.000Z'), deltaDays),
      status: SemesterStatus.RECRUITING,
    },
    {
      name: 'Học kỳ Hè (2026 - 2027) [Sắp diễn ra]',
      startDate: shiftSeedDate(new Date('2027-04-01T00:00:00.000Z'), deltaDays),
      endDate: shiftSeedDate(new Date('2027-07-31T23:59:59.000Z'), deltaDays),
      status: SemesterStatus.UPCOMING,
    },
  ];
}
