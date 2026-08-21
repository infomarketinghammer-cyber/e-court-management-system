import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { db } from './server/db';
import { EcourtService } from './server/ecourtService';
import { generateCaseInsights, askCaseCoach, findSimilarPrecedents, predictFutureCaseStrategy } from './server/geminiService';
import { sendEmailNotification } from './server/emailService';
import { Case, User, CourtDocument, CaseHistoryEvent, Hearing } from './src/types';

const app = express();
const PORT = 3000;

app.use(express.json());

// --- API ROUTES ---

// Health Check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// Supabase Connection Status
app.get('/api/supabase/status', (req, res) => {
  res.json({
    configured: !!process.env.SUPABASE_KEY,
    url: process.env.SUPABASE_URL || 'https://yjutgidukcaknqmsoccg.supabase.co',
    status: db.getSupabaseStatus(),
    sql: `-- 1. Create the court_state table
CREATE TABLE IF NOT EXISTS public.court_state (
  id TEXT PRIMARY KEY,
  data JSONB NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Grant permissions to anon and authenticated roles
GRANT ALL ON public.court_state TO anon, authenticated, service_role;

-- 3. Disable Row Level Security (RLS) for simple API access
ALTER TABLE public.court_state DISABLE ROW LEVEL SECURITY;`
  });
});

// Manual Retry Sync
app.post('/api/supabase/retry', async (req, res) => {
  const status = await db.retrySupabaseSync();
  res.json({ success: true, status });
});

// Auth API: Login
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required" });
  }

  const user = db.getUserByEmail(email);
  if (!user) {
    return res.status(401).json({ error: "Invalid email or password" });
  }

  const storedPassword = db.getPasswordForUser(user.id);
  if (storedPassword !== password) {
    return res.status(401).json({ error: "Invalid email or password" });
  }

  res.json({ success: true, user });
});

// Auth API: Register
app.post('/api/auth/register', (req, res) => {
  const { email, password, name, role, phone, profession, address, firmName } = req.body;
  if (!email || !password || !name || !role || !phone || !profession || !address) {
    return res.status(400).json({ error: "Name, email, password, phone, profession, address, and role are all compulsory fields." });
  }

  // Email format validation
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({ error: "Please provide a valid, well-formed email address." });
  }

  const existing = db.getUserByEmail(email);
  if (existing) {
    return res.status(400).json({ error: "User with this email already exists." });
  }

  const newUser: User = {
    id: `user-${Math.random().toString(36).substr(2, 9)}`,
    email,
    name,
    role: role as 'attorney' | 'client',
    phone,
    profession,
    address,
    firmName: role === 'attorney' ? firmName : undefined
  };

  db.createUser(newUser, password);
  res.json({ success: true, user: newUser });
});

// Cases API: Search Global E-Court Registry (Strict Real Records search by Name, CNR, Company, Party, State, District)
app.get('/api/cases/search', async (req, res) => {
  try {
    const rawQ = req.query.q;
    const q = typeof rawQ === 'string' ? rawQ : (rawQ ? String(rawQ) : '');

    const rawState = req.query.state;
    const state = typeof rawState === 'string' ? rawState : (rawState ? String(rawState) : '');

    const rawDistrict = req.query.district;
    const district = typeof rawDistrict === 'string' ? rawDistrict : (rawDistrict ? String(rawDistrict) : '');

    const rawSearchBy = req.query.searchBy;
    const searchBy = typeof rawSearchBy === 'string' ? rawSearchBy : (rawSearchBy ? String(rawSearchBy) : 'all');

    // Search in official e-court registry database via E-Court API (https://webapi.ecourtsindia.com)
    const results = await EcourtService.searchCasesAsync(q, state, district, searchBy);

    // De-duplicate results
    const uniqueResults: Case[] = [];
    const seenIds = new Set<string>();
    for (const item of results) {
      if (item && item.id && !seenIds.has(item.id)) {
        seenIds.add(item.id);
        uniqueResults.push(item);
      }
    }

    res.json(uniqueResults);
  } catch (error) {
    console.error("Search API error", error);
    res.status(500).json({ error: "Failed to search e-court cases." });
  }
});

