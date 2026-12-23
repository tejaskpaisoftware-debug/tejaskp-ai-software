import { prisma } from "@/lib/prisma";
import { DomainKey, getDomainLabel, getISTDateString, matchDomainKey } from "@/lib/daily-task-curriculum";
import { getFirstDayPdfs } from "@/lib/first-day-service";

export interface TrackLevel {
    level: number; // 1 to 4
    levelLabel: string; // "Level 1: Basic", etc.
    title: string;
    priority: "LOW" | "MEDIUM" | "HIGH";
    description: string;
}

interface CommandItem {
    title: string;
    code: string;
    explanation: string;
}

function buildLevelDescription(spec: {
    objective: string;
    steps: string[];
    commands?: CommandItem[];
    deliverables: string[];
}): string {
    const cmdLines =
        spec.commands && spec.commands.length > 0
            ? [
                  ``,
                  `COMMANDS / QUERIES REFERENCE (WITH EXPLANATION):`,
                  ...spec.commands.flatMap((c, i) => [
                      `>> ${i + 1}. ${c.title}`,
                      ...c.code.split("\n"),
                      `EXPLAIN: ${c.explanation}`,
                  ]),
              ]
            : [];

    return [
        `OBJECTIVE:`,
        spec.objective,
        ``,
        `FULL-DAY SCHEDULE (6 Hours | 10:30 AM - 4:30 PM)`,
        ``,
        `HOW TO COMPLETE (STEP-BY-STEP GUIDE):`,
        ...spec.steps.map((s, i) => `${i + 1}. ${s}`),
        ...cmdLines,
        ``,
        `REQUIRED DELIVERABLES (UPLOAD PDF OR PPT TO UNLOCK NEXT TASK):`,
        ...spec.deliverables.map((d) => `[ ] ${d}`),
    ].join("\n");
}

/**
 * Real-world 4-level sequential progression tracks.
 * Interns ONLY unlock the next level after clicking Start Task, uploading a PDF/PPT proof,
 * and clicking Mark as Completed on their current level.
 */
