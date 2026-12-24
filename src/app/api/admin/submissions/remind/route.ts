import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { jwtVerify } from "jose";
import { cookies } from "next/headers";
import { adminTransporter, ADMIN_SENDER_IDENTITY } from "@/lib/admin-mailer";

async function getAuthUser() {
    const cookieStore = await cookies();
    const token = cookieStore.get("auth_token")?.value;
    if (!token) return null;

    try {
        const secret = new TextEncoder().encode(process.env.JWT_SECRET || "fallback-secret-key-change-this");
        const { payload } = await jwtVerify(token, secret);
        return payload;
    } catch {
        return null;
    }
}

export async function POST(request: Request) {
    const user: any = await getAuthUser();
    if (!user || user.role !== "ADMIN") {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    try {
        const body = await request.json();
        const rawIds: string[] = Array.isArray(body.userIds)
            ? body.userIds.filter((id: any) => typeof id === "string" && id.trim())
            : body.userId
            ? [String(body.userId)]
            : [];
        const targetIds = Array.from(new Set(rawIds));

        if (targetIds.length === 0) {
            return NextResponse.json({ error: "User ID(s) required" }, { status: 400 });
        }

        // Deduplicate: skip interns who ALREADY received today's Daily Task Upload Reminder
        const startOfToday = new Date();
        startOfToday.setHours(0, 0, 0, 0);

        const alreadyRemindedToday = await prisma.notification.findMany({
            where: {
                userId: { in: targetIds },
                title: "Daily Task Upload Reminder",
                createdAt: { gte: startOfToday },
            },
            select: { userId: true },
        });
        const alreadySet = new Set(alreadyRemindedToday.map((n) => n.userId));
        const freshIds = targetIds.filter((id) => !alreadySet.has(id));

        if (freshIds.length === 0) {
            return NextResponse.json({
                success: true,
                count: 0,
                emailsSent: 0,
                message: "All selected intern(s) already received today's reminder (1 per day limit).",
            });
        }

        const students = await prisma.user.findMany({
            where: { id: { in: freshIds } },
            select: { id: true, name: true, email: true },
        });

        if (students.length === 0) {
            return NextResponse.json({ error: "No matching interns found" }, { status: 404 });
        }

        // 1. Always create in-portal dashboard notifications in bulk (triggers real-time chime + toast)
        await prisma.notification.createMany({
            data: students.map((s) => ({
                userId: s.id,
                title: "Daily Task Upload Reminder",
                message: "Please upload your completed daily task (PDF, DOC, PPT, or Excel) on the portal.",
                type: "WARNING",
            })),
        });

        // 2. Send emails to interns who have an email address (non-blocking on individual failures)
        const withEmail = students.filter((s) => s.email && s.email.includes("@"));
        let emailsSent = 0;

        if (withEmail.length > 0) {
            const emailTasks = withEmail.map((s) =>
                adminTransporter.sendMail({
                    from: ADMIN_SENDER_IDENTITY,
                    to: s.email!,
                    subject: "Reminder: Upload Your Daily Task on Portal",
                    html: `
                        <div style="font-family: Arial, sans-serif; padding: 20px; color: #1e293b;">
                            <h2 style="color: #0f172a;">Daily Task Submission Reminder</h2>
                            <p>Dear ${s.name || "Intern"},</p>
                            <p>This is a friendly reminder to upload your completed daily task (PDF, DOC, PPT, or Excel) on the TejasKP AI Software intern portal.</p>
                            <p>Please log in and submit it as soon as possible.</p>
                            <br/>
                            <p>Best Regards,<br/><strong>TejasKP AI Software Team</strong></p>
                        </div>
                    `,
                })
            );

            const results = await Promise.allSettled(emailTasks);
            emailsSent = results.filter((r) => r.status === "fulfilled").length;
        }

        return NextResponse.json({
            success: true,
            count: students.length,
            emailsSent,
            message: `Reminder sent to ${students.length} intern(s) on portal (${emailsSent} email${emailsSent === 1 ? "" : "s"} delivered).`,
        });
    } catch (error: any) {
        console.error("Reminder Error Details:", error);
        return NextResponse.json({ error: "Failed to send reminder: " + (error.message || "Unknown error") }, { status: 500 });
    }
}
