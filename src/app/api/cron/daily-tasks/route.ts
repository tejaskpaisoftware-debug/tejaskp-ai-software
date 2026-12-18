import { NextResponse } from "next/server";
import { runDailyAutoTasksForAllInterns } from "@/lib/daily-task-service";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function GET(request: Request) {
    try {
        const authHeader = request.headers.get("authorization");
        const expectedToken = process.env.CRON_SECRET;

        if (expectedToken && authHeader !== `Bearer ${expectedToken}`) {
            return new NextResponse("Unauthorized", { status: 401 });
        }

        const summary = await runDailyAutoTasksForAllInterns({ sendEmail: true });
        return NextResponse.json(summary);
    } catch (error: any) {
        console.error("[Cron] Daily tasks failed:", error);
        return NextResponse.json(
            { success: false, error: error?.message || "Daily tasks cron failed" },
            { status: 500 }
        );
    }
}

export async function POST(request: Request) {
    try {
        let sendEmail = true;
        try {
            const body = await request.json();
            if (typeof body?.sendEmail === "boolean") sendEmail = body.sendEmail;
        } catch (e) {}

        const summary = await runDailyAutoTasksForAllInterns({ sendEmail });
        return NextResponse.json(summary);
    } catch (error: any) {
        console.error("Manual daily tasks trigger failed:", error);
        return NextResponse.json(
            { success: false, error: error?.message || "Failed to run daily auto-tasks" },
            { status: 500 }
        );
    }
}
