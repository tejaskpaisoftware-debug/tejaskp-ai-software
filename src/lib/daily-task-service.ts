import { prisma } from "@/lib/prisma";
import { adminTransporter, ADMIN_SENDER_IDENTITY } from "@/lib/admin-mailer";
import {
    CurriculumTrack,
    DomainKey,
    RoadmapDayTemplate,
    calculateWorkingDayNumber,
    getCurriculumForTrack,
    getDomainLabel,
    getISTDateString,
    getTrackLabel,
    isWeekendDateStr,
    matchDomainKey,
    resolveCurriculumTrack,
} from "@/lib/daily-task-curriculum";

let tableInitialized = false;

/**
 * Ensures `daily_task_templates` exists in both PostgreSQL (Vercel) and SQLite (local).
 */
export async function ensureRoadmapTableExists() {
    if (tableInitialized) return;
    await prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS "daily_task_templates" (
            "id" TEXT PRIMARY KEY,
            "domainKey" TEXT NOT NULL,
            "dayNumber" INTEGER NOT NULL,
            "title" TEXT NOT NULL,
            "priority" TEXT NOT NULL DEFAULT 'MEDIUM',
            "estimatedHours" TEXT NOT NULL DEFAULT '6 Hours (10:30 AM – 4:30 PM)',
            "description" TEXT NOT NULL,
            "pdfName" TEXT,
            "pdfData" TEXT,
            "updatedAt" TEXT NOT NULL
        )
    `);
    tableInitialized = true;
}

export async function getDomainRoadmap(
    domainKey: DomainKey,
    track: CurriculumTrack = "INTERMEDIATE"
): Promise<RoadmapDayTemplate[]> {
    await ensureRoadmapTableExists();
    const defaults = getCurriculumForTrack(domainKey, track);
    const mergedMap = new Map<number, RoadmapDayTemplate>();

    for (const item of defaults) {
        mergedMap.set(item.dayNumber, { ...item });
    }

    if (track === "INTERMEDIATE") {
        try {
            // @ts-ignore
            const rows: any[] = await prisma.$queryRaw`
                SELECT "domainKey", "dayNumber", "title", "priority", "estimatedHours", "description", "pdfName", "pdfData"
                FROM "daily_task_templates"
                WHERE "domainKey" = ${domainKey}
                ORDER BY "dayNumber" ASC
            `;

            for (const row of rows) {
                const dayNum = Number(row.dayNumber);
                mergedMap.set(dayNum, {
                    domainKey,
                    track,
                    dayNumber: dayNum,
                    title: row.title,
                    priority: (row.priority as "HIGH" | "MEDIUM" | "LOW") || "MEDIUM",
                    estimatedHours: row.estimatedHours || "6 Hours (10:30 AM - 4:30 PM)",
                    description: row.description,
                    pdfName: row.pdfName || null,
                    pdfData: row.pdfData || null,
                });
            }
        } catch (e) {
            console.warn("Failed to read roadmap overrides:", e);
        }
    }

    return Array.from(mergedMap.values()).sort((a, b) => a.dayNumber - b.dayNumber);
}

export async function upsertRoadmapDay(input: RoadmapDayTemplate) {
    await ensureRoadmapTableExists();
    const id = `${input.domainKey}_DAY_${input.dayNumber}`;
    const nowIso = new Date().toISOString();

    // Cross-DB safe upsert: delete then insert inside raw queries
    // @ts-ignore
    await prisma.$executeRaw`DELETE FROM "daily_task_templates" WHERE "id" = ${id}`;
    // @ts-ignore
    await prisma.$executeRaw`
        INSERT INTO "daily_task_templates" (
            "id", "domainKey", "dayNumber", "title", "priority", "estimatedHours", "description", "pdfName", "pdfData", "updatedAt"
        ) VALUES (
            ${id},
            ${input.domainKey},
            ${Number(input.dayNumber)},
            ${input.title},
            ${input.priority || "MEDIUM"},
            ${input.estimatedHours || "6 Hours (10:30 AM – 4:30 PM)"},
            ${input.description},
            ${input.pdfName || null},
            ${input.pdfData || null},
            ${nowIso}
        )
    `;

    return { id, ...input, updatedAt: nowIso };
}

export async function deleteRoadmapOverride(domainKey: DomainKey, dayNumber: number) {
    await ensureRoadmapTableExists();
    const id = `${domainKey}_DAY_${dayNumber}`;
    // @ts-ignore
    await prisma.$executeRaw`DELETE FROM "daily_task_templates" WHERE "id" = ${id}`;
}

function escapeHtml(text: string): string {
    return text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

async function sendDailyTaskEmail(params: {
    to: string;
    internName: string;
    domainLabel: string;
    dayNumber: number;
    taskDate: string;
    title: string;
    estimatedHours: string;
    description: string;
    pdfName?: string | null;
    pdfData?: string | null;
}): Promise<boolean> {
    if (!params.to || !params.to.includes("@")) return false;

    const attachments: any[] = [];
    if (params.pdfName && params.pdfData && params.pdfData.includes("base64,")) {
        attachments.push({
            filename: params.pdfName,
            content: params.pdfData.split("base64,")[1],
            encoding: "base64",
        });
    }

    const htmlDesc = escapeHtml(params.description).replace(/\n/g, "<br/>");

    try {
        await adminTransporter.sendMail({
            from: ADMIN_SENDER_IDENTITY,
            to: params.to,
            subject: `[Day ${params.dayNumber} • ${params.domainLabel}] Today's Task - ${params.title}`,
            text: `Hello ${params.internName},\n\nYour Day ${params.dayNumber} (${params.domainLabel}) task for ${params.taskDate} has been assigned.\n\nTitle: ${params.title}\nEffort: ${params.estimatedHours}\n\n${params.description}\n\nLogin to your Interns Portal to view details & submit updates.\n\nRegards,\nTejasKP AI Software`,
            html: `
                <div style="font-family: Arial, sans-serif; color: #1e293b; line-height: 1.6; max-width: 640px; margin: auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; background: #ffffff;">
                    <div style="background: #0A192F; padding: 20px 24px; border-bottom: 3px solid #D49520;">
                        <h2 style="margin: 0; color: #ffffff; font-size: 18px; letter-spacing: 0.5px;">TEJASKP AI SOFTWARE</h2>
                        <p style="margin: 4px 0 0; color: #fbbf24; font-size: 12px; font-weight: bold;">
                            DAILY AUTOMATIC TASK • DAY ${params.dayNumber} (${escapeHtml(params.domainLabel)})
                        </p>
                    </div>
                    <div style="padding: 24px;">
                        <p style="margin-top: 0;">Dear <strong>${escapeHtml(params.internName)}</strong>,</p>
                        <p>Good morning! Your step-by-step full-day task for <strong>${escapeHtml(params.taskDate)}</strong> is now active on your Interns Portal.</p>

                        <div style="background: #f8fafc; border-left: 4px solid #D49520; padding: 14px 16px; border-radius: 6px; margin: 16px 0;">
                            <p style="margin: 0 0 6px; font-size: 15px; font-weight: bold; color: #0f172a;">${escapeHtml(params.title)}</p>
                            <p style="margin: 0; font-size: 12px; color: #475569;">
                                <strong>Domain:</strong> ${escapeHtml(params.domainLabel)} &nbsp;|&nbsp;
                                <strong>Duration:</strong> ${escapeHtml(params.estimatedHours)}
                            </p>
                        </div>

                        <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; font-size: 13px; color: #334155;">
                            ${htmlDesc}
                        </div>

                        ${params.pdfName ? `<p style="margin-top: 14px; font-size: 12px; color: #b45309;"><strong>📎 Attached Task PDF:</strong> ${escapeHtml(params.pdfName)}</p>` : ""}

                        <div style="margin-top: 22px; text-align: center;">
                            <a href="https://tejaskp.in/login" style="display: inline-block; background: #f59e0b; color: #0f172a; font-weight: bold; padding: 10px 22px; border-radius: 8px; text-decoration: none; font-size: 13px;">
                                Open Interns Portal →
                            </a>
                        </div>
                    </div>
                    <div style="background: #f8fafc; padding: 14px 24px; border-top: 1px solid #e2e8f0; font-size: 11px; color: #64748b; text-align: center;">
                        TejasKP AI Software • Office Timing: 10:30 AM to 4:30 PM (Mon–Fri) • Makarpura GIDC, Vadodara
                    </div>
                </div>
            `,
            attachments,
        });
        return true;
    } catch (err) {
        console.warn(`Email skipped/failed for ${params.to}:`, err);
        return false;
    }
}

