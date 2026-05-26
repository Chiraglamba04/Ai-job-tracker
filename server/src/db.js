const { Pool } = require('pg');
require('dotenv').config();

const isProduction = process.env.NODE_ENV === 'production';

let pool;

if (process.env.DATABASE_URL) {
  pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: isProduction ? { rejectUnauthorized: false } : false
  });
} else {
  pool = new Pool({
    user: process.env.PGUSER || 'postgres',
    password: process.env.PGPASSWORD || 'password123',
    host: process.env.PGHOST || 'localhost',
    port: parseInt(process.env.PGPORT || '5432'),
    database: process.env.PGDATABASE || 'job_tracker',
    ssl: isProduction ? { rejectUnauthorized: false } : false
  });
}

// Global hook flags for active mock fallback in development
let useFallback = false;

// -------------------------------------------------------------
// HIGH-FIDELITY IN-MEMORY MOCK DATABASE SIMULATOR
// -------------------------------------------------------------
let users = [
  {
    id: 1,
    email: 'demo@example.com',
    password_hash: '$2a$10$eImiTXuWV5MihDxWymrVXO.dK86uU/t1o7aJ9GfH2k2z1BfUoB/6e', // bcrypt hash of "password123"
    name: 'Demo Applicant',
    created_at: new Date()
  }
];

let applications = [
  {
    id: 1,
    user_id: 1,
    company: 'Google',
    role: 'Senior Frontend Engineer',
    salary_range: '$140,000 - $180,000',
    jd_link: 'https://careers.google.com/jobs/results/123456',
    date_applied: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    notes: 'Had a coffee chat with a staff engineer. The team works on Angular & React search consoles.',
    status: 'Wishlist',
    column_order: 0,
    resume_match_score: 88,
    resume_feedback: {
      missingKeywords: ["Redux Toolkit", "Web Workers", "Core Web Vitals"],
      matchedKeywords: ["React", "TypeScript", "Tailwind CSS", "Web Performance"],
      suggestions: [
        "Elaborate on performance tuning you performed on previous React projects.",
        "Incorporate Web Workers into a mock project or show familiarity with multi-threading.",
        "Highlight optimizing CLS and LCP metric indicators."
      ]
    },
    created_at: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
    updated_at: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000)
  },
  {
    id: 2,
    user_id: 1,
    company: 'Stripe',
    role: 'Software Engineer (API Platform)',
    salary_range: '$150,000 - $190,000',
    jd_link: 'https://stripe.com/jobs/results/stripe-api',
    date_applied: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    notes: 'Applied online via referral from college alumnus. Highly focused on clean REST/GraphQL principles.',
    status: 'Applied',
    column_order: 0,
    resume_match_score: 72,
    resume_feedback: {
      missingKeywords: ["Ruby on Rails", "Distributed Systems", "Idempotency"],
      matchedKeywords: ["Node.js", "Express", "PostgreSQL", "REST APIs"],
      suggestions: [
        "Add Rails exposure or explain how you write clean backend services in Node.",
        "State experience designing highly available system schemas.",
        "Add a project referencing handling payment integrations or idempotency keys."
      ]
    },
    created_at: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000),
    updated_at: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000)
  },
  {
    id: 3,
    user_id: 1,
    company: 'Netflix',
    role: 'UI Engineer (Growth)',
    salary_range: '$180,000 - $220,000',
    jd_link: 'https://netflix.com/careers/ui-growth',
    date_applied: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    notes: 'First round technical screen scheduled. Spoke with recruiter. They use React and Node for microservices.',
    status: 'Interview',
    column_order: 0,
    resume_match_score: 95,
    resume_feedback: {
      missingKeywords: ["A/B Testing", "GraphQL Client"],
      matchedKeywords: ["React 18", "Next.js", "Tailwind CSS", "Aesthetics", "Performance"],
      suggestions: [
        "Perfect match. Accentuate your knowledge of user acquisition analytics.",
        "Highlight deep knowledge of server-side components (Next.js 13+ RSC).",
        "Explain experience building custom visual elements and design systems."
      ]
    },
    created_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
    updated_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000)
  },
  {
    id: 4,
    user_id: 1,
    company: 'Airbnb',
    role: 'Fullstack Engineer',
    salary_range: '$160,000 - $200,000',
    jd_link: 'https://airbnb.com/careers/fullstack',
    date_applied: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    notes: 'Virtual onsite completed. Received verbal offer from the hiring manager! Awaiting official letter.',
    status: 'Offer',
    column_order: 0,
    resume_match_score: 91,
    resume_feedback: {
      missingKeywords: ["Next.js", "Serverless Architecture"],
      matchedKeywords: ["React", "PostgreSQL", "Express", "Node.js", "JWT Auth"],
      suggestions: [
        "Mention deploying to Vercel/AWS Lambdas.",
        "Document scale constraints from PostgreSQL.",
        "Showcase animations and layout details in portfolio."
      ]
    },
    created_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
    updated_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000)
  },
  {
    id: 5,
    user_id: 1,
    company: 'Amazon',
    role: 'Systems Developer',
    salary_range: '$130,000 - $160,000',
    jd_link: 'https://amazon.jobs/systems-dev',
    date_applied: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    notes: 'Automated resume screening rejection. Seems they wanted heavy C++/Java systems backgrounds.',
    status: 'Rejected',
    column_order: 0,
    resume_match_score: 45,
    resume_feedback: {
      missingKeywords: ["C++", "Java", "Docker", "Linux Kernel", "Bash"],
      matchedKeywords: ["Node.js", "PostgreSQL"],
      suggestions: [
        "This role requires deep systems programming (C++/Java). Pivot to web applications or software engineer tracks.",
        "Ensure Linux systems administration is added to skills section.",
        "Add networking or systems projects."
      ]
    },
    created_at: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000),
    updated_at: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000)
  }
];

