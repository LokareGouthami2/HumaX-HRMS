const express = require('express');
const bcrypt = require('bcryptjs');
const { z } = require('zod');
const prisma = require('../utils/prisma');
const { authenticate, authorizeRoles } = require('../middleware/auth');
const { addMonths, calculateSalaryBreakdown, computeRuleBasedSkillMatch, getISTDateParts } = require('../utils/hrHelpers');
const { logAudit } = require('../utils/audit');

const router = express.Router();
router.use(authenticate);

const STAGES = ['Applied', 'Screening', 'Shortlisted', 'Interview', 'Offer', 'Hired', 'Rejected'];

router.get('/', authorizeRoles('SUPER_ADMIN', 'HR_MANAGER', 'DEPARTMENT_MANAGER'), async (req, res, next) => {
  try {
    const [jobs, applications, interviews, departments, interviewers] = await Promise.all([
      prisma.jobOpening.findMany({
        include: { department: true, _count: { select: { applications: true } } },
        orderBy: { jobCode: 'asc' }
      }),
      prisma.application.findMany({
        include: {
          candidate: true,
          jobOpening: { include: { department: true } },
          interviews: {
            include: { interviewer: { select: { id: true, fullName: true, designation: true } } },
            orderBy: { scheduledAt: 'desc' }
          }
        },
        orderBy: [{ matchScore: 'desc' }, { id: 'asc' }]
      }),
      prisma.interview.findMany({
        include: {
          interviewer: { select: { id: true, fullName: true, designation: true } },
          application: { include: { candidate: true, jobOpening: true } }
        },
        orderBy: { scheduledAt: 'asc' }
      }),
      prisma.department.findMany({ orderBy: { code: 'asc' } }),
      prisma.employee.findMany({
        where: { employmentStatus: { not: 'Inactive' } },
        select: { id: true, employeeCode: true, fullName: true, designation: true }
      })
    ]);

    const stageCounts = STAGES.map((stage) => ({
      stage,
      count: applications.filter((a) => a.stage === stage).length
    }));

    res.json({ jobs, applications, interviews, stageCounts, departments, interviewers });
  } catch (err) {
    next(err);
  }
});

router.post('/jobs', authorizeRoles('SUPER_ADMIN', 'HR_MANAGER'), async (req, res, next) => {
  try {
    const schema = z.object({
      title: z.string().min(2),
      departmentId: z.coerce.number().int().positive(),
      vacancies: z.coerce.number().int().min(1).default(1),
      experienceRange: z.string().min(1),
      salaryRange: z.string().min(1),
      skills: z.array(z.string()).min(1),
      description: z.string().min(10),
      employmentType: z.enum(['Full-Time', 'Internship']).default('Full-Time'),
      workMode: z.enum(['Hybrid', 'Office', 'Remote']).default('Hybrid')
    });
    const data = schema.parse(req.body);
    const count = await prisma.jobOpening.count();
    const jobCode = `JOB-${String(count + 1).padStart(3, '0')}`;

    const job = await prisma.jobOpening.create({
      data: {
        jobCode,
        title: data.title,
        departmentId: data.departmentId,
        vacancies: data.vacancies,
        experienceRange: data.experienceRange,
        salaryRange: data.salaryRange,
        skills: JSON.stringify(data.skills),
        description: data.description,
        employmentType: data.employmentType,
        workMode: data.workMode,
        status: 'Open'
      }
    });

    await logAudit({
      userId: req.user.id,
      action: 'CREATE_JOB_OPENING',
      entityType: 'JobOpening',
      entityId: job.id,
      details: `Opened ${job.jobCode}: ${job.title}.`
    });

    res.status(201).json({ job });
  } catch (err) {
    next(err);
  }
});

