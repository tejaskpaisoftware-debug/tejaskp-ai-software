'use client';


import { useState, useEffect, useRef } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
// AdminSidebar removed (handled by layout)
import UserCard from "./UserCard";
import { User as UserIcon, ShieldCheck, GraduationCap, Briefcase, Building2, Phone, Mail, CreditCard, HeartPulse, X, Check, Camera, RefreshCw, Unlock, KeyRound, Lock, Eye, EyeOff, ChevronDown, Layers } from "lucide-react";
import { getDaysLeftUntilEndDate, getEffectiveEndDate, toDateInputValue } from "@/lib/internship-dates";

const SalarySlipTemplate = dynamic(() => import('@/components/documents/SalarySlipTemplate'), { ssr: false });
const AttendanceChartModal = dynamic(() => import('@/components/admin/AttendanceChartModal'), { ssr: false });

interface User {
    id: string;
    name: string;
    email: string;
    mobile: string;
    parentMobile?: string;
    role: string;
    status: string;
    createdAt: string;
    course?: string; // Opt
    paymentMode?: string;
    totalFees?: number;
    paidAmount?: number;
    pendingAmount?: number;
    joiningDate?: string;
    endDate?: string;
    joiningLetters?: any[];
    salarySlips?: any[];
    salaryDetails?: string; // JSON

    // Extended Profile
    department?: string;
    designation?: string;
    employeeId?: string;
    photoUrl?: string;
    reportingManager?: string;
    skills?: string;
    dob?: string;
    bloodGroup?: string;
    currentAddress?: string;
    permanentAddress?: string;
    emergencyContact?: string;
    pendingUpdate?: string;
    bankName?: string;
    accountNumber?: string;
    ifscCode?: string;
    panNumber?: string;
    leaveBalances?: any[];
    aadharCard?: string;
    faceDescriptor?: string | null;
}

