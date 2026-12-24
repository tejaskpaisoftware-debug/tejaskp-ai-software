export interface CyberTerminalSample {
    windowTitle: string;
    command: string;
    outputLines: { text: string; tone?: "normal" | "green" | "yellow" | "red" | "cyan" | "muted" }[];
}

export interface CyberPracticalModule {
    stepNumber: number;
    title: string;
    goal: string;
    command: string;
    terminal: CyberTerminalSample;
    explanation: string[];
    verifyTip: string;
}

export interface CyberLevelManual {
    level: 1 | 2 | 3 | 4;
    badge: string;
    title: string;
    subtitle: string;
    objective: string;
    safetyRule: string;
    toolsRequired: string[];
    topologyBoxes: { title: string; subtitle: string; color: "blue" | "amber" | "emerald" }[];
    modules: CyberPracticalModule[];
    troubleshooting: { issue: string; fix: string }[];
    deliverables: string[];
}

export const CYBER_LAB_MANUALS: Record<1 | 2 | 3 | 4, CyberLevelManual> = {
    1: {
        level: 1,
        badge: "LEVEL 1: BASIC  |  CYBER SECURITY & CLOUD",
        title: "Lab VM Nmap Port Scan & Static Site with Billing Alert",
        subtitle: "Complete 6-Page Practical Lab Manual with Terminal Outputs & Explanations",
        objective:
            "Perform an authorized Nmap TCP port discovery scan on your own local lab VM, inspect listening services directly inside Linux/Windows, and host a static website on Cloud with an active billing budget alert.",
        safetyRule:
            "ETHICAL RULE: Only scan 127.0.0.1 or your own private lab VM IP (e.g. 192.168.56.101). Never scan external domains or third-party IPs without written authorization.",
        toolsRequired: [
            "VirtualBox / VMware / WSL2 Ubuntu Lab VM",
            "Nmap 7.9+ installed on host or Kali VM",
            "ss / netstat / iproute2 utilities",
            "GitHub / Cloudflare Pages / AWS S3 Free Tier",
        ],
        topologyBoxes: [
            { title: "Intern Host / Kali VM", subtitle: "Nmap Scanner (192.168.56.1)", color: "blue" },
            { title: "Host-Only Bridge", subtitle: "Local Lab Subnet (/24)", color: "amber" },
            { title: "Target Lab VM", subtitle: "SSH :22 | HTTP :80 | MySQL :3306", color: "emerald" },
        ],
        modules: [
            {
                stepNumber: 1,
                title: "Verify Lab VM IP & Host-Only Subnet",
                goal: "Find your VM IPv4 address and confirm it sits inside your isolated lab subnet before scanning.",
                command: "ip -4 addr show | grep inet\nip route show",
                terminal: {
                    windowTitle: "intern@ubuntu-lab: ~",
                    command: "ip -4 addr show | grep inet",
                    outputLines: [
                        { text: "inet 127.0.0.1/8 scope host lo", tone: "muted" },
                        { text: "inet 192.168.56.101/24 brd 192.168.56.255 scope global enp0s8", tone: "green" },
                        { text: "default via 10.0.2.2 dev enp0s3 proto dhcp metric 100", tone: "cyan" },
                    ],
                },
                explanation: [
                    "ip -4 addr show: Displays only IPv4 addresses (skips verbose IPv6 entries).",
                    "192.168.56.101/24: Your isolated Host-Only VirtualBox/VMware IP safe for lab scanning.",
                    "ip route show: Confirms default gateway and confirms which network adapter routes lab traffic.",
                ],
                verifyTip: "Ensure you can ping 192.168.56.101 from your host machine before running Nmap.",
            },
            {
                stepNumber: 2,
                title: "Ping Reachability Check (4 Packets)",
                goal: "Confirm low-latency connectivity to your target lab VM.",
                command: "ping -c 4 192.168.56.101",
                terminal: {
                    windowTitle: "intern@kali-host: ~",
                    command: "ping -c 4 192.168.56.101",
                    outputLines: [
                        { text: "PING 192.168.56.101 (192.168.56.101) 56(84) bytes of data.", tone: "cyan" },
                        { text: "64 bytes from 192.168.56.101: icmp_seq=1 ttl=64 time=0.41 ms", tone: "green" },
                        { text: "64 bytes from 192.168.56.101: icmp_seq=2 ttl=64 time=0.38 ms", tone: "green" },
                        { text: "4 packets transmitted, 4 received, 0% packet loss, time 3052ms", tone: "normal" },
                    ],
                },
                explanation: [
                    "-c 4: Sends exactly 4 ICMP Echo packets and stops automatically (unlike Windows infinite ping without -n).",
                    "ttl=64: Typical Linux host Time-To-Live value (Windows defaults to 128).",
                    "0% packet loss: Proves network path between scanner and lab VM is healthy.",
                ],
                verifyTip: "If 100% packet loss appears, check VM Network Adapter mode (Host-Only or Bridged).",
            },
            {
                stepNumber: 3,
                title: "Run Basic Nmap Open Port Discovery Scan",
                goal: "Scan the top 1,000 TCP ports on your lab VM and save the output for your report.",
                command: "nmap -Pn -v 192.168.56.101 -oN level1_nmap.txt",
                terminal: {
                    windowTitle: "intern@kali-host: ~/lab1",
                    command: "nmap -Pn -v 192.168.56.101 -oN level1_nmap.txt",
                    outputLines: [
                        { text: "Starting Nmap 7.94 ( https://nmap.org ) at 11:15 IST", tone: "cyan" },
                        { text: "PORT     STATE SERVICE", tone: "yellow" },
                        { text: "22/tcp   open  ssh", tone: "green" },
                        { text: "80/tcp   open  http", tone: "green" },
                        { text: "3306/tcp open  mysql", tone: "red" },
                        { text: "Nmap done: 1 IP address (1 host up) scanned in 1.42 seconds", tone: "normal" },
                    ],
                },
                explanation: [
                    "-Pn: Skips ICMP ping check (treats VM as online even if ICMP firewall is enabled).",
                    "-v: Verbose output showing live discovery progress and timing.",
                    "-oN level1_nmap.txt: Saves clean plain-text scan output to disk for audit proof.",
                    "3306/tcp open mysql: Red flag! Databases should normally bind to 127.0.0.1, not external interfaces.",
                ],
                verifyTip: "Take a screenshot showing at least 2 open ports and explain why each port is open.",
            },
            {
                stepNumber: 4,
                title: "Inspect Listening Ports & Process Owners Locally",
                goal: "Cross-check Nmap findings from inside the VM to map every open port to its exact daemon.",
                command: "sudo ss -tulnp",
                terminal: {
                    windowTitle: "intern@ubuntu-lab: ~",
                    command: "sudo ss -tulnp",
                    outputLines: [
                        { text: "Netid  State   Local Address:Port   Process", tone: "yellow" },
                        { text: "tcp    LISTEN  0.0.0.0:22           users:((\"sshd\",pid=812,fd=3))", tone: "green" },
                        { text: "tcp    LISTEN  0.0.0.0:80           users:((\"nginx\",pid=1044,fd=6))", tone: "green" },
                        { text: "tcp    LISTEN  0.0.0.0:3306         users:((\"mysqld\",pid=1190,fd=21))", tone: "red" },
                    ],
                },
                explanation: [
                    "-t / -u: Lists TCP and UDP sockets.",
                    "-l: Shows only LISTENing server ports.",
                    "-n: Displays raw numeric ports (22, 80, 3306) instead of resolving names.",
                    "-p: Prints the exact Process name & PID (requires sudo for system daemons).",
                ],
                verifyTip: "0.0.0.0:3306 means MySQL accepts remote connections; 127.0.0.1:3306 restricts it locally.",
            },
            {
                stepNumber: 5,
                title: "Fast Full-Port Sweep (All 65,535 TCP Ports)",
                goal: "Ensure no hidden high-numbered backdoor or dev server port (e.g. 8080, 27017) was missed.",
                command: "nmap -Pn -p- --min-rate 1000 192.168.56.101",
                terminal: {
                    windowTitle: "intern@kali-host: ~/lab1",
                    command: "nmap -Pn -p- --min-rate 1000 192.168.56.101",
                    outputLines: [
                        { text: "Nmap scan report for 192.168.56.101", tone: "cyan" },
                        { text: "Not shown: 65531 closed tcp ports (conn-refused)", tone: "muted" },
                        { text: "22/tcp    open  ssh", tone: "green" },
                        { text: "80/tcp    open  http", tone: "green" },
                        { text: "3306/tcp  open  mysql", tone: "red" },
                        { text: "8080/tcp  open  http-proxy", tone: "yellow" },
                    ],
                },
                explanation: [
                    "-p-: Scans all ports from 1 to 65535 (default Nmap only scans top 1,000).",
                    "--min-rate 1000: Sends at least 1,000 packets/sec inside your fast local lab so 65k ports finish in seconds.",
                ],
                verifyTip: "Never use high --min-rate on production WAN networks; reserve it strictly for local lab VMs.",
            },
            {
                stepNumber: 6,
                title: "Verify Cloud Static Website Deployment & Headers",
                goal: "Confirm your hosted Cloud static site returns HTTPS 200 OK cleanly after deploying.",
                command: "curl -sI https://your-static-site.pages.dev | head -n 10",
                terminal: {
                    windowTitle: "intern@kali-host: ~/cloud",
                    command: "curl -sI https://tejaskp-static-lab.pages.dev | head -n 8",
                    outputLines: [
                        { text: "HTTP/2 200", tone: "green" },
                        { text: "content-type: text/html; charset=utf-8", tone: "normal" },
                        { text: "cf-cache-status: HIT", tone: "cyan" },
                        { text: "strict-transport-security: max-age=31536000", tone: "green" },
                    ],
                },
                explanation: [
                    "curl -sI: Silently fetches HTTP response headers only without downloading the full HTML body.",
                    "HTTP/2 200: Confirms your static site is publicly reachable over TLS/HTTPS.",
                ],
                verifyTip: "Pair this output with a screenshot of your Cloud Billing Budget Alert ($1 / Rs.100 threshold).",
            },
        ],
        troubleshooting: [
            { issue: "Nmap shows all 1000 ports filtered", fix: "Temporarily check VM firewall or verify Host-Only adapter IP matches." },
            { issue: "ss -p does not show process names", fix: "Run with sudo (sudo ss -tulnp) so kernel socket PIDs are readable." },
            { issue: "Static site shows 404 after upload", fix: "Confirm index.html is placed at the root of your bucket/repo, not inside a subfolder." },
        ],
        deliverables: [
            "level1_nmap.txt + Nmap open-ports terminal screenshot",
            "ss -tulnp process-to-port mapping table",
            "Live Static Website URL + Cloud Billing Budget Alert screenshot in PDF/PPT",
        ],
    },

    2: {
        level: 2,
        badge: "LEVEL 2: INTERMEDIATE  |  CYBER SECURITY & CLOUD",
        title: "Vulnerability Discovery (-sV/-sC) & VM App + DB Deployment",
        subtitle: "Complete 6-Page Practical Lab Manual with Terminal Outputs & Explanations",
        objective:
            "Fingerprint exact service versions and known vulnerabilities on your lab VM using Nmap NSE scripts, and deploy a database-backed web application on a Linux VM with safe local DB binding.",
        safetyRule:
            "ETHICAL RULE: Always save baseline scan_before.txt cleanly on your lab VM so Level 3 remediation diffs remain verifiable.",
        toolsRequired: [
            "Nmap with NSE scripts (/usr/share/nmap/scripts)",
            "Searchsploit / NVD CVE Lookup",
            "Linux VM with Nginx + PostgreSQL / MySQL / MongoDB",
            "curl & systemctl",
        ],
        topologyBoxes: [
            { title: "Nmap -sV -sC", subtitle: "Banner & NSE Fingerprinting", color: "blue" },
            { title: "App Tier (:80 / :3000)", subtitle: "Nginx Reverse Proxy -> App", color: "amber" },
            { title: "DB Tier (127.0.0.1:5432)", subtitle: "PostgreSQL Local-Only Bind", color: "emerald" },
        ],
        modules: [
            {
                stepNumber: 1,
                title: "Nmap Service Version & Default Script Scan",
                goal: "Identify exact software versions (e.g., OpenSSH 8.2p1, Nginx 1.18.0) and save scan_before.txt.",
                command: "nmap -sV -sC -p- 192.168.56.101 -oN scan_before.txt",
                terminal: {
                    windowTitle: "intern@kali-host: ~/lab2",
                    command: "nmap -sV -sC 192.168.56.101 -oN scan_before.txt",
                    outputLines: [
                        { text: "PORT     STATE SERVICE VERSION", tone: "yellow" },
                        { text: "22/tcp   open  ssh     OpenSSH 8.2p1 Ubuntu 4ubuntu0.5", tone: "green" },
                        { text: "80/tcp   open  http    nginx 1.18.0 (Ubuntu)", tone: "cyan" },
                        { text: "|_http-title: Welcome to Lab Portal", tone: "normal" },
                        { text: "3306/tcp open  mysql   MySQL 8.0.28 (unauthorized external bind)", tone: "red" },
                    ],
                },
                explanation: [
                    "-sV: Probes open ports to extract exact software banners and version numbers.",
                    "-sC: Runs Nmap's safe default NSE scripts (HTTP title, SSL cert info, SSH hostkeys).",
                    "-oN scan_before.txt: Saves your baseline scan so you can prove fixes in Level 3.",
                ],
                verifyTip: "Record every software + exact version into a Vulnerability Severity Matrix.",
            },
            {
                stepNumber: 2,
                title: "Run Nmap NSE Vulnerability Detection Scripts",
                goal: "Automatically flag outdated software, weak TLS ciphers, or exposed info endpoints.",
                command: "nmap -sV --script vuln 192.168.56.101",
                terminal: {
                    windowTitle: "intern@kali-host: ~/lab2",
                    command: "nmap -sV --script vuln 192.168.56.101",
                    outputLines: [
                        { text: "PORT   STATE SERVICE VERSION", tone: "yellow" },
                        { text: "80/tcp open  http    nginx 1.18.0", tone: "cyan" },
                        { text: "| http-csrf: Couldn't find any CSRF vulnerabilities.", tone: "muted" },
                        { text: "| http-enum: /admin/ (200 OK) | /backup.zip (200 OK!)", tone: "red" },
                        { text: "|_CVE-2021-23017  7.7  https://vulners.com/cve/CVE-2021-23017", tone: "yellow" },
                    ],
                },
                explanation: [
                    "--script vuln: Executes Nmap's vulnerability category scripts against detected versions.",
                    "http-enum: Alerts if sensitive paths (/admin/, /backup.zip, /.git/) return HTTP 200.",
                    "CVSS Score (7.7): Helps you rank findings as Critical, High, Medium, or Low.",
                ],
                verifyTip: "Never blindly trust scanners; manually verify each flagged CVE applies to your OS package.",
            },
            {
                stepNumber: 3,
                title: "Check Missing HTTP Security Headers",
                goal: "Audit web server response headers for Clickjacking, XSS, and MIME-sniffing gaps.",
                command: "curl -sI http://192.168.56.101 | grep -iE 'server|x-frame|content-security|x-content-type'",
                terminal: {
                    windowTitle: "intern@kali-host: ~/lab2",
                    command: "curl -sI http://192.168.56.101",
                    outputLines: [
                        { text: "HTTP/1.1 200 OK", tone: "green" },
                        { text: "Server: nginx/1.18.0 (Ubuntu)   <-- Leaks OS & version!", tone: "red" },
                        { text: "Content-Type: text/html", tone: "normal" },
                        { text: "# Missing: X-Frame-Options, Content-Security-Policy, X-Content-Type-Options", tone: "yellow" },
                    ],
                },
                explanation: [
                    "Server banner leak helps attackers look up exact Nginx CVEs.",
                    "Missing X-Frame-Options exposes pages to Clickjacking iframes.",
                    "Missing X-Content-Type-Options allows browsers to MIME-sniff uploaded files.",
                ],
                verifyTip: "In Level 3 you will add server_tokens off; and security headers in Nginx.",
            },
            {
                stepNumber: 4,
                title: "Verify App & Database Status on Cloud/Lab VM",
                goal: "Confirm your deployed backend app and PostgreSQL/MySQL database are running as systemd services.",
                command: "sudo systemctl status postgresql nginx --no-pager",
                terminal: {
                    windowTitle: "intern@vm-app: ~",
                    command: "sudo systemctl status postgresql nginx --no-pager",
                    outputLines: [
                        { text: "● postgresql.service - PostgreSQL RDBMS", tone: "green" },
                        { text: "   Active: active (running) since Mon 10:42:11 IST", tone: "green" },
                        { text: "● nginx.service - A high performance web server", tone: "green" },
                        { text: "   Active: active (running) since Mon 10:43:05 IST", tone: "green" },
                    ],
                },
                explanation: [
                    "systemctl status: Shows whether services are active (running) and enabled across reboots.",
                    "--no-pager: Prints output directly to terminal without entering less pager.",
                ],
                verifyTip: "Run 'sudo systemctl enable postgresql nginx' so services auto-start after VM reboot.",
            },
            {
                stepNumber: 5,
                title: "Audit Database Listen Binding & TLS Certs",
                goal: "Confirm database binds to 127.0.0.1 and inspect any TLS certificate expiry.",
                command: "ss -tulnp | grep -E '5432|3306|27017'\nopenssl s_client -connect localhost:443 </dev/null 2>/dev/null | openssl x509 -noout -dates",
                terminal: {
                    windowTitle: "intern@vm-app: ~",
                    command: "ss -tulnp | grep 5432",
                    outputLines: [
                        { text: "tcp   LISTEN  0  128  127.0.0.1:5432  0.0.0.0:*  users:((\"postgres\",pid=921,fd=5))", tone: "green" },
                    ],
                },
                explanation: [
                    "127.0.0.1:5432: Safe loopback binding — only the app on the same VM can query the database.",
                    "openssl x509 -dates: Displays notBefore and notAfter expiry dates to prevent unexpected TLS outages.",
                ],
                verifyTip: "If database shows 0.0.0.0:5432, edit postgresql.conf listen_addresses = 'localhost'.",
            },
        ],
        troubleshooting: [
            { issue: "Nmap vuln script runs slowly", fix: "Target specific open ports first: nmap -sV --script vuln -p 22,80,3306 <IP>." },
            { issue: "App cannot connect to PostgreSQL", fix: "Check pg_hba.conf uses scram-sha-256 or md5 for 127.0.0.1/32 and restart postgresql." },
        ],
        deliverables: [
            "scan_before.txt baseline Nmap output",
            "CVE Severity Matrix table (Critical/High/Medium/Low)",
            "Live VM App + Database systemctl status proof in PDF/PPT",
        ],
    },

    3: {
        level: 3,
        badge: "LEVEL 3: SLIGHTLY ADVANCED  |  CYBER SECURITY & CLOUD",
        title: "Remediate & Re-Scan + Docker & GitHub Actions Auto-Deploy",
        subtitle: "Complete 6-Page Practical Lab Manual with Terminal Outputs & Explanations",
        objective:
            "Close exposed ports, patch outdated packages, enable UFW firewall, prove remediation with scan_after.txt diff, containerize your app as non-root Docker, scan with Trivy, and automate CI/CD via GitHub Actions.",
        safetyRule:
            "LOCKOUT GUARD: Always run 'sudo ufw allow 22/tcp' BEFORE running 'sudo ufw enable', or you will lock yourself out of SSH!",
        toolsRequired: [
            "UFW (Uncomplicated Firewall) & apt package manager",
            "diff / vimdiff for Before-vs-After proof",
            "Docker Engine & Trivy vulnerability scanner",
            "GitHub Actions (.github/workflows/deploy.yml)",
        ],
        topologyBoxes: [
            { title: "GitHub Actions CI/CD", subtitle: "Build -> Trivy Scan -> Push", color: "blue" },
            { title: "UFW Firewall Edge", subtitle: "Allow ONLY 22, 80, 443", color: "amber" },
            { title: "Docker Non-Root App", subtitle: "Alpine Image + Local DB", color: "emerald" },
        ],
        modules: [
            {
                stepNumber: 1,
                title: "Patch OS Packages & Stop Unused Services",
                goal: "Eliminate known CVEs by upgrading packages and disabling unused exposed daemons.",
                command: "sudo apt update && sudo apt upgrade -y\nsudo systemctl disable --now telnet avahi-daemon 2>/dev/null || true",
                terminal: {
                    windowTitle: "intern@ubuntu-lab: ~",
                    command: "sudo apt update && sudo apt upgrade -y",
                    outputLines: [
                        { text: "Hit:1 http://archive.ubuntu.com/ubuntu jammy InRelease", tone: "muted" },
                        { text: "Upgrading: nginx (1.18.0 -> 1.18.0-6ubuntu14.4) openssl libssl3", tone: "green" },
                        { text: "0 upgraded, 14 newly patched, 0 to remove.", tone: "green" },
                    ],
                },
                explanation: [
                    "apt update: Refreshes security repository metadata.",
                    "apt upgrade -y: Installs vendor-backported security patches fixing CVEs without breaking dependencies.",
                    "systemctl disable --now: Stops service immediately AND prevents it from starting after reboot.",
                ],
                verifyTip: "Check if a kernel reboot is needed via 'test -f /var/run/reboot-required && echo REBOOT'.",
            },
            {
                stepNumber: 2,
                title: "Configure Strict UFW Firewall Rules",
                goal: "Deny all unsolicited inbound connections and allow strictly SSH (22), HTTP (80), and HTTPS (443).",
                command: "sudo ufw default deny incoming\nsudo ufw default allow outgoing\nsudo ufw allow 22/tcp\nsudo ufw allow 80/tcp\nsudo ufw allow 443/tcp\nsudo ufw --force enable && sudo ufw status verbose",
                terminal: {
                    windowTitle: "intern@ubuntu-lab: ~",
                    command: "sudo ufw status verbose",
                    outputLines: [
                        { text: "Status: active", tone: "green" },
                        { text: "Default: deny (incoming), allow (outgoing)", tone: "cyan" },
                        { text: "22/tcp   ALLOW IN   Anywhere", tone: "green" },
                        { text: "80/tcp   ALLOW IN   Anywhere", tone: "green" },
                        { text: "443/tcp  ALLOW IN   Anywhere", tone: "green" },
                    ],
                },
                explanation: [
                    "default deny incoming: Drops every port unless explicitly whitelisted (3306, 8080 now blocked!).",
                    "allow 22/tcp BEFORE enable: Guarantees active SSH sessions never disconnect.",
                    "ufw status verbose: Confirms active firewall policy cleanly for audit screenshots.",
                ],
                verifyTip: "For extra security, limit SSH brute-force with: sudo ufw limit 22/tcp.",
            },
            {
                stepNumber: 3,
                title: "Re-Scan VM & Prove Remediation via diff",
                goal: "Run Nmap again and generate a clean diff proving vulnerable ports are now closed.",
                command: "nmap -sV -sC -p- 192.168.56.101 -oN scan_after.txt\ndiff -u scan_before.txt scan_after.txt",
                terminal: {
                    windowTitle: "intern@kali-host: ~/lab3",
                    command: "diff -u scan_before.txt scan_after.txt",
                    outputLines: [
                        { text: "--- scan_before.txt", tone: "red" },
                        { text: "+++ scan_after.txt", tone: "green" },
                        { text: "-3306/tcp open  mysql   MySQL 8.0.28", tone: "red" },
                        { text: "-8080/tcp open  http-proxy", tone: "red" },
                        { text: "+Not shown: 65533 filtered/closed ports", tone: "green" },
                    ],
                },
                explanation: [
                    "diff -u: Unified diff highlights removed risky lines in '-' and clean hardened state in '+'.",
                    "Proves 3306/tcp and 8080/tcp are no longer reachable externally.",
                ],
                verifyTip: "Include this diff output directly inside your Before-and-After report!",
            },
            {
                stepNumber: 4,
                title: "Build Hardened Non-Root Docker Container",
                goal: "Verify your multi-stage Docker image builds cleanly and does NOT run as root (uid=0).",
                command: "docker build -t tejaskp-app:hardened .\ndocker run --rm tejaskp-app:hardened id",
                terminal: {
                    windowTitle: "intern@ubuntu-lab: ~/app",
                    command: "docker run --rm tejaskp-app:hardened id",
                    outputLines: [
                        { text: "uid=1001(nextjs) gid=1001(nodejs) groups=1001(nodejs)", tone: "green" },
                    ],
                },
                explanation: [
                    "uid=1001(nextjs): Proves the container runs under an unprivileged non-root user.",
                    "If an app bug occurs inside the container, attackers cannot trivially modify system binaries.",
                ],
                verifyTip: "Always add .env, .git, and node_modules inside .dockerignore before building.",
            },
            {
                stepNumber: 5,
                title: "Scan Docker Image for CVEs with Trivy",
                goal: "Audit container OS packages and dependencies for HIGH or CRITICAL vulnerabilities.",
                command: "trivy image --severity HIGH,CRITICAL --exit-code 1 tejaskp-app:hardened",
                terminal: {
                    windowTitle: "intern@ubuntu-lab: ~/app",
                    command: "trivy image --severity HIGH,CRITICAL tejaskp-app:hardened",
                    outputLines: [
                        { text: "tejaskp-app:hardened (alpine 3.20.3)", tone: "cyan" },
                        { text: "Total: 0 (HIGH: 0, CRITICAL: 0)", tone: "green" },
                    ],
                },
                explanation: [
                    "--severity HIGH,CRITICAL: Filters noise so CI focuses strictly on actionable high-risk CVEs.",
                    "--exit-code 1: Fails the GitHub Actions CI pipeline automatically if any Critical CVE is introduced.",
                ],
                verifyTip: "Add this Trivy step inside .github/workflows/deploy.yml right after docker build.",
            },
        ],
        troubleshooting: [
            { issue: "Locked out of SSH after ufw enable", fix: "Open VM console in VirtualBox/Cloud Portal and run: sudo ufw allow 22/tcp." },
            { issue: "Trivy reports CRITICAL in base image", fix: "Upgrade FROM node:18 to FROM node:20-alpine and rebuild with --no-cache." },
        ],
        deliverables: [
            "scan_after.txt + diff -u before/after proof",
            "ufw status verbose + docker id (non-root) screenshots",
            "Passing GitHub Actions + Trivy scan workflow YAML in PDF/PPT",
        ],
    },

    4: {
        level: 4,
        badge: "FINAL OUTPUT  |  CYBER SECURITY & CLOUD",
        title: "Before-and-After Security Report, Live URL & Setup Doc",
        subtitle: "Complete 6-Page Executive Audit & Production Handover Manual",
        objective:
            "Assemble your executive Before-and-After Security Audit Report, verify live HTTPS production health & security headers, and deliver a complete reproducible Setup & Recovery Document.",
        safetyRule:
            "FINAL HYGIENE CHECK: Confirm zero .env files, private SSH keys, or database passwords appear anywhere in Git history or your submitted PDF.",
        toolsRequired: [
            "Git Secret Audit & .env.example verification",
            "OpenSSL / curl HTTPS & Security Header check",
            "Docker Compose & CI/CD Setup Checklist",
        ],
        topologyBoxes: [
            { title: "HTTPS Edge (TLS 1.3)", subtitle: "Valid Cert + Security Headers", color: "blue" },
            { title: "CI/CD Security Gate", subtitle: "GitHub Actions + Trivy Pass", color: "amber" },
            { title: "Hardened Live Stack", subtitle: "UFW + Non-Root Docker + DB", color: "emerald" },
        ],
        modules: [
            {
                stepNumber: 1,
                title: "Verify Live Production HTTPS & Security Headers",
                goal: "Confirm your live deployment enforces TLS 1.3/1.2 and includes strict defensive headers.",
                command: "curl -sI https://your-live-domain.com | grep -iE 'http/|strict-transport|x-frame|x-content-type|content-security'",
                terminal: {
                    windowTitle: "intern@kali-host: ~/final",
                    command: "curl -sI https://app.tejaskp-lab.in",
                    outputLines: [
                        { text: "HTTP/2 200", tone: "green" },
                        { text: "strict-transport-security: max-age=63072000; includeSubDomains", tone: "green" },
                        { text: "x-frame-options: DENY", tone: "green" },
                        { text: "x-content-type-options: nosniff", tone: "green" },
                    ],
                },
                explanation: [
                    "strict-transport-security: Forces browsers to use HTTPS only.",
                    "x-frame-options: DENY prevents Clickjacking attacks.",
                    "x-content-type-options: nosniff blocks MIME-type confusion XSS.",
                ],
                verifyTip: "Capture this live header output as your final deployment proof.",
            },
            {
                stepNumber: 2,
                title: "Audit Git Repository for Zero Leaked Secrets",
                goal: "Verify no API keys, tokens, or .env files were ever committed to GitHub.",
                command: "git check-ignore -v .env .env.local\ngrep -rnE \"(AKIA|ghp_|AIza|sk-live|JWT_SECRET=)\" src/ 2>/dev/null || echo CLEAN",
                terminal: {
                    windowTitle: "intern@kali-host: ~/final",
                    command: "git check-ignore -v .env && echo SECRET_AUDIT_CLEAN",
                    outputLines: [
                        { text: ".gitignore:12:.env    .env", tone: "green" },
                        { text: "SECRET_AUDIT_CLEAN", tone: "green" },
                    ],
                },
                explanation: [
                    "git check-ignore -v: Proves .env is ignored by .gitignore before final submission.",
                    "grep pattern scan: Confirms source code contains zero hardcoded cloud keys or passwords.",
                ],
                verifyTip: "Provide a clean .env.example showing required variable names without secret values.",
            },
            {
                stepNumber: 3,
                title: "Final Container & Firewall Verification",
                goal: "Run final system health and firewall confirmation checks for your handover document.",
                command: "sudo ufw status numbered\ndocker ps --format \"table {{.Names}}\\t{{.Status}}\\t{{.Ports}}\"",
                terminal: {
                    windowTitle: "intern@vm-prod: ~",
                    command: "docker ps --format \"table {{.Names}}\\t{{.Status}}\\t{{.Ports}}\"",
                    outputLines: [
                        { text: "NAMES         STATUS                   PORTS", tone: "yellow" },
                        { text: "web-app       Up 3 hours (healthy)     127.0.0.1:3000->3000/tcp", tone: "green" },
                        { text: "postgres-db   Up 3 hours (healthy)     127.0.0.1:5432->5432/tcp", tone: "green" },
                    ],
                },
                explanation: [
                    "127.0.0.1:3000->3000/tcp: Exposes app only to local Nginx reverse proxy, never bypassing TLS.",
                    "(healthy): Confirms Docker HEALTHCHECK is passing continuously.",
                ],
                verifyTip: "Include this healthy container status and your Before/After CVSS reduction summary.",
            },
        ],
        troubleshooting: [
            { issue: "HSTS header missing on HTTP", fix: "Configure HTTP->HTTPS 301 redirect in Nginx and send HSTS only inside the 443 SSL server block." },
            { issue: "Secret found in old git commit", fix: "Rotate/revoke the leaked key immediately; rewriting history alone is never enough." },
        ],
        deliverables: [
            "Executive Before-and-After Security Audit Report (PDF or PPT)",
            "Live HTTPS URL + Security Header Verification Screenshot",
            "Complete Setup & Recovery Document + .env.example",
        ],
    },
};

export function detectCyberManualLevel(title?: string | null, projectName?: string | null): 1 | 2 | 3 | 4 {
    const combined = `${projectName || ""} ${title || ""}`;
    if (/Level\s*4|Final Output/i.test(combined)) return 4;
    if (/Level\s*3/i.test(combined)) return 3;
    if (/Level\s*2/i.test(combined)) return 2;
    return 1;
}

export function isCyberSecurityTask(title?: string | null, projectName?: string | null): boolean {
    const combined = `${projectName || ""} ${title || ""}`.toLowerCase();
    return (
        combined.includes("cyber") ||
        combined.includes("cloud") ||
        combined.includes("nmap") ||
        combined.includes("wireshark") ||
        combined.includes("owasp")
    );
}