router.post('/candidates', authorizeRoles('SUPER_ADMIN', 'HR_MANAGER'), async (req, res, next) => {
  try {
    const schema = z.object({
      jobOpeningId: z.coerce.number().int().positive(),
      fullName: z.string().min(2),
      email: z.string().email(),
      education: z.string().min(2),
      experienceYears: z.coerce.number().min(0),
      skills: z.array(z.string()).min(1),
      expectedSalary: z.coerce.number().int().min(5000),
      resumeSummary: z.string().min(10)
    });
    const data = schema.parse(req.body);

    const job = await prisma.jobOpening.findUnique({ where: { id: data.jobOpeningId } });
    if (!job) return res.status(404).json({ error: 'Job opening not found.' });

    const jobSkills = JSON.parse(job.skills);
    const match = computeRuleBasedSkillMatch(jobSkills, data.skills);
    const { dateStr } = getISTDateParts(new Date());
    const count = await prisma.candidate.count();
    const candidateCode = `CND-${String(count + 1).padStart(3, '0')}`;

    const application = await prisma.$transaction(async (tx) => {
      const candidate = await tx.candidate.create({
        data: {
          candidateCode,
          fullName: data.fullName,
          email: data.email.toLowerCase(),
          education: data.education,
          experienceYears: data.experienceYears,
          skills: JSON.stringify(data.skills),
          expectedSalary: data.expectedSalary,
          resumeSummary: data.resumeSummary
        }
      });

      return tx.application.create({
        data: {
          jobOpeningId: job.id,
          candidateId: candidate.id,
          stage: 'Applied',
          matchScore: match.score,
          matchDetails: JSON.stringify(match.matched),
          appliedAt: dateStr
        },
        include: { candidate: true, jobOpening: true }
      });
    });

    res.status(201).json({ application });
  } catch (err) {
    next(err);
  }
});

router.patch('/applications/:id/stage', authorizeRoles('SUPER_ADMIN', 'HR_MANAGER'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const schema = z.object({
      stage: z.enum(['Applied', 'Screening', 'Shortlisted', 'Interview', 'Offer', 'Hired', 'Rejected']),
      interviewFeedback: z.string().optional(),
      offerSalary: z.coerce.number().int().optional()
    });
    const data = schema.parse(req.body);

    const updated = await prisma.application.update({
      where: { id },
      data: {
        stage: data.stage,
        ...(data.interviewFeedback !== undefined ? { interviewFeedback: data.interviewFeedback } : {}),
        ...(data.offerSalary !== undefined ? { offerSalary: data.offerSalary } : {})
      },
      include: { candidate: true, jobOpening: true }
    });

    await logAudit({
      userId: req.user.id,
      action: 'UPDATE_CANDIDATE_STAGE',
      entityType: 'Application',
      entityId: id,
      details: `Moved ${updated.candidate.fullName} (${updated.jobOpening.title}) to ${data.stage}.`
    });

    res.json({ application: updated });
  } catch (err) {
    next(err);
  }
});

router.post('/interviews', authorizeRoles('SUPER_ADMIN', 'HR_MANAGER'), async (req, res, next) => {
  try {
    const schema = z.object({
      applicationId: z.coerce.number().int().positive(),
      interviewerId: z.coerce.number().int().positive(),
      scheduledAt: z.string().min(10),
      mode: z.string().default('Video Call'),
      roundName: z.string().default('Technical Panel')
    });
    const data = schema.parse(req.body);

    const interview = await prisma.$transaction(async (tx) => {
      const created = await tx.interview.create({
        data: {
          applicationId: data.applicationId,
          interviewerId: data.interviewerId,
          scheduledAt: new Date(data.scheduledAt),
          mode: data.mode,
          roundName: data.roundName,
          status: 'Scheduled'
        }
      });

      await tx.application.update({
        where: { id: data.applicationId },
        data: { stage: 'Interview' }
      });

      return created;
    });

    res.status(201).json({ interview });
  } catch (err) {
    next(err);
  }
});

