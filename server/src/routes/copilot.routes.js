const express = require('express');
const { z } = require('zod');
const prisma = require('../utils/prisma');
const { authenticate, getAuthorizedTeamIds } = require('../middleware/auth');
const { getISTDateParts } = require('../utils/hrHelpers');

const router = express.Router();
router.use(authenticate);

async function gatherAuthorizedFacts(user) {
  const { dateStr: todayStr, year: currentYear } = getISTDateParts(new Date());
  const role = user.role;
  const isExecOrHR = ['SUPER_ADMIN', 'HR_MANAGER'].includes(role);
  const isDeptMgr = role === 'DEPARTMENT_MANAGER';
  const teamIds = isDeptMgr ? await getAuthorizedTeamIds(user) : null;

  const facts = {
    role,
    todayStr,
    employeeName: user.employee?.fullName || user.email
  };

  if (isExecOrHR) {
    const [activeCount, presentToday, depts, pendingLeaves, openJobs, interviewApps, salaries] = await Promise.all([
      prisma.employee.count({ where: { employmentStatus: { not: 'Inactive' } } }),
      prisma.attendance.count({ where: { date: todayStr, status: { in: ['Present', 'Remote', 'Half Day'] } } }),
      prisma.department.findMany({ include: { _count: { select: { employees: true } } } }),
      prisma.leaveRequest.count({ where: { status: 'Pending' } }),
      prisma.jobOpening.count({ where: { status: 'Open' } }),
      prisma.application.count({ where: { stage: { in: ['Shortlisted', 'Interview'] } } }),
      prisma.salaryStructure.findMany({
        where: { employee: { employmentStatus: { not: 'Inactive' } } },
        select: { monthlyGross: true }
      })
    ]);

    const sortedDepts = [...depts].sort((a, b) => b._count.employees - a._count.employees);
    const monthlyPayroll = salaries.reduce((s, r) => s + r.monthlyGross, 0);

    facts.totalEmployees = activeCount;
    facts.presentToday = presentToday;
    facts.largestDepartment = sortedDepts[0]
      ? `${sortedDepts[0].name} (${sortedDepts[0]._count.employees} employees)`
      : 'N/A';
    facts.departmentBreakdown = sortedDepts.map((d) => `${d.name}: ${d._count.employees}`).join(', ');
    facts.pendingLeaveRequests = pendingLeaves;
    facts.activeJobOpenings = openJobs;
    facts.candidatesAwaitingInterview = interviewApps;
    facts.monthlyGrossPayrollINR = monthlyPayroll;
  } else if (isDeptMgr && teamIds) {
    const [teamCount, teamPresent, teamLeave, teamPendingLeaves] = await Promise.all([
      prisma.employee.count({ where: { id: { in: teamIds }, employmentStatus: { not: 'Inactive' } } }),
      prisma.attendance.count({ where: { date: todayStr, employeeId: { in: teamIds }, status: { in: ['Present', 'Remote', 'Half Day'] } } }),
      prisma.attendance.count({ where: { date: todayStr, employeeId: { in: teamIds }, status: 'On Leave' } }),
      prisma.leaveRequest.count({ where: { employeeId: { in: teamIds }, status: 'Pending' } })
    ]);
    facts.teamSize = teamCount;
    facts.teamPresentToday = teamPresent;
    facts.teamOnLeaveToday = teamLeave;
    facts.teamPendingLeaves = teamPendingLeaves;
  }

  if (user.employeeId) {
    const [myBalances, myAtt, myLatestPayslip] = await Promise.all([
      prisma.leaveBalance.findMany({ where: { employeeId: user.employeeId, year: currentYear } }),
      prisma.attendance.findUnique({ where: { employeeId_date: { employeeId: user.employeeId, date: todayStr } } }),
      prisma.payroll.findFirst({ where: { employeeId: user.employeeId }, orderBy: [{ year: 'desc' }, { month: 'desc' }] })
    ]);
    facts.myLeaveBalances = myBalances.map((b) => `${b.leaveType}: ${b.remainingDays}d remaining (${b.usedDays} used)`).join(' | ');
    facts.myTodayAttendance = myAtt ? `${myAtt.status}${myAtt.checkIn ? ` (checked in at ${myAtt.checkIn} IST)` : ''}` : 'Not Checked In';
    facts.myLatestNetSalaryINR = myLatestPayslip ? myLatestPayslip.netSalary : null;
  }

  return facts;
}

