import { DomainKey } from "@/lib/daily-task-curriculum";
import { CYBER_LAB_MANUALS } from "@/lib/cyber-lab-manuals";
import { DomainLabManual } from "@/lib/domain-pdf-generator";

export const WEB_DEV_MANUALS: Record<1 | 2 | 3 | 4, DomainLabManual> = {
    1: {
        domainName: "Web Development",
        level: 1,
        badge: "DAY 4 / LEVEL 1  |  WEB DEVELOPMENT (FRONTEND <-> BACKEND)",
        title: "Frontend & Backend Connectivity: React UI + Express REST API",
        subtitle: "8-Page Practical Lab Manual: Connect React/HTML Frontend to Node/Express Backend",
        objective:
            "Build a working Node.js + Express REST API backend and connect it directly to a React (Vite/Next.js) frontend using fetch/axios, CORS, and live JSON CRUD without page reloads.",
        ruleHeading: "PRACTICAL IMPLEMENTATION RULE",
        safetyRule:
            "Run both servers locally (Backend on port 5000, Frontend on port 5173/3000), test every API endpoint in Postman/Thunder Client first, then connect the UI and capture screenshots.",
        toolsRequired: [
            "Node.js 18+ & npm",
            "Express.js + cors middleware",
            "React (Vite) or Next.js frontend",
            "VS Code + Thunder Client / Postman",
        ],
        architectureHeading: "FRONTEND <-> BACKEND CONNECTIVITY ARCHITECTURE",
        topologyBoxes: [
            { title: "React Frontend", subtitle: "localhost:5173 (fetch / axios)", color: "blue" },
            { title: "CORS & JSON Bridge", subtitle: "HTTP GET / POST / PATCH / DELETE", color: "amber" },
            { title: "Express REST API", subtitle: "localhost:5000 (/api/tasks)", color: "emerald" },
        ],
        modules: [
            {
                stepNumber: 1,
                title: "Initialize Backend Express Server with CORS",
                goal: "Create an Express server on port 5000 with JSON body parsing and CORS enabled so the frontend can call it.",
                command: "mkdir backend && cd backend\nnpm init -y\nnpm install express cors",
                terminal: {
                    windowTitle: "PowerShell: backend setup",
                    prompt: "PS C:\\lab\\backend> ",
                    command: "npm install express cors",
                    outputLines: [
                        { text: "added 66 packages in 2s", tone: "green" },
                        { text: "Server ready for server.js creation", tone: "cyan" },
                    ],
                },
                explanation: [
                    "express: Lightweight Node.js web framework for building REST APIs.",
                    "cors: Adds Access-Control-Allow-Origin headers so React (port 5173) is allowed to call Express (port 5000).",
                ],
                verifyTip: "Check package.json to confirm both 'express' and 'cors' appear under dependencies.",
            },
            {
                stepNumber: 2,
                title: "Create GET & POST /api/tasks REST Endpoints",
                goal: "Write server.js with in-memory tasks array and GET, POST, PATCH, DELETE routes.",
                command: "const express = require('express');\nconst cors = require('cors');\nconst app = express();\napp.use(cors());\napp.use(express.json());\nlet tasks = [{ id: 1, title: 'Connect API', done: false }];\napp.get('/api/tasks', (req, res) => res.json(tasks));\napp.post('/api/tasks', (req, res) => {\n  const item = { id: Date.now(), title: req.body.title, done: false };\n  tasks.push(item);\n  res.status(201).json(item);\n});\napp.listen(5000, () => console.log('API running on 5000'));",
                terminal: {
                    windowTitle: "node server.js",
                    prompt: "PS C:\\lab\\backend> ",
                    command: "node server.js",
                    outputLines: [
                        { text: "API running on http://localhost:5000", tone: "green" },
                        { text: "GET /api/tasks -> 200 OK (1 item)", tone: "cyan" },
                        { text: "POST /api/tasks -> 201 Created", tone: "green" },
                    ],
                },
                explanation: [
                    "app.use(express.json()): Parses incoming JSON request bodies into req.body.",
                    "res.status(201).json(item): Returns HTTP 201 Created with the newly added task object.",
                ],
                verifyTip: "Open http://localhost:5000/api/tasks in browser to see the JSON array.",
            },
            {
                stepNumber: 3,
                title: "Add PATCH Toggle & DELETE Endpoints",
                goal: "Allow updating task completion status and deleting tasks by ID.",
                command: "app.patch('/api/tasks/:id', (req, res) => {\n  const id = Number(req.params.id);\n  tasks = tasks.map(t => t.id === id ? { ...t, done: !t.done } : t);\n  res.json({ success: true });\n});\napp.delete('/api/tasks/:id', (req, res) => {\n  tasks = tasks.filter(t => t.id !== Number(req.params.id));\n  res.json({ deleted: true });\n});",
                terminal: {
                    windowTitle: "Thunder Client / curl test",
                    prompt: "PS C:\\lab> ",
                    command: "curl -X PATCH http://localhost:5000/api/tasks/1",
                    outputLines: [
                        { text: '{"success":true}', tone: "green" },
                    ],
                },
                explanation: [
                    "req.params.id: Extracts the dynamic :id from the URL path.",
                    "Number(req.params.id): Converts string URL parameter to number before comparing.",
                ],
                verifyTip: "Test PATCH and DELETE in Postman/Thunder Client and re-check GET /api/tasks.",
            },
            {
                stepNumber: 4,
                title: "Fetch Tasks in React Frontend (useEffect)",
                goal: "Load backend tasks automatically when the React component mounts.",
                command: "const [tasks, setTasks] = useState([]);\nconst [loading, setLoading] = useState(true);\nuseEffect(() => {\n  fetch('http://localhost:5000/api/tasks')\n    .then(r => r.json())\n    .then(data => { setTasks(data); setLoading(false); });\n}, []);",
                terminal: {
                    windowTitle: "Browser DevTools -> Network Tab",
                    prompt: "GET ",
                    command: "http://localhost:5000/api/tasks",
                    outputLines: [
                        { text: "Status: 200 OK  |  Type: fetch  |  CORS: *", tone: "green" },
                        { text: 'Preview: [{"id":1,"title":"Connect API","done":false}]', tone: "cyan" },
                    ],
                },
                explanation: [
                    "useEffect(..., []): Runs once when the page loads to fetch initial data from Express.",
                    "loading state: Prevents blank flicker while waiting for the API response.",
                ],
                verifyTip: "Open DevTools -> Network tab and confirm 200 OK with zero CORS errors.",
            },
            {
                stepNumber: 5,
                title: "Send POST Request from React Form to Backend",
                goal: "Submit a new task from React input form to Express and update UI state immediately.",
                command: "async function handleAdd(e) {\n  e.preventDefault();\n  const res = await fetch('http://localhost:5000/api/tasks', {\n    method: 'POST',\n    headers: { 'Content-Type': 'application/json' },\n    body: JSON.stringify({ title })\n  });\n  const created = await res.json();\n  setTasks(prev => [...prev, created]);\n}",
                terminal: {
                    windowTitle: "Browser Network -> POST Payload",
                    prompt: "POST ",
                    command: "http://localhost:5000/api/tasks",
                    outputLines: [
                        { text: 'Request Payload: {"title":"Build Login Form"}', tone: "yellow" },
                        { text: 'Response 201: {"id":1735001,"title":"Build Login Form","done":false}', tone: "green" },
                    ],
                },
                explanation: [
                    "Content-Type: application/json tells Express to parse the body with express.json().",
                    "setTasks(prev => [...prev, created]) updates the UI immediately without refreshing the browser.",
                ],
                verifyTip: "Add 3 tasks from the UI, then refresh the page — they stay visible because they live on the backend!",
            },
            {
                stepNumber: 6,
                title: "Wire Toggle & Delete Buttons + Error Handling",
                goal: "Connect PATCH/DELETE buttons in React and display user-friendly error messages if the backend is offline.",
                command: "async function handleDelete(id) {\n  try {\n    const res = await fetch(`http://localhost:5000/api/tasks/${id}`, { method: 'DELETE' });\n    if (!res.ok) throw new Error('Delete failed');\n    setTasks(prev => prev.filter(t => t.id !== id));\n  } catch (err) { setError(err.message); }\n}",
                terminal: {
                    windowTitle: "Frontend Integration Verification",
                    prompt: "check ",
                    command: "UI CRUD Sync Test",
                    outputLines: [
                        { text: "[PASS] GET loads tasks from Express", tone: "green" },
                        { text: "[PASS] POST creates task & updates state", tone: "green" },
                        { text: "[PASS] PATCH toggles done & DELETE removes row", tone: "green" },
                    ],
                },
                explanation: [
                    "try/catch around fetch catches network failures when the Express server is stopped.",
                    "Always check res.ok before updating local state so UI never lies about failed requests.",
                ],
                verifyTip: "Stop Express temporarily and verify the UI shows an error banner instead of crashing.",
            },
        ],
        troubleshooting: [
            {
                issue: "Access to fetch blocked by CORS policy",
                fix: "Ensure app.use(cors()) is placed BEFORE your app.get/app.post routes in server.js.",
            },
            {
                issue: "req.body is undefined on POST request",
                fix: "Add app.use(express.json()) in Express AND send headers: {'Content-Type': 'application/json'} from React.",
            },
        ],
        deliverables: [
            "Express backend (server.js) + React frontend connected via REST API",
            "Screenshots of DevTools Network tab (GET/POST/PATCH/DELETE 200/201) + UI",
            "Upload combined PDF or PPT here to auto-unlock Level 2 (Database Integration)",
        ],
    },
    2: {
        domainName: "Web Development",
        level: 2,
        badge: "DAY 5 / LEVEL 2  |  WEB DEVELOPMENT (DATABASE PERSISTENCE)",
        title: "Database Integration: MongoDB / PostgreSQL + Persistent CRUD",
        subtitle: "8-Page Practical Lab Manual: Replace In-Memory Arrays with Real Database Models",
        objective:
            "Connect your Express backend to MongoDB (Mongoose) or PostgreSQL (Prisma), define schemas with validation, and keep your React frontend synced with persistent database records.",
        ruleHeading: "DATABASE & SECRET HYGIENE RULE",
        safetyRule:
            "Never hardcode database passwords or MongoDB Atlas URIs in server.js. Store DATABASE_URL / MONGO_URI inside .env and add .env to .gitignore.",
        toolsRequired: [
            "MongoDB Atlas (Free M0) or Local PostgreSQL",
            "mongoose + dotenv (or Prisma ORM)",
            "Express REST API + React Frontend",
            "MongoDB Compass / pgAdmin / Prisma Studio",
        ],
        architectureHeading: "FULL-STACK PERSISTENCE ARCHITECTURE",
        topologyBoxes: [
            { title: "React UI", subtitle: "Forms, Loading & Error States", color: "blue" },
            { title: "Express + Mongoose", subtitle: "Schema Validation & Controllers", color: "amber" },
            { title: "MongoDB / Postgres", subtitle: "Persistent Cloud Collections", color: "emerald" },
        ],
        modules: [
            {
                stepNumber: 1,
                title: "Configure .env & Connect Database",
                goal: "Install mongoose and dotenv, store MONGO_URI in .env, and connect cleanly at startup.",
                command: "npm install mongoose dotenv\n# .env file:\nMONGO_URI=mongodb+srv://<user>:<pass>@cluster.mongodb.net/taskdb",
                terminal: {
                    windowTitle: "Backend Startup Log",
                    prompt: "PS C:\\lab\\backend> ",
                    command: "node server.js",
                    outputLines: [
                        { text: "Connected to MongoDB Atlas successfully", tone: "green" },
                        { text: "Express API listening on port 5000", tone: "cyan" },
                    ],
                },
                explanation: [
                    "dotenv.config() loads environment variables from .env into process.env.",
                    "Await mongoose.connect() before handling traffic so queries never run on a disconnected socket.",
                ],
                verifyTip: "Confirm 'Connected to MongoDB' prints in terminal without authentication errors.",
            },
            {
                stepNumber: 2,
                title: "Define Task Schema with Validation",
                goal: "Create models/Task.js with title, description, priority, status, and timestamps.",
                command: "const taskSchema = new mongoose.Schema({\n  title: { type: String, required: true, trim: true, minlength: 3 },\n  priority: { type: String, enum: ['LOW', 'MEDIUM', 'HIGH'], default: 'MEDIUM' },\n  done: { type: Boolean, default: false }\n}, { timestamps: true });",
                terminal: {
                    windowTitle: "Mongoose Schema Validation",
                    prompt: "POST ",
                    command: '{"title": ""}',
                    outputLines: [
                        { text: "HTTP 400 Bad Request", tone: "red" },
                        { text: '{"error":"Path `title` is required."}', tone: "yellow" },
                    ],
                },
                explanation: [
                    "required & minlength reject empty or invalid titles automatically at the database layer.",
                    "{ timestamps: true } auto-generates createdAt and updatedAt fields for every document.",
                ],
                verifyTip: "Send an empty title in Postman and confirm Express returns 400 instead of saving bad data.",
            },
            {
                stepNumber: 3,
                title: "Implement Async DB Controllers (GET & POST)",
                goal: "Replace array push/read with Task.find().sort({ createdAt: -1 }) and Task.create().",
                command: "app.get('/api/tasks', async (req, res) => {\n  const list = await Task.find().sort({ createdAt: -1 });\n  res.json(list);\n});\napp.post('/api/tasks', async (req, res) => {\n  try {\n    const created = await Task.create(req.body);\n    res.status(201).json(created);\n  } catch (e) { res.status(400).json({ error: e.message }); }\n});",
                terminal: {
                    windowTitle: "MongoDB Atlas Document Created",
                    prompt: "GET ",
                    command: "/api/tasks",
                    outputLines: [
                        { text: '{"_id":"676a9f...","title":"Wire DB","priority":"HIGH","done":false}', tone: "green" },
                    ],
                },
                explanation: [
                    ".sort({ createdAt: -1 }) returns newest tasks first.",
                    "MongoDB automatically assigns a unique _id field to every saved document.",
                ],
                verifyTip: "Restart your Node server and verify saved tasks still load from the database!",
            },
            {
                stepNumber: 4,
                title: "Implement Persistent PATCH & DELETE by _id",
                goal: "Use findByIdAndUpdate and findByIdAndDelete with proper 404 handling.",
                command: "app.patch('/api/tasks/:id', async (req, res) => {\n  const updated = await Task.findByIdAndUpdate(req.params.id, req.body, { new: true });\n  if (!updated) return res.status(404).json({ error: 'Not found' });\n  res.json(updated);\n});",
                terminal: {
                    windowTitle: "PATCH /api/tasks/676a9f...",
                    prompt: "PATCH ",
                    command: '{"done": true}',
                    outputLines: [
                        { text: "HTTP 200 OK", tone: "green" },
                        { text: '{"_id":"676a9f...","done":true,"updatedAt":"2026-12-24T06:15:00Z"}', tone: "cyan" },
                    ],
                },
                explanation: [
                    "{ new: true } tells Mongoose to return the updated document instead of the old one.",
                    "Returning 404 when !updated prevents silent failures on deleted IDs.",
                ],
                verifyTip: "Toggle a task in React, refresh the browser, and confirm the done state persisted.",
            },
            {
                stepNumber: 5,
                title: "Update React Frontend to Use _id & Optimistic Feedback",
                goal: "Switch React key and API calls from numeric id to MongoDB _id and show saving indicators.",
                command: "{tasks.map(task => (\n  <div key={task._id}>\n    <span>{task.title}</span>\n    <button onClick={() => toggleDone(task._id, !task.done)}>Toggle</button>\n  </div>\n))}",
                terminal: {
                    windowTitle: "React UI Sync Check",
                    prompt: "check ",
                    command: "Frontend -> Express -> MongoDB",
                    outputLines: [
                        { text: "Created task in UI -> Visible in MongoDB Compass", tone: "green" },
                        { text: "Deleted task in UI -> Removed from MongoDB Atlas", tone: "green" },
                    ],
                },
                explanation: [
                    "MongoDB documents use _id (24-char hex string), not numeric id.",
                    "Passing !task.done in PATCH body keeps frontend and database state synchronized.",
                ],
                verifyTip: "Open MongoDB Compass / Atlas Data Explorer and capture a screenshot of your saved collection.",
            },
            {
                stepNumber: 6,
                title: "Add Centralized Error Middleware",
                goal: "Handle invalid ObjectIds (CastError) cleanly without crashing the Express server.",
                command: "app.use((err, req, res, next) => {\n  console.error(err);\n  res.status(err.status || 500).json({ error: err.message || 'Server error' });\n});",
                terminal: {
                    windowTitle: "Invalid ID Test",
                    prompt: "GET ",
                    command: "/api/tasks/invalid-id-123",
                    outputLines: [
                        { text: "HTTP 500 / 400 Clean JSON Error (Server stayed alive)", tone: "yellow" },
                    ],
                },
                explanation: [
                    "Express 4-argument middleware (err, req, res, next) catches unhandled async/sync errors.",
                    "Prevents stack traces from leaking to clients in production.",
                ],
                verifyTip: "Test an invalid ID and verify your server stays running and returns clean JSON.",
            },
        ],
        troubleshooting: [
            {
                issue: "MongooseServerSelectionError: Could not connect to Atlas",
                fix: "In MongoDB Atlas -> Network Access -> Add IP Address -> Allow 0.0.0.0/0 for dev testing.",
            },
            {
                issue: "Tasks disappear on refresh",
                fix: "Verify frontend calls the updated Express route writing to MongoDB, not local state only.",
            },
        ],
        deliverables: [
            "Express + Mongoose/Prisma backend connected to .env database",
            "Screenshots of MongoDB Compass/Atlas collection + working React UI",
            "Upload combined PDF or PPT to auto-unlock Level 3 (JWT Authentication)",
        ],
    },
    3: {
        domainName: "Web Development",
        level: 3,
        badge: "DAY 6 / LEVEL 3  |  WEB DEVELOPMENT (AUTH, JWT & ROLES)",
        title: "JWT Authentication, Password Hashing & Role-Based Access",
        subtitle: "8-Page Practical Lab Manual: Secure APIs & Frontend Routes with JWT + bcrypt",
        objective:
            "Implement user Signup/Login with bcrypt password hashing, signed JWT tokens, auth middleware protecting task routes, and strict USER vs ADMIN role-based authorization.",
        ruleHeading: "SECURITY & AUTHENTICATION RULE",
        safetyRule:
            "NEVER store plain-text passwords in the database and NEVER expose JWT_SECRET in frontend code. Always verify req.user from the JWT token on the server.",
        toolsRequired: [
            "bcryptjs + jsonwebtoken npm packages",
            "Auth Middleware (Bearer token verification)",
            "React Login / Register pages + Protected Route",
            "Postman / DevTools Application Storage",
        ],
        architectureHeading: "JWT AUTHENTICATION & RBAC FLOW",
        topologyBoxes: [
            { title: "React Login UI", subtitle: "Sends email + password -> Stores JWT", color: "blue" },
            { title: "Auth Middleware", subtitle: "Verifies Bearer JWT & req.user.role", color: "amber" },
            { title: "Protected API & DB", subtitle: "USER (Own Data) / ADMIN (All)", color: "emerald" },
        ],
        modules: [
            {
                stepNumber: 1,
                title: "Create User Model & Hash Passwords with bcrypt",
                goal: "Install bcryptjs + jsonwebtoken and hash passwords with 10 salt rounds on signup.",
                command: "npm install bcryptjs jsonwebtoken\nconst hash = await bcrypt.hash(req.body.password, 10);\nconst user = await User.create({ name, email, passwordHash: hash, role: 'USER' });",
                terminal: {
                    windowTitle: "MongoDB User Document",
                    prompt: "db.users.findOne() ",
                    command: "",
                    outputLines: [
                        { text: 'email: "intern@tejaskp.in", role: "USER"', tone: "cyan" },
                        { text: 'passwordHash: "$2a$10$9xK8v...hashed..."', tone: "green" },
                    ],
                },
                explanation: [
                    "bcrypt.hash(..., 10): Generates a salted one-way hash so raw passwords are never stored.",
                    "Default role is always 'USER' on public signup to prevent privilege escalation.",
                ],
                verifyTip: "Check your DB to confirm passwordHash starts with $2a$10$ and is unreadable.",
            },
            {
                stepNumber: 2,
                title: "Build Login Endpoint & Sign JWT Token",
                goal: "Verify password with bcrypt.compare() and return a signed JWT valid for 1 day.",
                command: "const ok = await bcrypt.compare(password, user.passwordHash);\nif (!ok) return res.status(401).json({ error: 'Invalid credentials' });\nconst token = jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '1d' });\nres.json({ token, user: { id: user._id, name: user.name, role: user.role } });",
                terminal: {
                    windowTitle: "POST /api/auth/login",
                    prompt: "POST ",
                    command: '{"email":"intern@tejaskp.in","password":"***"}',
                    outputLines: [
                        { text: "HTTP 200 OK", tone: "green" },
                        { text: '{"token":"eyJhbGciOiJIUzI1NiIs...","user":{"role":"USER"}}', tone: "cyan" },
                    ],
                },
                explanation: [
                    "jwt.sign embeds user id and role inside a cryptographically signed token.",
                    "Never include passwordHash in the login JSON response.",
                ],
                verifyTip: "Test wrong password and confirm API returns 401 Unauthorized.",
            },
            {
                stepNumber: 3,
                title: "Write requireAuth Middleware",
                goal: "Protect /api/tasks so unauthenticated requests receive 401 Unauthorized.",
                command: "function requireAuth(req, res, next) {\n  const token = req.headers.authorization?.split(' ')[1];\n  if (!token) return res.status(401).json({ error: 'No token' });\n  try {\n    req.user = jwt.verify(token, process.env.JWT_SECRET);\n    next();\n  } catch { res.status(401).json({ error: 'Invalid token' }); }\n}",
                terminal: {
                    windowTitle: "Protected Route Test",
                    prompt: "GET ",
                    command: "/api/tasks (without Authorization header)",
                    outputLines: [
                        { text: "HTTP 401 Unauthorized -> {\"error\":\"No token\"}", tone: "red" },
                    ],
                },
                explanation: [
                    "Authorization header format is 'Bearer <token>'; split(' ')[1] extracts the token.",
                    "jwt.verify throws if the token is tampered with or expired.",
                ],
                verifyTip: "Call GET /api/tasks without a token and confirm 401 is returned.",
            },
            {
                stepNumber: 4,
                title: "Scope Tasks to Logged-In User (userId)",
                goal: "Attach userId: req.user.id when creating tasks and filter GET/DELETE by owner.",
                command: "app.get('/api/tasks', requireAuth, async (req, res) => {\n  const filter = req.user.role === 'ADMIN' ? {} : { userId: req.user.id };\n  res.json(await Task.find(filter));\n});",
                terminal: {
                    windowTitle: "Data Isolation Check",
                    prompt: "check ",
                    command: "User A vs User B",
                    outputLines: [
                        { text: "User A sees only User A tasks", tone: "green" },
                        { text: "ADMIN sees all users' tasks", tone: "cyan" },
                    ],
                },
                explanation: [
                    "Server reads req.user.id from the verified JWT — never trust a userId sent from the client body.",
                    "ADMIN role bypasses the userId filter to view all records.",
                ],
                verifyTip: "Create two accounts (User A & User B) and verify neither can see the other's tasks.",
            },
            {
                stepNumber: 5,
                title: "Add requireAdmin Middleware for Admin Endpoints",
                goal: "Block regular USERs with 403 Forbidden if they attempt admin-only routes.",
                command: "function requireAdmin(req, res, next) {\n  if (req.user?.role !== 'ADMIN') return res.status(403).json({ error: 'Admin only' });\n  next();\n}\napp.get('/api/admin/users', requireAuth, requireAdmin, async (req, res) => { ... });",
                terminal: {
                    windowTitle: "RBAC Security Test",
                    prompt: "GET ",
                    command: "/api/admin/users (as USER)",
                    outputLines: [
                        { text: "HTTP 403 Forbidden -> {\"error\":\"Admin only\"}", tone: "yellow" },
                    ],
                },
                explanation: [
                    "401 means 'not logged in'; 403 means 'logged in, but lacks permission'.",
                    "Chain middlewares left-to-right: requireAuth runs first, then requireAdmin.",
                ],
                verifyTip: "Call /api/admin/users with a USER token and screenshot the 403 Forbidden response.",
            },
            {
                stepNumber: 6,
                title: "Connect React Login & Send Bearer Token on Requests",
                goal: "Store JWT on login, redirect unauthenticated users to /login, and attach Authorization header.",
                command: "const token = localStorage.getItem('token');\nfetch('http://localhost:5000/api/tasks', {\n  headers: { Authorization: `Bearer ${token}` }\n});",
                terminal: {
                    windowTitle: "Frontend Auth Flow",
                    prompt: "check ",
                    command: "Login -> Dashboard -> Logout",
                    outputLines: [
                        { text: "[PASS] Unauthenticated visit redirects to /login", tone: "green" },
                        { text: "[PASS] Login saves JWT & loads user's tasks", tone: "green" },
                    ],
                },
                explanation: [
                    "Logout clears localStorage.removeItem('token') and resets React user state.",
                    "If API returns 401, automatically log out and redirect to /login.",
                ],
                verifyTip: "Test full flow: Signup -> Login -> Add Task -> Logout -> Login as another user.",
            },
        ],
        troubleshooting: [
            {
                issue: "jwt.verify fails with 'invalid signature'",
                fix: "Ensure JWT_SECRET is identical when signing (login) and verifying (middleware) and .env is loaded.",
            },
            {
                issue: "Frontend still shows dashboard after logout",
                fix: "Clear both localStorage token and React state, then navigate to /login.",
            },
        ],
        deliverables: [
            "Working Signup/Login + bcrypt + JWT + RBAC (ADMIN vs USER)",
            "Screenshots of 401 (no token), 403 (USER on admin route), and 200 (authorized)",
            "Upload combined PDF or PPT to auto-unlock Level 4 (Final Output)",
        ],
    },
    4: {
        domainName: "Web Development",
        level: 4,
        badge: "DAY 7 / FINAL OUTPUT  |  WEB DEVELOPMENT (PRODUCTION DEPLOY)",
        title: "Search, Server-Side Pagination & Live Full-Stack Deployment",
        subtitle: "8-Page Practical Lab Manual: Production Optimization, GitHub & Live Cloud Hosting",
        objective:
            "Add debounced search, status filtering, and server-side pagination to your full-stack app, secure environment secrets, push clean code to GitHub, and deploy live.",
        ruleHeading: "PRODUCTION DEPLOYMENT RULE",
        safetyRule:
            "Verify .gitignore excludes node_modules and .env BEFORE pushing to GitHub. Never commit API keys, JWT secrets, or database passwords.",
        toolsRequired: [
            "Git & GitHub Repository",
            "Render / Railway (Backend API) + Vercel (Frontend)",
            "MongoDB Atlas Production Connection",
            "README.md with Live URL & Test Credentials",
        ],
        architectureHeading: "PRODUCTION CLOUD DEPLOYMENT TOPOLOGY",
        topologyBoxes: [
            { title: "Vercel Frontend", subtitle: "HTTPS Live URL + NEXT_PUBLIC_API", color: "blue" },
            { title: "Render / Railway API", subtitle: "Express + Pagination + Env Vars", color: "amber" },
            { title: "MongoDB Atlas", subtitle: "Indexed Queries & Production DB", color: "emerald" },
        ],
        modules: [
            {
                stepNumber: 1,
                title: "Build Server-Side Search & Pagination API",
                goal: "Upgrade GET /api/tasks to accept ?q=search&status=TODO&page=1&limit=10.",
                command: "const page = Math.max(1, Number(req.query.page) || 1);\nconst limit = 10;\nconst query = { userId: req.user.id };\nif (req.query.q) query.title = { $regex: req.query.q, $options: 'i' };\nconst [items, total] = await Promise.all([\n  Task.find(query).skip((page - 1) * limit).limit(limit),\n  Task.countDocuments(query)\n]);",
                terminal: {
                    windowTitle: "GET /api/tasks?q=api&page=1",
                    prompt: "GET ",
                    command: "/api/tasks?q=api&page=1",
                    outputLines: [
                        { text: '{"items":[...],"total":24,"page":1,"totalPages":3}', tone: "green" },
                    ],
                },
                explanation: [
                    "skip((page - 1) * limit).limit(limit) fetches only 10 rows per page for fast performance.",
                    "Promise.all runs the data query and count query in parallel.",
                ],
                verifyTip: "Test ?page=1 and ?page=2 in Postman and verify distinct records are returned.",
            },
            {
                stepNumber: 2,
                title: "Add Debounced Search Input in React",
                goal: "Wait 300ms after the user stops typing before calling the search API.",
                command: "useEffect(() => {\n  const timer = setTimeout(() => fetchTasks(search, page), 300);\n  return () => clearTimeout(timer);\n}, [search, page]);",
                terminal: {
                    windowTitle: "Network Tab (Debounced)",
                    prompt: "typing ",
                    command: '"dashboard"',
                    outputLines: [
                        { text: "1 single API call fired after 300ms pause (not 9 calls!)", tone: "green" },
                    ],
                },
                explanation: [
                    "clearTimeout cancels the previous timer on each keystroke, saving backend bandwidth.",
                    "Always reset page to 1 when search text changes.",
                ],
                verifyTip: "Type a word quickly and confirm only 1 Network request fires.",
            },
            {
                stepNumber: 3,
                title: "Use Environment Variables for Frontend API URL",
                goal: "Replace hardcoded http://localhost:5000 with VITE_API_URL / NEXT_PUBLIC_API_URL.",
                command: "const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';\nfetch(`${API_BASE}/api/tasks`);",
                terminal: {
                    windowTitle: ".env.example check",
                    prompt: "cat ",
                    command: ".env.example",
                    outputLines: [
                        { text: "VITE_API_URL=https://your-backend.onrender.com", tone: "cyan" },
                        { text: "MONGO_URI=your_mongodb_connection_string", tone: "cyan" },
                        { text: "JWT_SECRET=your_32_char_secret", tone: "cyan" },
                    ],
                },
                explanation: [
                    "Using env vars lets the exact same code run on localhost in dev and HTTPS in production.",
                    ".env.example documents required variables without exposing real secrets.",
                ],
                verifyTip: "Run npm run build locally to ensure zero TypeScript or bundler errors.",
            },
            {
                stepNumber: 4,
                title: "Deploy Backend API to Render / Railway",
                goal: "Push backend to GitHub, connect to Render Web Service, and configure env vars.",
                command: "# Render Build Command: npm install\n# Render Start Command: node server.js\n# Env Vars: MONGO_URI, JWT_SECRET, CORS_ORIGIN=https://your-app.vercel.app",
                terminal: {
                    windowTitle: "Render Production Log",
                    prompt: "deploy ",
                    command: "https://task-api.onrender.com/api/health",
                    outputLines: [
                        { text: "Build succeeded in 28s", tone: "green" },
                        { text: "Service live at https://task-api.onrender.com", tone: "cyan" },
                    ],
                },
                explanation: [
                    "Configure CORS origin to allow your Vercel domain.",
                    "Use process.env.PORT || 5000 so the cloud host can assign its own port.",
                ],
                verifyTip: "Open your live backend URL in browser and confirm it responds with 200 OK.",
            },
            {
                stepNumber: 5,
                title: "Deploy Frontend to Vercel",
                goal: "Connect frontend repo to Vercel, add VITE_API_URL, and deploy live.",
                command: "npx vercel --prod",
                terminal: {
                    windowTitle: "Vercel Production Deploy",
                    prompt: "vercel ",
                    command: "--prod",
                    outputLines: [
                        { text: "Production: https://mern-tasks-intern.vercel.app [200 OK]", tone: "green" },
                    ],
                },
                explanation: [
                    "Vercel builds static/SSR assets automatically on every push to main.",
                    "Test on both desktop and mobile browser after deployment.",
                ],
                verifyTip: "Sign up, log in, add/search/paginate tasks on the live HTTPS URL.",
            },
            {
                stepNumber: 6,
                title: "Write Professional README.md & Finalize GitHub",
                goal: "Document architecture, live URLs, features, and demo account in README.md.",
                command: "git status\ngit add .\ngit commit -m \"Complete full-stack MERN Task Manager with JWT, search & live deploy\"\ngit push origin main",
                terminal: {
                    windowTitle: "Final Submission Verification",
                    prompt: "check ",
                    command: "GitHub + Live URL",
                    outputLines: [
                        { text: "[PASS] Public GitHub repo clean (no .env / node_modules)", tone: "green" },
                        { text: "[PASS] Live URL working end-to-end", tone: "green" },
                    ],
                },
                explanation: [
                    "A clean README.md makes your project portfolio-ready for recruiters and reviews.",
                ],
                verifyTip: "Include both your GitHub repo link and Live URL on page 1 of your submitted PDF/PPT.",
            },
        ],
        troubleshooting: [
            {
                issue: "Live frontend gets Mixed Content or CORS error",
                fix: "Ensure backend URL uses https:// (not http://) and CORS allows your Vercel origin.",
            },
            {
                issue: "Vercel page refresh returns 404 on React Router routes",
                fix: "Add a vercel.json rewrite rule routing /* to /index.html for SPA apps.",
            },
        ],
        deliverables: [
            "Public GitHub repository link with clean README.md",
            "Live working Vercel + Backend URL verified on desktop & mobile",
            "Upload final PDF or PPT walkthrough here to complete your Web Dev Track!",
        ],
    },
};