// Cases API: Get Tracked Cases for User
app.get('/api/cases/tracked', (req, res) => {
  const userId = req.query.userId as string;
  if (!userId) {
    return res.status(400).json({ error: "userId parameter is required" });
  }

  const caseIds = db.getTrackedCaseIds(userId);
  const globalCases = db.getGlobalCases();
  const trackedCases = globalCases.filter(c => caseIds.includes(c.id));
  res.json(trackedCases);
});

// Cases API: Track a Case
app.post('/api/cases/track', (req, res) => {
  const { userId, caseId } = req.body;
  if (!userId || !caseId) {
    return res.status(400).json({ error: "userId and caseId are required" });
  }

  const c = db.getCaseById(caseId);
  if (!c) {
    return res.status(404).json({ error: "Case not found in E-Court registry" });
  }

  db.trackCase(userId, caseId);
  res.json({ success: true, message: "Case added to system successfully" });
});

// Cases API: Track Multiple Cases (Bulk)
app.post('/api/cases/track-bulk', (req, res) => {
  const { userId, caseIds } = req.body;
  if (!userId || !Array.isArray(caseIds)) {
    return res.status(400).json({ error: "userId and caseIds array are required" });
  }

  const added: string[] = [];
  for (const caseId of caseIds) {
    const c = db.getCaseById(caseId);
    if (c) {
      db.trackCase(userId, caseId);
      added.push(caseId);
    }
  }

  res.json({ 
    success: true, 
    message: `Successfully added ${added.length} cases to dashboard`, 
    addedCount: added.length 
  });
});

// Cases API: Untrack a Case
app.post('/api/cases/untrack', (req, res) => {
  const { userId, caseId } = req.body;
  if (!userId || !caseId) {
    return res.status(400).json({ error: "userId and caseId are required" });
  }

  db.untrackCase(userId, caseId);
  res.json({ success: true, message: "Case untracked successfully" });
});

// Cases API: Update Case Status & Add History (Attorney only)
app.post('/api/cases/update', async (req, res) => {
  const { caseId, currentStatus, title, description, updatedBy } = req.body;
  if (!caseId || !currentStatus || !title || !description || !updatedBy) {
    return res.status(400).json({ error: "All update fields are required" });
  }

  const item = db.getCaseById(caseId);
  if (!item) {
    return res.status(404).json({ error: "Case not found" });
  }

  const newEvent: CaseHistoryEvent = {
    id: `h-${Math.random().toString(36).substr(2, 9)}`,
    date: new Date().toISOString(),
    title,
    description,
    status: currentStatus,
    updatedBy
  };

  const updatedCase: Case = {
    ...item,
    currentStatus,
    lastUpdated: new Date().toISOString(),
    history: [newEvent, ...item.history]
  };

  db.updateCase(updatedCase);

  // Trigger immediate email notification to all tracking users
  const trackingUsers = db.getTrackingUsersForCase(updatedCase.id);
  if (trackingUsers.length > 0) {
    for (const trackingUser of trackingUsers) {
      await sendEmailNotification({
        recipientName: trackingUser.name,
        recipientEmail: trackingUser.email,
        subject: `CASE STATUS UPDATE: ${updatedCase.caseNumber} - ${title}`,
        title: "Official Attorney Case Update",
        caseNumber: updatedCase.caseNumber,
        caseTitle: updatedCase.title,
        bodyText: `Dear ${trackingUser.name}, your assigned attorney, ${updatedBy}, has posted a legal update to your active tracked case.`,
        detailsHtml: `
          <p><strong>Update Logged:</strong></p>
          <div style="background-color: #f8fafc; border: 1px solid #cbd5e1; padding: 14px; border-radius: 4px;">
            <p style="margin: 0 0 6px 0;"><strong>Event Title:</strong> ${title}</p>
            <p style="margin: 0 0 6px 0;"><strong>New Status:</strong> <span style="color: #b45309; font-weight: 600;">${currentStatus}</span></p>
            <p style="margin: 0; font-size: 12px; color: #475569;">${description}</p>
            <p style="margin: 6px 0 0 0; font-size: 11px; color: #94a3b8; text-align: right;">Attorney: ${updatedBy}</p>
          </div>
        `,
        type: 'alert'
      });
    }
  } else {
    const recipientName = updatedCase.petitioner.split(' ')[0] || "Client";
    await sendEmailNotification({
      recipientName,
      subject: `CASE STATUS UPDATE: ${updatedCase.caseNumber} - ${title}`,
      title: "Official Attorney Case Update",
      caseNumber: updatedCase.caseNumber,
      caseTitle: updatedCase.title,
      bodyText: `Your assigned attorney, ${updatedBy}, has posted a legal update to your active tracked case.`,
      detailsHtml: `
        <p><strong>Update Logged:</strong></p>
        <div style="background-color: #f8fafc; border: 1px solid #cbd5e1; padding: 14px; border-radius: 4px;">
          <p style="margin: 0 0 6px 0;"><strong>Event Title:</strong> ${title}</p>
          <p style="margin: 0 0 6px 0;"><strong>New Status:</strong> <span style="color: #b45309; font-weight: 600;">${currentStatus}</span></p>
          <p style="margin: 0; font-size: 12px; color: #475569;">${description}</p>
          <p style="margin: 6px 0 0 0; font-size: 11px; color: #94a3b8; text-align: right;">Attorney: ${updatedBy}</p>
        </div>
      `,
      type: 'alert'
    });
  }

  res.json({ success: true, case: updatedCase });
});

