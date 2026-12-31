"use client";

import { useState, useEffect, useCallback } from "react";
import { Calendar, ChevronLeft, ChevronRight, UploadCloud, FileText, CheckCircle2, AlertCircle } from "lucide-react";

interface SubmissionItem {
    id: string;
    weekStartDate: string;
    pdfPath?: string | null;
    excelPath?: string | null;
    status: string;
    submittedAt: string;
}

function toIsoDate(d: Date): string {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
}

function extractFileName(filePath?: string | null): string {
    if (!filePath) return "Submitted File";
    if (filePath.startsWith("expired:")) {
        return filePath.slice("expired:".length) || "Submitted File";
    }
    if (filePath.startsWith("data:")) {
        const m = filePath.match(/;name=([^;]+);/);
        if (m) {
            try {
                return decodeURIComponent(m[1]);
            } catch {
                return m[1];
            }
        }
        return "Uploaded Document";
    }
    const base = filePath.split("/").pop() || "Submitted File";
    return base.replace(/_\d+(\.[^.]+)$/, "$1");
}

interface DailyWorkCalendarUploadProps {
    onTaskUploaded?: () => void;
    embedded?: boolean;
}

export default function DailyWorkCalendarUpload({ onTaskUploaded, embedded = false }: DailyWorkCalendarUploadProps) {
    const today = new Date();
    const [viewMonth, setViewMonth] = useState<Date>(new Date(today.getFullYear(), today.getMonth(), 1));
    const [selectedDate, setSelectedDate] = useState<string>(toIsoDate(today));
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [uploading, setUploading] = useState(false);
    const [submissions, setSubmissions] = useState<SubmissionItem[]>([]);
    const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

    const getAuthHeader = (): Record<string, string> => {
        if (typeof window === "undefined") return {};
        const userStr = sessionStorage.getItem("currentUser") || sessionStorage.getItem("user");
        if (userStr) {
            try {
                const parsed = JSON.parse(userStr);
                if (parsed?.token) return { Authorization: `Bearer ${parsed.token}` };
            } catch {}
        }
        const token = localStorage.getItem("token");
        return token ? { Authorization: `Bearer ${token}` } : {};
    };

    const fetchSubmissions = useCallback(async () => {
        try {
            const res = await fetch("/api/student/submissions", { headers: getAuthHeader() });
            const data = await res.json();
            if (res.ok && data.success) {
                setSubmissions(data.submissions || []);
            }
        } catch (err) {
            console.error("Failed to load submissions:", err);
        }
    }, []);

    useEffect(() => {
        fetchSubmissions();
    }, [fetchSubmissions]);

    const handleUpload = async () => {
        if (dateSubmissions.length > 0) {
            setFeedback({
                type: "error",
                text: `Task already uploaded for ${selectedDate}. Only 1 upload per day is allowed.`,
            });
            return;
        }
        if (!selectedFile) {
            setFeedback({ type: "error", text: "Please choose a PDF, DOC, PPT, or Excel file first." });
            return;
        }
        if (selectedFile.size > 4 * 1024 * 1024) {
            setFeedback({
                type: "error",
                text: "File size exceeds 4 MB limit. Please compress your file and try again.",
            });
            return;
        }
        setUploading(true);
        setFeedback(null);
        try {
            const fd = new FormData();
            fd.append("weekDate", selectedDate);
            fd.append("file", selectedFile);

            const res = await fetch("/api/student/submissions", {
                method: "POST",
                headers: getAuthHeader(),
                body: fd,
            });
            const rawText = await res.text();
            let data: any = {};
            try {
                data = rawText ? JSON.parse(rawText) : {};
            } catch {
                data = {
                    success: false,
                    error:
                        res.status === 413
                            ? "File is too large for server upload (max 4 MB). Please compress and retry."
                            : `Upload failed (HTTP ${res.status}). Please try again.`,
                };
            }
            if (res.ok && data.success) {
                setSelectedFile(null);
                if (data.nextTaskUnlocked && data.unlockedTaskTitle) {
                    const cleanNext = String(data.unlockedTaskTitle).replace(/^(?:Level\s*\d+|Final\s*Output)(?:\s*\([^)]*\))?\s*:\s*/i, "");
                    setFeedback({
                        type: "success",
                        text: `Uploaded for ${selectedDate}! Next task unlocked: ${cleanNext}`,
                    });
                } else {
                    setFeedback({ type: "success", text: `Uploaded for ${selectedDate} successfully!` });
                }
                await fetchSubmissions();
                onTaskUploaded?.();
            } else {
                setFeedback({ type: "error", text: data.error || "Upload failed." });
            }
        } catch (err) {
            console.error("Upload error:", err);
            setFeedback({ type: "error", text: "Network error while uploading file." });
        } finally {
            setUploading(false);
        }
    };

    const year = viewMonth.getFullYear();
    const month = viewMonth.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstDayOffset = new Date(year, month, 1).getDay(); // 0=Sun
    const monthLabel = viewMonth.toLocaleString("en-US", { month: "long", year: "numeric" });

    const uploadedDates = new Set(submissions.map((s) => s.weekStartDate));
    const dateSubmissions = submissions.filter((s) => s.weekStartDate === selectedDate);
    const hasUploadedSelectedDate = dateSubmissions.length > 0;
    const todayIso = toIsoDate(today);

    return (
        <div
            id="daily-upload-calendar"
            className={embedded ? "p-6 space-y-4" : "bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs space-y-4"}
        >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                <div>
                    <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-blue-600" />
                        <span>Daily Work &amp; File Upload</span>
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                        Select date from calendar and upload PDF, DOC, PPT, or Excel file
                    </p>
                </div>
                <span className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 border border-blue-200">
                    Selected: {selectedDate}
                </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                {/* Small Calendar */}
                <div className="md:col-span-5 border border-slate-200 rounded-xl p-3 bg-slate-50/50">
                    <div className="flex items-center justify-between mb-2">
                        <button
                            type="button"
                            onClick={() => setViewMonth(new Date(year, month - 1, 1))}
                            className="p-1 rounded-lg hover:bg-slate-200/70 text-slate-600 cursor-pointer"
                            aria-label="Previous month"
                        >
                            <ChevronLeft className="w-4 h-4" />
                        </button>
                        <span className="text-xs font-bold text-slate-800">{monthLabel}</span>
                        <button
                            type="button"
                            onClick={() => setViewMonth(new Date(year, month + 1, 1))}
                            className="p-1 rounded-lg hover:bg-slate-200/70 text-slate-600 cursor-pointer"
                            aria-label="Next month"
                        >
                            <ChevronRight className="w-4 h-4" />
                        </button>
                    </div>

                    <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-semibold text-slate-400 mb-1">
                        {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((d) => (
                            <div key={d}>{d}</div>
                        ))}
                    </div>

                    <div className="grid grid-cols-7 gap-1 text-center text-xs">
                        {Array.from({ length: firstDayOffset }).map((_, i) => (
                            <div key={`empty-${i}`} />
                        ))}
                        {Array.from({ length: daysInMonth }).map((_, idx) => {
                            const dayNum = idx + 1;
                            const iso = `${year}-${String(month + 1).padStart(2, "0")}-${String(dayNum).padStart(2, "0")}`;
                            const isSelected = iso === selectedDate;
                            const isToday = iso === todayIso;
                            const hasUpload = uploadedDates.has(iso);

                            return (
                                <button
                                    key={iso}
                                    type="button"
                                    onClick={() => {
                                        setSelectedDate(iso);
                                        setFeedback(null);
                                    }}
                                    className={`relative h-7 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                                        isSelected
                                            ? "bg-blue-600 text-white shadow-xs"
                                            : isToday
                                            ? "bg-amber-100 text-amber-900 border border-amber-300"
                                            : "text-slate-700 hover:bg-slate-200/70"
                                    }`}
                                >
                                    {dayNum}
                                    {hasUpload && (
                                        <span
                                            className={`absolute bottom-0.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full ${
                                                isSelected ? "bg-white" : "bg-emerald-500"
                                            }`}
                                        />
                                    )}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Upload Box & Selected Date Files */}
                <div className="md:col-span-7 space-y-3">
                    {hasUploadedSelectedDate ? (
                        <div className="flex items-center gap-2.5 px-3.5 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
                            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                            <span>Task already uploaded for {selectedDate}. Only 1 upload per day is allowed.</span>
                        </div>
                    ) : (
                        <>
                            <label className="flex items-center justify-between gap-3 border-2 border-dashed border-blue-300 bg-blue-50/40 hover:bg-blue-50 rounded-xl px-3.5 py-3 cursor-pointer transition-colors">
                                <input
                                    type="file"
                                    accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.csv"
                                    className="hidden"
                                    onChange={(e) => {
                                        setSelectedFile(e.target.files?.[0] || null);
                                        setFeedback(null);
                                    }}
                                />
                                <div className="flex items-center gap-2.5 min-w-0">
                                    <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center shrink-0">
                                        <UploadCloud className="w-4 h-4" />
                                    </div>
                                    <div className="min-w-0">
                                        <div className="text-xs font-semibold text-slate-800 truncate">
                                            {selectedFile ? selectedFile.name : "Choose PDF, DOC, PPT or Excel file"}
                                        </div>
                                        <div className="text-[10px] text-slate-500">
                                            Supports .pdf, .doc, .docx, .ppt, .pptx, .xls, .xlsx, .csv (Max 4 MB)
                                        </div>
                                    </div>
                                </div>
                                <span className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-white text-blue-700 border border-blue-200 shrink-0">
                                    Browse
                                </span>
                            </label>

                            <button
                                type="button"
                                disabled={uploading || !selectedFile}
                                onClick={handleUpload}
                                className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 disabled:text-white text-white text-xs font-semibold transition-colors cursor-pointer flex items-center justify-center gap-2"
                            >
                                <UploadCloud className="w-4 h-4" />
                                <span>{uploading ? "Uploading..." : "Upload Your Daily Task"}</span>
                            </button>
                        </>
                    )}

                    {feedback && (
                        <div
                            className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium border ${
                                feedback.type === "success"
                                    ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                                    : "bg-rose-50 text-rose-700 border-rose-200"
                            }`}
                        >
                            {feedback.type === "success" ? (
                                <CheckCircle2 className="w-4 h-4 shrink-0" />
                            ) : (
                                <AlertCircle className="w-4 h-4 shrink-0" />
                            )}
                            <span>{feedback.text}</span>
                        </div>
                    )}

                    {/* Submission History (No Download Button — Date & File Name Only) */}
                    <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 space-y-2">
                        <div className="text-[11px] font-semibold text-slate-600">
                            Submission History on {selectedDate} ({dateSubmissions.length})
                        </div>
                        {dateSubmissions.length === 0 ? (
                            <p className="text-[11px] text-slate-400 italic">No files uploaded for this date yet.</p>
                        ) : (
                            <div className="space-y-1.5">
                                {dateSubmissions.map((sub) => {
                                    const fileName = extractFileName(sub.pdfPath || sub.excelPath);
                                    return (
                                        <div
                                            key={sub.id}
                                            className="flex items-center justify-between gap-2 bg-white border border-slate-200 rounded-lg px-2.5 py-2 text-xs"
                                        >
                                            <div className="flex items-center gap-2 min-w-0">
                                                <FileText className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                                                <div className="min-w-0">
                                                    <div className="font-semibold text-slate-800 truncate">{fileName}</div>
                                                    <div className="text-[10px] text-slate-500">
                                                        Submitted on {sub.weekStartDate} at{" "}
                                                        {new Date(sub.submittedAt).toLocaleTimeString([], {
                                                            hour: "2-digit",
                                                            minute: "2-digit",
                                                        })}
                                                    </div>
                                                </div>
                                            </div>
                                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 shrink-0">
                                                SUBMITTED
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
