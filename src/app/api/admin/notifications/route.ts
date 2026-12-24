import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
    try {
        const [recentTaskEvents, pendingLeaves, pendingDocs] = await Promise.all([
            prisma.taskHistory.findMany({
                take: 8,
                orderBy: { createdAt: "desc" },
                include: {
                    task: {
                        select: {
                            title: true,
                            assignedTo: { select: { name: true } },
                        },
                    },
                },
            }),
            prisma.leave.findMany({
                where: { status: "PENDING" },
                take: 5,
                orderBy: { createdAt: "desc" },
                include: {
                    user: { select: { name: true } },
                },
            }),
            prisma.studentDocument.findMany({
                take: 5,
                orderBy: { createdAt: "desc" },
                include: {
                    user: { select: { name: true } },
                },
            }),
        ]);

        const items = [
            ...recentTaskEvents.map((ev) => ({
                id: `task_${ev.id}`,
                title: ev.task?.assignedTo?.name ? `Task Update • ${ev.task.assignedTo.name}` : "Task Activity",
                desc: `${ev.change} (${ev.task?.title || "Task"})`,
                createdAt: ev.createdAt.toISOString(),
                href: "/dashboard/admin/tasks",
            })),
            ...pendingLeaves.map((lv) => ({
                id: `leave_${lv.id}`,
                title: `Pending Leave • ${lv.user?.name || "Intern"}`,
                desc: `${lv.type} (${lv.startDate} to ${lv.endDate})`,
                createdAt: lv.createdAt.toISOString(),
                href: "/dashboard/admin/leaves",
            })),
            ...pendingDocs.map((doc) => ({
                id: `doc_${doc.id}`,
                title: `Document Uploaded • ${doc.user?.name || "Intern"}`,
                desc: `${doc.type}: ${doc.fileName || "PDF"}`,
                createdAt: doc.createdAt.toISOString(),
                href: "/dashboard/admin/users",
            })),
        ]
            .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
            .slice(0, 12);

        return NextResponse.json({ success: true, notifications: items });
    } catch (error) {
        console.error("GET /api/admin/notifications error:", error);
        return NextResponse.json({ success: false, notifications: [] }, { status: 500 });
    }
}
