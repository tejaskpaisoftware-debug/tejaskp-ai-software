"use client";

import { useState, useEffect, useCallback } from "react";
import {
    ClipboardList,
    FileText,
    Download,
    Eye,
    Clock,
    CheckCircle2,
    X,
    Calendar,
    RefreshCw,
    UploadCloud,
    BookOpen,
    AlertCircle,
} from "lucide-react";
import { CYBER_LAB_MANUALS, detectCyberManualLevel, isCyberSecurityTask } from "@/lib/cyber-lab-manuals";

interface FirstDayStarterPdf {
    id: string;
    domainKey: string;
    slot: number;
    title: string;
    description?: string | null;
    fileName: string;
    fileData: string;
}

interface TaskAttachment {
    id: string;
    fileName: string;
    fileUrl: string;
    fileType?: string;
}

interface AssignedTask {
    id: string;
    title: string;
    description?: string;
    projectName?: string;
    priority: string;
    status: string;
    deadline?: string;
    createdAt: string;
    attachments?: TaskAttachment[];
}

interface DailyTasksSectionProps {
    userId: string;
    compact?: boolean;
    onViewAllClick?: () => void;
}

const getAuthHeader = (): HeadersInit => {
    if (typeof window === "undefined") return {};
    const userStr = sessionStorage.getItem("currentUser") || sessionStorage.getItem("user");
    if (userStr) {
        try {
            const user = JSON.parse(userStr);
            if (user.token) return { Authorization: `Bearer ${user.token}` };
        } catch (e) {}
    }
    return {};
};

