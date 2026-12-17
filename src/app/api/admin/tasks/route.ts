import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const userId = searchParams.get("userId");

        const tasks = await prisma.task.findMany({
            where: userId ? { assignedToId: userId } : {},
            include: {
                assignedTo: {
                    select: {
                        id: true,
                        name: true,
                        photoUrl: true,
                        role: true,
                        department: true,
                        course: true,
                    }
                },
                history: true,
                comments: {
                    orderBy: { createdAt: 'desc' }
                },
                attachments: true
            },
            orderBy: { createdAt: 'desc' }
        });

        return NextResponse.json({ success: true, tasks });
    } catch (error) {
        console.error("Error fetching tasks:", error);
        return NextResponse.json({ success: false, error: "Internal Server Error" }, { status: 500 });
    }
}

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const {
            title,
            description,
            projectName,
            priority,
            deadline,
            assignedToId,
            targetMode = "SINGLE", // "SINGLE" | "ALL_INTERNS" | "DOMAIN"
            targetDomain = "",
            pdfName,
            pdfData,
        } = body;

        if (!title) {
            return NextResponse.json({ success: false, error: "Task title is required" }, { status: 400 });
        }

        // Resolve target users
        let targetUserIds: string[] = [];

        if (targetMode === "ALL_INTERNS") {
            const interns = await prisma.user.findMany({
                where: {
                    role: "STUDENT",
                    status: { not: "BLOCKED" }
                },
                select: { id: true }
            });
            targetUserIds = interns.map(u => u.id);
        } else if (targetMode === "DOMAIN" && targetDomain) {
            const domainUsers = await prisma.user.findMany({
                where: {
                    role: "STUDENT",
                    status: { not: "BLOCKED" },
                    OR: [
                        { department: { contains: targetDomain } },
                        { course: { contains: targetDomain } }
                    ]
                },
                select: { id: true }
            });
            targetUserIds = domainUsers.map(u => u.id);
        } else if (assignedToId) {
            targetUserIds = [assignedToId];
        }

        if (targetUserIds.length === 0) {
            return NextResponse.json(
                { success: false, error: "No matching interns or assignee found for this selection" },
                { status: 400 }
            );
        }

        const taskDate = deadline || new Date().toISOString().split("T")[0];
        const hasPdf = Boolean(pdfName && pdfData);

        const createdTasks = [];
        for (const uid of targetUserIds) {
            const created = await prisma.task.create({
                data: {
                    title,
                    description: description || "",
                    projectName: projectName || "Daily Task",
                    priority: priority || "MEDIUM",
                    deadline: taskDate,
                    assignedToId: uid,
                    status: "TODO",
                    attachments: hasPdf
                        ? {
                              create: {
                                  fileName: pdfName,
                                  fileUrl: pdfData,
                                  fileType: "pdf",
                              },
                          }
                        : undefined,
                    history: {
                        create: {
                            change: hasPdf
                                ? `Task assigned with PDF (${pdfName})`
                                : "Task created and assigned",
                            updatedBy: "Admin",
                        },
                    },
                },
                include: {
                    attachments: true,
                },
            });
            createdTasks.push(created);

            // Best-effort notification for the intern
            try {
                await prisma.notification.create({
                    data: {
                        userId: uid,
                        title: `New Daily Task: ${title}`,
                        message: `Assigned for ${taskDate}${hasPdf ? ` (PDF attached: ${pdfName})` : ""}`,
                    },
                });
            } catch (notifErr) {
                console.warn("Task notification skipped:", notifErr);
            }
        }

        return NextResponse.json({
            success: true,
            count: createdTasks.length,
            task: createdTasks[0],
            tasks: createdTasks,
        });
    } catch (error) {
        console.error("Error creating task:", error);
        return NextResponse.json({ success: false, error: "Internal Server Error" }, { status: 500 });
    }
}

export async function DELETE(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const taskId = searchParams.get("taskId");

        if (!taskId) {
            return NextResponse.json({ success: false, error: "Task ID is required" }, { status: 400 });
        }

        await prisma.task.delete({
            where: { id: taskId }
        });

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("Error deleting task:", error);
        return NextResponse.json({ success: false, error: "Internal Server Error" }, { status: 500 });
    }
}
