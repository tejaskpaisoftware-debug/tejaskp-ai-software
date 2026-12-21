import { prisma } from "@/lib/prisma";
import { DomainKey } from "@/lib/daily-task-curriculum";

export interface FirstDayPdfRecord {
    id: string;
    domainKey: DomainKey;
    slot: number; // 1 or 2
    title: string;
    description: string | null;
    fileName: string;
    fileData: string;
    updatedAt: string;
}

let firstDayTableReady = false;

/**
 * Creates `first_day_pdfs` table safely on both local SQLite and live PostgreSQL
 * without requiring schema migrations.
 */
export async function ensureFirstDayTableExists() {
    if (firstDayTableReady) return;
    await prisma.$executeRawUnsafe(`
        CREATE TABLE IF NOT EXISTS "first_day_pdfs" (
            "id" TEXT PRIMARY KEY,
            "domainKey" TEXT NOT NULL,
            "slot" INTEGER NOT NULL,
            "title" TEXT NOT NULL,
            "description" TEXT,
            "fileName" TEXT NOT NULL,
            "fileData" TEXT NOT NULL,
            "updatedAt" TEXT NOT NULL
        )
    `);
    firstDayTableReady = true;
}

export async function getFirstDayPdfs(domainKey?: DomainKey): Promise<FirstDayPdfRecord[]> {
    await ensureFirstDayTableExists();
    try {
        // @ts-ignore
        const rows: any[] = domainKey
            ? await prisma.$queryRaw`
                SELECT "id", "domainKey", "slot", "title", "description", "fileName", "fileData", "updatedAt"
                FROM "first_day_pdfs"
                WHERE "domainKey" = ${domainKey}
                ORDER BY "slot" ASC
            `
            : await prisma.$queryRaw`
                SELECT "id", "domainKey", "slot", "title", "description", "fileName", "fileData", "updatedAt"
                FROM "first_day_pdfs"
                ORDER BY "domainKey" ASC, "slot" ASC
            `;

        return rows.map((r) => ({
            id: String(r.id),
            domainKey: r.domainKey as DomainKey,
            slot: Number(r.slot),
            title: String(r.title),
            description: r.description ? String(r.description) : null,
            fileName: String(r.fileName),
            fileData: String(r.fileData),
            updatedAt: String(r.updatedAt),
        }));
    } catch (err) {
        console.warn("Failed to read first_day_pdfs:", err);
        return [];
    }
}

export async function upsertFirstDayPdf(input: {
    domainKey: DomainKey;
    slot: number;
    title: string;
    description?: string | null;
    fileName: string;
    fileData: string;
}): Promise<FirstDayPdfRecord> {
    await ensureFirstDayTableExists();
    const slot = input.slot === 2 ? 2 : 1;
    const id = `${input.domainKey}_SLOT_${slot}`;
    const updatedAt = new Date().toISOString();

    // Cross-DB safe upsert
    // @ts-ignore
    await prisma.$executeRaw`DELETE FROM "first_day_pdfs" WHERE "id" = ${id}`;
    // @ts-ignore
    await prisma.$executeRaw`
        INSERT INTO "first_day_pdfs" (
            "id", "domainKey", "slot", "title", "description", "fileName", "fileData", "updatedAt"
        ) VALUES (
            ${id},
            ${input.domainKey},
            ${slot},
            ${input.title},
            ${input.description || null},
            ${input.fileName},
            ${input.fileData},
            ${updatedAt}
        )
    `;

    return {
        id,
        domainKey: input.domainKey,
        slot,
        title: input.title,
        description: input.description || null,
        fileName: input.fileName,
        fileData: input.fileData,
        updatedAt,
    };
}

export async function deleteFirstDayPdf(domainKey: DomainKey, slot: number) {
    await ensureFirstDayTableExists();
    const id = `${domainKey}_SLOT_${slot === 2 ? 2 : 1}`;
    // @ts-ignore
    await prisma.$executeRaw`DELETE FROM "first_day_pdfs" WHERE "id" = ${id}`;
}
