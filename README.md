# ✦ AI-Powered Job Application Tracker (Career Tracker AI)

An elegant, high-fidelity fullstack web workspace designed to organize job applications with a fluid drag-and-drop Kanban Board, optimize resume compliance using OpenAI API (GPT-4o-mini) matching, and auto-dispatch email follow-up alerts when application items go un-updated for 7 days.

---

## 🚀 Technology Stack

- **Frontend Core**: React 18 (Vite SPA)
- **Styling Layer**: Tailwind CSS v4 (Modern HSL variables & Glassmorphic theme system)
- **Drag & Drop Engine**: `@dnd-kit/core` & `@dnd-kit/sortable`
- **Analytics Visualization**: `Recharts` SVG modules
- **Backend API Core**: Node.js & Express
- **Session Security**: JWT Signatures & Bcrypt Password Encryption
- **Database Engine**: PostgreSQL client connection pool
- **AI Match Brain**: OpenAI GPT-4o-mini integration (resilient custom local heuristic scanner fallback included)
- **Scheduler & Alerts**: Node-Cron daemon & Nodemailer HTML mail transport

---

## 📂 Project Structure

The project is structured into a clean monorepo folder layout for optimal separation of concerns:

```
AI Job Application Tracker/
├── client/                     # React Single Page Application (Vite)
│   ├── src/
│   │   ├── components/         # Reusable UI layers (Kanban, Scanner, AddModal)
│   │   ├── context/            # Global states (AuthContext, ApplicationContext)
│   │   ├── hooks/              # Custom context selectors
│   │   ├── pages/              # Visual view boards (Login, Dashboard, Analytics)
│   │   ├── utils/              # API wrapper client methods
│   │   ├── App.jsx             # Core router and layout guards
│   │   ├── index.css           # Tailwind v4 directives and design utilities
│   │   └── main.jsx            # Frontend entry point mounting React
│   ├── package.json            # Client manifest and bundler commands
│   ├── vite.config.js          # Vite config bundling Tailwind v4
│   └── index.html              # Core HTML structure importing display fonts
├── server/                     # Node.js & Express Backend REST API
│   ├── src/
│   │   ├── controllers/        # Request handlers (auth, applications, ai, scanner)
│   │   ├── middleware/         # Security parser (Bearer token validator)
│   │   ├── routes/             # REST endpoints router configurations
│   │   ├── services/           # Integrations (Nodemailer, OpenAI, Cron Scheduler)
│   │   ├── db.js               # pg PostgreSQL Client Pool Connection
│   │   └── server.js           # Server bootstrap and scheduler starter
│   ├── package.json            # Server manifest and dependency declarations
│   └── .env.example            # Environment variables credentials template
├── database/                   # Database files
│   ├── schema.sql              # PostgreSQL DDL table definitions
│   └── seed.sql                # Illustrative sample data (users, applications)
└── README.md                   # Master setup guide
```

---

## 🛠️ Step-by-Step Installation Guide

Follow these instructions to spin up the application on your local machine.

### Prerequisites

- [Node.js](https://nodejs.org) (v18 or higher recommended)
- [PostgreSQL](https://www.postgresql.org/) (Running locally or hosted)
- An [OpenAI API Key](https://platform.openai.com) *(Optional - falls back to a clever heuristic matching engine if not supplied)*

---

### Step 1: Database Setup

1. Open your PostgreSQL console or client (e.g. pgAdmin, DBeaver, or psql terminal).
2. Create a new database named `job_tracker`:
   ```sql
   CREATE DATABASE job_tracker;
   ```
3. Execute the database schema definitions inside the `database/schema.sql` file:
   ```bash
   # Using psql command line
   psql -U postgres -d job_tracker -f database/schema.sql
   ```
4. Seeding data is highly recommended to immediately explore the workspace. Populates a Demo account (`demo@example.com` / `password123`) and 5 visual applications in different pipeline stages:
   ```bash
   psql -U postgres -d job_tracker -f database/seed.sql
   ```

---

### Step 2: Configure the Backend Server

1. Navigate to the `server` directory:
   ```bash
   cd server
   ```
2. Install npm dependencies:
   ```bash
   npm install
   ```
3. Copy the environment variables template and create a `.env` file:
   ```bash
   cp .env.example .env
   ```
4. Edit the newly created `.env` file and configure your credentials:
   - Provide your PostgreSQL connection parameters (`DATABASE_URL` or discrete elements).
   - Enter your `OPENAI_API_KEY` for resume scanning.
   - Enter your SMTP details (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`) to enable email alerts. If not configured, the service will gracefully mock alerts inside the console log terminal.

5. Start the REST API:
   ```bash
   # Starts the server on port 5000
   npm run start
   ```

---

### Step 3: Configure the Frontend Client

1. Navigate back to the client workspace:
   ```bash
   cd ../client
   ```
2. Install npm dependencies:
   ```bash
   npm install
   ```
3. Spin up the Vite development server:
   ```bash
   npm run dev
   ```
4. Click on the local link returned in your terminal (usually `http://localhost:5173`) to launch the application in your browser!

---

## 🎨 Visual Features Included

### 1. Secured Authentication System
- Interactive glass panels supporting secure **Registration** and **Sign-In**.
- Quick Access **Demo Button** allowing users to log in with one click without registering a new profile.

### 2. Premium Kanban Dashboard
- Five pipeline stages: `Wishlist`, `Applied`, `Interview`, `Offer`, and `Rejected`.
- Drag and Drop cards fluidly powered by `@dnd-kit`.
- Custom Match score badges dynamically colored depending on performance.

### 3. Integrated AI Resume Scanner
- Input panel to copy job descriptions and resumes side-by-side.
- Gorgeous SVG Match Score indicator circle with radial glowing boundaries.
- Chip-tags for **Missing Keywords** and **Matched Competencies**.
- Specific expansion advice list based on OpenAI GPT models.
- Support to link scan results instantly to any existing application on the board.

### 4. Background Scheduler & Automated Alerts
- Checks the database every day at 9:00 AM.
- Triggers reminders for applications stuck in `Applied` or `Interview` status for more than 7 days.
- Sends customizable, beautifully-styled HTML dark mode follow-up alerts to the applicant's email using Nodemailer.
- Included developer manual trigger: open `http://localhost:5000/api/reminders/trigger` in your browser to immediately force a check cycle for testing purposes!

### 5. Interactive Analytics Deck
- Active KPI counters representing active pipelines, interview pipelines, and top salaries.
- Gorgeous custom **Activity Area Chart** showing applications per week.
- Responsive **Stage Conversion Funnel Bar Chart** mapping progression metrics.