export const SEQUENTIAL_TRACKS: Record<DomainKey, TrackLevel[]> = {
    DATA_ANALYSIS: [
        {
            level: 1,
            levelLabel: "Level 1: Basic",
            title: "Level 1: Clean Messy Sales Data in Excel",
            priority: "MEDIUM",
            description: buildLevelDescription({
                objective:
                    "Take a raw, messy sales dataset and clean every inconsistency in Excel so it is 100% accurate and ready for SQL import.",
                steps: [
                    "Remove duplicate rows using Data -> Remove Duplicates and record how many rows were removed.",
                    "Fix missing values, blank cells, and inconsistent date formats (standardize to YYYY-MM-DD).",
                    "Trim extra spaces and fix casing on customer/product names using TRIM() and PROPER().",
                    "Standardize currency/number columns and verify no text-formatted numbers remain.",
                    "Add a short Cleaning Summary sheet listing every issue found and fixed.",
                    "Export the cleaned file as CSV + prepare a short PDF/PPT showing before-and-after screenshots and upload it here.",
                ],
                commands: [
                    {
                        title: "Excel: Remove Extra Spaces & Fix Name Casing",
                        code: "=PROPER(TRIM(A2))",
                        explanation: "TRIM removes accidental leading/trailing/double spaces and PROPER capitalizes the first letter of each word (e.g. '  john doe ' -> 'John Doe').",
                    },
                    {
                        title: "Excel: Flag Blank/Missing Critical Cells",
                        code: "=IF(OR(ISBLANK(B2), B2=\"\"), \"MISSING\", \"OK\")",
                        explanation: "Quickly highlights empty order dates, amounts, or customer IDs so you can filter and fix them before importing into SQL.",
                    },
                ],
                deliverables: [
                    "Cleaned Excel/CSV sales dataset",
                    "PDF or PPT report with before/after screenshots & cleaning log",
                ],
            }),
        },
        {
            level: 2,
            levelLabel: "Level 2: Intermediate",
            title: "Level 2: Import Data into SQL & Answer 10 Business Questions",
            priority: "MEDIUM",
            description: buildLevelDescription({
                objective:
                    "Import your cleaned Excel/CSV sales dataset into SQL (PostgreSQL/MySQL/SQLite) and answer 10 real business questions using JOINs and GROUP BY.",
                steps: [
                    "Create normalized tables (customers, products, orders) and import your cleaned CSV rows.",
                    "Write 10 commented SQL queries answering revenue, orders, AOV, top customers, top products, category share, monthly trend, and region comparison.",
                    "Use INNER JOIN / LEFT JOIN, GROUP BY, HAVING, and ORDER BY properly.",
                    "Take screenshots of both each SQL query and its result table.",
                    "Compile all 10 queries + results + short business explanation into a PDF or PPT and upload to unlock Level 3.",
                ],
                commands: [
                    {
                        title: "SQL: Multi-Table JOIN for Revenue & AOV KPI",
                        code: "SELECT\n  COUNT(DISTINCT o.order_id) AS total_orders,\n  SUM(o.qty * p.unit_price) AS total_revenue,\n  ROUND(SUM(o.qty * p.unit_price) / COUNT(DISTINCT o.order_id), 2) AS avg_order_value\nFROM orders o\nINNER JOIN products p ON o.product_id = p.product_id;",
                        explanation: "Joins orders and products on product_id to calculate total orders, total revenue, and average order value (AOV).",
                    },
                    {
                        title: "SQL: Top 5 Products by Region (GROUP BY + HAVING)",
                        code: "SELECT c.region, p.product_name, SUM(o.qty * p.unit_price) AS revenue\nFROM orders o\nJOIN customers c ON o.customer_id = c.customer_id\nJOIN products p ON o.product_id = p.product_id\nGROUP BY c.region, p.product_name\nHAVING SUM(o.qty * p.unit_price) > 1000\nORDER BY revenue DESC;",
                        explanation: "Groups sales by region and product, keeps only strong performers above 1,000, and sorts highest revenue first.",
                    },
                ],
                deliverables: [
                    ".sql file containing all 10 commented business queries",
                    "PDF or PPT showing each query, output screenshot, and insight",
                ],
            }),
        },
        {
            level: 3,
            levelLabel: "Level 3: Slightly Advanced",
            title: "Level 3: Connect Power BI to SQL with DAX Measures & Filters",
            priority: "HIGH",
            description: buildLevelDescription({
                objective:
                    "Connect Power BI Desktop directly to your SQL database, build a clean Star Schema model, write DAX measures (Total Sales, Monthly Growth), and add interactive filters.",
                steps: [
                    "Open Power BI Desktop -> Get Data -> connect directly to your SQL database tables/views.",
                    "Create a dedicated Date table and wire 1-to-many relationships in Model View.",
                    "Create a _Measures table and write DAX measures: Total Sales, Total Orders, Previous Month Sales, and Monthly Growth %.",
                    "Add interactive slicers for Date Range, Region, and Category.",
                    "Verify Power BI KPI card numbers match your SQL query totals exactly.",
                    "Export screenshots / dashboard PDF or PPT with your DAX formulas explained and upload to unlock the Final Output.",
                ],
                commands: [
                    {
                        title: "Power BI DAX: Total Sales Measure",
                        code: "Total Sales = SUMX(orders, orders[qty] * RELATED(products[unit_price]))",
                        explanation: "Calculates row-level revenue across orders using the related product price and sums all rows accurately.",
                    },
                    {
                        title: "Power BI DAX: Monthly Growth %",
                        code: "Prev Month Sales = CALCULATE([Total Sales], DATEADD(Dim_Date[Date], -1, MONTH))\nMonthly Growth % = DIVIDE([Total Sales] - [Prev Month Sales], [Prev Month Sales], 0)",
                        explanation: "Shifts filter context back by 1 month and calculates safe percentage growth without divide-by-zero errors.",
                    },
                ],
                deliverables: [
                    "Power BI (.pbix) connected to SQL with DAX measures & slicers",
                    "PDF or PPT containing DAX formulas + SQL verification proof",
                ],
            }),
        },
        {
            level: 4,
            levelLabel: "Final Output",
            title: "Final Output: Interactive Dashboard & Short Insights Report",
            priority: "HIGH",
            description: buildLevelDescription({
                objective:
                    "Polish and deliver your final client-ready interactive Power BI dashboard paired with a concise executive insights report.",
                steps: [
                    "Refine layout alignment, consistent color palette, clear chart titles, and dynamic tooltips.",
                    "Add navigation buttons (Overview / Products / Customers) and a Reset Filters bookmark.",
                    "Write 5 clear business insights and 3 actionable recommendations backed by your numbers.",
                    "Export the complete dashboard + insights report as a polished PDF or PPT presentation and upload it here.",
                ],
                deliverables: [
                    "Final interactive Power BI (.pbix) dashboard",
                    "Executive Insights Report (PDF or PPT)",
                ],
            }),
        },
    ],

    WEB_DEVELOPMENT: [
        {
            level: 1,
            levelLabel: "Level 1: Basic",
            title: "Level 1: Build a Task Manager (Add, Edit & Delete Tasks)",
            priority: "MEDIUM",
            description: buildLevelDescription({
                objective:
                    "Build a clean, responsive MERN/React Task Manager app where users can add, edit, mark complete, and delete tasks cleanly.",
                steps: [
                    "Initialize a React (Vite or Next.js) frontend project with clean component structure.",
                    "Create an Add Task form with title, description, priority, and validation.",
                    "Implement Edit Task modal/inline form and Delete confirmation.",
                    "Persist tasks in local state or localStorage and ensure responsive mobile layout.",
                    "Prepare a PDF or PPT with app screenshots, folder structure, and code explanation, then upload it to unlock Level 2.",
                ],
                deliverables: [
                    "Working Task Manager app with Add, Edit, Delete features",
                    "PDF or PPT with desktop + mobile screenshots & feature summary",
                ],
            }),
        },
        {
            level: 2,
            levelLabel: "Level 2: Intermediate",
            title: "Level 2: Add MongoDB Persistence & JWT Authentication",
            priority: "MEDIUM",
            description: buildLevelDescription({
                objective:
                    "Connect your Task Manager to a real MongoDB database using Node/Express (or Next.js API) and secure it with user signup, bcrypt password hashing, and JWT login.",
                steps: [
                    "Set up MongoDB (Atlas or local) and define User and Task Mongoose/Prisma schemas.",
                    "Build Signup & Login API endpoints hashing passwords with bcrypt and returning signed JWT tokens.",
                    "Protect all task CRUD routes so only logged-in users can access and modify their own tasks.",
                    "Build Login / Register UI pages and handle invalid-password error messages cleanly.",
                    "Upload a PDF or PPT showing MongoDB collections, API test screenshots, and login flow to unlock Level 3.",
                ],
                deliverables: [
                    "MongoDB-backed Task Manager with working JWT login/signup",
                    "PDF or PPT with DB schema, Postman tests, and UI screenshots",
                ],
            }),
        },
        {
            level: 3,
            levelLabel: "Level 3: Slightly Advanced",
            title: "Level 3: Add Admin & User Roles, Search & Pagination",
            priority: "HIGH",
            description: buildLevelDescription({
                objective:
                    "Upgrade your Task Manager into a multi-role production web app with ADMIN vs USER permissions, server-side search, status filters, and pagination.",
                steps: [
                    "Add a role field (USER / ADMIN) to users and enforce strict role-based authorization on backend APIs.",
                    "Allow ADMIN to view/manage all users' tasks; restrict USER to their own tasks only.",
                    "Implement real-time debounced search, status/priority filter controls, and paginated list endpoints.",
                    "Test unauthorized access (USER attempting admin route -> 403 Forbidden).",
                    "Upload a PDF or PPT proving RBAC, search, and pagination working to unlock the Final Output.",
                ],
                deliverables: [
                    "Role-based (ADMIN/USER) Task Manager with search & pagination",
                    "PDF or PPT documenting RBAC tests and API endpoints",
                ],
            }),
        },
        {
            level: 4,
            levelLabel: "Final Output",
            title: "Final Output: GitHub Repository & Live Deployed Link",
            priority: "HIGH",
            description: buildLevelDescription({
                objective:
                    "Publish your complete MERN Task Manager on GitHub with clean documentation and deploy it live so anyone can test it in a browser.",
                steps: [
                    "Clean up unused files, ensure .env secrets are gitignored, and add .env.example.",
                    "Write a clear README.md with features, tech stack, setup steps, and test credentials.",
                    "Deploy frontend & backend (e.g., Vercel / Render / Railway) with production MongoDB.",
                    "Verify login, CRUD, search, pagination, and mobile view on the live URL.",
                    "Upload a final PDF or PPT containing your GitHub link, live URL, and project walkthrough.",
                ],
                deliverables: [
                    "Public GitHub repository link + clean README.md",
                    "Live working deployment URL inside submitted PDF or PPT",
                ],
            }),
        },
    ],

    CYBER_CLOUD: [
        {
            level: 1,
            levelLabel: "Level 1: Basic",
            title: "Level 1: Lab VM Nmap Port Scan & Static Site with Billing Alert",
            priority: "MEDIUM",
            description: buildLevelDescription({
                objective:
                    "Build practical Cyber Security + Cloud fundamentals: scan your own authorized lab VM with Nmap to discover open ports, and host a static website with a cloud billing alert configured.",
                steps: [
                    "CYBER: Start your own local lab VM (never scan external targets without permission) and run Nmap to list open TCP ports.",
                    "CYBER: Record every open port number, protocol, and what service it belongs to.",
                    "CLOUD: Host a simple static HTML website (e.g., AWS S3 / Cloudflare Pages / GitHub Pages / Azure Static Web Apps).",
                    "CLOUD: Configure a billing budget alert (e.g., $1 / Rs.100 threshold) so you never get unexpected charges.",
                    "Combine screenshots of your Nmap scan, live static site URL, and billing alert inside a PDF or PPT and upload to unlock Level 2.",
                ],
                commands: [
                    {
                        title: "Nmap: Basic Open Port Scan on Your Own Lab VM",
                        code: "nmap -Pn <LAB_VM_IP>",
                        explanation: "-Pn treats the lab VM as online (skips ping block) and lists all open TCP ports found among the top 1,000 common ports.",
                    },
                    {
                        title: "Check Local Listening Ports Directly Inside the VM",
                        code: "ss -tulnp",
                        explanation: "-t = TCP, -u = UDP, -l = listening, -n = numeric ports, -p = shows the exact process/service owning each open port.",
                    },
                ],
                deliverables: [
                    "Nmap open-ports scan screenshot from your lab VM",
                    "Static website URL + billing alert screenshot in PDF or PPT",
                ],
            }),
        },
        {
            level: 2,
            levelLabel: "Level 2: Intermediate",
            title: "Level 2: Vulnerability Check & Deploy App on VM with Database",
            priority: "MEDIUM",
            description: buildLevelDescription({
                objective:
                    "Deepen both tracks: identify exact service versions & known vulnerabilities on your lab VM, and deploy a working web app connected to a database on a cloud/lab VM.",
                steps: [
                    "CYBER: Run Nmap service-version detection (-sV) and default scripts (-sC) on your lab VM.",
                    "CYBER: Research every discovered version against CVE databases (e.g., NVD) and list risks with severity ratings.",
                    "CLOUD: Provision a Linux VM, install runtime + database (PostgreSQL/MongoDB/MySQL), and deploy a sample web app.",
                    "Verify the app connects securely to the database and document every setup command.",
                    "Upload a PDF or PPT with your vulnerability table + live VM app screenshots to unlock Level 3.",
                ],
                commands: [
                    {
                        title: "Nmap: Service Version Detection & Safe Scripts",
                        code: "nmap -sV -sC -p- <LAB_VM_IP> -oN scan_before.txt",
                        explanation: "-sV detects exact service versions, -sC runs safe default NSE scripts, -p- checks all 65,535 ports, and -oN saves the baseline report to scan_before.txt for Level 3 comparison.",
                    },
                    {
                        title: "Check Running App & Database Services on VM",
                        code: "systemctl status nginx postgresql\nss -tulnp | grep -E '80|443|5432'",
                        explanation: "Verifies web server and database services are active and confirms database port 5432 is bound safely (ideally 127.0.0.1 only).",
                    },
                ],
                deliverables: [
                    "Baseline Nmap report (scan_before.txt) + CVE severity table",
                    "App + DB running on VM proof in uploaded PDF or PPT",
                ],
            }),
        },
        {
            level: 3,
            levelLabel: "Level 3: Slightly Advanced",
            title: "Level 3: Remediate & Re-Scan + Docker & GitHub Actions Auto-Deploy",
            priority: "HIGH",
            description: buildLevelDescription({
                objective:
                    "Fix the vulnerabilities discovered in Level 2 (close unused ports, update services, add firewall rules) and automate app deployment using Docker and GitHub Actions.",
                steps: [
                    "CYBER: Stop/disable unnecessary services, upgrade outdated packages, and enable strict UFW/firewall rules allowing only required ports.",
                    "CYBER: Re-run your Nmap scan saving output to scan_after.txt and compare before vs after.",
                    "CLOUD: Write a Dockerfile (non-root user, slim image) and docker-compose.yml for your app.",
                    "CLOUD: Create a GitHub Actions workflow (.github/workflows/deploy.yml) that builds and auto-deploys on every push to main.",
                    "Upload a PDF or PPT showing before/after Nmap diff + Dockerfile + passing GitHub Actions run to unlock Final Output.",
                ],
                commands: [
                    {
                        title: "Ubuntu Hardening: Update Packages & Enable UFW Firewall",
                        code: "sudo apt update && sudo apt upgrade -y\nsudo ufw default deny incoming\nsudo ufw allow 22/tcp\nsudo ufw allow 80/tcp\nsudo ufw allow 443/tcp\nsudo ufw enable && sudo ufw status verbose",
                        explanation: "Patches known CVEs via package updates, blocks all incoming traffic by default, and allows strictly SSH (22), HTTP (80), and HTTPS (443).",
                    },
                    {
                        title: "Re-Scan Lab VM & Compare Against Baseline",
                        code: "nmap -sV -sC -p- <LAB_VM_IP> -oN scan_after.txt\ndiff -u scan_before.txt scan_after.txt",
                        explanation: "Runs the exact same scan after hardening and prints a clear diff proving closed ports and updated versions.",
                    },
                    {
                        title: "Docker Build & Trivy Security Scan",
                        code: "docker build -t my-app:latest .\ntrivy image --severity HIGH,CRITICAL my-app:latest",
                        explanation: "Builds the container image and scans it for HIGH/CRITICAL known vulnerabilities before deploying automatically.",
                    },
                ],
                deliverables: [
                    "scan_after.txt + before/after remediation diff",
                    "Dockerfile + passing GitHub Actions workflow proof in PDF/PPT",
                ],
            }),
        },
        {
            level: 4,
            levelLabel: "Final Output",
            title: "Final Output: Before-and-After Report, Live URL & Setup Document",
            priority: "HIGH",
            description: buildLevelDescription({
                objective:
                    "Deliver a professional final Cyber Security & Cloud package combining your Before-and-After Security Report with your Live URL and complete Setup Document.",
                steps: [
                    "Compile Level 2 (before) vs Level 3 (after) findings, closed ports, patched services, and firewall rules.",
                    "Document your Docker + GitHub Actions CI/CD architecture, environment variables (no secrets!), and recovery steps.",
                    "Verify the live URL is accessible over HTTPS and review logs once more.",
                    "Upload the final polished PDF or PPT presentation containing both the report and live URL.",
                ],
                deliverables: [
                    "Before-and-After Security Audit Report (PDF or PPT)",
                    "Live URL + Setup & CI/CD Documentation",
                ],
            }),
        },
    ],

    AIML_PYTHON: [
        {
            level: 1,
            levelLabel: "Level 1: Basic",
            title: "Level 1: Clean a Dataset & Create Analytical Charts (Practicals 1-5)",
            priority: "MEDIUM",
            description: buildLevelDescription({
                objective:
                    "Complete 5 hands-on Python practicals: set up your environment, inspect a raw CSV dataset, clean duplicates/nulls/outliers using Pandas & NumPy, and build 4 clear Matplotlib/Seaborn charts.",
                steps: [
                    "Practical 1: Create a virtual environment, install pandas, numpy, matplotlib, seaborn, and inspect dataset shape, dtypes & sample rows.",
                    "Practical 2: Remove duplicate rows and convert messy date/numeric strings into proper datetime and float types.",
                    "Practical 3: Audit missing values and fill numeric nulls with median and categorical nulls with mode.",
                    "Practical 4: Detect and cap extreme outliers using the IQR (Interquartile Range) formula.",
                    "Practical 5: Generate 4 labeled analytical charts (Histogram, Category Bar, Monthly Trend, Correlation Heatmap) and save PNGs.",
                    "Compile code snippets, terminal outputs, charts, and 5 key insights into a PDF or PPT and upload to unlock Level 2.",
                ],
                commands: [
                    {
                        title: "Practical 1: Setup Virtual Env & Load CSV Dataset",
                        code: "python -m venv venv\n# Windows: venv\\Scripts\\activate  |  Mac/Linux: source venv/bin/activate\npip install pandas numpy matplotlib seaborn scikit-learn\n\nimport pandas as pd\ndf = pd.read_csv('data/raw_sales.csv')\nprint('Shape:', df.shape)\nprint(df.info())\nprint(df.head())",
                        explanation: "Creates an isolated Python environment, installs core data science packages, loads the CSV into a DataFrame, and prints row/column counts, column data types, and the first 5 rows.",
                    },
                    {
                        title: "Practical 2: Remove Duplicates & Fix Data Types",
                        code: "before = len(df)\ndf = df.drop_duplicates()\nprint('Duplicates removed:', before - len(df))\n\ndf['order_date'] = pd.to_datetime(df['order_date'], errors='coerce')\ndf['amount'] = pd.to_numeric(df['amount'], errors='coerce')",
                        explanation: "drop_duplicates() removes exact duplicate records. pd.to_datetime and pd.to_numeric safely convert string dates/prices into real date and numeric columns, turning corrupted text into NaN instead of crashing.",
                    },
                    {
                        title: "Practical 3: Audit & Impute Missing (Null) Values",
                        code: "print('Missing values per column:\\n', df.isna().sum())\n\nnum_cols = df.select_dtypes(include='number').columns\nfor col in num_cols:\n    df[col] = df[col].fillna(df[col].median())\n\ncat_cols = df.select_dtypes(include='object').columns\nfor col in cat_cols:\n    df[col] = df[col].fillna(df[col].mode()[0])",
                        explanation: "Counts missing values per column. Numeric columns are filled with the median (resistant to outliers), and text/category columns are filled with the most frequent value (mode).",
                    },
                    {
                        title: "Practical 4: Detect & Cap Outliers Using IQR Method",
                        code: "Q1 = df['amount'].quantile(0.25)\nQ3 = df['amount'].quantile(0.75)\nIQR = Q3 - Q1\nlower, upper = Q1 - 1.5 * IQR, Q3 + 1.5 * IQR\n\ndf['amount_clean'] = df['amount'].clip(lower=lower, upper=upper)\ndf.to_csv('data/cleaned_sales.csv', index=False)",
                        explanation: "Computes 25th (Q1) and 75th (Q3) percentiles, flags values outside 1.5 * IQR, and clips extreme spikes cleanly before saving cleaned_sales.csv.",
                    },
                    {
                        title: "Practical 5: Create 4 Analytical Charts (Matplotlib & Seaborn)",
                        code: "import matplotlib.pyplot as plt\nimport seaborn as sns\n\nsns.set_theme(style='whitegrid')\nfig, axes = plt.subplots(2, 2, figsize=(12, 8))\nsns.histplot(df['amount_clean'], kde=True, ax=axes[0, 0]).set(title='Order Amount Distribution')\ndf.groupby('category')['amount_clean'].sum().plot(kind='bar', ax=axes[0, 1], title='Revenue by Category')\ndf.set_index('order_date').resample('M')['amount_clean'].sum().plot(ax=axes[1, 0], title='Monthly Trend')\nsns.heatmap(df.select_dtypes('number').corr(), annot=True, cmap='coolwarm', ax=axes[1, 1])\nplt.tight_layout()\nplt.savefig('reports/eda_charts.png', dpi=150)",
                        explanation: "Builds a 2x2 figure containing distribution histogram, category bar comparison, monthly time trend, and numeric correlation heatmap, then exports high-res PNG for your PDF/PPT report.",
                    },
                ],
                deliverables: [
                    "Cleaned dataset (cleaned_sales.csv) + Jupyter notebook (.ipynb)",
                    "PDF or PPT showing Practicals 1-5 code, 4 labeled charts & insights",
                ],
            }),
        },
        {
            level: 2,
            levelLabel: "Level 2: Intermediate",
            title: "Level 2: Train ML Model & Evaluate Metrics (Practicals 6-9)",
            priority: "MEDIUM",
            description: buildLevelDescription({
                objective:
                    "Complete 4 intermediate Scikit-Learn practicals: prevent data leakage with train_test_split, build a ColumnTransformer Pipeline, train Linear Regression & Decision Tree models, and visualize errors.",
                steps: [
                    "Practical 6: Separate features (X) and target (y) and perform a reproducible train_test_split.",
                    "Practical 7: Build a ColumnTransformer + Pipeline scaling numbers and one-hot encoding categories.",
                    "Practical 8: Train LinearRegression and DecisionTreeRegressor and print MAE, RMSE, and R2 score.",
                    "Practical 9: Plot Actual vs Predicted scatter chart and residual error distribution.",
                    "Upload a PDF or PPT with training code, metrics table, and error plots to unlock Level 3.",
                ],
                commands: [
                    {
                        title: "Practical 6: Reproducible Train / Test Split (No Data Leakage)",
                        code: "from sklearn.model_selection import train_test_split\n\nX = df.drop(columns=['amount_clean'])\ny = df['amount_clean']\nX_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)",
                        explanation: "Holds out 20% unseen test data BEFORE any scaling or encoding so test metrics reflect real-world generalization honestly.",
                    },
                    {
                        title: "Practical 7: Preprocessing Pipeline (Scaler + OneHotEncoder)",
                        code: "from sklearn.compose import ColumnTransformer\nfrom sklearn.preprocessing import StandardScaler, OneHotEncoder\nfrom sklearn.pipeline import Pipeline\n\nnum_features = X.select_dtypes(include='number').columns.tolist()\ncat_features = X.select_dtypes(include='object').columns.tolist()\n\npreprocessor = ColumnTransformer([\n    ('num', StandardScaler(), num_features),\n    ('cat', OneHotEncoder(handle_unknown='ignore'), cat_features)\n])",
                        explanation: "StandardScaler normalizes numeric scales and OneHotEncoder safely turns text categories into binary columns while ignoring unseen categories at inference time.",
                    },
                    {
                        title: "Practical 8: Train Linear Regression & Decision Tree + Evaluate",
                        code: "from sklearn.linear_model import LinearRegression\nfrom sklearn.tree import DecisionTreeRegressor\nfrom sklearn.metrics import mean_absolute_error, root_mean_squared_error, r2_score\n\nfor name, model in [('Linear', LinearRegression()), ('Tree', DecisionTreeRegressor(max_depth=6, random_state=42))]:\n    pipe = Pipeline([('prep', preprocessor), ('model', model)])\n    pipe.fit(X_train, y_train)\n    preds = pipe.predict(X_test)\n    print(name, 'MAE:', round(mean_absolute_error(y_test, preds), 2), 'RMSE:', round(root_mean_squared_error(y_test, preds), 2), 'R2:', round(r2_score(y_test, preds), 3))",
                        explanation: "Trains both models cleanly inside the same preprocessing pipeline and compares MAE (average error), RMSE (penalizes big errors), and R2 (variance explained).",
                    },
                    {
                        title: "Practical 9: Plot Actual vs Predicted & Residual Errors",
                        code: "residuals = y_test - preds\nplt.figure(figsize=(6, 4))\nplt.scatter(y_test, preds, alpha=0.6)\nplt.plot([y_test.min(), y_test.max()], [y_test.min(), y_test.max()], 'r--')\nplt.xlabel('Actual Values')\nplt.ylabel('Predicted Values')\nplt.title('Actual vs Predicted')\nplt.savefig('reports/actual_vs_pred.png', dpi=150)",
                        explanation: "Points closer to the red dashed diagonal line indicate accurate predictions. Large vertical gaps reveal outliers or missing features.",
                    },
                ],
                deliverables: [
                    "Working training notebook with Pipeline",
                    "PDF or PPT containing Practicals 6-9 metrics & error plots",
                ],
            }),
        },
        {
            level: 3,
            levelLabel: "Level 3: Slightly Advanced",
            title: "Level 3: Compare 3 Models, Tune & Streamlit App (Practicals 10-13)",
            priority: "HIGH",
            description: buildLevelDescription({
                objective:
                    "Complete 4 practicals: benchmark 3 models using 5-fold cross-validation, tune the best model with GridSearchCV, save it using joblib, and deploy an interactive Streamlit web app.",
                steps: [
                    "Practical 10: Compare 3 models (Linear/Ridge, Decision Tree, Random Forest) via 5-fold cross_val_score.",
                    "Practical 11: Tune hyperparameters of the winning model using GridSearchCV.",
                    "Practical 12: Save the tuned pipeline to models/best_model.joblib and test reloading it.",
                    "Practical 13: Create app.py using Streamlit and launch the live prediction UI locally.",
                    "Upload a PDF or PPT showing comparison table, best params, and Streamlit UI screenshots to unlock Final Output.",
                ],
                commands: [
                    {
                        title: "Practical 10: 5-Fold Cross-Validation Across 3 Models",
                        code: "from sklearn.model_selection import cross_val_score\nfrom sklearn.linear_model import Ridge\nfrom sklearn.ensemble import RandomForestRegressor\n\nmodels = {\n    'Ridge': Ridge(),\n    'DecisionTree': DecisionTreeRegressor(max_depth=6, random_state=42),\n    'RandomForest': RandomForestRegressor(n_estimators=100, random_state=42)\n}\nfor name, m in models.items():\n    scores = cross_val_score(Pipeline([('prep', preprocessor), ('m', m)]), X_train, y_train, cv=5, scoring='r2')\n    print(f'{name}: Mean R2 = {scores.mean():.3f} (+/- {scores.std():.3f})')",
                        explanation: "Evaluates each model across 5 different train/validation folds to pick the most consistent performer rather than relying on one lucky split.",
                    },
                    {
                        title: "Practical 11: Hyperparameter Tuning with GridSearchCV",
                        code: "from sklearn.model_selection import GridSearchCV\n\nrf_pipe = Pipeline([('prep', preprocessor), ('m', RandomForestRegressor(random_state=42))])\nparam_grid = {'m__n_estimators': [100, 200], 'm__max_depth': [6, 10, None]}\ngrid = GridSearchCV(rf_pipe, param_grid, cv=5, scoring='r2', n_jobs=-1)\ngrid.fit(X_train, y_train)\nprint('Best Params:', grid.best_params_, 'Best CV R2:', round(grid.best_score_, 3))",
                        explanation: "Automatically tests every combination of n_estimators and max_depth with 5-fold CV and keeps the highest-scoring pipeline in grid.best_estimator_.",
                    },
                    {
                        title: "Practical 12: Save & Reload Tuned Model with Joblib",
                        code: "import joblib, os\nos.makedirs('models', exist_ok=True)\njoblib.dump(grid.best_estimator_, 'models/best_model.joblib')\n\nloaded_model = joblib.load('models/best_model.joblib')\nprint('Sample Prediction:', loaded_model.predict(X_test.iloc[:3]))",
                        explanation: "Serializes BOTH preprocessing and the trained model together into best_model.joblib so your Streamlit app never needs to retrain on startup.",
                    },
                    {
                        title: "Practical 13: Build & Run Interactive Streamlit Prediction App",
                        code: "# Save as app.py, then run: pip install streamlit && streamlit run app.py\nimport streamlit as st, pandas as pd, joblib\n\nst.title('TejasKP AI Prediction App')\nmodel = joblib.load('models/best_model.joblib')\ncategory = st.selectbox('Category', ['Electronics', 'Clothing', 'Home'])\nqty = st.number_input('Quantity', min_value=1, value=2)\nif st.button('Predict'):\n    sample = pd.DataFrame([{'category': category, 'qty': qty}])\n    st.success(f'Predicted Value: {model.predict(sample)[0]:.2f}')",
                        explanation: "Creates a clean browser UI where anyone can enter values and get instant predictions powered by your saved best_model.joblib.",
                    },
                ],
                deliverables: [
                    "3-model comparison + tuned models/best_model.joblib",
                    "Working Streamlit app (app.py) screenshots in PDF or PPT",
                ],
            }),
        },
        {
            level: 4,
            levelLabel: "Final Output",
            title: "Level 4: Final Inference Pipeline & Portfolio Demo (Practicals 14-15)",
            priority: "HIGH",
            description: buildLevelDescription({
                objective:
                    "Complete the final 2 practicals: build a clean batch inference script with requirements.txt and produce a side-by-side accuracy/error comparison summary for final demo.",
                steps: [
                    "Practical 14: Write predict_batch.py to score a fresh CSV file using best_model.joblib and export predictions.csv + pip freeze > requirements.txt.",
                    "Practical 15: Export a side-by-side model comparison bar chart (Baseline vs Tuned Winner) and compile your final notebook + demo presentation.",
                    "Upload your final PDF or PPT report here.",
                ],
                commands: [
                    {
                        title: "Practical 14: Batch Inference Script & Requirements Freeze",
                        code: "# predict_batch.py\nimport joblib, pandas as pd\nmodel = joblib.load('models/best_model.joblib')\nnew_data = pd.read_csv('data/new_orders.csv')\nnew_data['predicted_value'] = model.predict(new_data)\nnew_data.to_csv('reports/predictions.csv', index=False)\n\n# Terminal:\npip freeze > requirements.txt",
                        explanation: "Scores an entire unseen CSV file automatically using the saved pipeline and saves exact package versions into requirements.txt for reproducibility.",
                    },
                    {
                        title: "Practical 15: Final Model Accuracy / R2 Comparison Chart",
                        code: "results = pd.DataFrame([\n    {'Model': 'Ridge Baseline', 'R2': 0.71},\n    {'Model': 'Decision Tree', 'R2': 0.78},\n    {'Model': 'Tuned Random Forest', 'R2': 0.87},\n])\nresults.plot(x='Model', y='R2', kind='bar', legend=False, title='Final Model Comparison')\nplt.tight_layout()\nplt.savefig('reports/final_comparison.png', dpi=150)",
                        explanation: "Generates a clean side-by-side comparison visual proving how tuning improved performance over the baseline model for your final demo deck.",
                    },
                ],
                deliverables: [
                    "Reproducible Jupyter notebook + predict_batch.py + requirements.txt",
                    "Final Accuracy/Error Comparison & Demo Report (PDF or PPT)",
                ],
            }),
        },
    ],
};