export interface AutoAssignUserResult {
    userId: string;
    name: string;
    assigned: boolean;
    reason?: string;
    dayNumber?: number;
    domain?: string;
    emailSent?: boolean;
}

/**
 * Ensures a single intern has received today's automatic domain-wise task.
 * Safe against weekends (Sat/Sun) and duplicate runs on the same day.
 */
export async function assignTodayAutoTaskForUser(
    user: {
        id: string;
        name: string | null;
        email: string | null;
        role: string;
        status: string;
        department: string | null;
        course: string | null;
        joiningDate: string | null;
        createdAt: Date;
    },
    options: { sendEmail?: boolean; targetDateStr?: string } = {}
): Promise<AutoAssignUserResult> {
    const todayStr = options.targetDateStr || getISTDateString();
    const shouldEmail = options.sendEmail !== false;

    if (user.role !== "STUDENT" || user.status === "BLOCKED" || user.status === "PENDING") {
        return { userId: user.id, name: user.name || "Intern", assigned: false, reason: "Not an active intern" };
    }

    if (isWeekendDateStr(todayStr)) {
        return { userId: user.id, name: user.name || "Intern", assigned: false, reason: "Weekend skipped (Sat/Sun)" };
    }

    const startDateStr = user.joiningDate || user.createdAt.toISOString().split("T")[0];
    const dayNumber = calculateWorkingDayNumber(startDateStr, todayStr);
    if (dayNumber <= 0) {
        return { userId: user.id, name: user.name || "Intern", assigned: false, reason: "Joining date is in the future" };
    }

    // Deduplicate: check if today's auto-task already exists for this intern
    const existingToday = await prisma.task.findFirst({
        where: {
            assignedToId: user.id,
            deadline: todayStr,
            projectName: { startsWith: "Auto Daily" },
        },
        select: { id: true },
    });

    if (existingToday) {
        return {
            userId: user.id,
            name: user.name || "Intern",
            assigned: false,
            reason: "Already assigned today",
            dayNumber,
        };
    }

    const domainKey = matchDomainKey(user.department, user.course);
    const domainLabel = getDomainLabel(domainKey);
    const track = resolveCurriculumTrack(startDateStr);
    const trackLabel = getTrackLabel(track);
    const roadmap = await getDomainRoadmap(domainKey, track);

    if (roadmap.length === 0) {
        return { userId: user.id, name: user.name || "Intern", assigned: false, reason: "Empty domain roadmap" };
    }

    const template = roadmap[(dayNumber - 1) % roadmap.length];
    const resolvedTitle =
        dayNumber <= roadmap.length
            ? template.title
            : `Day ${dayNumber}: ${template.title.replace(/^Day \d+:\s*/i, "")} (Extended Practice)`;

    const hasPdf = Boolean(template.pdfName && template.pdfData);

    await prisma.task.create({
        data: {
            title: resolvedTitle,
            description: template.description,
            projectName: `Auto Daily - Day ${dayNumber} - ${domainLabel} (${track === "FOUNDATION" ? "Basic" : "Intermediate"})`,
            priority: template.priority || "MEDIUM",
            deadline: todayStr,
            assignedToId: user.id,
            status: "TODO",
            attachments: hasPdf
                ? {
                      create: {
                          fileName: template.pdfName!,
                          fileUrl: template.pdfData!,
                          fileType: "pdf",
                      },
                  }
                : undefined,
            history: {
                create: {
                    change: `Auto-assigned Day ${dayNumber} (${domainLabel} - ${trackLabel}) daily task`,
                    updatedBy: "System Auto-Scheduler",
                },
            },
        },
    });

    // Dashboard Bell Notification
    try {
        await prisma.notification.create({
            data: {
                userId: user.id,
                title: `Today's Task (Day ${dayNumber} • ${domainLabel})`,
                message: `${resolvedTitle} (${template.estimatedHours})${hasPdf ? ` — PDF attached: ${template.pdfName}` : ""}`,
            },
        });
    } catch (notifErr) {
        console.warn("Notification creation skipped:", notifErr);
    }

    // Email Notification
    let emailSent = false;
    if (shouldEmail && user.email) {
        emailSent = await sendDailyTaskEmail({
            to: user.email,
            internName: user.name || "Intern",
            domainLabel,
            dayNumber,
            taskDate: todayStr,
            title: resolvedTitle,
            estimatedHours: template.estimatedHours,
            description: template.description,
            pdfName: template.pdfName,
            pdfData: template.pdfData,
        });
    }

    return {
        userId: user.id,
        name: user.name || "Intern",
        assigned: true,
        dayNumber,
        domain: domainLabel,
        emailSent,
    };
}

