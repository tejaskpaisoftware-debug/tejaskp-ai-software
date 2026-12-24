import { CyberLevelManual, CyberTerminalSample } from "@/lib/cyber-lab-manuals";

function cleanAscii(text: string): string {
    return String(text || "")
        .replace(/[\u2013\u2014]/g, "-")
        .replace(/[\u2018\u2019]/g, "'")
        .replace(/[\u201C\u201D]/g, '"')
        .replace(/[^\x20-\x7E\n]/g, "")
        .trim();
}

/**
 * Renders a crisp 2x-DPI realistic Linux/Kali terminal screenshot as a PNG data URL
 * so interns see exact command prompts and color-highlighted expected outputs in PDF.
 */
function renderTerminalScreenshot(sample: CyberTerminalSample): { dataUrl: string; aspect: number } | null {
    if (typeof document === "undefined") return null;

    const width = 920;
    const lineHeight = 24;
    const paddingX = 22;
    const titleBarH = 38;
    const totalLines = 1 + sample.outputLines.length; // command + outputs
    const height = titleBarH + 22 + totalLines * lineHeight + 18;

    const canvas = document.createElement("canvas");
    const scale = 2;
    canvas.width = width * scale;
    canvas.height = height * scale;

    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.scale(scale, scale);

    // Outer dark window
    ctx.fillStyle = "#0D1117";
    ctx.beginPath();
    ctx.roundRect(0, 0, width, height, 12);
    ctx.fill();

    // Border
    ctx.strokeStyle = "#30363D";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Title bar
    ctx.fillStyle = "#161B22";
    ctx.beginPath();
    ctx.roundRect(0, 0, width, titleBarH, [12, 12, 0, 0]);
    ctx.fill();

    // Window dots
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

    // Window title
    ctx.fillStyle = "#8B949E";
    ctx.font = "600 13px Consolas, 'Courier New', monospace";
    ctx.textAlign = "center";
    ctx.fillText(cleanAscii(sample.windowTitle), width / 2, titleBarH / 2 + 5);
    ctx.textAlign = "left";

    // Prompt + command
    let y = titleBarH + 28;
    const prompt = "intern@lab:~$ ";
    ctx.font = "bold 14px Consolas, 'Courier New', monospace";
    ctx.fillStyle = "#3FB950";
    ctx.fillText(prompt, paddingX, y);
    const promptW = ctx.measureText(prompt).width;

    ctx.fillStyle = "#F0F6FC";
    ctx.fillText(cleanAscii(sample.command), paddingX + promptW, y);
    y += lineHeight + 4;

    // Output lines
    const toneColors: Record<string, string> = {
        normal: "#E6EDF3",
        green: "#3FB950",
        yellow: "#FBBF24",
        red: "#F87171",
        cyan: "#38BDF8",
        muted: "#8B949E",
    };

    ctx.font = "13.5px Consolas, 'Courier New', monospace";
    for (const line of sample.outputLines) {
        ctx.fillStyle = toneColors[line.tone || "normal"] || "#E6EDF3";
        ctx.fillText(cleanAscii(line.text), paddingX, y);
        y += lineHeight;
    }

    return {
        dataUrl: canvas.toDataURL("image/png"),
        aspect: height / width,
    };
}

/**
 * Renders a crisp 3-tier Lab Network / Security Topology diagram as PNG.
 */
