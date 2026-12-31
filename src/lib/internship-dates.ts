export interface DateUserLike {
    joiningDate?: string | null;
    endDate?: string | null;
    createdAt?: string | Date | null;
    joiningLetters?: Array<{ startDate?: string | null; endDate?: string | null }> | null;
}

/**
 * Parses common date string formats (YYYY-MM-DD, DD/MM/YYYY, DD-MM-YYYY, ISO)
 * into a UTC midnight Date object for calendar-day comparisons without timezone drift.
 */
export function parseCalendarDateUTC(raw?: string | Date | null): Date | null {
    if (!raw) return null;

    if (raw instanceof Date) {
        if (isNaN(raw.getTime())) return null;
        return new Date(Date.UTC(raw.getUTCFullYear(), raw.getUTCMonth(), raw.getUTCDate()));
    }

    const str = String(raw).trim();
    if (!str) return null;

    // YYYY-MM-DD or YYYY-MM-DDTHH:mm:ss...
    const isoMatch = str.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (isoMatch) {
        const y = Number(isoMatch[1]);
        const m = Number(isoMatch[2]);
        const d = Number(isoMatch[3]);
        if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
            return new Date(Date.UTC(y, m - 1, d));
        }
    }

    // DD/MM/YYYY or DD-MM-YYYY
    const dmyMatch = str.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
    if (dmyMatch) {
        const d = Number(dmyMatch[1]);
        const m = Number(dmyMatch[2]);
        const y = Number(dmyMatch[3]);
        if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
            return new Date(Date.UTC(y, m - 1, d));
        }
    }

    const parsed = new Date(str);
    if (isNaN(parsed.getTime())) return null;
    return new Date(Date.UTC(parsed.getFullYear(), parsed.getMonth(), parsed.getDate()));
}

/**
 * Formats a date string/Date as DD/MM/YYYY, or returns "-" if missing.
 */
export function formatDisplayDate(raw?: string | Date | null): string {
    if (!raw) return "-";
    const utcDate = parseCalendarDateUTC(raw);
    if (!utcDate) return String(raw);
    const dd = String(utcDate.getUTCDate()).padStart(2, "0");
    const mm = String(utcDate.getUTCMonth() + 1).padStart(2, "0");
    const yyyy = utcDate.getUTCFullYear();
    return `${dd}/${mm}/${yyyy}`;
}

/**
 * Converts a stored date string into YYYY-MM-DD for HTML <input type="date">.
 */
export function toDateInputValue(raw?: string | Date | null): string {
    const utcDate = parseCalendarDateUTC(raw);
    if (!utcDate) return "";
    const yyyy = utcDate.getUTCFullYear();
    const mm = String(utcDate.getUTCMonth() + 1).padStart(2, "0");
    const dd = String(utcDate.getUTCDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
}

export function getEffectiveJoinDate(user: DateUserLike): string | Date | null {
    if (user.joiningDate && String(user.joiningDate).trim()) return user.joiningDate;
    const letterStart = user.joiningLetters?.[0]?.startDate;
    if (letterStart && String(letterStart).trim()) return letterStart;
    return user.createdAt || null;
}

export function getEffectiveEndDate(user: DateUserLike): string | null {
    if (user.endDate && String(user.endDate).trim()) return user.endDate;
    const letterEnd = user.joiningLetters?.[0]?.endDate;
    if (letterEnd && String(letterEnd).trim()) return letterEnd;
    return null;
}

/**
 * Returns today's calendar date in IST (Asia/Kolkata) as UTC midnight.
 */
export function getTodayISTUtc(): Date {
    const now = new Date();
    const istParts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).format(now);
    const [y, m, d] = istParts.split("-").map(Number);
    return new Date(Date.UTC(y, m - 1, d));
}

/**
 * Returns whole calendar days remaining until endDate (IST).
 * 0 = ends today, 1 = 1 day left, negative = already ended, null = no endDate.
 */
export function getDaysLeftUntilEndDate(endDateRaw?: string | null): number | null {
    const endUtc = parseCalendarDateUTC(endDateRaw);
    if (!endUtc) return null;
    const todayUtc = getTodayISTUtc();
    return Math.round((endUtc.getTime() - todayUtc.getTime()) / (1000 * 60 * 60 * 24));
}
