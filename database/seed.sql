-- Seed data for AI Job Application Tracker
-- Passwords are encrypted using bcrypt (plain text password: "password123")

-- Seed demo user
INSERT INTO users (id, email, password_hash, name)
VALUES (
    1,
    'demo@example.com',
    '$2a$10$eImiTXuWV5MihDxWymrVXO.dK86uU/t1o7aJ9GfH2k2z1BfUoB/6e', -- bcrypt hash of "password123"
    'Demo Applicant'
) ON CONFLICT (email) DO NOTHING;

-- Reset application sequences if needed
SELECT setval(pg_get_serial_sequence('users', 'id'), 1, true);

-- Seed job applications for user 1
INSERT INTO applications (user_id, company, role, salary_range, jd_link, date_applied, notes, status, column_order, resume_match_score, resume_feedback)
VALUES
(
    1,
    'Google',
    'Senior Frontend Engineer',
    '$140,000 - $180,000',
    'https://careers.google.com/jobs/results/123456',
    CURRENT_DATE - INTERVAL '10 days',
    'Had a coffee chat with a staff engineer. The team works on Angular & React search consoles.',
    'Wishlist',
    0,
    88,
    '{"missingKeywords": ["Redux Toolkit", "Web Workers", "Core Web Vitals"], "matchedKeywords": ["React", "TypeScript", "Tailwind CSS", "Web Performance"], "suggestions": ["Elaborate on performance tuning you performed on previous React projects.", "Incorporate Web Workers into a mock project or show familiarity with multi-threading.", "Highlight optimizing CLS and LCP metric indicators."]}'::jsonb
),
(
    1,
    'Stripe',
    'Software Engineer (API Platform)',
    '$150,000 - $190,000',
    'https://stripe.com/jobs/results/stripe-api',
    CURRENT_DATE - INTERVAL '8 days',
    'Applied online via referral from college alumnus. Highly focused on clean REST/GraphQL principles.',
    'Applied',
    0,
    72,
    '{"missingKeywords": ["Ruby on Rails", "Distributed Systems", "Idempotency"], "matchedKeywords": ["Node.js", "Express", "PostgreSQL", "REST APIs"], "suggestions": ["Add Rails exposure or explain how you write clean backend services in Node.", "State experience designing highly available system schemas.", "Add a project referencing handling payment integrations or idempotency keys."]}'::jsonb
),
(
    1,
    'Netflix',
    'UI Engineer (Growth)',
    '$180,000 - $220,000',
    'https://netflix.com/careers/ui-growth',
    CURRENT_DATE - INTERVAL '5 days',
    'First round technical screen scheduled. Spoke with recruiter. They use React and Node for microservices.',
    'Interview',
    0,
    95,
    '{"missingKeywords": ["A/B Testing", "GraphQL Client"], "matchedKeywords": ["React 18", "Next.js", "Tailwind CSS", "Aesthetics", "Performance"], "suggestions": ["Perfect match. Accentuate your knowledge of user acquisition analytics.", "Highlight deep knowledge of server-side components (Next.js 13+ RSC).", "Explain experience building custom visual elements and design systems."]}'::jsonb
),
(
    1,
    'Airbnb',
    'Fullstack Engineer',
    '$160,000 - $200,000',
    'https://airbnb.com/careers/fullstack',
    CURRENT_DATE - INTERVAL '2 days',
    'Virtual onsite completed. Received verbal offer from the hiring manager! Awaiting official letter.',
    'Offer',
    0,
    91,
    '{"missingKeywords": ["Next.js", "Serverless Architecture"], "matchedKeywords": ["React", "PostgreSQL", "Express", "Node.js", "JWT Auth"], "suggestions": ["Mention deploying to Vercel/AWS Lambdas.", "Document scale constraints from PostgreSQL.", "Showcase animations and layout details in portfolio."]}'::jsonb
),
(
    1,
    'Amazon',
    'Systems Developer',
    '$130,000 - $160,000',
    'https://amazon.jobs/systems-dev',
    CURRENT_DATE - INTERVAL '14 days',
    'Automated resume screening rejection. Seems they wanted heavy C++/Java systems backgrounds.',
    'Rejected',
    0,
    45,
    '{"missingKeywords": ["C++", "Java", "Docker", "Linux Kernel", "Bash"], "matchedKeywords": ["Node.js", "PostgreSQL"], "suggestions": ["This role requires deep systems programming (C++/Java). Pivot to web applications or software engineer tracks.", "Ensure Linux systems administration is added to skills section.", "Add networking or systems projects."]}'::jsonb
);

-- Seed follow-up reminders
INSERT INTO reminders (user_id, application_id, reminder_date, is_sent)
VALUES
(1, 2, CURRENT_DATE - INTERVAL '1 day', true),
(1, 3, CURRENT_DATE + INTERVAL '2 days', false);
