require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const db = require('./db');
const { GoogleGenAI } = require('@google/genai');

const cleanApiKey = (process.env.GEMINI_API_KEY || '').trim();
console.log('Key length:', cleanApiKey.length, '| Starts with:', cleanApiKey.slice(0, 6));

const ai = new GoogleGenAI({ apiKey: cleanApiKey });

const app = express();
app.use(cors());
app.use(express.json());

// ==========================================
// 1. AUTHENTICATION & PROFILE ROUTES
// ==========================================

app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password, department } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required.' });
    }

    const [existing] = await db.query('SELECT user_id FROM Users WHERE email = ?', [email]);
    if (existing.length > 0) {
      return res.status(409).json({ error: 'Email is already registered.' });
    }

    const password_hash = await bcrypt.hash(password, 10);
    const [result] = await db.query(
      'INSERT INTO Users (name, email, password_hash, department) VALUES (?, ?, ?, ?)',
      [name, email, password_hash, department || null]
    );

    res.status(201).json({
      message: 'Registration successful',
      user: { user_id: result.insertId, name, email, department }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const [rows] = await db.query('SELECT * FROM Users WHERE email = ?', [email]);
    if (rows.length === 0) {
      return res.status(401).json({ error: 'Invalid email or password.' });
      // Reset Password -> POST /api/auth/reset-password
app.post('/api/auth/reset-password', async (req, res) => {
  try {
    const { email, department, newPassword } = req.body;
    if (!email || !department || !newPassword) {
      return res.status(400).json({ error: 'Email, department, and new password are required.' });
    }

    const [rows] = await db.query(
      'SELECT user_id FROM Users WHERE email = ? AND department = ?',
      [email.trim(), department.trim()]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'No account found matching that email and department.' });
    }

    const hashedPassword = typeof bcrypt !== 'undefined'
      ? await bcrypt.hash(newPassword, 10)
      : newPassword;

    await db.query(
      'UPDATE Users SET password = ? WHERE user_id = ?',
      [hashedPassword, rows[0].user_id]
    );

    res.json({ message: 'Password updated successfully! You can now sign in.' });
  } catch (err) {
    console.error('Reset password error:', err);
    res.status(500).json({ error: 'Failed to reset password.' });
  }
});
    }

    const user = rows[0];
    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const { password_hash, ...safeUser } = user;
    res.json({ message: 'Login successful', user: safeUser });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/users/:userId', async (req, res) => {
  try {
    const { name, department, college, semester } = req.body;
    await db.query(
      'UPDATE Users SET name = ?, department = ?, college = ?, semester = ? WHERE user_id = ?',
      [name, department, college, semester || null, req.params.userId]
    );
    res.json({ message: 'Profile updated successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 2. SUBJECTS ROUTES
// ==========================================

app.get('/api/subjects/:userId', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM Subjects WHERE user_id = ?', [req.params.userId]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/subjects', async (req, res) => {
  try {
    const { user_id, subject_name, faculty_name } = req.body;
    const [result] = await db.query(
      'INSERT INTO Subjects (user_id, subject_name, faculty_name) VALUES (?, ?, ?)',
      [user_id, subject_name, faculty_name]
    );
    res.status(201).json({ subject_id: result.insertId, user_id, subject_name, faculty_name });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/subjects/:id', async (req, res) => {
  try {
    const { subject_name, faculty_name } = req.body;
    await db.query(
      'UPDATE Subjects SET subject_name = ?, faculty_name = ? WHERE subject_id = ?',
      [subject_name, faculty_name, req.params.id]
    );
    res.json({ message: 'Subject updated' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/subjects/:id', async (req, res) => {
  try {
    await db.query('DELETE FROM Subjects WHERE subject_id = ?', [req.params.id]);
    res.json({ message: 'Subject deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 3. ASSIGNMENTS ROUTES
// ==========================================

app.get('/api/assignments/:userId', async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT a.*, s.subject_name 
       FROM Assignments a 
       LEFT JOIN Subjects s ON a.subject_id = s.subject_id 
       WHERE a.user_id = ? ORDER BY a.due_date ASC`,
      [req.params.userId]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/assignments', async (req, res) => {
  try {
    const { user_id, subject_id, title, description, due_date } = req.body;
    const [result] = await db.query(
      'INSERT INTO Assignments (user_id, subject_id, title, description, due_date, status) VALUES (?, ?, ?, ?, ?, ?)',
      [user_id, subject_id || null, title, description, due_date, 'Pending']
    );
    res.status(201).json({ assignment_id: result.insertId, title, status: 'Pending' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/assignments/:id/status', async (req, res) => {
  try {
    const { status } = req.body;
    await db.query('UPDATE Assignments SET status = ? WHERE assignment_id = ?', [status, req.params.id]);
    res.json({ message: 'Assignment status updated' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/assignments/:id', async (req, res) => {
  try {
    await db.query('DELETE FROM Assignments WHERE assignment_id = ?', [req.params.id]);
    res.json({ message: 'Assignment deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 4. STUDY SCHEDULE ROUTES
// ==========================================

app.get('/api/schedules/:userId', async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT * FROM Study_Schedule WHERE user_id = ? ORDER BY study_date ASC, start_time ASC',
      [req.params.userId]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/schedules', async (req, res) => {
  try {
    const { user_id, activity_name, study_date, start_time, end_time } = req.body;
    const [result] = await db.query(
      'INSERT INTO Study_Schedule (user_id, activity_name, study_date, start_time, end_time) VALUES (?, ?, ?, ?, ?)',
      [user_id, activity_name, study_date, start_time, end_time]
    );
    res.status(201).json({ schedule_id: result.insertId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/schedules/:id', async (req, res) => {
  try {
    await db.query('DELETE FROM Study_Schedule WHERE schedule_id = ?', [req.params.id]);
    res.json({ message: 'Schedule deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 5. SKILLS ROUTES
// ==========================================

app.get('/api/skills/:userId', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM Skills WHERE user_id = ?', [req.params.userId]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/skills', async (req, res) => {
  try {
    const { user_id, skill_name, proficiency_level } = req.body;
    const [result] = await db.query(
      'INSERT INTO Skills (user_id, skill_name, proficiency_level) VALUES (?, ?, ?)',
      [user_id, skill_name, proficiency_level]
    );
    res.status(201).json({ skill_id: result.insertId, skill_name, proficiency_level });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/skills/:id', async (req, res) => {
  try {
    const { proficiency_level } = req.body;
    await db.query('UPDATE Skills SET proficiency_level = ? WHERE skill_id = ?', [proficiency_level, req.params.id]);
    res.json({ message: 'Skill proficiency updated' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/skills/:id', async (req, res) => {
  try {
    await db.query('DELETE FROM Skills WHERE skill_id = ?', [req.params.id]);
    res.json({ message: 'Skill deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 6. INTERNSHIPS ROUTES
// ==========================================

app.get('/api/internships/:userId', async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT * FROM Internships WHERE user_id = ? ORDER BY application_date DESC',
      [req.params.userId]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/internships', async (req, res) => {
  try {
    const { user_id, company_name, role, application_date, application_status } = req.body;
    const [result] = await db.query(
      'INSERT INTO Internships (user_id, company_name, role, application_date, application_status) VALUES (?, ?, ?, ?, ?)',
      [user_id, company_name, role, application_date, application_status || 'Saved']
    );
    res.status(201).json({ internship_id: result.insertId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/internships/:id/status', async (req, res) => {
  try {
    const { application_status } = req.body;
    await db.query(
      'UPDATE Internships SET application_status = ? WHERE internship_id = ?',
      [application_status, req.params.id]
    );
    res.json({ message: 'Internship status updated' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/internships/:id', async (req, res) => {
  try {
    await db.query('DELETE FROM Internships WHERE internship_id = ?', [req.params.id]);
    res.json({ message: 'Internship deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 7. AI HELPER & STUDY/CAREER MENTOR ROUTE
// ==========================================

async function generateFastAI(prompt, systemInstruction = '', jsonMode = false) {
  const models = ['gemini-3.8-flash', 'gemini-3.0-flash'];

  for (const modelName of models) {
    try {
      // Enforce a strict 3.5-second timeout per model so UI never hangs on "Thinking..."
      const aiPromise = ai.models.generateContent({
        model: modelName,
        contents: prompt,
        config: {
          systemInstruction,
          ...(jsonMode ? { responseMimeType: 'application/json' } : {}),
          maxOutputTokens: 350
        }
      });
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Timeout (3.5s)')), 3500)
      );

      const response = await Promise.race([aiPromise, timeoutPromise]);
      if (response && response.text) {
        console.log(`Answered using ${modelName}`);
        return response.text;
      }
    } catch (err) {
      console.warn(`${modelName} skipped (${err.status || err.message})`);
    }
  }
  return null;
}

app.post('/api/ai/chat', async (req, res) => {
  try {
    const { user_id, message } = req.body;
    if (!message) {
      return res.status(400).json({ error: 'Message is required.' });
    }

    // Fetch all MySQL profile context in parallel (~20ms)
    let user = {}, subjects = [], assignments = [], skills = [], internships = [], schedules = [];
    try {
      const uid = user_id || 1;
      const [
        [userRows],
        [subjectRows],
        [assignmentRows],
        [skillRows],
        [internshipRows],
        [scheduleRows]
      ] = await Promise.all([
        db.query('SELECT * FROM Users WHERE user_id = ?', [uid]),
        db.query('SELECT subject_name, faculty_name FROM Subjects WHERE user_id = ?', [uid]),
        db.query('SELECT title, due_date, status FROM Assignments WHERE user_id = ? AND status = "Pending" ORDER BY due_date ASC', [uid]),
        db.query('SELECT skill_name, proficiency_level FROM Skills WHERE user_id = ? ORDER BY proficiency_level ASC', [uid]),
        db.query('SELECT company_name, role, application_status FROM Internships WHERE user_id = ?', [uid]),
        db.query('SELECT activity_name, study_date, start_time FROM Study_Schedule WHERE user_id = ? ORDER BY study_date ASC LIMIT 5', [uid])
      ]);
      user = userRows[0] || {};
      subjects = subjectRows;
      assignments = assignmentRows;
      skills = skillRows;
      internships = internshipRows;
      schedules = scheduleRows;
    } catch (dbErr) {
      console.warn('MySQL context fetch warning:', dbErr.message);
    }

    const systemContext = `
      You are the StudentSphere AI Academic & Career Mentor.
      Give direct, concise, practical answers in under 120 words unless asked for detailed steps.

      Student Profile:
      - Name: ${user?.name || 'Student'}
      - Department: ${user?.department || 'Engineering'} (Semester ${user?.semester || 'N/A'})
      - Enrolled Subjects: ${subjects.map(s => s.subject_name).join(', ') || 'None added yet'}
      - Pending Assignments: ${assignments.map(a => `${a.title} (Due: ${new Date(a.due_date).toLocaleDateString()})`).join(', ') || 'None'}
      - Tracked Technical Skills: ${skills.map(s => `${s.skill_name} (${s.proficiency_level}%)`).join(', ') || 'None'}
      - Internship Applications: ${internships.map(i => `${i.role} at ${i.company_name} [${i.application_status}]`).join(', ') || 'None'}
    `;

    const replyText = await generateFastAI(message, systemContext, false);
    if (replyText) {
      return res.json({ reply: replyText });
    }

    // Question-aware instant MySQL response if Gemini free-tier is overloaded (503)
    const q = message.toLowerCase();

    if (q.includes('task') || q.includes('assignment') || q.includes('pending') || q.includes('due')) {
      if (!assignments.length) {
        return res.json({ reply: '✅ You have zero pending assignments right now! Great time to work on your lowest-rated technical skill.' });
      }
      const list = assignments
        .map(a => `• ${a.title} — Due: ${new Date(a.due_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}`)
        .join('\n');
      return res.json({
        reply: `📌 You currently have ${assignments.length} pending assignment(s):\n\n${list}\n\n💡 Tip: Prioritize "${assignments[0].title}" first since it has the earliest deadline.`
      });
    }

    if (q.includes('skill') || q.includes('improve') || q.includes('weak') || q.includes('dsa') || q.includes('learn')) {
      if (!skills.length) {
        return res.json({ reply: 'You haven’t added any skills yet. Add skills like DSA, JavaScript, or MySQL in the Skill Tracker to get personalized growth recommendations.' });
      }
      const weakest = skills[0];
      const strongest = skills[skills.length - 1];
      const skillLines = skills.map(s => `• ${s.skill_name}: ${s.proficiency_level}%`).join('\n');
      return res.json({
        reply: `📊 Your Skill Breakdown:\n${skillLines}\n\n🎯 Focus Area: Boost ${weakest.skill_name} (${weakest.proficiency_level}%) toward 75% to balance your strongest skill (${strongest.skill_name} at ${strongest.proficiency_level}%).`
      });
    }

    if (q.includes('intern') || q.includes('career') || q.includes('job') || q.includes('company') || q.includes('interview')) {
      const internList = internships.length
        ? internships.map(i => `• ${i.role} at ${i.company_name} (${i.application_status})`).join('\n')
        : 'No internships tracked yet.';
      const weakSkill = skills[0] ? `${skills[0].skill_name} (${skills[0].proficiency_level}%)` : 'DSA & Core Projects';
      return res.json({
        reply: `💼 Internship Tracker:\n${internList}\n\n🚀 Next Step: Practice ${weakSkill} and use the "✨ Cover Letter" button on the Career page to tailor your pitch.`
      });
    }

    if (q.includes('schedule') || q.includes('plan') || q.includes('study') || q.includes('timetable')) {
      const schedList = schedules.length
        ? schedules.map(s => `• ${s.activity_name} (${new Date(s.study_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} at ${s.start_time.slice(0, 5)})`).join('\n')
        : 'No study sessions scheduled yet.';
      return res.json({
        reply: `🗓️ Upcoming Study Sessions:\n${schedList}\n\n✨ Click "✨ Auto-Plan" on your dashboard to automatically generate study blocks for your pending deadlines.`
      });
    }

    // General overview for any other prompt
    return res.json({
      reply: `Here is your current StudentSphere status:\n\n• Subjects Enrolled: ${subjects.length}\n• Pending Assignments: ${assignments.length}${assignments[0] ? ` (Next: ${assignments[0].title})` : ''}\n• Lowest Skill to Boost: ${skills[0] ? `${skills[0].skill_name} (${skills[0].proficiency_level}%)` : 'None tracked'}\n• Active Internships: ${internships.length}\n\nAsk me specifically about your pending tasks, skills, study schedule, or internships!`
    });
  } catch (error) {
    console.error('AI chat error:', error);
    res.status(500).json({ error: error.message || 'Failed to generate an AI response.' });
  }
});

// ==========================================
// 8. AI AUTOMATION & CAREER INTELLIGENCE ROUTES
// ==========================================

// A. One-Click "Auto-Plan My Week" -> Generates & inserts study blocks into Study_Schedule
app.post('/api/ai/auto-plan', async (req, res) => {
  try {
    const uid = req.body.user_id || 1;
    const [[assignments], [skills]] = await Promise.all([
      db.query('SELECT title, due_date FROM Assignments WHERE user_id = ? AND status = "Pending"', [uid]),
      db.query('SELECT skill_name, proficiency_level FROM Skills WHERE user_id = ? ORDER BY proficiency_level ASC', [uid])
    ]);

    const today = new Date().toISOString().split('T')[0];
    const prompt = `
      Today is ${today}. Create 3 focused study sessions over the next 3 days based on:
      Pending Assignments: ${JSON.stringify(assignments)}
      Lowest Skills: ${JSON.stringify(skills.slice(0, 3))}
      Return ONLY a JSON array of 3 objects with exact keys:
      [{"activity_name": "...", "study_date": "YYYY-MM-DD", "start_time": "18:00:00", "end_time": "19:30:00"}]
    `;

    const rawJson = await generateFastAI(prompt, 'Return strictly valid JSON arrays only.', true);
    let plan = [];
    if (rawJson) {
      plan = JSON.parse(rawJson.replace(/```json|```/g, '').trim());
    } else {
      const nextDay = new Date(Date.now() + 86400000).toISOString().split('T')[0];
      plan = [
        {
          activity_name: assignments[0] ? `Complete: ${assignments[0].title}` : 'Core Subject Revision',
          study_date: nextDay,
          start_time: '18:00:00',
          end_time: '19:30:00'
        },
        {
          activity_name: skills[0] ? `Practice ${skills[0].skill_name}` : 'Coding & DSA Practice',
          study_date: nextDay,
          start_time: '20:00:00',
          end_time: '21:00:00'
        }
      ];
    }

    for (const item of plan) {
      await db.query(
        'INSERT INTO Study_Schedule (user_id, activity_name, study_date, start_time, end_time) VALUES (?, ?, ?, ?, ?)',
        [uid, item.activity_name, item.study_date, item.start_time, item.end_time]
      );
    }

    res.json({ message: `Added ${plan.length} smart study sessions!`, sessions: plan });
  } catch (err) {
    console.error('Auto-plan error:', err);
    res.status(500).json({ error: err.message });
  }
});

// B. AI Tailored Cover Letter Generator for an Internship
app.post('/api/ai/cover-letter', async (req, res) => {
  try {
    const { user_id, company_name, role } = req.body;
    const uid = user_id || 1;
    const [[[user]], [skills], [subjects]] = await Promise.all([
      db.query('SELECT name, department, college, semester FROM Users WHERE user_id = ?', [uid]),
      db.query('SELECT skill_name, proficiency_level FROM Skills WHERE user_id = ? ORDER BY proficiency_level DESC', [uid]),
      db.query('SELECT subject_name FROM Subjects WHERE user_id = ?', [uid])
    ]);

    const prompt = `
      Write a concise, persuasive 150-word internship cover letter for:
      Student: ${user?.name || 'Engineering Student'}, ${user?.department || 'Information Science'} (Sem ${user?.semester || 'N/A'}) at ${user?.college || 'Engineering College'}
      Target Role: ${role} at ${company_name}
      Top Skills: ${skills.map(s => `${s.skill_name} (${s.proficiency_level}%)`).join(', ') || 'Web Development, Problem Solving'}
      Relevant Coursework: ${subjects.map(s => s.subject_name).join(', ') || 'Core Computer Science'}
      Keep it ready to copy-paste with placeholders only for phone/portfolio link.
    `;

    const letter = await generateFastAI(prompt, 'You are an expert tech career coach writing crisp, authentic student cover letters.');
    if (!letter) {
      return res.json({
        coverLetter: `Dear Hiring Team at ${company_name},\n\nI am ${user?.name || 'an engineering student'} pursuing ${user?.department || 'Computer Science'}, excited to apply for the ${role} position. Through my coursework and hands-on projects in ${skills.slice(0, 3).map(s => s.skill_name).join(', ') || 'software development'}, I have built practical full-stack and problem-solving skills that align closely with your team's work.\n\nI would welcome the opportunity to contribute to ${company_name} and discuss how my background fits the ${role} role.\n\nSincerely,\n${user?.name || 'Student'}`
      });
    }

    res.json({ coverLetter: letter });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// C. Smart "Skill Gap vs. Internship" Readiness Score
app.post('/api/ai/readiness', async (req, res) => {
  try {
    const { user_id, company_name, role } = req.body;
    const uid = user_id || 1;
    const [skills] = await db.query('SELECT skill_name, proficiency_level FROM Skills WHERE user_id = ?', [uid]);

    const prompt = `
      Evaluate readiness for the role "${role}" at "${company_name}" given these student skills:
      ${JSON.stringify(skills)}
      Return ONLY valid JSON:
      {"score": 78, "advice": "One short sentence naming the exact skill to boost and target %"}
    `;

    const rawJson = await generateFastAI(prompt, 'Return strictly valid JSON only.', true);
    if (rawJson) {
      const parsed = JSON.parse(rawJson.replace(/```json|```/g, '').trim());
      return res.json(parsed);
    }

    const avg = skills.length
      ? Math.round(skills.reduce((sum, s) => sum + Number(s.proficiency_level || 0), 0) / skills.length)
      : 50;
    const lowest = [...skills].sort((a, b) => a.proficiency_level - b.proficiency_level)[0];
    res.json({
      score: Math.min(95, avg + 10),
      advice: lowest
        ? `Boost ${lowest.skill_name} from ${lowest.proficiency_level}% to 75% to strengthen your ${role} profile.`
        : 'Add technical skills in Skill Tracker to get a tailored gap analysis.'
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// START SERVER
// ==========================================
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`StudentSphere API server running on http://localhost:${PORT}`);
});