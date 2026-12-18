import { NextResponse } from "next/server";
import { DomainKey, SUPPORTED_DOMAINS } from "@/lib/daily-task-curriculum";
import {
    deleteRoadmapOverride,
    getDomainRoadmap,
    upsertRoadmapDay,
} from "@/lib/daily-task-service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const domainParam = searchParams.get("domain") as DomainKey | null;

        if (domainParam) {
            const roadmap = await getDomainRoadmap(domainParam);
            return NextResponse.json({ success: true, domainKey: domainParam, roadmap });
        }

        const roadmaps: Record<string, any[]> = {};
        for (const d of SUPPORTED_DOMAINS) {
            roadmaps[d.key] = await getDomainRoadmap(d.key);
        }

        return NextResponse.json({
            success: true,
            domains: SUPPORTED_DOMAINS,
            roadmaps,
        });
    } catch (error: any) {
        console.error("Error fetching roadmap:", error);
        return NextResponse.json(
            { success: false, error: error?.message || "Failed to fetch roadmap" },
            { status: 500 }
        );
    }
}

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const {
            domainKey,
            dayNumber,
            title,
            priority,
            estimatedHours,
            description,
            pdfName,
            pdfData,
        } = body;

        if (!domainKey || !dayNumber || !title || !description) {
            return NextResponse.json(
                { success: false, error: "domainKey, dayNumber, title, and description are required" },
                { status: 400 }
            );
        }

        const saved = await upsertRoadmapDay({
            domainKey,
            dayNumber: Number(dayNumber),
            title,
            priority: priority || "MEDIUM",
            estimatedHours: estimatedHours || "6 Hours (10:30 AM – 4:30 PM)",
            description,
            pdfName: pdfName || null,
            pdfData: pdfData || null,
        });

        return NextResponse.json({ success: true, item: saved });
    } catch (error: any) {
        console.error("Error saving roadmap item:", error);
        return NextResponse.json(
            { success: false, error: error?.message || "Failed to save roadmap item" },
            { status: 500 }
        );
    }
}

export async function DELETE(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const domainKey = searchParams.get("domain") as DomainKey | null;
        const dayStr = searchParams.get("day");

        if (!domainKey || !dayStr) {
            return NextResponse.json(
                { success: false, error: "domain and day parameters are required" },
                { status: 400 }
            );
        }

        await deleteRoadmapOverride(domainKey, Number(dayStr));
        return NextResponse.json({ success: true });
    } catch (error: any) {
        console.error("Error resetting roadmap day:", error);
        return NextResponse.json(
            { success: false, error: error?.message || "Failed to reset day" },
            { status: 500 }
        );
    }
}
