export type DomainKey =
    | "WEB_DEVELOPMENT"
    | "AIML_PYTHON"
    | "CYBER_CLOUD"
    | "DATA_ANALYSIS";

export interface DomainInfo {
    key: DomainKey;
    label: string;
    shortLabel: string;
    keywords: string[];
}

export interface RoadmapDayTemplate {
    domainKey: DomainKey;
    dayNumber: number;
    title: string;
    priority: "HIGH" | "MEDIUM" | "LOW";
    estimatedHours: string;
    description: string;
    pdfName?: string | null;
    pdfData?: string | null;
}

export const SUPPORTED_DOMAINS: DomainInfo[] = [
    {
        key: "WEB_DEVELOPMENT",
        label: "Web Development",
        shortLabel: "Web Dev",
        keywords: ["web", "full stack", "fullstack", "frontend", "backend", "react", "next", "mern", "html", "ui/ux", "software"],
    },
    {
        key: "AIML_PYTHON",
        label: "AI/ML Python",
        shortLabel: "AI/ML Python",
        keywords: ["ai", "ml", "python", "machine learning", "deep learning", "nlp", "artificial", "genai"],
    },
    {
        key: "CYBER_CLOUD",
        label: "Cyber Security / Cloud Computing",
        shortLabel: "Cyber & Cloud",
        keywords: ["cyber", "security", "cloud", "aws", "azure", "devops", "network", "ethical", "linux", "cloude"],
    },
    {
        key: "DATA_ANALYSIS",
        label: "Data Analysis",
        shortLabel: "Data Analysis",
        keywords: ["data", "analytics", "analysis", "power bi", "powerbi", "tableau", "excel", "sql", "bi"],
    },
];

/**
 * Matches an intern's free-text department/course string to one of the 4 standard domains.
 */
export function matchDomainKey(department?: string | null, course?: string | null): DomainKey {
    const combined = `${department || ""} ${course || ""}`.toLowerCase();
    for (const domain of SUPPORTED_DOMAINS) {
        if (domain.keywords.some((kw) => combined.includes(kw))) {
            return domain.key;
        }
    }
    return "WEB_DEVELOPMENT";
}

export function getDomainLabel(domainKey: DomainKey): string {
    return SUPPORTED_DOMAINS.find((d) => d.key === domainKey)?.label || "Web Development";
}

/**
 * Returns current date string YYYY-MM-DD in Asia/Kolkata (IST).
 */
export function getISTDateString(date: Date = new Date()): string {
    return new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).format(date);
}

/**
 * Parses YYYY-MM-DD (or ISO string) into UTC midnight Date safely.
 */
export function parseDateUTC(dateInput: string | Date): Date | null {
    if (dateInput instanceof Date) {
        const y = dateInput.getUTCFullYear();
        const m = dateInput.getUTCMonth();
        const d = dateInput.getUTCDate();
        return new Date(Date.UTC(y, m, d));
    }
    const clean = String(dateInput || "").trim().slice(0, 10);
    const match = clean.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (match) {
        return new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
    }
    const parsed = new Date(dateInput);
    if (isNaN(parsed.getTime())) return null;
    return new Date(Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate()));
}

/**
 * Checks whether YYYY-MM-DD falls on Saturday (6) or Sunday (0).
 */
export function isWeekendDateStr(dateStr: string): boolean {
    const d = parseDateUTC(dateStr);
    if (!d) return false;
    const day = d.getUTCDay();
    return day === 0 || day === 6;
}

/**
 * Counts working days (Mon-Fri) from startDateStr through targetDateStr (inclusive).
 * Returns 0 if targetDate is before startDate, or if dates are invalid.
 */
export function calculateWorkingDayNumber(startDateStr: string, targetDateStr: string): number {
    const start = parseDateUTC(startDateStr);
    const target = parseDateUTC(targetDateStr);
    if (!start || !target || target.getTime() < start.getTime()) return 0;

    let count = 0;
    const cur = new Date(start.getTime());
    while (cur.getTime() <= target.getTime()) {
        const day = cur.getUTCDay();
        if (day !== 0 && day !== 6) {
            count++;
        }
        cur.setUTCDate(cur.getUTCDate() + 1);
    }
    return count;
}

function formatFullDayBrief(
    morningTitle: string,
    morningTasks: string[],
    afternoonTitle: string,
    afternoonTasks: string[],
    eveningTitle: string,
    eveningTasks: string[],
    deliverables: string[]
): string {
    return [
        `⏱️ FULL-DAY SCHEDULE (6 Hours • 10:30 AM – 4:30 PM)`,
        ``,
        `1️⃣ MORNING SESSION (10:30 AM – 12:30 PM) — ${morningTitle}`,
        ...morningTasks.map((t) => `• ${t}`),
        ``,
        `2️⃣ AFTERNOON BUILD (1:00 PM – 3:30 PM) — ${afternoonTitle}`,
        ...afternoonTasks.map((t) => `• ${t}`),
        ``,
        `3️⃣ EVENING WRAP-UP (3:30 PM – 4:30 PM) — ${eveningTitle}`,
        ...eveningTasks.map((t) => `• ${t}`),
        ``,
        `📦 REQUIRED DELIVERABLES BY 4:30 PM:`,
        ...deliverables.map((d) => `✓ ${d}`),
    ].join("\n");
}

type CompactDaySpec = {
    title: string;
    priority?: "HIGH" | "MEDIUM" | "LOW";
    morning: [string, string[]];
    afternoon: [string, string[]];
    evening: [string, string[]];
    deliverables: string[];
};

function buildCurriculum(domainKey: DomainKey, specs: CompactDaySpec[]): RoadmapDayTemplate[] {
    return specs.map((spec, idx) => ({
        domainKey,
        dayNumber: idx + 1,
        title: `Day ${idx + 1}: ${spec.title}`,
        priority: spec.priority || (idx % 5 === 4 ? "HIGH" : "MEDIUM"),
        estimatedHours: "6 Hours (10:30 AM – 4:30 PM)",
        description: formatFullDayBrief(
            spec.morning[0],
            spec.morning[1],
            spec.afternoon[0],
            spec.afternoon[1],
            spec.evening[0],
            spec.evening[1],
            spec.deliverables
        ),
    }));
}

