import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const ALLOWED_TYPES = new Set(["AADHAR", "RESUME", "NOC"]);

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const userId = searchParams.get("userId");

        if (!userId) {
            return NextResponse.json({ success: false, error: "UserId required" }, { status: 400 });
        }

        const docs = await prisma.studentDocument.findMany({
            where: {
                userId,
                type: { in: Array.from(ALLOWED_TYPES) },
            },
            orderBy: { createdAt: "desc" },
        });

        const latestByType: Record<string, any> = {};
        for (const doc of docs) {
            if (!latestByType[doc.type]) {
                latestByType[doc.type] = doc;
            }
        }

        return NextResponse.json({ success: true, documents: latestByType, history: docs });
    } catch (error) {
        console.error("GET /api/student/documents error:", error);
        return NextResponse.json({ success: false, error: "Failed to load documents" }, { status: 500 });
    }
}

export async function POST(request: Request) {
    try {
        const formData = await request.formData();
        const file = formData.get("file") as File | null;
        const userId = String(formData.get("userId") || "").trim();
        const docType = String(formData.get("type") || "").trim().toUpperCase();

        if (!file || !userId || !ALLOWED_TYPES.has(docType)) {
            return NextResponse.json(
                { success: false, error: "Valid file, userId, and document type (AADHAR, RESUME, NOC) are required." },
                { status: 400 }
            );
        }

        const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
        if (!isPdf) {
            return NextResponse.json({ success: false, error: "Only PDF (.pdf) files are allowed." }, { status: 400 });
        }

        if (file.size > 8 * 1024 * 1024) {
            return NextResponse.json({ success: false, error: "PDF file must be smaller than 8 MB." }, { status: 400 });
        }

        const buffer = Buffer.from(await file.arrayBuffer());
        const base64Data = buffer.toString("base64");
        const fileUrl = `data:application/pdf;base64,${base64Data}`;

        const created = await prisma.studentDocument.create({
            data: {
                userId,
                type: docType,
                fileUrl,
                fileName: file.name,
                status: docType === "NOC" ? "PENDING" : "SUBMITTED",
            },
        });

        return NextResponse.json({ success: true, document: created });
    } catch (error) {
        console.error("POST /api/student/documents error:", error);
        return NextResponse.json({ success: false, error: "Failed to upload PDF document" }, { status: 500 });
    }
}