let reminders = [];

// Helper function to intercept queries and mock data returns
function executeMemoryQuery(text, params) {
  const query = text.trim().replace(/\s+/g, ' ');
  console.log(`[DB MEMORY-SIMULATOR] Intercepting Query: "${query}"`);

  // 1. SELECT * FROM users WHERE email = $1
  if (query.includes('SELECT * FROM users WHERE email = $1')) {
    const email = params[0].toLowerCase().trim();
    const user = users.find(u => u.email === email);
    return { rows: user ? [user] : [] };
  }

  // 2. INSERT INTO users (email, password_hash, name) RETURNING
  if (query.includes('INSERT INTO users')) {
    const email = params[0].toLowerCase().trim();
    const password_hash = params[1];
    const name = params[2].trim();
    const newUser = {
      id: users.length + 1,
      email,
      password_hash,
      name,
      created_at: new Date()
    };
    users.push(newUser);
    return { rows: [newUser] };
  }

  // 3. SELECT id, email, name FROM users WHERE id = $1
  if (query.includes('SELECT id, email, name, created_at FROM users WHERE id = $1')) {
    const id = parseInt(params[0]);
    const user = users.find(u => u.id === id);
    return { rows: user ? [user] : [] };
  }

  // 4. SELECT * FROM applications WHERE user_id = $1 ORDER BY status, column_order
  if (query.includes('SELECT * FROM applications WHERE user_id = $1')) {
    const userId = parseInt(params[0]);
    const list = applications.filter(a => a.user_id === userId);
    return { rows: list };
  }

  // 5. MAX(column_order) next order index
  if (query.includes('SELECT COALESCE(MAX(column_order), -1) + 1 AS next_order')) {
    const userId = parseInt(params[0]);
    const status = params[1];
    const stageApps = applications.filter(a => a.user_id === userId && a.status === status);
    const maxOrder = stageApps.reduce((max, app) => Math.max(max, app.column_order), -1);
    return { rows: [{ next_order: maxOrder + 1 }] };
  }

  // 6. INSERT INTO applications
  if (query.includes('INSERT INTO applications')) {
    const newApp = {
      id: applications.length + 1,
      user_id: params[0],
      company: params[1],
      role: params[2],
      salary_range: params[3],
      jd_link: params[4],
      date_applied: params[5],
      notes: params[6],
      status: params[7],
      column_order: params[8],
      resume_match_score: params[9],
      resume_feedback: params[10] ? JSON.parse(params[10]) : null,
      created_at: new Date(),
      updated_at: new Date()
    };
    applications.push(newApp);
    return { rows: [newApp] };
  }

  // 7. SELECT * FROM applications WHERE id = $1 AND user_id = $2
  if (query.includes('SELECT * FROM applications WHERE id = $1 AND user_id = $2')) {
    const id = parseInt(params[0]);
    const userId = parseInt(params[1]);
    const app = applications.find(a => a.id === id && a.user_id === userId);
    return { rows: app ? [app] : [] };
  }

  // 8. UPDATE applications SET details (including feedback score updates)
  if (query.includes('UPDATE applications SET company = $1, role = $2')) {
    const company = params[0];
    const role = params[1];
    const salary_range = params[2];
    const jd_link = params[3];
    const date_applied = params[4];
    const notes = params[5];
    const status = params[6];
    const column_order = parseInt(params[7]);
    const resume_match_score = params[8];
    const resume_feedback = params[9] ? JSON.parse(params[9]) : null;
    const id = parseInt(params[10]);
    const userId = parseInt(params[11]);

    const idx = applications.findIndex(a => a.id === id && a.user_id === userId);
    if (idx !== -1) {
      applications[idx] = {
        ...applications[idx],
        company,
        role,
        salary_range,
        jd_link,
        date_applied,
        notes,
        status,
        column_order,
        resume_match_score,
        resume_feedback,
        updated_at: new Date()
      };
      return { rows: [applications[idx]] };
    }
    return { rows: [] };
  }

  // 9. Batch reorders drag updates
  if (query.includes('UPDATE applications SET status = $1, column_order = $2 WHERE id = $3 AND user_id = $4')) {
    const status = params[0];
    const column_order = parseInt(params[1]);
    const id = parseInt(params[2]);
    const userId = parseInt(params[3]);

    const idx = applications.findIndex(a => a.id === id && a.user_id === userId);
    if (idx !== -1) {
      applications[idx] = {
        ...applications[idx],
        status,
        column_order,
        updated_at: new Date()
      };
    }
    return { rows: [] };
  }

  // 10. DELETE FROM applications
  if (query.includes('DELETE FROM applications WHERE id = $1 AND user_id = $2')) {
    const id = parseInt(params[0]);
    const userId = parseInt(params[1]);
    const idx = applications.findIndex(a => a.id === id && a.user_id === userId);
    if (idx !== -1) {
      const deleted = applications.splice(idx, 1)[0];
      return { rows: [deleted] };
    }
    return { rows: [] };
  }

  // 11. REMINDERS JOIN (Scheduler daemon check)
  if (query.includes('SELECT a.*, u.email as user_email, u.name as user_name FROM applications a')) {
    const now = Date.now();
    const sevenDaysAgo = now - 7 * 24 * 60 * 60 * 1000;
    const list = [];

    applications.forEach(a => {
      if ((a.status === 'Applied' || a.status === 'Interview') && new Date(a.updated_at).getTime() < sevenDaysAgo) {
        // Check no recent reminder sent in past 7 days
        const hasReminder = reminders.some(r => r.application_id === a.id && new Date(r.created_at).getTime() > sevenDaysAgo);
        if (!hasReminder) {
          const user = users.find(u => u.id === a.user_id);
          list.push({
            ...a,
            user_email: user ? user.email : 'demo@example.com',
            user_name: user ? user.name : 'Demo Applicant'
          });
        }
      }
    });
    return { rows: list };
  }

  // 12. INSERT INTO reminders
  if (query.includes('INSERT INTO reminders')) {
    const newRem = {
      id: reminders.length + 1,
      user_id: params[0],
      application_id: params[1],
      reminder_date: params[2],
      is_sent: true,
      created_at: new Date()
    };
    reminders.push(newRem);
    return { rows: [newRem] };
  }

  // Catch-all
  return { rows: [] };
}

// Connection pool verification wrapper with graceful fallback redirection
module.exports = {
  query: async (text, params) => {
    if (useFallback) {
      return executeMemoryQuery(text, params);
    }

    try {
      return await pool.query(text, params);
    } catch (error) {
      const isConnError = 
        error.code === 'ECONNREFUSED' || 
        error.code === 'ENOTFOUND' || 
        error.code === '3D000' || // database does not exist
        error.message.includes('connect') ||
        error.message.includes('password authentication') ||
        error.message.includes('does not exist');

      if (isConnError) {
        if (!useFallback) {
          console.warn('\n⚠️ [DB CONNECTION WARNING] PostgreSQL is offline or unconfigured.');
          console.warn('⚙️ [DB FALLBACK] Activating high-fidelity in-memory database simulation.');
          console.warn('⚙️ [DB FALLBACK] Demo Session active. Feel free to log in and test all features!\n');
          useFallback = true;
        }
        return executeMemoryQuery(text, params);
      }
      throw error;
    }
  },
  pool
};