/**
 * Runs daily auto-assignment across all active interns.
 */
export async function runDailyAutoTasksForAllInterns(options: { sendEmail?: boolean } = {}) {
    const todayStr = getISTDateString();

    if (isWeekendDateStr(todayStr)) {
        return {
            success: true,
            skippedWeekend: true,
            date: todayStr,
            message: "Today is Saturday/Sunday (Weekend). Daily auto-tasks are skipped.",
            assignedCount: 0,
            emailCount: 0,
            alreadyAssignedCount: 0,
            results: [],
        };
    }

    const activeInterns = await prisma.user.findMany({
        where: {
            role: "STUDENT",
            status: "ACTIVE",
        },
        select: {
            id: true,
            name: true,
            email: true,
            role: true,
            status: true,
            department: true,
            course: true,
            joiningDate: true,
            createdAt: true,
        },
    });

    const results: AutoAssignUserResult[] = [];
    for (const intern of activeInterns) {
        const res = await assignTodayAutoTaskForUser(intern, {
            sendEmail: options.sendEmail !== false,
            targetDateStr: todayStr,
        });
        results.push(res);
    }

    const assignedCount = results.filter((r) => r.assigned).length;
    const emailCount = results.filter((r) => r.emailSent).length;
    const alreadyAssignedCount = results.filter((r) => r.reason === "Already assigned today").length;

    return {
        success: true,
        skippedWeekend: false,
        date: todayStr,
        totalInterns: activeInterns.length,
        assignedCount,
        emailCount,
        alreadyAssignedCount,
        results,
    };
}