function answerRuleBased(question, facts) {
  const q = question.toLowerCase();
  const isExecOrHR = ['SUPER_ADMIN', 'HR_MANAGER'].includes(facts.role);
  const isDeptMgr = facts.role === 'DEPARTMENT_MANAGER';

  if (q.includes('balance') || q.includes('my leave')) {
    return {
      answer: facts.myLeaveBalances
        ? `Your current leave balances: ${facts.myLeaveBalances}.`
        : 'No personal leave balance record is linked to your account.',
      metricsUsed: ['LeaveBalance']
    };
  }

  if (q.includes('my attendance') || q.includes('checked in')) {
    return {
      answer: `Your attendance status today (${facts.todayStr}): ${facts.myTodayAttendance}.`,
      metricsUsed: ['Attendance']
    };
  }

  if (q.includes('payroll') || q.includes('salary') || q.includes('expenditure')) {
    if (isExecOrHR) {
      return {
        answer: `Nexora's current active monthly gross payroll expenditure (illustrative) is INR ${facts.monthlyGrossPayrollINR.toLocaleString('en-IN')}.`,
        metricsUsed: ['SalaryStructure', 'Employee']
      };
    }
    return {
      answer: facts.myLatestNetSalaryINR
        ? `Confidential company payroll totals are restricted to HR and Executive Leadership. Your own latest illustrative net payslip is INR ${facts.myLatestNetSalaryINR.toLocaleString('en-IN')}.`
        : 'Confidential company payroll totals are restricted to HR and Executive Leadership.',
      metricsUsed: ['RBAC Policy']
    };
  }

  if (q.includes('team') && (isDeptMgr || isExecOrHR)) {
    if (isDeptMgr) {
      return {
        answer: `Team summary for today (${facts.todayStr}): ${facts.teamPresentToday} of ${facts.teamSize} team members checked in, ${facts.teamOnLeaveToday} on leave, and ${facts.teamPendingLeaves} pending team leave request(s).`,
        metricsUsed: ['Employee', 'Attendance', 'LeaveRequest']
      };
    }
    return {
      answer: `Company attendance today (${facts.todayStr}): ${facts.presentToday} of ${facts.totalEmployees} active employees checked in. Department breakdown: ${facts.departmentBreakdown}.`,
      metricsUsed: ['Employee', 'Attendance', 'Department']
    };
  }

  if (q.includes('how many employee') || q.includes('work here') || q.includes('headcount')) {
    if (isExecOrHR) {
      return {
        answer: `Nexora currently has ${facts.totalEmployees} active employees across 6 departments (${facts.departmentBreakdown}).`,
        metricsUsed: ['Employee', 'Department']
      };
    }
    if (isDeptMgr) {
      return {
        answer: `Your authorized reporting team has ${facts.teamSize} active members. Company-wide headcount analytics are restricted to HR and Executive Leadership.`,
        metricsUsed: ['Employee']
      };
    }
    return {
      answer: 'Company-wide employee headcount metrics are restricted to authorized HR and Leadership roles. You can view your own attendance, leave balances, and payslips here.',
      metricsUsed: ['RBAC Policy']
    };
  }

  if (q.includes('present today') || q.includes('attendance')) {
    if (isExecOrHR) {
      return {
        answer: `Today (${facts.todayStr}), ${facts.presentToday} out of ${facts.totalEmployees} active employees are present/working remotely.`,
        metricsUsed: ['Attendance']
      };
    }
    if (isDeptMgr) {
      return {
        answer: `Today (${facts.todayStr}), ${facts.teamPresentToday} out of ${facts.teamSize} members in your team are present/remote.`,
        metricsUsed: ['Attendance']
      };
    }
    return {
      answer: `Your attendance status today (${facts.todayStr}) is: ${facts.myTodayAttendance}.`,
      metricsUsed: ['Attendance']
    };
  }

  if (q.includes('department') && (q.includes('most') || q.includes('largest') || q.includes('biggest'))) {
    if (isExecOrHR) {
      return {
        answer: `The largest department is ${facts.largestDepartment}. Full breakdown: ${facts.departmentBreakdown}.`,
        metricsUsed: ['Department', 'Employee']
      };
    }
    return {
      answer: 'Cross-department headcount comparisons are restricted to HR and Executive Leadership.',
      metricsUsed: ['RBAC Policy']
    };
  }

  if (q.includes('pending') && q.includes('leave')) {
    if (isExecOrHR) {
      return {
        answer: `There are currently ${facts.pendingLeaveRequests} pending leave request(s) across Nexora awaiting review.`,
        metricsUsed: ['LeaveRequest']
      };
    }
    if (isDeptMgr) {
      return {
        answer: `Your team has ${facts.teamPendingLeaves} pending leave request(s) awaiting your decision.`,
        metricsUsed: ['LeaveRequest']
      };
    }
    return {
      answer: `Your current leave balances: ${facts.myLeaveBalances || 'N/A'}.`,
      metricsUsed: ['LeaveBalance']
    };
  }

  if (q.includes('job') || q.includes('opening') || q.includes('hiring')) {
    if (isExecOrHR) {
      return {
        answer: `Nexora has ${facts.activeJobOpenings} active job opening(s) and ${facts.candidatesAwaitingInterview} candidate(s) in Shortlisted/Interview stages.`,
        metricsUsed: ['JobOpening', 'Application']
      };
    }
    return {
      answer: 'Detailed recruitment pipeline metrics are available to HR and Executive Leadership.',
      metricsUsed: ['RBAC Policy']
    };
  }

  if (q.includes('candidate') || q.includes('interview')) {
    if (isExecOrHR) {
      return {
        answer: `There are ${facts.candidatesAwaitingInterview} candidate(s) currently awaiting or scheduled for interviews across ${facts.activeJobOpenings} open positions.`,
        metricsUsed: ['Application', 'Interview']
      };
    }
    return {
      answer: 'Candidate pipeline details are restricted to HR and authorized hiring reviewers.',
      metricsUsed: ['RBAC Policy']
    };
  }

  // General summary fallback
  if (isExecOrHR) {
    return {
      answer: `Here is your live authorized workforce snapshot (${facts.todayStr}): ${facts.totalEmployees} active employees, ${facts.presentToday} present today, ${facts.pendingLeaveRequests} pending leave requests, ${facts.activeJobOpenings} open jobs (${facts.candidatesAwaitingInterview} shortlisted/interviewing), and INR ${facts.monthlyGrossPayrollINR.toLocaleString('en-IN')} monthly gross payroll.`,
      metricsUsed: ['Employee', 'Attendance', 'LeaveRequest', 'JobOpening', 'SalaryStructure']
    };
  }
  if (isDeptMgr) {
    return {
      answer: `Your team snapshot (${facts.todayStr}): ${facts.teamSize} members, ${facts.teamPresentToday} present today, ${facts.teamPendingLeaves} pending leave approvals. Your personal leave balance: ${facts.myLeaveBalances}.`,
      metricsUsed: ['Employee', 'Attendance', 'LeaveRequest']
    };
  }
  return {
    answer: `Hello ${facts.employeeName}! Today (${facts.todayStr}), your attendance is "${facts.myTodayAttendance}". Leave balances: ${facts.myLeaveBalances}.`,
    metricsUsed: ['Attendance', 'LeaveBalance']
  };
}

