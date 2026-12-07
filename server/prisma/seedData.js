const DEPARTMENTS = [
  { code: 'EXEC', name: 'Executive Leadership', description: 'Company strategy, governance, and executive leadership', headCode: 'NX001' },
  { code: 'ENG', name: 'Engineering', description: 'Software engineering, AI/ML, cloud, QA, and data platforms', headCode: 'NX006' },
  { code: 'HR', name: 'Human Resources', description: 'Talent acquisition, people operations, onboarding, and culture', headCode: 'NX004' },
  { code: 'PROD', name: 'Product and Design', description: 'Product management, UX research, UI/UX, and visual design', headCode: 'NX016' },
  { code: 'SALES', name: 'Sales and Marketing', description: 'Business development, growth marketing, and customer success', headCode: 'NX012' },
  { code: 'FIN', name: 'Finance and Operations', description: 'Financial planning, payroll administration, and office operations', headCode: 'NX011' }
];

const MASTER_EMPLOYEES = [
  ['NX001', 'Arjun Mehta', 'EXEC', 'Founder and CEO', 150000, 'NONE', '2023-03-15', 'Hybrid'],
  ['NX002', 'Rahul Verma', 'EXEC', 'CTO', 130000, 'NX001', '2023-03-15', 'Hybrid'],
  ['NX003', 'Sneha Rao', 'EXEC', 'COO', 110000, 'NX001', '2023-03-15', 'Hybrid'],
  ['NX004', 'Priya Sharma', 'HR', 'HR Manager', 65000, 'NX001', '2023-04-03', 'Hybrid'],
  ['NX005', 'Kavya Reddy', 'HR', 'HR Executive', 35000, 'NX004', '2024-01-08', 'Office'],
  ['NX006', 'Aditya Kumar', 'ENG', 'Engineering Lead', 90000, 'NX002', '2023-04-10', 'Hybrid'],
  ['NX007', 'Neha Patel', 'ENG', 'Python Developer', 55000, 'NX006', '2024-02-12', 'Hybrid'],
  ['NX008', 'Rohan Das', 'ENG', 'React Developer', 45000, 'NX006', '2024-03-04', 'Remote'],
  ['NX009', 'Ananya Singh', 'PROD', 'UI/UX Designer', 50000, 'NX016', '2024-01-15', 'Hybrid'],
  ['NX010', 'Kiran Joshi', 'ENG', 'Data Analyst', 48000, 'NX006', '2024-05-06', 'Hybrid'],
  ['NX011', 'Divya Nair', 'FIN', 'Finance Manager', 70000, 'NX003', '2023-06-05', 'Office'],
  ['NX012', 'Vikram Shah', 'SALES', 'Sales Manager', 60000, 'NX003', '2023-07-03', 'Hybrid'],
  ['NX013', 'Aisha Khan', 'ENG', 'AI Engineer', 75000, 'NX006', '2024-06-10', 'Remote'],
  ['NX014', 'Nikhil Rao', 'ENG', 'QA Engineer', 40000, 'NX006', '2024-07-01', 'Office'],
  ['NX015', 'Pooja Shetty', 'HR', 'HR Recruiter', 32000, 'NX004', '2024-08-05', 'Office'],
  ['NX016', 'Meera Iyer', 'PROD', 'Product Manager', 85000, 'NX002', '2023-08-07', 'Hybrid'],
  ['NX017', 'Sanjay Gupta', 'ENG', 'Senior Backend Developer', 80000, 'NX006', '2023-09-04', 'Hybrid'],
  ['NX018', 'Ishita Roy', 'ENG', 'Full Stack Developer', 62000, 'NX006', '2024-04-08', 'Remote'],
  ['NX019', 'Varun Bhat', 'ENG', 'DevOps Engineer', 70000, 'NX006', '2024-05-13', 'Hybrid'],
  ['NX020', 'Riya Malhotra', 'ENG', 'Frontend Developer', 48000, 'NX006', '2024-09-02', 'Hybrid'],
  ['NX021', 'Akash Jain', 'ENG', 'Software Engineer', 52000, 'NX006', '2024-09-16', 'Office'],
  ['NX022', 'Tanvi Kulkarni', 'ENG', 'ML Engineer', 68000, 'NX006', '2024-10-07', 'Remote'],
  ['NX023', 'Harish Gowda', 'ENG', 'Database Engineer', 60000, 'NX006', '2024-10-21', 'Hybrid'],
  ['NX024', 'Simran Kaur', 'ENG', 'Automation Test Engineer', 46000, 'NX006', '2024-11-04', 'Hybrid'],
  ['NX025', 'Deepak Sinha', 'ENG', 'Cloud Engineer', 65000, 'NX006', '2024-11-18', 'Remote'],
  ['NX026', 'Nandini Rao', 'ENG', 'Junior Python Developer', 32000, 'NX006', '2025-01-06', 'Office'],
  ['NX027', 'Abhishek Mishra', 'ENG', 'Mobile App Developer', 55000, 'NX006', '2025-01-20', 'Hybrid'],
  ['NX028', 'Sahana Murthy', 'ENG', 'Data Engineer', 62000, 'NX006', '2025-02-03', 'Hybrid'],
  ['NX029', 'Yash Agarwal', 'ENG', 'Security Engineer', 70000, 'NX006', '2025-02-17', 'Hybrid'],
  ['NX030', 'Snehal Desai', 'ENG', 'Software Developer', 44000, 'NX006', '2025-03-03', 'Remote'],
  ['NX031', 'Pranav Menon', 'ENG', 'Technical Support Engineer', 35000, 'NX006', '2025-03-17', 'Office'],
  ['NX032', 'Lakshmi Hegde', 'ENG', 'BI Developer', 52000, 'NX006', '2025-04-07', 'Hybrid'],
  ['NX033', 'Siddharth Bose', 'ENG', 'Software Engineering Intern', 18000, 'NX006', '2026-11-02', 'Office'],
  ['NX034', 'Anjali Bhat', 'HR', 'HR Operations Associate', 30000, 'NX004', '2025-05-05', 'Office'],
  ['NX035', 'Devika Suresh', 'PROD', 'Product Designer', 58000, 'NX016', '2024-06-03', 'Hybrid'],
  ['NX036', 'Aravind Reddy', 'PROD', 'UX Researcher', 48000, 'NX016', '2025-06-02', 'Hybrid'],
  ['NX037', 'Nisha Kapoor', 'PROD', 'Graphic Designer', 38000, 'NX016', '2025-07-07', 'Remote'],
  ['NX038', 'Karthik Pai', 'PROD', 'Product Analyst', 55000, 'NX016', '2025-08-04', 'Hybrid'],
  ['NX039', 'Rakesh Kumar', 'SALES', 'Business Development Executive', 40000, 'NX012', '2024-02-05', 'Hybrid'],
  ['NX040', 'Shreya Gupta', 'SALES', 'Digital Marketing Specialist', 42000, 'NX012', '2024-04-15', 'Remote'],
  ['NX041', 'Aman Singh', 'SALES', 'Account Executive', 45000, 'NX012', '2025-01-13', 'Hybrid'],
  ['NX042', 'Preethi Nair', 'SALES', 'Content Strategist', 38000, 'NX012', '2025-05-12', 'Remote'],
  ['NX043', 'Mohit Bansal', 'SALES', 'Customer Success Executive', 36000, 'NX012', '2025-08-18', 'Office'],
  ['NX044', 'Anusha Rao', 'SALES', 'Marketing Associate', 30000, 'NX012', '2026-10-05', 'Hybrid'],
  ['NX045', 'Suresh Pillai', 'FIN', 'Accountant', 42000, 'NX011', '2024-01-08', 'Office'],
  ['NX046', 'Bhavana Reddy', 'FIN', 'Payroll Executive', 38000, 'NX011', '2024-08-12', 'Office'],
  ['NX047', 'Naveen Kumar', 'FIN', 'Operations Executive', 35000, 'NX011', '2025-03-10', 'Office'],
  ['NX048', 'Madhuri Joshi', 'FIN', 'Administration Associate', 28000, 'NX011', '2026-11-09', 'Office']
];

