import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { jwtVerify } from 'jose';
import { cookies, headers } from 'next/headers';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';
import { unlockNextSequentialTask } from '@/lib/sequential-task-service';
import { cleanupExpiredSubmissionFiles } from '@/lib/submission-cleanup';

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Helper: Get Auth User
async function getAuthUser() {
    const cookieStore = await cookies();
    let token = cookieStore.get('auth_token')?.value;

    if (!token) {
        const headersList = await headers();
        const authHeader = headersList.get('authorization');
        if (authHeader && authHeader.startsWith('Bearer ')) {
            token = authHeader.split(' ')[1];
        }
    }

    if (!token) return null;

    try {
        const secret = new TextEncoder().encode(process.env.JWT_SECRET || 'fallback-secret-key-change-this');
        const { payload } = await jwtVerify(token, secret);
        return payload;
    } catch (e) {
        return null;
    }
}

// Helper: Get Monday of the current week
function getMonday(d: Date) {
    d = new Date(d);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1); // adjust when day is sunday
    const monday = new Date(d.setDate(diff));
    monday.setHours(0, 0, 0, 0);
    return monday.toISOString().split('T')[0];
}

export async function GET(request: Request) {
    const user = await getAuthUser();
    if (!user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    try {
        const userId = user.userId as string;
        try {
            await cleanupExpiredSubmissionFiles();
        } catch (cleanupErr) {
            console.warn("Expired submission cleanup skipped:", cleanupErr);
        }
        const submissions = await prisma.submission.findMany({
            where: { userId: userId },
            orderBy: { weekStartDate: 'desc' }
        });
        return NextResponse.json({ success: true, submissions });
    } catch (error) {
        return NextResponse.json({ success: false, error: "Failed to fetch submissions" }, { status: 500 });
    }
}

export async function POST(request: Request) {
    const user = await getAuthUser();
    if (!user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    try {
        const formData = await request.formData();
        const rawGeneric = (formData as any).get("file");
        const rawPdf = (formData as any).get("pdf");
        const rawExcel = (formData as any).get("excel");
        const genericFile = rawGeneric && typeof rawGeneric !== "string" && rawGeneric.size > 0 ? (rawGeneric as File) : null;
        let pdfFile = rawPdf && typeof rawPdf !== "string" && rawPdf.size > 0 ? (rawPdf as File) : null;
        let excelFile = rawExcel && typeof rawExcel !== "string" && rawExcel.size > 0 ? (rawExcel as File) : null;
        const weekDate = (formData as any).get("weekDate") as string || getMonday(new Date());

        if (genericFile) {
            const ext = path.extname(genericFile.name).toLowerCase();
            if ([".xls", ".xlsx", ".csv"].includes(ext)) {
                excelFile = genericFile;
            } else {
                pdfFile = genericFile;
            }
        }

        if (!pdfFile && !excelFile) {
            return NextResponse.json({ success: false, error: "Please upload a file (PDF, DOC, PPT, or Excel)." }, { status: 400 });
        }

        // --- Deadline Check ---
        // Friday 3:30 PM = 15:30
        const now = new Date();
        const currentDay = now.getDay(); // 0=Sun, 5=Fri
        const currentHour = now.getHours();
        const currentMinute = now.getMinutes();

        // Calculate status
        let status = "SUBMITTED";
        // Simple Logic: If it's Saturday (6) or Sunday (0), it's late. 
        // If it's Friday (5) and > 15:30, it's late.
        // We assume 'weekDate' passed is correct for the current week context. 
        // If user is submitting for PAST weeks, it's definitely late.

        const currentWeekMonday = getMonday(new Date());
        if (weekDate < currentWeekMonday) {
            // Submitting for past week ?? Logic choice: Allow but mark late? Or maybe they just can't?
            status = "LATE";
        } else if (weekDate === currentWeekMonday) {
            if (currentDay > 5 || (currentDay === 0)) {
                status = "LATE";
            } else if (currentDay === 5) {
                if (currentHour > 15 || (currentHour === 15 && currentMinute >= 30)) {
                    status = "LATE";
                }
            }
        }

        // --- Save Files ---
        // Directory: public/uploads/submissions/[weekDate]/[userId]/
        const userId = user.userId as string;

        // Verify User Exists (Fix for FK Violation after DB Reset)
        const dbUser = await prisma.user.findUnique({
            where: { id: userId },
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
        if (!dbUser) {
            return NextResponse.json({ success: false, error: "Session expired. Please logout and login again." }, { status: 401 });
        }

        // Limit to 1 upload per day (per selected date)
        const existingSubmission = await prisma.submission.findFirst({
            where: {
                userId,
                weekStartDate: weekDate,
            },
            select: { id: true },
        });
        if (existingSubmission) {
            return NextResponse.json(
                { success: false, error: `You have already uploaded a task for ${weekDate}. Only 1 upload per day is allowed.` },
                { status: 400 }
            );
        }

        const saveUploadedFile = async (file: File, prefix: string, fallbackExt: string): Promise<string> => {
            const buffer = Buffer.from(await file.arrayBuffer());
            const ext = path.extname(file.name) || fallbackExt;
            const base = path.basename(file.name, ext).replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 40) || prefix;
            const fileName = `${base}_${Date.now()}${ext}`;

            if (!process.env.VERCEL) {
                try {
                    const uploadDir = path.join(process.cwd(), "public/uploads/submissions", weekDate, userId);
                    await mkdir(uploadDir, { recursive: true });
                    await writeFile(path.join(uploadDir, fileName), buffer);
                    return `/uploads/submissions/${weekDate}/${userId}/${fileName}`;
                } catch (fsErr) {
                    console.warn("Filesystem upload fallback to Data URI:", fsErr);
                }
            }

            const mimeType = file.type || (fallbackExt === ".pdf" ? "application/pdf" : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
            const safeOrigName = encodeURIComponent(file.name);
            return `data:${mimeType};name=${safeOrigName};base64,${buffer.toString("base64")}`;
        };

        const relPdfPath = pdfFile ? await saveUploadedFile(pdfFile, "doc", ".pdf") : null;
        const relExcelPath = excelFile ? await saveUploadedFile(excelFile, "data", ".xlsx") : null;

        try {
            await cleanupExpiredSubmissionFiles();
        } catch (cleanupErr) {
            console.warn("Expired submission cleanup skipped:", cleanupErr);
        }

        const submission = await prisma.submission.create({
            data: {
                userId: userId,
                weekStartDate: weekDate,
                pdfPath: relPdfPath,
                excelPath: relExcelPath,
                status: status,
                submittedAt: new Date()
            }
        });

        // Automatically complete active track task & unlock the next sequential task + new PDF
        let nextTaskUnlocked = false;
        let unlockedTaskTitle: string | null = null;
        let trackCompleted = false;

        try {
            const activeTask = await prisma.task.findFirst({
                where: { assignedToId: userId, status: { not: "DONE" } },
                orderBy: { createdAt: "desc" },
                select: { id: true, title: true, projectName: true },
            });

            if (activeTask) {
                const uploadedName = pdfFile?.name || excelFile?.name || "Daily Task";
                await prisma.task.update({
                    where: { id: activeTask.id },
                    data: {
                        status: "DONE",
                        history: {
                            create: {
                                change: `Completed via Daily Task Upload (${uploadedName})`,
                                updatedBy: dbUser.name || "Intern",
                            },
                        },
                    },
                });

                const unlockRes = await unlockNextSequentialTask(dbUser, activeTask);
                nextTaskUnlocked = Boolean(unlockRes.unlocked);
                unlockedTaskTitle = unlockRes.nextTask?.title || null;
                trackCompleted = Boolean(unlockRes.trackCompleted);
            }
        } catch (unlockErr) {
            console.warn("Sequential task auto-unlock skipped:", unlockErr);
        }

        return NextResponse.json({
            success: true,
            submission,
            nextTaskUnlocked,
            unlockedTaskTitle,
            trackCompleted,
        });

    } catch (error: any) {
        console.error("Submission Error:", error);
        return NextResponse.json({ success: false, error: error.message || "Submission failed" }, { status: 500 });
    }
}