export const DEFAULT_DOMAIN_CURRICULUM: Record<DomainKey, RoadmapDayTemplate[]> = {
    WEB_DEVELOPMENT: buildCurriculum("WEB_DEVELOPMENT", [
        {
            title: "Semantic HTML5 & Enterprise Landing Architecture",
            morning: ["Environment & Wireframe Setup", ["Initialize Git repo, VS Code extensions, and semantic folder structure.", "Design multi-section responsive wireframe (Navbar, Hero, Features, Pricing, Testimonials, Footer)."]],
            afternoon: ["Full Semantic Markup & Accessibility", ["Implement SEO meta tags, OpenGraph tags, ARIA labels, and accessible forms.", "Build multi-column CSS Grid & Flexbox layout without any CSS framework."]],
            evening: ["Audit & Responsive Testing", ["Test mobile, tablet, and desktop breakpoints cleanly in DevTools.", "Run Lighthouse audit to achieve 90+ Accessibility and SEO scores."]],
            deliverables: ["GitHub repository link with clean commits", "Screenshots across 375px, 768px & 1440px", "Lighthouse score report"],
        },
        {
            title: "Modern CSS3 Animations, Grid Systems & Dark/Light Tokens",
            morning: ["Design Tokens & CSS Variables", ["Create theme color tokens, typography scale, spacing variables, and dark mode variables.", "Build reusable button, badge, and card component classes."]],
            afternoon: ["Interactive Dashboard UI Shell", ["Implement collapsible sidebar, top header search bar, and KPI cards grid using CSS Grid.", "Add smooth hover transitions, skeleton loading states, and custom scrollbars."]],
            evening: ["Cross-Browser QA & Theme Switcher", ["Add JavaScript theme toggle persisted to localStorage.", "Verify layout shift (CLS = 0) and zero horizontal overflow on mobile."]],
            deliverables: ["Working dashboard HTML/CSS template", "Theme switch demo", "Clean CSS stylesheet"],
        },
        {
            title: "JavaScript ES6+ Core, Async Fetch & State Management",
            morning: ["ES6+ Utility Module", ["Build pure helper functions using map/filter/reduce, destructuring, and debouncing.", "Implement client-side form validation with regex rules."]],
            afternoon: ["Live API Explorer App", ["Fetch paginated user/product records using async/await with proper error & retry handling.", "Build real-time search, multi-filter chips, and sorting controls."]],
            evening: ["Edge Cases & Unit Checks", ["Handle empty states, slow 3G loading spinners, and API failure banners.", "Write browser console test cases verifying edge inputs."]],
            deliverables: ["API Explorer web app", "Validation utility module", "Edge-case checklist document"],
        },
        {
            title: "Tailwind CSS Production Design System & Component Kit",
            morning: ["Design System Setup", ["Configure custom Tailwind theme palette, font families, and container utilities.", "Build reusable UI primitives: Modal, Toast, Dropdown, DataTable."]],
            afternoon: ["E-Commerce Storefront Layout", ["Build catalog page with category filters, price range slider, and quick-view product modal.", "Implement persistent shopping cart drawer with quantity & subtotal calculation."]],
            evening: ["Keyboard Navigation & Polish", ["Add ESC key modal close, focus states, and mobile drawer gesture UX.", "Deploy preview build and record 1-minute walkthrough."]],
            deliverables: ["Responsive storefront UI", "Cart state logic with localStorage persistence", "Component documentation"],
        },
        {
            title: "Week 1 Capstone: Complete Multi-Page SaaS Web Application",
            priority: "HIGH",
            morning: ["Project Architecture & Routing", ["Plan 4-page SaaS portal (Home, Features, Pricing Calculator, Contact/Support).", "Implement interactive billing toggle (Monthly vs Yearly discount calculations)."]],
            afternoon: ["Interactive Kanban & Analytics View", ["Add interactive task board with status transitions and live metric counters.", "Implement inquiry submission form with validation & submission confirmation modal."]],
            evening: ["Code Review & Production Packaging", ["Refactor duplicated logic, optimize images, and write comprehensive README.md.", "Push final Week 1 Capstone to GitHub main branch."]],
            deliverables: ["Complete 4-page SaaS web app", "README with setup instructions", "Live demo URL or ZIP"],
        },
        {
            title: "React 19 Fundamentals, Hooks & Complex Form Architecture",
            morning: ["Vite/Next React Setup & Component Tree", ["Scaffold typed React TypeScript project with strict interfaces.", "Build multi-step intern onboarding wizard with step indicator."]],
            afternoon: ["Custom Hooks & Controlled Validation", ["Write useDebounce, useLocalStorage, and useForm custom hooks.", "Implement Step 1 (Personal), Step 2 (Academic), Step 3 (Review & Submit)."]],
            evening: ["Performance Profiling", ["Audit unnecessary re-renders using React DevTools Profiler and apply useMemo/useCallback."]],
            deliverables: ["Typed multi-step React form", "3 reusable custom hooks", "DevTools render check screenshot"],
        },
        {
            title: "Next.js App Router, Dynamic Routing & Server Components",
            morning: ["App Router Architecture", ["Understand Server vs Client Components, dynamic `[id]` routes, and nested layouts.", "Build shared Navigation & Breadcrumb layout wrapper."]],
            afternoon: ["Directory & Profile System", ["Create searchable list page pulling mock/JSON datasets via Server Components.", "Build detailed `[id]` profile view with loading.tsx and not-found.tsx boundaries."]],
            evening: ["Metadata & SEO Tuning", ["Add generateMetadata per dynamic page for SEO titles & descriptions."]],
            deliverables: ["Next.js multi-route project", "Dynamic [id] profile pages", "SEO metadata verification"],
        },
        {
            title: "REST API Development with Next.js Route Handlers & Validation",
            morning: ["API Contract Design", ["Design RESTful CRUD specification (`/api/items` GET/POST/PATCH/DELETE) with HTTP status codes.", "Set up Zod/manual schema validation layer returning structured error JSON."]],
            afternoon: ["CRUD Backend & Error Handling", ["Implement all 4 HTTP handlers with search query params and pagination (`page`, `limit`).", "Connect frontend React table cleanly to live API endpoints."]],
            evening: ["API Testing Suite", ["Test every valid, invalid, and 404 payload using Postman / curl scripts."]],
            deliverables: ["Working REST API endpoints", "Postman collection or test script logs"],
        },
        {
            title: "Relational Database Modeling with Prisma ORM & SQL",
            morning: ["Schema Design", ["Model 1-to-Many and Many-to-Many relations (Users, Projects, Tasks, Submissions).", "Run migrations cleanly and inspect tables using Prisma Studio."]],
            afternoon: ["Transactional Queries & Seed Script", ["Write idempotent seed script creating realistic test records.", "Implement filtered Prisma queries using `include`, `select`, and `orderBy`."]],
            evening: ["Query Optimization", ["Add DB indexes on foreign/search keys and benchmark query speed."]],
            deliverables: ["schema.prisma file", "Seed script", "ERD screenshot & query logs"],
        },
        {
            title: "Week 2 Capstone: JWT Authentication & Role-Based Dashboard",
            priority: "HIGH",
            morning: ["Password Hashing & JWT Issue", ["Implement signup & login APIs using bcryptjs password hashing and HttpOnly JWT cookies.", "Implement middleware route guard blocking unauthenticated dashboard requests."]],
            afternoon: ["Role-Based Access Views", ["Build protected Admin vs User views with session verification and clean logout flow.", "Add profile update endpoint ensuring users can only edit their own records."]],
            evening: ["Security Checklist & Push", ["Test expired/invalid tokens, unauthorized role access (403), and push Week 2 Capstone."]],
            deliverables: ["Full-stack Auth + RBAC app", "Security verification notes", "GitHub commit history"],
        },
        {
            title: "File Uploads, Document Parsing & Dynamic PDF Generation",
            morning: ["Multipart Upload Handling", ["Build validated file upload input restricting MIME types (.pdf, .png) and max size limits.", "Handle base64 Data URI vs filesystem storage abstractions cleanly."]],
            afternoon: ["Client/Server PDF Certificate Builder", ["Generate branded A4 PDF output using jsPDF / html-to-image with crisp alignment.", "Include download preview modal and filename sanitization."]],
            evening: ["Print Layout Verification", ["Verify downloaded PDF opens cleanly on desktop & mobile PDF viewers."]],
            deliverables: ["PDF generator module", "Sample exported A4 PDF"],
        },
        {
            title: "Real-Time Notifications, Polling & Live UI Sync",
            morning: ["Notification Data Model & API", ["Build mark-as-read, mark-all-read, and unread count endpoints.", "Design popover bell notification center UI."]],
            afternoon: ["Live Optimistic UI Updates", ["Implement optimistic state updates for status toggles & instant toast feedback.", "Add auto-refresh visibility listener syncing data on tab focus."]],
            evening: ["Concurrency & UX Polish", ["Handle race conditions and disabled button states during network requests."]],
            deliverables: ["Interactive Notification Center", "Optimistic update demo"],
        },
        {
            title: "Charts, Analytics Aggregation & CSV/Excel Export",
            morning: ["Server-Side Aggregation Queries", ["Group attendance/revenue records by day & month using clean TypeScript maps.", "Compute KPI deltas and percentage completion stats."]],
            afternoon: ["Interactive Analytics Dashboard & Export", ["Render clean responsive bar/line KPI charts with date-range filters.", "Implement one-click Excel (.xlsx) / CSV export of filtered table data."]],
            evening: ["Data Accuracy Audit", ["Cross-check UI totals against raw database rows to ensure 100% numeric accuracy."]],
            deliverables: ["Analytics dashboard page", "Exported sample .xlsx report"],
        },
        {
            title: "Performance Optimization, Caching & Production Hardening",
            morning: ["Bundle & Render Audit", ["Inspect Next.js build output sizes and convert heavy widgets to lazy `dynamic()` imports.", "Fix React key warnings, memory leaks, and missing cleanup hooks."]],
            afternoon: ["Strict TypeScript & Error Boundaries", ["Eliminate `any` types across API routes and add error.tsx fallback UI.", "Add server-side rate limiting / validation checks."]],
            evening: ["Full Production Build Check", ["Run `npm run build` cleanly with zero compilation errors."]],
            deliverables: ["Clean `next build` log", "Performance optimization changelog"],
        },
        {
            title: "Final Capstone: End-to-End Full-Stack Deployment & Presentation",
            priority: "HIGH",
            morning: ["Final Feature Integration", ["Combine Auth, CRUD API, Prisma DB, PDF Export, and Analytics into a unified portal.", "Set environment variables cleanly via `.env.example`."]],
            afternoon: ["Cloud Deployment & Production Smoke Test", ["Deploy application to Vercel/Render and verify live database connectivity.", "Execute end-to-end test across Signup, Login, CRUD, and Export workflows."]],
            evening: ["Architecture Documentation", ["Write technical documentation covering system architecture, schema, and API docs."]],
            deliverables: ["Live deployed production URL", "Complete GitHub repository", "Technical documentation PDF"],
        },
    ]),

    AIML_PYTHON: buildCurriculum("AIML_PYTHON", [
        {
            title: "Python Engineering Foundations, Virtual Envs & Clean OOP",
            morning: ["Environment & Typing Setup", ["Configure Python venv, pip freeze, type hints (`typing` module), and PEP8 linting.", "Build structured CLI starter template with modular packages."]],
            afternoon: ["OOP Expense & Inventory Engine", ["Design `Product`, `Transaction`, and `LedgerManager` classes with dataclasses & JSON persistence.", "Implement filtering, category aggregation, and exception handling."]],
            evening: ["Automated PyTest Suite", ["Write 10+ unit tests covering invalid inputs, missing files, and edge math."]],
            deliverables: ["Modular Python package", "PyTest pass screenshot", "requirements.txt"],
        },
        {
            title: "NumPy Vectorization & Linear Algebra for ML",
            morning: ["Tensor Operations & Broadcasting", ["Practice multi-dimensional slicing, reshaping, broadcasting, and masking without Python loops.", "Benchmark pure Python loops vs NumPy vectorized matrix multiplication."]],
            afternoon: ["Implement Cosine Similarity & Normalization", ["Code Min-Max, Z-Score standardization, and batch Cosine Similarity from scratch using NumPy.", "Build mini document/vector similarity search function on 1,000 vectors."]],
            evening: ["Benchmark Report", ["Plot speed comparison chart showing loop vs vectorized execution timings."]],
            deliverables: ["Jupyter Notebook (.ipynb)", "From-scratch vector search utility"],
        },
        {
            title: "Pandas Data Wrangling, Merging & Anomaly Cleanup",
            morning: ["Dirty Dataset Profiling", ["Load messy real-world CSV (50k+ rows) with nulls, mixed date formats, and duplicate IDs.", "Compute missing-value heatmaps and outlier quantile statistics."]],
            afternoon: ["Production Cleaning Pipeline", ["Build reusable pipeline handling imputation, string normalization, multi-table joins, and groupby pivots.", "Export cleaned parquet/CSV dataset cleanly."]],
            evening: ["Validation Assertions", ["Write assertion checks guaranteeing zero unexpected NaNs or duplicate primary keys."]],
            deliverables: ["Data cleaning Python script/notebook", "Summary EDA report"],
        },
        {
            title: "Exploratory Data Analysis (EDA) & Statistical Visualization",
            morning: ["Statistical Distributions & Correlation", ["Analyze skewness, kurtosis, IQR outliers, and Pearson/Spearman correlation matrices.", "Formulate 5 testable data hypotheses on dataset drivers."]],
            afternoon: ["Multi-Plot Executive Dashboard", ["Create clean Matplotlib/Seaborn subplots (histograms, boxplots, pairplots, Annotated heatmaps).", "Highlight actionable business insights directly on chart annotations."]],
            evening: ["Insight Presentation Deck", ["Export high-DPI figures and write structured findings summary."]],
            deliverables: ["Annotated EDA Notebook", "5 exported insight charts"],
        },
        {
            title: "Week 1 Capstone: Complete End-to-End EDA & Insights Pipeline",
            priority: "HIGH",
            morning: ["Raw Dataset Ingestion & Audit", ["Ingest multi-source datasets (Sales + Customer + Product catalogs) and unify schema."]],
            afternoon: ["Automated Profiling & KPI Report", ["Write parameterized Python script generating clean metrics tables + charts automatically for any input CSV."]],
            evening: ["Executive Summary", ["Document top 5 data-driven recommendations with supporting statistical evidence."]],
            deliverables: ["Automated EDA Python CLI", "PDF report of insights"],
        },
        {
            title: "Supervised ML: Linear & Ridge Regression from Scratch + Scikit-Learn",
            morning: ["Gradient Descent Theory & Math", ["Implement MSE loss, gradient step updates, and learning rate schedules in pure NumPy."]],
            afternoon: ["House/Salary Price Prediction Pipeline", ["Build Scikit-Learn `Pipeline` with `ColumnTransformer`, `OneHotEncoder`, and `Ridge` regression.", "Compare RMSE, MAE, and R² across train/validation/test splits."]],
            evening: ["Residual Error Analysis", ["Plot predicted vs actual scatter plots and inspect top prediction errors."]],
            deliverables: ["Regression Notebook", "Saved `.pkl` pipeline artifact"],
        },
        {
            title: "Classification Modeling: Logistic Regression & Imbalanced Data",
            morning: ["Evaluation Metrics Deep-Dive", ["Master Confusion Matrix, Precision, Recall, F1, ROC-AUC, and PR-AUC tradeoffs."]],
            afternoon: ["Customer Churn Classifier", ["Train Logistic Regression & calibrate probability thresholds for business cost targets.", "Handle class imbalance using `class_weight='balanced'` and SMOTE."]],
            evening: ["Threshold Tuning Report", ["Select optimal threshold maximizing F1/business ROI and verify on holdout set."]],
            deliverables: ["Churn prediction notebook", "ROC/PR curve comparison charts"],
        },
        {
            title: "Tree Ensembles: Random Forest, XGBoost & Hyperparameter Tuning",
            morning: ["Ensemble Mechanics & Overfitting Control", ["Compare Decision Tree depth limits vs Bagging (Random Forest) vs Boosting (XGBoost/LightGBM)."]],
            afternoon: ["Tabular Competition Sprint", ["Build feature-engineered pipeline with K-Fold Cross Validation and Optuna/GridSearchCV tuning.", "Extract feature importance rankings & SHAP summary plots."]],
            evening: ["Model Comparison Table", ["Create clean benchmark matrix comparing 4 candidate models on speed & accuracy."]],
            deliverables: ["Tuned XGBoost model + SHAP plots", "Benchmark metrics table"],
        },
        {
            title: "Unsupervised Learning: K-Means Clustering & PCA Dimensionality Reduction",
            morning: ["Customer Segmentation Prep", ["Scale RFM (Recency, Frequency, Monetary) features and run Elbow + Silhouette analysis."]],
            afternoon: ["2D/3D Segment Visualization", ["Apply PCA & t-SNE to visualize high-dimensional customer clusters.", "Name & profile each discovered cluster with marketing action steps."]],
            evening: ["Segmentation Brief", ["Document cluster characteristics cleanly for stakeholders."]],
            deliverables: ["Clustering notebook", "RFM cluster profile guide"],
        },
        {
            title: "Week 2 Capstone: Production ML API with FastAPI & Pydantic",
            priority: "HIGH",
            morning: ["FastAPI Service Design", ["Wrap trained Scikit-Learn/XGBoost model inside FastAPI with typed Pydantic request/response schemas."]],
            afternoon: ["Batch + Single Prediction Endpoints & Logging", ["Implement `/health`, `/predict`, and `/predict-batch` endpoints with inference latency logging.", "Build simple web test form / curl verification suite."]],
            evening: ["Containerization Prep", ["Write clean Dockerfile & requirements.txt and run end-to-end API smoke test."]],
            deliverables: ["FastAPI ML microservice", "Swagger `/docs` screenshot & test logs"],
        },
        {
            title: "Deep Learning with PyTorch: Tensors, Autograd & Neural Nets",
            morning: ["Autograd & Custom Dataset/DataLoader", ["Implement custom PyTorch `Dataset`, batched `DataLoader`, and training loop from scratch."]],
            afternoon: ["MLP Classifier on Tabular/MNIST Data", ["Build multi-layer Perceptron with ReLU, BatchNorm, Dropout, and AdamW optimizer.", "Plot train vs validation loss curves per epoch."]],
            evening: ["Checkpoint Saving & Inference", ["Save best weights (`model.state_dict()`) and run standalone inference test."]],
            deliverables: ["PyTorch training script", "Loss/accuracy curve plots"],
        },
        {
            title: "Computer Vision: CNN Architectures & Transfer Learning (ResNet/MobileNet)",
            morning: ["Image Augmentations & Feature Maps", ["Configure Torchvision transforms (random crop, flip, normalization) for clean generalization."]],
            afternoon: ["Custom Defect/Object Image Classifier", ["Fine-tune pretrained ResNet18/MobileNetV3 on multi-class image dataset.", "Evaluate per-class accuracy and visualize Grad-CAM / misclassified samples."]],
            evening: ["Export Model & Prediction Script", ["Write clean CLI taking an image path and outputting top-3 class probabilities."]],
            deliverables: ["Transfer learning notebook", "Prediction CLI demo"],
        },
        {
            title: "Modern NLP: Text Embeddings, Classification & Transformer Pipelines",
            morning: ["Tokenization & TF-IDF Baseline", ["Build fast TF-IDF + Logistic Regression sentiment/ticket classifier baseline."]],
            afternoon: ["Sentence-Transformers Semantic Search", ["Generate dense embeddings for 500+ FAQ/support tickets and build semantic FAQ matcher.", "Compare keyword search vs semantic cosine similarity accuracy."]],
            evening: ["Latency & Recall Check", ["Measure query retrieval latency cleanly and log sample queries."]],
            deliverables: ["Semantic FAQ search script", "NLP benchmark results"],
        },
        {
            title: "Generative AI: RAG (Retrieval-Augmented Generation) Document Assistant",
            morning: ["PDF Chunking & Vector Index", ["Parse PDF documents cleanly using PyPDF, split into overlapping chunks, and embed into FAISS/Chroma."]],
            afternoon: ["Context-Grounded Q&A Bot", ["Retrieve top-k chunks per query and build citation-backed LLM prompt using Gemini/OpenAI API.", "Prevent hallucinations cleanly with strict source-citation rules."]],
            evening: ["Prompt Evaluation Set", ["Test 10 tricky questions (including unanswerable out-of-scope questions)."]],
            deliverables: ["Working PDF RAG Assistant script", "10-question evaluation log"],
        },
        {
            title: "Final AI/ML Capstone: Full-Stack AI Assistant & Deployment",
            priority: "HIGH",
            morning: ["Integrate AI/RAG Engine with Web UI", ["Build sleek FastAPI/Streamlit/Next.js chat & PDF upload interface."]],
            afternoon: ["Guardrails, Error Handling & Caching", ["Add file validation, empty-context handling, and clean response streaming/formatting."]],
            evening: ["Live Demo Package", ["Record walkthrough video, finalize architecture diagram & README, and push to GitHub."]],
            deliverables: ["Complete deployed AI application", "GitHub repo + architecture docs"],
        },
    ]),

    CYBER_CLOUD: buildCurriculum("CYBER_CLOUD", [
        {
            title: "Linux Administration, Permissions & Shell Scripting Mastery",
            morning: ["Core Linux Filesystem & Permissions", ["Master `chmod`, `chown`, SUID/SGID, process inspection (`ps`, `top`, `lsof`), and systemd services.", "Practice user/group creation & sudoers least-privilege configuration."]],
            afternoon: ["Automated Security Audit Bash Script", ["Write a Bash script inspecting open ports, failed SSH logins, disk usage, and world-writable files.", "Schedule/test clean formatted log report output."]],
            evening: ["Documentation & Script Hardening", ["Add error checks (`set -euo pipefail`) and document usage flags."]],
            deliverables: ["Bash security audit script", "Sample audit log report"],
        },
        {
            title: "TCP/IP Networking, DNS, Subnets & Wireshark Packet Analysis",
            morning: ["OSI Model, Subnetting & DNS Deep-Dive", ["Calculate CIDR subnets cleanly and trace DNS lookup chains (`dig`, `nslookup`, `traceroute`)."]],
            afternoon: ["Packet Capture & Traffic Forensics", ["Inspect HTTP vs HTTPS handshakes, TCP 3-way handshake, and suspicious scan patterns in Wireshark/tcpdump.", "Identify plain-text credentials & anomalous port sweeps in sample PCAPs."]],
            evening: ["Network Diagnostics Cheat Sheet", ["Write concise troubleshooting playbook for latency, DNS failure, and blocked ports."]],
            deliverables: ["PCAP investigation report", "Subnetting & troubleshooting sheet"],
        },
        {
            title: "Web Security Basics & OWASP Top 10 Hands-On Lab",
            morning: ["HTTP Headers, Cookies & Session Mechanics", ["Inspect `HttpOnly`, `Secure`, `SameSite`, CSP, HSTS, and CORS headers on live responses."]],
            afternoon: ["SQL Injection, XSS & CSRF Analysis", ["Study vulnerable code snippets, reproduce safe lab exploits locally, and implement parameterized query & sanitization fixes.", "Audit sample login/form endpoints for broken access control."]],
            evening: ["Patch Verification Report", ["Document Before vs After code patches following OWASP cheat sheets."]],
            deliverables: ["OWASP remediation markdown report", "Patched code samples"],
        },
        {
            title: "Cryptography Fundamentals, TLS/SSL Certificates & SSH Hardening",
            morning: ["Symmetric vs Asymmetric Encryption & Hashing", ["Compare AES-256, RSA/ECDSA, SHA-256, bcrypt/Argon2 password hashing cleanly in practice."]],
            afternoon: ["TLS Handshake & SSH Key Hardening", ["Generate OpenSSL self-signed certs, inspect certificate chains, and configure key-based SSH hardening.", "Disable password SSH auth & enforce strong cipher configurations."]],
            evening: ["Key Management Checklist", ["Document `.env` secret rotation & secure key storage policies."]],
            deliverables: ["OpenSSL certificate audit output", "SSH hardening config guide"],
        },
        {
            title: "Week 1 Capstone: Complete Server & Web App Vulnerability Assessment",
            priority: "HIGH",
            morning: ["Reconnaissance & Surface Mapping", ["Run authorized Nmap port scans & HTTP header security audits on local test stack."]],
            afternoon: ["Vulnerability Scoring & Remediation Plan", ["Classify findings using CVSS severity (Critical/High/Medium/Low) with exact technical fixes.", "Apply firewall (UFW) + HTTP security headers remediation."]],
            evening: ["Executive Pentest Report", ["Compile clean structured VAPT PDF report."]],
            deliverables: ["Formal VAPT Assessment PDF", "Hardened server configuration notes"],
        },
        {
            title: "Cloud Computing Foundations: AWS/GCP IAM, Least Privilege & Billing Guards",
            morning: ["Cloud Shared Responsibility & IAM Model", ["Design Users, Groups, Policies, Roles, and MFA enforcement architecture."]],
            afternoon: ["Zero-Trust IAM Policy Authoring", ["Write strict JSON IAM policies granting scoped read/write access (S3 bucket + Lambda/EC2) without `*` wildcards.", "Configure CloudWatch/Billing budget alarms."]],
            evening: ["IAM Audit Checklist", ["Review sample over-permissive IAM JSON and rewrite cleanly."]],
            deliverables: ["Least-privilege IAM JSON policies", "Cloud billing safety checklist"],
        },
        {
            title: "Virtual Private Cloud (VPC), Subnets, Security Groups & NACLs",
            morning: ["VPC Architecture Design", ["Plan Public vs Private subnets across 2 Availability Zones, Internet Gateway & NAT Gateway flow."]],
            afternoon: ["Three-Tier Security Rule Implementation", ["Configure stateful Security Groups (ALB -> App Server -> RDS DB) blocking direct public DB access.", "Diagram packet flow from internet browser to private DB."]],
            evening: ["Architecture Diagram Verification", ["Verify zero direct SSH/DB exposure on public tier."]],
            deliverables: ["3-Tier VPC architecture diagram", "Security Group rules matrix"],
        },
        {
            title: "Docker Containers, Multi-Stage Builds & Container Security Scanning",
            morning: ["Containerization & Image Slimming", ["Write optimized multi-stage Dockerfile for Node.js/Python app reducing final image size cleanly."]],
            afternoon: ["Non-Root Containers & Secret Hygiene", ["Update Dockerfile to run as unprivileged non-root user and strip build-time secrets.", "Scan container image with Trivy / Docker Scout and remediate critical CVEs."]],
            evening: ["Compose Stack Setup", ["Write clean `docker-compose.yml` linking App + Database on isolated bridge network."]],
            deliverables: ["Hardened multi-stage Dockerfile", "docker-compose.yml & scan log"],
        },
        {
            title: "CI/CD Security Pipelines with GitHub Actions",
            morning: ["Automated Lint, Build & Secret Scanning", ["Configure `.github/workflows/security.yml` running build checks and Gitleaks/TruffleHog secret scanning."]],
            afternoon: ["Dependency Audit & PR Gatekeeping", ["Integrate `npm audit` / `pip-audit` and SAST static analysis cleanly into pull request checks."]],
            evening: ["Pipeline Failure Simulation", ["Test catching a dummy hardcoded key cleanly in PR workflow."]],
            deliverables: ["GitHub Actions workflow YAML", "Pipeline execution log"],
        },
        {
            title: "Week 2 Capstone: Production Containerized & Hardened Web Stack",
            priority: "HIGH",
            morning: ["Reverse Proxy & TLS Setup", ["Configure Nginx reverse proxy in Docker with rate-limiting & full OWASP security headers."]],
            afternoon: ["End-to-End Health & Log Monitoring", ["Set up centralized container logging, healthcheck probes, and restart policies."]],
            evening: ["Resilience & Failover Audit", ["Test container crash recovery and document operational runbook."]],
            deliverables: ["Dockerized Nginx + App stack", "Security headers test result"],
        },
        {
            title: "Infrastructure as Code (IaC) Basics with Terraform",
            morning: ["Terraform Providers, State & Variables", ["Structure `main.tf`, `variables.tf`, `outputs.tf`, and remote state locking concepts."]],
            afternoon: ["Provision Cloud VPC + S3 + Instance Config", ["Author validated Terraform module provisioning a locked-down S3 bucket (versioned, encrypted, public-block ON) + VPC."]],
            evening: ["IaC Security Check", ["Validate with `terraform validate` / `tfsec` or `checkov` rules."]],
            deliverables: ["Terraform `.tf` module files", "Validation/tfsec report"],
        },
        {
            title: "Cloud Storage Security, KMS Encryption & Automated Backups",
            morning: ["Data-at-Rest & In-Transit Encryption", ["Design KMS customer-managed key lifecycle and TLS 1.3 enforcement."]],
            afternoon: ["Audit & Fix Public Storage Exposures", ["Write policy rules blocking unencrypted uploads and enforcing lifecycle archival/backup retention."]],
            evening: ["Disaster Recovery Drill Plan", ["Draft RTO/RPO recovery steps for database & object storage restore."]],
            deliverables: ["Storage encryption & backup SOP", "Policy JSON samples"],
        },
        {
            title: "SIEM Log Monitoring, Intrusion Detection & Incident Response",
            morning: ["Log Telemetry & Anomaly Signatures", ["Analyze auth logs, web access logs, and brute-force / SQLi signatures."]],
            afternoon: ["Python Log Analyzer & Alert Script", ["Build automated Python script parsing Apache/Nginx + Auth logs and generating high-severity incident alerts."]],
            evening: ["Incident Response Playbook", ["Document Containment -> Eradication -> Recovery steps for compromised account incidents."]],
            deliverables: ["Python Threat Log Analyzer", "Incident Response Playbook PDF"],
        },
        {
            title: "Serverless Architecture & Zero-Trust API Gateways",
            morning: ["Serverless Execution Security", ["Review least-privilege function roles, cold-start behavior, and input validation."]],
            afternoon: ["Throttled API Gateway Design", ["Implement JWT verification + request throttling configuration and test abuse protection."]],
            evening: ["Cost & Security Checklist", ["Review DDoS/budget runaway safeguards."]],
            deliverables: ["Serverless API security design", "JWT + throttling config"],
        },
        {
            title: "Final Cyber/Cloud Capstone: Enterprise Secure Cloud Deployment",
            priority: "HIGH",
            morning: ["Final Architecture Consolidation", ["Assemble VPC diagrams, Terraform templates, Docker stack, CI/CD security checks, and SIEM alert script."]],
            afternoon: ["Full Security Audit & Verification", ["Verify zero exposed secrets, strict CORS/headers, TLS configuration, and automated backup policy."]],
            evening: ["Final Technical Showcase", ["Compile comprehensive executive summary and push complete repository to GitHub."]],
            deliverables: ["Complete GitHub Cloud/Sec repository", "Executive Cloud Security Report"],
        },
    ]),

    DATA_ANALYSIS: buildCurriculum("DATA_ANALYSIS", [
        {
            title: "Advanced Excel Analytics: Lookups, Pivot Tables & Cleaning Formulas",
            morning: ["Formula Mastery & Data Hygiene", ["Practice XLOOKUP/INDEX-MATCH, SUMIFS/COUNTIFS, TRIM/CLEAN, and dynamic date calculations on messy sales records."]],
            afternoon: ["Interactive Excel Sales Dashboard", ["Build multi-dimensional Pivot Tables, calculated fields, Slicers, and conditional formatting KPIs."]],
            evening: ["Executive Readability Review", ["Format clean print-ready summary tab with key top-line insights."]],
            deliverables: ["Interactive `.xlsx` Dashboard", "1-page summary of findings"],
        },
        {
            title: "SQL Foundations: Complex Filtering, Joins & Aggregations",
            morning: ["Relational Query Mastery", ["Write multi-table `INNER`, `LEFT`, and self `JOIN` queries across Orders, Customers, and Products."]],
            afternoon: ["Business KPI SQL Pack", ["Calculate Monthly Recurring Revenue, Average Order Value, Repeat Customer Rate, and Top Regions using `GROUP BY` & `HAVING`."]],
            evening: ["Query Plan Inspection", ["Optimize slow filters and write clean readable `.sql` scripts."]],
            deliverables: ["15 documented business SQL queries", "Sample query output screenshots"],
        },
        {
            title: "Advanced SQL: CTEs, Window Functions & Cohort Retention",
            morning: ["Window Functions Deep-Dive", ["Master `ROW_NUMBER()`, `RANK()`, `DENSE_RANK()`, `LAG()`, `LEAD()`, and running totals (`SUM OVER`)."]],
            afternoon: ["Month-over-Month Growth & Cohort SQL", ["Write modular CTE pipelines calculating MoM revenue growth and 30/60/90-day customer retention cohorts."]],
            evening: ["Edge Case Checks", ["Handle NULL divisions (`NULLIF`), duplicate timestamps, and tie-breaking cleanly."]],
            deliverables: ["Advanced Window & Cohort `.sql` script", "Cohort insight summary"],
        },
        {
            title: "Python & Pandas for Large-Scale Data Analysis",
            morning: ["Automated Data Pipeline", ["Ingest raw multi-sheet Excel + CSV files into Pandas, standardize dates & currencies, and remove duplicates."]],
            afternoon: ["RFM Segmentation & Statistical Checks", ["Compute Recency, Frequency, Monetary scores and segment customers cleanly into Champions, At-Risk, and Lost."]],
            evening: ["Export Clean Reporting Layer", ["Export segmented tables to structured Excel workbook automatically."]],
            deliverables: ["Python Pandas analysis notebook", "Segmented customer `.xlsx`"],
        },
        {
            title: "Week 1 Capstone: Complete Retail/SaaS SQL + Excel Case Study",
            priority: "HIGH",
            morning: ["Requirement Framing & Metric Definitions", ["Define North Star KPIs (Conversion, Churn, ARPU, Gross Margin) and extract data cleanly via SQL/Pandas."]],
            afternoon: ["Multi-Tab Analysis & Visualization", ["Build clean Trend + Segment breakdown tables and highlight top bottleneck areas."]],
            evening: ["Stakeholder Storyline", ["Write clear 5-slide/PDF executive brief answering: What happened, Why, and Recommended Action."]],
            deliverables: ["Complete dataset + SQL/Python code", "Executive Insights PDF"],
        },
        {
            title: "Business Intelligence Modeling: Star Schema & Data Relationships",
            morning: ["Fact vs Dimension Tables", ["Design Star Schema separating Fact Sales from Dimension Customers, Products, Dates, and Stores."]],
            afternoon: ["Calendar Table & Relationship Integrity", ["Create complete Date Dimension table (FY, Quarter, Weekday/Weekend flags) and validate cardinality (`1:*`)."]],
            evening: ["Model Validation", ["Check for bidirectional filter traps and verify measure totals."]],
            deliverables: ["Star Schema diagram", "Clean fact & dimension tables"],
        },
        {
            title: "Power BI / BI Tooling: Power Query M Transformations & DAX Measures",
            morning: ["Power Query ETL Cleanup", ["Unpivot wide columns, merge lookup queries, split delimiters, and enforce strict column types."]],
            afternoon: ["Core Time-Intelligence DAX", ["Build explicit DAX measures: YoY Growth %, MTD/QTD/YTD Totals, Moving 3-Month Average, and `% of Total`."]],
            evening: ["Performance & Naming Audit", ["Organize measures cleanly into display folders with formatted currencies & percentages."]],
            deliverables: ["Power Query / DAX formula sheet", "`.pbix` or dashboard screenshots"],
        },
        {
            title: "Executive Dashboard UX & Data Storytelling Design",
            morning: ["Visual Hierarchy & Color Accessibility", ["Apply 3-second rule, remove chart junk, align KPI cards cleanly, and pick colorblind-safe palettes."]],
            afternoon: ["Interactive Drill-Through & Tooltips", ["Build Page 1 (Executive Overview), Page 2 (Product & Geo Deep Dive), with custom tooltip cards & synced slicers."]],
            evening: ["Usability Walkthrough", ["Verify fast filter response and readable mobile/tablet dashboard view."]],
            deliverables: ["2-page interactive dashboard", "Dashboard UX annotations"],
        },
        {
            title: "A/B Testing, Hypothesis Testing & Statistical Significance",
            morning: ["Probability, p-value & Confidence Intervals", ["Compute sample sizes, lift %, Z-test / T-test / Chi-Square tests in Python (`scipy.stats`)."]],
            afternoon: ["Analyze Real A/B Checkout Experiment", ["Evaluate Control vs Variant conversion funnel, check Simpson's Paradox across mobile/desktop slices."]],
            evening: ["Launch Recommendation Memo", ["Write clear Ship / Iterate / Rollback verdict backed by p-values & confidence intervals."]],
            deliverables: ["A/B Test Analysis notebook", "Experiment decision memo"],
        },
        {
            title: "Week 2 Capstone: End-to-End Marketing Funnel & Attribution Analysis",
            priority: "HIGH",
            morning: ["Multi-Channel Data Stitch", ["Join Ad Spend, Web Sessions, Lead Signups, and Closed Revenue across channels."]],
            afternoon: ["CAC, LTV & ROAS Deep-Dive", ["Identify highest-ROI channels vs wasted ad spend buckets with interactive charts."]],
            evening: ["Budget Reallocation Proposal", ["Create concrete budget shift recommendation projecting expected revenue lift."]],
            deliverables: ["Marketing Attribution Dashboard", "ROAS Optimization Report PDF"],
        },
        {
            title: "Time-Series Analysis, Seasonality & Revenue Forecasting",
            morning: ["Trend, Seasonality & Noise Decomposition", ["Plot rolling averages, YoY seasonal patterns, and holiday spikes cleanly."]],
            afternoon: ["Baseline Forecast vs Moving Average/Prophet", ["Build 90-day demand/revenue forecast with upper/lower confidence bands and compute MAPE."]],
            evening: ["Forecast Accuracy Check", ["Backtest model on last 3 historical months and document error margin."]],
            deliverables: ["Forecasting notebook", "90-day forecast visualization"],
        },
        {
            title: "Financial & Operations P&L Analysis in Python/Excel",
            morning: ["Cost Structure & Variance Analysis", ["Build Budget vs Actual variance model tracking fixed, variable, and unit economics."]],
            afternoon: ["Break-Even & Sensitivity Scenarios", ["Implement Best/Base/Worst sensitivity matrix testing price & churn impacts on Net Profit."]],
            evening: ["CFO Summary View", ["Highlight top 3 cost-saving opportunities cleanly."]],
            deliverables: ["Financial Variance Excel/Python model", "Sensitivity scenario table"],
        },
        {
            title: "Automated Python Reporting & Scheduled PDF/Excel Exports",
            morning: ["Parameterized Report Script", ["Build script pulling latest DB/CSV snapshot, computing KPIs, and generating formatted multi-sheet Excel (`openpyxl`)."]],
            afternoon: ["Automated Chart & PDF Summary Export", ["Auto-style column widths, currency formatting, headers, and summary charts cleanly inside generated Excel/PDF."]],
            evening: ["End-to-End Pipeline Test", ["Run automated script twice cleanly verifying deterministic outputs."]],
            deliverables: ["Automated Report Generator script", "Sample auto-generated Excel/PDF"],
        },
        {
            title: "Data Governance, Quality Audits & Anomaly Alerting",
            morning: ["Data Quality Scorecard Design", ["Define completeness, uniqueness, freshness, and range validity metrics."]],
            afternoon: ["Python Data Quality Monitor", ["Write automated validator checking incoming CSV/API feeds and flagging sudden KPI spikes (>3 sigma)."]],
            evening: ["Alert Summary Log", ["Test validator against injected corrupted rows verifying clean alerts."]],
            deliverables: ["Data Quality Validator script", "Audit test log"],
        },
        {
            title: "Final Data Analysis Capstone: Portfolio Project & Executive Presentation",
            priority: "HIGH",
            morning: ["Full Project Polish", ["Unify SQL queries, Python EDA/Forecasting scripts, and BI dashboard into one showcase repo."]],
            afternoon: ["Storytelling Deck Preparation", ["Create crisp 8-slide business deck summarizing problem, methodology, key visuals, and measurable ROI impact."]],
            evening: ["Final QA & GitHub Publish", ["Verify all links, datasets, README screenshots, and push final repository."]],
            deliverables: ["GitHub Analytics Portfolio", "8-slide Executive Presentation PDF"],
        },
    ]),
};
