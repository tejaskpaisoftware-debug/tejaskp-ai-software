import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureFirstTaskForIntern } from "@/lib/sequential-task-service";
import { sendOneDayLeftCongratulations } from "@/lib/internship-ending-notifier";
import { cleanupExpiredSubmissionFiles } from "@/lib/submission-cleanup";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

async function syncFirstDayTasksForNewInterns() {
    const interns = await prisma.user.findMany({
        where: { role: "STUDENT", status: "ACTIVE" },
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

    let assigned = 0;
    let skipped = 0;

    for (const intern of interns) {
        const res = await ensureFirstTaskForIntern(intern);
        if (res.assigned) assigned++;
        else skipped++;
    }

    const endingCongratulations = await sendOneDayLeftCongratulations();
    const expiredSubmissionFilesCleaned = await cleanupExpiredSubmissionFiles();

    return {
        success: true,
        mode: "SEQUENTIAL_PROGRESSION",
        totalInterns: interns.length,
        firstDayAssigned: assigned,
        skippedExisting: skipped,
        endingCongratulations,
        expiredSubmissionFilesCleaned,
    };
}

export async function GET(request: Request) {
    try {
        const authHeader = request.headers.get("authorization");
        const expectedToken = process.env.CRON_SECRET;

        if (expectedToken && authHeader !== `Bearer ${expectedToken}`) {
            return new NextResponse("Unauthorized", { status: 401 });
        }

        const summary = await syncFirstDayTasksForNewInterns();
        return NextResponse.json(summary);
    } catch (error: any) {
        console.error("[Cron] First-day task sync failed:", error);
        return NextResponse.json(
            { success: false, error: error?.message || "Task sync failed" },
            { status: 500 }
        );
    }
}

export async function POST() {
    try {
        const summary = await syncFirstDayTasksForNewInterns();
        return NextResponse.json(summary);
    } catch (error: any) {
        console.error("Manual task sync failed:", error);
        return NextResponse.json(
            { success: false, error: error?.message || "Failed to sync tasks" },
            { status: 500 }
        );
    }
}