const CITIES = ['Bengaluru', 'Pune', 'Hyderabad', 'Chennai', 'Mumbai', 'Kochi', 'Mysuru', 'Jaipur'];
const AVATAR_COLORS = ['#6366F1', '#8B5CF6', '#10B981', '#0EA5E9', '#F59E0B', '#EC4899', '#14B8A6'];

const SKILLS_BY_DEPT = {
  EXEC: ['Strategic Planning', 'Operations', 'Product Vision', 'Leadership'],
  ENG: ['JavaScript', 'Python', 'SQL', 'REST APIs', 'System Design', 'Git'],
  HR: ['Talent Acquisition', 'Employee Relations', 'HR Operations', 'Onboarding'],
  PROD: ['Figma', 'User Research', 'Product Strategy', 'Wireframing', 'Analytics'],
  SALES: ['B2B Sales', 'CRM', 'Lead Generation', 'Client Presentations'],
  FIN: ['Financial Accounting', 'Payroll Processing', 'Budgeting', 'Vendor Operations']
};

const DESIGNATION_SKILLS = {
  'Python Developer': ['Python', 'FastAPI', 'SQL', 'REST APIs'],
  'Junior Python Developer': ['Python', 'SQL', 'Flask', 'Git'],
  'React Developer': ['React', 'JavaScript', 'CSS', 'HTML'],
  'Frontend Developer': ['React', 'JavaScript', 'TypeScript', 'CSS'],
  'AI Engineer': ['Python', 'Machine Learning', 'LLMs', 'APIs'],
  'ML Engineer': ['Python', 'Scikit-Learn', 'PyTorch', 'Data Pipelines'],
  'DevOps Engineer': ['Linux', 'CI/CD', 'Monitoring', 'Cloud Infra'],
  'Cloud Engineer': ['Cloud Architecture', 'Networking', 'Automation', 'Security'],
  'QA Engineer': ['Test Planning', 'API Testing', 'Bug Tracking', 'Regression'],
  'Automation Test Engineer': ['Playwright', 'Selenium', 'JavaScript', 'CI Testing']
};

