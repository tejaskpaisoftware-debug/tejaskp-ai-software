import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const { mobile, ...data } = body;

        if (!mobile) {
            return NextResponse.json({ message: "Mobile number required" }, { status: 400 });
        }

        const normalizedData = {
            ...data,
            name: data.name ? data.name.toUpperCase() : undefined,
            ...(data.email !== undefined ? { email: String(data.email || "").trim() || null } : {}),
            ...(data.employeeId !== undefined ? { employeeId: String(data.employeeId || "").trim() || null } : {}),
        };

        try {
            await prisma.user.update({
                where: { mobile: String(mobile).trim() },
                data: normalizedData
            });
            return NextResponse.json({ message: "User updated successfully" });
        } catch (e: any) {
            if (e.code === 'P2002') {
                const targetField = Array.isArray(e.meta?.target) ? e.meta.target.join(", ") : "Mobile, Email, or Username";
                return NextResponse.json({ message: `${targetField} already exists` }, { status: 409 });
            }
            return NextResponse.json({ message: "User not found" }, { status: 404 });
        }
    } catch (error) {
        console.error("Error updating user:", error);
        return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
    }
}