export default function UsersPage() {
    const router = useRouter();
    const [users, setUsers] = useState<User[]>([]);
    const [activeRole, setActiveRole] = useState("STUDENT"); // Default tab
    const [selectedDomain, setSelectedDomain] = useState("ALL");
    const [showDomainMenu, setShowDomainMenu] = useState(false);
    const [loading, setLoading] = useState(true);
    const [uploadStatus, setUploadStatus] = useState<'idle' | 'uploading' | 'success' | 'error'>('idle');
    const [uploadMsg, setUploadMsg] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [editingUser, setEditingUser] = useState<User | null>(null);
    const [newPassword, setNewPassword] = useState('');
    const [showEditPassword, setShowEditPassword] = useState(false);
    const [approvalUser, setApprovalUser] = useState<User | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Report Sending State
    const [reportModal, setReportModal] = useState<{ isOpen: boolean, user: User | null }>({ isOpen: false, user: null });
    const [reportPeriod, setReportPeriod] = useState<string>('monthly');
    const [isSendingReport, setIsSendingReport] = useState(false);

    // Salary Slip View State
    const [salarySlipModal, setSalarySlipModal] = useState<{ isOpen: boolean, step: 'SELECT' | 'VIEW', userId: string, userName: string, userEmail?: string, data?: any } | null>(null);
    const [viewMonth, setViewMonth] = useState("January");
    const [viewYear, setViewYear] = useState("2026");
    const [viewLoading, setViewLoading] = useState(false);
    const [isGenerating, setIsGenerating] = useState(false);
    const [isSendingEmail, setIsSendingEmail] = useState(false);
    const [attendanceModal, setAttendanceModal] = useState<{ isOpen: boolean, user: User | null }>({ isOpen: false, user: null });
    const salarySlipRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        fetchUsers();
    }, []);

    const fetchUsers = async () => {
        setLoading(true);
        try {
            const res = await fetch('/api/admin/users');
            if (res.ok) {
                const data = await res.json();
                setUsers(data.users || []);
            }
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setUploadStatus('uploading');
        setUploadMsg('Uploading and processing...');

        const formData = new FormData();
        formData.append("file", file);

        try {
            const res = await fetch('/api/admin/students/upload', {
                method: 'POST',
                body: formData
            });
            const data = await res.json();

            if (data.success) {
                setUploadStatus('success');
                setUploadMsg(data.message || 'Data imported successfully!');
                fetchUsers(); // Refresh list
                setTimeout(() => setUploadStatus('idle'), 3000);
            } else {
                setUploadStatus('error');
                setUploadMsg(data.error || 'Upload failed');
            }
        } catch (err: any) {
            setUploadStatus('error');
            setUploadMsg(err.message || "Network error");
        } finally {
            // Reset input
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    };

    const handleDelete = async (userId: string) => {
        if (!confirm("Are you sure you want to delete this user? This cannot be undone.")) return;

        setUploadStatus('uploading');
        setUploadMsg("Deleting user...");

        try {
            const res = await fetch(`/api/admin/users/${userId}`, { method: 'DELETE' });
            const data = await res.json();

            if (data.success) {
                setUploadStatus('success');
                setUploadMsg('User deleted successfully');
                fetchUsers();
                setTimeout(() => setUploadStatus('idle'), 3000);
            } else {
                setUploadStatus('error');
                setUploadMsg(data.error || 'Failed to delete user');
            }
        } catch (err) {
            console.error(err);
            setUploadStatus('error');
            setUploadMsg('Network error during deletion');
        }
    };

    const handleUpdateStatus = async (userId: string, newStatus: string) => {
        setUploadStatus('uploading');
        setUploadMsg(`Updating status to ${newStatus}...`);

        try {
            const res = await fetch(`/api/admin/users/${userId}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status: newStatus })
            });
            const data = await res.json();

            if (data.success) {
                setUploadStatus('success');
                setUploadMsg('User status updated');
                // Optimistic update
                setUsers(users.map(u => u.id === userId ? { ...u, status: newStatus } : u));
                setTimeout(() => setUploadStatus('idle'), 2000);
            } else {
                setUploadStatus('error');
                setUploadMsg(data.error || 'Failed to update status');
            }
        } catch (err) {
            console.error(err);
            setUploadStatus('error');
            setUploadMsg('Network error');
        }
    };

    const handleUpdateUser = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingUser) return;

        setUploadStatus('uploading');
        setUploadMsg("Updating user...");

        // Avoid sending any existing password hash back; only send password if admin entered a new one
        const finalBody: Record<string, any> = { ...editingUser };
        delete finalBody.password;
        if (newPassword.trim().length > 0) {
            finalBody.password = newPassword.trim();
        }
        console.log("Saving User Data:", { ...finalBody, password: finalBody.password ? "[UPDATED]" : undefined });

        try {
            const res = await fetch(`/api/admin/users/${editingUser.id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(finalBody)
            });
            const data = await res.json();

            if (data.success) {
                setUploadStatus('success');
                setUploadMsg('User updated successfully');
                setEditingUser(null); // Close modal
                setNewPassword('');
                setShowEditPassword(false);
                fetchUsers();
                setTimeout(() => setUploadStatus('idle'), 3000);
            } else {
                setUploadStatus('error');
                setUploadMsg(data.error + (data.details ? `: ${data.details}` : '') || 'Failed to update user');
            }
        } catch (err) {
            console.error(err);
            setUploadStatus('error');
            setUploadMsg('Network error');
        }
    };

    const handleApprovalAction = async (userId: string, action: 'APPROVE' | 'REJECT') => {
        setUploadStatus('uploading');
        setUploadMsg(`${action === 'APPROVE' ? 'Approving' : 'Rejecting'} update...`);

        try {
            const res = await fetch('/api/admin/profile-approval', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ userId, action })
            });
            const data = await res.json();

            if (data.success) {
                setUploadStatus('success');
                setUploadMsg(data.message);
                setApprovalUser(null);
                fetchUsers();
                setTimeout(() => setUploadStatus('idle'), 3000);
            } else {
                setUploadStatus('error');
                setUploadMsg(data.message || 'Action failed');
            }
        } catch (error) {
            console.error(error);
            setUploadStatus('error');
            setUploadMsg("Network error");
        }
    };

    const handleMarkLate = async (userId: string) => {
        if (!confirm("Are you sure you want to manually mark this student as LATE for today? This will trigger a WhatsApp message if it's their 3rd late.")) return;

        setUploadStatus('uploading');
        setUploadMsg('Marking student as LATE...');

        try {
            const res = await fetch(`/api/admin/users/${userId}/mark-late`, {
                method: 'POST'
            });
            const data = await res.json();

            if (data.success) {
                setUploadStatus('success');
                setUploadMsg(data.message);
                setTimeout(() => setUploadStatus('idle'), 4000);
            } else {
                setUploadStatus('error');
                setUploadMsg(data.message || data.error || 'Failed to mark late');
            }
        } catch (error) {
            console.error(error);
            setUploadStatus('error');
            setUploadMsg("Network error");
        }
    };

    const handleMarkSickLeave = async (userId: string) => {
        if (!confirm("Are you sure you want to manually mark this student on SICK LEAVE for today? This will trigger a WhatsApp message to the parents and student.")) return;

        setUploadStatus('uploading');
        setUploadMsg('Marking student as Sick...');

        try {
            const res = await fetch(`/api/admin/users/${userId}/mark-sick-leave`, {
                method: 'POST'
            });
            const data = await res.json();

            if (data.success) {
                setUploadStatus('success');
                setUploadMsg(data.message);
                setTimeout(() => setUploadStatus('idle'), 4000);
            } else {
                setUploadStatus('error');
                setUploadMsg(data.message || data.error || 'Failed to mark sick leave');
            }
        } catch (error) {
            console.error(error);
            setUploadStatus('error');
            setUploadMsg("Network error");
        }
    };

    const handleMarkCasualLeave = async (userId: string) => {
        // First confirm they want to do this
        if (!confirm("Are you sure you want to manually process a Casual Leave for this student? WhatsApp messages will be triggered based on your next answer.")) return;

        // Ask the critical 2-day rule question
        const informedInAdvance = confirm("Did the student apply for this leave AT LEAST 2 days in advance?\n\nClick [OK] for YES (Approve Leave).\nClick [Cancel] for NO (Reject Leave).");

        // Use today's date automatically
        const dateStr = new Date().toISOString().split('T')[0];

        setUploadStatus('uploading');
        setUploadMsg(informedInAdvance ? 'Approving Casual Leave...' : 'Rejecting Casual Leave...');

        try {
            const res = await fetch(`/api/admin/users/${userId}/process-cl`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    informedInAdvance,
                    date: dateStr
                })
            });
            const data = await res.json();

            if (data.success) {
                setUploadStatus('success');
                setUploadMsg(data.message);
                setTimeout(() => setUploadStatus('idle'), 5000);
            } else {
                setUploadStatus('error');
                setUploadMsg(data.message || data.error || 'Failed to process casual leave');
            }
        } catch (error) {
            console.error(error);
            setUploadStatus('error');
            setUploadMsg("Network error");
        }
    };

    const handleSendReport = async () => {
        if (!reportModal.user) return;

        setIsSendingReport(true);
        setUploadStatus('uploading');
        setUploadMsg(`Generating and sending ${reportPeriod} report via WhatsApp...`);

        try {
            const res = await fetch(`/api/admin/reports/send-whatsapp`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    userId: reportModal.user.id,
                    period: reportPeriod
                })
            });
            const data = await res.json();

            if (data.success) {
                setUploadStatus('success');
                setUploadMsg(data.message);
                setReportModal({ isOpen: false, user: null });
                setTimeout(() => setUploadStatus('idle'), 5000);
            } else {
                setUploadStatus('error');
                setUploadMsg(data.message || data.error || 'Failed to send report');
            }
        } catch (error) {
            console.error(error);
            setUploadStatus('error');
            setUploadMsg("Network error");
        } finally {
            setIsSendingReport(false);
        }
    };

    // Filter users based on Search Query
    const filteredUsers = users.filter(user => {
        if (!searchQuery) return true;
        const query = searchQuery.toLowerCase();
        return (
            (user.name && user.name.toLowerCase().includes(query)) ||
            (user.mobile && user.mobile.includes(query)) ||
            (user.course && user.course.toLowerCase().includes(query)) ||
            (user.email && user.email.toLowerCase().includes(query)) ||
            (user.id && user.id.toLowerCase().includes(query))
        );
    });

    // Recent 5 Users Widget Data
    const recentFiveUsers = [...users].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 5);

    const openSalarySlipModal = (user: User) => {
        setSalarySlipModal({
            isOpen: true,
            step: 'SELECT',
            userId: user.id,
            userName: user.name,
            userEmail: user.email
        });
        // Reset defaults
        setViewMonth("January");
        setViewYear(new Date().getFullYear().toString());
    };

    const handleFetchSalarySlip = async () => {
        if (!salarySlipModal) return;
        setViewLoading(true);
        try {
            // Fetch fresh user data to get relations
            const res = await fetch(`/api/admin/users/${salarySlipModal.userId}`);
            const data = await res.json();

            if (data.user && data.user.salarySlips) {
                // Find matching slip
                const slip = data.user.salarySlips.find((s: any) =>
                    s.month === viewMonth && s.year === viewYear
                );

                if (slip) {
                    // Map to Template Data
                    const templateData = {
                        month: slip.month,
                        year: slip.year,
                        employeeName: data.user.name,
                        designation: "Employee",
                        employeeId: "EMP-" + data.user.mobile.slice(-4),
                        joiningDate: data.user.joiningDate ? new Date(data.user.joiningDate).toLocaleDateString() : new Date(data.user.createdAt).toLocaleDateString(),
                        bankName: slip.bankName,
                        bankBranch: slip.bankBranch,
                        ifscCode: slip.ifscCode,
                        accountNumber: slip.accountNumber,
                        panNumber: slip.panNumber,
                        basicSalary: slip.basicSalary,
                        hra: slip.hra,
                        specialAllowance: slip.special,
                        conveyance: slip.conveyance,
                        medical: slip.medical,
                        bonus: slip.bonus,
                        pf: slip.pf,
                        professionalTax: slip.professionalTax,
                        tds: slip.tds,
                        loan: slip.loan,
                        otherDeductions: slip.otherDeductions
                    };
                    setSalarySlipModal(prev => prev ? ({ ...prev, step: 'VIEW', data: templateData }) : null);
                } else {
                    alert(`No salary slip found for ${viewMonth} ${viewYear}`);
                }
            } else {
                alert("Could not fetch user data. Please try again.");
            }
        } catch (e) {
            console.error(e);
            alert("Error fetching salary slip");
        } finally {
            setViewLoading(false);
        }
    };

    const handleDownloadPDF = async () => {
        setIsGenerating(true);
        try {
            if (salarySlipRef.current) {
                const [{ toPng }, { default: jsPDF }] = await Promise.all([
                    import("html-to-image"),
                    import("jspdf"),
                ]);
                const dataUrl = await toPng(salarySlipRef.current, { quality: 1.0, pixelRatio: 2 });
                const pdf = new jsPDF('p', 'mm', 'a4'); // 'p' for Portrait
                const imgProps = pdf.getImageProperties(dataUrl);
                const pdfWidth = pdf.internal.pageSize.getWidth();
                const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;

                pdf.addImage(dataUrl, 'PNG', 0, 0, pdfWidth, pdfHeight);
                pdf.save(`SalarySlip_${salarySlipModal?.userName?.replace(/\s+/g, '_')}_${viewMonth}_${viewYear}.pdf`);
            }
        } catch (e) {
            console.error(e);
            alert("Failed to generate PDF");
        } finally {
            setIsGenerating(false);
        }
    };

    const handleSendEmail = async () => {
        if (!salarySlipModal?.data || !salarySlipRef.current) return;

        const email = salarySlipModal.userEmail;
        if (!email) {
            alert("User email not found. Cannot send email.");
            return;
        }

        if (!confirm(`Send Salary Slip to ${email}?`)) return;

        setIsSendingEmail(true);
        try {
            const [{ toJpeg }, { default: jsPDF }] = await Promise.all([
                import("html-to-image"),
                import("jspdf"),
            ]);
            const dataUrl = await toJpeg(salarySlipRef.current, { quality: 0.8, pixelRatio: 1.5 });

            const pdf = new jsPDF('p', 'mm', 'a4');
            const imgProps = pdf.getImageProperties(dataUrl);
            const pdfWidth = pdf.internal.pageSize.getWidth();
            const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;

            pdf.addImage(dataUrl, 'JPEG', 0, 0, pdfWidth, pdfHeight, undefined, 'FAST');
            const pdfBase64 = pdf.output('datauristring');

            const res = await fetch('/api/admin/documents/salary-slip/email', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    email: email,
                    name: salarySlipModal.userName,
                    month: viewMonth,
                    year: viewYear,
                    pdfBase64: pdfBase64,
                })
            });

            const result = await res.json();
            if (result.success) {
                setUploadStatus('success');
                setUploadMsg("Email sent successfully!");
                setTimeout(() => setUploadStatus('idle'), 3000);
            } else {
                alert("Failed to send email: " + result.error);
            }
        } catch (error) {
            console.error("Email Error:", error);
            alert("Error sending email.");
        } finally {
            setIsSendingEmail(false);
        }
    };

    return (
        <div className="space-y-6 text-slate-900 font-sans selection:bg-amber-500/30">
            {/* Hidden Input */}
            <input
                type="file"
                accept=".xlsx, .xls"
                ref={fileInputRef}
                onChange={handleFileUpload}
                className="hidden"
            />

            {/* Notification Toast */}
            <AnimatePresence>
                {uploadStatus !== 'idle' && (
                    <motion.div
                        initial={{ opacity: 0, y: -20, x: "-50%" }}
                        animate={{ opacity: 1, y: 0, x: "-50%" }}
                        exit={{ opacity: 0, y: -20, x: "-50%" }}
                        className={`fixed top-10 left-1/2 px-6 py-3 rounded-xl shadow-xl backdrop-blur-md z-50 border 
                            ${uploadStatus === 'success' ? 'bg-white border-emerald-500 text-emerald-800' :
                                uploadStatus === 'error' ? 'bg-white border-rose-500 text-rose-800' :
                                    'bg-white border-amber-500 text-amber-900'}`}
                    >
                        <div className="flex items-center gap-3">
                            {uploadStatus === 'uploading' && <div className="w-4 h-4 rounded-full border-2 border-amber-600 border-t-transparent animate-spin" />}
                            <span className="font-bold text-sm">{uploadMsg}</span>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Salary Slip Modal */}
            <AnimatePresence>
                {salarySlipModal?.isOpen && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-[60] flex items-center justify-center p-4"
                    >
                        {/* SELECT STEP */}
                        {salarySlipModal.step === 'SELECT' && (
                            <motion.div
                                initial={{ scale: 0.95 }}
                                animate={{ scale: 1 }}
                                className="bg-white border border-slate-200 p-6 rounded-2xl w-full max-w-md shadow-2xl relative"
                            >
                                <button onClick={() => setSalarySlipModal(null)} className="absolute top-4 right-4 text-slate-400 hover:text-slate-600">✕</button>
                                <h2 className="text-xl font-bold text-slate-900 mb-2 flex items-center gap-2">
                                    <span>📄</span> View Salary Slip
                                </h2>
                                <p className="text-slate-500 text-sm mb-6">Select the period to view for <span className="text-amber-600 font-bold">{salarySlipModal.userName}</span></p>

                                <div className="space-y-4">
                                    <div>
                                        <label className="block text-xs uppercase font-bold text-slate-500 mb-1">Month</label>
                                        <select value={viewMonth} onChange={e => setViewMonth(e.target.value)} className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2.5 text-slate-800 outline-hidden focus:border-amber-500 focus:bg-white text-sm">
                                            {["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"].map(m => (
                                                <option key={m} value={m}>{m}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-xs uppercase font-bold text-slate-500 mb-1">Year</label>
                                        <select value={viewYear} onChange={e => setViewYear(e.target.value)} className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2.5 text-slate-800 outline-hidden focus:border-amber-500 focus:bg-white text-sm">
                                            {[2024, 2025, 2026, 2027, 2028, 2029, 2030].map(y => (
                                                <option key={y} value={String(y)}>{y}</option>
                                            ))}
                                        </select>
                                    </div>
                                    <button
                                        onClick={handleFetchSalarySlip}
                                        disabled={viewLoading}
                                        className="w-full bg-amber-500 text-slate-950 font-bold py-2.5 rounded-lg hover:bg-amber-400 transition-all mt-4 disabled:opacity-50 text-sm shadow-xs"
                                    >
                                        {viewLoading ? "Searching..." : "View Salary Slip"}
                                    </button>
                                </div>
                            </motion.div>
                        )}

                        {/* VIEW STEP */}
                        {salarySlipModal.step === 'VIEW' && salarySlipModal.data && (
                            <motion.div
                                initial={{ scale: 0.95 }}
                                animate={{ scale: 1 }}
                                className="bg-gray-100 rounded-xl w-full max-w-5xl h-[90vh] flex flex-col overflow-hidden relative"
                            >
                                <div className="bg-card p-4 flex justify-between items-center border-b border-gray-700 shrink-0">
                                    <h3 className="text-foreground font-bold">Salary Slip Preview</h3>
                                    <div className="flex gap-2">
                                        <button
                                            onClick={handleDownloadPDF}
                                            disabled={isGenerating}
                                            className="px-3 py-1 bg-gold-500 text-obsidian font-bold text-sm rounded hover:bg-gold-400 disabled:opacity-50"
                                        >
                                            {isGenerating ? "Saving..." : "⬇ Save PDF"}
                                        </button>
                                        <button
                                            onClick={handleSendEmail}
                                            disabled={isSendingEmail || isGenerating}
                                            className="px-3 py-1 bg-blue-600 text-foreground font-bold text-sm rounded hover:bg-blue-500 disabled:opacity-50"
                                        >
                                            {isSendingEmail ? "Sending..." : "✉ Email"}
                                        </button>
                                        <button
                                            onClick={() => setSalarySlipModal(prev => prev ? ({ ...prev, step: 'SELECT' }) : null)}
                                            className="px-3 py-1 bg-gray-700 text-foreground text-sm rounded hover:bg-gray-600"
                                        >
                                            Back
                                        </button>
                                        <button
                                            onClick={() => setSalarySlipModal(null)}
                                            className="px-3 py-1 bg-red-600 text-foreground text-sm rounded hover:bg-red-500"
                                        >
                                            Close
                                        </button>
                                    </div>
                                </div>
                                <div className="flex-1 overflow-auto p-8 flex justify-center bg-gray-200">
                                    <div className="shadow-2xl">
                                        <SalarySlipTemplate ref={salarySlipRef} data={salarySlipModal.data} />
                                    </div>
                                </div>
                            </motion.div>
                        )}
                    </motion.div>
                )}
            </AnimatePresence>

            {/* SEND REPORT MODAL */}
            <AnimatePresence>
                {reportModal.isOpen && reportModal.user && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-[60] flex items-center justify-center p-4"
                    >
                        <motion.div
                            initial={{ scale: 0.95 }}
                            animate={{ scale: 1 }}
                            className="bg-white border border-slate-200 p-6 rounded-2xl w-full max-w-md shadow-2xl relative"
                        >
                            <button onClick={() => setReportModal({ isOpen: false, user: null })} className="absolute top-4 right-4 text-slate-400 hover:text-slate-600">✕</button>
                            <h2 className="text-xl font-bold text-slate-900 mb-1 flex items-center gap-2">
                                <span className="text-emerald-600">📊</span> Send Intern Report
                            </h2>
                            <p className="text-slate-500 text-sm mb-5">Generate and send WhatsApp report for <span className="text-slate-900 font-bold">{reportModal.user.name}</span></p>

                            <div className="space-y-4">
                                <div>
                                    <label className="block text-xs uppercase text-slate-500 mb-2 font-bold tracking-wider">Select Period</label>
                                    <select
                                        value={reportPeriod}
                                        onChange={e => setReportPeriod(e.target.value)}
                                        className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-slate-900 outline-hidden focus:border-amber-500 focus:bg-white transition-colors text-sm"
                                    >
                                        <option value="daily">Daily</option>
                                        <option value="weekly">Weekly</option>
                                        <option value="monthly">Monthly</option>
                                        <option value="3-months">3 Months</option>
                                        <option value="all-time">All Time</option>
                                    </select>
                                </div>
                                <div className="bg-emerald-50 border border-emerald-200 p-3.5 rounded-xl">
                                    <p className="text-xs text-emerald-800 leading-relaxed">
                                        This will immediately calculate the intern&apos;s attendance metrics for the selected period and send a formatted message to their registered mobile (and parent&apos;s mobile if available) via WhatsApp.
                                    </p>
                                </div>
                                <button
                                    onClick={handleSendReport}
                                    disabled={isSendingReport}
                                    className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 rounded-xl transition-all shadow-xs mt-2 disabled:opacity-50 flex items-center justify-center gap-2 text-sm"
                                >
                                    {isSendingReport ? (
                                        <>
                                            <div className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
                                            Sending...
                                        </>
                                    ) : (
                                        <>Send via WhatsApp 🚀</>
                                    )}
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Edit Modal */}
            <AnimatePresence>
                {editingUser && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-3 sm:p-5"
                    >
                        <motion.div
                            initial={{ scale: 0.95, y: 15 }}
                            animate={{ scale: 1, y: 0 }}
                            exit={{ scale: 0.95, y: 15 }}
                            className="bg-white border border-slate-200 rounded-2xl w-full max-w-2xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden"
                        >
                            {/* Header - Fixed */}
                            <div className="px-6 py-5 border-b border-slate-100 flex justify-between items-center bg-white shrink-0">
                                <div>
                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                                        <UserIcon className="w-3.5 h-3.5" /> Identity & Profile Management
                                    </span>
                                    <h2 className="text-xl font-bold tracking-tight text-slate-900 mt-1">
                                        Edit User Profile
                                    </h2>
                                    <p className="text-xs text-slate-500">Update account details, role permissions, and records</p>
                                </div>
                                <button
                                    onClick={() => { setEditingUser(null); setNewPassword(''); setShowEditPassword(false); }}
                                    className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition-colors font-bold text-sm cursor-pointer"
                                    title="Close modal"
                                >
                                    ✕
                                </button>
                            </div>

                            {/* Scrollable Content */}
                            <div className="p-6 sm:p-7 overflow-y-auto custom-scrollbar flex-1 bg-slate-50/60 space-y-6">
                                <form id="editUserForm" onSubmit={handleUpdateUser} className="space-y-6">

                                    {/* Avatar & Identity Card */}
                                    <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col items-center justify-center text-center">
                                        <div className="relative group">
                                            <div className="w-20 h-20 rounded-full border-2 border-amber-400/40 p-1 bg-white shadow-2xs overflow-hidden flex items-center justify-center">
                                                {editingUser.photoUrl ? (
                                                    <img src={editingUser.photoUrl} alt="Preview" className="w-full h-full object-cover rounded-full" />
                                                ) : (
                                                    <div className="w-full h-full rounded-full bg-gradient-to-br from-amber-400 to-amber-600 text-slate-950 font-bold text-2xl flex items-center justify-center shadow-inner">
                                                        {editingUser.name?.[0]?.toUpperCase() || "👤"}
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        <h3 className="text-lg font-bold text-slate-900 mt-3">{editingUser.name}</h3>
                                        <span className={`px-3 py-1 rounded-full text-xs font-bold tracking-wider uppercase mt-1.5 border shadow-2xs ${
                                            editingUser.role === 'ADMIN' ? 'bg-rose-50 text-rose-700 border-rose-200' :
                                            editingUser.role === 'EMPLOYEE' ? 'bg-purple-50 text-purple-700 border-purple-200' :
                                            editingUser.role === 'CLIENT' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                                            editingUser.role === 'TEAM_LEAD' ? 'bg-indigo-50 text-indigo-700 border-indigo-200' :
                                            editingUser.role === 'DEVELOPMENT_MANAGER' ? 'bg-teal-50 text-teal-700 border-teal-200' :
                                            'bg-amber-50 text-amber-800 border-amber-300'
                                        }`}>
                                            {editingUser.role.replace('_', ' ')}
                                        </span>
                                    </div>

                                    {/* Core Details */}
                                    <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs space-y-4">
                                        <div className="text-xs font-bold text-slate-800 uppercase tracking-wider pb-2 border-b border-slate-100 flex items-center gap-1.5">
                                            <UserIcon className="w-3.5 h-3.5 text-amber-600" /> Basic Details
                                        </div>

                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <div className="md:col-span-2">
                                                <label className="block text-xs uppercase tracking-wider text-slate-700 font-bold mb-1.5">Full Name</label>
                                                <input
                                                    type="text"
                                                    value={editingUser.name || ''}
                                                    onChange={e => setEditingUser({ ...editingUser, name: e.target.value })}
                                                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-slate-900 text-sm placeholder-slate-400 outline-none focus:border-amber-500 focus:bg-white transition-all shadow-2xs"
                                                    placeholder="Enter full name"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-xs uppercase tracking-wider text-slate-700 font-bold mb-1.5">Mobile Number</label>
                                                <input
                                                    type="text"
                                                    value={editingUser.mobile || ''}
                                                    onChange={e => setEditingUser({ ...editingUser, mobile: e.target.value })}
                                                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-slate-900 text-sm placeholder-slate-400 outline-none focus:border-amber-500 focus:bg-white transition-all shadow-2xs"
                                                    placeholder="10 digit mobile"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-xs uppercase tracking-wider text-slate-700 font-bold mb-1.5">Parent Mobile</label>
                                                <input
                                                    type="text"
                                                    value={editingUser.parentMobile || ''}
                                                    onChange={e => setEditingUser({ ...editingUser, parentMobile: e.target.value })}
                                                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-slate-900 text-sm placeholder-slate-400 outline-none focus:border-amber-500 focus:bg-white transition-all shadow-2xs"
                                                    placeholder="10 digit parent mobile"
                                                />
                                            </div>
                                            <div className="md:col-span-2">
                                                <label className="block text-xs uppercase tracking-wider text-slate-700 font-bold mb-1.5">Official Email</label>
                                                <input
                                                    type="email"
                                                    value={editingUser.email || ''}
                                                    onChange={e => setEditingUser({ ...editingUser, email: e.target.value })}
                                                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-slate-900 text-sm placeholder-slate-400 outline-none focus:border-amber-500 focus:bg-white transition-all shadow-2xs"
                                                    placeholder="name@company.com"
                                                />
                                            </div>
                                            <div className="md:col-span-2">
                                                <label className="block text-xs uppercase tracking-wider text-slate-700 font-bold mb-1.5">Domain (Course / Department)</label>
                                                <input
                                                    type="text"
                                                    placeholder="Enter Domain / Department (e.g. Web Development)"
                                                    value={editingUser.department || editingUser.course || ''}
                                                    onChange={e => {
                                                        const val = e.target.value;
                                                        setEditingUser({
                                                            ...editingUser,
                                                            department: val,
                                                            course: editingUser.role === 'STUDENT' ? (val || editingUser.course) : editingUser.course
                                                        });
                                                    }}
                                                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-slate-900 text-sm outline-none focus:border-amber-500 focus:bg-white transition-all shadow-2xs"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-xs uppercase tracking-wider text-slate-700 font-bold mb-1.5">Join Date</label>
                                                <input
                                                    type="date"
                                                    value={toDateInputValue(editingUser.joiningDate)}
                                                    onChange={e => setEditingUser({ ...editingUser, joiningDate: e.target.value })}
                                                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-slate-900 text-sm font-mono outline-none focus:border-amber-500 focus:bg-white transition-all shadow-2xs"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-xs uppercase tracking-wider text-slate-700 font-bold mb-1.5">End Date</label>
                                                <input
                                                    type="date"
                                                    value={toDateInputValue(editingUser.endDate || editingUser.joiningLetters?.[0]?.endDate)}
                                                    onChange={e => setEditingUser({ ...editingUser, endDate: e.target.value })}
                                                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-slate-900 text-sm font-mono outline-none focus:border-amber-500 focus:bg-white transition-all shadow-2xs"
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    {/* Role Configuration Box */}
                                    <div className="bg-amber-50/60 p-5 rounded-2xl border border-amber-200/80 shadow-2xs space-y-4">
                                        <div className="text-xs font-bold text-amber-900 uppercase tracking-wider pb-2 border-b border-amber-200/60 flex items-center gap-1.5">
                                            <ShieldCheck className="w-3.5 h-3.5 text-amber-600" /> Role & Account Permissions
                                        </div>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <div>
                                                <label className="block text-xs uppercase tracking-wider text-slate-700 font-bold mb-1.5">Assigned Role</label>
                                                <select
                                                    value={editingUser.role}
                                                    onChange={e => setEditingUser({ ...editingUser, role: e.target.value })}
                                                    className="w-full bg-white border border-amber-300 rounded-xl px-4 py-2.5 text-slate-900 text-sm font-bold cursor-pointer outline-none focus:border-amber-500 transition-all shadow-2xs"
                                                >
                                                    <option value="STUDENT">Intern</option>
                                                    <option value="EMPLOYEE">Employee</option>
                                                    <option value="ADMIN">Admin</option>
                                                    <option value="CLIENT">Client</option>
                                                    <option value="TEAM_LEAD">Team Lead</option>
                                                    <option value="DEVELOPMENT_MANAGER">Development Manager</option>
                                                </select>
                                            </div>
                                            <div>
                                                <label className="block text-xs uppercase tracking-wider text-slate-700 font-bold mb-1.5">Account Status</label>
                                                <select
                                                    value={editingUser.status}
                                                    onChange={e => setEditingUser({ ...editingUser, status: e.target.value })}
                                                    className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-slate-900 text-sm font-semibold cursor-pointer outline-none focus:border-amber-500 transition-all shadow-2xs"
                                                >
                                                    <option value="ACTIVE">Active</option>
                                                    <option value="BLOCKED">Blocked</option>
                                                    <option value="PENDING">Pending</option>
                                                </select>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Portal Login Credentials Section */}
                                    <div className="p-5 bg-gradient-to-br from-amber-50/80 to-amber-100/40 border border-amber-200 rounded-2xl space-y-4">
                                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 pb-2 border-b border-amber-200/60">
                                            <div className="flex items-center gap-2 text-xs font-bold text-amber-900 uppercase tracking-wider">
                                                <KeyRound className="w-4 h-4 text-amber-600" />
                                                Portal Login Credentials ({editingUser.role === "STUDENT" ? "Intern Portal" : `${editingUser.role.replace('_', ' ')} Portal`})
                                            </div>
                                            <span className="text-[11px] text-amber-700 font-medium">User will log in at <code className="bg-amber-100/80 px-1.5 py-0.5 rounded font-mono text-amber-900">/login</code></span>
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                            {/* Portal Username */}
                                            <div>
                                                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2 block flex items-center justify-between gap-2">
                                                    <span className="flex items-center gap-1.5">
                                                        <ShieldCheck className="w-3.5 h-3.5 text-amber-600" /> Username / Login ID
                                                    </span>
                                                    <span className="text-[10px] text-slate-500 font-normal lowercase">(optional: defaults to mobile)</span>
                                                </label>
                                                <input
                                                    type="text"
                                                    value={editingUser.employeeId || ''}
                                                    onChange={(e) => setEditingUser({ ...editingUser, employeeId: e.target.value })}
                                                    className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-slate-900 text-sm focus:outline-none focus:border-amber-500 transition-colors shadow-sm"
                                                    placeholder={editingUser.mobile ? `e.g. ${editingUser.mobile}` : "e.g. aryan_ai or 98250XXXXX"}
                                                />
                                                <p className="text-[11px] text-slate-500 mt-1.5">
                                                    Custom portal username. The user can log in with this ID or their mobile number.
                                                </p>
                                            </div>

                                            {/* Portal Password */}
                                            <div>
                                                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2 block flex items-center justify-between gap-2">
                                                    <span className="flex items-center gap-1.5">
                                                        <Lock className="w-3.5 h-3.5 text-amber-600" /> Set Portal Password
                                                    </span>
                                                    <span className="text-[10px] text-slate-500 font-normal lowercase">(leave blank to keep)</span>
                                                </label>
                                                <div className="relative">
                                                    <input
                                                        type={showEditPassword ? "text" : "password"}
                                                        value={newPassword}
                                                        onChange={(e) => setNewPassword(e.target.value)}
                                                        autoComplete="new-password"
                                                        className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 pr-11 text-slate-900 text-sm focus:outline-none focus:border-amber-500 transition-colors shadow-sm"
                                                        placeholder="Enter new password (optional)"
                                                    />
                                                    <button
                                                        type="button"
                                                        onClick={() => setShowEditPassword(!showEditPassword)}
                                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-none p-1 cursor-pointer"
                                                    >
                                                        {showEditPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                                    </button>
                                                </div>
                                                <p className="text-[11px] text-slate-500 mt-1.5">
                                                    Enter a new password only if you want to reset this user&apos;s login password.
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Intern Specific Section */}
                                    {editingUser.role === 'STUDENT' && (
                                        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs space-y-4">
                                            <div className="text-xs font-bold text-slate-800 uppercase tracking-wider pb-2 border-b border-slate-100 flex items-center gap-1.5">
                                                <GraduationCap className="w-3.5 h-3.5 text-amber-600" /> Intern Academic & Fees
                                            </div>

                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <div className="md:col-span-2">
                                                    <label className="block text-xs uppercase tracking-wider text-slate-700 font-bold mb-1.5">Course Name</label>
                                                    <input
                                                        type="text"
                                                        value={editingUser.course || editingUser.department || ''}
                                                        onChange={e => {
                                                            const val = e.target.value;
                                                            setEditingUser({
                                                                ...editingUser,
                                                                course: val,
                                                                department: val || editingUser.department
                                                            });
                                                        }}
                                                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-slate-900 text-sm outline-none focus:border-amber-500 focus:bg-white transition-all shadow-2xs"
                                                        placeholder="e.g. Full Stack Development"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block text-xs uppercase tracking-wider text-slate-700 font-bold mb-1.5">Total Fees (₹)</label>
                                                    <input
                                                        type="number"
                                                        value={editingUser.totalFees || 0}
                                                        onChange={e => setEditingUser({ ...editingUser, totalFees: Number(e.target.value) })}
                                                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-slate-900 text-sm font-mono outline-none focus:border-amber-500 focus:bg-white transition-all shadow-2xs"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block text-xs uppercase tracking-wider text-slate-700 font-bold mb-1.5">Paid Amount (₹)</label>
                                                    <input
                                                        type="number"
                                                        value={editingUser.paidAmount || 0}
                                                        onChange={e => setEditingUser({ ...editingUser, paidAmount: Number(e.target.value) })}
                                                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-slate-900 text-sm font-mono outline-none focus:border-amber-500 focus:bg-white transition-all shadow-2xs"
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    {/* Employee Specific Sections */}
                                    {editingUser.role === 'EMPLOYEE' && (
                                        <div className="space-y-5">
                                            {/* Official Section */}
                                            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs space-y-4">
                                                <div className="text-xs font-bold text-blue-900 uppercase tracking-wider pb-2 border-b border-slate-100 flex items-center gap-1.5">
                                                    <Briefcase className="w-3.5 h-3.5 text-blue-600" /> Official Employment Details
                                                </div>

                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                    <div>
                                                        <label className="block text-xs uppercase tracking-wider text-slate-700 font-bold mb-1.5">Employee ID</label>
                                                        <input type="text" value={editingUser.employeeId || ''} onChange={e => setEditingUser({ ...editingUser, employeeId: e.target.value })} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-slate-900 text-sm outline-none focus:border-blue-500 focus:bg-white transition-all shadow-2xs font-mono" placeholder="EMP-001" />
                                                    </div>
                                                    <div>
                                                        <label className="block text-xs uppercase tracking-wider text-slate-700 font-bold mb-1.5">Designation</label>
                                                        <input type="text" value={editingUser.designation || ''} onChange={e => setEditingUser({ ...editingUser, designation: e.target.value })} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-slate-900 text-sm outline-none focus:border-blue-500 focus:bg-white transition-all shadow-2xs" placeholder="e.g. Senior Developer" />
                                                    </div>
                                                    <div>
                                                        <label className="block text-xs uppercase tracking-wider text-slate-700 font-bold mb-1.5">Department</label>
                                                        <input type="text" value={editingUser.department || ''} onChange={e => setEditingUser({ ...editingUser, department: e.target.value })} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-slate-900 text-sm outline-none focus:border-blue-500 focus:bg-white transition-all shadow-2xs" placeholder="e.g. Engineering" />
                                                    </div>
                                                    <div>
                                                        <label className="block text-xs uppercase tracking-wider text-slate-700 font-bold mb-1.5">Reporting Manager</label>
                                                        <input type="text" value={editingUser.reportingManager || ''} onChange={e => setEditingUser({ ...editingUser, reportingManager: e.target.value })} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-slate-900 text-sm outline-none focus:border-blue-500 focus:bg-white transition-all shadow-2xs" placeholder="Manager name" />
                                                    </div>
                                                    <div className="md:col-span-2">
                                                        <label className="block text-xs uppercase tracking-wider text-slate-700 font-bold mb-1.5">Photo URL</label>
                                                        <input type="text" value={editingUser.photoUrl || ''} onChange={e => setEditingUser({ ...editingUser, photoUrl: e.target.value })} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-slate-900 text-sm outline-none focus:border-blue-500 focus:bg-white transition-all shadow-2xs" placeholder="https://..." />
                                                    </div>
                                                    <div className="md:col-span-2">
                                                        <label className="block text-xs uppercase tracking-wider text-slate-700 font-bold mb-1.5">Skills Tags</label>
                                                        <input type="text" value={editingUser.skills || ''} onChange={e => setEditingUser({ ...editingUser, skills: e.target.value })} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-slate-900 text-sm outline-none focus:border-blue-500 focus:bg-white transition-all shadow-2xs" placeholder="React, Node.js, TypeScript" />
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Personal Section */}
                                            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs space-y-4">
                                                <div className="text-xs font-bold text-purple-900 uppercase tracking-wider pb-2 border-b border-slate-100 flex items-center gap-1.5">
                                                    <HeartPulse className="w-3.5 h-3.5 text-purple-600" /> Personal & Emergency Details
                                                </div>
                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                    <div>
                                                        <label className="block text-xs uppercase tracking-wider text-slate-700 font-bold mb-1.5">Date of Birth</label>
                                                        <input type="date" value={editingUser.dob || ''} onChange={e => setEditingUser({ ...editingUser, dob: e.target.value })} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-slate-900 text-sm outline-none focus:border-purple-500 focus:bg-white transition-all shadow-2xs" />
                                                    </div>
                                                    <div>
                                                        <label className="block text-xs uppercase tracking-wider text-slate-700 font-bold mb-1.5">Blood Group</label>
                                                        <input type="text" value={editingUser.bloodGroup || ''} onChange={e => setEditingUser({ ...editingUser, bloodGroup: e.target.value })} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-slate-900 text-sm outline-none focus:border-purple-500 focus:bg-white transition-all shadow-2xs" placeholder="O+" />
                                                    </div>
                                                    <div className="md:col-span-2">
                                                        <label className="block text-xs uppercase tracking-wider text-slate-700 font-bold mb-1.5">Current Address</label>
                                                        <textarea
                                                            rows={2}
                                                            value={editingUser.currentAddress || ''}
                                                            onChange={e => setEditingUser({ ...editingUser, currentAddress: e.target.value })}
                                                            className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-900 text-sm resize-none outline-none focus:border-purple-500 focus:bg-white transition-all shadow-2xs"
                                                            placeholder="Full address details..."
                                                        />
                                                    </div>
                                                    <div className="md:col-span-2">
                                                        <label className="block text-xs uppercase tracking-wider text-slate-700 font-bold mb-1.5">Emergency Contact</label>
                                                        <textarea
                                                            rows={2}
                                                            value={editingUser.emergencyContact || ''}
                                                            onChange={e => setEditingUser({ ...editingUser, emergencyContact: e.target.value })}
                                                            className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-900 text-sm resize-none outline-none focus:border-purple-500 focus:bg-white transition-all shadow-2xs"
                                                            placeholder="Name: John Doe, Relation: Father, Mobile: 9876543210"
                                                        />
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Bank & ID Details */}
                                            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs space-y-4">
                                                <div className="text-xs font-bold text-amber-900 uppercase tracking-wider pb-2 border-b border-slate-100 flex items-center gap-1.5">
                                                    <CreditCard className="w-3.5 h-3.5 text-amber-600" /> Bank & Identification
                                                </div>
                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                    <div>
                                                        <label className="block text-xs uppercase tracking-wider text-slate-700 font-bold mb-1.5">PAN Number</label>
                                                        <input type="text" value={editingUser.panNumber || ''} onChange={e => setEditingUser({ ...editingUser, panNumber: e.target.value.toUpperCase() })} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-slate-900 text-sm font-mono outline-none focus:border-amber-500 focus:bg-white transition-all shadow-2xs" placeholder="ABCDE1234F" />
                                                    </div>
                                                    <div>
                                                        <label className="block text-xs uppercase tracking-wider text-slate-700 font-bold mb-1.5">Aadhar Card</label>
                                                        <input type="text" value={editingUser.aadharCard || ''} onChange={e => setEditingUser({ ...editingUser, aadharCard: e.target.value })} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-slate-900 text-sm font-mono outline-none focus:border-amber-500 focus:bg-white transition-all shadow-2xs" placeholder="XXXX XXXX XXXX" />
                                                    </div>
                                                    <div>
                                                        <label className="block text-xs uppercase tracking-wider text-slate-700 font-bold mb-1.5">Bank Name</label>
                                                        <input type="text" value={editingUser.bankName || ''} onChange={e => setEditingUser({ ...editingUser, bankName: e.target.value })} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-slate-900 text-sm outline-none focus:border-amber-500 focus:bg-white transition-all shadow-2xs" placeholder="HDFC Bank" />
                                                    </div>
                                                    <div>
                                                        <label className="block text-xs uppercase tracking-wider text-slate-700 font-bold mb-1.5">IFSC Code</label>
                                                        <input type="text" value={editingUser.ifscCode || ''} onChange={e => setEditingUser({ ...editingUser, ifscCode: e.target.value.toUpperCase() })} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-slate-900 text-sm font-mono outline-none focus:border-amber-500 focus:bg-white transition-all shadow-2xs" placeholder="HDFC0001234" />
                                                    </div>
                                                    <div className="md:col-span-2">
                                                        <label className="block text-xs uppercase tracking-wider text-slate-700 font-bold mb-1.5">Account Number</label>
                                                        <input type="text" value={editingUser.accountNumber || ''} onChange={e => setEditingUser({ ...editingUser, accountNumber: e.target.value })} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-slate-900 text-sm font-mono outline-none focus:border-amber-500 focus:bg-white transition-all shadow-2xs" placeholder="50100XXXXXXXX" />
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Salary Section */}
                                            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs space-y-4">
                                                <div className="text-xs font-bold text-emerald-900 uppercase tracking-wider pb-2 border-b border-slate-100 flex items-center gap-1.5">
                                                    <span>💰</span> Monthly Salary Structure
                                                </div>
                                                {(() => {
                                                    const details = editingUser.salaryDetails ? JSON.parse(editingUser.salaryDetails) : { basic: 15000, hra: 6000, special: 4000, pf: 1800, pt: 200 };
                                                    const updateDetails = (key: string, val: number) => {
                                                        const newDetails = { ...details, [key]: val };
                                                        setEditingUser({ ...editingUser, salaryDetails: JSON.stringify(newDetails) });
                                                    };
                                                    return (
                                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                            <div>
                                                                <label className="block text-xs uppercase tracking-wider text-slate-700 font-bold mb-1.5">Basic Salary (₹)</label>
                                                                <input type="number" value={details.basic || 0} onChange={e => updateDetails('basic', Number(e.target.value))} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-slate-900 text-sm font-mono outline-none focus:border-emerald-500 focus:bg-white transition-all shadow-2xs" />
                                                            </div>
                                                            <div>
                                                                <label className="block text-xs uppercase tracking-wider text-slate-700 font-bold mb-1.5">HRA (₹)</label>
                                                                <input type="number" value={details.hra || 0} onChange={e => updateDetails('hra', Number(e.target.value))} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-slate-900 text-sm font-mono outline-none focus:border-emerald-500 focus:bg-white transition-all shadow-2xs" />
                                                            </div>
                                                            <div>
                                                                <label className="block text-xs uppercase tracking-wider text-slate-700 font-bold mb-1.5">Special Allowance (₹)</label>
                                                                <input type="number" value={details.special || 0} onChange={e => updateDetails('special', Number(e.target.value))} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-slate-900 text-sm font-mono outline-none focus:border-emerald-500 focus:bg-white transition-all shadow-2xs" />
                                                            </div>
                                                            <div>
                                                                <label className="block text-xs uppercase tracking-wider text-rose-700 font-bold mb-1.5">PF Deduction (₹)</label>
                                                                <input type="number" value={details.pf || 0} onChange={e => updateDetails('pf', Number(e.target.value))} className="w-full bg-rose-50/50 border border-rose-200 rounded-xl px-4 py-2.5 text-rose-900 text-sm font-mono outline-none focus:border-rose-400 focus:bg-white transition-all shadow-2xs" />
                                                            </div>
                                                            <div>
                                                                <label className="block text-xs uppercase tracking-wider text-rose-700 font-bold mb-1.5">Professional Tax (₹)</label>
                                                                <input type="number" value={details.pt || 0} onChange={e => updateDetails('pt', Number(e.target.value))} className="w-full bg-rose-50/50 border border-rose-200 rounded-xl px-4 py-2.5 text-rose-900 text-sm font-mono outline-none focus:border-rose-400 focus:bg-white transition-all shadow-2xs" />
                                                            </div>
                                                        </div>
                                                    );
                                                })()}
                                            </div>
                                        </div>
                                    )}
                                </form>
                            </div>

                            {/* Footer - Fixed */}
                            <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-end gap-3 bg-white rounded-b-2xl shrink-0 shadow-xs">
                                <button
                                    type="button"
                                    onClick={() => { setEditingUser(null); setNewPassword(''); setShowEditPassword(false); }}
                                    className="px-5 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 font-bold hover:bg-slate-100 text-xs tracking-wider uppercase transition-all shadow-2xs cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    form="editUserForm"
                                    className="px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs tracking-wider uppercase transition-all shadow-sm hover:shadow flex items-center gap-2 cursor-pointer"
                                >
                                    Save Changes
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Recent Users Widget Box */}
            <header className="flex flex-col xl:flex-row xl:items-center justify-between pb-6 border-b border-slate-200 gap-4">
                <div className="min-w-0">
                    <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                        User Management
                    </h1>
                    <p className="text-sm text-slate-500 mt-1">Manage all registered users, permissions, documents, and credentials.</p>
                </div>
                <div className="flex flex-wrap lg:flex-nowrap gap-2 items-center w-full xl:w-auto shrink-0">
                    <div className="relative group w-full sm:w-auto">
                        <input
                            type="text"
                            placeholder="Search users..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="bg-white border border-slate-200 text-slate-800 rounded-lg py-2 px-3 pl-8 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 w-full sm:w-52 placeholder-slate-400 shadow-xs transition-all"
                        />
                        <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs">🔍</span>
                        {searchQuery && (
                            <button
                                onClick={() => setSearchQuery('')}
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                            >
                                ✕
                            </button>
                        )}
                    </div>
                    <button
                        onClick={() => router.push('/dashboard/admin/register')}
                        className="bg-emerald-600 hover:bg-emerald-500 text-white px-3.5 py-2 rounded-lg text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                        <span>➕</span> Register New User
                    </button>
                    <button
                        onClick={() => fileInputRef.current?.click()}
                        disabled={uploadStatus === 'uploading'}
                        className="bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all shadow-xs disabled:opacity-50 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                        <span>📂</span> Upload Excel
                    </button>
                    <button
                        onClick={fetchUsers}
                        className="bg-amber-500 hover:bg-amber-400 text-slate-950 px-3.5 py-2 rounded-lg text-xs font-bold transition-all shadow-xs shadow-amber-500/20 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                        Refresh List
                    </button>
                    <button
                        onClick={async () => {
                            if (confirm("DANGER: Are you sure you want to delete ALL students, invoices, and attendance data?\n\nThis action CANNOT be undone.")) {
                                if (confirm("Please confirm again: This will wipe the entire database (except Admin accounts and Company Expenses).")) {
                                    setUploadStatus('uploading');
                                    setUploadMsg('Resetting Database...');
                                    try {
                                        const res = await fetch('/api/admin/reset-data', { method: 'POST' });
                                        const data = await res.json();
                                        if (data.success) {
                                            setUploadStatus('success');
                                            setUploadMsg('Database Successfully Reset');
                                            fetchUsers();
                                            setTimeout(() => setUploadStatus('idle'), 3000);
                                        } else {
                                            setUploadStatus('error');
                                            setUploadMsg(data.error || 'Reset Failed');
                                        }
                                    } catch (e) {
                                        setUploadStatus('error');
                                        setUploadMsg('Network Error');
                                    }
                                }
                            }
                        }}
                        className="bg-white hover:bg-rose-50 border border-rose-200 text-rose-600 px-3 py-2 rounded-lg text-xs font-semibold transition-all shadow-xs whitespace-nowrap shrink-0 cursor-pointer"
                    >
                        ⚠️ Clear Data
                    </button>
                </div>
            </header>

            {(() => {
                const allDomainOptions = [
                    "Web Development",
                    "Data Analysis",
                    "Cyber Security",
                    "Cloud Computing",
                    "AI/ML Python",
                ];

                const matchesDomain = (u: User, dom: string) => {
                    if (dom === "ALL") return true;
                    const text = `${u.department || ""} ${u.course || ""}`.toLowerCase();
                    if (dom === "Cyber Security") {
                        return text.includes("cyber") || text.includes("security") || text.includes("ethical") || text.includes("vapt");
                    }
                    if (dom === "Cloud Computing") {
                        return text.includes("cloud") || text.includes("cloude") || text.includes("aws") || text.includes("azure") || text.includes("devops");
                    }
                    if (dom === "AI/ML Python") {
                        return text.includes("ai") || text.includes("ml") || text.includes("python") || text.includes("machine learning");
                    }
                    if (dom === "Data Analysis") {
                        return text.includes("data") || text.includes("analytics") || text.includes("analysis") || text.includes("power bi") || text.includes("sql");
                    }
                    if (dom === "Web Development") {
                        return text.includes("web") || text.includes("mern") || text.includes("full stack") || text.includes("fullstack") || text.includes("frontend") || text.includes("react");
                    }
                    return text.includes(dom.toLowerCase());
                };

                const isEndingSoonUser = (u: User) => {
                    if (u.role !== "STUDENT") return false;
                    const days = getDaysLeftUntilEndDate(getEffectiveEndDate(u));
                    return days !== null && days >= 0 && days <= 10;
                };

                const matchesRole = (u: User) => {
                    if (activeRole === "ALL") return true;
                    if (activeRole === "RECENT") return new Date(u.createdAt) >= new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
                    if (activeRole === "ENDING_SOON") return isEndingSoonUser(u);
                    return u.role === activeRole;
                };

                const domainScopedUsers = filteredUsers.filter((u) => matchesDomain(u, selectedDomain));
                const endingSoonUsers = domainScopedUsers
                    .filter(isEndingSoonUser)
                    .sort((a, b) => {
                        const da = getDaysLeftUntilEndDate(getEffectiveEndDate(a)) ?? 999;
                        const db = getDaysLeftUntilEndDate(getEffectiveEndDate(b)) ?? 999;
                        return da - db;
                    });
                const displayedUsers = activeRole === "ENDING_SOON"
                    ? endingSoonUsers
                    : domainScopedUsers.filter(matchesRole);

                return (
                    <>
                        {endingSoonUsers.length > 0 && activeRole !== "ENDING_SOON" && (
                            <div className="mb-3 inline-flex flex-wrap items-center gap-2.5 bg-amber-50 border border-amber-200 rounded-lg px-3 py-1.5 text-xs text-amber-900">
                                <span className="font-semibold">
                                    ⏳ <span className="font-bold">{endingSoonUsers.length}</span> intern{endingSoonUsers.length > 1 ? "s" : ""} ending within 10 days
                                </span>
                                <button
                                    type="button"
                                    onClick={() => setActiveRole("ENDING_SOON")}
                                    className="px-2.5 py-0.5 rounded-md bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-[11px] transition-colors cursor-pointer"
                                >
                                    View
                                </button>
                            </div>
                        )}

                        <div className="flex flex-wrap items-center gap-2 pb-2">
                            {["ALL", "RECENT", "STUDENT", "TEAM_LEAD", "ADMIN"].map((role) => {
                                const count = role === "ALL" ? domainScopedUsers.length :
                                    role === "RECENT" ? domainScopedUsers.filter(u => new Date(u.createdAt) >= new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)).length :
                                        domainScopedUsers.filter(u => u.role === role).length;

                                const isActive = activeRole === role;

                                return (
                                    <button
                                        key={role}
                                        onClick={() => setActiveRole(role)}
                                        className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-all border cursor-pointer ${
                                            isActive
                                                ? "bg-amber-500 text-slate-950 border-amber-500 shadow-xs shadow-amber-500/20"
                                                : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:text-slate-900"
                                        }`}
                                    >
                                        <span>
                                            {role === "ALL" ? "All Users" :
                                                role === "RECENT" ? "Recently Added" :
                                                    role === "STUDENT" ? "Interns" :
                                                        role === "TEAM_LEAD" ? "Team Leads" : "Admins"}
                                        </span>
                                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                                            isActive ? "bg-slate-950/20 text-slate-950" : "bg-slate-100 text-slate-500"
                                        }`}>
                                            {count}
                                        </span>
                                    </button>
                                );
                            })}

                            {/* Domain Filter Dropdown Button */}
                            <div className="relative">
                                <button
                                    type="button"
                                    onClick={() => setShowDomainMenu((prev) => !prev)}
                                    className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-all border cursor-pointer ${
                                        selectedDomain !== "ALL"
                                            ? "bg-slate-900 text-white border-slate-900 shadow-xs"
                                            : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50 hover:border-amber-300"
                                    }`}
                                >
                                    <Layers className={`w-3.5 h-3.5 ${selectedDomain !== "ALL" ? "text-amber-400" : "text-amber-600"}`} />
                                    <span>{selectedDomain === "ALL" ? "Domain" : selectedDomain}</span>
                                    <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showDomainMenu ? "rotate-180" : ""}`} />
                                </button>

                                {showDomainMenu && (
                                    <>
                                        <div
                                            className="fixed inset-0 z-30"
                                            onClick={() => setShowDomainMenu(false)}
                                        />
                                        <div className="absolute left-0 sm:right-0 sm:left-auto mt-2 w-64 bg-white border border-slate-200 rounded-xl shadow-xl py-1.5 z-40">
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setSelectedDomain("ALL");
                                                    setShowDomainMenu(false);
                                                }}
                                                className={`w-full px-3.5 py-2 text-left text-xs flex items-center justify-between hover:bg-slate-50 cursor-pointer ${
                                                    selectedDomain === "ALL" ? "font-bold text-amber-700 bg-amber-50/70" : "text-slate-700"
                                                }`}
                                            >
                                                <span>All Domains</span>
                                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-600">
                                                    {filteredUsers.filter(matchesRole).length}
                                                </span>
                                            </button>
                                            <div className="my-1 border-t border-slate-100" />
                                            <div className="max-h-60 overflow-y-auto">
                                                {allDomainOptions.map((dom) => {
                                                    const domCount = filteredUsers
                                                        .filter(matchesRole)
                                                        .filter((u) => matchesDomain(u, dom)).length;
                                                    return (
                                                        <button
                                                            key={dom}
                                                            type="button"
                                                            onClick={() => {
                                                                setSelectedDomain(dom);
                                                                setShowDomainMenu(false);
                                                            }}
                                                            className={`w-full px-3.5 py-2 text-left text-xs flex items-center justify-between gap-2 hover:bg-slate-50 cursor-pointer ${
                                                                selectedDomain === dom ? "font-bold text-amber-700 bg-amber-50/70" : "text-slate-700"
                                                            }`}
                                                        >
                                                            <span className="truncate">{dom}</span>
                                                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-600 shrink-0">
                                                                {domCount}
                                                            </span>
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    </>
                                )}
                            </div>

                            {/* Ending Soon Filter Button (next to Domain, white background) */}
                            <button
                                type="button"
                                onClick={() => setActiveRole("ENDING_SOON")}
                                className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-all border cursor-pointer ${
                                    activeRole === "ENDING_SOON"
                                        ? "bg-amber-500 text-slate-950 border-amber-500 shadow-xs shadow-amber-500/20"
                                        : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:text-slate-900"
                                }`}
                            >
                                <span>Ending Soon (≤10d)</span>
                                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                                    activeRole === "ENDING_SOON" ? "bg-slate-950/20 text-slate-950" : "bg-slate-100 text-slate-500"
                                }`}>
                                    {endingSoonUsers.length}
                                </span>
                            </button>
                        </div>

                        {loading ? (
                            <div className="text-center py-20 text-gold-theme animate-pulse">Loading users...</div>
                        ) : (
                            <div className="space-y-12">
                                <AnimatePresence mode="wait">
                                    <motion.div
                                        key={`${activeRole}_${selectedDomain}`}
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: -10 }}
                                        transition={{ duration: 0.2 }}
                                    >
                                        {displayedUsers.length === 0 ? (
                                            <div className="text-center py-20 text-muted-foreground border border-dashed border-theme rounded-xl">
                                                <p className="text-xl">
                                                    No {activeRole === "ALL" ? "users" : activeRole === "RECENT" ? "recent users" : activeRole === "STUDENT" ? "interns" : activeRole === "ENDING_SOON" ? "interns ending within 10 days" : activeRole.toLowerCase() + "s"}
                                                    {selectedDomain !== "ALL" ? ` in ${selectedDomain}` : ""} found.
                                                </p>
                                                <p className="text-sm mt-2">
                                                    Try adjusting your search or domain filter.
                                                </p>
                                                <button
                                                    onClick={() => router.push('/dashboard/admin/register')}
                                                    className="mt-4 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-bold text-xs inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
                                                >
                                                    <span>➕</span> Register New User
                                                </button>
                                            </div>
                                        ) : (
                                            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 items-start">
                                                {displayedUsers.map((user) => (
                                                    <UserCard
                                                        key={user.id}
                                                        user={user}
                                                        onEdit={(u) => { setEditingUser(u); setNewPassword(''); setShowEditPassword(false); }}
                                                        onStatusUpdate={handleUpdateStatus}
                                                        onDelete={handleDelete}
                                                        onSalarySlip={openSalarySlipModal}
                                                        onProfileApproval={setApprovalUser}
                                                        onMarkLate={handleMarkLate}
                                                        onMarkSickLeave={handleMarkSickLeave}
                                                        onMarkCasualLeave={handleMarkCasualLeave}
                                                        onSendReport={(u) => setReportModal({ isOpen: true, user: u as unknown as User })}
                                                        onViewAttendanceChart={(u) => {
                                                            console.log('PROP TRIGGERED IN PAGE.TSX FOR USER:', (u as any)?.name);
                                                            setAttendanceModal({ isOpen: true, user: u as unknown as User });
                                                        }}
                                                    />
                                                ))}
                                            </div>
                                        )}
                                    </motion.div>
                                </AnimatePresence>
                            </div>
                        )}
                    </>
                );
            })()}

            {/* PROFILE APPROVAL MODAL */}
            <AnimatePresence>
                {approvalUser && (
                    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 animate-in fade-in duration-300">
                        <motion.div
                            initial={{ scale: 0.95, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.95, opacity: 0 }}
                            className="bg-white border border-slate-200 rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl text-slate-800"
                        >
                            <div className="p-5 border-b border-slate-200 bg-slate-50 flex justify-between items-center">
                                <div>
                                    <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                                        <span className="text-amber-500">🔔</span> Profile Update Request
                                    </h2>
                                    <p className="text-xs text-slate-500 mt-0.5">Review changes requested by <span className="font-semibold text-slate-700">{approvalUser.name}</span></p>
                                </div>
                                <button onClick={() => setApprovalUser(null)} className="text-slate-400 hover:text-slate-600 rounded-lg p-1 hover:bg-slate-200 transition-colors">✕</button>
                            </div>

                            <div className="flex-1 overflow-y-auto p-6 space-y-5">
                                {(() => {
                                    const requested = JSON.parse(approvalUser.pendingUpdate || '{}');
                                    const fields = [
                                        { label: 'Mobile', key: 'mobile', current: approvalUser.mobile, requested: requested.mobile },
                                        { label: 'Address', key: 'currentAddress', current: approvalUser.currentAddress, requested: requested.currentAddress },
                                        { label: 'Emergency', key: 'emergencyContact', current: approvalUser.emergencyContact, requested: requested.emergencyContact },
                                        { label: 'PAN Card', key: 'panCard', current: approvalUser.panNumber, requested: requested.panCard },
                                        { label: 'Aadhar Card', key: 'aadharCard', current: (approvalUser as any).aadharCard, requested: requested.aadharCard },
                                        { label: 'Skills', key: 'skills', current: approvalUser.skills, requested: requested.skills },
                                        { label: 'Bank Name', key: 'bankName', current: approvalUser.bankName, requested: requested.bankDetails?.bankName },
                                        { label: 'Account No', key: 'accountNo', current: approvalUser.accountNumber, requested: requested.bankDetails?.accountNo },
                                        { label: 'IFSC Code', key: 'ifscCode', current: approvalUser.ifscCode, requested: requested.bankDetails?.ifsc },
                                    ];

                                    return (
                                        <div className="space-y-3">
                                            <div className="grid grid-cols-2 gap-4 text-[10px] font-bold text-slate-500 uppercase tracking-wider px-2">
                                                <span>Current Value</span>
                                                <span className="text-amber-700">Requested Value</span>
                                            </div>
                                            {fields.map(f => {
                                                const hasChanged = f.current !== f.requested && f.requested !== undefined;
                                                if (!hasChanged) return null;
                                                return (
                                                    <div key={f.key} className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 transition-all">
                                                        <label className="text-[10px] font-bold text-slate-600 uppercase block mb-1.5">{f.label}</label>
                                                        <div className="grid grid-cols-2 gap-4">
                                                            <div className="text-xs text-slate-400 line-through truncate">{f.current || 'Empty'}</div>
                                                            <div className="text-xs text-slate-900 font-semibold break-words">{f.requested || 'Empty'}</div>
                                                        </div>
                                                    </div>
                                                );
                                            })}

                                            {requested.photoUrl && requested.photoUrl !== approvalUser.photoUrl && (
                                                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                                                    <label className="text-[10px] font-bold text-slate-600 uppercase block mb-3">Profile Photo Update</label>
                                                    <div className="flex items-center gap-6">
                                                        <div className="flex flex-col items-center gap-1.5">
                                                            <span className="text-[10px] font-bold text-slate-400">OLD</span>
                                                            <img src={approvalUser.photoUrl || '/placeholder.png'} className="w-16 h-16 rounded-full border border-slate-200 object-cover opacity-60" />
                                                        </div>
                                                        <div className="text-xl text-amber-500">→</div>
                                                        <div className="flex flex-col items-center gap-1.5">
                                                            <span className="text-[10px] font-bold text-amber-600">NEW</span>
                                                            <img src={requested.photoUrl} className="w-16 h-16 rounded-full border-2 border-amber-500 object-cover shadow-xs" />
                                                        </div>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    )
                                })()}
                            </div>

                            <div className="p-4 border-t border-slate-200 bg-slate-50 flex gap-3">
                                <button
                                    onClick={() => handleApprovalAction(approvalUser.id, 'APPROVE')}
                                    className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2.5 rounded-lg transition-all shadow-xs text-sm"
                                >
                                    Approve & Update
                                </button>
                                <button
                                    onClick={() => handleApprovalAction(approvalUser.id, 'REJECT')}
                                    className="flex-1 bg-white hover:bg-rose-50 text-rose-600 border border-rose-300 font-semibold py-2.5 rounded-lg transition-all text-sm"
                                >
                                    Reject Request
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* Attendance Chart & Insights Modal */}
            <AttendanceChartModal
                isOpen={attendanceModal.isOpen}
                onClose={() => setAttendanceModal({ isOpen: false, user: null })}
                userId={attendanceModal.user?.id || ''}
                userName={attendanceModal.user?.name || ''}
            />

        </div >
    );
}