const JOB_OPENINGS = [
  {
    jobCode: 'JOB-001',
    title: 'Python Developer',
    deptCode: 'ENG',
    vacancies: 2,
    experienceRange: '1-3 years',
    salaryRange: 'INR 4-7 LPA',
    skills: ['Python', 'SQL', 'FastAPI', 'REST APIs'],
    description: 'Design and build scalable backend microservices and data APIs for Nexora enterprise SaaS products.',
    employmentType: 'Full-Time',
    workMode: 'Hybrid'
  },
  {
    jobCode: 'JOB-002',
    title: 'AI Engineer',
    deptCode: 'ENG',
    vacancies: 1,
    experienceRange: '1-3 years',
    salaryRange: 'INR 6-10 LPA',
    skills: ['Python', 'Machine Learning', 'LLMs', 'APIs'],
    description: 'Develop applied ML workflows, document intelligence pipelines, and assistant tooling.',
    employmentType: 'Full-Time',
    workMode: 'Hybrid'
  },
  {
    jobCode: 'JOB-003',
    title: 'React Developer',
    deptCode: 'ENG',
    vacancies: 2,
    experienceRange: '0-2 years',
    salaryRange: 'INR 3.5-6 LPA',
    skills: ['React', 'JavaScript', 'HTML', 'CSS'],
    description: 'Build responsive, accessible enterprise dashboards and interactive client workflows.',
    employmentType: 'Full-Time',
    workMode: 'Hybrid'
  },
  {
    jobCode: 'JOB-004',
    title: 'Business Development Executive',
    deptCode: 'SALES',
    vacancies: 1,
    experienceRange: '0-2 years',
    salaryRange: 'INR 3-5 LPA',
    skills: ['Communication', 'CRM', 'Sales'],
    description: 'Drive inbound/outbound B2B pipeline, schedule product demos, and manage CRM follow-ups.',
    employmentType: 'Full-Time',
    workMode: 'Hybrid'
  },
  {
    jobCode: 'JOB-005',
    title: 'HR Intern',
    deptCode: 'HR',
    vacancies: 1,
    experienceRange: 'Fresher',
    salaryRange: 'INR 12000 monthly stipend',
    skills: ['Recruitment', 'Excel', 'Communication'],
    description: 'Support campus outreach, candidate coordination, onboarding documentation, and HR records.',
    employmentType: 'Internship',
    workMode: 'Office'
  }
];