// Cases API: Add Court Document (Attorney only)
app.post('/api/cases/add-document', async (req, res) => {
  const { caseId, docName, docCategory, docDescription, attorneyName } = req.body;
  if (!caseId || !docName || !docCategory || !docDescription || !attorneyName) {
    return res.status(400).json({ error: "All document fields are required" });
  }

  const item = db.getCaseById(caseId);
  if (!item) {
    return res.status(404).json({ error: "Case not found" });
  }

  const newDoc: CourtDocument = {
    id: `doc-${Math.random().toString(36).substr(2, 9)}`,
    name: docName,
    category: docCategory,
    uploadDate: new Date().toISOString().split('T')[0],
    size: `${(Math.random() * 3 + 1).toFixed(1)} MB`,
    description: docDescription,
    attorneyName
  };

  const updatedCase: Case = {
    ...item,
    documents: [newDoc, ...item.documents],
    lastUpdated: new Date().toISOString()
  };

  db.updateCase(updatedCase);

  // Notify all tracking users of new document uploaded
  const trackingUsers = db.getTrackingUsersForCase(updatedCase.id);
  if (trackingUsers.length > 0) {
    for (const trackingUser of trackingUsers) {
      await sendEmailNotification({
        recipientName: trackingUser.name,
        recipientEmail: trackingUser.email,
        subject: `NEW DOCUMENT ADDED: ${updatedCase.caseNumber} - ${docName}`,
        title: "New Court Document Filed",
        caseNumber: updatedCase.caseNumber,
        caseTitle: updatedCase.title,
        bodyText: `Dear ${trackingUser.name}, your attorney ${attorneyName} has uploaded a new court document to your case file.`,
        detailsHtml: `
          <p><strong>Document Metadata:</strong></p>
          <table style="width: 100%; border: 1px solid #cbd5e1; font-size: 12px;">
            <tr style="background-color: #f8fafc;">
              <td style="padding: 6px; font-weight: 600;">File Name:</td>
              <td style="padding: 6px;">${docName}</td>
            </tr>
            <tr>
              <td style="padding: 6px; font-weight: 600;">Classification:</td>
              <td style="padding: 6px; font-weight: 600;">${docCategory}</td>
            </tr>
            <tr style="background-color: #f8fafc;">
              <td style="padding: 6px; font-weight: 600;">File Size:</td>
              <td style="padding: 6px;">${newDoc.size}</td>
            </tr>
            <tr>
              <td style="padding: 6px; font-weight: 600;">Description:</td>
              <td style="padding: 6px;">${docDescription}</td>
            </tr>
          </table>
        `,
        type: 'alert'
      });
    }
  } else {
    const recipientName = updatedCase.petitioner.split(' ')[0] || "Client";
    await sendEmailNotification({
      recipientName,
      subject: `NEW DOCUMENT ADDED: ${updatedCase.caseNumber} - ${docName}`,
      title: "New Court Document Filed",
      caseNumber: updatedCase.caseNumber,
      caseTitle: updatedCase.title,
      bodyText: `Your attorney ${attorneyName} has uploaded a new court document to your case file.`,
      detailsHtml: `
        <p><strong>Document Metadata:</strong></p>
        <table style="width: 100%; border: 1px solid #cbd5e1; font-size: 12px;">
          <tr style="background-color: #f8fafc;">
            <td style="padding: 6px; font-weight: 600;">File Name:</td>
            <td style="padding: 6px;">${docName}</td>
          </tr>
          <tr>
            <td style="padding: 6px; font-weight: 600;">Classification:</td>
            <td style="padding: 6px; font-weight: 600;">${docCategory}</td>
          </tr>
          <tr style="background-color: #f8fafc;">
            <td style="padding: 6px; font-weight: 600;">File Size:</td>
            <td style="padding: 6px;">${newDoc.size}</td>
          </tr>
          <tr>
            <td style="padding: 6px; font-weight: 600;">Description:</td>
            <td style="padding: 6px;">${docDescription}</td>
          </tr>
        </table>
      `,
      type: 'alert'
    });
  }

  res.json({ success: true, doc: newDoc, case: updatedCase });
});

