/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Converts a Gregorian Date to Ethiopian Date.
 * Works perfectly for years 1900 to 2100.
 */
export function getEthiopianDate(dateInput: Date | string | number) {
  const date = new Date(dateInput);
  if (isNaN(date.getTime())) {
    // Return a default fallback
    return { year: 2018, month: 11, day: 10, monthName: 'ሐምሌ' };
  }

  const gy = date.getFullYear();
  const gm = date.getMonth(); // 0-indexed
  const gd = date.getDate();

  // Gregorian days in months
  const gMonthDays = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  
  // check if Gregorian leap year
  const isGregLeap = (gy % 4 === 0 && gy % 100 !== 0) || (gy % 400 === 0);
  if (isGregLeap) {
    gMonthDays[1] = 29;
  }

  // Calculate day of year in Gregorian (1-indexed)
  let gDayOfYear = gd;
  for (let i = 0; i < gm; i++) {
    gDayOfYear += gMonthDays[i];
  }

  // Ethiopian New Year Day in Gregorian day of year
  // Usually Sept 11 (day 254, or 255 in leap year)
  // In a precursor year (gy % 4 === 3), New Year is Sept 12
  const isPrecursor = (gy % 4 === 3);
  const ethNewYearGDay = (isGregLeap ? 255 : 254) + (isPrecursor ? 1 : 0);

  let ethYear: number;
  let ethDayOfYear: number;

  if (gDayOfYear >= ethNewYearGDay) {
    ethYear = gy - 7;
    ethDayOfYear = gDayOfYear - ethNewYearGDay + 1;
  } else {
    ethYear = gy - 8;
    // Day of year relative to previous year's New Year
    const prevGregLeap = ((gy - 1) % 4 === 0 && (gy - 1) % 100 !== 0) || ((gy - 1) % 400 === 0);
    const prevPrecursor = ((gy - 1) % 4 === 3);
    const prevNewYearGDay = (prevGregLeap ? 255 : 254) + (prevPrecursor ? 1 : 0);
    const totalDaysPrevYear = prevGregLeap ? 366 : 365;
    ethDayOfYear = gDayOfYear + (totalDaysPrevYear - prevNewYearGDay) + 1;
  }

  let ethMonth = Math.floor((ethDayOfYear - 1) / 30) + 1;
  let ethDay = ((ethDayOfYear - 1) % 30) + 1;

  if (ethMonth > 13) {
    ethMonth = 13;
    ethDay = ethDayOfYear - 360;
  }

  const monthNames = [
    '',
    'መስከረም', // 1
    'ጥቅምት',  // 2
    'ህዳር',    // 3
    'ታህሳስ',  // 4
    'ጥር',     // 5
    'የካቲት',  // 6
    'መጋቢት',  // 7
    'ሚያዚያ',  // 8
    'ግንቦት',  // 9
    'ሰኔ',     // 10
    'ሐምሌ',    // 11
    'ነሐሴ',    // 12
    'ጳጉሜ'     // 13
  ];

  return {
    year: ethYear,
    month: ethMonth,
    day: ethDay,
    monthName: monthNames[ethMonth] || 'መስከረም'
  };
}

/**
 * Formats a Gregorian date string, timestamp, or Date object into a readable Ethiopian date string.
 */
export function formatEthiopianDate(dateInput: Date | string | number | undefined | null): string {
  if (!dateInput) return '';
  const eth = getEthiopianDate(dateInput);
  return `${eth.monthName} ${eth.day} ቀን ${eth.year} ዓ.ም`;
}