router.patch('/interviews/:id', authorizeRoles('SUPER_ADMIN', 'HR_MANAGER', 'DEPARTMENT_MANAGER'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const schema = z.object({
      status: z.enum(['Scheduled', 'Completed', 'Cancelled']).optional(),
      feedback: z.string().optional(),
      rating: z.coerce.number().int().min(1).max(5).optional()
    });
    const data = schema.parse(req.body);
    const updated = await prisma.interview.update({ where: { id }, data });
    res.json({ interview: updated });
  } catch (err) {
    next(err);
  }
});

router.post('/applications/:id/convert', authorizeRoles('SUPER_ADMIN', 'HR_MANAGER'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const app = await prisma.application.findUnique({
      where: { id },
      include: { candidate: true, jobOpening: { include: { department: true } } }
    });

    if (!app) return res.status(404).json({ error: 'Application not found.' });
    if (app.convertedEmployeeId) {
      return res.status(409).json({ error: 'Duplicate conversion prevented: candidate has already been converted to an employee.' });
    }
    if (app.stage !== 'Hired' && app.stage !== 'Offer') {
      return res.status(400).json({ error: 'Candidate must be in Offer or Hired stage before employee conversion.' });
    }

    const { dateStr: todayStr, year: currentYear } = getISTDateParts(new Date());
    const nameParts = app.candidate.fullName.trim().split(/\s+/);
    const firstName = nameParts[0];
    const lastName = nameParts.slice(1).join(' ') || 'Nexora';
    const empCount = await prisma.employee.count();
    const employeeCode = `NX${String(empCount + 1).padStart(3, '0')}`;
    const corporateEmail = `${firstName.toLowerCase()}.${lastName.toLowerCase().replace(/\s+/g, '')}@nexora.example`;
    const initials = `${firstName[0]}${lastName[0]}`.toUpperCase();
    const monthlyGross = app.offerSalary || app.candidate.expectedSalary || 45000;
    const passwordHash = await bcrypt.hash('Nexora@2026', 10);

    // Pick department head as manager if available
    let managerId = null;
    if (app.jobOpening.department.headCode) {
      const head = await prisma.employee.findUnique({ where: { employeeCode: app.jobOpening.department.headCode } });
      managerId = head?.id || null;
    }

    const employee = await prisma.$transaction(async (tx) => {
      const emp = await tx.employee.create({
        data: {
          employeeCode,
          firstName,
          lastName,
          fullName: app.candidate.fullName,
          email: corporateEmail,
          avatarInitials: initials,
          avatarColor: '#10B981',
          dateOfBirth: '1998-05-12',
          city: 'Bengaluru',
          emergencyContactName: `${lastName} Family Contact (Demo)`,
          emergencyContactPhone: '+91-90000-88888 (Demo)',
          departmentId: app.jobOpening.departmentId,
          designation: app.jobOpening.title,
          managerId,
          employmentType: app.jobOpening.employmentType,
          joiningDate: todayStr,
          probationEndDate: addMonths(todayStr, 3),
          workLocation: app.jobOpening.workMode === 'Remote' ? 'Remote (Bengaluru)' : 'Nexora Innovation Campus, Bengaluru',
          workMode: app.jobOpening.workMode,
          employmentStatus: 'Probation',
          skills: app.candidate.skills,
          experienceSummary: `Hired via HumaX ATS for ${app.jobOpening.title}. ${app.candidate.resumeSummary}`,
          documentsMeta: JSON.stringify({
            offerLetter: { status: 'Verified', uploadedOn: todayStr, fileName: `${employeeCode}_Offer_Demo.pdf` },
            employmentAgreement: { status: 'Pending Review', uploadedOn: todayStr, fileName: `${employeeCode}_Agreement_Demo.pdf` },
            educationCertificate: { status: 'Pending Review', uploadedOn: todayStr, fileName: `${employeeCode}_Degree_Demo.pdf` },
            policyAcknowledgement: { status: 'Pending', acknowledgedOn: null }
          })
        }
      });

      const breakdown = calculateSalaryBreakdown(monthlyGross);
      await tx.salaryStructure.create({ data: { employeeId: emp.id, ...breakdown } });

      await tx.user.create({
        data: {
          email: corporateEmail,
          passwordHash,
          role: 'EMPLOYEE',
          isActive: true,
          employeeId: emp.id
        }
      });

      const policies = await tx.leavePolicy.findMany();
      for (const p of policies) {
        await tx.leaveBalance.create({
          data: {
            employeeId: emp.id,
            year: currentYear,
            leaveType: p.leaveType,
            totalDays: p.annualDays,
            usedDays: 0,
            pendingDays: 0,
            remainingDays: p.annualDays
          }
        });
      }

      const onboardingItems = [
        ['Offer acceptance', 'Documentation', 'HR Manager'],
        ['Employee profile completion', 'Self Service', emp.fullName],
        ['Document submission', 'Documentation', emp.fullName],
        ['Company policy acknowledgement', 'Compliance', emp.fullName],
        ['Laptop allocation', 'IT Assets', 'Operations Executive'],
        ['IT account setup', 'IT Setup', 'DevOps Engineer'],
        ['HR orientation', 'Culture', 'HR Executive']
      ];
      for (const [taskName, category, assignedTo] of onboardingItems) {
        await tx.onboardingTask.create({
          data: { employeeId: emp.id, taskName, category, assignedTo, dueDate: todayStr, status: 'Pending' }
        });
      }

      await tx.application.update({
        where: { id: app.id },
        data: { stage: 'Hired', convertedEmployeeId: emp.id }
      });

      return emp;
    });

    await logAudit({
      userId: req.user.id,
      action: 'CONVERT_CANDIDATE_TO_EMPLOYEE',
      entityType: 'Employee',
      entityId: employee.id,
      details: `Converted candidate ${app.candidate.fullName} into employee ${employee.employeeCode}.`
    });

    res.status(201).json({ employee, message: `Converted ${app.candidate.fullName} to employee ${employee.employeeCode}.` });
  } catch (err) {
    next(err);
  }
});

