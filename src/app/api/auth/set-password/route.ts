import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";

/**
 * Allows setting an initial password ONLY for non-privileged accounts whose
 * password is not yet configured (PENDING_SETUP flow). Prevents overwriting
 * existing passwords or privileged ADMIN/TEAM_LEAD accounts.
 */
export async function POST(request: Request) {
    try {
        const body = await request.json();
        const mobile = String(body?.mobile || "").trim();
        const password = String(body?.password || "").trim();

        if (!mobile || password.length < 6) {
            return NextResponse.json(
                { message: "Valid mobile number and password (min 6 characters) are required." },
                { status: 400 }
            );
        }

        const user = await prisma.user.findFirst({
            where: {
                OR: [{ mobile }, { employeeId: mobile }],
            },
            select: { id: true, role: true, password: true },
        });

        if (!user) {
            return NextResponse.json(
                { message: "User not found" },
                { status: 404 }
            );
        }

        if (user.role === "ADMIN" || user.role === "TEAM_LEAD" || user.role === "DEVELOPMENT_MANAGER") {
            return NextResponse.json(
                { message: "Password setup via this endpoint is disabled for administrative accounts." },
                { status: 403 }
            );
        }

        if (user.password && user.password.trim().length > 0) {
            return NextResponse.json(
                { message: "Password is already set. Please contact Admin to reset your password." },
                { status: 403 }
            );
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        await prisma.user.update({
            where: { id: user.id },
            data: { password: hashedPassword },
        });

        return NextResponse.json({ message: "Password updated successfully" });
    } catch (error) {
        console.error("Set password error:", error);
        return NextResponse.json(
            { message: "Internal Server Error" },
            { status: 500 }
        );
    }
}
