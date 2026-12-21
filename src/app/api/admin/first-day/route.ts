import { NextResponse } from "next/server";
import { DomainKey, SUPPORTED_DOMAINS } from "@/lib/daily-task-curriculum";
import { deleteFirstDayPdf, getFirstDayPdfs, upsertFirstDayPdf } from "@/lib/first-day-service";

const VALID_DOMAINS = new Set<string>(SUPPORTED_DOMAINS.map((d) => d.key));

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const domainKeyParam = searchParams.get("domainKey");
        const domainKey = domainKeyParam && VALID_DOMAINS.has(domainKeyParam)
            ? (domainKeyParam as DomainKey)
            : undefined;

        const pdfs = await getFirstDayPdfs(domainKey);
        return NextResponse.json({ success: true, pdfs });
    } catch (error) {
        console.error("GET /api/admin/first-day error:", error);
        return NextResponse.json({ success: false, error: "Failed to load First Day PDFs" }, { status: 500 });
    }
}

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const { domainKey, slot, title, description, fileName, fileData } = body;

        if (!domainKey || !VALID_DOMAINS.has(domainKey)) {
            return NextResponse.json({ success: false, error: "Invalid domain selected." }, { status: 400 });
        }

        const slotNum = Number(slot);
        if (slotNum !== 1 && slotNum !== 2) {
            return NextResponse.json({ success: false, error: "Slot must be 1 or 2." }, { status: 400 });
        }

        if (!title || !String(title).trim()) {
            return NextResponse.json({ success: false, error: "PDF title is required." }, { status: 400 });
        }

        if (!fileName || !fileData || typeof fileData !== "string") {
            return NextResponse.json({ success: false, error: "Please select a PDF file to upload." }, { status: 400 });
        }

        if (!String(fileName).toLowerCase().endsWith(".pdf")) {
            return NextResponse.json({ success: false, error: "Only PDF (.pdf) files are allowed." }, { status: 400 });
        }

        // Guard against oversized payloads (~8MB base64 limit)
        if (fileData.length > 12 * 1024 * 1024) {
            return NextResponse.json({ success: false, error: "PDF file is too large (max ~8 MB)." }, { status: 400 });
        }

        const saved = await upsertFirstDayPdf({
            domainKey: domainKey as DomainKey,
            slot: slotNum,
            title: String(title).trim(),
            description: description ? String(description).trim() : null,
            fileName: String(fileName).trim(),
            fileData,
        });

        return NextResponse.json({ success: true, pdf: saved });
    } catch (error) {
        console.error("POST /api/admin/first-day error:", error);
        return NextResponse.json({ success: false, error: "Failed to save First Day PDF" }, { status: 500 });
    }
}

export async function DELETE(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const domainKey = searchParams.get("domainKey");
        const slot = Number(searchParams.get("slot"));

        if (!domainKey || !VALID_DOMAINS.has(domainKey) || (slot !== 1 && slot !== 2)) {
            return NextResponse.json({ success: false, error: "Valid domainKey and slot (1 or 2) are required." }, { status: 400 });
        }

        await deleteFirstDayPdf(domainKey as DomainKey, slot);
        return NextResponse.json({ success: true, message: "First Day PDF removed" });
    } catch (error) {
        console.error("DELETE /api/admin/first-day error:", error);
        return NextResponse.json({ success: false, error: "Failed to delete First Day PDF" }, { status: 500 });
    }
}