export const AIML_PYTHON_MANUALS: Record<1 | 2 | 3 | 4, DomainLabManual> = {
    1: {
        domainName: "AI/ML Python",
        level: 1,
        badge: "DAY 4 / LEVEL 1  |  AI/ML PYTHON (CORE PROGRAMMING PRACTICALS)",
        title: "Python Core Programming Practicals: Logic, Functions, Files & OOP",
        subtitle: "8-Page Hands-On Practical Manual (More Practical Coding, Less Theory)",
        objective:
            "Build strong Python coding fluency from scratch through 6 hands-on practicals covering variables/loops, functions, lists & dictionaries, file handling, exception handling, and OOP classes.",
        ruleHeading: "CODING & OUTPUT RULE",
        safetyRule:
            "Type and run EVERY Python script yourself in VS Code or Jupyter. Do not copy-paste blindly — modify at least 1 input/test case and screenshot your terminal output.",
        toolsRequired: [
            "Python 3.10+ installed",
            "VS Code with Python extension (or Jupyter Notebook)",
            "Built-in modules: json, csv, os",
            "Terminal / PowerShell",
        ],
        architectureHeading: "PYTHON CORE PRACTICALS PROGRESSION",
        topologyBoxes: [
            { title: "Logic & Data Structures", subtitle: "Loops, Lists, Dicts, Sets", color: "blue" },
            { title: "Modular Code & Files", subtitle: "Functions, JSON/CSV, Try-Except", color: "amber" },
            { title: "OOP Mini-Project", subtitle: "Classes, Methods & CLI Report", color: "emerald" },
        ],
        modules: [
            {
                stepNumber: 1,
                title: "Variables, Conditionals & Loops (Practical 1-2)",
                goal: "Write a Python script that processes a list of student marks, calculates grades, and counts pass/fail.",
                command: "marks = [88, 42, 76, 91, 35, 64]\npassed = [m for m in marks if m >= 50]\nfor idx, m in enumerate(marks, 1):\n    grade = 'A' if m >= 80 else ('B' if m >= 60 else ('C' if m >= 50 else 'FAIL'))\n    print(f'Student {idx}: {m} -> {grade}')\nprint('Pass count:', len(passed))",
                terminal: {
                    windowTitle: "python practical1_loops.py",
                    prompt: "PS C:\\python_lab> ",
                    command: "python practical1_loops.py",
                    outputLines: [
                        { text: "Student 1: 88 -> A", tone: "green" },
                        { text: "Student 2: 42 -> FAIL", tone: "red" },
                        { text: "Student 3: 76 -> B  |  Student 4: 91 -> A", tone: "cyan" },
                        { text: "Pass count: 4", tone: "green" },
                    ],
                },
                explanation: [
                    "List comprehension [m for m in marks if m >= 50] filters passing scores in one readable line.",
                    "enumerate(marks, 1) gives both 1-based index and value during iteration.",
                ],
                verifyTip: "Add 3 more marks to the list and verify Pass count updates accurately.",
            },
            {
                stepNumber: 2,
                title: "Functions & *args / Default Parameters (Practical 3-4)",
                goal: "Create reusable salary/discount calculator functions with clean return dictionaries.",
                command: "def calculate_bill(amount, tax_rate=0.18, discount=0):\n    discounted = max(0, amount - discount)\n    tax = round(discounted * tax_rate, 2)\n    return {'subtotal': discounted, 'tax': tax, 'total': round(discounted + tax, 2)}\nprint(calculate_bill(2500, discount=300))",
                terminal: {
                    windowTitle: "python practical2_functions.py",
                    prompt: "PS C:\\python_lab> ",
                    command: "python practical2_functions.py",
                    outputLines: [
                        { text: "{'subtotal': 2200, 'tax': 396.0, 'total': 2596.0}", tone: "green" },
                    ],
                },
                explanation: [
                    "Default parameter tax_rate=0.18 makes tax optional while allowing overrides.",
                    "Returning a dict lets callers access subtotal, tax, and total by clear key names.",
                ],
                verifyTip: "Call calculate_bill with 3 different amounts and print formatted totals.",
            },
            {
                stepNumber: 3,
                title: "Dictionaries & Word Frequency Counter (Practical 5-6)",
                goal: "Count word frequencies in a paragraph and find the top 3 most common words.",
                command: "text = 'python is fast and python is easy to learn for ml and python'\nfreq = {}\nfor word in text.lower().split():\n    freq[word] = freq.get(word, 0) + 1\ntop3 = sorted(freq.items(), key=lambda x: x[1], reverse=True)[:3]\nprint('Top 3:', top3)",
                terminal: {
                    windowTitle: "python practical3_dicts.py",
                    prompt: "PS C:\\python_lab> ",
                    command: "python practical3_dicts.py",
                    outputLines: [
                        { text: "Top 3: [('python', 3), ('is', 2), ('and', 2)]", tone: "cyan" },
                    ],
                },
                explanation: [
                    "freq.get(word, 0) safely returns 0 if the word has not been seen yet (avoids KeyError).",
                    "sorted(..., key=lambda x: x[1], reverse=True) sorts key-value tuples by count descending.",
                ],
                verifyTip: "Test with a 3-sentence paragraph of your own and verify Top 3 output.",
            },
            {
                stepNumber: 4,
                title: "File I/O: Read & Write CSV / JSON Data (Practical 7-8)",
                goal: "Save structured records to a JSON file and read them back cleanly using 'with open()'.",
                command: "import json\ninterns = [{'name': 'Aarav', 'score': 92}, {'name': 'Diya', 'score': 87}]\nwith open('interns.json', 'w') as f:\n    json.dump(interns, f, indent=2)\nwith open('interns.json') as f:\n    loaded = json.load(f)\nprint('Loaded records:', len(loaded), loaded[0])",
                terminal: {
                    windowTitle: "python practical4_files.py",
                    prompt: "PS C:\\python_lab> ",
                    command: "python practical4_files.py",
                    outputLines: [
                        { text: "Loaded records: 2 {'name': 'Aarav', 'score': 92}", tone: "green" },
                    ],
                },
                explanation: [
                    "with open(...) automatically closes the file even if an error occurs.",
                    "json.dump / json.load converts between Python lists/dicts and JSON text.",
                ],
                verifyTip: "Open interns.json in VS Code to inspect the formatted JSON output.",
            },
            {
                stepNumber: 5,
                title: "Exception Handling: Safe Input & Division (Practical 9)",
                goal: "Prevent crashes on invalid user input or ZeroDivisionError using try/except/finally.",
                command: "def safe_divide(a, b):\n    try:\n        return round(float(a) / float(b), 3)\n    except ZeroDivisionError:\n        return 'Error: Cannot divide by zero'\n    except ValueError:\n        return 'Error: Invalid number'\nprint(safe_divide(10, 2), '|', safe_divide(10, 0), '|', safe_divide('abc', 2))",
                terminal: {
                    windowTitle: "python practical5_exceptions.py",
                    prompt: "PS C:\\python_lab> ",
                    command: "python practical5_exceptions.py",
                    outputLines: [
                        { text: "5.0 | Error: Cannot divide by zero | Error: Invalid number", tone: "yellow" },
                    ],
                },
                explanation: [
                    "Catching specific exceptions (ZeroDivisionError, ValueError) gives exact, helpful feedback.",
                ],
                verifyTip: "Ensure the script completes all 3 calls without crashing.",
            },
            {
                stepNumber: 6,
                title: "Object-Oriented Programming: Expense Tracker Class (Practical 10)",
                goal: "Build an ExpenseTracker class with add_expense(), total(), and summary() methods.",
                command: "class ExpenseTracker:\n    def __init__(self):\n        self.items = []\n    def add(self, title, amount):\n        self.items.append({'title': title, 'amount': amount})\n    def total(self):\n        return sum(x['amount'] for x in self.items)\nt = ExpenseTracker()\nt.add('Server', 1200); t.add('Domain', 800)\nprint('Total Spend:', t.total())",
                terminal: {
                    windowTitle: "python practical6_oop.py",
                    prompt: "PS C:\\python_lab> ",
                    command: "python practical6_oop.py",
                    outputLines: [
                        { text: "Total Spend: 2000", tone: "green" },
                    ],
                },
                explanation: [
                    "__init__ initializes per-object state (self.items) so multiple trackers stay independent.",
                    "sum(x['amount'] for x in self.items) computes total using a generator expression.",
                ],
                verifyTip: "Add a method filter_above(limit) and test it with limit=900.",
            },
        ],
        troubleshooting: [
            {
                issue: "IndentationError: expected an indented block",
                fix: "Use consistent 4 spaces for every block inside def, for, if, and class (do not mix tabs & spaces).",
            },
            {
                issue: "FileNotFoundError when reading interns.json",
                fix: "Make sure you run python from the same folder where interns.json was created.",
            },
        ],
        deliverables: [
            "6 working Python practical scripts (.py or .ipynb)",
            "PDF or PPT with code + terminal output screenshots for all 6 practicals",
            "Upload PDF/PPT here to auto-unlock Level 2 (NumPy, Pandas & EDA Charts)",
        ],
    },
    2: {
        domainName: "AI/ML Python",
        level: 2,
        badge: "DAY 5 / LEVEL 2  |  AI/ML PYTHON (NUMPY, PANDAS & EDA)",
        title: "Data Cleaning, NumPy Vectorization & EDA Visualization",
        subtitle: "8-Page Practical Lab Manual: Clean Real CSV Data & Plot 4 Analytical Charts",
        objective:
            "Use NumPy & Pandas to inspect, clean, deduplicate, impute missing values, cap IQR outliers, and generate 4 publication-ready Matplotlib/Seaborn charts.",
        ruleHeading: "DATA CLEANING RULE",
        safetyRule:
            "Always keep raw_sales.csv untouched. Save your cleaned DataFrame to cleaned_sales.csv and verify df.isna().sum() is 0 before plotting.",
        toolsRequired: [
            "Python virtual environment (venv)",
            "numpy, pandas, matplotlib, seaborn",
            "Raw CSV sales dataset",
            "VS Code / Jupyter Notebook",
        ],
        architectureHeading: "PYTHON EDA PIPELINE",
        topologyBoxes: [
            { title: "Raw CSV Dataset", subtitle: "Nulls, Duplicates, Outliers", color: "blue" },
            { title: "Pandas & NumPy", subtitle: "Clean, Impute & IQR Cap", color: "amber" },
            { title: "Matplotlib / Seaborn", subtitle: "4 Saved PNG Charts + Insights", color: "emerald" },
        ],
        modules: [
            {
                stepNumber: 1,
                title: "Setup Virtual Environment & Inspect CSV Shape",
                goal: "Create venv, install data libraries, and inspect columns, dtypes, and missing counts.",
                command: "python -m venv venv\npip install numpy pandas matplotlib seaborn\nimport pandas as pd\ndf = pd.read_csv('raw_sales.csv')\nprint('Shape:', df.shape)\nprint(df.isna().sum())",
                terminal: {
                    windowTitle: "python eda_step1.py",
                    prompt: "PS C:\\ml_lab> ",
                    command: "python eda_step1.py",
                    outputLines: [
                        { text: "Shape: (1250, 7)", tone: "cyan" },
                        { text: "order_date: 18  |  amount: 24  |  category: 9", tone: "yellow" },
                    ],
                },
                explanation: [
                    "df.shape shows (rows, columns); df.isna().sum() counts nulls per column.",
                ],
                verifyTip: "Record the initial row count and missing values count for your report.",
            },
            {
                stepNumber: 2,
                title: "Remove Duplicates & Fix Date / Numeric Types",
                goal: "Drop exact duplicate rows and convert messy strings into datetime and float.",
                command: "df = df.drop_duplicates()\ndf['order_date'] = pd.to_datetime(df['order_date'], errors='coerce')\ndf['amount'] = pd.to_numeric(df['amount'].astype(str).str.replace(',', ''), errors='coerce')\nprint('After dedup:', df.shape)",
                terminal: {
                    windowTitle: "Pandas Type Conversion",
                    prompt: ">>> ",
                    command: "df.dtypes",
                    outputLines: [
                        { text: "order_date    datetime64[ns]", tone: "green" },
                        { text: "amount               float64", tone: "green" },
                    ],
                },
                explanation: [
                    "errors='coerce' converts unparseable strings to NaT/NaN instead of crashing.",
                ],
                verifyTip: "Confirm order_date is datetime64 and amount is float64.",
            },
            {
                stepNumber: 3,
                title: "Impute Missing Numeric & Categorical Values",
                goal: "Fill numeric nulls with median and categorical nulls with mode.",
                command: "df['amount'] = df['amount'].fillna(df['amount'].median())\ndf['category'] = df['category'].fillna(df['category'].mode()[0])\ndf = df.dropna(subset=['order_date'])\nprint('Remaining nulls:', df.isna().sum().sum())",
                terminal: {
                    windowTitle: "Missing Value Audit",
                    prompt: ">>> ",
                    command: "df.isna().sum().sum()",
                    outputLines: [
                        { text: "Remaining nulls: 0", tone: "green" },
                    ],
                },
                explanation: [
                    "Median is resistant to extreme outliers compared to mean.",
                    "mode()[0] picks the most frequent category label.",
                ],
                verifyTip: "Ensure df.isna().sum().sum() prints 0.",
            },
            {
                stepNumber: 4,
                title: "Detect & Cap Outliers Using IQR Formula",
                goal: "Compute Q1, Q3, IQR and clip extreme values to [Q1-1.5*IQR, Q3+1.5*IQR].",
                command: "Q1 = df['amount'].quantile(0.25)\nQ3 = df['amount'].quantile(0.75)\nIQR = Q3 - Q1\nlow, high = Q1 - 1.5 * IQR, Q3 + 1.5 * IQR\ndf['amount_clean'] = df['amount'].clip(low, high)\nprint(f'Clipped range: {low:.2f} to {high:.2f}')",
                terminal: {
                    windowTitle: "Outlier Capping Result",
                    prompt: ">>> ",
                    command: "df[['amount','amount_clean']].describe()",
                    outputLines: [
                        { text: "Max before cap: 98500.00  |  Max after cap: 4250.00", tone: "cyan" },
                    ],
                },
                explanation: [
                    "clip(low, high) preserves all rows while preventing extreme anomalies from skewing ML models.",
                ],
                verifyTip: "Compare mean and max before vs after clipping.",
            },
            {
                stepNumber: 5,
                title: "NumPy Aggregations & Feature Engineering",
                goal: "Create month and revenue_tier columns using vectorized Pandas/NumPy operations.",
                command: "import numpy as np\ndf['month'] = df['order_date'].dt.to_period('M').astype(str)\ndf['tier'] = np.where(df['amount_clean'] >= 1500, 'High', 'Standard')\nprint(df.groupby('tier')['amount_clean'].agg(['count', 'mean', 'sum']))",
                terminal: {
                    windowTitle: "Grouped Summary",
                    prompt: ">>> ",
                    command: "df.groupby('tier')...",
                    outputLines: [
                        { text: "High: count=340, mean=2410.5  |  Standard: count=860, mean=640.2", tone: "green" },
                    ],
                },
                explanation: [
                    "np.where is 50x faster than Python for-loops on DataFrames.",
                ],
                verifyTip: "Save cleaned_sales.csv using df.to_csv('cleaned_sales.csv', index=False).",
            },
            {
                stepNumber: 6,
                title: "Generate & Save 4 Labeled EDA Charts",
                goal: "Plot Histogram, Category Bar, Monthly Trend Line, and Correlation Heatmap.",
                command: "import matplotlib.pyplot as plt, seaborn as sns\nsns.barplot(data=df, x='category', y='amount_clean', estimator=sum)\nplt.title('Total Revenue by Category'); plt.tight_layout()\nplt.savefig('chart_category.png', dpi=150)",
                terminal: {
                    windowTitle: "Charts Exported",
                    prompt: "ls ",
                    command: "*.png",
                    outputLines: [
                        { text: "chart_hist.png  chart_category.png  chart_trend.png  chart_heatmap.png", tone: "green" },
                    ],
                },
                explanation: [
                    "plt.tight_layout() prevents axis labels from getting cut off in saved PNGs.",
                ],
                verifyTip: "Embed all 4 PNG charts + 5 key data insights in your PDF/PPT.",
            },
        ],
        troubleshooting: [
            {
                issue: "ValueError: Could not convert string to float",
                fix: "Strip currency symbols and commas (e.g. .str.replace('[₹$,]', '', regex=True)) before pd.to_numeric.",
            },
            {
                issue: "Blank chart PNG saved",
                fix: "Always call plt.savefig(...) BEFORE plt.show(), because plt.show() clears the figure.",
            },
        ],
        deliverables: [
            "Python script / notebook + cleaned_sales.csv",
            "4 labeled PNG charts + 5 analytical insights in PDF or PPT",
            "Upload PDF/PPT here to auto-unlock Level 3 (ML Model Training)",
        ],
    },
    3: {
        domainName: "AI/ML Python",
        level: 3,
        badge: "DAY 6 / LEVEL 3  |  AI/ML PYTHON (MACHINE LEARNING MODELS)",
        title: "Train, Evaluate & Compare 3 Machine Learning Models",
        subtitle: "8-Page Practical Lab Manual: Scikit-Learn Regression/Classification & Metrics",
        objective:
            "Split your cleaned dataset into Train/Test sets, train 3 ML models (Linear/Logistic Regression, Decision Tree, Random Forest), and compare their accuracy/RMSE objectively.",
        ruleHeading: "ML EVALUATION RULE",
        safetyRule:
            "NEVER fit scalers or encoders on the full dataset before splitting. Always run train_test_split first to prevent data leakage.",
        toolsRequired: [
            "scikit-learn, pandas, numpy",
            "Cleaned CSV dataset from Level 2",
            "Matplotlib for Confusion Matrix / Error plot",
        ],
        architectureHeading: "SCIKIT-LEARN TRAINING & COMPARISON PIPELINE",
        topologyBoxes: [
            { title: "Train / Test Split", subtitle: "80% Train | 20% Test (random_state=42)", color: "blue" },
            { title: "3 ML Models", subtitle: "Linear/LogReg | Tree | RandomForest", color: "amber" },
            { title: "Metrics Comparison", subtitle: "RMSE / R2 or Accuracy / F1", color: "emerald" },
        ],
        modules: [
            {
                stepNumber: 1,
                title: "Prepare Features (X) & Target (y) + Train/Test Split",
                goal: "One-hot encode categorical columns and split data 80/20 reproducibly.",
                command: "from sklearn.model_selection import train_test_split\nX = pd.get_dummies(df[['category', 'tier', 'qty']], drop_first=True)\ny = df['amount_clean']\nX_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)\nprint(X_train.shape, X_test.shape)",
                terminal: {
                    windowTitle: "Train / Test Split",
                    prompt: ">>> ",
                    command: "print(X_train.shape, X_test.shape)",
                    outputLines: [
                        { text: "(960, 6) (240, 6)", tone: "green" },
                    ],
                },
                explanation: [
                    "random_state=42 ensures identical splits every run for fair model comparison.",
                ],
                verifyTip: "Check X_train.shape[0] + X_test.shape[0] equals total rows.",
            },
            {
                stepNumber: 2,
                title: "Train Model 1: Linear Regression Baseline",
                goal: "Fit LinearRegression and compute MAE, RMSE, and R2 Score.",
                command: "from sklearn.linear_model import LinearRegression\nfrom sklearn.metrics import mean_absolute_error, root_mean_squared_error, r2_score\nm1 = LinearRegression().fit(X_train, y_train)\np1 = m1.predict(X_test)\nprint('LR RMSE:', round(root_mean_squared_error(y_test, p1), 2), 'R2:', round(r2_score(y_test, p1), 3))",
                terminal: {
                    windowTitle: "Model 1: Linear Regression",
                    prompt: ">>> ",
                    command: "evaluate(LinearRegression)",
                    outputLines: [
                        { text: "LR RMSE: 312.45  |  R2: 0.742", tone: "cyan" },
                    ],
                },
                explanation: [
                    "Always build a fast linear baseline first before trying complex tree ensembles.",
                ],
                verifyTip: "Record MAE, RMSE, and R2 in your comparison table.",
            },
            {
                stepNumber: 3,
                title: "Train Model 2: Decision Tree Regressor",
                goal: "Train DecisionTreeRegressor(max_depth=6) to capture non-linear rules.",
                command: "from sklearn.tree import DecisionTreeRegressor\nm2 = DecisionTreeRegressor(max_depth=6, random_state=42).fit(X_train, y_train)\np2 = m2.predict(X_test)\nprint('DT RMSE:', round(root_mean_squared_error(y_test, p2), 2), 'R2:', round(r2_score(y_test, p2), 3))",
                terminal: {
                    windowTitle: "Model 2: Decision Tree",
                    prompt: ">>> ",
                    command: "evaluate(DecisionTree)",
                    outputLines: [
                        { text: "DT RMSE: 245.10  |  R2: 0.841", tone: "green" },
                    ],
                },
                explanation: [
                    "max_depth=6 prevents the tree from memorizing noise (overfitting).",
                ],
                verifyTip: "Compare train R2 vs test R2 to check for overfitting.",
            },
            {
                stepNumber: 4,
                title: "Train Model 3: Random Forest Ensemble",
                goal: "Train 150 decision trees averaged together for higher accuracy and stability.",
                command: "from sklearn.ensemble import RandomForestRegressor\nm3 = RandomForestRegressor(n_estimators=150, max_depth=8, random_state=42).fit(X_train, y_train)\np3 = m3.predict(X_test)\nprint('RF RMSE:', round(root_mean_squared_error(y_test, p3), 2), 'R2:', round(r2_score(y_test, p3), 3))",
                terminal: {
                    windowTitle: "Model 3: Random Forest",
                    prompt: ">>> ",
                    command: "evaluate(RandomForest)",
                    outputLines: [
                        { text: "RF RMSE: 198.30  |  R2: 0.896 (BEST)", tone: "green" },
                    ],
                },
                explanation: [
                    "Random Forest reduces variance by averaging predictions across 150 bootstrapped trees.",
                ],
                verifyTip: "Verify Random Forest beats the baseline on test RMSE.",
            },
            {
                stepNumber: 5,
                title: "Inspect Feature Importance",
                goal: "Find which input features drive predictions the most.",
                command: "imp = pd.Series(m3.feature_importances_, index=X.columns).sort_values(ascending=False)\nprint(imp)\nimp.plot(kind='barh', title='Feature Importance'); plt.tight_layout(); plt.savefig('feature_imp.png')",
                terminal: {
                    windowTitle: "Feature Importance",
                    prompt: ">>> ",
                    command: "print(imp)",
                    outputLines: [
                        { text: "qty: 0.62  |  tier_Standard: 0.24  |  category_Electronics: 0.14", tone: "cyan" },
                    ],
                },
                explanation: [
                    "Feature importance explains your model to business stakeholders clearly.",
                ],
                verifyTip: "Include feature_imp.png in your submission report.",
            },
            {
                stepNumber: 6,
                title: "Build Comparison Table & Pick Winner",
                goal: "Print a clean pandas comparison DataFrame across all 3 models.",
                command: "results = pd.DataFrame([\n  {'Model': 'LinearRegression', 'RMSE': 312.45, 'R2': 0.742},\n  {'Model': 'DecisionTree', 'RMSE': 245.10, 'R2': 0.841},\n  {'Model': 'RandomForest', 'RMSE': 198.30, 'R2': 0.896}\n])\nprint(results)",
                terminal: {
                    windowTitle: "Model Comparison Summary",
                    prompt: ">>> ",
                    command: "print(results)",
                    outputLines: [
                        { text: "Winner: RandomForest (Lowest RMSE: 198.30, Highest R2: 0.896)", tone: "green" },
                    ],
                },
                explanation: [
                    "Always select the winner using unseen test-set metrics, never training-set accuracy.",
                ],
                verifyTip: "Screenshot the comparison table for your PDF/PPT.",
            },
        ],
        troubleshooting: [
            {
                issue: "ValueError: could not convert string to float in X",
                fix: "Convert all categorical text columns using pd.get_dummies() or OneHotEncoder before .fit().",
            },
        ],
        deliverables: [
            "Python notebook comparing 3 ML models with test metrics",
            "Feature Importance chart + Comparison Table in PDF or PPT",
            "Upload PDF/PPT here to auto-unlock Level 4 (Tuning & Streamlit App)",
        ],
    },
    4: {
        domainName: "AI/ML Python",
        level: 4,
        badge: "DAY 7 / FINAL OUTPUT  |  AI/ML PYTHON (TUNING & STREAMLIT)",
        title: "Hyperparameter Tuning (GridSearchCV) & Live Streamlit App",
        subtitle: "8-Page Practical Lab Manual: Export Tuned Model & Build Interactive Web Demo",
        objective:
            "Tune your best ML model with GridSearchCV, save it with joblib, and build a live interactive Streamlit web app where users can enter inputs and get real-time predictions.",
        ruleHeading: "PRODUCTION ML RULE",
        safetyRule:
            "Save the exact feature column list alongside your model (e.g. joblib.dump({'model': best, 'columns': list(X.columns)})) so Streamlit inputs align 100%.",
        toolsRequired: [
            "scikit-learn, joblib, streamlit",
            "Best model from Level 3",
            "Browser to preview localhost:8501",
        ],
        architectureHeading: "MODEL TUNING -> JOBLIB -> STREAMLIT UI",
        topologyBoxes: [
            { title: "GridSearchCV", subtitle: "5-Fold Cross Validation Tuning", color: "blue" },
            { title: "model_bundle.pkl", subtitle: "Saved via joblib.dump()", color: "amber" },
            { title: "Streamlit Web App", subtitle: "Interactive Prediction UI (:8501)", color: "emerald" },
        ],
        modules: [
            {
                stepNumber: 1,
                title: "Tune Hyperparameters with GridSearchCV",
                goal: "Search across n_estimators and max_depth using 5-fold cross-validation.",
                command: "from sklearn.model_selection import GridSearchCV\nparam_grid = {'n_estimators': [100, 200], 'max_depth': [6, 10, None]}\ngs = GridSearchCV(RandomForestRegressor(random_state=42), param_grid, cv=5, scoring='r2')\ngs.fit(X_train, y_train)\nprint('Best params:', gs.best_params_, 'CV R2:', round(gs.best_score_, 3))",
                terminal: {
                    windowTitle: "GridSearchCV Output",
                    prompt: ">>> ",
                    command: "gs.fit(X_train, y_train)",
                    outputLines: [
                        { text: "Best params: {'max_depth': 10, 'n_estimators': 200}  CV R2: 0.904", tone: "green" },
                    ],
                },
                explanation: [
                    "cv=5 tests each combination on 5 folds so you don't overfit to a single split.",
                ],
                verifyTip: "Check that gs.best_estimator_ improves or matches your Level 3 score.",
            },
            {
                stepNumber: 2,
                title: "Save Tuned Model & Columns with joblib",
                goal: "Persist the trained model to disk so the Streamlit app loads in milliseconds.",
                command: "import joblib\njoblib.dump({'model': gs.best_estimator_, 'columns': list(X.columns)}, 'model_bundle.pkl')\nprint('Saved model_bundle.pkl')",
                terminal: {
                    windowTitle: "Model Export",
                    prompt: ">>> ",
                    command: "ls -lh model_bundle.pkl",
                    outputLines: [
                        { text: "model_bundle.pkl  (2.4 MB)  -> Ready for Streamlit", tone: "green" },
                    ],
                },
                explanation: [
                    "Bundling 'columns' prevents column-order mismatches at inference time.",
                ],
                verifyTip: "Verify model_bundle.pkl exists in your project folder.",
            },
            {
                stepNumber: 3,
                title: "Create app.py Streamlit Prediction UI",
                goal: "Build a clean Streamlit sidebar & form that loads model_bundle.pkl and predicts.",
                command: "import streamlit as st, joblib, pandas as pd\nst.title('Sales Prediction AI App')\nbundle = joblib.load('model_bundle.pkl')\nqty = st.number_input('Order Quantity', 1, 100, 5)\nif st.button('Predict'):\n    row = pd.DataFrame([{'qty': qty}]).reindex(columns=bundle['columns'], fill_value=0)\n    pred = bundle['model'].predict(row)[0]\n    st.success(f'Predicted Revenue: Rs. {pred:,.2f}')",
                terminal: {
                    windowTitle: "streamlit run app.py",
                    prompt: "PS C:\\ml_lab> ",
                    command: "streamlit run app.py",
                    outputLines: [
                        { text: "Local URL: http://localhost:8501", tone: "cyan" },
                        { text: "Prediction rendered: Rs. 3,420.50", tone: "green" },
                    ],
                },
                explanation: [
                    "reindex(columns=bundle['columns'], fill_value=0) aligns user input with all one-hot columns safely.",
                ],
                verifyTip: "Test 3 different input combinations in the Streamlit browser UI.",
            },
            {
                stepNumber: 4,
                title: "Add Dataset Preview & Feature Chart in Streamlit",
                goal: "Display st.dataframe() and st.bar_chart() inside the app for full interactivity.",
                command: "st.subheader('Training Data Insights')\ndf = pd.read_csv('cleaned_sales.csv')\nst.bar_chart(df.groupby('category')['amount_clean'].sum())",
                terminal: {
                    windowTitle: "Streamlit Dashboard View",
                    prompt: "check ",
                    command: "http://localhost:8501",
                    outputLines: [
                        { text: "[PASS] Interactive prediction + bar chart rendered cleanly", tone: "green" },
                    ],
                },
                explanation: [
                    "Combining prediction inputs with EDA charts creates a complete AI product demo.",
                ],
                verifyTip: "Capture full-page screenshots of your running Streamlit app.",
            },
            {
                stepNumber: 5,
                title: "Create requirements.txt & Test Clean Run",
                goal: "Freeze exact library versions so anyone can run your app.",
                command: "pip freeze > requirements.txt\ntype requirements.txt",
                terminal: {
                    windowTitle: "requirements.txt",
                    prompt: "PS C:\\ml_lab> ",
                    command: "type requirements.txt",
                    outputLines: [
                        { text: "streamlit==1.40.0  scikit-learn==1.5.2  pandas==2.2.3  joblib==1.4.2", tone: "cyan" },
                    ],
                },
                explanation: [
                    "requirements.txt is required for deploying Streamlit apps to Streamlit Community Cloud.",
                ],
                verifyTip: "Push code + requirements.txt to GitHub.",
            },
            {
                stepNumber: 6,
                title: "Compile Final AI/ML Portfolio Report",
                goal: "Summarize data cleaning, 3-model benchmark, tuning gain, and Streamlit demo screenshots.",
                command: "# Final Report Sections:\n# 1. Problem & Dataset  2. EDA Charts  3. 3-Model Comparison  4. GridSearch Gain  5. Streamlit Demo",
                terminal: {
                    windowTitle: "Final AI/ML Track Check",
                    prompt: "check ",
                    command: "All 4 Levels Complete",
                    outputLines: [
                        { text: "[PASS] Notebook + model_bundle.pkl + Streamlit app verified", tone: "green" },
                    ],
                },
                explanation: [
                    "Clear storytelling + reproducible metrics complete your AI/ML Python internship track.",
                ],
                verifyTip: "Upload your final PDF or PPT here to complete your AI/ML Python track!",
            },
        ],
        troubleshooting: [
            {
                issue: "streamlit: command not found",
                fix: "Activate your venv first (venv\\Scripts\\activate) or run: python -m streamlit run app.py",
            },
        ],
        deliverables: [
            "Tuned ML notebook + model_bundle.pkl + Streamlit app.py + requirements.txt",
            "Screenshots of GridSearchCV output & live Streamlit UI",
            "Upload final PDF or PPT here to complete your AI/ML Python Track!",
        ],
    },
};

