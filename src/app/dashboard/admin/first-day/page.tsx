"use client";

import { useState, useEffect, useCallback } from "react";
import {
    BookOpen,
    UploadCloud,
    FileText,
    Eye,
    Download,
    Trash2,
    CheckCircle2,
    AlertCircle,
    X,
} from "lucide-react";

type DomainKey = "WEB_DEVELOPMENT" | "CYBER_CLOUD" | "DATA_ANALYSIS" | "AIML_PYTHON";

interface FirstDayPdf {
    id: string;
    domainKey: DomainKey;
    slot: number;
    title: string;
    description: string | null;
    fileName: string;
    fileData: string;
    updatedAt: string;
}

const DOMAIN_OPTIONS: {
    key: DomainKey;
    label: string;
    slotDefaults: { 1: { title: string; desc: string }; 2: { title: string; desc: string } };
}[] = [
    {
        key: "WEB_DEVELOPMENT",
        label: "Web Development",
        slotDefaults: {
            1: {
                title: "About Web Development & Roadmap",
                desc: "First-day overview covering frontend, backend, tools, and project workflow.",
            },
            2: {
                title: "Basic Logic & Practical Exercises",
                desc: "Foundational logic-building problems and starter practical sheet.",
            },
        },
    },
    {
        key: "CYBER_CLOUD",
        label: "Cyber Security & Cloud Computing",
        slotDefaults: {
            1: {
                title: "Cyber Security & Cloud Fundamentals",
                desc: "Overview of lab VM safety, networking basics, and cloud account setup.",
            },
            2: {
                title: "Basic Lab Commands & Practical Sheet",
                desc: "Starter practical exercises for Nmap lab setup and static hosting.",
            },
        },
    },
    {
        key: "DATA_ANALYSIS",
        label: "Data Analysis",
        slotDefaults: {
            1: {
                title: "Data Analysis Workflow & Tools Guide",
                desc: "Overview of Excel -> SQL -> Power BI practical internship roadmap.",
            },
            2: {
                title: "Basic Logic & Data Cleaning Practical",
                desc: "Starter dataset instructions and logic-building practice sheet.",
            },
        },
    },
    {
        key: "AIML_PYTHON",
        label: "AI/ML Python",
        slotDefaults: {
            1: {
                title: "Python & AI/ML Internship Guide",
                desc: "Environment setup, libraries overview, and end-to-end ML workflow.",
            },
            2: {
                title: "Basic Python Logic & Practical Sheet",
                desc: "Starter logic exercises and dataset exploration instructions.",
            },
        },
    },
];