router.post('/applications/:id/summary', authorizeRoles('SUPER_ADMIN', 'HR_MANAGER', 'DEPARTMENT_MANAGER'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const app = await prisma.application.findUnique({
      where: { id },
      include: { candidate: true, jobOpening: true }
    });
    if (!app) return res.status(404).json({ error: 'Application not found.' });

    const jobSkills = JSON.parse(app.jobOpening.skills);
    const candSkills = JSON.parse(app.candidate.skills);
    const matched = JSON.parse(app.matchDetails || '[]');
    const missing = jobSkills.filter((s) => !matched.includes(s.toLowerCase()));

    const ruleSummary = `Rule-Based Skill Match: ${app.matchScore}% (${matched.length}/${jobSkills.length} required skills matched). Matched: ${matched.join(', ') || 'None'}. Missing/Unlisted: ${missing.join(', ') || 'None'}. Human review is required for all hiring decisions.`;

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.json({ mode: 'rule-based', summary: ruleSummary });
    }

    try {
      const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
      const prompt = `Summarize this job candidate objectively in 3 concise bullet points for an HR reviewer. Never recommend automatic rejection or infer personal traits.\nJob: ${app.jobOpening.title} (Required skills: ${jobSkills.join(', ')})\nCandidate experience: ${app.candidate.experienceYears} years, Education: ${app.candidate.education}, Skills: ${candSkills.join(', ')}\nResume summary: ${app.candidate.resumeSummary}`;
      const resp = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
      });
      const json = await resp.json();
      const aiText = json?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (aiText) {
        return res.json({ mode: 'gemini-assisted', summary: `${ruleSummary}\n\nAI Reviewer Brief:\n${aiText}` });
      }
    } catch (_e) {
      // Fall back cleanly
    }

    res.json({ mode: 'rule-based', summary: ruleSummary });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
