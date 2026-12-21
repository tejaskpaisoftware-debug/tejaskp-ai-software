export type DomainKey =
    | "WEB_DEVELOPMENT"
    | "AIML_PYTHON"
    | "CYBER_CLOUD"
    | "DATA_ANALYSIS";

export type CurriculumTrack = "INTERMEDIATE" | "FOUNDATION";

/**
 * Interns joining ON or AFTER this date start on the FOUNDATION (basic) track.
 * Interns who joined BEFORE this date already completed basics and receive the
 * INTERMEDIATE (slightly advanced, practical) track.
 */
export const BASIC_TRACK_CUTOFF_DATE = "2026-12-22";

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
    track?: CurriculumTrack;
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
 * Determines whether an intern gets FOUNDATION (joining >= 2026-12-22) or
 * INTERMEDIATE (joining < 2026-12-22, basics already completed).
 */
export function resolveCurriculumTrack(startDateStr: string): CurriculumTrack {
    const clean = String(startDateStr || "").trim().slice(0, 10);
    if (/^\d{4}-\d{2}-\d{2}$/.test(clean) && clean >= BASIC_TRACK_CUTOFF_DATE) {
        return "FOUNDATION";
    }
    return "INTERMEDIATE";
}

export function getTrackLabel(track: CurriculumTrack): string {
    return track === "FOUNDATION" ? "Foundation (Basic)" : "Intermediate (Practical)";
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

/**
 * Clean ASCII/WinAnsi-safe structured brief so both the portal card and jsPDF
 * render crisply with zero broken emoji glyphs.
 */
function formatFullDayBrief(spec: {
    objective: string;
    morning: [string, string[]];
    afternoon: [string, string[]];
    evening: [string, string[]];
    steps: string[];
    deliverables: string[];
}): string {
    return [
        `OBJECTIVE:`,
        spec.objective,
        ``,
        `FULL-DAY SCHEDULE (6 Hours | 10:30 AM - 4:30 PM)`,
        ``,
        `MORNING SESSION - ${spec.morning[0]}`,
        ...spec.morning[1].map((t) => `- ${t}`),
        ``,
        `AFTERNOON BUILD - ${spec.afternoon[0]}`,
        ...spec.afternoon[1].map((t) => `- ${t}`),
        ``,
        `EVENING WRAP-UP - ${spec.evening[0]}`,
        ...spec.evening[1].map((t) => `- ${t}`),
        ``,
        `HOW TO COMPLETE (STEP-BY-STEP GUIDE):`,
        ...spec.steps.map((s, i) => `${i + 1}. ${s}`),
        ``,
        `REQUIRED DELIVERABLES (BY 4:30 PM):`,
        ...spec.deliverables.map((d) => `[ ] ${d}`),
    ].join("\n");
}

type CompactDaySpec = {
    title: string;
    priority?: "HIGH" | "MEDIUM" | "LOW";
    objective: string;
    morning: [string, string[]];
    afternoon: [string, string[]];
    evening: [string, string[]];
    steps: string[];
    deliverables: string[];
};

function buildCurriculum(
    domainKey: DomainKey,
    track: CurriculumTrack,
    specs: CompactDaySpec[]
): RoadmapDayTemplate[] {
    return specs.map((spec, idx) => ({
        domainKey,
        track,
        dayNumber: idx + 1,
        title: `Day ${idx + 1}: ${spec.title}`,
        priority: spec.priority || (idx % 5 === 4 ? "HIGH" : "MEDIUM"),
        estimatedHours: "6 Hours (10:30 AM - 4:30 PM)",
        description: formatFullDayBrief(spec),
    }));
}

/**
 * INTERMEDIATE (Default for interns who joined BEFORE 2026-12-22):
 * Basics are complete — tasks start at practical intermediate/advanced level.
 * Data Analysis is focused on Power BI + SQL (Excel basics already completed).
 */
export const DEFAULT_DOMAIN_CURRICULUM: Record<DomainKey, RoadmapDayTemplate[]> = {
    WEB_DEVELOPMENT: buildCurriculum("WEB_DEVELOPMENT", "INTERMEDIATE", [
        {
            title: "Async JavaScript ES6+, API Integration & State Flow",
            objective:
                "Build a responsive Live API Explorer web app that fetches, filters, paginates, and handles real-world API failures cleanly without relying on heavy frameworks.",
            morning: [
                "ES6+ Utility & Validation Module",
                [
                    "Create reusable helper functions using map, filter, reduce, destructuring, and debounce.",
                    "Write client-side validation rules (email, phone, required fields) using regex.",
                ],
            ],
            afternoon: [
                "Live API Explorer Application",
                [
                    "Fetch paginated records using async/await with loading skeletons, retry button, and error banners.",
                    "Implement real-time debounced search, category filter chips, and column sorting.",
                ],
            ],
            evening: [
                "Edge-Case Testing & Code Cleanup",
                [
                    "Test empty search results, slow network throttling, and failed HTTP status responses.",
                    "Organize files into /js, /css, and /utils and write a concise README with screenshots.",
                ],
            ],
            steps: [
                "Create a project folder with index.html, style.css, app.js, and utils.js.",
                "In utils.js, implement debounce(fn, delay), formatCurrency(), and form validation helpers.",
                "Connect app.js to a public REST API (e.g., DummyJSON or JSONPlaceholder) using async/await.",
                "Add a search input wired to your debounce function and filter chips for categories.",
                "Add pagination (Prev/Next), sorting (Price/Name), and graceful empty/error UI states.",
                "Test offline/error cases in Chrome DevTools Network tab, capture screenshots, and upload your repo/ZIP.",
            ],
            deliverables: [
                "Working API Explorer web app (GitHub link or ZIP)",
                "Reusable utils.js validation & debounce module",
                "README.md with screenshots and tested edge cases",
            ],
        },
        {
            title: "React Hooks, Reusable Component Architecture & Forms",
            objective:
                "Build a multi-view Task & Expense Tracker in React using functional components, custom hooks, controlled forms, and localStorage persistence.",
            morning: [
                "Component Tree & Custom Hook Design",
                [
                    "Initialize a Vite + React project with clean folders: components/, hooks/, pages/, utils/.",
                    "Create a custom useLocalStorage(key, initialValue) hook with JSON error handling.",
                ],
            ],
            afternoon: [
                "Interactive CRUD Dashboard",
                [
                    "Build Add/Edit/Delete forms with inline validation messages and confirmation dialog.",
                    "Add dynamic summary KPI cards (total items, active count, filtered amount).",
                ],
            ],
            evening: [
                "Performance & Responsive Polish",
                [
                    "Use useMemo for filtered lists and verify smooth mobile/desktop layout.",
                    "Refactor repeated styles into reusable Button, Input, and Modal components.",
                ],
            ],
            steps: [
                "Run npm create vite@latest task-tracker -- --template react and install dependencies.",
                "Create reusable UI components: Card, Button, Modal, and FormField.",
                "Implement useLocalStorage hook so all tasks/expenses survive page refreshes.",
                "Wire Create, Edit, Delete, Search, and Status filter actions in your main dashboard.",
                "Verify mobile layout in DevTools responsive mode and fix any overflow issues.",
                "Commit cleanly to GitHub with a clear setup section in README.md.",
            ],
            deliverables: [
                "Vite + React CRUD application source code",
                "Custom useLocalStorage hook & reusable UI components",
                "3 screenshots (desktop, mobile, edit modal)",
            ],
        },
        {
            title: "Next.js App Router, Dynamic Routes & Server Components",
            objective:
                "Build a modern multi-page Admin Directory Portal using Next.js App Router with shared layouts, dynamic detail pages, loading states, and error boundaries.",
            morning: [
                "Layout Shell & Route Planning",
                [
                    "Configure shared layout.tsx with persistent sidebar, header breadcrumb, and active nav links.",
                    "Add loading.tsx skeletons and not-found.tsx fallback pages.",
                ],
            ],
            afternoon: [
                "Dynamic Catalog & Detail Pages",
                [
                    "Implement /items list view with search query params and /items/[id] dynamic detail route.",
                    "Use Server Components for initial data loading and Client Components only for interactive filters.",
                ],
            ],
            evening: [
                "SEO Metadata & Build Check",
                [
                    "Add generateMetadata() for dynamic page titles and descriptions.",
                    "Run npm run build and resolve all TypeScript or ESLint warnings.",
                ],
            ],
            steps: [
                "Scaffold a Next.js App Router project with TypeScript and Tailwind CSS.",
                "Build the shared dashboard layout with responsive mobile drawer navigation.",
                "Create a mock dataset or API layer inside src/lib/data.ts with TypeScript interfaces.",
                "Create /items page (Server Component) and /items/[id] dynamic detail page.",
                "Add loading.tsx, error.tsx, and not-found.tsx for resilient UX.",
                "Verify clean production build with npm run build and submit repo link + screenshots.",
            ],
            deliverables: [
                "Next.js App Router project passing npm run build",
                "Dynamic /items/[id] route with loading/error states",
                "Desktop + mobile screenshots and README",
            ],
        },
        {
            title: "REST API Development, Validation & Error Handling",
            objective:
                "Build production-grade REST API route handlers (GET, POST, PATCH, DELETE) with strict input validation, proper HTTP status codes, and API testing documentation.",
            morning: [
                "Schema & Contract Design",
                [
                    "Define request/response JSON contracts for a Leads or Interns resource.",
                    "Create validation helper (or Zod schema) rejecting invalid emails, phones, and empty fields.",
                ],
            ],
            afternoon: [
                "CRUD Route Handlers",
                [
                    "Implement GET /api/items (search + pagination), POST /api/items, PATCH /api/items/[id], DELETE.",
                    "Return consistent JSON shapes with proper status codes (200, 201, 400, 404, 409, 500).",
                ],
            ],
            evening: [
                "Postman / Thunder Client Test Suite",
                [
                    "Test happy paths plus invalid payload, missing ID, and duplicate record scenarios.",
                    "Export your Postman collection or document curl commands in API_DOCS.md.",
                ],
            ],
            steps: [
                "Create src/app/api/items/route.ts (GET, POST) and [id]/route.ts (GET, PATCH, DELETE).",
                "Write strict validation logic before touching data storage.",
                "Handle edge cases: non-existent ID (404), duplicate mobile/email (409), malformed JSON (400).",
                "Add try/catch blocks so server never leaks raw stack traces to clients.",
                "Test every endpoint in Postman or Thunder Client and save sample responses.",
                "Commit code and API_DOCS.md explaining each endpoint.",
            ],
            deliverables: [
                "Complete REST CRUD API endpoints with validation",
                "Postman collection JSON or API_DOCS.md",
                "Screenshots showing 200, 201, 400, and 404 responses",
            ],
        },
        {
            title: "Week 1 Capstone: Full-Stack Authenticated Dashboard",
            priority: "HIGH",
            objective:
                "Combine your Next.js UI, REST APIs, database persistence, and JWT authentication into one complete Role-Based Portal ready for demo review.",
            morning: [
                "Database Schema & Auth Flow",
                [
                    "Connect Prisma ORM with SQLite/PostgreSQL and create User & Record models.",
                    "Implement password hashing with bcryptjs and signed JWT login/logout endpoints.",
                ],
            ],
            afternoon: [
                "Protected Dashboard & CRUD UI",
                [
                    "Restrict admin routes to ADMIN role and redirect unauthenticated users to /login.",
                    "Connect dashboard tables/forms to live DB APIs with search, status badges, and toast alerts.",
                ],
            ],
            evening: [
                "QA Walkthrough & Demo Preparation",
                [
                    "Verify login, invalid password error, logout, create, edit, and delete end-to-end.",
                    "Prepare a 5-point walkthrough summary and submit screenshots or demo video.",
                ],
            ],
            steps: [
                "Define Prisma schema models and run prisma db push + prisma generate.",
                "Build /api/auth/login and /api/auth/logout using bcryptjs + jose JWT cookies.",
                "Protect dashboard pages using a session check middleware/guard.",
                "Connect your dashboard UI to real GET/POST/PATCH/DELETE API handlers.",
                "Seed one ADMIN account and one USER account to prove role separation.",
                "Test complete flow in browser, run npm run build, and submit project report.",
            ],
            deliverables: [
                "End-to-end full-stack portal repository",
                "Working JWT login with ADMIN/USER role protection",
                "Short demo video/screenshots + test credentials note",
            ],
        },
        {
            title: "File Uploads, Document Preview & Clean PDF Export",
            objective:
                "Implement secure file upload validation (type/size), preview modal, and a clean formatted printable PDF report generator using jsPDF.",
            morning: [
                "Upload Form & Server Validation",
                [
                    "Build drag-and-drop file upload accepting only PDF/PNG/JPG under 5 MB.",
                    "Show clear inline errors for unsupported extensions or oversized files.",
                ],
            ],
            afternoon: [
                "Styled PDF Report Generator",
                [
                    "Design an A4 report PDF with branded header, metadata grid, wrapped sections, and footer.",
                    "Add automatic page-break detection so long text never clips off the bottom or right margin.",
                ],
            ],
            evening: [
                "Cross-Device Testing & Documentation",
                [
                    "Open exported PDFs on desktop and mobile to verify margins, wrapping, and font clarity.",
                    "Document upload validation rules and PDF helper usage.",
                ],
            ],
            steps: [
                "Create a reusable FileDropzone component displaying selected filename and size.",
                "Add client and server MIME/extension validation rejecting invalid files.",
                "Build src/lib/pdf-generator.ts using jsPDF with ASCII-safe text sanitization.",
                "Use doc.splitTextToSize() and page-break helper before every block.",
                "Add page numbers (Page X of Y) in the footer across all pages.",
                "Generate a multi-page sample PDF and verify layout visually before submitting.",
            ],
            deliverables: [
                "Validated file upload component + handler",
                "Reusable jsPDF generator utility",
                "Sample 2-page exported PDF proof",
            ],
        },
        {
            title: "Analytics Charts, KPI Aggregation & CSV/Excel Export",
            objective:
                "Build an executive Analytics Dashboard powered by live database aggregation queries, interactive charts, date-range filters, and CSV export.",
            morning: [
                "Aggregation API Endpoint",
                [
                    "Create GET /api/analytics returning totals, status counts, and daily/monthly trends.",
                    "Support startDate, endDate, and category query parameters.",
                ],
            ],
            afternoon: [
                "Interactive Chart Dashboard",
                [
                    "Render KPI cards, bar/area trend chart, and donut breakdown using Recharts.",
                    "Add hover tooltips, responsive containers, and empty-data fallback cards.",
                ],
            ],
            evening: [
                "CSV Export & Verification",
                [
                    "Implement one-click Download CSV matching the active filtered dataset.",
                    "Cross-check chart totals manually against raw DB rows.",
                ],
            ],
            steps: [
                "Write backend aggregation logic using Prisma groupBy / reduce helpers.",
                "Create filter controls (date range + category dropdown) that refetch analytics API.",
                "Add Recharts ResponsiveContainer charts with clean color palette and tooltips.",
                "Implement convertToCSV() escaping commas and quotes properly.",
                "Verify exported CSV opens cleanly in Excel with matching row counts.",
                "Submit screenshots of dashboard + exported CSV file.",
            ],
            deliverables: [
                "Live Analytics dashboard with date filters",
                "Working CSV export matching filtered view",
                "Verification screenshot comparing totals",
            ],
        },
        {
            title: "Performance Optimization, Caching & Production Hardening",
            objective:
                "Audit an existing Next.js app for slow renders, large bundles, missing error states, and security headers — then ship measurable improvements.",
            morning: [
                "Baseline Performance Audit",
                [
                    "Run Lighthouse in Chrome DevTools and record LCP, CLS, TBT, and bundle warnings.",
                    "Inspect API response times and unnecessary client re-renders.",
                ],
            ],
            afternoon: [
                "Targeted Optimizations",
                [
                    "Convert static UI blocks to Server Components and lazy-load heavy modals/PDF libraries.",
                    "Add database select projections so passwords/large blobs are never sent to list views.",
                ],
            ],
            evening: [
                "Before/After Report",
                [
                    "Re-run npm run build and Lighthouse to compare scores side by side.",
                    "Write a concise Optimization Report PDF listing every fix and metric gain.",
                ],
            ],
            steps: [
                "Capture baseline Lighthouse scores and screenshot network payload sizes.",
                "Check all list API routes and exclude sensitive fields (e.g., password hash).",
                "Use dynamic import() for heavy client-only libraries like jsPDF or charts.",
                "Add proper error boundaries and AbortController cleanup on fetch effects.",
                "Re-test Lighthouse after rebuilding and record before/after metrics.",
                "Submit diff summary and performance report.",
            ],
            deliverables: [
                "Optimized code commits passing npm run build",
                "Before/After Lighthouse screenshots",
                "1-page optimization summary report",
            ],
        },
        {
            title: "Real-Time Notifications & Activity Audit Log",
            objective:
                "Build an in-app notification bell with unread badges, mark-as-read actions, and a searchable Admin Activity Audit Log.",
            morning: [
                "Notification Schema & APIs",
                [
                    "Add Notification and ActivityLog queries with unread count endpoint.",
                    "Implement PATCH /api/notifications/[id]/read and mark-all-read endpoint.",
                ],
            ],
            afternoon: [
                "Bell Dropdown & Audit Table",
                [
                    "Build header bell icon with live unread badge, dropdown list, and empty state.",
                    "Create /audit-log page displaying actor, action, timestamp, and search filter.",
                ],
            ],
            evening: [
                "Polling & Cleanup",
                [
                    "Add lightweight interval polling (30-60s) with cleanup on unmount.",
                    "Verify unread badge updates immediately after marking items read.",
                ],
            ],
            steps: [
                "Create API routes for listing notifications, unread count, and mark-as-read.",
                "Trigger notification creation whenever a key action occurs (e.g., task assigned).",
                "Build a clean dropdown component in the dashboard header.",
                "Wire optimistic UI update so badge decrements instantaneously.",
                "Build searchable Audit Log table sorted newest-first.",
                "Record a quick clip/screenshots demonstrating real-time badge update.",
            ],
            deliverables: [
                "Working Notification Bell with mark-all-read",
                "Searchable Activity Audit Log page",
                "Screenshots showing unread & read states",
            ],
        },
        {
            title: "Final Capstone: Production Deployment & Presentation",
            priority: "HIGH",
            objective:
                "Deploy your full-stack web application to Vercel with PostgreSQL, verify live environment variables, run end-to-end QA, and prepare a client-ready demo.",
            morning: [
                "Production Environment Prep",
                [
                    "Verify all secrets (DATABASE_URL, JWT_SECRET, SMTP) are configured via environment variables.",
                    "Run production build locally and fix every TypeScript error.",
                ],
            ],
            afternoon: [
                "Live Deployment & Smoke Tests",
                [
                    "Deploy to Vercel and test login, protected routes, CRUD, PDF download, and mobile layout live.",
                    "Inspect Vercel runtime logs for any 4xx/5xx errors.",
                ],
            ],
            evening: [
                "Documentation & Final Demo Deck",
                [
                    "Write final ARCHITECTURE.md covering tech stack, folder structure, and API map.",
                    "Submit live URL, GitHub repo, and 5-slide walkthrough deck.",
                ],
            ],
            steps: [
                "Audit repository to confirm .env and sensitive files are gitignored.",
                "Verify Prisma schema provider matches production PostgreSQL.",
                "Push to GitHub and configure environment variables in Vercel dashboard.",
                "Run full QA checklist on the live URL (auth, forms, API errors, mobile UI).",
                "Document architecture diagram and key learnings in ARCHITECTURE.md.",
                "Submit final deployment URL and presentation PDF.",
            ],
            deliverables: [
                "Live production URL on Vercel",
                "Clean GitHub repo + ARCHITECTURE.md",
                "5-slide demo presentation PDF",
            ],
        },
    ]),

    AIML_PYTHON: buildCurriculum("AIML_PYTHON", "INTERMEDIATE", [
        {
            title: "Feature Engineering, Outliers & Automated EDA Pipeline",
            objective:
                "Skip basic syntax and build a reusable Python EDA + data-cleaning script that profiles missing values, detects outliers, engineers business features, and exports a clean dataset.",
            morning: [
                "Data Audit & Cleaning Module",
                [
                    "Load a real multi-table CSV dataset (sales/churn/housing) with Pandas.",
                    "Write reusable functions for missing-value imputation, duplicate removal, and dtype fixes.",
                ],
            ],
            afternoon: [
                "Feature Engineering & Statistical Plots",
                [
                    "Detect outliers using IQR and Z-score methods and document keep/cap decisions.",
                    "Create 5+ meaningful derived features and plot correlation heatmap + distributions.",
                ],
            ],
            evening: [
                "Automated Summary Report",
                [
                    "Export cleaned_data.csv and save key charts into reports/figures/.",
                    "Write 5 actionable business insights discovered from the data.",
                ],
            ],
            steps: [
                "Create a virtual environment and install pandas, numpy, matplotlib, seaborn.",
                "Place raw CSV in data/raw/ and write cleaning helpers inside src/preprocess.py.",
                "Check nulls, duplicates, skewed columns, and invalid category labels.",
                "Apply IQR capping for extreme outliers and encode categorical columns cleanly.",
                "Generate distribution plots, boxplots, and correlation heatmap in src/eda.py.",
                "Save cleaned dataset + insights markdown summary and submit notebook/repo.",
            ],
            deliverables: [
                "Modular src/preprocess.py and src/eda.py scripts",
                "cleaned_data.csv + exported chart PNGs",
                "Key insights report (5+ bullet findings)",
            ],
        },
        {
            title: "Regression Pipeline with Scikit-Learn & Cross-Validation",
            objective:
                "Build an end-to-end Scikit-Learn regression pipeline comparing Linear, Ridge, and Random Forest models using K-Fold cross-validation.",
            morning: [
                "Baseline & Preprocessing Pipeline",
                [
                    "Build ColumnTransformer with StandardScaler (numeric) and OneHotEncoder (categorical).",
                    "Split data cleanly into train/test sets preventing any data leakage.",
                ],
            ],
            afternoon: [
                "Model Comparison & Diagnostics",
                [
                    "Train Linear Regression, Ridge, and RandomForestRegressor with 5-fold cross-validation.",
                    "Compare RMSE, MAE, and R2 scores in a clean summary table and plot residuals.",
                ],
            ],
            evening: [
                "Model Serialization",
                [
                    "Save the best pipeline with joblib to models/best_regressor.joblib.",
                    "Write a quick predict.py script testing 3 sample inputs.",
                ],
            ],
            steps: [
                "Load cleaned_data.csv and isolate target column y from feature matrix X.",
                "Perform train_test_split before fitting any scaler or encoder.",
                "Wrap preprocessing + estimator inside sklearn.pipeline.Pipeline.",
                "Evaluate all 3 models with cross_val_score and test-set metrics.",
                "Plot Predicted vs Actual scatter plot and residual error distribution.",
                "Persist best pipeline with joblib and verify inference in predict.py.",
            ],
            deliverables: [
                "Training notebook/script with Pipeline",
                "Model comparison table (RMSE, MAE, R2)",
                "Saved .joblib model + predict.py demo",
            ],
        },
        {
            title: "Classification Modeling & Imbalanced Data Handling",
            objective:
                "Build a customer churn or fraud classification model properly handling class imbalance with class weights, precision/recall tuning, and ROC-AUC analysis.",
            morning: [
                "Class Balance & Baseline Model",
                [
                    "Inspect target class distribution and establish a baseline Logistic Regression model.",
                    "Plot confusion matrix and explain why raw accuracy is misleading on imbalanced data.",
                ],
            ],
            afternoon: [
                "Tuning Thresholds & Imbalance Strategies",
                [
                    "Compare class_weight='balanced' vs resampling (SMOTE/undersampling) inside pipeline.",
                    "Plot ROC curve and Precision-Recall curve; select optimal decision threshold.",
                ],
            ],
            evening: [
                "Error Analysis Report",
                [
                    "Inspect top false positives and false negatives to spot missing features.",
                    "Document business trade-off between precision and recall.",
                ],
            ],
            steps: [
                "Split dataset using stratify=y to keep identical class ratios.",
                "Train Logistic Regression baseline and capture confusion matrix + F1 score.",
                "Apply class_weight='balanced' and compare recall improvement.",
                "Compute predicted probabilities via predict_proba and sweep thresholds 0.2-0.8.",
                "Plot ROC-AUC & PR curves and record optimal business threshold.",
                "Submit notebook, plots, and short error-analysis memo.",
            ],
            deliverables: [
                "Imbalanced classification pipeline script",
                "Confusion matrix, ROC & PR curve charts",
                "Threshold selection & error analysis note",
            ],
        },
        {
            title: "Tree Ensembles: XGBoost / Random Forest & Feature Importance",
            objective:
                "Optimize a high-accuracy gradient boosted tree model using RandomizedSearchCV and explain predictions using feature importance.",
            morning: [
                "Ensemble Baseline & Tuning Grid",
                [
                    "Train Random Forest and XGBoost (or HistGradientBoostingClassifier) baselines.",
                    "Define sensible hyperparameter ranges (n_estimators, max_depth, learning_rate).",
                ],
            ],
            afternoon: [
                "Hyperparameter Search & Explainability",
                [
                    "Run RandomizedSearchCV with 5-fold CV and track best parameters & CV score.",
                    "Generate permutation importance chart and explain top 5 driving features.",
                ],
            ],
            evening: [
                "Overfitting Check & Model Card",
                [
                    "Compare train vs test metrics to verify no severe overfitting.",
                    "Write a concise model_card.md documenting data, metrics, and limitations.",
                ],
            ],
            steps: [
                "Benchmark default Random Forest vs Gradient Boosting model.",
                "Configure RandomizedSearchCV (n_iter=20, cv=5, scoring='f1' or 'neg_rmse').",
                "Log best params, training time, and test performance vs baseline.",
                "Plot top 10 feature importances with clear labels.",
                "Save best estimator and verify predictions on unseen sample rows.",
                "Submit notebook + model_card.md.",
            ],
            deliverables: [
                "Tuned ensemble model + CV results table",
                "Feature importance visualization",
                "model_card.md documentation",
            ],
        },
        {
            title: "Week 1 Capstone: Production ML API with FastAPI",
            priority: "HIGH",
            objective:
                "Serve your trained Scikit-Learn/XGBoost model behind a validated FastAPI REST microservice with interactive Swagger docs and batch prediction support.",
            morning: [
                "FastAPI App & Pydantic Schemas",
                [
                    "Create FastAPI app loading the saved .joblib pipeline once at startup.",
                    "Define strict Pydantic request/response models with field validation.",
                ],
            ],
            afternoon: [
                "Prediction & Health Endpoints",
                [
                    "Implement GET /health, POST /predict (single record), and POST /predict/batch.",
                    "Return prediction, confidence probability, and model version metadata.",
                ],
            ],
            evening: [
                "API Testing & Container Draft",
                [
                    "Test invalid inputs and valid payloads via /docs Swagger UI and pytest/curl.",
                    "Add requirements.txt and a basic Dockerfile for deployment readiness.",
                ],
            ],
            steps: [
                "Install fastapi, uvicorn, pydantic, and joblib in your environment.",
                "Create app/main.py and load models/best_model.joblib during app lifespan.",
                "Define PredictionRequest schema with sensible min/max constraints.",
                "Implement /health, /predict, and /predict/batch endpoints with error handling.",
                "Verify interactive docs at http://localhost:8000/docs.",
                "Capture screenshots of 200 and 422 validation responses and submit repo.",
            ],
            deliverables: [
                "Working FastAPI ML inference service",
                "Pydantic schemas + requirements.txt + Dockerfile",
                "Swagger UI test screenshots",
            ],
        },
        {
            title: "Modern NLP: Embeddings, Sentiment & Transformer Pipeline",
            objective:
                "Build a practical NLP text-classification or semantic search pipeline using Hugging Face transformers / sentence embeddings.",
            morning: [
                "Text Cleaning & Baseline TF-IDF",
                [
                    "Prepare customer review/ticket text dataset and train a fast TF-IDF + Logistic baseline.",
                    "Record baseline F1 score and inference speed.",
                ],
            ],
            afternoon: [
                "Transformer Inference & Semantic Search",
                [
                    "Generate sentence embeddings or run a pretrained Hugging Face pipeline.",
                    "Build a top-K similarity search CLI or FastAPI endpoint querying reviews/FAQs.",
                ],
            ],
            evening: [
                "Benchmark Comparison",
                [
                    "Compare accuracy/F1 and latency between TF-IDF baseline and pretrained model.",
                    "Document best real-world use case for each approach.",
                ],
            ],
            steps: [
                "Load labeled text dataset and remove empty/corrupted strings.",
                "Build baseline TF-IDF vectorizer + LogisticRegression pipeline.",
                "Install transformers or sentence-transformers and load a compact pretrained model.",
                "Encode documents and compute cosine similarity for sample queries.",
                "Print top-5 matches with similarity scores and inspect relevance.",
                "Submit comparison table + working search script.",
            ],
            deliverables: [
                "TF-IDF baseline vs Transformer comparison script",
                "Semantic search demo returning top-K results",
                "Latency & accuracy comparison summary",
            ],
        },
        {
            title: "Generative AI: RAG Document Q&A Assistant",
            priority: "HIGH",
            objective:
                "Build a Retrieval-Augmented Generation (RAG) prototype that chunks PDF/text documents, indexes embeddings, retrieves relevant context, and answers questions with citations.",
            morning: [
                "Document Loader & Smart Chunking",
                [
                    "Extract text from 2-3 PDF/TXT documents with page numbers preserved.",
                    "Implement overlapping chunking (e.g., 500 chars with 100 char overlap).",
                ],
            ],
            afternoon: [
                "Vector Indexing & Cited Q&A",
                [
                    "Store chunk embeddings in FAISS/Chroma (or NumPy cosine index).",
                    "Retrieve top-K chunks per question and format prompt instructing model to cite sources.",
                ],
            ],
            evening: [
                "Hallucination & Edge-Case Testing",
                [
                    "Test 5 answerable questions + 2 out-of-scope questions expecting safe 'Not found' answers.",
                    "Document chunk-size trade-offs and evaluation notes.",
                ],
            ],
            steps: [
                "Collect 2-3 sample company/policy PDFs inside data/docs/.",
                "Parse text preserving filename and page metadata for every chunk.",
                "Split into overlapping chunks and verify chunk boundaries look clean.",
                "Generate embeddings and index inside FAISS/Chroma/local vector store.",
                "Create ask(question) function returning answer text + cited source pages.",
                "Test out-of-scope prompts to verify grounded responses and submit demo.",
            ],
            deliverables: [
                "Working RAG document Q&A pipeline",
                "Citation output mapping answers to source pages",
                "Test log of 7 evaluated queries",
            ],
        },
    ]),

    CYBER_CLOUD: buildCurriculum("CYBER_CLOUD", "INTERMEDIATE", [
        {
            title: "Network Packet Analysis, Subnets & Wireshark Diagnostics",
            objective:
                "Analyze real network traffic captures to diagnose DNS/HTTP/TCP handshakes, detect suspicious port scans, and harden local firewall rules.",
            morning: [
                "TCP/IP & Subnet Audit",
                [
                    "Map CIDR subnets, gateway, DNS, and listening local ports using ss/netstat/nmap.",
                    "Identify unnecessary open ports and document remediation steps.",
                ],
            ],
            afternoon: [
                "Wireshark Capture & Anomaly Review",
                [
                    "Capture/analyze a PCAP file filtering DNS, HTTP, TLS, and TCP SYN packets.",
                    "Spot repeated failed connections, unencrypted traffic, and unusual destinations.",
                ],
            ],
            evening: [
                "Incident Summary Report",
                [
                    "Document 3 key findings with Wireshark filter expressions and screenshots.",
                    "Draft recommended firewall/port hardening checklist.",
                ],
            ],
            steps: [
                "List open TCP/UDP ports on your test machine and map each port to its process.",
                "Open Wireshark (or tshark) and capture traffic while browsing 3 test sites.",
                "Apply display filters: tcp.flags.syn == 1, dns, http, tls.handshake.",
                "Trace one full TCP 3-way handshake and one DNS lookup.",
                "Compare unencrypted HTTP payload visibility vs encrypted HTTPS.",
                "Compile screenshots and findings into a Network Audit PDF.",
            ],
            deliverables: [
                "Annotated Wireshark analysis screenshots",
                "Display filter cheat-sheet used",
                "1-page Network Hardening Report",
            ],
        },
        {
            title: "OWASP Top 10 Hands-On Vulnerability Lab & Fixes",
            objective:
                "Identify and fix critical web vulnerabilities (SQLi, XSS, Broken Access Control, Security Misconfiguration) in a safe local practice app.",
            morning: [
                "Recon & Vulnerability Discovery",
                [
                    "Review a sample vulnerable web API/app (DVWA, Juice Shop, or local test code).",
                    "Test input handling for XSS, SQL injection, and missing auth checks ethically (local only).",
                ],
            ],
            afternoon: [
                "Remediation & Secure Coding",
                [
                    "Patch vulnerabilities using parameterized queries, output escaping, and strict RBAC checks.",
                    "Verify security headers (CSP, X-Frame-Options, X-Content-Type-Options, HSTS).",
                ],
            ],
            evening: [
                "VAPT Findings Report",
                [
                    "Assign severity (Critical/High/Medium/Low) with Proof-of-Concept and fix verification.",
                    "Submit before/after code diffs and executive summary.",
                ],
            ],
            steps: [
                "Set up a safe LOCAL lab target (never test external sites without permission).",
                "Identify at least 3 distinct OWASP Top 10 weaknesses.",
                "Document exact root cause, affected endpoint, and business impact.",
                "Implement proper fix in code (prepared statements, escaping, auth guard).",
                "Re-test each endpoint confirming the exploit payload now fails safely.",
                "Write concise VAPT report with before/after verification screenshots.",
            ],
            deliverables: [
                "OWASP vulnerability findings report (severity rated)",
                "Before/after patched code snippets",
                "Re-test verification screenshots",
            ],
        },
        {
            title: "TLS/SSL, SSH Key Hardening & Secrets Hygiene",
            objective:
                "Audit cryptographic hygiene across SSH, TLS certificates, password hashing, and repository secrets to eliminate weak credentials.",
            morning: [
                "SSH & TLS Configuration Review",
                [
                    "Generate Ed25519 SSH keys and configure hardened sshd_config settings.",
                    "Inspect a TLS certificate chain, cipher suite, and expiry date via OpenSSL.",
                ],
            ],
            afternoon: [
                "Repository Secret Scanning",
                [
                    "Scan a test Git repository for leaked API keys, tokens, or .env commits.",
                    "Implement .env.example template and verify bcrypt/argon2 password hashing usage.",
                ],
            ],
            evening: [
                "Security Checklist Handover",
                [
                    "Write a practical 12-point Secrets & Certificate Rotation SOP.",
                    "Document expiry alert recommendations (30-day warning).",
                ],
            ],
            steps: [
                "Generate an Ed25519 key pair using ssh-keygen -t ed25519.",
                "Run openssl s_client to inspect certificate issuer, validity dates, and TLS version.",
                "Run a secret scan (gitleaks or pattern audit) on a sample project repo.",
                "Move any hardcoded credentials into environment variables and create .env.example.",
                "Draft incident response steps if an API key is accidentally pushed to GitHub.",
                "Submit audit report + SOP document.",
            ],
            deliverables: [
                "TLS/OpenSSL inspection screenshot & notes",
                "Secret hygiene checklist & .env.example template",
                "12-point Certificate/Key Rotation SOP",
            ],
        },
        {
            title: "Cloud Architecture: IAM Least Privilege, VPC & Security Groups",
            objective:
                "Design a secure production cloud architecture diagram with strict IAM least-privilege policies, segmented VPC subnets, and minimal firewall rules.",
            morning: [
                "IAM Policy Engineering",
                [
                    "Write least-privilege JSON IAM policies separating Admin, Developer, and ReadOnly roles.",
                    "Eliminate wildcard '*' permissions and enforce MFA + billing budget alerts.",
                ],
            ],
            afternoon: [
                "VPC Segmentation Blueprint",
                [
                    "Design Public Subnet (load balancer), Private App Subnet, and Isolated DB Subnet.",
                    "Define Security Group inbound/outbound rules table (port, source, purpose).",
                ],
            ],
            evening: [
                "Architecture Review Document",
                [
                    "Export a clean VPC architecture diagram and attach IAM policy JSON files.",
                    "Explain how lateral movement is blocked if an app server is compromised.",
                ],
            ],
            steps: [
                "Identify 3 cloud roles: AppRuntime, DeveloperCI, and BillingAuditor.",
                "Draft strict JSON IAM policy for each following least privilege.",
                "Sketch VPC CIDR (e.g., 10.0.0.0/16) with 2 AZ public & private subnets.",
                "Create a Security Group matrix documenting exact allowed ports/sources.",
                "Add NAT Gateway / VPC Endpoint plan so private DB never gets public IP.",
                "Export diagram PNG + IAM JSONs + security justification report.",
            ],
            deliverables: [
                "Least-privilege IAM JSON policy files",
                "VPC multi-subnet architecture diagram",
                "Security Group rules matrix table",
            ],
        },
        {
            title: "Week 1 Capstone: Hardened Docker Stack & CI/CD Security Scan",
            priority: "HIGH",
            objective:
                "Containerize a web API using a multi-stage, non-root Dockerfile, scan it for CVEs, and automate security checks in GitHub Actions.",
            morning: [
                "Multi-Stage Non-Root Dockerfile",
                [
                    "Write a slim multi-stage Dockerfile running as a non-root user.",
                    "Add .dockerignore and healthcheck directive; minimize final image size.",
                ],
            ],
            afternoon: [
                "CVE Scan & GitHub Actions Pipeline",
                [
                    "Scan image using Trivy / Docker Scout and remediate high/critical vulnerabilities.",
                    "Create .github/workflows/security.yml running lint, build, and scan on push.",
                ],
            ],
            evening: [
                "Verification & Final Report",
                [
                    "Compare image size & vulnerability count before vs after hardening.",
                    "Submit Dockerfile, workflow YAML, and scan report screenshots.",
                ],
            ],
            steps: [
                "Build initial single-stage Docker image and note its size + vulnerabilities.",
                "Refactor to multi-stage build using alpine/slim base image and non-root USER.",
                "Create .dockerignore excluding .env, .git, node_modules, and temp files.",
                "Run Trivy scan locally (or in GitHub Actions) and upgrade flagged packages.",
                "Commit .github/workflows/security.yml enforcing automated checks.",
                "Submit before/after comparison metrics and workflow screenshot.",
            ],
            deliverables: [
                "Hardened multi-stage Dockerfile + .dockerignore",
                "GitHub Actions security workflow YAML",
                "Before/after image size & CVE scan proof",
            ],
        },
        {
            title: "Infrastructure as Code (Terraform) & Log Monitoring",
            objective:
                "Define repeatable cloud network/storage resources using Terraform and design structured SIEM alert rules for suspicious auth/API activity.",
            morning: [
                "Terraform Modular Configuration",
                [
                    "Write main.tf, variables.tf, outputs.tf for a VPC/bucket with encryption & public-access block.",
                    "Run terraform fmt, terraform validate, and terraform plan (no destructive apply needed).",
                ],
            ],
            afternoon: [
                "Detection Rules & Incident Playbook",
                [
                    "Write 4 alert rules (brute-force logins, impossible travel, privilege escalation, 5xx spike).",
                    "Create an Incident Response Playbook covering Detect -> Contain -> Eradicate -> Recover.",
                ],
            ],
            evening: [
                "Documentation Package",
                [
                    "Verify terraform validate passes with zero errors and attach plan output.",
                    "Submit Terraform files + SIEM playbook PDF.",
                ],
            ],
            steps: [
                "Create terraform/ folder with providers.tf, variables.tf, main.tf, outputs.tf.",
                "Enable server-side encryption and block public access on storage definition.",
                "Run terraform validate and capture clean plan summary.",
                "Draft 4 actionable alert thresholds (metric, window, severity, owner).",
                "Build a concise 1-page Incident Response checklist.",
                "Submit repo link and playbook.",
            ],
            deliverables: [
                "Validated Terraform configuration files",
                "4 SIEM alert detection rules table",
                "Incident Response Playbook PDF",
            ],
        },
    ]),

    /**
     * DATA ANALYSIS — INTERMEDIATE (Power BI + SQL focus; Excel basics already complete!)
     */
    DATA_ANALYSIS: buildCurriculum("DATA_ANALYSIS", "INTERMEDIATE", [
        {
            title: "SQL Joins, Business KPIs & Power BI Data Connection",
            objective:
                "Excel basics are already complete — move directly to SQL + Power BI. Write multi-table SQL queries to compute business KPIs and load them into Power BI Desktop.",
            morning: [
                "SQL Multi-Table Querying (PostgreSQL / MySQL / SQLite)",
                [
                    "Import sales, customers, and products tables into your SQL database.",
                    "Write INNER JOIN and LEFT JOIN queries computing Total Revenue, Orders, AOV, and Top 10 Customers.",
                ],
            ],
            afternoon: [
                "Power BI Connection & Data Profiling",
                [
                    "Connect Power BI Desktop to your SQL database (or exported SQL result views).",
                    "Inspect data types, null counts, and column quality in Power Query Editor.",
                ],
            ],
            evening: [
                "First KPI Summary Page",
                [
                    "Build a clean Power BI summary page showing 4 KPI cards, Monthly Revenue bar chart, and Category slicer.",
                    "Document SQL queries and cross-check every Power BI KPI total against SQL output.",
                ],
            ],
            steps: [
                "Load the 3 relational CSV tables (orders, customers, products) into SQL.",
                "Write SQL queries using GROUP BY, JOIN, HAVING, and CASE WHEN for revenue segmentation.",
                "Save your clean analytical queries inside queries/day1_kpis.sql.",
                "Open Power BI Desktop -> Get Data -> connect to your SQL view or CSV extract.",
                "Verify dates are Date type, currency is Decimal/Fixed Decimal, and remove blanks.",
                "Add 4 KPI cards + trend chart + region slicer; compare totals with SQL results.",
            ],
            deliverables: [
                "queries/day1_kpis.sql with 6+ business KPI queries",
                "Power BI (.pbix) file with validated KPI page",
                "Screenshot comparing SQL totals vs Power BI cards",
            ],
        },
        {
            title: "Power Query M Transformations & Star Schema Modeling",
            objective:
                "Design a clean, fast Power BI Star Schema data model separating Fact and Dimension tables, powered by repeatable Power Query cleaning steps.",
            morning: [
                "Power Query Cleaning & Shaping",
                [
                    "Unpivot messy wide columns, split composite text fields, trim spaces, and standardize case.",
                    "Create a dedicated Calendar / Date Dimension table covering full date range.",
                ],
            ],
            afternoon: [
                "Star Schema Relationships in Model View",
                [
                    "Structure Fact_Sales at the center linked to Dim_Customer, Dim_Product, Dim_Region, and Dim_Date.",
                    "Enforce single-direction 1-to-many (*:1) relationships and hide foreign keys from Report View.",
                ],
            ],
            evening: [
                "Model Validation & Documentation",
                [
                    "Verify no circular relationships or ambiguous many-to-many links exist.",
                    "Export a clean Model View screenshot showing your Star Schema.",
                ],
            ],
            steps: [
                "Open Transform Data (Power Query Editor) inside Power BI Desktop.",
                "Apply repeatable steps: Promote Headers, Fix Types, Replace Errors, Trim/Clean text.",
                "Disable 'Enable Load' on staging/helper queries to keep model lightweight.",
                "Build Dim_Date with Year, Quarter, Month Number, Month Name, Weekday columns.",
                "Switch to Model View, wire 1-to-many single-direction filters from Dims to Fact.",
                "Sort Month Name by Month Number and verify slicer filtering works across all visuals.",
            ],
            deliverables: [
                "Star Schema Power BI (.pbix) model",
                "Clean Model View screenshot",
                "Short note listing Power Query steps applied",
            ],
        },
        {
            title: "DAX Core Measures: CALCULATE, FILTER, SUMX & DIVIDE",
            objective:
                "Move beyond implicit drag-and-drop sums by building a dedicated _Measures table in Power BI using clean, reusable DAX formulas.",
            morning: [
                "SQL Cross-Check Queries",
                [
                    "Write SQL queries computing Gross Margin %, Repeat Customer Rate, and Return Rate.",
                    "Export reference numbers to validate your DAX outputs.",
                ],
            ],
            afternoon: [
                "Power BI _Measures Table",
                [
                    "Create explicit measures: Total Revenue, Total Cost, Gross Profit, Margin %, AOV, Orders.",
                    "Use CALCULATE() for filtered KPIs (Online Sales, VIP Revenue, Discounted Share) and DIVIDE() for safe ratios.",
                ],
            ],
            evening: [
                "Interactive Comparison Page",
                [
                    "Build a Sales vs Margin matrix table with conditional formatting icons.",
                    "Add dynamic measure explanation tooltips and verify numbers match SQL exactly.",
                ],
            ],
            steps: [
                "Create a blank table named _Measures via Home -> Enter Data.",
                "Write SUMX row-level revenue: SUMX(Fact_Sales, Fact_Sales[Qty] * Fact_Sales[UnitPrice]).",
                "Use DIVIDE(numerator, denominator, 0) to eliminate Infinity/NaN errors.",
                "Build at least 3 CALCULATE measures overriding or adding filter context.",
                "Format currency, percentage, and integer measures consistently.",
                "Cross-check every DAX KPI against your SQL query results and submit screenshots.",
            ],
            deliverables: [
                "Power BI (.pbix) with 10+ organized DAX measures",
                "SQL validation query file (day3_validation.sql)",
                "Formatted matrix dashboard screenshot",
            ],
        },
        {
            title: "Advanced SQL Window Functions & DAX Time Intelligence",
            objective:
                "Combine SQL Window Functions (RANK, LAG, rolling totals) with Power BI Time-Intelligence DAX (YTD, MoM, YoY growth).",
            morning: [
                "SQL CTEs & Window Functions",
                [
                    "Write queries using WITH CTEs, ROW_NUMBER/DENSE_RANK (top 3 products per region).",
                    "Compute Month-over-Month growth using LAG() and 3-month rolling average using ROWS BETWEEN.",
                ],
            ],
            afternoon: [
                "Power BI Time-Intelligence Measures",
                [
                    "Mark Dim_Date as Date Table and write TOTALYTD, SAMEPERIODLASTYEAR, YoY %, and MoM %.",
                    "Build a Trend & Growth page comparing Current Period vs Prior Period with variance arrows.",
                ],
            ],
            evening: [
                "Anomaly Highlighting & Insights",
                [
                    "Highlight top growth and worst declining categories automatically with DAX color rules.",
                    "Write 4 executive takeaways explaining WHY revenue spiked or dropped.",
                ],
            ],
            steps: [
                "Write CTE-based SQL queries computing ranking, running total, and MoM delta.",
                "Confirm Dim_Date has contiguous dates with no gaps and is marked as Date Table.",
                "Add DAX measures: Revenue LY, YoY Growth $, YoY Growth %, Revenue YTD.",
                "Build combo chart (Columns = Revenue, Line = YoY Growth %) with clean axis labels.",
                "Add conditional formatting color rules (green positive, red negative).",
                "Submit .sql file, .pbix file, and screenshot with written insights.",
            ],
            deliverables: [
                "day4_window_functions.sql with CTEs & window queries",
                "Power BI Time-Intelligence page (.pbix)",
                "Executive insight summary (4 takeaways)",
            ],
        },
        {
            title: "Week 1 Capstone: Executive Power BI + SQL Sales Report",
            priority: "HIGH",
            objective:
                "Deliver a complete 3-page Executive Sales & Customer Analytics Power BI report backed by clean SQL views, ready for founder/client review.",
            morning: [
                "SQL Views & Reporting Layer",
                [
                    "Create reusable SQL views (vw_sales_summary, vw_customer_ltv, vw_product_margin).",
                    "Audit missing values, negative quantities, and date consistency in SQL.",
                ],
            ],
            afternoon: [
                "3-Page Power BI Dashboard Design",
                [
                    "Page 1: Executive Overview (KPIs, Trend, Region Map/Bar, Top Products).",
                    "Page 2: Customer & Cohort Insights | Page 3: Product Margin & Drill-Through Detail.",
                ],
            ],
            evening: [
                "UX Polish & PDF Deck Export",
                [
                    "Add clean navigation buttons, consistent color theme, sync slicers, and Reset Filters bookmark.",
                    "Export report as PDF and record a 2-minute walkthrough summary.",
                ],
            ],
            steps: [
                "Finalize SQL views returning clean, aggregated dimensions and facts.",
                "Apply a consistent 3-color corporate palette (Navy, Slate, Gold/Amber) across all visuals.",
                "Create Page Navigation buttons and a 'Clear Filters' bookmark button.",
                "Build a Drill-Through page so clicking a customer shows their order history.",
                "Verify every slicer, tooltip, and KPI card matches SQL spot checks.",
                "Export the Power BI report to PDF and submit .pbix + .sql + PDF.",
            ],
            deliverables: [
                "3-page Executive Power BI (.pbix) report",
                "Reusable SQL views script (.sql)",
                "Exported Power BI PDF + walkthrough summary",
            ],
        },
        {
            title: "SQL Cohort Retention & Power BI Customer Churn Analysis",
            objective:
                "Analyze customer retention and churn using SQL cohort queries and visualize a clean Retention Heatmap matrix inside Power BI.",
            morning: [
                "SQL Cohort Matrix Query",
                [
                    "Identify each customer's first purchase month (cohort_month) using MIN() over partition.",
                    "Calculate active customer counts and retention % for Month 0, 1, 2, 3, ..., 6.",
                ],
            ],
            afternoon: [
                "Power BI Cohort Heatmap & Churn View",
                [
                    "Build a Cohort Matrix visual with gradient conditional formatting highlighting drop-offs.",
                    "Create At-Risk / Churned customer table showing last order date & days inactive.",
                ],
            ],
            evening: [
                "Retention Recommendations",
                [
                    "Identify which cohort or channel has the highest 90-day retention.",
                    "Write 3 concrete actions marketing/sales can take to reduce churn.",
                ],
            ],
            steps: [
                "Write SQL CTE assigning each customer their first_order_month.",
                "Compute month_index = difference in months between order_month and first_order_month.",
                "Calculate retention_pct = active_customers / cohort_size.",
                "Load cohort table into Power BI and build Matrix (Rows: Cohort, Cols: Month Index).",
                "Apply diverging/sequential color scale so high retention pops visually.",
                "Submit SQL script, Power BI report, and 3 retention recommendations.",
            ],
            deliverables: [
                "day6_cohort_retention.sql script",
                "Power BI Cohort Heatmap + Churn list page",
                "Retention recommendation memo",
            ],
        },
        {
            title: "Row-Level Security (RLS), Performance Tuning & Portfolio Polish",
            objective:
                "Harden a Power BI report for multi-manager deployment using dynamic Row-Level Security (RLS), optimize slow visuals, and prepare portfolio documentation.",
            morning: [
                "Row-Level Security (RLS) Setup",
                [
                    "Define Regional Manager RLS roles filtering Dim_Region or user email mapping table.",
                    "Test each role using 'View as Role' verifying zero cross-region data leakage.",
                ],
            ],
            afternoon: [
                "Performance Analyzer & SQL Indexing",
                [
                    "Run Power BI Performance Analyzer to locate slowest DAX queries or visuals.",
                    "Add SQL indexes on join/filter columns and simplify nested DAX iterators.",
                ],
            ],
            evening: [
                "Portfolio Case Study README",
                [
                    "Package SQL scripts, data model diagram, KPI dictionary, and PDF screenshots.",
                    "Write concise problem -> method -> insight -> business impact case study.",
                ],
            ],
            steps: [
                "Create RLS role definitions under Modeling -> Manage Roles.",
                "Add DAX filter expression restricting rows by Region or assigned manager.",
                "Test roles with 'View as' and capture screenshot proving filtered KPIs.",
                "Open Optimize -> Performance Analyzer and record load time per visual.",
                "Remove unused columns/tables and fix slow visuals or heavy slicers.",
                "Publish final case study README + .pbix + .sql portfolio folder.",
            ],
            deliverables: [
                "RLS-configured Power BI (.pbix) with test proof",
                "Performance Analyzer before/after screenshot",
                "Portfolio Case Study PDF / README",
            ],
        },
    ]),
};

/**
 * FOUNDATION (For NEW joiners starting ON or AFTER 2026-12-22):
 * Beginner-friendly step-by-step practical tasks to build core fundamentals first.
 */
export const FOUNDATION_DOMAIN_CURRICULUM: Record<DomainKey, RoadmapDayTemplate[]> = {
    WEB_DEVELOPMENT: buildCurriculum("WEB_DEVELOPMENT", "FOUNDATION", [
        {
            title: "HTML5 Basics & Structured Company Landing Page",
            objective:
                "Learn semantic HTML5 tags by building a clean single-page company website structure with header, hero, services, contact form, and footer.",
            morning: [
                "Setup & Semantic Structure",
                [
                    "Install VS Code extensions (Live Server, Prettier) and create index.html + style.css.",
                    "Write semantic sections using header, nav, main, section, article, and footer.",
                ],
            ],
            afternoon: [
                "Content, Images & Contact Form",
                [
                    "Add hero headline, 3 service cards, accessible alt attributes on images, and a contact form.",
                    "Include proper label elements, required inputs, and email/phone input types.",
                ],
            ],
            evening: [
                "Basic CSS Styling & Review",
                [
                    "Apply clean typography, spacing, colors, and centered container width.",
                    "Test form validation in browser and fix any HTML nesting mistakes.",
                ],
            ],
            steps: [
                "Create folder web-day1 with index.html, style.css, and assets/.",
                "Add HTML boilerplate and link style.css cleanly.",
                "Build navbar, hero banner, 3-card services section, contact form, and footer.",
                "Add basic CSS (margin, padding, max-width, button hover color).",
                "Open with Live Server and inspect layout on laptop and mobile view.",
                "Save screenshots and submit folder ZIP or GitHub link.",
            ],
            deliverables: [
                "index.html + style.css clean landing page",
                "Working HTML5 form validation",
                "Desktop + mobile browser screenshots",
            ],
        },
        {
            title: "CSS Flexbox, Grid & Responsive Portfolio Page",
            objective:
                "Master modern CSS layout using Flexbox and Grid to turn your basic page into a fully responsive mobile-friendly personal portfolio.",
            morning: [
                "Flexbox Navigation & Hero",
                [
                    "Build aligned navbar and two-column hero section using display: flex.",
                    "Add subtle hover transitions on links and buttons.",
                ],
            ],
            afternoon: [
                "CSS Grid Projects & Media Queries",
                [
                    "Create a 3-column responsive project card grid collapsing to 1 column on mobile.",
                    "Use CSS variables (:root) for primary color, background, and text tokens.",
                ],
            ],
            evening: [
                "Responsive Testing",
                [
                    "Check 375px mobile, 768px tablet, and 1280px desktop breakpoints.",
                    "Fix any horizontal scrolling or cramped spacing.",
                ],
            ],
            steps: [
                "Start from Day 1 or create a fresh portfolio.html + portfolio.css.",
                "Define :root color and font variables at the top of CSS.",
                "Use Flexbox for navbar alignment and hero split layout.",
                "Use CSS Grid (repeat(auto-fit, minmax(260px, 1fr))) for project cards.",
                "Add @media (max-width: 768px) rules stacking sections cleanly.",
                "Capture screenshots at 375px and 1280px and submit.",
            ],
            deliverables: [
                "Responsive portfolio website source files",
                "Desktop & mobile screenshots proving no overflow",
            ],
        },
        {
            title: "JavaScript Fundamentals & Interactive DOM Todo App",
            objective:
                "Learn variables, functions, arrays, event listeners, and DOM manipulation by building a working Todo List app from scratch.",
            morning: [
                "Core JavaScript Practice",
                [
                    "Practice let/const, arrow functions, arrays (push, filter, map), and conditionals.",
                    "Wire button click and form submit events with preventDefault().",
                ],
            ],
            afternoon: [
                "Interactive Todo List",
                [
                    "Implement Add Task, Mark Complete toggle, Delete Task, and remaining count.",
                    "Save tasks in localStorage so refreshing keeps the list intact.",
                ],
            ],
            evening: [
                "Input Validation & Polish",
                [
                    "Prevent adding blank tasks and display a friendly empty-state message.",
                    "Test everything in browser console ensuring zero red errors.",
                ],
            ],
            steps: [
                "Create index.html, style.css, and script.js.",
                "Render a styled input box, Add button, and task container.",
                "Store tasks in a JavaScript array of { id, text, done } objects.",
                "Write renderTasks() to update DOM cleanly whenever array changes.",
                "Sync array with localStorage.setItem / getItem.",
                "Submit working code and screenshot showing completed + active tasks.",
            ],
            deliverables: [
                "Working DOM Todo App with localStorage",
                "Clean zero-error browser console screenshot",
            ],
        },
    ]),

    AIML_PYTHON: buildCurriculum("AIML_PYTHON", "FOUNDATION", [
        {
            title: "Python Basics, Functions & Student Marks Analyzer",
            objective:
                "Build a practical command-line Python program using lists, dictionaries, loops, and functions to calculate grades and class statistics.",
            morning: [
                "Environment & Python Core",
                [
                    "Set up Python 3 virtual environment and practice variables, loops, dicts, and functions.",
                    "Write clean input validation handling invalid numbers gracefully.",
                ],
            ],
            afternoon: [
                "Marks Analyzer CLI App",
                [
                    "Calculate average, highest, lowest, pass/fail count, and letter grade per student.",
                    "Export clean summary report to a text or CSV file.",
                ],
            ],
            evening: [
                "Testing & Refactoring",
                [
                    "Test edge cases (0 marks, 100 marks, negative input, empty student list).",
                    "Add comments/docstrings explaining each function.",
                ],
            ],
            steps: [
                "Create folder python-day1 and activate a virtual environment.",
                "Write analyzer.py with clean functions: calculate_grade(), get_summary().",
                "Allow entering 5+ student records or reading from a small sample CSV.",
                "Print a neat aligned summary table to the terminal.",
                "Save output to summary_report.txt using Python file handling.",
                "Submit analyzer.py and sample output screenshot.",
            ],
            deliverables: [
                "Working analyzer.py script",
                "Generated summary_report.txt + terminal screenshot",
            ],
        },
        {
            title: "NumPy & Pandas Intro: First Data Cleaning Script",
            objective:
                "Learn Pandas DataFrames by loading a small CSV dataset, fixing missing values, filtering rows, and generating basic summary insights.",
            morning: [
                "Loading & Inspecting Data",
                [
                    "Install pandas and numpy; inspect df.head(), df.info(), df.describe(), and df.isna().sum().",
                    "Practice selecting columns, filtering conditions, and sorting.",
                ],
            ],
            afternoon: [
                "Cleaning & GroupBy Summary",
                [
                    "Fill missing values appropriately, remove duplicates, and compute groupby totals.",
                    "Save cleaned dataset to cleaned.csv.",
                ],
            ],
            evening: [
                "Basic Charts & Notes",
                [
                    "Create 2 simple bar/line charts using Matplotlib.",
                    "Write 3 observations from the dataset.",
                ],
            ],
            steps: [
                "Install pandas, numpy, matplotlib.",
                "Load sample sales CSV and print shape + missing counts.",
                "Drop duplicates and fill missing numeric values with median/mean.",
                "Compute category-wise total revenue using df.groupby().",
                "Save 2 Matplotlib PNG charts with proper titles and axis labels.",
                "Submit notebook/script, cleaned.csv, and chart PNGs.",
            ],
            deliverables: [
                "Cleaning script/notebook + cleaned.csv",
                "2 labeled Matplotlib chart PNGs",
            ],
        },
    ]),

    CYBER_CLOUD: buildCurriculum("CYBER_CLOUD", "FOUNDATION", [
        {
            title: "Linux Commands, File Permissions & Basic Networking",
            objective:
                "Build strong command-line fundamentals covering file management, permissions (chmod), processes, and basic network diagnostic commands.",
            morning: [
                "Core Linux CLI Navigation",
                [
                    "Practice pwd, ls -la, cd, mkdir, cp, mv, grep, cat, head, tail, and piping.",
                    "Understand user/group ownership and chmod numeric/symbolic permissions.",
                ],
            ],
            afternoon: [
                "Networking Basics Practice",
                [
                    "Test ping, ipconfig/ifconfig, nslookup, curl -I, and netstat/ss.",
                    "Write a simple shell script checking disk usage, memory, and website status.",
                ],
            ],
            evening: [
                "Cheat Sheet & Screenshots",
                [
                    "Organize your top 20 commands with short explanations in a reference PDF/MD.",
                ],
            ],
            steps: [
                "Open terminal (WSL/Linux/Git Bash).",
                "Create practice folder structure with sample log files.",
                "Use grep to filter ERROR lines from a sample log file.",
                "Run ping and curl -I on a public domain to inspect HTTP status headers.",
                "Write health_check.sh printing date, disk space, and memory usage.",
                "Submit script + 20-command cheat sheet.",
            ],
            deliverables: [
                "Working health_check.sh script",
                "20-command Linux & Networking cheat sheet",
            ],
        },
    ]),

    DATA_ANALYSIS: buildCurriculum("DATA_ANALYSIS", "FOUNDATION", [
        {
            title: "SQL Foundations & Data Exploration Basics",
            objective:
                "Start strong with SQL fundamentals — learn SELECT, WHERE, ORDER BY, GROUP BY, and basic aggregations on a real sales dataset.",
            morning: [
                "SQL Setup & Basic Queries",
                [
                    "Open SQLite/PostgreSQL/MySQL and import a sample sales CSV table.",
                    "Practice SELECT, DISTINCT, WHERE, AND/OR, BETWEEN, LIKE, and ORDER BY.",
                ],
            ],
            afternoon: [
                "Aggregations & Business Questions",
                [
                    "Answer 6 business questions using COUNT, SUM, AVG, MIN, MAX, and GROUP BY.",
                    "Filter grouped results with HAVING and sort Top 10 products.",
                ],
            ],
            evening: [
                "Save & Document Queries",
                [
                    "Save all queries cleanly commented inside sql_basics.sql with output screenshots.",
                ],
            ],
            steps: [
                "Install DB Browser for SQLite or use PostgreSQL/MySQL Workbench.",
                "Import sample sales CSV into a table named sales.",
                "Write 10 commented SQL queries answering revenue, order count, and top categories.",
                "Run each query and capture clean result screenshots.",
                "Double-check totals with SELECT SUM(amount) FROM sales.",
                "Submit sql_basics.sql and screenshots.",
            ],
            deliverables: [
                "Commented sql_basics.sql with 10 queries",
                "Result screenshots for key KPI queries",
            ],
        },
        {
            title: "Power BI Desktop Basics & First Interactive Report",
            objective:
                "Load clean data into Power BI Desktop, fix column types, and build your first interactive 1-page sales dashboard with slicers and KPI cards.",
            morning: [
                "Import & Clean in Power Query",
                [
                    "Load CSV/SQL data into Power BI Desktop via Get Data.",
                    "Check column types, remove empty rows, and rename columns cleanly.",
                ],
            ],
            afternoon: [
                "Build First Dashboard Page",
                [
                    "Add 3 KPI Cards (Revenue, Orders, Quantity), Monthly Bar Chart, Category Donut, and Region Slicer.",
                    "Align visuals neatly with clean titles and readable font sizes.",
                ],
            ],
            evening: [
                "Filter Testing & Export",
                [
                    "Click slicer values to confirm cross-filtering updates every visual.",
                    "Save .pbix file and export a PDF snapshot.",
                ],
            ],
            steps: [
                "Open Power BI Desktop and load your dataset via Home -> Get Data.",
                "Click Transform Data to check data types and clean blank rows.",
                "Click Close & Apply to load into the report canvas.",
                "Insert KPI Cards, Bar Chart, Donut Chart, and Date/Region Slicer.",
                "Apply consistent colors and readable titles on every visual.",
                "Save .pbix and export PDF screenshot to submit.",
            ],
            deliverables: [
                "Power BI (.pbix) first interactive report",
                "Exported PDF / screenshot of dashboard",
            ],
        },
    ]),
};

export function getCurriculumForTrack(domainKey: DomainKey, track: CurriculumTrack): RoadmapDayTemplate[] {
    if (track === "FOUNDATION") {
        return FOUNDATION_DOMAIN_CURRICULUM[domainKey] || DEFAULT_DOMAIN_CURRICULUM[domainKey] || [];
    }
    return DEFAULT_DOMAIN_CURRICULUM[domainKey] || [];
}
