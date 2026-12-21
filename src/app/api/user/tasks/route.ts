import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { matchDomainKey } from "@/lib/daily-task-curriculum";
import { getFirstDayPdfs } from "@/lib/first-day-service";
import { ensureFirstTaskForIntern, unlockNextSequentialTask } from "@/lib/sequential-task-service";

const ALLOWED_PROOF_EXTENSIONS = new Set(["pdf", "ppt", "pptx"]);

function getFileExtension(name: string): string {
    return String(name || "").split(".").pop()?.toLowerCase() || "";
}

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const userId = searchParams.get("userId");

        if (!userId) {
            return NextResponse.json({ success: false, error: "User ID required" }, { status: 400 });
        }

        let firstDayPdfs: any[] = [];
        try {
            const userRecord = await prisma.user.findUnique({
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
            if (userRecord && userRecord.role === "STUDENT") {
                // Only assigns Level 1 if the intern has 0 tasks yet (never auto-adds daily tasks!)
                await ensureFirstTaskForIntern(userRecord);
                const domainKey = matchDomainKey(userRecord.department, userRecord.course);
                firstDayPdfs = await getFirstDayPdfs(domainKey);
            }
        } catch (autoErr) {
            console.warn("First-day track check skipped:", autoErr);
        }

        const tasks = await prisma.task.findMany({
            where: { assignedToId: userId },
            include: {
                history: true,
                comments: {
                    orderBy: { createdAt: "desc" },
                },
                attachments: true,
            },
            orderBy: [{ createdAt: "desc" }],
        });

        return NextResponse.json({ success: true, tasks, firstDayPdfs });
    } catch (error) {
        console.error("Error fetching user tasks:", error);
        return NextResponse.json({ success: false, error: "Internal Server Error" }, { status: 500 });
    }
}

export async function PATCH(request: Request) {
    try {
        const body = await request.json();
        const { taskId, status, comment, fileName, fileUrl } = body;

        if (!taskId) {
            return NextResponse.json({ success: false, error: "Task ID required" }, { status: 400 });
        }

        const existingTask = await prisma.task.findUnique({
            where: { id: taskId },
            include: {
                attachments: true,
                assignedTo: {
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
                },
            },
        });

        if (!existingTask) {
            return NextResponse.json({ success: false, error: "Task not found" }, { status: 404 });
        }

        // Validate uploaded proof file if provided
        const hasNewFile = Boolean(fileUrl && fileName);
        if (hasNewFile) {
            const ext = getFileExtension(fileName);
            if (!ALLOWED_PROOF_EXTENSIONS.has(ext)) {
                return NextResponse.json(
                    { success: false, error: "Only PDF (.pdf) or PPT (.ppt, .pptx) files are allowed as task proof." },
                    { status: 400 }
                );
            }
            if (typeof fileUrl === "string" && fileUrl.length > 14 * 1024 * 1024) {
                return NextResponse.json(
                    { success: false, error: "Uploaded file is too large (max ~10 MB)." },
                    { status: 400 }
                );
            }
        }

        // Gate completion: Intern MUST upload PPT or PDF proof before marking DONE
        if (status === "DONE") {
            const hasExistingProof = existingTask.attachments.some(
                (a) => a.fileType === "submission_pdf" || a.fileType === "submission_ppt"
            );
            if (!hasNewFile && !hasExistingProof) {
                return NextResponse.json(
                    {
                        success: false,
                        error: "Please upload your completed work as a PDF or PPT file before marking this task as completed.",
                    },
                    { status: 400 }
                );
            }
        }

        const updateData: any = {};
        if (status) updateData.status = status;

        const historyCreate = status
            ? {
                  create: {
                      change: hasNewFile
                          ? `Status updated to ${status} (Proof uploaded: ${fileName})`
                          : `Status updated to ${status}`,
                      updatedBy: body.updatedBy || "Intern",
                  },
              }
            : undefined;

        const commentCreate =
            comment && body.userId
                ? {
                      create: {
                          content: comment,
                          userId: body.userId,
                      },
                  }
                : undefined;

        const attachmentCreate = hasNewFile
            ? {
                  create: {
                      fileUrl,
                      fileName,
                      fileType: getFileExtension(fileName) === "pdf" ? "submission_pdf" : "submission_ppt",
                  },
              }
            : undefined;

        const updatedTask = await prisma.task.update({
            where: { id: taskId },
            data: {
                ...updateData,
                history: historyCreate,
                comments: commentCreate,
                attachments: attachmentCreate,
            },
            include: {
                attachments: true,
            },
        });

        // Only unlock next level when this task is marked DONE (with proof validated above)
        let nextTaskUnlocked = false;
        let unlockedTaskTitle: string | null = null;
        let trackCompleted = false;

        if (status === "DONE" && existingTask.status !== "DONE" && existingTask.assignedTo) {
            const unlockRes = await unlockNextSequentialTask(existingTask.assignedTo, {
                id: existingTask.id,
                projectName: existingTask.projectName,
                title: existingTask.title,
            });
            nextTaskUnlocked = Boolean(unlockRes.unlocked);
            unlockedTaskTitle = unlockRes.nextTask?.title || null;
            trackCompleted = Boolean(unlockRes.trackCompleted);
        }

        return NextResponse.json({
            success: true,
            task: updatedTask,
            nextTaskUnlocked,
            unlockedTaskTitle,
            trackCompleted,
        });
    } catch (error) {
        console.error("Error updating task:", error);
        return NextResponse.json({ success: false, error: "Internal Server Error" }, { status: 500 });
    }
}
