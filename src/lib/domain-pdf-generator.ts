export interface TerminalSample {
    windowTitle: string;
    prompt?: string;
    command: string;
    outputLines: { text: string; tone?: "normal" | "green" | "yellow" | "red" | "cyan" | "muted" }[];
}

export interface PracticalModule {
    stepNumber: number;
    title: string;
    goal: string;
    command: string;
    terminal: TerminalSample;
    explanation: string[];
    verifyTip: string;
}

export interface DomainLabManual {
    domainName: string;
    level: 1 | 2 | 3 | 4;
    badge: string;
    title: string;
    subtitle: string;
    objective: string;
    ruleHeading?: string;
    safetyRule: string;
    toolsRequired: string[];
    architectureHeading?: string;
    topologyBoxes: { title: string; subtitle: string; color: "blue" | "amber" | "emerald" }[];
    modules: PracticalModule[];
    troubleshooting: { issue: string; fix: string }[];
    deliverables: string[];
}

function cleanAscii(text: string): string {
    return String(text || "")
        .replace(/[\u2013\u2014]/g, "-")
        .replace(/[\u2018\u2019]/g, "'")
        .replace(/[\u201C\u201D]/g, '"')
        .replace(/[\u2022\u00B7]/g, "-")
        .replace(/[\u2192]/g, "->")
        .replace(/[^\x20-\x7E\n]/g, "")
        .trim();
}

/**
 * Renders a crisp 2x-DPI realistic Terminal / Code / Query / Formula screenshot PNG
 * so interns see exact commands, syntax-highlighted snippets, and expected outputs in PDF.
 */
