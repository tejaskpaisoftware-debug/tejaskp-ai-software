"use client";

import { useState, useEffect } from "react";
import { Download, CheckCircle, XCircle, FileText, Search, Edit2 } from "lucide-react";

interface AdminInternDocViewerProps {
    docType: "NOC" | "AADHAR" | "RESUME";
    title: string;
    subtitle: string;
}

export default function AdminInternDocViewer({ docType, title, subtitle }: AdminInternDocViewerProps) {
    const [documents, setDocuments] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [editingId, setEditingId] = useState<string | null>(null);
    const [viewingUrl, setViewingUrl] = useState<string | null>(null);

    useEffect(() => {
        fetchDocuments();
    }, [docType]);

    const fetchDocuments = async () => {
        setLoading(true);
        try {
            const res = await fetch(`/api/admin/documents/noc?type=${docType}`);
            const data = await res.json();
            if (data.success) {
                setDocuments(data.documents || []);
            }
        } catch (e) {
            console.error("Failed to fetch documents", e);
        } finally {
            setLoading(false);
        }
    };

    const handleStatusUpdate = async (id: string, newStatus: string) => {
        setDocuments((prev) => prev.map((d) => (d.id === id ? { ...d, status: newStatus } : d)));
        setEditingId(null);

        try {
            const res = await fetch("/api/admin/documents/noc", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ id, status: newStatus }),
            });
            if (!res.ok) throw new Error("Failed to update");
        } catch {
            alert("Failed to update status");
            fetchDocuments();
        }
    };

    const viewDocument = (base64Url: string) => {
        if (!base64Url) return;
        if (!base64Url.startsWith("data:")) {
            window.open(base64Url, "_blank");
            return;
        }
        try {
            const arr = base64Url.split(",");
            const mimeMatch = arr[0].match(/:(.*?);/);
            const mime = mimeMatch ? mimeMatch[1] : "application/pdf";
            const bstr = atob(arr[1]);
            let n = bstr.length;
            const u8arr = new Uint8Array(n);
            while (n--) {
                u8arr[n] = bstr.charCodeAt(n);
            }
            const blob = new Blob([u8arr], { type: mime });
            setViewingUrl(URL.createObjectURL(blob));
        } catch (e) {
            console.error("PDF View Error:", e);
            alert("Could not open document. Try downloading it.");
        }
    };

    const filteredDocs = documents.filter((doc) => {
        const q = search.toLowerCase();
        const domain = (doc.user?.department || doc.user?.course || "").toLowerCase();
        const empId = (doc.user?.employeeId || "").toLowerCase();
        return (
            (doc.user?.name || "").toLowerCase().includes(q) ||
            (doc.user?.mobile || "").includes(search) ||
            empId.includes(q) ||
            domain.includes(q)
        );
    });

    return (
        <div className="space-y-6">
            <header className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-200 gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900 tracking-tight">{title}</h1>
                    <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
                </div>
                <span className="text-xs font-bold px-3 py-1.5 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 self-start sm:self-auto">
                    Total Uploads: {documents.length}
                </span>
            </header>

            <div className="flex items-center gap-3 bg-white border border-slate-200/80 p-3 rounded-xl shadow-xs">
                <Search className="text-slate-400 ml-1" size={18} />
                <input
                    type="text"
                    placeholder="Search by intern name, ID, mobile, or domain..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="bg-transparent border-none outline-hidden text-slate-900 w-full placeholder-slate-400 text-xs sm:text-sm"
                />
            </div>

            <div className="bg-white border border-slate-200/80 rounded-xl overflow-hidden shadow-xs">
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="bg-slate-50 text-slate-600 uppercase text-[11px] font-bold tracking-wider border-b border-slate-200">
                            <tr>
                                <th className="p-4 pl-6">Intern Name</th>
                                <th className="p-4">Intern ID</th>
                                <th className="p-4">Domain</th>
                                <th className="p-4">Submitted Date</th>
                                <th className="p-4">Document</th>
                                <th className="p-4">Status</th>
                                <th className="p-4 pr-6 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-xs">
                            {loading ? (
                                <tr>
                                    <td colSpan={7} className="p-8 text-center text-slate-400">
                                        Loading {title.toLowerCase()}...
                                    </td>
                                </tr>
                            ) : filteredDocs.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="p-8 text-center text-slate-400">
                                        No {title.toLowerCase()} found.
                                    </td>
                                </tr>
                            ) : (
                                filteredDocs.map((doc) => {
                                    const internId = doc.user?.employeeId || (doc.user?.id ? doc.user.id.slice(0, 8).toUpperCase() : "-");
                                    const domain = doc.user?.department || doc.user?.course || "Unassigned";
                                    return (
                                        <tr key={doc.id} className="hover:bg-slate-50/70 transition-colors">
                                            <td className="p-4 pl-6">
                                                <div className="font-semibold text-slate-900 text-sm">{doc.user?.name || "Intern"}</div>
                                                <div className="text-[11px] text-slate-500">{doc.user?.mobile || ""}</div>
                                            </td>
                                            <td className="p-4">
                                                <span className="font-mono font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                                                    {internId}
                                                </span>
                                            </td>
                                            <td className="p-4">
                                                <span className="inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-purple-50 text-purple-700 border border-purple-200">
                                                    {domain}
                                                </span>
                                            </td>
                                            <td className="p-4 text-slate-600">
                                                {new Date(doc.createdAt).toLocaleDateString()}
                                            </td>
                                            <td className="p-4">
                                                <div className="flex items-center gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => viewDocument(doc.fileUrl)}
                                                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 font-semibold cursor-pointer"
                                                    >
                                                        <FileText className="w-3.5 h-3.5" />
                                                        <span>View PDF</span>
                                                    </button>
                                                    <a
                                                        href={doc.fileUrl}
                                                        download={doc.fileName || `${docType.toLowerCase()}.pdf`}
                                                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold"
                                                    >
                                                        <Download className="w-3.5 h-3.5" />
                                                        <span>Save</span>
                                                    </a>
                                                </div>
                                            </td>
                                            <td className="p-4">
                                                <span
                                                    className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                                                        doc.status === "APPROVED"
                                                            ? "bg-emerald-100 text-emerald-700"
                                                            : doc.status === "REJECTED"
                                                            ? "bg-rose-100 text-rose-700"
                                                            : "bg-amber-100 text-amber-800"
                                                    }`}
                                                >
                                                    {doc.status}
                                                </span>
                                            </td>
                                            <td className="p-4 pr-6 text-right">
                                                {editingId === doc.id || doc.status === "PENDING" || doc.status === "SUBMITTED" ? (
                                                    <div className="inline-flex items-center gap-1.5">
                                                        <button
                                                            type="button"
                                                            onClick={() => handleStatusUpdate(doc.id, "APPROVED")}
                                                            className="p-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 cursor-pointer"
                                                            title="Approve"
                                                        >
                                                            <CheckCircle className="w-4 h-4" />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleStatusUpdate(doc.id, "REJECTED")}
                                                            className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 cursor-pointer"
                                                            title="Reject"
                                                        >
                                                            <XCircle className="w-4 h-4" />
                                                        </button>
                                                    </div>
                                                ) : (
                                                    <button
                                                        type="button"
                                                        onClick={() => setEditingId(doc.id)}
                                                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold cursor-pointer"
                                                    >
                                                        <Edit2 className="w-3 h-3" />
                                                        <span>Edit</span>
                                                    </button>
                                                )}
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {viewingUrl && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4">
                    <div className="bg-white rounded-2xl w-full max-w-5xl h-[88vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200">
                        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 bg-slate-50">
                            <span className="text-sm font-bold text-slate-900">{title} Preview</span>
                            <button
                                type="button"
                                onClick={() => setViewingUrl(null)}
                                className="px-3 py-1 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-semibold cursor-pointer"
                            >
                                Close
                            </button>
                        </div>
                        <iframe src={viewingUrl} className="w-full flex-1 bg-slate-100" />
                    </div>
                </div>
            )}
        </div>
    );
}
