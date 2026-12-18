"use client";

import { useState, useEffect, useCallback } from "react";
import {
    ClipboardList,
    FileText,
    Download,
    Eye,
    Clock,
    CheckCircle2,
    X,
    Calendar,
    RefreshCw,
} from "lucide-react";

interface TaskAttachment {
    id: string;
    fileName: string;
    fileUrl: string;
    fileType?: string;
}

interface AssignedTask {
    id: string;
    title: string;
    description?: string;
    projectName?: string;
    priority: string;
    status: string;
    deadline?: string;
    createdAt: string;
    attachments?: TaskAttachment[];
}

interface DailyTasksSectionProps {
    userId: string;
    compact?: boolean;
    onViewAllClick?: () => void;
}

const getAuthHeader = (): HeadersInit => {
    if (typeof window === "undefined") return {};
    const userStr = sessionStorage.getItem("currentUser") || sessionStorage.getItem("user");
    if (userStr) {
        try {
            const user = JSON.parse(userStr);
            if (user.token) return { Authorization: `Bearer ${user.token}` };
        } catch (e) {}
    }
    return {};
};

export default function DailyTasksSection({
    userId,
    compact = false,
    onViewAllClick,
}: DailyTasksSectionProps) {
    const [tasks, setTasks] = useState<AssignedTask[]>([]);
    const [loading, setLoading] = useState(true);
    const [filterTab, setFilterTab] = useState<"TODAY" | "ALL" | "DONE">("TODAY");
    const [updatingId, setUpdatingId] = useState<string | null>(null);
    const [previewPdf, setPreviewPdf] = useState<{ fileName: string; fileUrl: string } | null>(null);

    const todayStr = new Date().toISOString().split("T")[0];

    const fetchMyTasks = useCallback(async () => {
        if (!userId) return;
        setLoading(true);
        try {
            const res = await fetch(`/api/user/tasks?userId=${userId}`, {
                headers: { ...getAuthHeader() },
            });
            const data = await res.json();
            if (data.success && Array.isArray(data.tasks)) {
                setTasks(data.tasks);
            }
        } catch (err) {
            console.error("Error loading intern daily tasks:", err);
        } finally {
            setLoading(false);
        }
    }, [userId]);

    useEffect(() => {
        fetchMyTasks();
    }, [fetchMyTasks]);

    const isTaskForToday = (task: AssignedTask) => {
        if (task.deadline === todayStr) return true;
        if (task.createdAt && task.createdAt.split("T")[0] === todayStr) return true;
        return false;
    };

    const todaysTasks = tasks.filter(isTaskForToday);
    const completedTasks = tasks.filter((t) => t.status === "DONE");

    const visibleTasks = (() => {
        if (compact) {
            // In overview: show today's tasks first, otherwise latest pending tasks
            return todaysTasks.length > 0
                ? todaysTasks.slice(0, 3)
                : tasks.filter((t) => t.status !== "DONE").slice(0, 3);
        }
        if (filterTab === "TODAY") {
            return todaysTasks.length > 0 ? todaysTasks : tasks.filter((t) => t.status !== "DONE");
        }
        if (filterTab === "DONE") return completedTasks;
        return tasks;
    })();

    const handleStatusChange = async (taskId: string, newStatus: "IN_PROGRESS" | "DONE") => {
        setUpdatingId(taskId);
        try {
            const res = await fetch("/api/user/tasks", {
                method: "PATCH",
                headers: { "Content-Type": "application/json", ...getAuthHeader() },
                body: JSON.stringify({
                    taskId,
                    status: newStatus,
                    updatedBy: "Intern",
                }),
            });
            if (res.ok) {
                await fetchMyTasks();
            }
        } catch (err) {
            console.error("Failed to update status:", err);
        } finally {
            setUpdatingId(null);
        }
    };

    const handleDownloadPdf = (att: TaskAttachment) => {
        const link = document.createElement("a");
        link.href = att.fileUrl;
        link.download = att.fileName || "task-document.pdf";
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const handleDownloadBriefPdf = async (task: AssignedTask) => {
        try {
            const jsPDF = (await import("jspdf")).default;
            const doc = new jsPDF({ unit: "mm", format: "a4" });
            doc.setFillColor(10, 25, 47);
            doc.rect(0, 0, 210, 28, "F");
            doc.setTextColor(255, 255, 255);
            doc.setFontSize(16);
            doc.text("TEJASKP AI SOFTWARE — DAILY TASK BRIEF", 14, 13);
            doc.setFontSize(10);
            doc.setTextColor(251, 191, 36);
            doc.text(`${task.projectName || "Daily Task"}  •  Due: ${task.deadline || todayStr}`, 14, 21);

            doc.setTextColor(15, 23, 42);
            doc.setFontSize(13);
            const titleLines = doc.splitTextToSize(task.title, 182);
            doc.text(titleLines, 14, 40);

            let y = 40 + titleLines.length * 7 + 4;
            doc.setDrawColor(212, 149, 32);
            doc.line(14, y, 196, y);
            y += 8;

            doc.setFontSize(10.5);
            doc.setTextColor(51, 65, 85);
            const descLines = doc.splitTextToSize(task.description || "Follow full-day shift schedule (10:30 AM – 4:30 PM).", 182);
            doc.text(descLines, 14, y);

            const safeName = task.title.replace(/[^a-z0-9]+/gi, "_").slice(0, 40);
            doc.save(`${safeName}_Brief.pdf`);
        } catch (err) {
            console.error("Brief PDF generation failed:", err);
        }
    };

    const priorityStyle: Record<string, string> = {
        HIGH: "bg-rose-50 text-rose-700 border-rose-200",
        MEDIUM: "bg-amber-50 text-amber-800 border-amber-200",
        LOW: "bg-slate-100 text-slate-600 border-slate-200",
    };

    const statusStyle: Record<string, string> = {
        DONE: "bg-emerald-50 text-emerald-700 border-emerald-200",
        IN_PROGRESS: "bg-blue-50 text-blue-700 border-blue-200",
        REVIEW: "bg-purple-50 text-purple-700 border-purple-200",
        TODO: "bg-amber-50 text-amber-800 border-amber-200",
    };

    return (
        <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-xs space-y-4">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                <div>
                    <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                        <ClipboardList className="w-4 h-4 text-amber-600" />
                        <span>Today&apos;s Daily Task &amp; Briefs</span>
                        {todaysTasks.length > 0 && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200">
                                {todaysTasks.length} TODAY
                            </span>
                        )}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                        Tasks &amp; PDF briefs assigned by Admin for your daily work
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={fetchMyTasks}
                        className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-amber-700 hover:bg-amber-50 transition-colors cursor-pointer"
                        title="Refresh Tasks"
                    >
                        <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
                    </button>

                    {compact && onViewAllClick ? (
                        <button
                            type="button"
                            onClick={onViewAllClick}
                            className="text-xs font-bold text-amber-600 hover:underline cursor-pointer"
                        >
                            View All ({tasks.length}) →
                        </button>
                    ) : (
                        <div className="flex bg-slate-100 p-0.5 rounded-lg border border-slate-200/80 text-[11px] font-semibold">
                            {(["TODAY", "ALL", "DONE"] as const).map((tab) => (
                                <button
                                    key={tab}
                                    type="button"
                                    onClick={() => setFilterTab(tab)}
                                    className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                                        filterTab === tab
                                            ? "bg-white text-slate-900 shadow-2xs font-bold"
                                            : "text-slate-500 hover:text-slate-800"
                                    }`}
                                >
                                    {tab === "TODAY"
                                        ? `Today (${todaysTasks.length})`
                                        : tab === "DONE"
                                        ? `Done (${completedTasks.length})`
                                        : `All (${tasks.length})`}
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Content */}
            {loading ? (
                <div className="py-10 text-center text-xs text-slate-400">
                    Loading assigned daily tasks...
                </div>
            ) : visibleTasks.length === 0 ? (
                <div className="py-10 text-center rounded-xl bg-slate-50/70 border border-dashed border-slate-200">
                    <ClipboardList className="w-6 h-6 text-slate-400 mx-auto mb-2" />
                    <p className="text-xs font-semibold text-slate-700">No tasks assigned right now</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                        When Admin assigns a daily task or uploads a task PDF, it will appear right here.
                    </p>
                </div>
            ) : (
                <div className="space-y-3">
                    {visibleTasks.map((task) => {
                        const isToday = isTaskForToday(task);
                        const pdfs = (task.attachments || []).filter((a) => a.fileUrl);
                        return (
                            <div
                                key={task.id}
                                className={`p-4 rounded-xl border transition-all ${
                                    isToday && task.status !== "DONE"
                                        ? "bg-amber-50/35 border-amber-300/80 shadow-2xs"
                                        : "bg-slate-50/60 border-slate-200/90"
                                }`}
                            >
                                <div className="flex flex-wrap items-start justify-between gap-2">
                                    <div className="space-y-1 min-w-0 flex-1">
                                        <div className="flex flex-wrap items-center gap-1.5">
                                            {isToday && (
                                                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-amber-500 text-slate-950 uppercase tracking-wider">
                                                    Today&apos;s Task
                                                </span>
                                            )}
                                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-white text-slate-700 border border-slate-200 uppercase">
                                                {task.projectName || "Daily Task"}
                                            </span>
                                            <span
                                                className={`text-[10px] font-bold px-2 py-0.5 rounded border uppercase ${
                                                    priorityStyle[task.priority] || priorityStyle.MEDIUM
                                                }`}
                                            >
                                                {task.priority}
                                            </span>
                                        </div>

                                        <h4 className="font-bold text-slate-900 text-sm leading-snug pt-0.5">
                                            {task.title}
                                        </h4>
                                    </div>

                                    <span
                                        className={`text-[10px] font-bold px-2.5 py-1 rounded-full border uppercase shrink-0 ${
                                            statusStyle[task.status] || statusStyle.TODO
                                        }`}
                                    >
                                        {task.status.replace("_", " ")}
                                    </span>
                                </div>

                                {task.description && (
                                    <p className="text-xs text-slate-600 mt-2 leading-relaxed whitespace-pre-wrap">
                                        {task.description}
                                    </p>
                                )}

                                {/* Attached PDFs from Admin */}
                                {pdfs.length > 0 && (
                                    <div className="mt-3 space-y-2">
                                        {pdfs.map((att) => (
                                            <div
                                                key={att.id}
                                                className="flex flex-wrap items-center justify-between gap-2 bg-white border border-slate-200 rounded-xl px-3 py-2 shadow-2xs"
                                            >
                                                <div className="flex items-center gap-2 min-w-0">
                                                    <div className="w-8 h-8 rounded-lg bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center shrink-0">
                                                        <FileText className="w-4 h-4" />
                                                    </div>
                                                    <div className="min-w-0">
                                                        <p className="text-xs font-bold text-slate-800 truncate">
                                                            {att.fileName}
                                                        </p>
                                                        <p className="text-[10px] text-slate-400">
                                                            Admin Task PDF Document
                                                        </p>
                                                    </div>
                                                </div>

                                                <div className="flex items-center gap-1.5 shrink-0">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setPreviewPdf({
                                                                fileName: att.fileName,
                                                                fileUrl: att.fileUrl,
                                                            })
                                                        }
                                                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-bold transition-colors cursor-pointer"
                                                    >
                                                        <Eye className="w-3.5 h-3.5" />
                                                        <span>View PDF</span>
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleDownloadPdf(att)}
                                                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-bold transition-colors cursor-pointer"
                                                    >
                                                        <Download className="w-3.5 h-3.5" />
                                                        <span>Download</span>
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                {/* Bottom Meta & Intern Status Actions */}
                                <div className="mt-3 pt-2.5 border-t border-slate-200/70 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                                    <div className="flex items-center gap-3 text-slate-500 font-medium">
                                        <span className="inline-flex items-center gap-1">
                                            <Calendar className="w-3.5 h-3.5 text-amber-600" />
                                            Due: {task.deadline || todayStr}
                                        </span>
                                        {pdfs.length === 0 && (
                                            <button
                                                type="button"
                                                onClick={() => handleDownloadBriefPdf(task)}
                                                className="inline-flex items-center gap-1 text-amber-700 hover:text-amber-800 font-bold hover:underline cursor-pointer"
                                            >
                                                <Download className="w-3 h-3" />
                                                <span>Download Brief PDF</span>
                                            </button>
                                        )}
                                    </div>

                                    <div className="flex items-center gap-2">
                                        {task.status === "TODO" && (
                                            <button
                                                type="button"
                                                disabled={updatingId === task.id}
                                                onClick={() => handleStatusChange(task.id, "IN_PROGRESS")}
                                                className="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 font-bold transition-colors cursor-pointer disabled:opacity-50"
                                            >
                                                {updatingId === task.id ? "Updating..." : "Start Task"}
                                            </button>
                                        )}
                                        {task.status !== "DONE" ? (
                                            <button
                                                type="button"
                                                disabled={updatingId === task.id}
                                                onClick={() => handleStatusChange(task.id, "DONE")}
                                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold transition-colors cursor-pointer disabled:opacity-50"
                                            >
                                                <CheckCircle2 className="w-3.5 h-3.5" />
                                                <span>
                                                    {updatingId === task.id ? "Saving..." : "Mark Complete"}
                                                </span>
                                            </button>
                                        ) : (
                                            <span className="inline-flex items-center gap-1 text-emerald-700 font-bold">
                                                <CheckCircle2 className="w-3.5 h-3.5" />
                                                Completed
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Inline PDF Preview Modal */}
            {previewPdf && (
                <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl w-full max-w-4xl h-[85vh] flex flex-col shadow-2xl overflow-hidden border border-slate-200">
                        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
                            <div className="flex items-center gap-2 min-w-0">
                                <FileText className="w-4 h-4 text-rose-600 shrink-0" />
                                <h4 className="font-bold text-sm text-slate-900 truncate">
                                    {previewPdf.fileName}
                                </h4>
                            </div>
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() =>
                                        handleDownloadPdf({
                                            id: "preview",
                                            fileName: previewPdf.fileName,
                                            fileUrl: previewPdf.fileUrl,
                                        })
                                    }
                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer"
                                >
                                    <Download className="w-3.5 h-3.5" />
                                    <span>Download PDF</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setPreviewPdf(null)}
                                    className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-200/70 cursor-pointer"
                                >
                                    <X className="w-5 h-5" />
                                </button>
                            </div>
                        </div>
                        <div className="flex-1 bg-slate-100">
                            <iframe
                                src={previewPdf.fileUrl}
                                title={previewPdf.fileName}
                                className="w-full h-full border-0"
                            />
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