function renderCodeOrTerminalScreenshot(sample: TerminalSample): { dataUrl: string; aspect: number } | null {
    if (typeof document === "undefined") return null;

    const width = 920;
    const lineHeight = 23;
    const paddingX = 22;
    const titleBarH = 38;
    const cmdLines = cleanAscii(sample.command).split("\n").slice(0, 6);
    const totalLines = cmdLines.length + sample.outputLines.length;
    const height = titleBarH + 22 + totalLines * lineHeight + 18;

    const canvas = document.createElement("canvas");
    const scale = 2;
    canvas.width = width * scale;
    canvas.height = height * scale;

    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.scale(scale, scale);

    ctx.fillStyle = "#0D1117";
    ctx.beginPath();
    ctx.roundRect(0, 0, width, height, 12);
    ctx.fill();

    ctx.strokeStyle = "#30363D";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "#161B22";
    ctx.beginPath();
    ctx.roundRect(0, 0, width, titleBarH, [12, 12, 0, 0]);
    ctx.fill();

    const dots = [
        { x: 22, color: "#FF5F56" },
        { x: 42, color: "#FFBD2E" },
        { x: 62, color: "#27C93F" },
    ];
    for (const d of dots) {
        ctx.fillStyle = d.color;
        ctx.beginPath();
        ctx.arc(d.x, titleBarH / 2, 6, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.fillStyle = "#8B949E";
    ctx.font = "600 13px Consolas, 'Courier New', monospace";
    ctx.textAlign = "center";
    ctx.fillText(cleanAscii(sample.windowTitle), width / 2, titleBarH / 2 + 5);
    ctx.textAlign = "left";

    let y = titleBarH + 28;
    const prompt = cleanAscii(sample.prompt ?? "intern@lab:~$ ");
    ctx.font = "bold 13.5px Consolas, 'Courier New', monospace";

    cmdLines.forEach((line, idx) => {
        if (idx === 0 && prompt) {
            ctx.fillStyle = "#3FB950";
            ctx.fillText(prompt, paddingX, y);
            const promptW = ctx.measureText(prompt).width;
            ctx.fillStyle = "#F0F6FC";
            ctx.fillText(line.slice(0, 92), paddingX + promptW, y);
        } else {
            ctx.fillStyle = "#F0F6FC";
            ctx.fillText(line.slice(0, 98), paddingX, y);
        }
        y += lineHeight;
    });
    y += 4;

    const toneColors: Record<string, string> = {
        normal: "#E6EDF3",
        green: "#3FB950",
        yellow: "#FBBF24",
        red: "#F87171",
        cyan: "#38BDF8",
        muted: "#8B949E",
    };

    ctx.font = "13px Consolas, 'Courier New', monospace";
    for (const line of sample.outputLines) {
        ctx.fillStyle = toneColors[line.tone || "normal"] || "#E6EDF3";
        ctx.fillText(cleanAscii(line.text).slice(0, 102), paddingX, y);
        y += lineHeight;
    }

    return {
        dataUrl: canvas.toDataURL("image/png"),
        aspect: height / width,
    };
}

/**
 * Renders a crisp 3-tier Architecture / Workflow Diagram PNG.
 */
function renderTopologyDiagram(boxes: DomainLabManual["topologyBoxes"]): { dataUrl: string; aspect: number } | null {
    if (typeof document === "undefined" || boxes.length === 0) return null;

    const width = 920;
    const height = 165;
    const canvas = document.createElement("canvas");
    canvas.width = width * 2;
    canvas.height = height * 2;

    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.scale(2, 2);

    ctx.fillStyle = "#F8FAFC";
    ctx.beginPath();
    ctx.roundRect(0, 0, width, height, 10);
    ctx.fill();
    ctx.strokeStyle = "#CBD5E1";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const palette: Record<string, { bg: string; border: string; accent: string }> = {
        blue: { bg: "#EFF6FF", border: "#93C5FD", accent: "#1D4ED8" },
        amber: { bg: "#FFFBEB", border: "#FCD34D", accent: "#B45309" },
        emerald: { bg: "#ECFDF5", border: "#6EE7B7", accent: "#047857" },
    };

    const boxW = 240;
    const boxH = 96;
    const gap = 64;
    const startX = (width - (boxes.length * boxW + (boxes.length - 1) * gap)) / 2;
    const boxY = 34;

    boxes.forEach((box, idx) => {
        const bx = startX + idx * (boxW + gap);
        const pal = palette[box.color] || palette.blue;

        ctx.fillStyle = pal.bg;
        ctx.beginPath();
        ctx.roundRect(bx, boxY, boxW, boxH, 10);
        ctx.fill();
        ctx.strokeStyle = pal.border;
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = pal.accent;
        ctx.beginPath();
        ctx.roundRect(bx, boxY, boxW, 8, [10, 10, 0, 0]);
        ctx.fill();

        ctx.fillStyle = "#0F172A";
        ctx.font = "bold 14.5px Arial, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(cleanAscii(box.title), bx + boxW / 2, boxY + 42);

        ctx.fillStyle = "#475569";
        ctx.font = "12px Arial, sans-serif";
        ctx.fillText(cleanAscii(box.subtitle), bx + boxW / 2, boxY + 68);

        if (idx < boxes.length - 1) {
            const ax1 = bx + boxW + 8;
            const ax2 = bx + boxW + gap - 8;
            const ay = boxY + boxH / 2;
            ctx.strokeStyle = "#64748B";
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(ax1, ay);
            ctx.lineTo(ax2 - 6, ay);
            ctx.stroke();

            ctx.fillStyle = "#64748B";
            ctx.beginPath();
            ctx.moveTo(ax2, ay);
            ctx.lineTo(ax2 - 10, ay - 6);
            ctx.lineTo(ax2 - 10, ay + 6);
            ctx.closePath();
            ctx.fill();
        }
    });

    return {
        dataUrl: canvas.toDataURL("image/png"),
        aspect: height / width,
    };
}

/**
 * Generates an 8-10 page Practical Lab Manual PDF for any domain
 * (Web Development, AI/ML Python, Data Analysis, Cyber Security & Cloud).
 */
export async function generateDomainLabManualPdf(manual: DomainLabManual, taskDate: string, fileNameSlug: string) {
    const jsPDF = (await import("jspdf")).default;
    const doc = new jsPDF({ unit: "mm", format: "a4" });
    const pageW = 210;
    const pageH = 297;
    const marginX = 14;
    const contentW = pageW - marginX * 2;
    const bottomLimit = pageH - 18;

    const drawHeader = (isCover: boolean) => {
        doc.setFillColor(10, 25, 47);
        doc.rect(0, 0, pageW, isCover ? 34 : 18, "F");
        doc.setFillColor(212, 149, 32);
        doc.rect(0, isCover ? 34 : 18, pageW, 1.5, "F");

        doc.setFont("helvetica", "bold");
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(isCover ? 15.5 : 10.5);
        doc.text(`TEJASKP AI SOFTWARE  |  ${cleanAscii(manual.domainName).toUpperCase()} LAB MANUAL`, marginX, isCover ? 13 : 11);

        doc.setFont("helvetica", "normal");
        doc.setFontSize(isCover ? 9 : 7.8);
        doc.setTextColor(251, 191, 36);
        doc.text(cleanAscii(manual.badge), marginX, isCover ? 20 : 15.5);

        if (isCover) {
            doc.setTextColor(203, 213, 225);
            doc.setFontSize(8);
            doc.text("Full-Day Practical Lab  |  Auto-Unlocks Next Task Immediately Upon PDF/PPT Upload", marginX, 28);

            doc.setFillColor(251, 191, 36);
            doc.roundedRect(pageW - marginX - 38, 9, 38, 15, 2, 2, "F");
            doc.setTextColor(10, 25, 47);
            doc.setFont("helvetica", "bold");
            doc.setFontSize(6.5);
            doc.text("ASSIGNED DATE", pageW - marginX - 19, 14, { align: "center" });
            doc.setFontSize(9.5);
            doc.text(cleanAscii(taskDate), pageW - marginX - 19, 20.5, { align: "center" });
        }
    };

    let y = 44;
    drawHeader(true);

    const newPage = () => {
        doc.addPage();
        drawHeader(false);
        y = 26;
    };

    const ensureSpace = (needed: number) => {
        if (y + needed > bottomLimit) {
            newPage();
        }
    };

    // --- PAGE 1: COVER OVERVIEW, ARCHITECTURE DIAGRAM & TOOLS ---
    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.setTextColor(15, 23, 42);
    const titleLines = doc.splitTextToSize(cleanAscii(manual.title), contentW);
    doc.text(titleLines, marginX, y);
    y += titleLines.length * 7 + 1;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(100, 116, 139);
    doc.text(cleanAscii(manual.subtitle), marginX, y);
    y += 6;

    doc.setDrawColor(212, 149, 32);
    doc.setLineWidth(0.6);
    doc.line(marginX, y, marginX + contentW, y);
    doc.setLineWidth(0.2);
    y += 7;

    // Objective Box
    const objLines = doc.splitTextToSize(cleanAscii(manual.objective), contentW - 10);
    const objH = 11 + objLines.length * 4.8 + 4;
    doc.setFillColor(255, 251, 235);
    doc.setDrawColor(253, 230, 138);
    doc.roundedRect(marginX, y, contentW, objH, 2, 2, "FD");
    doc.setFillColor(212, 149, 32);
    doc.rect(marginX, y, 2.5, objH, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(146, 64, 14);
    doc.text("PRACTICAL OBJECTIVE", marginX + 6, y + 6);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.2);
    doc.setTextColor(30, 41, 59);
    doc.text(objLines, marginX + 6, y + 12);
    y += objH + 5;

    // Best Practice / Safety Rule Banner
    const safeLines = doc.splitTextToSize(cleanAscii(manual.safetyRule), contentW - 10);
    const safeH = 10 + safeLines.length * 4.6 + 3;
    doc.setFillColor(254, 242, 242);
    doc.setDrawColor(254, 202, 202);
    doc.roundedRect(marginX, y, contentW, safeH, 2, 2, "FD");
    doc.setFillColor(220, 38, 38);
    doc.rect(marginX, y, 2.5, safeH, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(153, 27, 27);
    doc.text(cleanAscii(manual.ruleHeading || "MANDATORY PRACTICAL & SUBMISSION RULE"), marginX + 6, y + 5.5);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.8);
    doc.setTextColor(127, 29, 29);
    doc.text(safeLines, marginX + 6, y + 10.5);
    y += safeH + 7;

    // Architecture / Workflow Diagram
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(10, 25, 47);
    doc.text(cleanAscii(manual.architectureHeading || "PRACTICAL ARCHITECTURE & EXECUTION FLOW"), marginX, y);
    y += 4;

    const topoImg = renderTopologyDiagram(manual.topologyBoxes);
    if (topoImg) {
        const imgH = contentW * topoImg.aspect;
        doc.addImage(topoImg.dataUrl, "PNG", marginX, y, contentW, imgH);
        y += imgH + 7;
    }

    // Tools Required Card
    const toolsH = 12 + manual.toolsRequired.length * 5.5 + 3;
    ensureSpace(toolsH);
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(marginX, y, contentW, toolsH, 2, 2, "FD");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(10, 25, 47);
    doc.text("TOOLS & ENVIRONMENT REQUIRED", marginX + 5, y + 6.5);
    let ty = y + 12.5;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(51, 65, 85);
    for (const tool of manual.toolsRequired) {
        doc.setFillColor(212, 149, 32);
        doc.circle(marginX + 6.5, ty - 1.1, 1, "F");
        doc.text(cleanAscii(tool), marginX + 10, ty);
        ty += 5.5;
    }

    // --- PRACTICAL MODULES (EACH ON ITS OWN CLEAN PAGE FOR 8-10 PAGE READABILITY) ---
    for (const mod of manual.modules) {
        newPage();

        // Module Title Bar
        doc.setFillColor(10, 25, 47);
        doc.roundedRect(marginX, y, contentW, 10.5, 2, 2, "F");
        doc.setFont("helvetica", "bold");
        doc.setFontSize(10);
        doc.setTextColor(251, 191, 36);
        doc.text(`PRACTICAL ${mod.stepNumber}:`, marginX + 4, y + 6.8);
        doc.setTextColor(255, 255, 255);
        doc.text(cleanAscii(mod.title), marginX + 32, y + 6.8);
        y += 15;

        // Goal
        doc.setFont("helvetica", "bold");
        doc.setFontSize(8.8);
        doc.setTextColor(71, 85, 105);
        doc.text("GOAL:", marginX, y);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(30, 41, 59);
        const goalLines = doc.splitTextToSize(cleanAscii(mod.goal), contentW - 14);
        doc.text(goalLines, marginX + 13, y);
        y += goalLines.length * 4.8 + 5;

        // Copy-Paste Code / Command / Query Box
        const cmdLines = doc.splitTextToSize(cleanAscii(mod.command), contentW - 10);
        const cmdBoxH = 8 + cmdLines.length * 4.5 + 4;
        ensureSpace(cmdBoxH + 4);
        doc.setFillColor(241, 245, 249);
        doc.setDrawColor(203, 213, 225);
        doc.roundedRect(marginX, y, contentW, cmdBoxH, 1.5, 1.5, "FD");
        doc.setFont("helvetica", "bold");
        doc.setFontSize(7.4);
        doc.setTextColor(100, 116, 139);
        doc.text("CODE / COMMAND / FORMULA TO EXECUTE:", marginX + 4, y + 4.8);
        doc.setFont("courier", "bold");
        doc.setFontSize(8.5);
        doc.setTextColor(15, 23, 42);
        doc.text(cmdLines, marginX + 4, y + 10);
        y += cmdBoxH + 5;

        // Terminal / Output Screenshot Image
        const termImg = renderCodeOrTerminalScreenshot(mod.terminal);
        if (termImg) {
            const imgW = contentW;
            const imgH = imgW * termImg.aspect;
            ensureSpace(imgH + 6);
            doc.addImage(termImg.dataUrl, "PNG", marginX, y, imgW, imgH);
            y += imgH + 6;
        }

        // Line-by-Line Explanation Box
        const expWrapped = mod.explanation.map((e) => doc.splitTextToSize(cleanAscii(e), contentW - 14));
        const expBodyH = expWrapped.reduce((acc, arr) => acc + arr.length * 4.6 + 2, 0);
        const expBoxH = 10 + expBodyH + 3;
        ensureSpace(expBoxH + 4);
        doc.setFillColor(255, 251, 235);
        doc.setDrawColor(253, 230, 138);
        doc.roundedRect(marginX, y, contentW, expBoxH, 1.5, 1.5, "FD");
        doc.setFont("helvetica", "bold");
        doc.setFontSize(8);
        doc.setTextColor(146, 64, 14);
        doc.text("STEP-BY-STEP EXPLANATION (HOW IT WORKS):", marginX + 4, y + 5.8);

        let ey = y + 11;
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8.8);
        doc.setTextColor(30, 41, 59);
        for (const linesArr of expWrapped) {
            doc.setFillColor(212, 149, 32);
            doc.circle(marginX + 5.5, ey - 1, 0.9, "F");
            doc.text(linesArr, marginX + 9.5, ey);
            ey += linesArr.length * 4.6 + 2;
        }
        y += expBoxH + 4.5;

        // Verify Tip
        const tipLines = doc.splitTextToSize(`VERIFY OUTPUT: ${cleanAscii(mod.verifyTip)}`, contentW - 10);
        const tipH = tipLines.length * 4.6 + 5.5;
        ensureSpace(tipH + 6);
        doc.setFillColor(236, 253, 245);
        doc.setDrawColor(167, 243, 208);
        doc.roundedRect(marginX, y, contentW, tipH, 1.5, 1.5, "FD");
        doc.setFont("helvetica", "bold");
        doc.setFontSize(8.5);
        doc.setTextColor(6, 95, 70);
        doc.text(tipLines, marginX + 4.5, y + 5);
        y += tipH + 6;
    }

    // --- FINAL PAGE: TROUBLESHOOTING & AUTO-UNLOCK SUBMISSION CHECKLIST ---
    newPage();

    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(10, 25, 47);
    doc.text("COMMON ERRORS & TROUBLESHOOTING GUIDE", marginX, y);
    y += 4;
    doc.setDrawColor(212, 149, 32);
    doc.line(marginX, y, marginX + contentW, y);
    y += 6;

    for (const item of manual.troubleshooting) {
        const issueLines = doc.splitTextToSize(`ISSUE: ${cleanAscii(item.issue)}`, contentW - 10);
        const fixLines = doc.splitTextToSize(`FIX: ${cleanAscii(item.fix)}`, contentW - 10);
        const rowH = issueLines.length * 4.5 + fixLines.length * 4.5 + 8;
        ensureSpace(rowH + 4);

        doc.setFillColor(248, 250, 252);
        doc.setDrawColor(226, 232, 240);
        doc.roundedRect(marginX, y, contentW, rowH, 2, 2, "FD");
        doc.setFont("helvetica", "bold");
        doc.setFontSize(8.8);
        doc.setTextColor(185, 28, 28);
        doc.text(issueLines, marginX + 4.5, y + 5.5);

        doc.setFont("helvetica", "normal");
        doc.setTextColor(30, 41, 59);
        doc.text(fixLines, marginX + 4.5, y + 5.5 + issueLines.length * 4.5 + 1.5);
        y += rowH + 4;
    }

    y += 4;

    const delivWrapped = manual.deliverables.map((d) => doc.splitTextToSize(cleanAscii(d), contentW - 16));
    const delivH = 14 + delivWrapped.reduce((acc, arr) => acc + arr.length * 5 + 2.5, 0) + 4;
    ensureSpace(delivH + 8);

    doc.setFillColor(255, 251, 235);
    doc.setDrawColor(212, 149, 32);
    doc.roundedRect(marginX, y, contentW, delivH, 2, 2, "FD");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(10, 25, 47);
    doc.text("REQUIRED DELIVERABLES (UPLOAD PDF / PPT TO UNLOCK NEXT TASK)", marginX + 5, y + 7.5);

    let dy = y + 15;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.2);
    doc.setTextColor(30, 41, 59);
    for (const linesArr of delivWrapped) {
        doc.setDrawColor(100, 116, 139);
        doc.setFillColor(255, 255, 255);
        doc.rect(marginX + 5, dy - 3.2, 3.8, 3.8, "FD");
        doc.text(linesArr, marginX + 11.5, dy);
        dy += linesArr.length * 5 + 2.5;
    }
    y += delivH + 8;

    ensureSpace(26);
    doc.setFillColor(10, 25, 47);
    doc.roundedRect(marginX, y, contentW, 24, 2, 2, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(251, 191, 36);
    doc.text("AUTOMATIC TASK SWAP ON UPLOAD", marginX + 6, y + 7);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.8);
    doc.setTextColor(226, 232, 240);
    doc.text(
        doc.splitTextToSize(
            "1. Complete every practical above & take screenshots of your code + outputs. 2. Combine screenshots into 1 PDF or PPT file. 3. Upload it in your portal — your current task will automatically complete and the NEXT task will appear immediately.",
            contentW - 12
        ),
        marginX + 6,
        y + 13
    );

    const totalPages = doc.getNumberOfPages();
    for (let p = 1; p <= totalPages; p++) {
        doc.setPage(p);
        doc.setDrawColor(226, 232, 240);
        doc.line(marginX, pageH - 13, marginX + contentW, pageH - 13);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(7.5);
        doc.setTextColor(100, 116, 139);
        doc.text(
            `TejasKP AI Software  |  ${cleanAscii(manual.domainName)} Lab Manual  |  10:30 AM - 4:30 PM (Mon-Fri)`,
            marginX,
            pageH - 8.5
        );
        doc.text(`Page ${p} of ${totalPages}`, marginX + contentW, pageH - 8.5, { align: "right" });
    }

    doc.save(`${fileNameSlug}_Lab_Manual.pdf`);
}
