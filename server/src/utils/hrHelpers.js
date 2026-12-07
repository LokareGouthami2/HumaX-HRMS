const IST_TIMEZONE = 'Asia/Kolkata';

function getISTDateParts(date = new Date()) {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: IST_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  });
  const parts = formatter.formatToParts(date);
  const map = {};
  for (const p of parts) {
    map[p.type] = p.value;
  }
  const hour = map.hour === '24' ? '00' : map.hour;
  return {
    dateStr: `${map.year}-${map.month}-${map.day}`,
    timeStr: `${hour}:${map.minute}:${map.second}`,
    year: Number(map.year),
    month: Number(map.month),
    day: Number(map.day),
    hour: Number(hour),
    minute: Number(map.minute)
  };
}

function addDays(dateStr, days) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

function addMonths(dateStr, months) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1 + months, d));
  return dt.toISOString().slice(0, 10);
}

function getDayOfWeek(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay(); // 0=Sun, 6=Sat
}

function isWeekend(dateStr) {
  const dow = getDayOfWeek(dateStr);
  return dow === 0 || dow === 6;
}

function countWorkingDaysInMonth(year, month, holidaySet = new Set()) {
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  let workingDays = 0;
  for (let day = 1; day <= daysInMonth; day++) {
    const ds = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    if (!isWeekend(ds) && !holidaySet.has(ds)) {
      workingDays++;
    }
  }
  return workingDays;
}

function calculateWorkingDaysBetween(startDate, endDate, holidaySet = new Set()) {
  if (endDate < startDate) return 0;
  let count = 0;
  let cur = startDate;
  while (cur <= endDate) {
    if (!isWeekend(cur) && !holidaySet.has(cur)) {
      count++;
    }
    cur = addDays(cur, 1);
  }
  return count;
}

function calculateHoursWorked(checkInStr, checkOutStr) {
  if (!checkInStr || !checkOutStr) return 0;
  const [h1, m1, s1 = 0] = checkInStr.split(':').map(Number);
  const [h2, m2, s2 = 0] = checkOutStr.split(':').map(Number);
  const startSec = h1 * 3600 + m1 * 60 + s1;
  const endSec = h2 * 3600 + m2 * 60 + s2;
  if (endSec <= startSec) return 0;
  const rawHours = (endSec - startSec) / 3600;
  // Deduct 1 hour lunch break if shift spans > 5 hours
  const netHours = rawHours > 5 ? rawHours - 1 : rawHours;
  return Math.round(Math.max(0, netHours) * 100) / 100;
}

function calculateSalaryBreakdown(monthlyGross) {
  const gross = Math.round(Number(monthlyGross) || 0);
  const basicSalary = Math.round(gross * 0.50);
  const hra = Math.round(gross * 0.20);
  const specialAllowance = Math.round(gross * 0.25);
  const otherAllowance = gross - basicSalary - hra - specialAllowance;
  const illustrativeDeduction = Math.round(gross * 0.05);
  return {
    monthlyGross: gross,
    annualGross: gross * 12,
    basicSalary,
    hra,
    specialAllowance,
    otherAllowance,
    illustrativeDeduction
  };
}

function calculateMonthlyPayroll(monthlyGross, workingDays, unpaidLeaveDays = 0) {
  const breakdown = calculateSalaryBreakdown(monthlyGross);
  const safeWorkingDays = Math.max(1, workingDays);
  const unpaidDeduction = unpaidLeaveDays > 0
    ? Math.round((breakdown.monthlyGross / safeWorkingDays) * unpaidLeaveDays)
    : 0;
  const totalDeductions = breakdown.illustrativeDeduction + unpaidDeduction;
  const netSalary = Math.max(0, breakdown.monthlyGross - totalDeductions);
  return {
    ...breakdown,
    workingDays: safeWorkingDays,
    unpaidLeaveDays,
    unpaidLeaveDeduction: unpaidDeduction,
    totalDeductions,
    netSalary
  };
}

function computeRuleBasedSkillMatch(jobSkills, candidateSkills) {
  const reqList = (Array.isArray(jobSkills) ? jobSkills : []).map((s) => s.trim().toLowerCase());
  const candList = (Array.isArray(candidateSkills) ? candidateSkills : []).map((s) => s.trim().toLowerCase());
  if (reqList.length === 0) return { score: 0, matched: [] };
  const matched = [];
  for (const reqSkill of reqList) {
    const found = candList.some((c) => c === reqSkill || c.includes(reqSkill) || reqSkill.includes(c));
    if (found) matched.push(reqSkill);
  }
  const score = Math.round((matched.length / reqList.length) * 100);
  return { score, matched };
}

module.exports = {
  IST_TIMEZONE,
  getISTDateParts,
  addDays,
  addMonths,
  getDayOfWeek,
  isWeekend,
  countWorkingDaysInMonth,
  calculateWorkingDaysBetween,
  calculateHoursWorked,
  calculateSalaryBreakdown,
  calculateMonthlyPayroll,
  computeRuleBasedSkillMatch
};
