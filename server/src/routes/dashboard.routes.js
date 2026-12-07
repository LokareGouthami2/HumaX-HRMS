const express = require('express');
const prisma = require('../utils/prisma');
const { authenticate, getAuthorizedTeamIds } = require('../middleware/auth');
const { getISTDateParts, addDays, addMonths } = require('../utils/hrHelpers');

const router = express.Router();

router.use(authenticate);

router.get('/', async (req, res, next) => {
  try {
    const { departmentId, range = '6m' } = req.query;
    const { dateStr: todayStr, year: currentYear, month: currentMonth } = getISTDateParts(new Date());
    const role = req.user.role;

    const deptFilter = departmentId && departmentId !== 'ALL' ? { departmentId: Number(departmentId) } : {};

    // Determine authorized employee scope
    let scopedEmployeeIds = null;
    if (role === 'DEPARTMENT_MANAGER') {
      scopedEmployeeIds = await getAuthorizedTeamIds(req.user);
    } else if (role === 'EMPLOYEE') {
      scopedEmployeeIds = req.user.employeeId ? [req.user.employeeId] : [];
    }

    const empWhere = {
      ...deptFilter,
      ...(scopedEmployeeIds ? { id: { in: scopedEmployeeIds } } : {})
    };

    const [
      employees,
      departments,
      todayAttendances,
      pendingLeaves,
      openJobs,
      applications,
      announcements,
      holidays,
      tickets,
      onboardingTasks,
      recentAudit
    ] = await Promise.all([
      prisma.employee.findMany({
        where: empWhere,
        include: { department: true, salaryStructure: true }
      }),
      prisma.department.findMany({
        include: { _count: { select: { employees: true } } }
      }),
      prisma.attendance.findMany({
        where: {
          date: todayStr,
          ...(scopedEmployeeIds ? { employeeId: { in: scopedEmployeeIds } } : {}),
          ...(departmentId && departmentId !== 'ALL' ? { employee: { departmentId: Number(departmentId) } } : {})
        }
      }),
      prisma.leaveRequest.findMany({
        where: {
          status: 'Pending',
          ...(scopedEmployeeIds ? { employeeId: { in: scopedEmployeeIds } } : {}),
          ...(departmentId && departmentId !== 'ALL' ? { employee: { departmentId: Number(departmentId) } } : {})
        },
        include: { employee: { include: { department: true } } },
        orderBy: { createdAt: 'desc' }
      }),
      prisma.jobOpening.findMany({ where: { status: 'Open' } }),
      prisma.application.findMany({ include: { jobOpening: true } }),
      prisma.announcement.findMany({
        orderBy: [{ isPinned: 'desc' }, { publishedAt: 'desc' }],
        take: 6,
        include: { author: { select: { email: true, employee: { select: { fullName: true, designation: true } } } } }
      }),
      prisma.holiday.findMany({
        where: { date: { gte: todayStr } },
        orderBy: { date: 'asc' },
        take: 5
      }),
      prisma.supportTicket.findMany({
        where: role === 'EMPLOYEE' ? { employeeId: req.user.employeeId } : {}
      }),
      prisma.onboardingTask.findMany({
        include: { employee: { select: { id: true, fullName: true, employeeCode: true, designation: true, joiningDate: true } } }
      }),
      ['SUPER_ADMIN', 'HR_MANAGER'].includes(role)
        ? prisma.auditLog.findMany({ orderBy: { createdAt: 'desc' }, take: 8, include: { user: { select: { email: true } } } })
        : Promise.resolve([])
    ]);

    const activeEmployees = employees.filter((e) => e.employmentStatus !== 'Inactive');
    const presentToday = todayAttendances.filter((a) => ['Present', 'Remote', 'Half Day'].includes(a.status)).length;
    const onLeaveToday = todayAttendances.filter((a) => a.status === 'On Leave').length;
    const absentToday = Math.max(0, activeEmployees.length - presentToday - onLeaveToday);
    const remoteEmployees = activeEmployees.filter((e) => e.workMode === 'Remote').length;
    const newHiresCutoff = addDays(todayStr, -90);
    const newHires = activeEmployees.filter((e) => e.joiningDate >= newHiresCutoff).length;

    // Payroll expenditure (only for SUPER_ADMIN & HR_MANAGER)
    const canSeePayrollTotals = ['SUPER_ADMIN', 'HR_MANAGER'].includes(role);
    const monthlyPayrollExp = canSeePayrollTotals
      ? activeEmployees.reduce((sum, e) => sum + (e.salaryStructure?.monthlyGross || 0), 0)
      : null;

    // Charts data (last 6 months or 3 months)
    const monthsCount = range === '3m' ? 3 : 6;
    const monthLabels = [];
    for (let i = monthsCount - 1; i >= 0; i--) {
      let m = currentMonth - i;
      let y = currentYear;
      while (m <= 0) { m += 12; y -= 1; }
      const label = new Date(Date.UTC(y, m - 1, 1)).toLocaleString('en-US', { month: 'short', timeZone: 'UTC' });
      monthLabels.push({ year: y, month: m, label: `${label} ${String(y).slice(-2)}`, ym: `${y}-${String(m).padStart(2, '0')}` });
    }

    // Headcount growth
    const headcountTrend = monthLabels.map((ml) => {
      const monthEnd = `${ml.ym}-31`;
      const count = employees.filter((e) => e.joiningDate <= monthEnd && e.employmentStatus !== 'Inactive').length;
      return { month: ml.label, headcount: count };
    });

    // Payroll trends
    let payrollTrend = [];
    if (canSeePayrollTotals) {
      const payrollRows = await prisma.payroll.findMany({
        where: {
          ...(scopedEmployeeIds ? { employeeId: { in: scopedEmployeeIds } } : {})
        }
      });
      payrollTrend = monthLabels.map((ml) => {
        const rows = payrollRows.filter((p) => p.year === ml.year && p.month === ml.month);
        const gross = rows.reduce((s, r) => s + r.grossSalary, 0);
        const net = rows.reduce((s, r) => s + r.netSalary, 0);
        return { month: ml.label, gross, net };
      });
    }

    // Attendance trend (last 10 weekdays)
    const startAttDate = addDays(todayStr, -16);
    const recentAtt = await prisma.attendance.findMany({
      where: {
        date: { gte: startAttDate, lte: todayStr },
        ...(scopedEmployeeIds ? { employeeId: { in: scopedEmployeeIds } } : {}),
        ...(departmentId && departmentId !== 'ALL' ? { employee: { departmentId: Number(departmentId) } } : {})
      }
    });
    const attByDate = new Map();
    for (const a of recentAtt) {
      if (['Weekend', 'Holiday'].includes(a.status)) continue;
      if (!attByDate.has(a.date)) attByDate.set(a.date, { date: a.date.slice(5), present: 0, remote: 0, leave: 0, absent: 0 });
      const entry = attByDate.get(a.date);
      if (a.status === 'Present' || a.status === 'Half Day') entry.present++;
      else if (a.status === 'Remote') entry.remote++;
      else if (a.status === 'On Leave') entry.leave++;
      else if (a.status === 'Absent') entry.absent++;
    }
    const attendanceTrend = Array.from(attByDate.values()).slice(-10);

    // Department distribution (computed from real records)
    const departmentDistribution = departments.map((d) => ({
      code: d.code,
      name: d.name,
      count: activeEmployees.filter((e) => e.departmentId === d.id).length
    })).filter((d) => !departmentId || departmentId === 'ALL' || d.count > 0);

    // Work mode distribution
    const workModeDistribution = ['Hybrid', 'Office', 'Remote'].map((mode) => ({
      mode,
      count: activeEmployees.filter((e) => e.workMode === mode).length
    }));

    // Recruitment funnel
    const stages = ['Applied', 'Screening', 'Shortlisted', 'Interview', 'Offer', 'Hired'];
    const recruitmentFunnel = stages.map((stage) => ({
      stage,
      count: applications.filter((a) => a.stage === stage).length
    }));

    // Upcoming birthdays & anniversaries (within next 30 days by month-day)
    const mdToday = todayStr.slice(5);
    const mdFuture = addDays(todayStr, 30).slice(5);
    const inUpcomingWindow = (mmdd) => {
      if (mdFuture >= mdToday) return mmdd >= mdToday && mmdd <= mdFuture;
      return mmdd >= mdToday || mmdd <= mdFuture;
    };

    const upcomingBirthdays = activeEmployees
      .filter((e) => inUpcomingWindow(e.dateOfBirth.slice(5)))
      .slice(0, 5)
      .map((e) => ({ id: e.id, fullName: e.fullName, department: e.department.name, date: e.dateOfBirth.slice(5), avatarInitials: e.avatarInitials, avatarColor: e.avatarColor }));

    const workAnniversaries = activeEmployees
      .filter((e) => e.joiningDate < addMonths(todayStr, -11) && inUpcomingWindow(e.joiningDate.slice(5)))
      .slice(0, 5)
      .map((e) => ({
        id: e.id,
        fullName: e.fullName,
        department: e.department.name,
        years: currentYear - Number(e.joiningDate.slice(0, 4)),
        date: e.joiningDate.slice(5)
      }));

    // Onboarding progress summary
    const onboardingMap = new Map();
    for (const t of onboardingTasks) {
      if (!onboardingMap.has(t.employeeId)) {
        onboardingMap.set(t.employeeId, { employee: t.employee, total: 0, completed: 0 });
      }
      const entry = onboardingMap.get(t.employeeId);
      entry.total++;
      if (t.status === 'Completed') entry.completed++;
    }
    const onboardingSummary = Array.from(onboardingMap.values()).map((o) => ({
      ...o.employee,
      totalTasks: o.total,
      completedTasks: o.completed,
      progressPercent: Math.round((o.completed / o.total) * 100)
    }));

    // Employee-specific summary if EMPLOYEE (or any user's personal snapshot)
    let personal = null;
    if (req.user.employeeId) {
      const [myAttendance, myLeaves, myGoals, myPayslips] = await Promise.all([
        prisma.attendance.findUnique({
          where: { employeeId_date: { employeeId: req.user.employeeId, date: todayStr } }
        }),
        prisma.leaveBalance.findMany({
          where: { employeeId: req.user.employeeId, year: currentYear }
        }),
        prisma.goal.findMany({
          where: { employeeId: req.user.employeeId },
          orderBy: { targetDate: 'asc' }
        }),
        prisma.payroll.findMany({
          where: { employeeId: req.user.employeeId },
          orderBy: [{ year: 'desc' }, { month: 'desc' }],
          take: 3
        })
      ]);
      personal = { todayAttendance: myAttendance, leaveBalances: myLeaves, goals: myGoals, recentPayslips: myPayslips };
    }

    const scheduledInterviews = await prisma.interview.count({ where: { status: 'Scheduled' } });
    const probationReviews = activeEmployees.filter((e) => e.employmentStatus === 'Probation').length;
    const attendanceIrregularities = todayAttendances.filter((a) => a.isLate || a.regularizationStatus === 'Pending').length;
    const activeTeamGoals = await prisma.goal.count({
      where: {
        status: { not: 'Completed' },
        ...(scopedEmployeeIds ? { employeeId: { in: scopedEmployeeIds } } : {})
      }
    });

    res.json({
      role,
      todayStr,
      kpis: {
        totalEmployees: employees.length,
        activeEmployees: activeEmployees.length,
        presentToday,
        absentToday,
        onLeaveToday,
        remoteEmployees,
        newHires,
        activeJobOpenings: openJobs.length,
        totalApplicants: applications.length,
        scheduledInterviews,
        pendingLeaveApprovals: pendingLeaves.length,
        monthlyPayrollExpenditure: monthlyPayrollExp,
        openSupportTickets: tickets.filter((t) => ['Open', 'In Progress'].includes(t.status)).length,
        employeesInOnboarding: onboardingSummary.filter((o) => o.progressPercent < 100).length,
        probationReviews,
        attendanceIrregularities,
        activeTeamGoals
      },
      charts: {
        departmentDistribution,
        headcountTrend,
        attendanceTrend,
        payrollTrend,
        recruitmentFunnel,
        workModeDistribution
      },
      pendingRequests: pendingLeaves.slice(0, 6),
      announcements,
      upcomingHolidays: holidays,
      upcomingBirthdays,
      workAnniversaries,
      onboardingSummary,
      recentActivity: recentAudit,
      personal
    });
  } catch (err) {
    next(err);
  }
});

