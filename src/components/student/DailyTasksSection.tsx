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
    UploadCloud,
    BookOpen,
    AlertCircle,
} from "lucide-react";
import { detectCyberManualLevel } from "@/lib/cyber-lab-manuals";
import { matchDomainKey } from "@/lib/daily-task-curriculum";
import { getDomainLabManual } from "@/lib/domain-lab-manuals";

interface FirstDayStarterPdf {
    id: string;
    domainKey: string;
    slot: number;
    title: string;
    description?: string | null;
    fileName: string;
    fileData: string;
}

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
    const [firstDayPdfs, setFirstDayPdfs] = useState<FirstDayStarterPdf[]>([]);
    const [loading, setLoading] = useState(true);
    const [filterTab, setFilterTab] = useState<"ACTIVE" | "ALL" | "DONE">("ACTIVE");
    const [updatingId, setUpdatingId] = useState<string | null>(null);
    const [proofDrafts, setProofDrafts] = useState<Record<string, { fileName: string; fileUrl: string }>>({});
    const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);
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
            if (data.success && Array.isArray(data.firstDayPdfs)) {
                setFirstDayPdfs(data.firstDayPdfs);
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

    const activeTasks = tasks.filter((t) => t.status !== "DONE");
    const completedTasks = tasks.filter((t) => t.status === "DONE");

    const visibleTasks = (() => {
        if (compact) {
            return activeTasks.slice(0, 2);
        }
        if (filterTab === "ACTIVE") return activeTasks;
        if (filterTab === "DONE") return completedTasks;
        return tasks;
    })();

    const handleProofFileSelect = (taskId: string, file: File | null) => {
        if (!file) return;
        const ext = file.name.split(".").pop()?.toLowerCase() || "";
        if (!["pdf", "ppt", "pptx"].includes(ext)) {
            setFeedback({ type: "error", text: "Only PDF (.pdf) or PPT (.ppt, .pptx) files are allowed." });
            return;
        }
        if (file.size > 10 * 1024 * 1024) {
            setFeedback({ type: "error", text: "File must be smaller than 10 MB." });
            return;
        }
        const reader = new FileReader();
        reader.onload = async () => {
            const fileUrl = String(reader.result || "");
            setProofDrafts((prev) => ({
                ...prev,
                [taskId]: {
                    fileName: file.name,
                    fileUrl,
                },
            }));
            setUpdatingId(taskId);
            setFeedback(null);
            try {
                const res = await fetch("/api/user/tasks", {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json", ...getAuthHeader() },
                    body: JSON.stringify({
                        taskId,
                        status: "DONE",
                        updatedBy: "Intern",
                        fileName: file.name,
                        fileUrl,
                    }),
                });
                const data = await res.json();
                if (res.ok && data.success) {
                    setProofDrafts((prev) => {
                        const copy = { ...prev };
                        delete copy[taskId];
                        return copy;
                    });
                    if (data.nextTaskUnlocked && data.unlockedTaskTitle) {
                        setFeedback({
                            type: "success",
                            text: `Uploaded & completed! Next task unlocked: ${data.unlockedTaskTitle}`,
                        });
                    } else if (data.trackCompleted) {
                        setFeedback({
                            type: "success",
                            text: "Congratulations! Proof uploaded and you have completed all levels of your track.",
                        });
                    } else {
                        setFeedback({ type: "success", text: "Proof uploaded & task completed!" });
                    }
                    await fetchMyTasks();
                } else {
                    setFeedback({ type: "error", text: data.error || "Could not submit uploaded proof." });
                }
            } catch (err) {
                console.error("Failed to auto-submit proof:", err);
                setFeedback({ type: "error", text: "Network error while uploading proof." });
            } finally {
                setUpdatingId(null);
            }
        };
        reader.readAsDataURL(file);
    };

    const handleStatusChange = async (task: AssignedTask, newStatus: "IN_PROGRESS" | "DONE") => {
        const draft = proofDrafts[task.id];
        const hasExistingProof = (task.attachments || []).some(
            (a) => a.fileType === "submission_pdf" || a.fileType === "submission_ppt"
        );

        if (newStatus === "DONE" && !draft && !hasExistingProof) {
            setFeedback({
                type: "error",
                text: "Please upload your completed work (PDF or PPT file) before clicking Mark as Completed.",
            });
            return;
        }

        setUpdatingId(task.id);
        setFeedback(null);
        try {
            const res = await fetch("/api/user/tasks", {
                method: "PATCH",
                headers: { "Content-Type": "application/json", ...getAuthHeader() },
                body: JSON.stringify({
                    taskId: task.id,
                    status: newStatus,
                    updatedBy: "Intern",
                    ...(newStatus === "DONE" && draft
                        ? { fileName: draft.fileName, fileUrl: draft.fileUrl }
                        : {}),
                }),
            });
            const data = await res.json();
            if (res.ok && data.success) {
                if (newStatus === "DONE") {
                    setProofDrafts((prev) => {
                        const copy = { ...prev };
                        delete copy[task.id];
                        return copy;
                    });
                    if (data.nextTaskUnlocked && data.unlockedTaskTitle) {
                        setFeedback({
                            type: "success",
                            text: `Task completed! Next task unlocked: ${data.unlockedTaskTitle}`,
                        });
                    } else if (data.trackCompleted) {
                        setFeedback({
                            type: "success",
                            text: "Congratulations! You have completed all levels of your internship track.",
                        });
                    } else {
                        setFeedback({ type: "success", text: "Task marked as completed." });
                    }
                }
                await fetchMyTasks();
            } else {
                setFeedback({ type: "error", text: data.error || "Could not update task." });
            }
        } catch (err) {
            console.error("Failed to update status:", err);
            setFeedback({ type: "error", text: "Network error while updating task." });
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
            const safeName = task.title.replace(/[^a-z0-9]+/gi, '_').slice(0, 40);
            const domainKey = matchDomainKey(task.projectName, task.title);
            const level = detectCyberManualLevel(task.title, task.projectName);
            const { generateDomainLabManualPdf } = await import('@/lib/domain-pdf-generator');
            await generateDomainLabManualPdf(getDomainLabManual(domainKey, level), task.deadline || todayStr, safeName);
        } catch (err) {
            console.error('Brief PDF generation failed:', err);
            setFeedback({ type: 'error', text: 'Could not generate Lab Manual PDF.' });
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
                    <h3 className="text-base font-bold text-slate-900 flex items-center gap-2 flex-wrap">
                        <ClipboardList className="w-4 h-4 text-amber-600" />
                        <span>My Track Tasks</span>
                        {activeTasks.length > 0 && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200">
                                {activeTasks.length} ACTIVE
                            </span>
                        )}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                        Start task, upload your PDF/PPT proof, and mark completed to unlock the next level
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
                            {(["ACTIVE", "ALL", "DONE"] as const).map((tab) => (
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
                                    {tab === "ACTIVE"
                                        ? `Active (${activeTasks.length})`
                                        : tab === "DONE"
                                        ? `Done (${completedTasks.length})`
                                        : `All (${tasks.length})`}
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Feedback Banner */}
            {feedback && (
                <div
                    className={`p-3 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
                        feedback.type === "success"
                            ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                            : "bg-rose-50 border-rose-200 text-rose-700"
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

            {/* First Day Starter PDFs uploaded by Admin for this domain */}
            {firstDayPdfs.length > 0 && (
                <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-4 space-y-3">
                    <div className="flex items-center gap-2 text-xs font-extrabold text-amber-900 uppercase tracking-wider">
                        <BookOpen className="w-4 h-4 text-amber-600" />
                        <span>First Day Starter PDFs ({firstDayPdfs.length})</span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                        {firstDayPdfs.map((pdf) => (
                            <div
                                key={pdf.id}
                                className="bg-white border border-amber-200/90 rounded-xl px-3 py-2.5 flex flex-wrap items-center justify-between gap-2"
                            >
                                <div className="flex items-center gap-2.5 min-w-0">
                                    <div className="w-8 h-8 rounded-lg bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center shrink-0">
                                        <FileText className="w-4 h-4" />
                                    </div>
                                    <div className="min-w-0">
                                        <p className="text-xs font-bold text-slate-900 truncate">{pdf.title}</p>
                                        <p className="text-[10px] text-slate-500 truncate">{pdf.fileName}</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                    <button
                                        type="button"
                                        onClick={() => setPreviewPdf({ fileName: pdf.fileName, fileUrl: pdf.fileData })}
                                        className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-[10px] font-bold cursor-pointer inline-flex items-center gap-1"
                                    >
                                        <Eye className="w-3 h-3" />
                                        View
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            handleDownloadPdf({
                                                id: pdf.id,
                                                fileName: pdf.fileName,
                                                fileUrl: pdf.fileData,
                                            })
                                        }
                                        className="px-2 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-[10px] font-bold cursor-pointer inline-flex items-center gap-1"
                                    >
                                        <Download className="w-3 h-3" />
                                        PDF
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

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
                        const isActive = task.status !== "DONE";
                        const pdfs = (task.attachments || []).filter((a) => a.fileUrl);
                        const proofUploaded = (task.attachments || []).some(
                            (a) => a.fileType === "submission_pdf" || a.fileType === "submission_ppt"
                        );
                        const draft = proofDrafts[task.id];
                        return (
                            <div
                                key={task.id}
                                className={`p-4 rounded-xl border transition-all ${
                                    isActive
                                        ? "bg-amber-50/35 border-amber-300/80 shadow-2xs"
                                        : "bg-slate-50/60 border-slate-200/90"
                                }`}
                            >
                                <div className="flex flex-wrap items-start justify-between gap-2">
                                    <div className="space-y-1 min-w-0 flex-1">
                                        <div className="flex flex-wrap items-center gap-1.5">
                                            {isActive && (
                                                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-amber-500 text-slate-950 uppercase tracking-wider">
                                                    Current Task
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

                                <div className="mt-2.5 flex items-center gap-2 text-xs text-slate-500">
                                    <FileText className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                                    <span>Click <strong>Download Brief PDF</strong> below for full practical steps &amp; code.</span>
                                </div>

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
                                                            {att.fileType === "submission_pdf" || att.fileType === "submission_ppt"
                                                                ? "Your Uploaded Proof Submission"
                                                                : att.fileType === "first_day_pdf"
                                                                ? "First Day Starter PDF"
                                                                : "Admin Task PDF Document"}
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

                                {/* Step 1 & Step 2 Action Cards: Download Daily Task PDF + Blue Upload Button */}
                                <div className="mt-3 pt-3 border-t border-slate-200/70 space-y-2.5">
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                        <button
                                            type="button"
                                            onClick={() => handleDownloadBriefPdf(task)}
                                            className="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white shadow-sm transition-all cursor-pointer group"
                                        >
                                            <div className="flex items-center gap-2.5 min-w-0 text-left">
                                                <div className="w-9 h-9 rounded-lg bg-amber-400 text-slate-950 flex items-center justify-center shrink-0">
                                                    <Download className="w-4 h-4" />
                                                </div>
                                                <div className="min-w-0">
                                                    <div className="text-xs font-extrabold tracking-wide text-white truncate">
                                                        Download Daily Task PDF
                                                    </div>
                                                    <div className="text-[10px] text-amber-300 font-medium truncate">
                                                        Step 1: Open Practical Guide &amp; Code
                                                    </div>
                                                </div>
                                            </div>
                                        </button>

                                        {task.status !== "DONE" && (
                                            <label className="w-full flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white shadow-sm transition-all cursor-pointer">
                                                <input
                                                    type="file"
                                                    accept=".pdf,.ppt,.pptx,application/pdf,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation"
                                                    className="hidden"
                                                    onChange={(e) => handleProofFileSelect(task.id, e.target.files?.[0] || null)}
                                                />
                                                <div className="flex items-center gap-2.5 min-w-0 text-left">
                                                    <div className="w-9 h-9 rounded-lg bg-white/20 text-white flex items-center justify-center shrink-0">
                                                        <UploadCloud className="w-4 h-4" />
                                                    </div>
                                                    <div className="min-w-0">
                                                        <div className="text-xs font-extrabold tracking-wide text-white truncate">
                                                            {updatingId === task.id
                                                                ? "Uploading & Unlocking..."
                                                                : "Upload Completed Task (PDF/PPT)"}
                                                        </div>
                                                        <div className="text-[10px] text-blue-100 font-medium truncate">
                                                            {draft
                                                                ? `Submitting: ${draft.fileName}`
                                                                : proofUploaded
                                                                ? "Proof uploaded — click to replace"
                                                                : "Step 2: Auto-unlocks next task on upload"}
                                                        </div>
                                                    </div>
                                                </div>
                                            </label>
                                        )}
                                    </div>
                                </div>

                                {/* Bottom Meta & Intern Status Actions */}
                                <div className="mt-3 pt-2.5 border-t border-slate-200/70 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                                    <div className="flex items-center gap-3 text-slate-500 font-medium">
                                        <span className="inline-flex items-center gap-1">
                                            <Calendar className="w-3.5 h-3.5 text-amber-600" />
                                            Assigned: {task.deadline || todayStr}
                                        </span>
                                    </div>

                                    <div className="flex items-center gap-2">
                                        {task.status === "TODO" && (
                                            <button
                                                type="button"
                                                disabled={updatingId === task.id}
                                                onClick={() => handleStatusChange(task, "IN_PROGRESS")}
                                                className="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 font-bold transition-colors cursor-pointer disabled:opacity-50"
                                            >
                                                {updatingId === task.id ? "Starting..." : "Start Task"}
                                            </button>
                                        )}
                                        {task.status !== "DONE" ? (
                                            <button
                                                type="button"
                                                disabled={updatingId === task.id}
                                                onClick={() => handleStatusChange(task, "DONE")}
                                                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold transition-colors cursor-pointer disabled:opacity-50 ${
                                                    draft || proofUploaded
                                                        ? "bg-emerald-600 hover:bg-emerald-500 text-white"
                                                        : "bg-slate-200 text-slate-600 hover:bg-slate-300"
                                                }`}
                                                title={draft || proofUploaded ? "Complete & unlock next task" : "Upload PDF or PPT proof first"}
                                            >
                                                <CheckCircle2 className="w-3.5 h-3.5" />
                                                <span>
                                                    {updatingId === task.id ? "Submitting..." : "Mark as Completed"}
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