export default function DailyTasksSection({
    userId,
    compact = false,
    onViewAllClick,
}: DailyTasksSectionProps) {
    const [tasks, setTasks] = useState<AssignedTask[]>([]);
    const [firstDayPdfs, setFirstDayPdfs] = useState<FirstDayStarterPdf[]>([]);
    const [loading, setLoading] = useState(true);
    const [filterTab, setFilterTab] = useState<"ACTIVE" | "ALL" | "DONE">("ACTIVE");
    const [updatingId, setUpdatingId] = useState<string | null>(null);
    const [proofDrafts, setProofDrafts] = useState<Record<string, { fileName: string; fileUrl: string }>>({});
    const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);
    const [previewPdf, setPreviewPdf] = useState<{ fileName: string; fileUrl: string } | null>(null);

    const todayStr = new Date().toISOString().split("T")[0];

    const fetchMyTasks = useCallback(async () => {
        if (!userId) return;
        setLoading(true);
        try {
            const res = await fetch(`/api/user/tasks?userId=${userId}`, {
                headers: { ...getAuthHeader() },
            });
            const data = await res.json();
            if (data.success && Array.isArray(data.tasks)) {
                setTasks(data.tasks);
            }
            if (data.success && Array.isArray(data.firstDayPdfs)) {
                setFirstDayPdfs(data.firstDayPdfs);
            }
        } catch (err) {
            console.error("Error loading intern daily tasks:", err);
        } finally {
            setLoading(false);
        }
    }, [userId]);

    useEffect(() => {
        fetchMyTasks();
    }, [fetchMyTasks]);

    const activeTasks = tasks.filter((t) => t.status !== "DONE");
    const completedTasks = tasks.filter((t) => t.status === "DONE");

    const visibleTasks = (() => {
        if (compact) {
            return activeTasks.slice(0, 2);
        }
        if (filterTab === "ACTIVE") return activeTasks;
        if (filterTab === "DONE") return completedTasks;
        return tasks;
    })();

    const handleProofFileSelect = (taskId: string, file: File | null) => {
        if (!file) return;
        const ext = file.name.split(".").pop()?.toLowerCase() || "";
        if (!["pdf", "ppt", "pptx"].includes(ext)) {
            setFeedback({ type: "error", text: "Only PDF (.pdf) or PPT (.ppt, .pptx) files are allowed." });
            return;
        }
        if (file.size > 10 * 1024 * 1024) {
            setFeedback({ type: "error", text: "File must be smaller than 10 MB." });
            return;
        }
        const reader = new FileReader();
        reader.onload = () => {
            setProofDrafts((prev) => ({
                ...prev,
                [taskId]: {
                    fileName: file.name,
                    fileUrl: String(reader.result || ""),
                },
            }));
            setFeedback(null);
        };
        reader.readAsDataURL(file);
    };

    const handleStatusChange = async (task: AssignedTask, newStatus: "IN_PROGRESS" | "DONE") => {
        const draft = proofDrafts[task.id];
        const hasExistingProof = (task.attachments || []).some(
            (a) => a.fileType === "submission_pdf" || a.fileType === "submission_ppt"
        );

        if (newStatus === "DONE" && !draft && !hasExistingProof) {
            setFeedback({
                type: "error",
                text: "Please upload your completed work (PDF or PPT file) before clicking Mark as Completed.",
            });
            return;
        }

        setUpdatingId(task.id);
        setFeedback(null);
        try {
            const res = await fetch("/api/user/tasks", {
                method: "PATCH",
                headers: { "Content-Type": "application/json", ...getAuthHeader() },
                body: JSON.stringify({
                    taskId: task.id,
                    status: newStatus,
                    updatedBy: "Intern",
                    ...(newStatus === "DONE" && draft
                        ? { fileName: draft.fileName, fileUrl: draft.fileUrl }
                        : {}),
                }),
            });
            const data = await res.json();
            if (res.ok && data.success) {
                if (newStatus === "DONE") {
                    setProofDrafts((prev) => {
                        const copy = { ...prev };
                        delete copy[task.id];
                        return copy;
                    });
                    if (data.nextTaskUnlocked && data.unlockedTaskTitle) {
                        setFeedback({
                            type: "success",
                            text: `Task completed! Next task unlocked: ${data.unlockedTaskTitle}`,
                        });
                    } else if (data.trackCompleted) {
                        setFeedback({
                            type: "success",
                            text: "Congratulations! You have completed all levels of your internship track.",
                        });
                    } else {
                        setFeedback({ type: "success", text: "Task marked as completed." });
                    }
                }
                await fetchMyTasks();
            } else {
                setFeedback({ type: "error", text: data.error || "Could not update task." });
            }
        } catch (err) {
            console.error("Failed to update status:", err);
            setFeedback({ type: "error", text: "Network error while updating task." });
        } finally {
            setUpdatingId(null);
        }
    };

    const handleDownloadPdf = (att: TaskAttachment) => {
        const link = document.createElement("a");
        link.href = att.fileUrl;
        link.download = att.fileName || "task-document.pdf";
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const sanitizePdfText = (input: string): string => {
        return String(input || "")
            .replace(/\r\n/g, "\n")
            .replace(/[\u2013\u2014]/g, "-")
            .replace(/[\u2018\u2019]/g, "'")
            .replace(/[\u201C\u201D]/g, '"')
            .replace(/[\u2022\u00B7]/g, "-")
            .replace(/[\u2713\u2714\u2611]/g, "[ ]")
            .replace(/\u00A0/g, " ")
            // Strip emojis & non-ASCII characters unsupported by jsPDF built-in Helvetica
            .replace(/[^\x20-\x7E\n]/g, "")
            .replace(/[ \t]{2,}/g, " ")
            .trim();
    };

    const handleDownloadBriefPdf = async (task: AssignedTask) => {
        try {
            const safeName = task.title.replace(/[^a-z0-9]+/gi, "_").slice(0, 40);
            if (isCyberSecurityTask(task.title, task.projectName)) {
                const level = detectCyberManualLevel(task.title, task.projectName);
                const { generateCyberLabManualPdf } = await import("@/lib/cyber-pdf-generator");
                await generateCyberLabManualPdf(CYBER_LAB_MANUALS[level], task.deadline || todayStr, safeName);
                return;
            }
            const jsPDF = (await import("jspdf")).default;
            const doc = new jsPDF({ unit: "mm", format: "a4" });
            const pageW = 210;
            const pageH = 297;
            const marginX = 14;
            const contentW = pageW - marginX * 2; // 182mm
            const bottomLimit = pageH - 18;

            const drawHeader = (isContinuation = false) => {
                doc.setFillColor(10, 25, 47);
                doc.rect(0, 0, pageW, isContinuation ? 18 : 30, "F");
                doc.setFillColor(212, 149, 32);
                doc.rect(0, isContinuation ? 18 : 30, pageW, 1.5, "F");

                doc.setTextColor(255, 255, 255);
                doc.setFont("helvetica", "bold");
                doc.setFontSize(isContinuation ? 11 : 15);
                doc.text("TEJASKP AI SOFTWARE", marginX, isContinuation ? 11.5 : 13);

                doc.setFont("helvetica", "normal");
                doc.setFontSize(isContinuation ? 8 : 9);
                doc.setTextColor(251, 191, 36);
                const sub = sanitizePdfText(
                    isContinuation
                        ? `${task.title} (continued)`
                        : "DAILY PRACTICAL TASK BRIEF  |  10:30 AM - 4:30 PM (MON-FRI)"
                );
                doc.text(doc.splitTextToSize(sub, 140)[0] || "", marginX, isContinuation ? 15.5 : 20);

                if (!isContinuation) {
                    // Date badge on top right
                    doc.setFillColor(251, 191, 36);
                    doc.roundedRect(pageW - marginX - 38, 8.5, 38, 13, 2, 2, "F");
                    doc.setTextColor(10, 25, 47);
                    doc.setFont("helvetica", "bold");
                    doc.setFontSize(6.5);
                    doc.text("TASK DATE", pageW - marginX - 19, 13, { align: "center" });
                    doc.setFontSize(9.5);
                    doc.text(sanitizePdfText(task.deadline || todayStr), pageW - marginX - 19, 18.5, { align: "center" });

                    doc.setTextColor(203, 213, 225);
                    doc.setFont("helvetica", "normal");
                    doc.setFontSize(7.5);
                    const metaText = sanitizePdfText(task.projectName || "Daily Task");
                    doc.text(metaText, marginX, 26);
                }
            };

            let y = 38;
            drawHeader(false);

            const ensureSpace = (needed: number) => {
                if (y + needed > bottomLimit) {
                    doc.addPage();
                    drawHeader(true);
                    y = 26;
                }
            };

            // Metadata Info Strip
            doc.setFillColor(248, 250, 252);
            doc.setDrawColor(226, 232, 240);
            doc.roundedRect(marginX, y, contentW, 13, 2, 2, "FD");

            const metaItems = [
                { label: "EFFORT", value: "6 Hours" },
                { label: "PRIORITY", value: sanitizePdfText(task.priority || "MEDIUM") },
                { label: "STATUS", value: sanitizePdfText(task.status || "TODO").replace("_", " ") },
                { label: "OFFICE TIMING", value: "10:30 AM - 4:30 PM" },
            ];
            const colW = contentW / metaItems.length;
            metaItems.forEach((item, idx) => {
                const x = marginX + idx * colW + 4;
                doc.setFont("helvetica", "bold");
                doc.setFontSize(6.5);
                doc.setTextColor(100, 116, 139);
                doc.text(item.label, x, y + 4.8);
                doc.setFontSize(9);
                doc.setTextColor(15, 23, 42);
                doc.text(item.value, x, y + 10);
            });
            y += 20;

            // Main Title
            doc.setFont("helvetica", "bold");
            doc.setFontSize(14);
            doc.setTextColor(15, 23, 42);
            const titleLines = doc.splitTextToSize(sanitizePdfText(task.title), contentW);
            ensureSpace(titleLines.length * 6.5 + 8);
            doc.text(titleLines, marginX, y);
            y += titleLines.length * 6.5 + 2;

            doc.setDrawColor(212, 149, 32);
            doc.setLineWidth(0.7);
            doc.line(marginX, y, marginX + contentW, y);
            doc.setLineWidth(0.2);
            y += 7;

            // Parse structured sections from description
            const rawLines = sanitizePdfText(
                task.description || "Follow full-day shift schedule (10:30 AM - 4:30 PM)."
            ).split("\n");

            type SectionBlock = {
                kind: "OBJECTIVE" | "SCHEDULE_HEADER" | "SESSION" | "STEPS" | "COMMANDS" | "DELIVERABLES" | "BODY";
                heading: string;
                lines: string[];
            };

            const blocks: SectionBlock[] = [];
            let current: SectionBlock | null = null;

            const flush = () => {
                if (current && (current.heading || current.lines.length > 0)) {
                    blocks.push(current);
                }
                current = null;
            };

            for (const raw of rawLines) {
                const line = raw.trim();
                if (!line) continue;

                if (/^OBJECTIVE:?$/i.test(line)) {
                    flush();
                    current = { kind: "OBJECTIVE", heading: "TASK OBJECTIVE & BRIEF", lines: [] };
                } else if (/^FULL-DAY SCHEDULE/i.test(line)) {
                    flush();
                    current = { kind: "SCHEDULE_HEADER", heading: line, lines: [] };
                    flush();
                } else if (/^(MORNING SESSION|AFTERNOON BUILD|EVENING WRAP-UP)/i.test(line)) {
                    flush();
                    // Strip sub-session time ranges while preserving the main full-day schedule header
                    const cleanHeading = line.replace(/\s*\(\s*\d{1,2}:\d{2}\s*(AM|PM)\s*-\s*\d{1,2}:\d{2}\s*(AM|PM)\s*\)/gi, "").trim();
                    current = { kind: "SESSION", heading: cleanHeading, lines: [] };
                } else if (/^HOW TO COMPLETE/i.test(line)) {
                    flush();
                    current = { kind: "STEPS", heading: "HOW TO COMPLETE (STEP-BY-STEP GUIDE)", lines: [] };
                } else if (/^COMMANDS\s*\/\s*QUERIES\s*REFERENCE/i.test(line)) {
                    flush();
                    current = { kind: "COMMANDS", heading: "PRACTICAL COMMANDS & QUERIES (WITH EXPLANATION)", lines: [] };
                } else if (/^REQUIRED DELIVERABLES/i.test(line)) {
                    flush();
                    current = { kind: "DELIVERABLES", heading: "REQUIRED DELIVERABLES & SUBMISSION CHECKLIST", lines: [] };
                } else {
                    if (!current) {
                        current = { kind: "BODY", heading: "TASK DETAILS", lines: [] };
                    }
                    current.lines.push(line);
                }
            }
            flush();

            for (const block of blocks) {
                if (block.kind === "OBJECTIVE") {
                    const text = block.lines.join(" ");
                    const wrapped = doc.splitTextToSize(text, contentW - 10);
                    const boxH = 10 + wrapped.length * 4.8 + 4;
                    ensureSpace(boxH + 4);

                    doc.setFillColor(255, 251, 235);
                    doc.setDrawColor(253, 230, 138);
                    doc.roundedRect(marginX, y, contentW, boxH, 2, 2, "FD");
                    doc.setFillColor(212, 149, 32);
                    doc.rect(marginX, y, 2.2, boxH, "F");

                    doc.setFont("helvetica", "bold");
                    doc.setFontSize(8.5);
                    doc.setTextColor(146, 64, 14);
                    doc.text(block.heading, marginX + 6, y + 6);

                    doc.setFont("helvetica", "normal");
                    doc.setFontSize(9.5);
                    doc.setTextColor(30, 41, 59);
                    doc.text(wrapped, marginX + 6, y + 11.5);
                    y += boxH + 6;
                } else if (block.kind === "SCHEDULE_HEADER") {
                    ensureSpace(10);
                    doc.setFont("helvetica", "bold");
                    doc.setFontSize(10);
                    doc.setTextColor(10, 25, 47);
                    doc.text(block.heading, marginX, y + 3);
                    doc.setDrawColor(203, 213, 225);
                    doc.line(marginX, y + 5, marginX + contentW, y + 5);
                    y += 9;
                } else if (block.kind === "SESSION") {
                    const bulletLines: string[][] = block.lines.map((l) =>
                        doc.splitTextToSize(l.replace(/^[-*]\s*/, ""), contentW - 14)
                    );
                    const bodyH = bulletLines.reduce((acc, arr) => acc + arr.length * 4.6 + 1.5, 0);
                    const headLines = doc.splitTextToSize(block.heading, contentW - 10);
                    const headerH = headLines.length * 4.5 + 4;
                    const boxH = headerH + bodyH + 5;
                    ensureSpace(boxH + 4);

                    const isMorning = /MORNING/i.test(block.heading);
                    const isAfternoon = /AFTERNOON/i.test(block.heading);
                    const accent: [number, number, number] = isMorning
                        ? [37, 99, 235]
                        : isAfternoon
                        ? [217, 119, 6]
                        : [16, 185, 129];
                    const tint: [number, number, number] = isMorning
                        ? [239, 246, 255]
                        : isAfternoon
                        ? [255, 251, 235]
                        : [236, 253, 245];

                    doc.setFillColor(255, 255, 255);
                    doc.setDrawColor(226, 232, 240);
                    doc.roundedRect(marginX, y, contentW, boxH, 2, 2, "FD");

                    doc.setFillColor(...tint);
                    doc.roundedRect(marginX, y, contentW, headerH, 2, 2, "F");
                    doc.setFillColor(...accent);
                    doc.rect(marginX, y, 2.2, boxH, "F");

                    doc.setFont("helvetica", "bold");
                    doc.setFontSize(8.8);
                    doc.setTextColor(15, 23, 42);
                    doc.text(headLines, marginX + 5.5, y + 5.2);

                    let cy = y + headerH + 4.5;
                    doc.setFont("helvetica", "normal");
                    doc.setFontSize(9);
                    doc.setTextColor(51, 65, 85);
                    for (const linesArr of bulletLines) {
                        doc.setFillColor(...accent);
                        doc.circle(marginX + 6.5, cy - 1.1, 0.9, "F");
                        doc.text(linesArr, marginX + 10, cy);
                        cy += linesArr.length * 4.6 + 1.5;
                    }
                    y += boxH + 4;
                } else if (block.kind === "STEPS") {
                    ensureSpace(14);
                    doc.setFont("helvetica", "bold");
                    doc.setFontSize(10);
                    doc.setTextColor(10, 25, 47);
                    doc.text(block.heading, marginX, y + 3);
                    doc.setDrawColor(212, 149, 32);
                    doc.line(marginX, y + 5, marginX + contentW, y + 5);
                    y += 9;

                    block.lines.forEach((stepLine, idx) => {
                        const match = stepLine.match(/^(\d+)\.\s*(.*)$/);
                        const stepNum = match ? match[1] : String(idx + 1);
                        const stepText = match ? match[2] : stepLine;
                        const wrapped = doc.splitTextToSize(stepText, contentW - 14);
                        const rowH = Math.max(6.5, wrapped.length * 4.7 + 2.5);
                        ensureSpace(rowH + 2);

                        doc.setFillColor(10, 25, 47);
                        doc.circle(marginX + 4, y + 1.4, 3, "F");
                        doc.setTextColor(255, 255, 255);
                        doc.setFont("helvetica", "bold");
                        doc.setFontSize(7.5);
                        doc.text(stepNum, marginX + 4, y + 2.3, { align: "center" });

                        doc.setTextColor(30, 41, 59);
                        doc.setFont("helvetica", "normal");
                        doc.setFontSize(9.2);
                        doc.text(wrapped, marginX + 10, y + 2.4);
                        y += rowH + 1.2;
                    });
                    y += 4;
                } else if (block.kind === "COMMANDS") {
                    ensureSpace(16);
                    doc.setFont("helvetica", "bold");
                    doc.setFontSize(10);
                    doc.setTextColor(10, 25, 47);
                    doc.text(block.heading, marginX, y + 3);
                    doc.setDrawColor(212, 149, 32);
                    doc.line(marginX, y + 5, marginX + contentW, y + 5);
                    y += 9;

                    type CmdEntry = { title: string; codeLines: string[]; explainLines: string[] };
                    const entries: CmdEntry[] = [];
                    let curCmd: CmdEntry | null = null;
                    let readingExplain = false;

                    for (const l of block.lines) {
                        if (/^>>\s*/.test(l)) {
                            if (curCmd) entries.push(curCmd);
                            curCmd = { title: l.replace(/^>>\s*/, "").trim(), codeLines: [], explainLines: [] };
                            readingExplain = false;
                        } else if (/^EXPLAIN:\s*/i.test(l)) {
                            readingExplain = true;
                            if (curCmd) curCmd.explainLines.push(l.replace(/^EXPLAIN:\s*/i, "").trim());
                        } else if (curCmd) {
                            if (readingExplain) {
                                curCmd.explainLines.push(l);
                            } else {
                                curCmd.codeLines.push(l);
                            }
                        }
                    }
                    if (curCmd) entries.push(curCmd);

                    for (const entry of entries) {
                        const titleLines = doc.splitTextToSize(entry.title, contentW - 10);
                        const wrappedCode: string[] = [];
                        doc.setFont("courier", "normal");
                        doc.setFontSize(8.2);
                        for (const cl of entry.codeLines) {
                            const split = doc.splitTextToSize(cl, contentW - 12);
                            wrappedCode.push(...split);
                        }
                        doc.setFont("helvetica", "normal");
                        doc.setFontSize(8.8);
                        const explainText = entry.explainLines.join(" ");
                        const wrappedExplain = explainText
                            ? doc.splitTextToSize(explainText, contentW - 12)
                            : [];

                        const headerH = titleLines.length * 4.5 + 4;
                        const codeH = wrappedCode.length > 0 ? wrappedCode.length * 4.1 + 6 : 0;
                        const explainH = wrappedExplain.length > 0 ? wrappedExplain.length * 4.4 + 8 : 0;
                        const totalCardH = headerH + codeH + explainH + 1;

                        // If card fits on a single page, keep it together; otherwise allow normal flow
                        if (totalCardH < bottomLimit - 30) {
                            ensureSpace(totalCardH + 4);
                        } else {
                            ensureSpace(headerH + 18);
                        }

                        // Card title bar
                        doc.setFillColor(241, 245, 249);
                        doc.setDrawColor(203, 213, 225);
                        doc.rect(marginX, y, contentW, headerH, "FD");
                        doc.setFillColor(212, 149, 32);
                        doc.rect(marginX, y, 2.2, headerH, "F");
                        doc.setFont("helvetica", "bold");
                        doc.setFontSize(8.8);
                        doc.setTextColor(15, 23, 42);
                        doc.text(titleLines, marginX + 5.5, y + 5.1);
                        y += headerH;

                        // Dark terminal code box
                        if (wrappedCode.length > 0) {
                            let codeIdx = 0;
                            while (codeIdx < wrappedCode.length) {
                                const availLines = Math.max(1, Math.floor((bottomLimit - y - 6) / 4.1));
                                const chunk = wrappedCode.slice(codeIdx, codeIdx + availLines);
                                const chunkH = chunk.length * 4.1 + 5.5;
                                ensureSpace(chunkH);
                                doc.setFillColor(15, 23, 42);
                                doc.rect(marginX, y, contentW, chunkH, "F");
                                doc.setFont("courier", "normal");
                                doc.setFontSize(8.2);
                                doc.setTextColor(226, 232, 240);
                                let cy = y + 4.5;
                                for (const cl of chunk) {
                                    doc.text(cl, marginX + 5.5, cy);
                                    cy += 4.1;
                                }
                                y += chunkH;
                                codeIdx += chunk.length;
                                if (codeIdx < wrappedCode.length) {
                                    doc.addPage();
                                    drawHeader(true);
                                    y = 26;
                                }
                            }
                        }

                        // Explanation box
                        if (wrappedExplain.length > 0) {
                            const exH = wrappedExplain.length * 4.4 + 7.5;
                            ensureSpace(exH + 2);
                            doc.setFillColor(255, 251, 235);
                            doc.setDrawColor(253, 230, 138);
                            doc.rect(marginX, y, contentW, exH, "FD");
                            doc.setFont("helvetica", "bold");
                            doc.setFontSize(7.5);
                            doc.setTextColor(146, 64, 14);
                            doc.text("WHAT IT DOES:", marginX + 5.5, y + 4.6);
                            doc.setFont("helvetica", "normal");
                            doc.setFontSize(8.6);
                            doc.setTextColor(51, 65, 85);
                            doc.text(wrappedExplain, marginX + 5.5, y + 9.2);
                            y += exH;
                        }

                        y += 5;
                    }
                    y += 2;
                } else if (block.kind === "DELIVERABLES") {
                    const itemWrapped = block.lines.map((l) =>
                        doc.splitTextToSize(l.replace(/^\[[ x]?\]\s*|^[-*]\s*/i, ""), contentW - 14)
                    );
                    const totalH = 12 + itemWrapped.reduce((acc, arr) => acc + arr.length * 4.8 + 2.2, 0);
                    ensureSpace(totalH + 4);

                    doc.setFillColor(248, 250, 252);
                    doc.setDrawColor(203, 213, 225);
                    doc.roundedRect(marginX, y, contentW, totalH, 2, 2, "FD");

                    doc.setFont("helvetica", "bold");
                    doc.setFontSize(9);
                    doc.setTextColor(10, 25, 47);
                    doc.text(block.heading, marginX + 5, y + 6.5);

                    let cy = y + 12.5;
                    doc.setFont("helvetica", "normal");
                    doc.setFontSize(9.2);
                    doc.setTextColor(30, 41, 59);
                    for (const linesArr of itemWrapped) {
                        doc.setDrawColor(100, 116, 139);
                        doc.setFillColor(255, 255, 255);
                        doc.rect(marginX + 5, cy - 3.1, 3.6, 3.6, "FD");
                        doc.text(linesArr, marginX + 11, cy);
                        cy += linesArr.length * 4.8 + 2.2;
                    }
                    y += totalH + 6;
                } else {
                    ensureSpace(12);
                    doc.setFont("helvetica", "bold");
                    doc.setFontSize(9.5);
                    doc.setTextColor(10, 25, 47);
                    doc.text(block.heading, marginX, y + 3);
                    y += 7;
                    doc.setFont("helvetica", "normal");
                    doc.setFontSize(9.2);
                    doc.setTextColor(51, 65, 85);
                    for (const l of block.lines) {
                        const wrapped = doc.splitTextToSize(l, contentW);
                        ensureSpace(wrapped.length * 4.7 + 2);
                        doc.text(wrapped, marginX, y);
                        y += wrapped.length * 4.7 + 1.8;
                    }
                    y += 4;
                }
            }

            // Add branded footer on every page
            const totalPages = doc.getNumberOfPages();
            for (let p = 1; p <= totalPages; p++) {
                doc.setPage(p);
                doc.setDrawColor(226, 232, 240);
                doc.line(marginX, pageH - 13, marginX + contentW, pageH - 13);
                doc.setFont("helvetica", "normal");
                doc.setFontSize(7.5);
                doc.setTextColor(100, 116, 139);
                doc.text(
                    "TejasKP AI Software  |  Office Timing: 10:30 AM - 4:30 PM (Mon-Fri)  |  Makarpura GIDC, Vadodara",
                    marginX,
                    pageH - 8.5
                );
                doc.text(`Page ${p} of ${totalPages}`, marginX + contentW, pageH - 8.5, { align: "right" });
            }

            doc.save(`${safeName}_Brief.pdf`);
        } catch (err) {
            console.error("Brief PDF generation failed:", err);
        }
    };

    const priorityStyle: Record<string, string> = {
        HIGH: "bg-rose-50 text-rose-700 border-rose-200",
        MEDIUM: "bg-amber-50 text-amber-800 border-amber-200",
        LOW: "bg-slate-100 text-slate-600 border-slate-200",
    };

    const statusStyle: Record<string, string> = {
        DONE: "bg-emerald-50 text-emerald-700 border-emerald-200",
        IN_PROGRESS: "bg-blue-50 text-blue-700 border-blue-200",
        REVIEW: "bg-purple-50 text-purple-700 border-purple-200",
        TODO: "bg-amber-50 text-amber-800 border-amber-200",
    };

    return (
        <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-xs space-y-4">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                <div>
                    <h3 className="text-base font-bold text-slate-900 flex items-center gap-2 flex-wrap">
                        <ClipboardList className="w-4 h-4 text-amber-600" />
                        <span>My Track Tasks</span>
                        {activeTasks.length > 0 && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200">
                                {activeTasks.length} ACTIVE
                            </span>
                        )}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                        Start task, upload your PDF/PPT proof, and mark completed to unlock the next level
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={fetchMyTasks}
                        className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-amber-700 hover:bg-amber-50 transition-colors cursor-pointer"
                        title="Refresh Tasks"
                    >
                        <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
                    </button>

                    {compact && onViewAllClick ? (
                        <button
                            type="button"
                            onClick={onViewAllClick}
                            className="text-xs font-bold text-amber-600 hover:underline cursor-pointer"
                        >
                            View All ({tasks.length}) →
                        </button>
                    ) : (
                        <div className="flex bg-slate-100 p-0.5 rounded-lg border border-slate-200/80 text-[11px] font-semibold">
                            {(["ACTIVE", "ALL", "DONE"] as const).map((tab) => (
                                <button
                                    key={tab}
                                    type="button"
                                    onClick={() => setFilterTab(tab)}
                                    className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                                        filterTab === tab
                                            ? "bg-white text-slate-900 shadow-2xs font-bold"
                                            : "text-slate-500 hover:text-slate-800"
                                    }`}
                                >
                                    {tab === "ACTIVE"
                                        ? `Active (${activeTasks.length})`
                                        : tab === "DONE"
                                        ? `Done (${completedTasks.length})`
                                        : `All (${tasks.length})`}
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Feedback Banner */}
            {feedback && (
                <div
                    className={`p-3 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
                        feedback.type === "success"
                            ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                            : "bg-rose-50 border-rose-200 text-rose-700"
                    }`}
                >
                    {feedback.type === "success" ? (
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                    ) : (
                        <AlertCircle className="w-4 h-4 shrink-0" />
                    )}
                    <span>{feedback.text}</span>
                </div>
            )}

            {/* First Day Starter PDFs uploaded by Admin for this domain */}
            {firstDayPdfs.length > 0 && (
                <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-4 space-y-3">
                    <div className="flex items-center gap-2 text-xs font-extrabold text-amber-900 uppercase tracking-wider">
                        <BookOpen className="w-4 h-4 text-amber-600" />
                        <span>First Day Starter PDFs ({firstDayPdfs.length})</span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                        {firstDayPdfs.map((pdf) => (
                            <div
                                key={pdf.id}
                                className="bg-white border border-amber-200/90 rounded-xl px-3 py-2.5 flex flex-wrap items-center justify-between gap-2"
                            >
                                <div className="flex items-center gap-2.5 min-w-0">
                                    <div className="w-8 h-8 rounded-lg bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center shrink-0">
                                        <FileText className="w-4 h-4" />
                                    </div>
                                    <div className="min-w-0">
                                        <p className="text-xs font-bold text-slate-900 truncate">{pdf.title}</p>
                                        <p className="text-[10px] text-slate-500 truncate">{pdf.fileName}</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                    <button
                                        type="button"
                                        onClick={() => setPreviewPdf({ fileName: pdf.fileName, fileUrl: pdf.fileData })}
                                        className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-[10px] font-bold cursor-pointer inline-flex items-center gap-1"
                                    >
                                        <Eye className="w-3 h-3" />
                                        View
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            handleDownloadPdf({
                                                id: pdf.id,
                                                fileName: pdf.fileName,
                                                fileUrl: pdf.fileData,
                                            })
                                        }
                                        className="px-2 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-[10px] font-bold cursor-pointer inline-flex items-center gap-1"
                                    >
                                        <Download className="w-3 h-3" />
                                        PDF
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Content */}
            {loading ? (
                <div className="py-10 text-center text-xs text-slate-400">
                    Loading assigned daily tasks...
                </div>
            ) : visibleTasks.length === 0 ? (
                <div className="py-10 text-center rounded-xl bg-slate-50/70 border border-dashed border-slate-200">
                    <ClipboardList className="w-6 h-6 text-slate-400 mx-auto mb-2" />
                    <p className="text-xs font-semibold text-slate-700">No tasks assigned right now</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                        When Admin assigns a daily task or uploads a task PDF, it will appear right here.
                    </p>
                </div>
            ) : (
                <div className="space-y-3">
                    {visibleTasks.map((task) => {
                        const isActive = task.status !== "DONE";
                        const pdfs = (task.attachments || []).filter((a) => a.fileUrl);
                        const proofUploaded = (task.attachments || []).some(
                            (a) => a.fileType === "submission_pdf" || a.fileType === "submission_ppt"
                        );
                        const draft = proofDrafts[task.id];
                        return (
                            <div
                                key={task.id}
                                className={`p-4 rounded-xl border transition-all ${
                                    isActive
                                        ? "bg-amber-50/35 border-amber-300/80 shadow-2xs"
                                        : "bg-slate-50/60 border-slate-200/90"
                                }`}
                            >
                                <div className="flex flex-wrap items-start justify-between gap-2">
                                    <div className="space-y-1 min-w-0 flex-1">
                                        <div className="flex flex-wrap items-center gap-1.5">
                                            {isActive && (
                                                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-amber-500 text-slate-950 uppercase tracking-wider">
                                                    Current Task
                                                </span>
                                            )}
                                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-white text-slate-700 border border-slate-200 uppercase">
                                                {task.projectName || "Daily Task"}
                                            </span>
                                            <span
                                                className={`text-[10px] font-bold px-2 py-0.5 rounded border uppercase ${
                                                    priorityStyle[task.priority] || priorityStyle.MEDIUM
                                                }`}
                                            >
                                                {task.priority}
                                            </span>
                                        </div>

                                        <h4 className="font-bold text-slate-900 text-sm leading-snug pt-0.5">
                                            {task.title}
                                        </h4>
                                    </div>

                                    <span
                                        className={`text-[10px] font-bold px-2.5 py-1 rounded-full border uppercase shrink-0 ${
                                            statusStyle[task.status] || statusStyle.TODO
                                        }`}
                                    >
                                        {task.status.replace("_", " ")}
                                    </span>
                                </div>

                                <div className="mt-2.5 flex items-center gap-2 text-xs text-slate-500">
                                    <FileText className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                                    <span>Click <strong>Download Brief PDF</strong> below for full practical steps &amp; code.</span>
                                </div>

                                {/* Attached PDFs from Admin */}
                                {pdfs.length > 0 && (
                                    <div className="mt-3 space-y-2">
                                        {pdfs.map((att) => (
                                            <div
                                                key={att.id}
                                                className="flex flex-wrap items-center justify-between gap-2 bg-white border border-slate-200 rounded-xl px-3 py-2 shadow-2xs"
                                            >
                                                <div className="flex items-center gap-2 min-w-0">
                                                    <div className="w-8 h-8 rounded-lg bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center shrink-0">
                                                        <FileText className="w-4 h-4" />
                                                    </div>
                                                    <div className="min-w-0">
                                                        <p className="text-xs font-bold text-slate-800 truncate">
                                                            {att.fileName}
                                                        </p>
                                                        <p className="text-[10px] text-slate-400">
                                                            {att.fileType === "submission_pdf" || att.fileType === "submission_ppt"
                                                                ? "Your Uploaded Proof Submission"
                                                                : att.fileType === "first_day_pdf"
                                                                ? "First Day Starter PDF"
                                                                : "Admin Task PDF Document"}
                                                        </p>
                                                    </div>
                                                </div>

                                                <div className="flex items-center gap-1.5 shrink-0">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setPreviewPdf({
                                                                fileName: att.fileName,
                                                                fileUrl: att.fileUrl,
                                                            })
                                                        }
                                                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-bold transition-colors cursor-pointer"
                                                    >
                                                        <Eye className="w-3.5 h-3.5" />
                                                        <span>View PDF</span>
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleDownloadPdf(att)}
                                                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-bold transition-colors cursor-pointer"
                                                    >
                                                        <Download className="w-3.5 h-3.5" />
                                                        <span>Download</span>
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                {/* Upload PPT / PDF Proof Box (required to unlock next level) */}
                                {task.status !== "DONE" && (
                                    <div className="mt-3 pt-3 border-t border-slate-200/70">
                                        <label className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-2 border-dashed border-amber-300/90 bg-white hover:bg-amber-50/40 rounded-xl px-3.5 py-2.5 cursor-pointer transition-colors">
                                            <input
                                                type="file"
                                                accept=".pdf,.ppt,.pptx,application/pdf,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation"
                                                className="hidden"
                                                onChange={(e) => handleProofFileSelect(task.id, e.target.files?.[0] || null)}
                                            />
                                            <div className="flex items-center gap-2 min-w-0">
                                                <UploadCloud className="w-4 h-4 text-amber-600 shrink-0" />
                                                <span className="text-xs font-semibold text-slate-700 truncate">
                                                    {draft
                                                        ? `Ready to submit: ${draft.fileName}`
                                                        : proofUploaded
                                                        ? "Proof already uploaded (click to add another PDF/PPT)"
                                                        : "Upload completed work (PDF or PPT) to unlock next task"}
                                                </span>
                                            </div>
                                            <span className="text-[10px] font-bold px-2.5 py-1 rounded-lg bg-amber-100 text-amber-800 border border-amber-200 shrink-0 self-start sm:self-auto">
                                                Choose PDF / PPT
                                            </span>
                                        </label>
                                    </div>
                                )}

                                {/* Bottom Meta & Intern Status Actions */}
                                <div className="mt-3 pt-2.5 border-t border-slate-200/70 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                                    <div className="flex items-center gap-3 text-slate-500 font-medium">
                                        <span className="inline-flex items-center gap-1">
                                            <Calendar className="w-3.5 h-3.5 text-amber-600" />
                                            Assigned: {task.deadline || todayStr}
                                        </span>
                                        <button
                                            type="button"
                                            onClick={() => handleDownloadBriefPdf(task)}
                                            className="inline-flex items-center gap-1 text-amber-700 hover:text-amber-800 font-bold hover:underline cursor-pointer"
                                        >
                                            <Download className="w-3 h-3" />
                                            <span>Download Brief PDF</span>
                                        </button>
                                    </div>

                                    <div className="flex items-center gap-2">
                                        {task.status === "TODO" && (
                                            <button
                                                type="button"
                                                disabled={updatingId === task.id}
                                                onClick={() => handleStatusChange(task, "IN_PROGRESS")}
                                                className="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 font-bold transition-colors cursor-pointer disabled:opacity-50"
                                            >
                                                {updatingId === task.id ? "Starting..." : "Start Task"}
                                            </button>
                                        )}
                                        {task.status !== "DONE" ? (
                                            <button
                                                type="button"
                                                disabled={updatingId === task.id}
                                                onClick={() => handleStatusChange(task, "DONE")}
                                                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold transition-colors cursor-pointer disabled:opacity-50 ${
                                                    draft || proofUploaded
                                                        ? "bg-emerald-600 hover:bg-emerald-500 text-white"
                                                        : "bg-slate-200 text-slate-600 hover:bg-slate-300"
                                                }`}
                                                title={draft || proofUploaded ? "Complete & unlock next task" : "Upload PDF or PPT proof first"}
                                            >
                                                <CheckCircle2 className="w-3.5 h-3.5" />
                                                <span>
                                                    {updatingId === task.id ? "Submitting..." : "Mark as Completed"}
                                                </span>
                                            </button>
                                        ) : (
                                            <span className="inline-flex items-center gap-1 text-emerald-700 font-bold">
                                                <CheckCircle2 className="w-3.5 h-3.5" />
                                                Completed
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Inline PDF Preview Modal */}
            {previewPdf && (
                <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl w-full max-w-4xl h-[85vh] flex flex-col shadow-2xl overflow-hidden border border-slate-200">
                        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
                            <div className="flex items-center gap-2 min-w-0">
                                <FileText className="w-4 h-4 text-rose-600 shrink-0" />
                                <h4 className="font-bold text-sm text-slate-900 truncate">
                                    {previewPdf.fileName}
                                </h4>
                            </div>
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() =>
                                        handleDownloadPdf({
                                            id: "preview",
                                            fileName: previewPdf.fileName,
                                            fileUrl: previewPdf.fileUrl,
                                        })
                                    }
                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer"
                                >
                                    <Download className="w-3.5 h-3.5" />
                                    <span>Download PDF</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setPreviewPdf(null)}
                                    className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-200/70 cursor-pointer"
                                >
                                    <X className="w-5 h-5" />
                                </button>
                            </div>
                        </div>
                        <div className="flex-1 bg-slate-100">
                            <iframe
                                src={previewPdf.fileUrl}
                                title={previewPdf.fileName}
                                className="w-full h-full border-0"
                            />
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
