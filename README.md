# 🎓 StudentSphere — AI-Powered Academic & Career Management Portal

**StudentSphere** is a full-stack web application built to unify undergraduate academic tracking, technical skill monitoring, internship pipeline management, and AI-driven study automation into a single responsive dashboard.

---

## ✨ Key Features

### 1. Core Academic & Career Management (Full-Stack CRUD)
* **Unified Dashboard:** Live overview of active subjects, pending deadlines, skill mastery progress, weekly completion metrics, and upcoming study schedules.
* **Academics Tracker:** Manage semester subjects, faculty assignments, pending/completed tasks, and daily study blocks.
* **Career & Skill Tracker:** Track technical skill proficiency percentages alongside internship applications across stages (*Saved*, *Applied*, *Interview*, *Offer*).

### 2. Google Gemini AI Integration & Automation
* **Context-Aware AI Mentor:** Floating study and career assistant that reads the student's live MySQL profile (subjects, pending tasks, skill gaps, and internships) to deliver tailored guidance with multi-model fallback and resilience.
* **✨ Auto-Plan My Week:** Analyzes pending assignment deadlines and lowest-rated technical skills to automatically generate and insert 3 prioritized study sessions into the MySQL `Study_Schedule` table.
* **✨ AI Cover Letter Generator:** Generates a tailored, copy-ready internship cover letter aligned with the student's coursework, skills, and target company/role.
* **🎯 Internship Readiness Match Score:** Evaluates skill-to-role fit and recommends the exact skill improvement needed to boost candidacy.

### 3. Productivity & Portfolio Suite
* **⏱️ Deep Focus Pomodoro Timer:** 25-minute countdown timer that automatically logs completed focus sessions directly into the student's MySQL study schedule.
* **🔔 Deadline Urgency Badges & Bell Alerts:** Highlights overdue tasks in red and deadlines within 48 hours with a pulsing amber badge, paired with an interactive notification bell dropdown.
* **🎓 SGPA & CGPA Calculator:** 10-point engineering grade calculator auto-populated with the student's enrolled MySQL subjects, supporting credit-weighted SGPA and cumulative CGPA calculation.
* **🕸️ Skill Proficiency Radar Chart:** Native HTML5 `<canvas>` spider chart visualizing balance across tracked technical skills.
* **🐙 GitHub Live Developer Stats:** Fetches real-time public repository counts, followers, top languages, and latest push activity via the GitHub REST API.
* **📄 One-Click Resume PDF Export:** Generates a clean, print-ready resume populated dynamically from live MySQL profile, coursework, skill, and internship records.

---

## 🛠️ Tech Stack

* **Frontend:** HTML5, CSS3, Vanilla JavaScript (ES6+), HTML5 Canvas
* **Backend:** Node.js, Express.js, CORS, bcryptjs, dotenv
* **Database:** MySQL (`mysql2/promise` connection pool)
* **AI & External APIs:** Google Gemini API (`@google/genai`), GitHub REST API

---

## 📂 Project Structure

```text
StudentSphere_Complete_Frontend/
├── backend/
│   └── backend/
│       ├── server.js          # Express REST API & Gemini AI routes
│       ├── db.js              # MySQL connection pool configuration
│       ├── .env               # Environment variables (DB credentials & GEMINI_API_KEY)
│       └── package.json       # Node.js dependencies
├── frontend/
│   ├── dashboard.html         # Main student overview & schedule hub
│   ├── academics.html         # Subjects, assignments & SGPA calculator
│   ├── career.html            # Skills radar, internships & GitHub stats
│   ├── profile.html           # Student profile settings
│   ├── login.html             # Authentication portal
│   ├── css/                   # Custom stylesheets
│   └── js/
│       ├── app.js             # Core CRUD & state management
│       └── ai-features.js     # AI Mentor, automation & portfolio widgets
└── README.md