router.post('/ask', async (req, res, next) => {
  try {
    const schema = z.object({
      question: z.string().min(2).max(500),
      useGemini: z.boolean().optional()
    });
    const { question, useGemini = false } = schema.parse(req.body);

    const facts = await gatherAuthorizedFacts(req.user);
    const ruleResult = answerRuleBased(question, facts);

    const apiKey = process.env.GEMINI_API_KEY;
    if (useGemini && apiKey) {
      try {
        const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
        const prompt = `You are HumaX Copilot for Nexora Digital Technologies (fictional demo company). Answer concisely using ONLY these verified authorized database facts—never invent numbers or expose unauthorized fields.\nAuthorized Facts:\n${JSON.stringify(facts, null, 2)}\nUser Question: ${question}`;
        const resp = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
        });
        const json = await resp.json();
        const aiText = json?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (aiText) {
          return res.json({
            mode: 'Gemini-Assisted (Grounded in Authorized DB Facts)',
            databaseFacts: ruleResult.answer,
            aiAdvice: aiText,
            metricsUsed: ruleResult.metricsUsed
          });
        }
      } catch (_err) {
        // Fallback below
      }
    }

    res.json({
      mode: 'Rule-Based Smart Analytics Mode',
      databaseFacts: ruleResult.answer,
      aiAdvice: null,
      geminiConfigured: Boolean(apiKey),
      metricsUsed: ruleResult.metricsUsed
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
