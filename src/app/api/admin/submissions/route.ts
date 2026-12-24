import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { jwtVerify } from 'jose';
import { cookies } from 'next/headers';

// Helper: Get Auth User
async function getAuthUser() {
    const cookieStore = await cookies();
    const token = cookieStore.get('auth_token')?.value;

    if (!token) return null;

    try {
        const secret = new TextEncoder().encode(process.env.JWT_SECRET || 'fallback-secret-key-change-this');
        const { payload } = await jwtVerify(token, secret);
        return payload;
    } catch (e) {
        return null;
    }
}

export async function GET(request: Request) {
    const user: any = await getAuthUser();

    // Auth Check: Must be ADMIN
    if (!user || user.role !== 'ADMIN') {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const weekDate = searchParams.get('date') || searchParams.get('week');

    if (!weekDate) {
        return NextResponse.json({ error: "Date is required" }, { status: 400 });
    }

    try {
        // 1. Get all Active Students with ID & Domain
        const students = await prisma.user.findMany({
            where: { role: 'STUDENT', status: 'ACTIVE' },
            select: { id: true, name: true, email: true, mobile: true, employeeId: true, department: true, course: true }
        });

        // 2. Get Submissions for selected date (or all dates if weekDate === 'ALL')
        const submissions = await prisma.submission.findMany({
            where: weekDate === 'ALL' ? undefined : { weekStartDate: weekDate },
            orderBy: { createdAt: 'desc' }
        });

        // 3. Merge Data: Find LATEST submission for each student
        const report = students.map(student => {
            const studentSubmissions = submissions
                .filter(s => s.userId === student.id)
                .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

            const latestSub = studentSubmissions[0];

            return {
                id: student.id,
                employeeId: student.employeeId || student.id.slice(0, 8).toUpperCase(),
                name: student.name,
                mobile: student.mobile,
                domain: student.department || student.course || "Unassigned",
                course: student.course,
                status: latestSub ? latestSub.status : "NOT_SUBMITTED",
                pdfPath: latestSub ? latestSub.pdfPath : null,
                excelPath: latestSub ? latestSub.excelPath : null,
                submittedAt: latestSub ? latestSub.submittedAt : null,
                submittedDate: latestSub ? latestSub.weekStartDate : null,
                historyCount: studentSubmissions.length
            };
        });

        // Sort by Name
        report.sort((a, b) => (a.name || '').localeCompare(b.name || ''));

        return NextResponse.json({ success: true, report });

    } catch (error: any) {
        console.error("Admin Submission Report Error:", error);
        return NextResponse.json({ success: false, error: "Failed to fetch report" }, { status: 500 });
    }
}