function renderTopologyDiagram(boxes: CyberLevelManual["topologyBoxes"]): { dataUrl: string; aspect: number } | null {
    if (typeof document === "undefined" || boxes.length === 0) return null;

    const width = 920;
    const height = 170;
    const canvas = document.createElement("canvas");
    canvas.width = width * 2;
    canvas.height = height * 2;

    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.scale(2, 2);

    // Subtle canvas background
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
    const boxH = 98;
    const gap = 64;
    const startX = (width - (boxes.length * boxW + (boxes.length - 1) * gap)) / 2;
    const boxY = 36;

    boxes.forEach((box, idx) => {
        const bx = startX + idx * (boxW + gap);
        const pal = palette[box.color] || palette.blue;

        // Card
        ctx.fillStyle = pal.bg;
        ctx.beginPath();
        ctx.roundRect(bx, boxY, boxW, boxH, 10);
        ctx.fill();
        ctx.strokeStyle = pal.border;
        ctx.lineWidth = 2;
        ctx.stroke();

        // Top stripe
        ctx.fillStyle = pal.accent;
        ctx.beginPath();
        ctx.roundRect(bx, boxY, boxW, 8, [10, 10, 0, 0]);
        ctx.fill();

        // Texts
        ctx.fillStyle = "#0F172A";
        ctx.font = "bold 15px Arial, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(cleanAscii(box.title), bx + boxW / 2, boxY + 44);

        ctx.fillStyle = "#475569";
        ctx.font = "12.5px Arial, sans-serif";
        ctx.fillText(cleanAscii(box.subtitle), bx + boxW / 2, boxY + 70);

        // Connector arrow to next box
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

            // Arrowhead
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
 * Generates a rich 5-6+ page Cyber Security & Cloud Practical Lab Manual PDF
 * complete with Lab Topology Diagram, realistic Terminal Screenshot Images,
 * copy-paste commands, flag-by-flag explanations, troubleshooting, and checklist.
 */
export async function generateCyberLabManualPdf(manual: CyberLevelManual, taskDate: string, fileNameSlug: string) {
    const jsPDF = (await import("jspdf")).default;
    const doc = new jsPDF({ unit: "mm", format: "a4" });
    const pageW = 210;
    const pageH = 297;
    const marginX = 14;
    const contentW = pageW - marginX * 2; // 182mm
    const bottomLimit = pageH - 18;

    const drawHeader = (isCover: boolean) => {
        doc.setFillColor(10, 25, 47);
        doc.rect(0, 0, pageW, isCover ? 34 : 18, "F");
        doc.setFillColor(212, 149, 32);
        doc.rect(0, isCover ? 34 : 18, pageW, 1.5, "F");

        doc.setFont("helvetica", "bold");
        doc.setTextColor(255, 255, 255);
        doc.setFontSize(isCover ? 16 : 10.5);
        doc.text("TEJASKP AI SOFTWARE  |  CYBER LAB MANUAL", marginX, isCover ? 13 : 11);

        doc.setFont("helvetica", "normal");
        doc.setFontSize(isCover ? 9 : 7.8);
        doc.setTextColor(251, 191, 36);
        doc.text(cleanAscii(manual.badge), marginX, isCover ? 20 : 15.5);

        if (isCover) {
            doc.setTextColor(203, 213, 225);
            doc.setFontSize(8);
            doc.text("6 Hours Full-Day Practical  |  Office Timing: 10:30 AM - 4:30 PM (Mon-Fri)", marginX, 28);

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

    // --- PAGE 1: COVER OVERVIEW, TOPOLOGY DIAGRAM & TOOLS ---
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
    doc.text("LAB OBJECTIVE", marginX + 6, y + 6);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.3);
    doc.setTextColor(30, 41, 59);
    doc.text(objLines, marginX + 6, y + 12);
    y += objH + 5;

    // Safety Rule Banner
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
    doc.text("MANDATORY ETHICAL & SAFETY RULE", marginX + 6, y + 5.5);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.8);
    doc.setTextColor(127, 29, 29);
    doc.text(safeLines, marginX + 6, y + 10.5);
    y += safeH + 7;

    // Topology Diagram Image
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(10, 25, 47);
    doc.text("LAB ARCHITECTURE & NETWORK TOPOLOGY", marginX, y);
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
    doc.text("TOOLS & PREREQUISITES REQUIRED", marginX + 5, y + 6.5);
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
    y += toolsH + 6;

    // --- PAGES 2-5: STEP-BY-STEP PRACTICAL LAB MODULES WITH TERMINAL IMAGES ---
    for (const mod of manual.modules) {
        // Start each new pair cleanly on a fresh page or when < 115mm remains so modules never split awkwardly
        if (y > 160 || mod.stepNumber === 1) {
            newPage();
        }

        // Module Title Bar
        doc.setFillColor(10, 25, 47);
        doc.roundedRect(marginX, y, contentW, 10, 2, 2, "F");
        doc.setFont("helvetica", "bold");
        doc.setFontSize(10);
        doc.setTextColor(251, 191, 36);
        doc.text(`PRACTICAL ${mod.stepNumber}:`, marginX + 4, y + 6.6);
        doc.setTextColor(255, 255, 255);
        doc.text(cleanAscii(mod.title), marginX + 31, y + 6.6);
        y += 14;

        // Goal
        doc.setFont("helvetica", "bold");
        doc.setFontSize(8.5);
        doc.setTextColor(71, 85, 105);
        doc.text("GOAL:", marginX, y);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(30, 41, 59);
        const goalLines = doc.splitTextToSize(cleanAscii(mod.goal), contentW - 14);
        doc.text(goalLines, marginX + 12, y);
        y += goalLines.length * 4.6 + 4;

        // Copy-Paste Command Box
        const cmdLines = doc.splitTextToSize(cleanAscii(mod.command), contentW - 10);
        const cmdBoxH = 7 + cmdLines.length * 4.3 + 3;
        ensureSpace(cmdBoxH + 4);
        doc.setFillColor(241, 245, 249);
        doc.setDrawColor(203, 213, 225);
        doc.roundedRect(marginX, y, contentW, cmdBoxH, 1.5, 1.5, "FD");
        doc.setFont("helvetica", "bold");
        doc.setFontSize(7.2);
        doc.setTextColor(100, 116, 139);
        doc.text("COMMAND TO RUN:", marginX + 4, y + 4.5);
        doc.setFont("courier", "bold");
        doc.setFontSize(8.5);
        doc.setTextColor(15, 23, 42);
        doc.text(cmdLines, marginX + 4, y + 9.5);
        y += cmdBoxH + 4;

        // Realistic Terminal Screenshot Image
        const termImg = renderTerminalScreenshot(mod.terminal);
        if (termImg) {
            const imgW = contentW;
            const imgH = imgW * termImg.aspect;
            ensureSpace(imgH + 6);
            doc.addImage(termImg.dataUrl, "PNG", marginX, y, imgW, imgH);
            y += imgH + 5;
        }

        // Flag-by-Flag Explanation Box
        const expWrapped = mod.explanation.map((e) => doc.splitTextToSize(cleanAscii(e), contentW - 14));
        const expBodyH = expWrapped.reduce((acc, arr) => acc + arr.length * 4.4 + 1.5, 0);
        const expBoxH = 9 + expBodyH + 3;
        ensureSpace(expBoxH + 4);
        doc.setFillColor(255, 251, 235);
        doc.setDrawColor(253, 230, 138);
        doc.roundedRect(marginX, y, contentW, expBoxH, 1.5, 1.5, "FD");
        doc.setFont("helvetica", "bold");
        doc.setFontSize(7.8);
        doc.setTextColor(146, 64, 14);
        doc.text("LINE-BY-LINE EXPLANATION (WHAT THIS DOES):", marginX + 4, y + 5.5);

        let ey = y + 10.5;
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8.6);
        doc.setTextColor(30, 41, 59);
        for (const linesArr of expWrapped) {
            doc.setFillColor(212, 149, 32);
            doc.circle(marginX + 5.5, ey - 1, 0.85, "F");
            doc.text(linesArr, marginX + 9, ey);
            ey += linesArr.length * 4.4 + 1.5;
        }
        y += expBoxH + 3.5;

        // Verify Tip
        const tipLines = doc.splitTextToSize(`VERIFY: ${cleanAscii(mod.verifyTip)}`, contentW - 10);
        const tipH = tipLines.length * 4.4 + 5;
        ensureSpace(tipH + 6);
        doc.setFillColor(236, 253, 245);
        doc.setDrawColor(167, 243, 208);
        doc.roundedRect(marginX, y, contentW, tipH, 1.5, 1.5, "FD");
        doc.setFont("helvetica", "bold");
        doc.setFontSize(8.3);
        doc.setTextColor(6, 95, 70);
        doc.text(tipLines, marginX + 4.5, y + 4.8);
        y += tipH + 8;
    }

    // --- FINAL PAGE: TROUBLESHOOTING & SUBMISSION CHECKLIST ---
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

    // Deliverables Checklist
    const delivWrapped = manual.deliverables.map((d) => doc.splitTextToSize(cleanAscii(d), contentW - 16));
    const delivH = 14 + delivWrapped.reduce((acc, arr) => acc + arr.length * 5 + 2.5, 0) + 4;
    ensureSpace(delivH + 8);

    doc.setFillColor(255, 251, 235);
    doc.setDrawColor(212, 149, 32);
    doc.roundedRect(marginX, y, contentW, delivH, 2, 2, "FD");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(10, 25, 47);
    doc.text("REQUIRED DELIVERABLES (UPLOAD PDF / PPT TO UNLOCK NEXT LEVEL)", marginX + 5, y + 7.5);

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

    // Submission Instruction Card
    ensureSpace(26);
    doc.setFillColor(10, 25, 47);
    doc.roundedRect(marginX, y, contentW, 24, 2, 2, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(251, 191, 36);
    doc.text("HOW TO SUBMIT & UNLOCK THE NEXT LEVEL", marginX + 6, y + 7);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.8);
    doc.setTextColor(226, 232, 240);
    doc.text(
        doc.splitTextToSize(
            "1. Click Start Task on your portal. 2. Run every practical in your local lab & capture screenshots. 3. Combine screenshots + summary into one PDF or PPT file. 4. Upload it and click Mark as Completed to unlock your next level automatically.",
            contentW - 12
        ),
        marginX + 6,
        y + 13
    );

    // Branded footer on all pages
    const totalPages = doc.getNumberOfPages();
    for (let p = 1; p <= totalPages; p++) {
        doc.setPage(p);
        doc.setDrawColor(226, 232, 240);
        doc.line(marginX, pageH - 13, marginX + contentW, pageH - 13);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(7.5);
        doc.setTextColor(100, 116, 139);
        doc.text(
            "TejasKP AI Software  |  Cyber Security & Cloud Lab Manual  |  Office Timing: 10:30 AM - 4:30 PM (Mon-Fri)",
            marginX,
            pageH - 8.5
        );
        doc.text(`Page ${p} of ${totalPages}`, marginX + contentW, pageH - 8.5, { align: "right" });
    }

    doc.save(`${fileNameSlug}_Lab_Manual.pdf`);
}
