"use client";

import { motion, AnimatePresence } from "framer-motion";
import { useState, useEffect } from "react";
import {
    X,
    Plus,
    Search,
    Clock,
    CheckCircle2,
    FileText,
    Trash2,
    Check,
    Upload,
    Download,
    Eye,
    Users,
} from "lucide-react";

const getAuthHeader = (): HeadersInit => {
    const userStr = sessionStorage.getItem("currentUser") || sessionStorage.getItem("user");
    if (userStr) {
        try {
            const user = JSON.parse(userStr);
            if (user.token) return { Authorization: `Bearer ${user.token}` };
        } catch (e) {
            console.error(e);
        }
    }
    return {};
};

export default function AdminTasksPage() {
    const todayStr = new Date().toISOString().split("T")[0];

    const [tasks, setTasks] = useState<any[]>([]);
    const [users, setUsers] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    const [filterStatus, setFilterStatus] = useState("ALL");
    const [previewPdf, setPreviewPdf] = useState<{ fileName: string; fileUrl: string } | null>(null);

    // Form State
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [projectName, setProjectName] = useState("Daily Task");
    const [priority, setPriority] = useState("MEDIUM");
    const [deadline, setDeadline] = useState(todayStr);
    const [targetMode, setTargetMode] = useState<"SINGLE" | "ALL_INTERNS" | "DOMAIN">("SINGLE");
    const [assignedToId, setAssignedToId] = useState("");
    const [targetDomain, setTargetDomain] = useState("");
    const [pdfFile, setPdfFile] = useState<{ name: string; data: string } | null>(null);
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        fetchTasks();
        fetchUsers();
    }, []);

    const fetchTasks = async () => {
        setLoading(true);
        try {
            const res = await fetch("/api/admin/tasks", { headers: { ...getAuthHeader() } });
            const data = await res.json();
            if (data.success) setTasks(data.tasks);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    const fetchUsers = async () => {
        try {
            const res = await fetch("/api/admin/users", { headers: { ...getAuthHeader() } });
            const data = await res.json();
            if (data.users) {
                const filtered = data.users.filter((u: any) => u.role !== "ADMIN");
                setUsers(filtered);
                if (filtered.length === 1 && !assignedToId) {
                    setAssignedToId(filtered[0].id);
                }
            }
        } catch (e) {
            console.error(e);
        }
    };

    const uniqueDomains = Array.from(
        new Set(
            users
                .map((u: any) => (u.department || u.course || "").trim())
                .filter((d: string) => d.length > 0)
        )
    );

    const handlePdfSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (file.type !== "application/pdf") {
            alert("Please upload a valid PDF file (.pdf).");
            e.target.value = "";
            return;
        }

        if (file.size > 3.5 * 1024 * 1024) {
            alert("PDF size must be 3.5 MB or less for reliable upload.");
            e.target.value = "";
            return;
        }

        const reader = new FileReader();
        reader.onload = () => {
            if (typeof reader.result === "string") {
                setPdfFile({
                    name: file.name,
                    data: reader.result,
                });
            }
        };
        reader.readAsDataURL(file);
    };

    const handleCreateTask = async (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            const res = await fetch("/api/admin/tasks", {
                method: "POST",
                headers: { "Content-Type": "application/json", ...getAuthHeader() },
                body: JSON.stringify({
                    title,
                    description,
                    projectName,
                    priority,
                    deadline,
                    targetMode,
                    assignedToId,
                    targetDomain,
                    pdfName: pdfFile?.name || null,
                    pdfData: pdfFile?.data || null,
                }),
            });
            const data = await res.json();

            if (data.success) {
                setShowCreateModal(false);
                fetchTasks();
                setTitle("");
                setDescription("");
                setProjectName("Daily Task");
                setDeadline(todayStr);
                setTargetMode("SINGLE");
                setAssignedToId("");
                setTargetDomain("");
                setPriority("MEDIUM");
                setPdfFile(null);
            } else {
                alert("Error: " + (data.error || "Failed to create task"));
            }
        } catch (e: any) {
            console.error("Submission error:", e);
            alert("Submission failed: " + e.message);
        } finally {
            setSubmitting(false);
        }
    };

    const handleMarkAsDone = async (taskId: string) => {
        try {
            const res = await fetch("/api/user/tasks", {
                method: "PATCH",
                headers: { "Content-Type": "application/json", ...getAuthHeader() },
                body: JSON.stringify({
                    taskId,
                    status: "DONE",
                    comment: "Task approved by administrator",
                    updatedBy: "Admin",
                }),
            });
            if (res.ok) fetchTasks();
        } catch (e) {
            console.error(e);
        }
    };

    const handleDeleteTask = async (taskId: string) => {
        if (!confirm("Are you sure you want to delete this task?")) return;

        try {
            const res = await fetch(`/api/admin/tasks?taskId=${taskId}`, {
                method: "DELETE",
                headers: { ...getAuthHeader() },
            });
            const data = await res.json();
            if (data.success) {
                fetchTasks();
            } else {
                alert(data.error || "Failed to delete task");
            }
        } catch (e) {
            console.error("Delete failed", e);
            alert("Connection error occurred while deleting task");
        }
    };

    const handleDownloadPdf = (att: any) => {
        const link = document.createElement("a");
        link.href = att.fileUrl;
        link.download = att.fileName || "task-brief.pdf";
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const filteredTasks = tasks.filter((t) => {
        const matchesSearch =
            t.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
            (t.assignedTo && t.assignedTo.name && t.assignedTo.name.toLowerCase().includes(searchTerm.toLowerCase())) ||
            (t.projectName && t.projectName.toLowerCase().includes(searchTerm.toLowerCase()));
        const matchesStatus =
            filterStatus === "ALL"
                ? true
                : filterStatus === "TODAY"
                ? t.deadline === todayStr || (t.createdAt && t.createdAt.split("T")[0] === todayStr)
                : t.status === filterStatus;
        return matchesSearch && matchesStatus;
    });

    const statusPills: Record<string, string> = {
        DONE: "bg-emerald-50 text-emerald-700 border-emerald-200",
        REVIEW: "bg-purple-50 text-purple-700 border-purple-200",
        IN_PROGRESS: "bg-blue-50 text-blue-700 border-blue-200",
        TODO: "bg-slate-100 text-slate-700 border-slate-200",
    };

    const priorityPills: Record<string, string> = {
        HIGH: "text-rose-600 bg-rose-50 border-rose-200",
        MEDIUM: "text-amber-700 bg-amber-50 border-amber-200",
        LOW: "text-slate-600 bg-slate-100 border-slate-200",
    };

    return (
        <div className="space-y-6 animate-in fade-in duration-300">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-slate-200 gap-4">
                <div>
                    <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                        Daily Task &amp; PDF Assignment Center
                    </h1>
                    <p className="text-sm text-slate-500 mt-1">
                        Assign daily tasks with PDF briefs to individual interns, domains, or broadcast to everyone.
                    </p>
                </div>

                <button
                    onClick={() => setShowCreateModal(true)}
                    className="inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-400 text-slate-950 px-4 py-2.5 rounded-lg text-xs font-bold transition-all shadow-xs shadow-amber-500/20 cursor-pointer"
                >
                    <Plus className="w-4 h-4" />
                    <span>Assign Daily Task / PDF</span>
                </button>
            </div>

            {/* Filter and Search Bar */}
            <div className="flex flex-col sm:flex-row gap-3 items-center justify-between bg-white p-3.5 rounded-xl border border-slate-200/90 shadow-xs">
                <div className="relative w-full sm:w-80">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
                    <input
                        type="text"
                        placeholder="Search tasks, interns, or projects..."
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg py-2 pl-9 pr-3 text-xs text-slate-800 placeholder-slate-400 outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>

                <div className="flex gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
                    {["ALL", "TODAY", "TODO", "IN_PROGRESS", "REVIEW", "DONE"].map((s) => (
                        <button
                            key={s}
                            onClick={() => setFilterStatus(s)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors border cursor-pointer ${
                                filterStatus === s
                                    ? "bg-amber-500 text-slate-950 border-amber-500 shadow-xs"
                                    : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                            }`}
                        >
                            {s.replace("_", " ")}
                        </button>
                    ))}
                </div>
            </div>

            {/* Tasks Grid */}
            {loading ? (
                <div className="text-center py-24 text-slate-500 bg-white rounded-2xl border border-slate-200/80">
                    <div className="w-6 h-6 border-2 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                    <p className="text-xs font-medium">Loading tasks...</p>
                </div>
            ) : filteredTasks.length === 0 ? (
                <div className="text-center py-20 bg-white rounded-2xl border border-slate-200/80 shadow-xs">
                    <CheckCircle2 className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    <p className="text-sm font-semibold text-slate-700">No tasks found</p>
                    <p className="text-xs text-slate-400 mt-1">
                        Click &quot;Assign Daily Task / PDF&quot; to upload a task document for interns.
                    </p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {filteredTasks.map((task) => {
                        const isToday =
                            task.deadline === todayStr ||
                            (task.createdAt && task.createdAt.split("T")[0] === todayStr);
                        const pdfAttachments = (task.attachments || []).filter((a: any) => a.fileUrl);

                        return (
                            <motion.div
                                key={task.id}
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
                            >
                                <div>
                                    <div className="flex items-center justify-between gap-2 mb-3">
                                        <div className="flex items-center gap-1.5 flex-wrap">
                                            {isToday && (
                                                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-500 text-slate-950 uppercase tracking-wider">
                                                    TODAY
                                                </span>
                                            )}
                                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700 uppercase tracking-wider border border-slate-200">
                                                {task.projectName || "Daily Task"}
                                            </span>
                                        </div>
                                        <span
                                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider border ${
                                                statusPills[task.status] || "bg-slate-100 text-slate-700"
                                            }`}
                                        >
                                            {task.status.replace("_", " ")}
                                        </span>
                                    </div>

                                    <h3 className="font-bold text-slate-900 text-base mb-1.5 leading-snug">
                                        {task.title}
                                    </h3>

                                    {task.description && (
                                        <p className="text-xs text-slate-500 line-clamp-2 mb-3">
                                            {task.description}
                                        </p>
                                    )}

                                    {/* Attached PDF */}
                                    {pdfAttachments.length > 0 && (
                                        <div className="mb-3 space-y-1.5">
                                            {pdfAttachments.map((att: any) => (
                                                <div
                                                    key={att.id}
                                                    className="flex items-center justify-between gap-2 p-2 rounded-xl bg-rose-50/70 border border-rose-200/80"
                                                >
                                                    <div className="flex items-center gap-2 min-w-0">
                                                        <FileText className="w-4 h-4 text-rose-600 shrink-0" />
                                                        <span className="text-[11px] font-bold text-slate-800 truncate">
                                                            {att.fileName}
                                                        </span>
                                                    </div>
                                                    <div className="flex items-center gap-1 shrink-0">
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                setPreviewPdf({
                                                                    fileName: att.fileName,
                                                                    fileUrl: att.fileUrl,
                                                                })
                                                            }
                                                            className="p-1 text-slate-600 hover:text-slate-950 hover:bg-white rounded cursor-pointer"
                                                            title="View PDF"
                                                        >
                                                            <Eye className="w-3.5 h-3.5" />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleDownloadPdf(att)}
                                                            className="p-1 text-amber-700 hover:text-amber-900 hover:bg-white rounded cursor-pointer"
                                                            title="Download PDF"
                                                        >
                                                            <Download className="w-3.5 h-3.5" />
                                                        </button>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}

                                    {/* Assignee Pill */}
                                    <div className="flex items-center gap-2.5 p-2.5 bg-slate-50 rounded-xl border border-slate-200/80 mb-3">
                                        <div className="w-8 h-8 rounded-full bg-slate-200 border border-slate-300 flex items-center justify-center font-bold text-slate-700 text-xs shrink-0 overflow-hidden">
                                            {task.assignedTo?.photoUrl ? (
                                                <img
                                                    src={task.assignedTo.photoUrl}
                                                    alt={task.assignedTo.name}
                                                    className="w-full h-full object-cover"
                                                />
                                            ) : task.assignedTo?.name ? (
                                                task.assignedTo.name.slice(0, 2).toUpperCase()
                                            ) : (
                                                "?"
                                            )}
                                        </div>
                                        <div className="min-w-0">
                                            <p className="text-xs font-bold text-slate-800 truncate">
                                                {task.assignedTo?.name}
                                            </p>
                                            <p className="text-[10px] text-slate-400 uppercase font-medium tracking-tight truncate">
                                                {task.assignedTo?.department ||
                                                    task.assignedTo?.course ||
                                                    task.assignedTo?.role}
                                            </p>
                                        </div>
                                    </div>

                                    {/* Meta: Deadline and Priority */}
                                    <div className="grid grid-cols-2 gap-2 text-[11px] mb-4">
                                        <div className="flex items-center gap-1.5 text-slate-600 bg-slate-50 p-2 rounded-lg border border-slate-200/70">
                                            <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                                            <span className="truncate">{task.deadline || "No deadline"}</span>
                                        </div>
                                        <div
                                            className={`flex items-center justify-center font-semibold p-2 rounded-lg border text-[10px] uppercase tracking-wider ${
                                                priorityPills[task.priority] || "text-slate-600 bg-slate-50"
                                            }`}
                                        >
                                            {task.priority} Priority
                                        </div>
                                    </div>
                                </div>

                                {/* Actions Footer */}
                                <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
                                    {task.status !== "DONE" && (
                                        <button
                                            onClick={() => handleMarkAsDone(task.id)}
                                            className="flex-1 py-1.5 px-3 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                                        >
                                            <Check className="w-3.5 h-3.5" />
                                            <span>Mark Done</span>
                                        </button>
                                    )}

                                    <button
                                        onClick={() => handleDeleteTask(task.id)}
                                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors border border-transparent hover:border-rose-200 cursor-pointer"
                                        title="Delete task"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            </motion.div>
                        );
                    })}
                </div>
            )}

            {/* Create Task Modal */}
            <AnimatePresence>
                {showCreateModal && (
                    <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
                        <motion.div
                            initial={{ scale: 0.95, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.95, opacity: 0 }}
                            className="bg-white border border-slate-200 rounded-2xl p-6 w-full max-w-lg shadow-xl relative max-h-[90vh] overflow-y-auto"
                        >
                            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
                                <div>
                                    <h3 className="text-base font-bold text-slate-900">
                                        Assign Daily Task &amp; PDF
                                    </h3>
                                    <p className="text-[11px] text-slate-500">
                                        Interns will immediately see this in their dashboard
                                    </p>
                                </div>
                                <button
                                    onClick={() => setShowCreateModal(false)}
                                    className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                                >
                                    <X className="w-5 h-5" />
                                </button>
                            </div>

                            <form onSubmit={handleCreateTask} className="space-y-4 text-xs">
                                <div>
                                    <label className="text-[11px] font-semibold text-slate-500 uppercase block mb-1">
                                        Task Title
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        placeholder="e.g. Build REST API & Responsive Login Screen"
                                        value={title}
                                        onChange={(e) => setTitle(e.target.value)}
                                        className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="text-[11px] font-semibold text-slate-500 uppercase block mb-1">
                                            Task Category / Project
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="e.g. Daily Task"
                                            value={projectName}
                                            onChange={(e) => setProjectName(e.target.value)}
                                            className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-slate-800"
                                        />
                                    </div>
                                    <div>
                                        <label className="text-[11px] font-semibold text-slate-500 uppercase block mb-1">
                                            Priority
                                        </label>
                                        <select
                                            value={priority}
                                            onChange={(e) => setPriority(e.target.value)}
                                            className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-slate-800"
                                        >
                                            <option value="LOW">Low</option>
                                            <option value="MEDIUM">Medium</option>
                                            <option value="HIGH">High</option>
                                        </select>
                                    </div>
                                </div>

                                {/* Target Audience Selector */}
                                <div className="bg-amber-50/60 border border-amber-200/80 rounded-xl p-3 space-y-2.5">
                                    <label className="text-[11px] font-bold text-amber-900 uppercase flex items-center gap-1.5">
                                        <Users className="w-3.5 h-3.5 text-amber-600" />
                                        Assign To
                                    </label>
                                    <div className="grid grid-cols-3 gap-1.5">
                                        {[
                                            { id: "SINGLE", label: "Single Intern" },
                                            { id: "ALL_INTERNS", label: "All Interns" },
                                            { id: "DOMAIN", label: "By Domain" },
                                        ].map((m) => (
                                            <button
                                                key={m.id}
                                                type="button"
                                                onClick={() => setTargetMode(m.id as any)}
                                                className={`py-1.5 px-2 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                                                    targetMode === m.id
                                                        ? "bg-slate-900 text-white border-slate-900"
                                                        : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                                                }`}
                                            >
                                                {m.label}
                                            </button>
                                        ))}
                                    </div>

                                    {targetMode === "SINGLE" && (
                                        <select
                                            required
                                            value={assignedToId}
                                            onChange={(e) => setAssignedToId(e.target.value)}
                                            className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-slate-800"
                                        >
                                            <option value="">Select Intern / Assignee</option>
                                            {users.map((u) => (
                                                <option key={u.id} value={u.id}>
                                                    {u.name} ({u.department || u.course || u.role})
                                                </option>
                                            ))}
                                        </select>
                                    )}

                                    {targetMode === "DOMAIN" && (
                                        <input
                                            type="text"
                                            list="task-domains"
                                            required
                                            placeholder="Enter Domain (e.g. Web Development, Python)"
                                            value={targetDomain}
                                            onChange={(e) => setTargetDomain(e.target.value)}
                                            className="w-full bg-white border border-slate-200 rounded-lg p-2.5 text-slate-800"
                                        />
                                    )}
                                    <datalist id="task-domains">
                                        {uniqueDomains.map((d) => (
                                            <option key={d} value={d} />
                                        ))}
                                    </datalist>

                                    {targetMode === "ALL_INTERNS" && (
                                        <p className="text-[11px] text-amber-800 font-medium">
                                            This daily task &amp; PDF will be assigned to all active interns (
                                            {users.filter((u) => u.role === "STUDENT").length} interns).
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label className="text-[11px] font-semibold text-slate-500 uppercase block mb-1">
                                        Task Date / Deadline
                                    </label>
                                    <input
                                        type="date"
                                        value={deadline}
                                        onChange={(e) => setDeadline(e.target.value)}
                                        className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-slate-800"
                                    />
                                </div>

                                {/* PDF Upload Section */}
                                <div>
                                    <label className="text-[11px] font-semibold text-slate-500 uppercase block mb-1">
                                        Upload Task PDF (Optional • Max 3.5 MB)
                                    </label>
                                    {pdfFile ? (
                                        <div className="flex items-center justify-between p-2.5 rounded-xl bg-emerald-50 border border-emerald-200">
                                            <div className="flex items-center gap-2 min-w-0">
                                                <FileText className="w-4 h-4 text-emerald-700 shrink-0" />
                                                <span className="font-bold text-emerald-900 truncate">
                                                    {pdfFile.name}
                                                </span>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => setPdfFile(null)}
                                                className="text-xs font-bold text-rose-600 hover:underline px-2 cursor-pointer"
                                            >
                                                Remove
                                            </button>
                                        </div>
                                    ) : (
                                        <label className="flex items-center justify-center gap-2 p-3 border-2 border-dashed border-slate-300 hover:border-amber-500 rounded-xl bg-slate-50/70 hover:bg-amber-50/40 cursor-pointer transition-colors text-slate-600 font-semibold">
                                            <Upload className="w-4 h-4 text-amber-600" />
                                            <span>Click to Upload Task Brief PDF (.pdf)</span>
                                            <input
                                                type="file"
                                                accept="application/pdf"
                                                onChange={handlePdfSelect}
                                                className="hidden"
                                            />
                                        </label>
                                    )}
                                </div>

                                <div>
                                    <label className="text-[11px] font-semibold text-slate-500 uppercase block mb-1">
                                        Task Instructions / Description
                                    </label>
                                    <textarea
                                        rows={3}
                                        placeholder="Enter detailed daily task instructions or notes..."
                                        value={description}
                                        onChange={(e) => setDescription(e.target.value)}
                                        className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-slate-800"
                                    />
                                </div>

                                <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                                    <button
                                        type="button"
                                        onClick={() => setShowCreateModal(false)}
                                        className="px-4 py-2 border border-slate-200 rounded-lg font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={submitting}
                                        className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-lg shadow-xs shadow-amber-500/20 disabled:opacity-50 cursor-pointer"
                                    >
                                        {submitting ? "Assigning..." : "Assign Task"}
                                    </button>
                                </div>
                            </form>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* PDF Preview Modal */}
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
                            <button
                                type="button"
                                onClick={() => setPreviewPdf(null)}
                                className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-200/70 cursor-pointer"
                            >
                                <X className="w-5 h-5" />
                            </button>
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