export const DATA_ANALYSIS_MANUALS: Record<1 | 2 | 3 | 4, DomainLabManual> = {
    1: {
        domainName: "Data Analysis",
        level: 1,
        badge: "DAY 4 / LEVEL 1  |  DATA ANALYSIS (ADVANCED EXCEL PRACTICALS)",
        title: "Advanced Excel: Data Cleaning, XLOOKUP, SUMIFS & Pivot Dashboards",
        subtitle: "8-Page Practical Lab Manual: Formulas, Pivot Tables & Clean CSV Export for SQL",
        objective:
            "Master Advanced Excel practicals: clean raw messy sales data with TRIM/PROPER/DATEVALUE, use XLOOKUP & SUMIFS, build Pivot Tables with slicers, and export clean CSVs for SQL.",
        ruleHeading: "DATA INTEGRITY RULE",
        safetyRule:
            "Always duplicate the Raw_Data tab into Clean_Data before editing. Never overwrite original raw records so you can audit every transformation.",
        toolsRequired: [
            "Microsoft Excel 2019+ / Excel 365",
            "Raw messy sales workbook (.xlsx / .csv)",
            "PowerPoint / Word for Before-After PDF",
        ],
        architectureHeading: "ADVANCED EXCEL CLEANING & DASHBOARD FLOW",
        topologyBoxes: [
            { title: "Raw Messy Sheet", subtitle: "Duplicates, Spaces, Mixed Dates", color: "blue" },
            { title: "Advanced Formulas", subtitle: "TRIM, XLOOKUP, SUMIFS, IFERROR", color: "amber" },
            { title: "Pivot + Clean CSV", subtitle: "KPI Pivot Dashboard & SQL Export", color: "emerald" },
        ],
        modules: [
            {
                stepNumber: 1,
                title: "Remove Duplicates & Audit Blank Cells",
                goal: "Deduplicate exact order rows and flag missing critical fields with ISBLANK.",
                command: "=IF(OR(ISBLANK(B2), B2=\"\", ISBLANK(E2)), \"MISSING\", \"OK\")",
                terminal: {
                    windowTitle: "Excel Formula Audit",
                    prompt: "excel> ",
                    command: "Data -> Remove Duplicates (Order_ID)",
                    outputLines: [
                        { text: "14 duplicate values found and removed; 1,186 unique rows remain.", tone: "green" },
                        { text: "9 rows flagged as MISSING for review.", tone: "yellow" },
                    ],
                },
                explanation: [
                    "ISBLANK catches empty cells; OR checks multiple required columns at once.",
                ],
                verifyTip: "Document exact duplicate count removed in your Cleaning_Log tab.",
            },
            {
                stepNumber: 2,
                title: "Clean Text Casing & Extra Spaces (TRIM + PROPER)",
                goal: "Fix inconsistent customer & city names like '  rahul  SHARMA ' -> 'Rahul Sharma'.",
                command: "=PROPER(TRIM(C2))",
                terminal: {
                    windowTitle: "Text Standardization",
                    prompt: "excel> ",
                    command: "=PROPER(TRIM(C2))",
                    outputLines: [
                        { text: "'  rahul  SHARMA '  -->  'Rahul Sharma'", tone: "green" },
                    ],
                },
                explanation: [
                    "TRIM removes leading, trailing, and double spaces; PROPER capitalizes each word.",
                ],
                verifyTip: "Paste Values (Ctrl+Shift+V) after verifying so formulas become clean text.",
            },
            {
                stepNumber: 3,
                title: "Lookup Product Price & Category with XLOOKUP / INDEX-MATCH",
                goal: "Pull unit_price from the Products sheet into Orders without manual copy-paste.",
                command: "=IFERROR(XLOOKUP(D2, Products!$A$2:$A$50, Products!$C$2:$C$50, 0), 0)\n# Alternative for older Excel:\n=IFERROR(INDEX(Products!$C$2:$C$50, MATCH(D2, Products!$A$2:$A$50, 0)), 0)",
                terminal: {
                    windowTitle: "XLOOKUP Price Mapping",
                    prompt: "excel> ",
                    command: "=XLOOKUP(D2, Products!A:A, Products!C:C, 0)",
                    outputLines: [
                        { text: "Matched 1,186 / 1,186 product prices (0 #N/A errors)", tone: "green" },
                    ],
                },
                explanation: [
                    "IFERROR(..., 0) prevents ugly #N/A errors from breaking SUM formulas.",
                ],
                verifyTip: "Filter for 0 to confirm every Product_ID matched cleanly.",
            },
            {
                stepNumber: 4,
                title: "Multi-Condition KPIs with SUMIFS & COUNTIFS",
                goal: "Build a dynamic summary table calculating total revenue by Region and Category.",
                command: "=SUMIFS(Clean_Data!$G$2:$G$1187, Clean_Data!$B$2:$B$1187, $A5, Clean_Data!$E$2:$E$1187, B$4)",
                terminal: {
                    windowTitle: "SUMIFS Regional Matrix",
                    prompt: "excel> ",
                    command: "SUMIFS(Revenue, Region, Category)",
                    outputLines: [
                        { text: "West + Tech: 4,82,500  |  North + Tech: 3,91,200", tone: "cyan" },
                    ],
                },
                explanation: [
                    "Mixed references ($A5 and B$4) let you drag one SUMIFS formula across the entire table.",
                ],
                verifyTip: "Check grand total of SUMIFS matrix equals SUM(Clean_Data!G:G).",
            },
            {
                stepNumber: 5,
                title: "Build Interactive Pivot Table + Slicers",
                goal: "Insert a Pivot Table showing Monthly Revenue & Top 5 Products with Region Slicer.",
                command: "Insert -> PivotTable -> Rows: Order_Month | Columns: Region | Values: Sum of Revenue\nPivotTable Analyze -> Insert Slicer (Region, Category)",
                terminal: {
                    windowTitle: "Pivot Dashboard Check",
                    prompt: "excel> ",
                    command: "PivotTable + 2 Slicers",
                    outputLines: [
                        { text: "[PASS] Slicers filter Pivot Chart & KPIs dynamically", tone: "green" },
                    ],
                },
                explanation: [
                    "Slicers make Excel reports interactive for managers without touching formulas.",
                ],
                verifyTip: "Add Conditional Formatting (Data Bars) on revenue cells.",
            },
            {
                stepNumber: 6,
                title: "Standardize Dates (YYYY-MM-DD) & Export Clean CSV",
                goal: "Format dates to YYYY-MM-DD so PostgreSQL/MySQL imports cleanly without date parse errors.",
                command: "Format Cells -> Custom -> yyyy-mm-dd\nFile -> Save As -> CSV UTF-8 (Comma delimited) -> clean_sales.csv",
                terminal: {
                    windowTitle: "CSV Export Ready for SQL",
                    prompt: "check ",
                    command: "clean_sales.csv",
                    outputLines: [
                        { text: "order_id,order_date,customer_name,region,category,qty,revenue", tone: "cyan" },
                        { text: "1001,2026-11-04,Rahul Sharma,West,Tech,2,24000.00", tone: "green" },
                    ],
                },
                explanation: [
                    "SQL databases expect ISO dates (YYYY-MM-DD) and plain numbers without currency symbols.",
                ],
                verifyTip: "Open clean_sales.csv in Notepad to verify no ₹ or comma-inside-number issues.",
            },
        ],
        troubleshooting: [
            {
                issue: "SUMIFS returns 0 even when matching rows exist",
                fix: "Check if numbers are stored as text or if extra spaces exist in text criteria (use TRIM).",
            },
        ],
        deliverables: [
            "Cleaned Excel workbook (.xlsx) with Pivot Dashboard & Cleaning_Log",
            "Exported clean_sales.csv + Before/After PDF or PPT report",
            "Upload PDF/PPT here to auto-unlock Level 2 (SQL Business Analytics)",
        ],
    },
    2: {
        domainName: "Data Analysis",
        level: 2,
        badge: "DAY 5 / LEVEL 2  |  DATA ANALYSIS (SQL BUSINESS ANALYTICS)",
        title: "SQL Analytics: Normalized Tables, JOINs, GROUP BY & Window Functions",
        subtitle: "8-Page Practical Lab Manual: Import Clean CSV & Answer 10 Business Questions",
        objective:
            "Import your cleaned Excel CSV into SQL (PostgreSQL/MySQL), build normalized tables, and write 10 practical business queries using JOINs, GROUP BY, CTEs, and Window Functions.",
        ruleHeading: "SQL VERIFICATION RULE",
        safetyRule:
            "Always verify your SQL total revenue matches your Level 1 Excel grand total before answering the 10 business questions.",
        toolsRequired: [
            "PostgreSQL (pgAdmin) or MySQL Workbench",
            "clean_sales.csv from Level 1",
            "10 commented SQL queries (.sql file)",
        ],
        architectureHeading: "RELATIONAL SQL ANALYTICS FLOW",
        topologyBoxes: [
            { title: "clean_sales.csv", subtitle: "Imported into Staging Table", color: "blue" },
            { title: "Normalized Tables", subtitle: "customers | products | orders", color: "amber" },
            { title: "10 Business Queries", subtitle: "JOIN, GROUP BY, RANK() OVER", color: "emerald" },
        ],
        modules: [
            {
                stepNumber: 1,
                title: "Create Normalized SQL Tables & Import CSV",
                goal: "Define customers, products, and orders tables with primary & foreign keys.",
                command: "CREATE TABLE customers (customer_id SERIAL PRIMARY KEY, name TEXT, region TEXT);\nCREATE TABLE products (product_id SERIAL PRIMARY KEY, product_name TEXT, category TEXT, unit_price NUMERIC(10,2));\nCREATE TABLE orders (order_id INT PRIMARY KEY, order_date DATE, customer_id INT REFERENCES customers(customer_id), product_id INT REFERENCES products(product_id), qty INT);",
                terminal: {
                    windowTitle: "psql / pgAdmin Query Tool",
                    prompt: "sql> ",
                    command: "CREATE TABLE orders (...);",
                    outputLines: [
                        { text: "CREATE TABLE  |  1,186 rows imported successfully", tone: "green" },
                    ],
                },
                explanation: [
                    "FOREIGN KEY (REFERENCES) ensures every order links to a valid customer and product.",
                ],
                verifyTip: "Run SELECT COUNT(*) FROM orders; and match it with your Excel row count.",
            },
            {
                stepNumber: 2,
                title: "Query 1-2: Total Orders, Revenue & Average Order Value (AOV)",
                goal: "Calculate executive KPIs using INNER JOIN and aggregate functions.",
                command: "SELECT COUNT(DISTINCT o.order_id) AS total_orders,\n  SUM(o.qty * p.unit_price) AS total_revenue,\n  ROUND(SUM(o.qty * p.unit_price) / COUNT(DISTINCT o.order_id), 2) AS avg_order_value\nFROM orders o INNER JOIN products p ON o.product_id = p.product_id;",
                terminal: {
                    windowTitle: "KPI Query Result",
                    prompt: "sql> ",
                    command: "SELECT total_orders, total_revenue, aov...",
                    outputLines: [
                        { text: "total_orders: 1186  |  total_revenue: 1845200.00  |  aov: 1555.82", tone: "green" },
                    ],
                },
                explanation: [
                    "COUNT(DISTINCT o.order_id) avoids double-counting multi-line orders.",
                ],
                verifyTip: "Confirm total_revenue matches Excel SUM exactly.",
            },
            {
                stepNumber: 3,
                title: "Query 3-4: Revenue by Region & Category Share %",
                goal: "Group sales by region and category and compute percentage contribution.",
                command: "SELECT c.region, p.category, SUM(o.qty * p.unit_price) AS revenue,\n  ROUND(100.0 * SUM(o.qty * p.unit_price) / SUM(SUM(o.qty * p.unit_price)) OVER (), 2) AS pct_share\nFROM orders o JOIN customers c ON o.customer_id = c.customer_id\nJOIN products p ON o.product_id = p.product_id\nGROUP BY c.region, p.category ORDER BY revenue DESC;",
                terminal: {
                    windowTitle: "Category Share Result",
                    prompt: "sql> ",
                    command: "GROUP BY c.region, p.category",
                    outputLines: [
                        { text: "West | Tech | 482500.00 | 26.15%", tone: "cyan" },
                        { text: "North | Tech | 391200.00 | 21.20%", tone: "cyan" },
                    ],
                },
                explanation: [
                    "SUM(...) OVER () computes the grand total across all groups without a subquery.",
                ],
                verifyTip: "Verify the pct_share column sums to 100%.",
            },
            {
                stepNumber: 4,
                title: "Query 5-6: Monthly Revenue Trend & High-Value Months (HAVING)",
                goal: "Aggregate monthly revenue using DATE_TRUNC and filter strong months with HAVING.",
                command: "SELECT DATE_TRUNC('month', o.order_date)::DATE AS month,\n  SUM(o.qty * p.unit_price) AS monthly_revenue\nFROM orders o JOIN products p ON o.product_id = p.product_id\nGROUP BY 1 HAVING SUM(o.qty * p.unit_price) > 100000 ORDER BY 1;",
                terminal: {
                    windowTitle: "Monthly Trend",
                    prompt: "sql> ",
                    command: "GROUP BY month HAVING > 100000",
                    outputLines: [
                        { text: "2026-10-01 -> 312400.00  |  2026-11-01 -> 428900.00", tone: "green" },
                    ],
                },
                explanation: [
                    "WHERE filters rows BEFORE grouping; HAVING filters groups AFTER SUM/COUNT.",
                ],
                verifyTip: "Screenshot the monthly trend table for your report.",
            },
            {
                stepNumber: 5,
                title: "Query 7-8: Top 3 Products per Region (RANK Window Function + CTE)",
                goal: "Use a CTE and DENSE_RANK() OVER (PARTITION BY region) to rank regional winners.",
                command: "WITH prod_rev AS (\n  SELECT c.region, p.product_name, SUM(o.qty * p.unit_price) AS rev\n  FROM orders o JOIN customers c ON o.customer_id = c.customer_id\n  JOIN products p ON o.product_id = p.product_id GROUP BY 1, 2\n)\nSELECT * FROM (SELECT *, DENSE_RANK() OVER (PARTITION BY region ORDER BY rev DESC) AS rnk FROM prod_rev) t WHERE rnk <= 3;",
                terminal: {
                    windowTitle: "Top 3 Products per Region",
                    prompt: "sql> ",
                    command: "DENSE_RANK() OVER (PARTITION BY region...)",
                    outputLines: [
                        { text: "West | Laptop Pro | 210000 | rnk 1", tone: "green" },
                        { text: "North | Wireless Hub | 145000 | rnk 1", tone: "green" },
                    ],
                },
                explanation: [
                    "PARTITION BY region restarts ranking at 1 for each region.",
                ],
                verifyTip: "Verify each region shows ranks 1, 2, and 3.",
            },
            {
                stepNumber: 6,
                title: "Query 9-10: Repeat Customers & Inactive Products (LEFT JOIN)",
                goal: "Find VIP repeat customers (>3 orders) and products with zero sales using LEFT JOIN.",
                command: "SELECT p.product_name, COALESCE(SUM(o.qty), 0) AS units_sold\nFROM products p LEFT JOIN orders o ON p.product_id = o.product_id\nGROUP BY p.product_name HAVING COALESCE(SUM(o.qty), 0) = 0;",
                terminal: {
                    windowTitle: "Zero-Sales Audit",
                    prompt: "sql> ",
                    command: "LEFT JOIN orders ... = 0",
                    outputLines: [
                        { text: "2 slow-moving products identified with 0 orders", tone: "yellow" },
                    ],
                },
                explanation: [
                    "LEFT JOIN keeps all products even if they have no matching rows in orders.",
                ],
                verifyTip: "Save all 10 queries in queries.sql and screenshot every output.",
            },
        ],
        troubleshooting: [
            {
                issue: "ERROR: column must appear in GROUP BY clause",
                fix: "Every non-aggregated column in SELECT must be listed in GROUP BY.",
            },
        ],
        deliverables: [
            "queries.sql with all 10 commented business queries",
            "PDF or PPT with each SQL query, result screenshot, and business insight",
            "Upload PDF/PPT here to auto-unlock Level 3 (Power BI + SQL Connectivity)",
        ],
    },
    3: {
        domainName: "Data Analysis",
        level: 3,
        badge: "DAY 6 / LEVEL 3  |  DATA ANALYSIS (POWER BI + SQL CONNECTIVITY)",
        title: "Power BI Direct SQL Connectivity, Star Schema & DAX Measures",
        subtitle: "8-Page Practical Lab Manual: Connect Power BI to SQL & Write Business DAX",
        objective:
            "Connect Power BI Desktop directly to your SQL database, build a Star Schema data model with a Date table, write core DAX measures (Total Sales, MoM Growth %), and add slicers.",
        ruleHeading: "MODELING & DAX RULE",
        safetyRule:
            "Never use implicit sums (dragging raw numeric columns into charts). Create explicit DAX measures inside a dedicated _Measures table.",
        toolsRequired: [
            "Power BI Desktop (Free)",
            "Running SQL Database from Level 2",
            "DAX Studio / Power BI Formula Bar",
        ],
        architectureHeading: "SQL -> POWER BI STAR SCHEMA & DAX FLOW",
        topologyBoxes: [
            { title: "SQL Database", subtitle: "orders, customers, products", color: "blue" },
            { title: "Star Schema Model", subtitle: "1-to-Many + Dim_Date Table", color: "amber" },
            { title: "DAX Measures & Visuals", subtitle: "Total Sales, MoM %, Slicers", color: "emerald" },
        ],
        modules: [
            {
                stepNumber: 1,
                title: "Connect Power BI Directly to SQL Database",
                goal: "Use Get Data -> PostgreSQL/MySQL/SQL Server to load your tables into Power BI.",
                command: "Home -> Get Data -> Database -> PostgreSQL/SQL Server\nServer: localhost:5432  |  Database: sales_db\nSelect: orders, customers, products -> Transform Data (Power Query)",
                terminal: {
                    windowTitle: "Power Query Navigator",
                    prompt: "pbi> ",
                    command: "Load orders, customers, products",
                    outputLines: [
                        { text: "1,186 orders loaded  |  0 Power Query errors", tone: "green" },
                    ],
                },
                explanation: [
                    "Check column types in Power Query (Date as Date, unit_price as Decimal) before clicking Close & Apply.",
                ],
                verifyTip: "Confirm zero errors in Power Query Editor.",
            },
            {
                stepNumber: 2,
                title: "Create Dedicated Dim_Date Table in DAX",
                goal: "Generate a continuous calendar table required for Time Intelligence (DATEADD).",
                command: "Dim_Date = ADDCOLUMNS(\n  CALENDAR(MIN(orders[order_date]), MAX(orders[order_date])),\n  \"Year\", YEAR([Date]),\n  \"MonthNo\", MONTH([Date]),\n  \"MonthName\", FORMAT([Date], \"MMM YYYY\")\n)",
                terminal: {
                    windowTitle: "Model View: Dim_Date",
                    prompt: "dax> ",
                    command: "Mark as Date Table -> [Date]",
                    outputLines: [
                        { text: "Dim_Date[Date] (1) ---> (*) orders[order_date]", tone: "green" },
                    ],
                },
                explanation: [
                    "Time intelligence functions like DATEADD require a continuous date table with no gaps.",
                ],
                verifyTip: "Sort MonthName by MonthNo so Jan-Dec appear in calendar order, not alphabetical.",
            },
            {
                stepNumber: 3,
                title: "Wire Star Schema Relationships (1-to-Many)",
                goal: "Connect Dim_Date, customers, and products to the fact table orders.",
                command: "customers[customer_id] (1) -> (*) orders[customer_id]\nproducts[product_id] (1) -> (*) orders[product_id]\nDim_Date[Date] (1) -> (*) orders[order_date]",
                terminal: {
                    windowTitle: "Model View Check",
                    prompt: "check ",
                    command: "Single-direction 1:* filters",
                    outputLines: [
                        { text: "[PASS] Clean Star Schema with zero many-to-many ambiguity", tone: "green" },
                    ],
                },
                explanation: [
                    "Dimension tables filter Fact tables in one direction (1 -> *).",
                ],
                verifyTip: "Screenshot your Model View showing all 4 tables linked cleanly.",
            },
            {
                stepNumber: 4,
                title: "Write Core DAX Measures (Total Sales & AOV)",
                goal: "Create a _Measures table and write Total Sales, Total Orders, and AOV.",
                command: "Total Sales = SUMX(orders, orders[qty] * RELATED(products[unit_price]))\nTotal Orders = DISTINCTCOUNT(orders[order_id])\nAvg Order Value = DIVIDE([Total Sales], [Total Orders], 0)",
                terminal: {
                    windowTitle: "SQL vs Power BI Reconciliation",
                    prompt: "check ",
                    command: "Compare KPI Cards with Level 2 SQL",
                    outputLines: [
                        { text: "SQL Total: 1,845,200.00  ==  Power BI Card: 1,845,200.00", tone: "green" },
                    ],
                },
                explanation: [
                    "SUMX iterates row-by-row using RELATED() to fetch unit_price from the products table.",
                    "DIVIDE(..., ..., 0) safely avoids Infinity/NaN errors.",
                ],
                verifyTip: "Verify Power BI KPI card matches your Level 2 SQL query to the exact decimal!",
            },
            {
                stepNumber: 5,
                title: "Write Time Intelligence DAX (Prev Month & MoM Growth %)",
                goal: "Calculate previous month revenue and Month-over-Month growth percentage.",
                command: "Prev Month Sales = CALCULATE([Total Sales], DATEADD(Dim_Date[Date], -1, MONTH))\nMoM Growth % = DIVIDE([Total Sales] - [Prev Month Sales], [Prev Month Sales], 0)",
                terminal: {
                    windowTitle: "DAX Matrix Output",
                    prompt: "dax> ",
                    command: "MonthName | Total Sales | MoM Growth %",
                    outputLines: [
                        { text: "Nov 2026 | 428,900 | +37.3%", tone: "green" },
                    ],
                },
                explanation: [
                    "CALCULATE modifies filter context; DATEADD shifts the date filter back by 1 month.",
                ],
                verifyTip: "Format MoM Growth % as Percentage with 1 decimal place.",
            },
            {
                stepNumber: 6,
                title: "Add Interactive Slicers & Cross-Filter Charts",
                goal: "Place Region, Category, and Date slicers at the top and verify all visuals react.",
                command: "Visuals: 3 KPI Cards + Monthly Line Chart + Category Bar + Region Slicer",
                terminal: {
                    windowTitle: "Dashboard Interactivity Test",
                    prompt: "check ",
                    command: "Select Region = West",
                    outputLines: [
                        { text: "[PASS] All KPI cards and charts dynamically filtered to West", tone: "green" },
                    ],
                },
                explanation: [
                    "Cross-filtering lets managers slice any KPI by region or date in one click.",
                ],
                verifyTip: "Click Refresh in Power BI after adding 1 test row in SQL to prove live connectivity.",
            },
        ],
        troubleshooting: [
            {
                issue: "DATEADD returns blank",
                fix: "Ensure Dim_Date is marked as Date Table and linked 1-to-many to orders[order_date].",
            },
        ],
        deliverables: [
            "Power BI (.pbix) connected directly to SQL with Star Schema & DAX",
            "Screenshots of Model View, DAX formulas, and SQL-to-PowerBI match",
            "Upload PDF/PPT here to auto-unlock Level 4 (Final Executive Dashboard)",
        ],
    },
    4: {
        domainName: "Data Analysis",
        level: 4,
        badge: "DAY 7 / FINAL OUTPUT  |  DATA ANALYSIS (EXECUTIVE DASHBOARD)",
        title: "Interactive Executive Power BI Dashboard & Insights Report",
        subtitle: "8-Page Practical Lab Manual: Polish UI, Bookmarks, Drill-Through & Business Insights",
        objective:
            "Polish your Power BI dashboard to client-ready executive standards with multi-page navigation, Reset Filters bookmark, conditional formatting, and 5 data-backed business insights.",
        ruleHeading: "EXECUTIVE DESIGN RULE",
        safetyRule:
            "Limit each dashboard page to 4-5 clear visuals, align everything on a grid, use a consistent 3-color palette, and write plain-English chart titles.",
        toolsRequired: [
            "Power BI Desktop (.pbix from Level 3)",
            "Export to PDF / PowerPoint for Insights Report",
        ],
        architectureHeading: "EXECUTIVE BI DELIVERY FLOW",
        topologyBoxes: [
            { title: "Overview Page", subtitle: "KPI Cards, Trend & Region Mix", color: "blue" },
            { title: "Products & Customers", subtitle: "Top 10, Drill-Through & Bookmarks", color: "amber" },
            { title: "Insights Report", subtitle: "5 Findings + 3 Recommendations", color: "emerald" },
        ],
        modules: [
            {
                stepNumber: 1,
                title: "Design Executive Overview Page Layout",
                goal: "Arrange header banner, 4 KPI cards on top, trend line & category bar below.",
                command: "Canvas: 16:9 | Consistent 16px margins | KPI Cards: Total Sales, Orders, AOV, MoM %",
                terminal: {
                    windowTitle: "Layout Alignment Check",
                    prompt: "pbi> ",
                    command: "Format -> Align -> Distribute Horizontally",
                    outputLines: [
                        { text: "[PASS] Clean grid alignment with zero overlapping labels", tone: "green" },
                    ],
                },
                explanation: [
                    "Visual hierarchy puts high-level KPIs at the top-left where executives look first.",
                ],
                verifyTip: "Check that no chart shows truncated axis labels or scrollbars.",
            },
            {
                stepNumber: 2,
                title: "Add Page Navigation & Reset Filters Bookmark",
                goal: "Create Overview / Products / Customers tabs and a 1-click Reset Filters button.",
                command: "View -> Bookmarks -> Add 'Reset_All' (with all slicers cleared)\nInsert -> Buttons -> Reset -> Action: Bookmark -> Reset_All",
                terminal: {
                    windowTitle: "Bookmark Test",
                    prompt: "click ",
                    command: "Reset Filters Button",
                    outputLines: [
                        { text: "[PASS] All active slicers cleared in 1 click", tone: "green" },
                    ],
                },
                explanation: [
                    "Reset buttons prevent users from getting stuck with forgotten filters.",
                ],
                verifyTip: "Test Ctrl+Click on the Reset button in Power BI Desktop.",
            },
            {
                stepNumber: 3,
                title: "Add Dynamic Tooltips & Conditional Formatting",
                goal: "Color MoM Growth % green for positive and red for negative automatically.",
                command: "Format Visual -> Callout Value -> Color (fx) -> Rules: >= 0 Green, < 0 Red",
                terminal: {
                    windowTitle: "Conditional Formatting",
                    prompt: "check ",
                    command: "KPI Color Rules",
                    outputLines: [
                        { text: "+37.3% (Emerald Green)  |  -4.2% (Alert Red)", tone: "green" },
                    ],
                },
                explanation: [
                    "Color-coded KPIs communicate performance in under 2 seconds.",
                ],
                verifyTip: "Filter to a declining month to verify red conditional formatting triggers.",
            },
            {
                stepNumber: 4,
                title: "Build Products & Customers Drill-Down Page",
                goal: "Show Top 10 Products, Top 10 Customers, and Zero-Sales audit table.",
                command: "Visual Filter: Top N -> Top 10 by [Total Sales]",
                terminal: {
                    windowTitle: "Top 10 Analysis",
                    prompt: "check ",
                    command: "Products & Customers Tab",
                    outputLines: [
                        { text: "Top 10 products contribute 64% of total revenue", tone: "cyan" },
                    ],
                },
                explanation: [
                    "Top N filters keep tables focused on high-impact drivers.",
                ],
                verifyTip: "Add a Back button so users can return to Overview easily.",
            },
            {
                stepNumber: 5,
                title: "Write 5 Business Insights & 3 Actionable Recommendations",
                goal: "Translate numbers into clear executive decisions (what happened + why + what to do next).",
                command: "# Insight Example: West Tech grew +37% MoM driven by Laptop Pro; 2 SKUs had 0 sales.\n# Action: Reallocate stock from zero-sales SKUs to West Tech Q1 campaign.",
                terminal: {
                    windowTitle: "Executive Summary",
                    prompt: "check ",
                    command: "5 Insights + 3 Actions",
                    outputLines: [
                        { text: "[PASS] Every insight backed by exact SQL/Power BI numbers", tone: "green" },
                    ],
                },
                explanation: [
                    "Great analysts deliver decisions, not just pretty charts.",
                ],
                verifyTip: "Include exact ₹ / % figures in every bullet point.",
            },
            {
                stepNumber: 6,
                title: "Export Dashboard PDF & Compile Final Report",
                goal: "File -> Export -> Export to PDF and combine with your 5 insights.",
                command: "File -> Export -> Export to PDF -> Combine with Insights Slides",
                terminal: {
                    windowTitle: "Final Data Analysis Delivery",
                    prompt: "check ",
                    command: "PBIX + Executive PDF/PPT",
                    outputLines: [
                        { text: "[PASS] Excel -> SQL -> Power BI pipeline complete!", tone: "green" },
                    ],
                },
                explanation: [
                    "You have built a complete end-to-end BI pipeline from raw messy Excel to SQL to Power BI.",
                ],
                verifyTip: "Upload your final PDF or PPT here to complete your Data Analysis Track!",
            },
        ],
        troubleshooting: [
            {
                issue: "Exported PDF cuts off part of the visual",
                fix: "Ensure all visuals fit cleanly inside the 16:9 canvas with no scrollbars.",
            },
        ],
        deliverables: [
            "Final interactive Power BI (.pbix) dashboard",
            "Executive PDF or PPT with dashboard screenshots, 5 insights & 3 recommendations",
            "Upload final PDF or PPT here to complete your Data Analysis Track!",
        ],
    },
};

export function getDomainLabManual(domainKey: DomainKey, level: 1 | 2 | 3 | 4): DomainLabManual {
    if (domainKey === "WEB_DEVELOPMENT") return WEB_DEV_MANUALS[level];
    if (domainKey === "AIML_PYTHON") return AIML_PYTHON_MANUALS[level];
    if (domainKey === "DATA_ANALYSIS") return DATA_ANALYSIS_MANUALS[level];

    // CYBER_CLOUD: adapt CYBER_LAB_MANUALS to DomainLabManual
    const cyber = CYBER_LAB_MANUALS[level];
    return {
        domainName: "Cyber Security & Cloud",
        level: cyber.level,
        badge: cyber.badge,
        title: cyber.title,
        subtitle: cyber.subtitle,
        objective: cyber.objective,
        ruleHeading: "MANDATORY ETHICAL & SAFETY RULE",
        safetyRule: cyber.safetyRule,
        toolsRequired: cyber.toolsRequired,
        architectureHeading: "LAB ARCHITECTURE & NETWORK TOPOLOGY",
        topologyBoxes: cyber.topologyBoxes,
        modules: cyber.modules,
        troubleshooting: cyber.troubleshooting,
        deliverables: cyber.deliverables,
    };
}