function parseLevelFromProjectName(projectName?: string | null): number {
    if (!projectName) return 0;
    const m = projectName.match(/Level\s*(\d+)/i);
    if (m) return Number(m[1]);
    if (/Final Output/i.test(projectName)) return 4;
    return 0;
}

export interface InternUserLite {
    id: string;
    name: string | null;
    email: string | null;
    role: string;
    status: string;
    department: string | null;
    course: string | null;
    joiningDate: string | null;
    createdAt: Date;
}

/**
 * Assigns Level 1 ONLY if the intern has NO tasks yet (First Day onboarding).
 * Automatically attaches Admin's uploaded First Day starter PDFs (Slot 1 & Slot 2) for their domain.
 * Does NOT assign a new task automatically on subsequent days — next levels unlock ONLY upon completion + PDF/PPT proof.
 */
export async function ensureFirstTaskForIntern(user: InternUserLite) {
    if (user.role !== "STUDENT" || user.status === "BLOCKED" || user.status === "PENDING") {
        return { assigned: false, reason: "Not an active intern" };
    }

    const domainKey = matchDomainKey(user.department, user.course);
    const domainLabel = getDomainLabel(domainKey);
    const track = SEQUENTIAL_TRACKS[domainKey];

    const existingCount = await prisma.task.count({
        where: { assignedToId: user.id },
    });

    if (existingCount > 0) {
        // Refresh active task description ONLY if it is missing practical command/code cards
        if (domainKey === "AIML_PYTHON") {
            const activeTask = await prisma.task.findFirst({
                where: { assignedToId: user.id, status: { not: "DONE" } },
                select: { id: true, title: true, projectName: true, description: true },
            });
            if (activeTask && activeTask.description && !activeTask.description.includes("COMMANDS / QUERIES REFERENCE")) {
                const lvl = parseLevelFromProjectName(activeTask.projectName) || parseLevelFromProjectName(activeTask.title) || 1;
                const updatedSpec = track.find((t) => t.level === lvl);
                if (updatedSpec) {
                    await prisma.task.update({
                        where: { id: activeTask.id },
                        data: { title: updatedSpec.title, description: updatedSpec.description },
                    });
                }
            }
        }
        return { assigned: false, reason: "Intern already has assigned task(s)" };
    }

    const level1 = track[0];
    if (!level1) return { assigned: false, reason: "Empty track" };

    const firstDayPdfs = await getFirstDayPdfs(domainKey);
    const todayStr = getISTDateString();

    const created = await prisma.task.create({
        data: {
            title: level1.title,
            description: level1.description,
            projectName: `Track - ${level1.levelLabel} - ${domainLabel}`,
            priority: level1.priority,
            deadline: todayStr,
            assignedToId: user.id,
            status: "TODO",
            attachments:
                firstDayPdfs.length > 0
                    ? {
                          create: firstDayPdfs.map((p) => ({
                              fileName: p.fileName,
                              fileUrl: p.fileData,
                              fileType: "first_day_pdf",
                          })),
                      }
                    : undefined,
            history: {
                create: {
                    change: `Assigned ${level1.levelLabel} (${domainLabel}) with ${firstDayPdfs.length} First Day PDF(s)`,
                    updatedBy: "Track Onboarding System",
                },
            },
        },
    });

    try {
        await prisma.notification.create({
            data: {
                userId: user.id,
                title: `First Day Task Assigned (${domainLabel})`,
                message: `${level1.title} — Start your task and upload PDF/PPT proof when finished to unlock Level 2.`,
            },
        });
    } catch (e) {
        console.warn("Notification skipped:", e);
    }

    return { assigned: true, task: created, level: 1, domain: domainLabel };
}

