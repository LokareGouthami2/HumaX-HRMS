require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const {
  DEPARTMENTS,
  MASTER_EMPLOYEES,
  CITIES,
  AVATAR_COLORS,
  SKILLS_BY_DEPT,
  DESIGNATION_SKILLS,
  JOB_OPENINGS,
  CANDIDATES_BY_JOB,
  ANNOUNCEMENTS,
  HOLIDAYS
} = require('./seedData');
const {
  getISTDateParts,
  addDays,
  addMonths,
  isWeekend,
  countWorkingDaysInMonth,
  calculateWorkingDaysBetween,
  calculateHoursWorked,
  calculateSalaryBreakdown,
  calculateMonthlyPayroll,
  computeRuleBasedSkillMatch
} = require('../src/utils/hrHelpers');

const prisma = new PrismaClient();

function deterministicInt(seedStr, min, max) {
  let hash = 0;
  for (let i = 0; i < seedStr.length; i++) {
    hash = (hash * 31 + seedStr.charCodeAt(i)) >>> 0;
  }
  return min + (hash % (max - min + 1));
}

function getRoleForEmployee(code, deptCode) {
  if (code === 'NX001') return 'SUPER_ADMIN';
  if (code === 'NX004') return 'HR_MANAGER';
  if (['NX006', 'NX011', 'NX012', 'NX016'].includes(code)) return 'DEPARTMENT_MANAGER';
  if (code === 'NX002' || code === 'NX003') return 'SUPER_ADMIN';
  if (deptCode === 'HR') return 'HR_MANAGER';
  return 'EMPLOYEE';
}

