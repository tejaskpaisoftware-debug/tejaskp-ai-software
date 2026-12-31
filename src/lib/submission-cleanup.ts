import { prisma } from "./prisma";

function toExpiredMarker(rawPath: string | null): string | null {
    if (!rawPath) return null;
    if (!rawPath.includes(";base64,")) return rawPath;

    const nameMatch = rawPath.match(/;name=([^;]+);/);
    let fileName = "Submitted File";
    if (nameMatch?.[1]) {
        try {
            fileName = decodeURIComponent(nameMatch[1]);
        } catch {
            fileName = nameMatch[1];
        }
    }
    return `expired:${fileName}`;
}

/**
 * Removes base64 file payloads from submissions older than 7 days (1 week)
 * while keeping the submission record and filename for history & daily limit checks.
 */
export async function cleanupExpiredSubmissionFiles(): Promise<number> {
    const cutoff = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const expiredRows = await prisma.submission.findMany({
        where: {
            submittedAt: { lt: cutoff },
            OR: [
                { pdfPath: { contains: ";base64," } },
                { excelPath: { contains: ";base64," } },
            ],
        },
        select: {
            id: true,
            pdfPath: true,
            excelPath: true,
        },
        take: 100,
    });

    let cleaned = 0;
    for (const row of expiredRows) {
        await prisma.submission.update({
            where: { id: row.id },
            data: {
                pdfPath: toExpiredMarker(row.pdfPath),
                excelPath: toExpiredMarker(row.excelPath),
            },
        });
        cleaned++;
    }

    return cleaned;
}