/**
 * Called ONLY after an intern marks their current task DONE WITH an uploaded PDF/PPT proof.
 * Automatically unlocks and assigns the next level (Level 1 -> 2 -> 3 -> 4).
 */
export async function unlockNextSequentialTask(user: InternUserLite, completedTask: { id: string; projectName?: string | null; title?: string | null }) {
    if (user.role !== "STUDENT") return { unlocked: false };

    // Determine which level was just completed
    const domainKey = matchDomainKey(user.department, user.course);
    const domainLabel = getDomainLabel(domainKey);
    const track = SEQUENTIAL_TRACKS[domainKey];

    const completedLevel = parseLevelFromProjectName(completedTask.projectName) || parseLevelFromProjectName(completedTask.title);
    const nextLevelNum = completedLevel > 0 ? completedLevel + 1 : 0;

    if (nextLevelNum <= 1 || nextLevelNum > track.length) {
        if (completedLevel >= track.length) {
            try {
                await prisma.notification.create({
                    data: {
                        userId: user.id,
                        title: `Track Completed! (${domainLabel})`,
                        message: `Congratulations! You have completed all ${track.length} levels of the ${domainLabel} track.`,
                    },
                });
            } catch {}
        }
        return { unlocked: false, trackCompleted: completedLevel >= track.length };
    }

    // Ensure intern doesn't already have another active (non-DONE) task
    const existingActive = await prisma.task.findFirst({
        where: {
            assignedToId: user.id,
            status: { not: "DONE" },
            id: { not: completedTask.id },
        },
        select: { id: true, title: true },
    });

    if (existingActive) {
        return { unlocked: false, reason: "Another active task already exists" };
    }

    // Avoid duplicating the same next level
    const nextSpec = track.find((t) => t.level === nextLevelNum);
    if (!nextSpec) return { unlocked: false };

    const alreadyHasNext = await prisma.task.findFirst({
        where: {
            assignedToId: user.id,
            title: nextSpec.title,
        },
        select: { id: true },
    });
    if (alreadyHasNext) {
        return { unlocked: false, reason: "Next level already assigned" };
    }

    const todayStr = getISTDateString();
    const created = await prisma.task.create({
        data: {
            title: nextSpec.title,
            description: nextSpec.description,
            projectName: `Track - ${nextSpec.levelLabel} - ${domainLabel}`,
            priority: nextSpec.priority,
            deadline: todayStr,
            assignedToId: user.id,
            status: "TODO",
            history: {
                create: {
                    change: `Unlocked ${nextSpec.levelLabel} (${domainLabel}) after completing Level ${completedLevel}`,
                    updatedBy: "Track Progression System",
                },
            },
        },
    });

    try {
        await prisma.notification.create({
            data: {
                userId: user.id,
                title: `New Task Unlocked: ${nextSpec.levelLabel}`,
                message: `${nextSpec.title} is now ready in your portal.`,
            },
        });
    } catch {}

    return { unlocked: true, nextTask: created, level: nextLevelNum };
}