async function seedDatabase() {
  console.log('Starting HumaX HRMS deterministic database seed...');
  const { dateStr: todayStr, year: currentYear, month: currentMonth } = getISTDateParts(new Date());

  // Safe clean reset for local demo environment
  await prisma.$transaction([
    prisma.auditLog.deleteMany(),
    prisma.notification.deleteMany(),
    prisma.ticketComment.deleteMany(),
    prisma.supportTicket.deleteMany(),
    prisma.offboardingRequest.deleteMany(),
    prisma.asset.deleteMany(),
    prisma.performanceReview.deleteMany(),
    prisma.goal.deleteMany(),
    prisma.payroll.deleteMany(),
    prisma.salaryStructure.deleteMany(),
    prisma.onboardingTask.deleteMany(),
    prisma.interview.deleteMany(),
    prisma.application.deleteMany(),
    prisma.candidate.deleteMany(),
    prisma.jobOpening.deleteMany(),
    prisma.leaveRequest.deleteMany(),
    prisma.leaveBalance.deleteMany(),
    prisma.leavePolicy.deleteMany(),
    prisma.attendance.deleteMany(),
    prisma.announcement.deleteMany(),
    prisma.holiday.deleteMany(),
    prisma.user.deleteMany(),
    prisma.employee.deleteMany(),
    prisma.department.deleteMany(),
    prisma.organizationSettings.deleteMany(),
    prisma.organization.deleteMany()
  ]);

  // 1. Organization & Settings
  const org = await prisma.organization.create({
    data: {
      name: 'Nexora Digital Technologies Pvt. Ltd.',
      shortName: 'Nexora',
      tagline: 'Empowering People. Simplifying Work.',
      industry: 'Software Development, Artificial Intelligence, SaaS Products and Technology Consulting',
      established: '2023-03-15',
      headquarters: 'Bengaluru, Karnataka, India',
      officeAddress: 'Nexora Innovation Campus, Bengaluru (Fictional Demonstration Address)',
      website: 'nexora.example',
      email: 'contact@nexora.example',
      hrEmail: 'hr@nexora.example',
      mission: 'Help growing businesses improve productivity through intelligent software and digital transformation.',
      vision: 'Become a trusted technology partner through affordable, innovative and reliable business solutions.',
      values: JSON.stringify(['Innovation', 'Integrity', 'Accountability', 'Collaboration', 'Continuous learning', 'Customer satisfaction']),
      isDemoData: true
    }
  });

  await prisma.organizationSettings.create({
    data: {
      organizationId: org.id,
      logoInitials: 'HX',
      primaryColor: '#6366F1',
      secondaryColor: '#8B5CF6',
      currency: 'INR',
      timezone: 'Asia/Kolkata',
      workingDays: 'Mon,Tue,Wed,Thu,Fri',
      workStartTime: '09:00',
      workEndTime: '18:00',
      lunchStartTime: '13:00',
      lunchEndTime: '14:00',
      dailyWorkingHours: 8.0,
      gracePeriodMinutes: 15,
      financialYearStart: 'April',
      payrollCycle: 'Monthly',
      probationMonths: 3,
      noticePeriodDays: 30,
      designations: JSON.stringify([...new Set(MASTER_EMPLOYEES.map((e) => e[3]))]),
      salaryComponents: JSON.stringify({
        basicPercent: 50,
        hraPercent: 20,
        specialAllowancePercent: 25,
        otherAllowancePercent: 5,
        illustrativeDeductionPercent: 5
      }),
      defaultTheme: 'dark'
    }
  });

  // 2. Departments
  const deptMap = {};
  for (const d of DEPARTMENTS) {
    const created = await prisma.department.create({
      data: {
        organizationId: org.id,
        code: d.code,
        name: d.name,
        description: d.description,
        headCode: d.headCode
      }
    });
    deptMap[d.code] = created;
  }

  // 3. Holidays
  const holidaySet = new Set();
  for (const h of HOLIDAYS) {
    await prisma.holiday.create({ data: h });
    holidaySet.add(h.date);
  }

  // 4. Leave Policies
  const leavePolicies = [
    { leaveType: 'Casual Leave', annualDays: 12, isPaid: true, description: 'Fictional policy: 12 paid casual leave days per calendar year.' },
    { leaveType: 'Sick Leave', annualDays: 10, isPaid: true, description: 'Fictional policy: 10 paid medical/sick leave days per year.' },
    { leaveType: 'Earned Leave', annualDays: 15, isPaid: true, description: 'Fictional policy: 15 paid earned/privilege leave days per year.' },
    { leaveType: 'Unpaid Leave', annualDays: 30, isPaid: false, description: 'Fictional policy: Unpaid leave approved by manager and HR.' },
    { leaveType: 'Compensatory Leave', annualDays: 5, isPaid: true, description: 'Fictional policy: Credited for approved weekend/holiday support.' }
  ];
  for (const lp of leavePolicies) {
    await prisma.leavePolicy.create({ data: lp });
  }

  // 5. Create all 48 Employees first (without managerId, then link managers)
  const demoPasswordHash = await bcrypt.hash('Nexora@2026', 10);
  const employeeByCode = {};
  const userByCode = {};

  for (let i = 0; i < MASTER_EMPLOYEES.length; i++) {
    const [code, fullName, deptCode, designation, grossSalary, _managerCode, joiningDate, workMode] = MASTER_EMPLOYEES[i];
    const [firstName, ...rest] = fullName.split(' ');
    const lastName = rest.join(' ');
    const email = `${firstName.toLowerCase()}.${lastName.toLowerCase().replace(/\s+/g, '')}@nexora.example`;
    const initials = `${firstName[0]}${lastName[0] || ''}`.toUpperCase();
    const birthYear = deterministicInt(code + 'dob', 1988, 2003);
    const birthMonth = String(deterministicInt(code + 'm', 1, 12)).padStart(2, '0');
    const birthDay = String(deterministicInt(code + 'd', 1, 28)).padStart(2, '0');
    // Ensure a couple upcoming birthdays near currentMonth/currentDay for CEO dashboard demo
    const dob = i === 6 ? `${birthYear}-${String(currentMonth).padStart(2, '0')}-${String(Math.min(28, Number(todayStr.slice(8, 10)) + 3)).padStart(2, '0')}`
      : i === 12 ? `${birthYear}-${String(currentMonth).padStart(2, '0')}-${String(Math.min(28, Number(todayStr.slice(8, 10)) + 7)).padStart(2, '0')}`
      : `${birthYear}-${birthMonth}-${birthDay}`;

    const probationEndDate = addMonths(joiningDate, 3);
    const isProbation = probationEndDate > todayStr;
    const employmentType = code === 'NX033' ? 'Internship' : 'Full-Time';
    const skills = DESIGNATION_SKILLS[designation] || SKILLS_BY_DEPT[deptCode] || ['Collaboration', 'Documentation'];
    const city = workMode === 'Office' ? 'Bengaluru' : CITIES[i % CITIES.length];
    const yearsExp = Math.max(0.5, ((new Date(todayStr) - new Date(joiningDate)) / (1000 * 60 * 60 * 24 * 365))).toFixed(1);

    const emp = await prisma.employee.create({
      data: {
        employeeCode: code,
        firstName,
        lastName,
        fullName,
        email,
        avatarInitials: initials,
        avatarColor: AVATAR_COLORS[i % AVATAR_COLORS.length],
        dateOfBirth: dob,
        city,
        emergencyContactName: `${lastName} Family Contact (Demo Placeholder)`,
        emergencyContactPhone: `+91-90000-${String(10000 + i).slice(0, 5)} (Demo)`,
        departmentId: deptMap[deptCode].id,
        designation,
        employmentType,
        joiningDate,
        probationEndDate,
        workLocation: workMode === 'Remote' ? `Remote (${city})` : 'Nexora Innovation Campus, Bengaluru',
        workMode,
        shift: '09:00 AM - 06:00 PM IST',
        employmentStatus: isProbation ? 'Probation' : 'Active',
        skills: JSON.stringify(skills),
        experienceSummary: `${designation} in ${deptMap[deptCode].name} with ${yearsExp} years at Nexora.`,
        documentsMeta: JSON.stringify({
          offerLetter: { status: 'Verified', uploadedOn: joiningDate, fileName: `${code}_Offer_Letter_Demo.pdf` },
          employmentAgreement: { status: 'Verified', uploadedOn: joiningDate, fileName: `${code}_Agreement_Demo.pdf` },
          educationCertificate: { status: isProbation ? 'Pending Review' : 'Verified', uploadedOn: joiningDate, fileName: `${code}_Degree_Demo.pdf` },
          policyAcknowledgement: { status: 'Acknowledged', acknowledgedOn: joiningDate }
        })
      }
    });

    employeeByCode[code] = emp;

    const breakdown = calculateSalaryBreakdown(grossSalary);
    await prisma.salaryStructure.create({
      data: {
        employeeId: emp.id,
        ...breakdown
      }
    });

    const isPrimaryDemo = ['NX001', 'NX004', 'NX006', 'NX007'].includes(code);
    const user = await prisma.user.create({
      data: {
        email,
        passwordHash: demoPasswordHash,
        role: getRoleForEmployee(code, deptCode),
        isActive: true,
        isDemoAccount: isPrimaryDemo,
        lastLogin: isPrimaryDemo ? new Date() : null,
        employeeId: emp.id
      }
    });
    userByCode[code] = user;
  }

  // 6. Link reporting managers
  for (const [code, , , , , managerCode] of MASTER_EMPLOYEES) {
    if (managerCode && managerCode !== 'NONE' && employeeByCode[managerCode]) {
      await prisma.employee.update({
        where: { id: employeeByCode[code].id },
        data: { managerId: employeeByCode[managerCode].id }
      });
    }
  }

  // 7. Leave Balances (currentYear) for all 48 employees
  for (const emp of Object.values(employeeByCode)) {
    for (const lp of leavePolicies) {
      await prisma.leaveBalance.create({
        data: {
          employeeId: emp.id,
          year: currentYear,
          leaveType: lp.leaveType,
          totalDays: lp.annualDays,
          usedDays: 0,
          pendingDays: 0,
          remainingDays: lp.annualDays
        }
      });
    }
  }

  // 8. Seed 24 realistic Leave Requests across different statuses
  const leaveSeedSpecs = [
    ['NX007', 'Casual Leave', -45, 2, 'Family function in Pune', 'Approved', 'NX006'],
    ['NX007', 'Sick Leave', -20, 1, 'Seasonal fever and rest', 'Approved', 'NX006'],
    ['NX008', 'Earned Leave', -35, 3, 'Annual family trip', 'Approved', 'NX006'],
    ['NX010', 'Casual Leave', -28, 1, 'Personal errand', 'Approved', 'NX006'],
    ['NX013', 'Sick Leave', -18, 2, 'Dental procedure recovery', 'Approved', 'NX006'],
    ['NX014', 'Casual Leave', -12, 1, 'Bank and documentation work', 'Approved', 'NX006'],
    ['NX017', 'Earned Leave', -55, 4, 'Home town visit', 'Approved', 'NX006'],
    ['NX018', 'Casual Leave', -30, 2, 'Moving apartments', 'Approved', 'NX006'],
    ['NX019', 'Sick Leave', -15, 1, 'Migraine rest', 'Approved', 'NX006'],
    ['NX020', 'Casual Leave', 0, 1, 'Personal appointment today', 'Approved', 'NX006'],
    ['NX022', 'Earned Leave', 0, 2, 'Planned short break', 'Approved', 'NX006'],
    ['NX035', 'Casual Leave', -24, 2, 'Attending sister wedding', 'Approved', 'NX016'],
    ['NX039', 'Casual Leave', -19, 1, 'Personal travel', 'Approved', 'NX012'],
    ['NX045', 'Earned Leave', -40, 3, 'Festival travel', 'Approved', 'NX011'],
    // Pending requests (for CEO / HR / Aditya / Meera / Vikram / Divya dashboards)
    ['NX008', 'Casual Leave', 5, 2, 'Attending college reunion', 'Pending', null],
    ['NX014', 'Earned Leave', 8, 3, 'Year-end family travel', 'Pending', null],
    ['NX021', 'Sick Leave', 2, 1, 'Scheduled medical checkup', 'Pending', null],
    ['NX024', 'Casual Leave', 6, 2, 'Family celebration', 'Pending', null],
    ['NX036', 'Casual Leave', 4, 2, 'Personal travel to Hyderabad', 'Pending', null],
    ['NX040', 'Earned Leave', 10, 3, 'Winter vacation', 'Pending', null],
    ['NX046', 'Casual Leave', 3, 1, 'Home maintenance work', 'Pending', null],
    // Rejected / Cancelled requests
    ['NX026', 'Earned Leave', -10, 3, 'Peak sprint release week request', 'Rejected', 'NX006', 'Release deadline requires team coverage during these dates.'],
    ['NX041', 'Casual Leave', -22, 2, 'Quarter-end client demo week', 'Rejected', 'NX012', 'Reschedule after quarterly client presentation closes.'],
    ['NX015', 'Casual Leave', -8, 1, 'Plan changed, no longer needed', 'Cancelled', null]
  ];

  const approvedLeaveDatesByEmp = new Map();

  for (const spec of leaveSeedSpecs) {
    const [empCode, leaveType, offsetDays, rawLen, reason, status, approverCode, rejectionReason] = spec;
    const emp = employeeByCode[empCode];
    // Find valid weekday start date relative to todayStr
    let startDate = addDays(todayStr, offsetDays);
    while (isWeekend(startDate) || holidaySet.has(startDate)) {
      startDate = addDays(startDate, 1);
    }
    if (startDate < emp.joiningDate) {
      startDate = emp.joiningDate;
    }
    let endDate = startDate;
    let added = 1;
    while (added < rawLen) {
      endDate = addDays(endDate, 1);
      if (!isWeekend(endDate) && !holidaySet.has(endDate)) added++;
    }
    const workingDays = Math.max(1, calculateWorkingDaysBetween(startDate, endDate, holidaySet));

    await prisma.leaveRequest.create({
      data: {
        employeeId: emp.id,
        leaveType,
        startDate,
        endDate,
        workingDays,
        reason,
        status,
        approvedById: approverCode ? employeeByCode[approverCode].id : null,
        rejectionReason: rejectionReason || null,
        decidedAt: status === 'Approved' || status === 'Rejected' ? new Date() : null
      }
    });

    if (status === 'Approved') {
      await prisma.leaveBalance.update({
        where: { employeeId_year_leaveType: { employeeId: emp.id, year: currentYear, leaveType } },
        data: {
          usedDays: { increment: workingDays },
          remainingDays: { decrement: workingDays }
        }
      });
      if (!approvedLeaveDatesByEmp.has(emp.id)) approvedLeaveDatesByEmp.set(emp.id, new Set());
      let c = startDate;
      while (c <= endDate) {
        approvedLeaveDatesByEmp.get(emp.id).add(c);
        c = addDays(c, 1);
      }
    } else if (status === 'Pending') {
      await prisma.leaveBalance.update({
        where: { employeeId_year_leaveType: { employeeId: emp.id, year: currentYear, leaveType } },
        data: {
          pendingDays: { increment: workingDays },
          remainingDays: { decrement: workingDays }
        }
      });
    }
  }

  // 9. Six months of Attendance history (up to yesterday for past days + today realistic check-ins)
  // Today: leave Neha Patel (NX007) as Not Checked In (or checked out? No, prompt Story 1 says Neha clicks Check In! So let's keep NX007 Not Checked In today so user/demo can click Check In live!)
  const sixMonthsStart = addMonths(todayStr, -6);
  const attendanceBatch = [];

  for (let i = 0; i < MASTER_EMPLOYEES.length; i++) {
    const [code, , , , , , joiningDate, workMode] = MASTER_EMPLOYEES[i];
    const emp = employeeByCode[code];
    const empStart = joiningDate > sixMonthsStart ? joiningDate : sixMonthsStart;
    const empLeaves = approvedLeaveDatesByEmp.get(emp.id) || new Set();

    let cur = empStart;
    while (cur <= todayStr) {
      if (isWeekend(cur)) {
        cur = addDays(cur, 1);
        continue;
      }
      if (holidaySet.has(cur)) {
        attendanceBatch.push({
          employeeId: emp.id,
          date: cur,
          status: 'Holiday',
          workingHours: 0,
          isLate: false
        });
        cur = addDays(cur, 1);
        continue;
      }
      if (empLeaves.has(cur)) {
        attendanceBatch.push({
          employeeId: emp.id,
          date: cur,
          status: 'On Leave',
          workingHours: 0,
          isLate: false
        });
        cur = addDays(cur, 1);
        continue;
      }

      // Today handling: Neha (NX007) & 4 others haven't checked in yet; most active employees checked in
      if (cur === todayStr) {
        if (code === 'NX007' || i % 11 === 9) {
          // Leave NX007 ready for live Check-In demo!
          cur = addDays(cur, 1);
          continue;
        }
        const checkInMin = deterministicInt(code + cur, 0, 22);
        const isLate = checkInMin > 15;
        const checkIn = `09:${String(checkInMin).padStart(2, '0')}:00`;
        attendanceBatch.push({
          employeeId: emp.id,
          date: cur,
          checkIn,
          checkOut: null,
          workingHours: 0,
          status: workMode === 'Remote' ? 'Remote' : 'Present',
          isLate
        });
        cur = addDays(cur, 1);
        continue;
      }

      // Historical weekday
      const roll = deterministicInt(code + cur + 'att', 1, 100);
      if (roll <= 3) {
        attendanceBatch.push({
          employeeId: emp.id,
          date: cur,
          status: 'Absent',
          workingHours: 0,
          isLate: false
        });
      } else {
        const inMin = deterministicInt(code + cur + 'in', 0, 26);
        const outHour = roll <= 8 ? 14 : 18; // occasional half day
        const outMin = deterministicInt(code + cur + 'out', 0, 35);
        const checkIn = `09:${String(inMin).padStart(2, '0')}:00`;
        const checkOut = `${outHour}:${String(outMin).padStart(2, '0')}:00`;
        const hrs = calculateHoursWorked(checkIn, checkOut);
        const status = outHour === 14 ? 'Half Day' : workMode === 'Remote' ? 'Remote' : 'Present';
        attendanceBatch.push({
          employeeId: emp.id,
          date: cur,
          checkIn,
          checkOut,
          workingHours: hrs,
          status,
          isLate: inMin > 15,
          regularizationRequested: roll === 99,
          regularizationNote: roll === 99 ? 'Biometric sync delay at campus gate' : null,
          regularizationStatus: roll === 99 ? 'Pending' : null
        });
      }
      cur = addDays(cur, 1);
    }
  }

  // Insert attendance in chunks of 500 for SQLite speed
  for (let i = 0; i < attendanceBatch.length; i += 500) {
    await prisma.attendance.createMany({
      data: attendanceBatch.slice(i, i + 500)
    });
  }

  // 10. Six months of Payroll history (previous 6 completed months)
  const payrollBatch = [];
  for (let mOffset = 6; mOffset >= 1; mOffset--) {
    let targetMonth = currentMonth - mOffset;
    let targetYear = currentYear;
    while (targetMonth <= 0) {
      targetMonth += 12;
      targetYear -= 1;
    }
    const monthStr = `${targetYear}-${String(targetMonth).padStart(2, '0')}`;
    const monthEnd = `${monthStr}-${String(new Date(Date.UTC(targetYear, targetMonth, 0)).getUTCDate()).padStart(2, '0')}`;
    const workingDays = countWorkingDaysInMonth(targetYear, targetMonth, holidaySet);

    for (const [code, , , , grossSalary, , joiningDate] of MASTER_EMPLOYEES) {
      if (joiningDate > monthEnd) continue; // Only eligible employment periods
      const emp = employeeByCode[code];
      const unpaidDays = deterministicInt(code + monthStr + 'up', 1, 20) === 20 ? 1 : 0;
      const calc = calculateMonthlyPayroll(grossSalary, workingDays, unpaidDays);
      payrollBatch.push({
        employeeId: emp.id,
        month: targetMonth,
        year: targetYear,
        workingDays: calc.workingDays,
        unpaidLeaveDays: calc.unpaidLeaveDays,
        grossSalary: calc.monthlyGross,
        basicSalary: calc.basicSalary,
        hra: calc.hra,
        specialAllowance: calc.specialAllowance,
        otherAllowance: calc.otherAllowance,
        illustrativeDeduction: calc.illustrativeDeduction,
        unpaidLeaveDeduction: calc.unpaidLeaveDeduction,
        totalDeductions: calc.totalDeductions,
        netSalary: calc.netSalary,
        status: 'Paid',
        approvedById: employeeByCode['NX004'].id,
        paidAt: new Date(`${monthEnd}T12:00:00Z`)
      });
    }
  }
  await prisma.payroll.createMany({ data: payrollBatch });

  // 11. Recruitment: 5 Jobs & 35 Candidates (7 per job)
  let candCounter = 1;
  for (const jobSpec of JOB_OPENINGS) {
    const job = await prisma.jobOpening.create({
      data: {
        jobCode: jobSpec.jobCode,
        title: jobSpec.title,
        departmentId: deptMap[jobSpec.deptCode].id,
        vacancies: jobSpec.vacancies,
        experienceRange: jobSpec.experienceRange,
        salaryRange: jobSpec.salaryRange,
        skills: JSON.stringify(jobSpec.skills),
        description: jobSpec.description,
        employmentType: jobSpec.employmentType,
        workMode: jobSpec.workMode,
        status: 'Open'
      }
    });

    const candidates = CANDIDATES_BY_JOB[jobSpec.jobCode];
    for (let idx = 0; idx < candidates.length; idx++) {
      const [fullName, education, experienceYears, skills, expectedSalary, stage, resumeSummary] = candidates[idx];
      const candCode = `CND-${String(candCounter).padStart(3, '0')}`;
      const emailSlug = fullName.toLowerCase().replace(/[^a-z]+/g, '.');
      const cand = await prisma.candidate.create({
        data: {
          candidateCode: candCode,
          fullName,
          email: `${emailSlug}.${candCounter}@candidate.example`,
          education,
          experienceYears,
          skills: JSON.stringify(skills),
          expectedSalary,
          resumeSummary,
          source: idx % 2 === 0 ? 'Careers Portal' : 'Referral'
        }
      });

      const match = computeRuleBasedSkillMatch(jobSpec.skills, skills);
      const app = await prisma.application.create({
        data: {
          jobOpeningId: job.id,
          candidateId: cand.id,
          stage,
          matchScore: match.score,
          matchDetails: JSON.stringify(match.matched),
          appliedAt: addDays(todayStr, -(20 - idx * 2)),
          offerSalary: ['Offer', 'Hired'].includes(stage) ? expectedSalary : null,
          interviewFeedback: ['Interview', 'Offer', 'Hired'].includes(stage)
            ? 'Demonstrated clear domain fundamentals and practical problem solving.'
            : null
        }
      });

      if (['Interview', 'Offer', 'Hired'].includes(stage)) {
        const interviewer = jobSpec.deptCode === 'ENG'
          ? employeeByCode['NX006']
          : jobSpec.deptCode === 'SALES'
            ? employeeByCode['NX012']
            : employeeByCode['NX004'];

        await prisma.interview.create({
          data: {
            applicationId: app.id,
            interviewerId: interviewer.id,
            scheduledAt: new Date(addDays(todayStr, stage === 'Interview' ? 2 : -4) + 'T11:00:00+05:30'),
            mode: 'Video Call',
            roundName: stage === 'Interview' ? 'Technical Panel Round' : 'Final Hiring Review',
            status: stage === 'Interview' ? 'Scheduled' : 'Completed',
            feedback: stage === 'Interview' ? null : 'Recommended for next stage based on technical & communication evaluation.',
            rating: stage === 'Interview' ? null : 4
          }
        });
      }
      candCounter++;
    }
  }

  // 12. Onboarding Tasks for recently joined employees (last ~90 days: NX033, NX044, NX048)
  const onboardingTemplates = [
    ['Offer acceptance', 'Documentation', 'HR Manager', 0],
    ['Employee profile completion', 'Self Service', 'Employee', 2],
    ['Document submission', 'Documentation', 'Employee', 4],
    ['Company policy acknowledgement', 'Compliance', 'Employee', 5],
    ['Department assignment', 'HR Operations', 'HR Manager', 1],
    ['Reporting manager assignment', 'HR Operations', 'HR Manager', 1],
    ['Laptop allocation', 'IT Assets', 'Operations Executive', 2],
    ['IT account setup', 'IT Setup', 'DevOps Engineer', 2],
    ['HR orientation', 'Culture', 'HR Executive', 3],
    ['Initial training', 'Enablement', 'Reporting Manager', 14],
    ['Probation review', 'Performance', 'Reporting Manager', 85]
  ];

  for (const code of ['NX033', 'NX044', 'NX048']) {
    const emp = employeeByCode[code];
    for (let t = 0; t < onboardingTemplates.length; t++) {
      const [taskName, category, assignedTo, offset] = onboardingTemplates[t];
      const dueDate = addDays(emp.joiningDate, offset);
      const status = t < 6 ? 'Completed' : t < 8 ? 'In Progress' : 'Pending';
      await prisma.onboardingTask.create({
        data: {
          employeeId: emp.id,
          taskName,
          category,
          assignedTo,
          dueDate,
          status,
          completedAt: status === 'Completed' ? new Date() : null
        }
      });
    }
  }

  // 13. Goals & Performance Reviews
  const goalTemplates = {
    ENG: [
      ['Complete sprint deliverables on schedule', 'Maintain >= 95% sprint commitment velocity across core product epics.', 'Delivery', 80],
      ['Improve code quality & test coverage', 'Keep unit test coverage above 80% and address PR review comments promptly.', 'Engineering Excellence', 70],
      ['Reduce software defects in staging', 'Verify edge cases prior to QA handoff to reduce regression tickets by 20%.', 'Quality', 65]
    ],
    HR: [
      ['Improve onboarding completion rate', 'Ensure 100% of new hires complete IT and policy setup within week 1.', 'Onboarding', 85],
      ['Reduce recruitment turnaround time', 'Streamline screening-to-interview scheduling within 5 working days.', 'Talent Acquisition', 75]
    ],
    SALES: [
      ['Generate qualified B2B leads', 'Source and qualify 25 mid-market prospects per quarter via CRM.', 'Pipeline', 78],
      ['Conduct structured client product demos', 'Deliver 15 HumaX product demonstrations with follow-up summaries.', 'Revenue', 70]
    ],
    PROD: [
      ['Ship validated UX prototypes', 'Complete usability testing across 2 major workflow upgrades.', 'Product Design', 82],
      ['Maintain design system consistency', 'Audit UI tokens across light and dark themes.', 'Design Ops', 90]
    ],
    FIN: [
      ['Ensure zero-error monthly payroll runs', 'Reconcile attendance and unpaid leave inputs before the 28th.', 'Payroll', 95],
      ['Streamline vendor invoice tracking', 'Categorize monthly SaaS and office expenses in ledger.', 'Finance Ops', 80]
    ],
    EXEC: [
      ['Expand Nexora enterprise SaaS adoption', 'Guide product roadmap and customer retention metrics.', 'Strategy', 85]
    ]
  };

  for (const [code, , deptCode] of MASTER_EMPLOYEES) {
    const emp = employeeByCode[code];
    const templates = goalTemplates[deptCode] || goalTemplates.ENG;
    for (let g = 0; g < templates.length; g++) {
      const [title, description, category, baseProg] = templates[g];
      const progress = Math.min(100, Math.max(20, baseProg - (emp.id % 4) * 5));
      await prisma.goal.create({
        data: {
          employeeId: emp.id,
          title,
          description,
          category,
          targetDate: addDays(todayStr, 30 + g * 15),
          progressPercent: progress,
          selfAssessment: 'Progressing steadily with regular weekly syncs.',
          managerFeedback: emp.managerId ? 'Consistent execution and clear team communication.' : null,
          status: progress === 100 ? 'Completed' : 'In Progress'
        }
      });
    }

    if (emp.managerId && emp.id % 3 === 0) {
      await prisma.performanceReview.create({
        data: {
          employeeId: emp.id,
          reviewerId: emp.managerId,
          quarter: 'Q3',
          year: currentYear,
          rating: 4.2,
          strengths: 'Reliable delivery, strong ownership, and proactive collaboration across teams.',
          improvements: 'Continue documenting architectural decisions and mentoring junior peers.',
          trainingRecommendations: 'System Design & Technical Communication Workshop',
          status: 'Completed'
        }
      });
    }
  }

  // 14. Assets (Laptops + ID cards for all 48 employees + extra unassigned pool)
  for (let i = 0; i < MASTER_EMPLOYEES.length; i++) {
    const [code, , deptCode, , , , joiningDate] = MASTER_EMPLOYEES[i];
    const emp = employeeByCode[code];
    await prisma.asset.create({
      data: {
        assetCode: `AST-LAP-${String(i + 1).padStart(3, '0')}`,
        assetType: 'Laptop',
        modelName: deptCode === 'PROD' || deptCode === 'EXEC' ? 'MacBook Pro 14" (Demo)' : 'Lenovo ThinkPad E14 (Demo)',
        serialNumber: `NX-LAP-${202300 + i}`,
        assignedEmployeeId: emp.id,
        assignedDate: joiningDate,
        condition: 'Good',
        status: 'Assigned'
      }
    });
    await prisma.asset.create({
      data: {
        assetCode: `AST-ID-${String(i + 1).padStart(3, '0')}`,
        assetType: 'Employee ID Card',
        modelName: 'Nexora Smart Access Badge',
        serialNumber: `NX-BADGE-${1000 + i}`,
        assignedEmployeeId: emp.id,
        assignedDate: joiningDate,
        condition: 'New',
        status: 'Assigned'
      }
    });
  }
  // Extra available inventory
  const extraAssets = [
    ['AST-MON-001', 'Monitor', 'Dell 27" QHD Monitor', 'NX-MON-901', 'Available'],
    ['AST-KEY-001', 'Keyboard', 'Logitech MX Keys', 'NX-KEY-902', 'Available'],
    ['AST-MOU-001', 'Mouse', 'Logitech MX Master 3S', 'NX-MOU-903', 'Available'],
    ['AST-HDS-001', 'Headset', 'Jabra Evolve2 40', 'NX-HDS-904', 'Under Maintenance']
  ];
  for (const [assetCode, assetType, modelName, serialNumber, status] of extraAssets) {
    await prisma.asset.create({
      data: { assetCode, assetType, modelName, serialNumber, status, condition: 'Good' }
    });
  }

  // 15. Support Tickets (12 tickets)
  const ticketSpecs = [
    ['NX007', 'NX004', 'Leave', 'Low', 'Clarification on Earned Leave carry-forward rules', 'Open'],
    ['NX008', 'NX019', 'IT Support', 'High', 'VPN token renewal required for staging cluster', 'In Progress'],
    ['NX010', 'NX046', 'Payroll', 'Medium', 'Download link check for October payslip', 'Resolved'],
    ['NX014', 'NX005', 'Attendance', 'Medium', 'Biometric gate scan missed on Tuesday morning', 'Open'],
    ['NX018', 'NX019', 'IT Support', 'Medium', 'Requesting external monitor adapter for home desk', 'In Progress'],
    ['NX020', 'NX004', 'Documents', 'Low', 'Need employment verification letter for rental agreement', 'Resolved'],
    ['NX024', 'NX005', 'General HR Support', 'Low', 'Update emergency contact placeholder details', 'Closed'],
    ['NX027', 'NX019', 'IT Support', 'High', 'Android emulator permissions on workstation', 'Open'],
    ['NX033', 'NX034', 'Documents', 'Medium', 'Internship Bonafide certificate request', 'In Progress'],
    ['NX039', 'NX046', 'Payroll', 'Medium', 'Query regarding illustrative deduction breakdown', 'Resolved'],
    ['NX042', 'NX004', 'Leave', 'Low', 'Holiday calendar confirmation for regional festival', 'Closed'],
    ['NX048', 'NX034', 'General HR Support', 'Low', 'ID card lanyard replacement', 'Open']
  ];

  for (let i = 0; i < ticketSpecs.length; i++) {
    const [creatorCode, assigneeCode, category, priority, subject, status] = ticketSpecs[i];
    const tkt = await prisma.supportTicket.create({
      data: {
        ticketCode: `TKT-${String(i + 101)}`,
        employeeId: employeeByCode[creatorCode].id,
        assignedToId: employeeByCode[assigneeCode].id,
        category,
        priority,
        subject,
        description: `${subject}. Submitted via HumaX HR Helpdesk portal.`,
        status,
        resolvedAt: ['Resolved', 'Closed'].includes(status) ? new Date() : null
      }
    });
    if (status !== 'Open') {
      await prisma.ticketComment.create({
        data: {
          ticketId: tkt.id,
          authorId: userByCode[assigneeCode].id,
          message: status === 'In Progress'
            ? 'We have picked up this request and are reviewing the details.'
            : 'Completed and verified. Please reopen if you need further help.'
        }
      });
    }
  }

  // 16. Announcements (6)
  for (const a of ANNOUNCEMENTS) {
    await prisma.announcement.create({
      data: {
        ...a,
        authorId: userByCode['NX004'].id
      }
    });
  }

  // 17. Sample Notifications for demo users
  await prisma.notification.createMany({
    data: [
      { userId: userByCode['NX001'].id, title: '7 Pending Leave Requests', message: 'Department leads have 7 leave requests awaiting review.', type: 'info', link: '/leave' },
      { userId: userByCode['NX004'].id, title: '3 Employees in Onboarding', message: 'Siddharth Bose, Anusha Rao, and Madhuri Joshi have active onboarding tasks.', type: 'action', link: '/onboarding' },
      { userId: userByCode['NX006'].id, title: '4 Team Leave Requests Pending', message: 'Rohan, Nikhil, Akash, and Simran submitted leave requests.', type: 'warning', link: '/leave' },
      { userId: userByCode['NX007'].id, title: 'Good Morning, Neha!', message: 'Remember to check in for today when you start work.', type: 'info', link: '/attendance' }
    ]
  });

  // 18. Initial Audit Log
  await prisma.auditLog.create({
    data: {
      userId: userByCode['NX001'].id,
      action: 'SEED_DATABASE',
      entityType: 'Organization',
      entityId: String(org.id),
      details: 'Deterministic Nexora Digital Technologies demonstration data initialized (48 employees, 6 departments).'
    }
  });

  // 19. Validation Check
  const empCount = await prisma.employee.count();
  const deptCounts = await prisma.department.findMany({
    include: { _count: { select: { employees: true } } }
  });
  const totalFromDepts = deptCounts.reduce((acc, d) => acc + d._count.employees, 0);

  if (empCount !== 48 || totalFromDepts !== 48) {
    throw new Error(`Seed validation failed: empCount=${empCount}, totalFromDepts=${totalFromDepts}`);
  }

  console.log('Seed validation passed!');
  console.log(`Total employees: ${empCount}`);
  console.log('Department distribution (computed from employee records):');
  for (const d of deptCounts) {
    console.log(`  ${d.code} (${d.name}): ${d._count.employees}`);
  }
}

if (require.main === module) {
  seedDatabase()
    .then(async () => {
      await prisma.$disconnect();
      process.exit(0);
    })
    .catch(async (err) => {
      console.error('Seed error:', err);
      await prisma.$disconnect();
      process.exit(1);
    });
}

module.exports = { seedDatabase };
