import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const ALLOWED_DOC_TYPES = new Set(["NOC", "AADHAR", "RESUME"]);

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const requestedType = String(searchParams.get("type") || "NOC").toUpperCase();
        const docType = ALLOWED_DOC_TYPES.has(requestedType) ? requestedType : "NOC";

        const documents = await prisma.studentDocument.findMany({
            where: {
                type: docType,
            },
            include: {
                user: {
                    select: {
                        id: true,
                        name: true,
                        email: true,
                        mobile: true,
                        employeeId: true,
                        department: true,
                        course: true,
                    },
                },
            },
            orderBy: {
                createdAt: "desc",
            },
        });

        return NextResponse.json({ success: true, documents });
    } catch (error: any) {
        console.error("Admin Intern Document Fetch Error:", error);
        return NextResponse.json({ error: "Failed to fetch intern documents" }, { status: 500 });
    }
}

export async function PATCH(request: Request) {
    try {
        const body = await request.json();
        const { id, status } = body;

        if (!id || !status) {
            return NextResponse.json({ error: "ID and Status required" }, { status: 400 });
        }

        const doc = await prisma.studentDocument.update({
            where: { id },
            data: { status }
        });

        return NextResponse.json({ success: true, document: doc });
    } catch (error: any) {
        console.error("Admin NOC Update Error:", error);
        return NextResponse.json({ error: "Failed to update NOC status" }, { status: 500 });
    }
}