export default function FirstDayAdminPage() {
    const [activeDomain, setActiveDomain] = useState<DomainKey>("WEB_DEVELOPMENT");
    const [pdfs, setPdfs] = useState<FirstDayPdf[]>([]);
    const [loading, setLoading] = useState(true);
    const [statusMsg, setStatusMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);
    const [savingSlot, setSavingSlot] = useState<number | null>(null);
    const [previewPdf, setPreviewPdf] = useState<FirstDayPdf | null>(null);

    const [slotDrafts, setSlotDrafts] = useState<
        Record<1 | 2, { title: string; description: string; fileName: string; fileData: string }>
    >({
        1: { title: "", description: "", fileName: "", fileData: "" },
        2: { title: "", description: "", fileName: "", fileData: "" },
    });

    const loadPdfs = useCallback(async () => {
        setLoading(true);
        try {
            const res = await fetch("/api/admin/first-day");
            const data = await res.json();
            if (data.success && Array.isArray(data.pdfs)) {
                setPdfs(data.pdfs);
            }
        } catch (err) {
            console.error("Failed to fetch First Day PDFs:", err);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadPdfs();
    }, [loadPdfs]);

    // Sync slot draft fields when switching domains or after loading
    useEffect(() => {
        const domainCfg = DOMAIN_OPTIONS.find((d) => d.key === activeDomain)!;
        const slot1 = pdfs.find((p) => p.domainKey === activeDomain && p.slot === 1);
        const slot2 = pdfs.find((p) => p.domainKey === activeDomain && p.slot === 2);

        setSlotDrafts({
            1: {
                title: slot1?.title || domainCfg.slotDefaults[1].title,
                description: slot1?.description || domainCfg.slotDefaults[1].desc,
                fileName: "",
                fileData: "",
            },
            2: {
                title: slot2?.title || domainCfg.slotDefaults[2].title,
                description: slot2?.description || domainCfg.slotDefaults[2].desc,
                fileName: "",
                fileData: "",
            },
        });
    }, [activeDomain, pdfs]);

    const handleFileSelect = (slot: 1 | 2, file: File | null) => {
        if (!file) return;
        if (!file.name.toLowerCase().endsWith(".pdf")) {
            setStatusMsg({ type: "error", text: "Only PDF (.pdf) files are allowed." });
            return;
        }
        if (file.size > 8 * 1024 * 1024) {
            setStatusMsg({ type: "error", text: "PDF file must be smaller than 8 MB." });
            return;
        }

        const reader = new FileReader();
        reader.onload = () => {
            setSlotDrafts((prev) => ({
                ...prev,
                [slot]: {
                    ...prev[slot],
                    fileName: file.name,
                    fileData: String(reader.result || ""),
                },
            }));
            setStatusMsg(null);
        };
        reader.readAsDataURL(file);
    };

    const handleSaveSlot = async (slot: 1 | 2) => {
        const existing = pdfs.find((p) => p.domainKey === activeDomain && p.slot === slot);
        const draft = slotDrafts[slot];

        const finalFileName = draft.fileName || existing?.fileName || "";
        const finalFileData = draft.fileData || existing?.fileData || "";

        if (!draft.title.trim()) {
            setStatusMsg({ type: "error", text: `Please enter a title for PDF ${slot}.` });
            return;
        }
        if (!finalFileName || !finalFileData) {
            setStatusMsg({ type: "error", text: `Please select a PDF file for Slot ${slot}.` });
            return;
        }

        setSavingSlot(slot);
        setStatusMsg(null);
        try {
            const res = await fetch("/api/admin/first-day", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    domainKey: activeDomain,
                    slot,
                    title: draft.title.trim(),
                    description: draft.description.trim(),
                    fileName: finalFileName,
                    fileData: finalFileData,
                }),
            });
            const data = await res.json();
            if (data.success) {
                setStatusMsg({ type: "success", text: `PDF ${slot} saved successfully for this domain.` });
                await loadPdfs();
            } else {
                setStatusMsg({ type: "error", text: data.error || "Failed to save PDF." });
            }
        } catch {
            setStatusMsg({ type: "error", text: "Network error while saving PDF." });
        } finally {
            setSavingSlot(null);
        }
    };

    const handleDeleteSlot = async (slot: 1 | 2) => {
        if (!confirm(`Remove PDF ${slot} for this domain?`)) return;
        setSavingSlot(slot);
        setStatusMsg(null);
        try {
            const res = await fetch(`/api/admin/first-day?domainKey=${activeDomain}&slot=${slot}`, {
                method: "DELETE",
            });
            const data = await res.json();
            if (data.success) {
                setStatusMsg({ type: "success", text: `PDF ${slot} removed.` });
                await loadPdfs();
            } else {
                setStatusMsg({ type: "error", text: data.error || "Failed to remove PDF." });
            }
        } catch {
            setStatusMsg({ type: "error", text: "Network error while removing PDF." });
        } finally {
            setSavingSlot(null);
        }
    };

    const handleDownload = (pdf: FirstDayPdf) => {
        const link = document.createElement("a");
        link.href = pdf.fileData;
        link.download = pdf.fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const activeDomainObj = DOMAIN_OPTIONS.find((d) => d.key === activeDomain)!;

    return (
        <div className="space-y-6">
            {/* Page Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200">
                <div>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200 mb-1.5">
                        <BookOpen className="w-3.5 h-3.5 text-amber-600" />
                        Onboarding Starter Pack
                    </span>
                    <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                        First Day PDFs
                    </h1>
                    <p className="text-xs sm:text-sm text-slate-500 mt-1">
                        Upload 2 starter PDFs per domain. Every intern receives them automatically on their First Day (Level 1 task).
                    </p>
                </div>
            </div>

            {/* Domain Selector Tabs */}
            <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
                {DOMAIN_OPTIONS.map((dom) => {
                    const count = pdfs.filter((p) => p.domainKey === dom.key).length;
                    const isActive = activeDomain === dom.key;
                    return (
                        <button
                            key={dom.key}
                            type="button"
                            onClick={() => {
                                setActiveDomain(dom.key);
                                setStatusMsg(null);
                            }}
                            className={`shrink-0 px-4 py-2.5 rounded-xl text-xs font-bold border transition-all flex items-center gap-2 cursor-pointer ${
                                isActive
                                    ? "bg-slate-900 text-white border-slate-900 shadow-xs"
                                    : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50 hover:border-amber-300"
                            }`}
                        >
                            <span>{dom.label}</span>
                            <span
                                className={`text-[10px] px-1.5 py-0.5 rounded-full font-extrabold ${
                                    count === 2
                                        ? "bg-emerald-500/20 text-emerald-400"
                                        : isActive
                                        ? "bg-amber-400 text-slate-950"
                                        : "bg-slate-100 text-slate-600"
                                }`}
                            >
                                {count}/2
                            </span>
                        </button>
                    );
                })}
            </div>

            {/* Status Banner */}
            {statusMsg && (
                <div
                    className={`p-3.5 rounded-xl border text-xs font-semibold flex items-center gap-2 ${
                        statusMsg.type === "success"
                            ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                            : "bg-rose-50 border-rose-200 text-rose-700"
                    }`}
                >
                    {statusMsg.type === "success" ? (
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                    ) : (
                        <AlertCircle className="w-4 h-4 shrink-0" />
                    )}
                    <span>{statusMsg.text}</span>
                </div>
            )}

            {/* 2 PDF Upload Cards */}
            {loading ? (
                <div className="py-12 text-center text-xs text-slate-400">
                    Loading First Day starter PDFs...
                </div>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                    {([1, 2] as const).map((slot) => {
                        const existing = pdfs.find((p) => p.domainKey === activeDomain && p.slot === slot);
                        const draft = slotDrafts[slot];
                        return (
                            <div
                                key={slot}
                                className="bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 shadow-xs flex flex-col gap-4"
                            >
                                <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100">
                                    <div>
                                        <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-200">
                                            First Day PDF {slot}
                                        </span>
                                        <h2 className="text-base font-bold text-slate-900 mt-1.5">
                                            {activeDomainObj.label} — Slot {slot}
                                        </h2>
                                    </div>
                                    {existing && (
                                        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                                            <CheckCircle2 className="w-3 h-3" />
                                            Uploaded
                                        </span>
                                    )}
                                </div>

                                <div className="space-y-3">
                                    <div>
                                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                                            PDF Title
                                        </label>
                                        <input
                                            type="text"
                                            value={draft.title}
                                            onChange={(e) =>
                                                setSlotDrafts((prev) => ({
                                                    ...prev,
                                                    [slot]: { ...prev[slot], title: e.target.value },
                                                }))
                                            }
                                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-amber-500 focus:bg-white transition-all"
                                            placeholder="Enter PDF title"
                                        />
                                    </div>

                                    <div>
                                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                                            Short Description (Optional)
                                        </label>
                                        <textarea
                                            rows={2}
                                            value={draft.description}
                                            onChange={(e) =>
                                                setSlotDrafts((prev) => ({
                                                    ...prev,
                                                    [slot]: { ...prev[slot], description: e.target.value },
                                                }))
                                            }
                                            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-800 outline-none focus:border-amber-500 focus:bg-white transition-all resize-none"
                                            placeholder="Brief note about what this PDF covers..."
                                        />
                                    </div>

                                    {/* Current uploaded file info */}
                                    {existing && (
                                        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2">
                                            <div className="flex items-center gap-2 min-w-0">
                                                <div className="w-8 h-8 rounded-lg bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center shrink-0">
                                                    <FileText className="w-4 h-4" />
                                                </div>
                                                <div className="min-w-0">
                                                    <p className="text-xs font-bold text-slate-800 truncate">
                                                        {existing.fileName}
                                                    </p>
                                                    <p className="text-[10px] text-slate-400">
                                                        Updated {new Date(existing.updatedAt).toLocaleDateString()}
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-1.5 shrink-0">
                                                <button
                                                    type="button"
                                                    onClick={() => setPreviewPdf(existing)}
                                                    className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer"
                                                    title="View PDF"
                                                >
                                                    <Eye className="w-3.5 h-3.5" />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleDownload(existing)}
                                                    className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer"
                                                    title="Download PDF"
                                                >
                                                    <Download className="w-3.5 h-3.5" />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleDeleteSlot(slot)}
                                                    disabled={savingSlot === slot}
                                                    className="p-1.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-600 hover:bg-rose-100 cursor-pointer disabled:opacity-50"
                                                    title="Delete PDF"
                                                >
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                </button>
                                            </div>
                                        </div>
                                    )}

                                    {/* File Picker */}
                                    <label className="block border-2 border-dashed border-slate-200 hover:border-amber-400 rounded-xl p-4 text-center cursor-pointer transition-colors bg-slate-50/60">
                                        <input
                                            type="file"
                                            accept=".pdf,application/pdf"
                                            className="hidden"
                                            onChange={(e) => handleFileSelect(slot, e.target.files?.[0] || null)}
                                        />
                                        <UploadCloud className="w-5 h-5 text-amber-600 mx-auto mb-1" />
                                        <p className="text-xs font-semibold text-slate-700 truncate">
                                            {draft.fileName
                                                ? `Selected: ${draft.fileName}`
                                                : existing
                                                ? "Click to replace PDF file (max 8 MB)"
                                                : "Click to upload PDF file (max 8 MB)"}
                                        </p>
                                    </label>
                                </div>

                                <button
                                    type="button"
                                    disabled={savingSlot === slot}
                                    onClick={() => handleSaveSlot(slot)}
                                    className="mt-auto w-full py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs uppercase tracking-wider transition-all shadow-xs cursor-pointer disabled:opacity-50"
                                >
                                    {savingSlot === slot
                                        ? "Saving..."
                                        : existing
                                        ? `Update First Day PDF ${slot}`
                                        : `Save First Day PDF ${slot}`}
                                </button>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* PDF Preview Modal */}
            {previewPdf && (
                <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5">
                    <div className="bg-white rounded-2xl w-full max-w-4xl h-[85vh] flex flex-col shadow-2xl overflow-hidden border border-slate-200">
                        <div className="px-4 sm:px-5 py-3 border-b border-slate-200 flex items-center justify-between bg-slate-50">
                            <div className="flex items-center gap-2 min-w-0">
                                <FileText className="w-4 h-4 text-rose-600 shrink-0" />
                                <h4 className="font-bold text-sm text-slate-900 truncate">
                                    {previewPdf.title} — {previewPdf.fileName}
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
                                src={previewPdf.fileData}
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