// Cases API: Add/Schedule a Hearing (Attorney only)
app.post('/api/cases/add-hearing', async (req, res) => {
  const { caseId, title, date, time, courtRoom, description } = req.body;
  if (!caseId || !title || !date || !time || !courtRoom) {
    return res.status(400).json({ error: "Case ID, hearing title, date, time, and courtroom are required" });
  }

  const item = db.getCaseById(caseId);
  if (!item) {
    return res.status(404).json({ error: "Case not found" });
  }

  // Update Case object nextHearingDate & Room
  const updatedCase: Case = {
    ...item,
    nextHearingDate: date,
    courtRoom,
    lastUpdated: new Date().toISOString()
  };
  db.updateCase(updatedCase);

  const newHearing: Hearing = {
    id: `hearing-${Math.random().toString(36).substr(2, 9)}`,
    caseId,
    caseTitle: item.title,
    title,
    date,
    time,
    courtRoom,
    description: description || "Regular scheduled review listing.",
    status: 'upcoming'
  };

  db.addHearing(newHearing);

  // Notify all tracking users of new hearing scheduled
  const trackingUsers = db.getTrackingUsersForCase(updatedCase.id);
  if (trackingUsers.length > 0) {
    for (const trackingUser of trackingUsers) {
      await sendEmailNotification({
        recipientName: trackingUser.name,
        recipientEmail: trackingUser.email,
        subject: `NEW COURT HEARING LISTED: ${updatedCase.caseNumber} - ${title}`,
        title: "New Hearing Date Scheduled",
        caseNumber: updatedCase.caseNumber,
        caseTitle: updatedCase.title,
        bodyText: `Dear ${trackingUser.name}, your legal counsel has successfully scheduled and logged a new hearing listed by the court registrar.`,
        detailsHtml: `
          <p><strong>Hearing Information:</strong></p>
          <table style="width: 100%; border: 1px solid #cbd5e1; font-size: 12px;">
            <tr style="background-color: #f8fafc;">
              <td style="padding: 6px; font-weight: 600;">Session:</td>
              <td style="padding: 6px;">${title}</td>
            </tr>
            <tr>
              <td style="padding: 6px; font-weight: 600;">Date / Time:</td>
              <td style="padding: 6px; color: #b45309; font-weight: 600;">${date} at ${time}</td>
            </tr>
            <tr style="background-color: #f8fafc;">
              <td style="padding: 6px; font-weight: 600;">Court Hall:</td>
              <td style="padding: 6px;">${courtRoom}</td>
            </tr>
            <tr>
              <td style="padding: 6px; font-weight: 600;">Description:</td>
              <td style="padding: 6px;">${description || "N/A"}</td>
            </tr>
          </table>
        `,
        type: 'hearing'
      });
    }
  } else {
    const recipientName = updatedCase.petitioner.split(' ')[0] || "Client";
    await sendEmailNotification({
      recipientName,
      subject: `NEW COURT HEARING LISTED: ${updatedCase.caseNumber} - ${title}`,
      title: "New Hearing Date Scheduled",
      caseNumber: updatedCase.caseNumber,
      caseTitle: updatedCase.title,
      bodyText: `Your legal counsel has successfully scheduled and logged a new hearing listed by the court registrar.`,
      detailsHtml: `
        <p><strong>Hearing Information:</strong></p>
        <table style="width: 100%; border: 1px solid #cbd5e1; font-size: 12px;">
          <tr style="background-color: #f8fafc;">
            <td style="padding: 6px; font-weight: 600;">Session:</td>
            <td style="padding: 6px;">${title}</td>
          </tr>
          <tr>
            <td style="padding: 6px; font-weight: 600;">Date / Time:</td>
            <td style="padding: 6px; color: #b45309; font-weight: 600;">${date} at ${time}</td>
          </tr>
          <tr style="background-color: #f8fafc;">
            <td style="padding: 6px; font-weight: 600;">Court Hall:</td>
            <td style="padding: 6px;">${courtRoom}</td>
          </tr>
          <tr>
            <td style="padding: 6px; font-weight: 600;">Description:</td>
            <td style="padding: 6px;">${description || "N/A"}</td>
          </tr>
        </table>
      `,
      type: 'hearing'
    });
  }

  res.json({ success: true, hearing: newHearing, case: updatedCase });
});