router.get('/search', async (req, res, next) => {
  try {
    const q = String(req.query.q || '').trim();
    if (!q || q.length < 2) return res.json({ employees: [], jobs: [], announcements: [] });

    const role = req.user.role;
    let empScope = {};
    if (role === 'DEPARTMENT_MANAGER') {
      const ids = await getAuthorizedTeamIds(req.user);
      empScope = { id: { in: ids } };
    } else if (role === 'EMPLOYEE') {
      empScope = { employmentStatus: { not: 'Inactive' } };
    }

    const [employees, jobs, announcements] = await Promise.all([
      prisma.employee.findMany({
        where: {
          ...empScope,
          OR: [
            { fullName: { contains: q } },
            { employeeCode: { contains: q } },
            { designation: { contains: q } },
            { email: { contains: q } }
          ]
        },
        take: 6,
        select: { id: true, employeeCode: true, fullName: true, designation: true, avatarInitials: true, avatarColor: true }
      }),
      prisma.jobOpening.findMany({
        where: { title: { contains: q } },
        take: 4,
        select: { id: true, jobCode: true, title: true, status: true }
      }),
      prisma.announcement.findMany({
        where: { title: { contains: q } },
        take: 4,
        select: { id: true, title: true, category: true }
      })
    ]);

    res.json({ employees, jobs, announcements });
  } catch (err) {
    next(err);
  }
});

router.get('/notifications', async (req, res, next) => {
  try {
    const notifications = await prisma.notification.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' },
      take: 20
    });
    res.json({
      notifications,
      unreadCount: notifications.filter((n) => !n.isRead).length
    });
  } catch (err) {
    next(err);
  }
});

router.patch('/notifications/:id/read', async (req, res, next) => {
  try {
    await prisma.notification.updateMany({
      where: { id: Number(req.params.id), userId: req.user.id },
      data: { isRead: true }
    });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

router.patch('/notifications/read-all', async (req, res, next) => {
  try {
    await prisma.notification.updateMany({
      where: { userId: req.user.id, isRead: false },
      data: { isRead: true }
    });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
