// Spain's national holidays by year, as "YYYY-MM-DD". They are not a fixed rule: the BOE publishes them every
// year (Good Friday moves with Easter, and there is no fixed rule for a national holiday that falls on a
// Sunday: some are in the list and some are not), so there is one list per year, and each one copies the annex
// of its year without applying any rule of its own. Only the common national ones: the regional and local
// holidays stay out, and so does Maundy Thursday, which is not a holiday in every community.
// Sources: Resolución de 15 de octubre de 2024 (BOE-A-2024-21316) for 2025, Resolución de 17 de octubre de 2025
// (BOE-A-2025-21667) for 2026, which is also the list of issue #8, and Resolución de 8 de octubre de 2026
// (BOE-A-2026-21254) for 2027
const NATIONAL_HOLIDAYS_BY_YEAR: Record<number, string[]> = {
  2025: ['2025-01-01', '2025-01-06', '2025-04-18', '2025-05-01', '2025-08-15', '2025-11-01', '2025-12-06', '2025-12-08', '2025-12-25'],
  2026: ['2026-01-01', '2026-01-06', '2026-04-03', '2026-05-01', '2026-08-15', '2026-10-12', '2026-11-01', '2026-12-08', '2026-12-25'],
  2027: ['2027-01-01', '2027-01-06', '2027-03-26', '2027-05-01', '2027-10-12', '2027-11-01', '2027-12-06', '2027-12-08', '2027-12-25'],
};

// undefined when there is no list for that year yet: it is not the same as a year without holidays
export const getHolidays = (year: number): string[] | undefined => {
  const holidays = NATIONAL_HOLIDAYS_BY_YEAR[year];
  return holidays ? [...holidays] : undefined;
};