// Cases API: Get AI Insights & Suggestions for a Case (Calls Gemini API)
app.get('/api/cases/insights', async (req, res) => {
  const caseId = req.query.caseId as string;
  if (!caseId) {
    return res.status(400).json({ error: "caseId is required" });
  }

  const c = db.getCaseById(caseId);
  if (!c) {
    return res.status(404).json({ error: "Case not found" });
  }

  // If case already has aiInsights, return them immediately after sanitizing similarCasesCount
  if (c.aiInsights) {
    const similarCases = c.aiInsights.similarCases || [];
    const sanitizedInsights = {
      ...c.aiInsights,
      similarCasesCount: similarCases.length,
      similarCases: similarCases
    };
    return res.json(sanitizedInsights);
  }

  try {
    const insights = await generateCaseInsights(c);
    
    // Save generated insights back onto the case in database
    const updatedCase: Case = {
      ...c,
      aiInsights: insights
    };
    db.updateCase(updatedCase);

    res.json(insights);
  } catch (err) {
    res.status(500).json({ error: "Failed to generate AI legal insights." });
  }
});

// Cases API: Find exact similar precedents according to dynamic search query & context
app.get('/api/cases/precedents-search', async (req, res) => {
  const q = (req.query.q as string) || '';
  const category = (req.query.category as string) || '';
  if (!q.trim()) {
    return res.status(400).json({ error: "Search query q is required." });
  }

  try {
    const results = await findSimilarPrecedents(q, category);
    res.json(results);
  } catch (err) {
    console.error("Precedents search failed:", err);
    res.status(500).json({ error: "Failed to search for similar legal precedents." });
  }
});