const CANDIDATES_BY_JOB = {
  'JOB-001': [
    ['Aarav Sharma', 'B.Tech CSE', 2.2, ['Python', 'SQL', 'FastAPI', 'REST APIs'], 52000, 'Shortlisted', 'Built high-throughput REST APIs using FastAPI and PostgreSQL.'],
    ['Diya Nair', 'MCA', 1.8, ['Python', 'SQL', 'Django', 'REST APIs'], 48000, 'Interview', 'Backend developer experienced in Python automation and relational schema design.'],
    ['Kunal Deshmukh', 'B.E. IT', 2.5, ['Python', 'FastAPI', 'SQL', 'Git'], 55000, 'Offer', 'Strong API design portfolio and experience optimizing SQL queries.'],
    ['Megha Krishnan', 'B.Tech ECE', 1.2, ['Python', 'Flask', 'SQL'], 40000, 'Screening', 'Transitioned from data scripting to backend web services.'],
    ['Rohan Kulkarni', 'B.Sc CS', 3.0, ['Python', 'FastAPI', 'REST APIs', 'SQL'], 58000, 'Hired', 'Lead backend contributor on an inventory SaaS platform.'],
    ['Tanya Verma', 'B.Tech CSE', 1.0, ['Python', 'HTML', 'CSS'], 38000, 'Applied', 'Recent graduate with internship experience in Python scripting.'],
    ['Varun Hegde', 'B.E. CSE', 2.0, ['Java', 'SQL', 'REST APIs'], 46000, 'Rejected', 'Strong SQL skills, primarily worked in Java rather than Python.']
  ],
  'JOB-002': [
    ['Ishan Chatterjee', 'M.Tech AI', 2.4, ['Python', 'Machine Learning', 'LLMs', 'APIs'], 78000, 'Interview', 'Implemented RAG pipelines and structured evaluation suites for enterprise search.'],
    ['Sanya Kapoor', 'B.Tech Data Science', 1.5, ['Python', 'Machine Learning', 'APIs'], 62000, 'Shortlisted', 'Developed classification models and FastAPI inference endpoints.'],
    ['Nitin Menon', 'B.Tech CSE', 2.8, ['Python', 'LLMs', 'Machine Learning', 'APIs'], 80000, 'Offer', 'Built production NLP summarization tools and vector retrieval APIs.'],
    ['Pooja Bansal', 'M.Sc Statistics', 1.2, ['Python', 'Machine Learning', 'SQL'], 58000, 'Screening', 'Strong statistical modeling and scikit-learn background.'],
    ['Vivek Iyer', 'B.Tech CSE', 2.0, ['Python', 'LLMs', 'APIs'], 70000, 'Applied', 'Created prompt evaluation harnesses and REST model gateways.'],
    ['Ritika Joshi', 'B.E. IT', 1.6, ['Python', 'Data Analysis', 'APIs'], 60000, 'Applied', 'Analytics engineer exploring applied LLM workflows.'],
    ['Arjun Dasgupta', 'B.Tech ECE', 0.8, ['Python', 'Excel'], 50000, 'Rejected', 'Entry-level applicant lacking ML and API deployment experience.']
  ],
  'JOB-003': [
    ['Neha Srivastava', 'B.Tech IT', 1.5, ['React', 'JavaScript', 'HTML', 'CSS'], 45000, 'Interview', 'Built responsive SaaS dashboards and reusable component libraries in React.'],
    ['Gaurav Tiwari', 'BCA', 1.0, ['React', 'JavaScript', 'CSS', 'HTML'], 38000, 'Shortlisted', 'Created interactive analytics views and accessible form controls.'],
    ['Shruti Rao', 'B.E. CSE', 2.0, ['React', 'JavaScript', 'HTML', 'CSS'], 48000, 'Offer', 'Frontend specialist focused on state management and clean CSS architecture.'],
    ['Manish Shetty', 'B.Tech CSE', 0.6, ['React', 'JavaScript', 'HTML'], 32000, 'Screening', 'Completed two frontend internships building React SPAs.'],
    ['Aditi Goyal', 'MCA', 1.3, ['JavaScript', 'HTML', 'CSS', 'React'], 40000, 'Applied', 'Strong UI implementation skills and REST API integration experience.'],
    ['Pratiksha Kale', 'B.Sc IT', 0.9, ['HTML', 'CSS', 'JavaScript'], 30000, 'Applied', 'Solid web fundamentals, learning React hooks and routing.'],
    ['Saurabh Mishra', 'B.Com', 1.0, ['HTML', 'WordPress'], 28000, 'Rejected', 'Experience centered on CMS templates rather than React applications.']
  ],
  'JOB-004': [
    ['Kabir Malhotra', 'MBA Marketing', 1.5, ['Communication', 'CRM', 'Sales'], 38000, 'Shortlisted', 'Managed B2B SaaS outbound cadence and CRM pipeline hygiene.'],
    ['Ankita Deshpande', 'BBA', 1.2, ['Communication', 'Sales', 'CRM'], 35000, 'Interview', 'Exceeded quarterly demo booking targets at a regional IT consultancy.'],
    ['Rajeshwari Pillai', 'MBA', 2.0, ['Sales', 'CRM', 'Communication'], 42000, 'Applied', 'Strong client discovery and proposal presentation background.'],
    ['Siddhant Jain', 'B.Com', 0.8, ['Communication', 'Sales'], 30000, 'Screening', 'Energetic inside-sales associate experienced in cold outreach.'],
    ['Niharika Sen', 'BBA', 1.0, ['CRM', 'Communication', 'Excel'], 33000, 'Applied', 'Managed lead qualification workflows in HubSpot.'],
    ['Yuvraj Chauhan', 'B.A.', 1.4, ['Sales', 'Communication', 'CRM'], 36000, 'Interview', 'Led field and virtual software demos for SMB accounts.'],
    ['Deepali Shah', 'B.Sc', 0.5, ['Excel'], 26000, 'Rejected', 'Lacks direct B2B sales and CRM exposure.']
  ],
  'JOB-005': [
    ['Rhea Fernandes', 'MBA HR (Pursuing)', 0.0, ['Recruitment', 'Excel', 'Communication'], 12000, 'Shortlisted', 'College placement coordinator skilled in scheduling and Excel tracking.'],
    ['Ananya Kulkarni', 'BBA HR', 0.2, ['Recruitment', 'Communication', 'Excel'], 12000, 'Interview', 'Completed 2-month HR volunteer stint managing candidate screening sheets.'],
    ['Harshita Agarwal', 'B.Com', 0.0, ['Excel', 'Communication', 'Recruitment'], 12000, 'Applied', 'Strong organizational skills and interest in talent operations.'],
    ['Keshav Bhat', 'BBA', 0.3, ['Communication', 'Excel'], 12000, 'Screening', 'Assisted university career cell with employer outreach.'],
    ['Pallavi Nair', 'BA Psychology', 0.0, ['Communication', 'Recruitment', 'Excel'], 12000, 'Applied', 'Focused on organizational psychology and employee engagement.'],
    ['Shubham Verma', 'B.Com', 0.0, ['Excel', 'Communication'], 12000, 'Applied', 'Proficient in spreadsheets and administrative coordination.'],
    ['Tarun Khanna', 'B.Tech', 0.0, ['C++'], 12000, 'Rejected', 'Technical graduate applying broadly without HR domain interest.']
  ]
};

