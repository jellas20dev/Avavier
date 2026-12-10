import { FESTIVALS, MONTH_CLIMATE } from './seasons.js';

// ============================================================
//  CALENDAR — lunar: every month is one moon (new moon on the 1st,
//  full moon on the 15th). 13 months x 28 days = 364 days, exactly
//  4 weeks a month, so every month starts on a Moonday.
// ============================================================
export const CALENDAR = {
  startYear: 21,
  months: ['Seedmoon', 'Rainmoon', 'Bloommoon', 'Highmoon', 'Sunmoon', 'Haymoon', 'Harvestmoon',
           'Fallmoon', 'Mistmoon', 'Frostmoon', 'Wolfmoon', 'Longnight', 'Thawmoon'],
  weekdays: ['Moonday', 'Tidesday', 'Windsday', 'Thornsday', 'Fireday', 'Starday', 'Lightsday'],
  restDay: 6,          // Lightsday: chapel in the morning, no market, no work
  daysPerMonth: 28,
  midsummer: [3, 15],  // Highmoon 15th: the midsummer full moon (Granny Agna's story...)
};

export function calendarInfo(dayIndex) {
  const C = CALENDAR, perYear = C.months.length * C.daysPerMonth;
  const year = C.startYear + Math.floor(dayIndex / perYear), doy = dayIndex % perYear;
  const month = Math.floor(doy / C.daysPerMonth), day = doy % C.daysPerMonth + 1, weekday = doy % 7;
  const phase = (day - 1) / C.daysPerMonth; // 0 = new moon, 0.5 = full moon
  const phaseName = day === 1 ? 'New Moon' : day < 8 ? 'Waxing Crescent' : day === 8 ? 'First Quarter'
    : day < 15 ? 'Waxing Gibbous' : day === 15 ? 'Full Moon' : day < 22 ? 'Waning Gibbous'
    : day === 22 ? 'Last Quarter' : 'Waning Crescent';
  return {
    year, month, monthName: C.months[month], day, weekday, weekdayName: C.weekdays[weekday],
    restDay: weekday === C.restDay, phase, phaseName,
    fullMoon: day >= 14 && day <= 16, newMoon: day >= 27 || day <= 2,
    midsummer: month === C.midsummer[0] && day === C.midsummer[1],
    season: MONTH_CLIMATE[month][0],
    festival: FESTIVALS.find(f => f.month === month && f.day === day) ?? null,
  };
}