// Cases API: AI Chat Coach for a specific case
app.post('/api/cases/chat', async (req, res) => {
  const { caseId, message, history } = req.body;
  if (!caseId || !message) {
    return res.status(400).json({ error: "caseId and message are required" });
  }

  const c = db.getCaseById(caseId);
  if (!c) {
    return res.status(404).json({ error: "Case not found" });
  }

  try {
    const reply = await askCaseCoach(c, message, history);
    res.json({ reply });
  } catch (err: any) {
    console.error("Chat API error:", err);
    res.status(500).json({ error: "Failed to consult AI Legal Coach." });
  }
});

// Legal Strategy Predictor API: Generate Future Legal Prediction & Strategy Plan
app.post('/api/legal/predict-strategy', async (req, res) => {
  const { incidentType, userRole, incidentDetails, actionsTaken, userGoals } = req.body;
  if (!incidentDetails || !incidentDetails.trim()) {
    return res.status(400).json({ error: "incidentDetails explanation is required" });
  }

  try {
    const strategy = await predictFutureCaseStrategy({
      incidentType: incidentType || "Motor Vehicle Incident / Road Accident",
      userRole: userRole || "At Fault / Caused Incident",
      incidentDetails: incidentDetails.trim(),
      actionsTaken,
      userGoals
    });
    res.json({ success: true, strategy });
  } catch (err: any) {
    console.error("Predict strategy API error:", err);
    res.status(500).json({ error: "Failed to generate legal prediction and strategy plan." });
  }
});

// Cases API: Create a brand new case file (Attorney only)
app.post('/api/cases/create', (req, res) => {
  const newCase = req.body;
  if (!newCase || !newCase.id || !newCase.caseNumber || !newCase.title) {
    return res.status(400).json({ error: "Invalid case data structure." });
  }
  const existing = db.getCaseById(newCase.id);
  if (existing) {
    return res.status(400).json({ error: "Case already exists." });
  }
  db.addGlobalCase(newCase);
  res.json({ success: true, case: newCase });
});

// Hearings API: Get all listings
app.get('/api/hearings', (req, res) => {
  res.json(db.getHearings());
});

// Scheduler API: Trigger automated deadlines/hearings scanner manual check
app.post('/api/scheduler/run', async (req, res) => {
  try {
    const result = await EcourtService.runSchedulerAndSendReminders();
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(500).json({ error: "Scheduler execution failed" });
  }
});

// Emails API: View sent emails log
app.get('/api/email-logs', (req, res) => {
  res.json(db.getEmailLogs());
});

// Cases API: Simulate an Automated Real-Time Case Update from Registry
app.post('/api/cases/simulate-update', async (req, res) => {
  const { caseId, updatedBy } = req.body;
  if (!caseId) {
    return res.status(400).json({ error: "caseId is required" });
  }

  const result = await EcourtService.triggerRandomCaseUpdate(caseId, updatedBy || "ECI Live Registry Daemon");
  if (!result) {
    return res.status(404).json({ error: "Case not found" });
  }

  res.json({ success: true, case: result });
});


// --- SCHEDULER: AUTOMATIC RUN IN BACKGROUND ONCE A MINUTE ---
setInterval(async () => {
  try {
    if (typeof EcourtService?.runSchedulerAndSendReminders === 'function') {
      await EcourtService.runSchedulerAndSendReminders();
    }
  } catch (e) {
    console.error("[AUTOMATED BG SCHEDULER ERROR]", e);
  }
}, 60000); // every 60 seconds


// --- SERVING VITE APPLICATION AS MIDDLEWARE ---
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`================================================================================`);
    console.log(`Full-Stack E-Court Tracker app is running on http://localhost:${PORT}`);
    console.log(`Automated Scheduler initialized. Email notifications forwarded to:`);
    console.log(`👉 pranavk.aconsultancy@gmail.com`);
    console.log(`================================================================================`);
  });
}

startServer();