const ANNOUNCEMENTS = [
  {
    title: 'Monthly Company Town Hall — Q4 Priorities & Product Roadmap',
    content: 'Join Arjun Mehta, Rahul Verma, and Sneha Rao this Friday at 4:00 PM IST in the Main Auditorium (and live stream for remote staff) for our monthly Nexora Town Hall covering Q4 product milestones and customer launches.',
    category: 'Company Event',
    priority: 'High',
    isPinned: true
  },
  {
    title: 'Mandatory Security Awareness & Data Hygiene Training',
    content: 'All employees must complete the Q4 Security Awareness module covering password hygiene, phishing defense, and client data handling before the end of the month.',
    category: 'Compliance & IT',
    priority: 'High',
    isPinned: true
  },
  {
    title: 'Nexora Employee Wellness & Ergonomics Program',
    content: 'We are introducing monthly wellness check-ins, ergonomic workstation reimbursements for hybrid staff, and guided mindfulness sessions every Wednesday at 5:15 PM IST.',
    category: 'Wellness',
    priority: 'Normal',
    isPinned: false
  },
  {
    title: 'Upcoming Company Holiday Notification',
    content: 'Please check the Nexora Holiday Calendar for upcoming festival and national holidays. Ensure sprint handovers and client coverage plans are updated in advance.',
    category: 'Policy & Holiday',
    priority: 'Normal',
    isPinned: false
  },
  {
    title: 'Warm Welcome to Our Newest Nexora Team Members!',
    content: 'Let us warmly welcome Anusha Rao (Marketing Associate), Siddharth Bose (Software Engineering Intern), and Madhuri Joshi (Administration Associate) to Nexora.',
    category: 'People & Culture',
    priority: 'Normal',
    isPinned: false
  },
  {
    title: 'Quarterly Performance Review & Goal Check-In Reminder',
    content: 'Employees and reporting managers are requested to update goal completion percentages and submit quarterly self-assessments in HumaX Performance by the 20th.',
    category: 'Performance',
    priority: 'High',
    isPinned: false
  }
];

const HOLIDAYS = [
  { date: '2026-08-15', name: 'Independence Day', type: 'National' },
  { date: '2026-09-14', name: 'Ganesh Chaturthi', type: 'Festival' },
  { date: '2026-10-02', name: 'Gandhi Jayanti', type: 'National' },
  { date: '2026-10-20', name: 'Dussehra / Vijayadashami', type: 'Festival' },
  { date: '2026-11-01', name: 'Karnataka Rajyotsava', type: 'Regional' },
  { date: '2026-11-08', name: 'Diwali (Deepavali)', type: 'Festival' },
  { date: '2026-12-25', name: 'Christmas Day', type: 'Company Holiday' },
  { date: '2027-01-01', name: 'New Year Day', type: 'Company Holiday' },
  { date: '2027-01-26', name: 'Republic Day', type: 'National' },
  { date: '2027-03-15', name: 'Nexora Foundation Day', type: 'Company Holiday' }
];

module.exports = {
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
};
