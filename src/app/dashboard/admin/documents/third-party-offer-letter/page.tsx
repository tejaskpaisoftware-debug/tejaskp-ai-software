"use client";

import { useState, useRef, useEffect } from "react";
import ThirdPartyOfferLetterTemplate, {
    OfferClauseItem,
    OfferCustomFieldItem,
    THIRD_PARTY_THEMES,
    ThirdPartyOfferFormData,
    ThirdPartyOfferTheme,
} from "@/components/documents/ThirdPartyOfferLetterTemplate";

function formatDisplayDate(d: string): string {
    if (!d) return "";
    try {
        const parts = d.split("-");
        if (parts.length === 3 && parts[0].length === 4) {
            const year = parseInt(parts[0], 10);
            const month = parseInt(parts[1], 10) - 1;
            const day = parseInt(parts[2], 10);
            const dt = new Date(year, month, day);
            if (!isNaN(dt.getTime())) {
                return dt.toLocaleDateString("en-GB", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                });
            }
        }
        const dt = new Date(d);
        if (!isNaN(dt.getTime())) {
            return dt.toLocaleDateString("en-GB", {
                day: "numeric",
                month: "long",
                year: "numeric",
            });
        }
    } catch (e) {}
    return d;
}

function buildAutoContent(fields: {
    position: string;
    workLocation: string;
    partnerCompany: string;
    joiningDate: string;
    monthlySalary: string;
    monthlySalaryWords: string;
    probationPeriod: string;
}) {
    const pos = fields.position || "Desktop IT Engineer";
    const loc = fields.workLocation || "TTEC, Ahmedabad";
    const partner = fields.partnerCompany || "Gujarat Infosystem";
    const joinStr = formatDisplayDate(fields.joiningDate) || "9 November 2026";
    const salary = fields.monthlySalary || "18,000";
    const salaryWords = fields.monthlySalaryWords || "Rupees Eighteen Thousand only";
    const probation = fields.probationPeriod || "3 months";

    const introParagraph = `We are pleased to offer you the position of **${pos}** with **TEJASKP AI SOFTWARE**, assigned to work at **${loc}**, under the payroll arrangement associated with **${partner}**. This offer is subject to the terms and conditions below.`;

    const clauses: OfferClauseItem[] = [
        {
            id: "clause-1",
            title: "Probation Period",
            body: `Your employment will begin with a ${probation} probation period from your joining date of ${joinStr}. Your performance, conduct, attendance and suitability for the role may be reviewed during this period. Confirmation of employment will be communicated in writing.`,
        },
        {
            id: "clause-2",
            title: "Salary and Payment Processing",
            body: `Your agreed salary is **₹${salary} (${salaryWords}) per month**. **${partner}** has awarded a contract to **TEJASKP AI SOFTWARE** for the deployment of an engineer at **${loc}**. Accordingly, **TEJASKP AI SOFTWARE** has assigned you to work at **${loc}** under the payroll arrangement of **${partner}**.`,
        },
        {
            id: "clause-3",
            title: "Salary Payment Dependency and Delay",
            body: `As **${partner}** is responsible for processing and releasing the corresponding salary payment to **TEJASKP AI SOFTWARE**, our company will process and disburse your salary after receiving that payment from **${partner}**. **TEJASKP AI SOFTWARE** shall not be held responsible for any delay or inability to disburse salary if **${partner}** fails to process or release payment on time. Salary disbursement will therefore be subject to receipt of the corresponding payment from **${partner}**.`,
        },
        {
            id: "clause-4",
            title: "Cooperation if the Assignment Ends",
            body: `If **${partner}** or **${loc}** decides to discontinue the assignment or requests that your services on the assignment be ended, you agree to cooperate professionally with the transition, including completing pending work and handing over company/client materials, access and information. Any change to or termination of your employment will be handled by **TEJASKP AI SOFTWARE** in accordance with the applicable agreement and law.`,
        },
        {
            id: "clause-5",
            title: "General Terms",
            body: `You are expected to maintain confidentiality of all business, client, technical and personal information; follow reasonable workplace policies and instructions; use company/client property responsibly; and return all such property and access credentials when requested or when your employment ends. Any additional role-specific terms will be communicated separately in writing.`,
        },
    ];

    const closingParagraph =
        "Please sign below to acknowledge that you have read and understood this offer. A copy may be retained by both parties.";

    const acknowledgementNote = `This offer letter reflects the assignment location as **${loc}** and the salary-payment arrangement with **${partner}** described above. This document should be reviewed and signed by the authorised signatory and employee before issuance.`;

    return {
        introParagraph,
        clauses,
        closingParagraph,
        acknowledgementNote,
    };
}

export default function ThirdPartyOfferLetterPage() {
    const todayStr = new Date().toISOString().split("T")[0];

    const defaultCore = {
        position: "Desktop IT Engineer",
        workLocation: "TTEC, Ahmedabad",
        partnerCompany: "Gujarat Infosystem",
        joiningDate: todayStr,
        monthlySalary: "18,000",
        monthlySalaryWords: "Rupees Eighteen Thousand only",
        probationPeriod: "3 months",
    };

    const initialContent = buildAutoContent(defaultCore);

    const initialFormState: ThirdPartyOfferFormData = {
        theme: "bronze",
        documentTitle: "OFFER LETTER",
        acknowledgementTitle: "OFFER LETTER — ACKNOWLEDGEMENT",
        partnerLabelPrefix: "In collaboration with",
        partnerCompany: defaultCore.partnerCompany,
        showPartnerSubtitle: true,
        showWatermark: true,
        showAcknowledgementPage: true,
        showCompanyFooter: true,

        letterDate: todayStr,
        employeeName: "",
        email: "",
        mobile: "",
        position: defaultCore.position,
        joiningDate: defaultCore.joiningDate,
        workLocation: defaultCore.workLocation,
        monthlySalary: defaultCore.monthlySalary,
        monthlySalaryWords: defaultCore.monthlySalaryWords,
        probationPeriod: defaultCore.probationPeriod,
        customFields: [],

        salutationPrefix: "Dear",
        introParagraph: initialContent.introParagraph,
        clauses: initialContent.clauses,
        closingParagraph: initialContent.closingParagraph,
        acknowledgementNote: initialContent.acknowledgementNote,
        employerDateText: "",
    };

    const [formData, setFormData] = useState<ThirdPartyOfferFormData>(initialFormState);
    const [autoSyncClauses, setAutoSyncClauses] = useState(true);
    const [activeTab, setActiveTab] = useState<"details" | "clauses" | "design">("details");

    const [step, setStep] = useState<"verify" | "create">("verify");
    const [verificationMobile, setVerificationMobile] = useState("");
    const [isVerifying, setIsVerifying] = useState(false);
    const [isGenerating, setIsGenerating] = useState(false);
    const [isSendingEmail, setIsSendingEmail] = useState(false);

    const page1Ref = useRef<HTMLDivElement>(null);
    const page2Ref = useRef<HTMLDivElement>(null);

    // Optional URL param auto-fetch
    useEffect(() => {
        if (typeof window !== "undefined") {
            const params = new URLSearchParams(window.location.search);
            const userId = params.get("userId");
            if (userId) {
                fetchUserDirectly(userId);
            }
        }
    }, []);

    const fetchUserDirectly = async (userId: string) => {
        setIsVerifying(true);
        try {
            const res = await fetch(`/api/admin/documents/joining-letter?userId=${userId}&generate=true`);
            const data = await res.json();
            if (data.success && data.user) {
                populateUser(data.user);
            } else {
                alert("User not found: " + (data.error || "Unknown error"));
            }
        } catch (err) {
            console.error(err);
        } finally {
            setIsVerifying(false);
        }
    };

    const handleVerify = async () => {
        if (!verificationMobile) return;
        setIsVerifying(true);
        try {
            const res = await fetch(`/api/admin/documents/joining-letter?mobile=${verificationMobile}`);
            const data = await res.json();
            if (data.success && data.user) {
                populateUser(data.user);
            } else {
                alert("User not found with this mobile number.");
            }
        } catch (err) {
            console.error(err);
            alert("Verification failed.");
        } finally {
            setIsVerifying(false);
        }
    };

    const populateUser = (user: any) => {
        setFormData((prev) => {
            const next = {
                ...prev,
                employeeName: user.name || prev.employeeName,
                email: user.email || prev.email,
                mobile: user.mobile || prev.mobile,
                position: user.designation || user.course || prev.position,
                joiningDate: user.startDate
                    ? new Date(user.startDate).toISOString().split("T")[0]
                    : prev.joiningDate,
            };
            if (autoSyncClauses) {
                const synced = buildAutoContent(next);
                return { ...next, ...synced };
            }
            return next;
        });
        if (user.mobile) setVerificationMobile(user.mobile);
        setStep("create");
    };

    // Update a field and optionally sync dynamic text clauses cleanly
    const updateField = <K extends keyof ThirdPartyOfferFormData>(
        key: K,
        value: ThirdPartyOfferFormData[K]
    ) => {
        setFormData((prev) => {
            const next = { ...prev, [key]: value };
            const syncTriggers: Array<keyof ThirdPartyOfferFormData> = [
                "position",
                "workLocation",
                "partnerCompany",
                "joiningDate",
                "monthlySalary",
                "monthlySalaryWords",
                "probationPeriod",
            ];
            if (autoSyncClauses && syncTriggers.includes(key)) {
                const synced = buildAutoContent(next);
                return {
                    ...next,
                    introParagraph: synced.introParagraph,
                    clauses: synced.clauses,
                    acknowledgementNote: synced.acknowledgementNote,
                };
            }
            return next;
        });
    };

    const handleManualSyncClauses = () => {
        const synced = buildAutoContent(formData);
        setFormData((prev) => ({
            ...prev,
            ...synced,
        }));
        setAutoSyncClauses(true);
    };

    // Clause CRUD
    const updateClause = (id: string, field: "title" | "body", val: string) => {
        setAutoSyncClauses(false);
        setFormData((prev) => ({
            ...prev,
            clauses: prev.clauses.map((c) => (c.id === id ? { ...c, [field]: val } : c)),
        }));
    };

    const addClause = () => {
        setAutoSyncClauses(false);
        const newClause: OfferClauseItem = {
            id: `clause-${Date.now()}`,
            title: "Additional Terms",
            body: "Enter custom clause details here...",
        };
        setFormData((prev) => ({
            ...prev,
            clauses: [...prev.clauses, newClause],
        }));
    };

    const removeClause = (id: string) => {
        setAutoSyncClauses(false);
        setFormData((prev) => ({
            ...prev,
            clauses: prev.clauses.filter((c) => c.id !== id),
        }));
    };

    // Custom Metadata Field CRUD
    const addCustomField = () => {
        const item: OfferCustomFieldItem = {
            id: `meta-${Date.now()}`,
            label: "Client Code",
            value: "",
        };
        setFormData((prev) => ({
            ...prev,
            customFields: [...(prev.customFields || []), item],
        }));
    };

    const updateCustomField = (id: string, key: "label" | "value", val: string) => {
        setFormData((prev) => ({
            ...prev,
            customFields: prev.customFields.map((f) => (f.id === id ? { ...f, [key]: val } : f)),
        }));
    };

    const removeCustomField = (id: string) => {
        setFormData((prev) => ({
            ...prev,
            customFields: prev.customFields.filter((f) => f.id !== id),
        }));
    };

    // Multi-page PDF Generator
    const generateMultiPagePdf = async (forEmail = false) => {
        if (!page1Ref.current) return null;

        const { toPng, toJpeg } = await import("html-to-image");
        const jsPDF = (await import("jspdf")).default;

        const capturePage = async (el: HTMLElement) => {
            if (forEmail) {
                return await toJpeg(el, {
                    quality: 0.85,
                    pixelRatio: 1.5,
                    backgroundColor: "#ffffff",
                    cacheBust: true,
                });
            }
            return await toPng(el, {
                quality: 1.0,
                pixelRatio: 2.5,
                backgroundColor: "#ffffff",
                cacheBust: true,
            });
        };

        const imgFormat = forEmail ? "JPEG" : "PNG";
        const pdf = new jsPDF("p", "mm", "a4");
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfPageHeight = pdf.internal.pageSize.getHeight();

        // Capture Page 1
        const page1Url = await capturePage(page1Ref.current);
        const p1Props = pdf.getImageProperties(page1Url);
        let p1Height = (p1Props.height * pdfWidth) / p1Props.width;
        let p1Width = pdfWidth;
        if (p1Height > pdfPageHeight) {
            const scale = pdfPageHeight / p1Height;
            p1Height = pdfPageHeight;
            p1Width = pdfWidth * scale;
        }
        const x1 = (pdfWidth - p1Width) / 2;
        pdf.addImage(page1Url, imgFormat, x1, 0, p1Width, p1Height, undefined, "FAST");

        // Capture Page 2 (Acknowledgement) if enabled
        if (formData.showAcknowledgementPage && page2Ref.current) {
            pdf.addPage();
            const page2Url = await capturePage(page2Ref.current);
            const p2Props = pdf.getImageProperties(page2Url);
            let p2Height = (p2Props.height * pdfWidth) / p2Props.width;
            let p2Width = pdfWidth;
            if (p2Height > pdfPageHeight) {
                const scale = pdfPageHeight / p2Height;
                p2Height = pdfPageHeight;
                p2Width = pdfWidth * scale;
            }
            const x2 = (pdfWidth - p2Width) / 2;
            pdf.addImage(page2Url, imgFormat, x2, 0, p2Width, p2Height, undefined, "FAST");
        }

        return {
            pdf,
            base64: pdf.output("datauristring"),
        };
    };

    const handleDownload = async () => {
        setIsGenerating(true);
        try {
            const result = await generateMultiPagePdf(false);
            if (result) {
                const safeName = formData.employeeName
                    ? formData.employeeName.replace(/\s+/g, "_")
                    : "Candidate";
                result.pdf.save(`Third_Party_Offer_Letter_${safeName}.pdf`);
            }
        } catch (err) {
            console.error("PDF download failed:", err);
            alert("Failed to generate PDF. Please try again.");
        } finally {
            setIsGenerating(false);
        }
    };

    const handleSendEmail = async () => {
        if (!formData.email) {
            alert("Please enter the candidate's email address first.");
            return;
        }
        setIsSendingEmail(true);
        try {
            const result = await generateMultiPagePdf(true);
            if (!result) throw new Error("Failed to build PDF attachment");

            const res = await fetch("/api/admin/documents/third-party-offer-letter/email", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    email: formData.email,
                    name: formData.employeeName || "Candidate",
                    position: formData.position,
                    partnerCompany: formData.partnerCompany,
                    workLocation: formData.workLocation,
                    joiningDate: formatDisplayDate(formData.joiningDate),
                    monthlySalary: formData.monthlySalary,
                    pdfBase64: result.base64,
                }),
            });

            const data = await res.json();
            if (data.success) {
                alert(`✅ Offer Letter successfully sent to ${formData.email}!`);
            } else {
                alert("Failed to send email: " + (data.error || "Unknown error"));
            }
        } catch (err: any) {
            console.error("Email error:", err);
            alert("Error sending email: " + (err?.message || "Unknown error"));
        } finally {
            setIsSendingEmail(false);
        }
    };

    if (step === "verify") {
        return (
            <div className="flex items-center justify-center min-h-[65vh] p-4">
                <div className="bg-white border border-slate-200 rounded-2xl p-8 shadow-xl max-w-md w-full text-center">
                    <div className="w-14 h-14 rounded-2xl bg-amber-500/15 border border-amber-300 text-amber-700 flex items-center justify-center mx-auto mb-4 text-2xl shadow-xs">
                        🤝
                    </div>
                    <h2 className="text-xl font-bold text-slate-900 mb-2">
                        Third Party Offer Letter
                    </h2>
                    <p className="text-slate-500 mb-6 text-xs leading-relaxed">
                        Generate a premium 2-page deployment offer letter in collaboration with partner clients, including static company signature &amp; logo.
                    </p>

                    <input
                        type="text"
                        placeholder="10-digit Mobile Number (Optional)"
                        className="w-full bg-slate-50 border border-slate-300 rounded-xl p-3 text-slate-900 focus:border-amber-500 focus:bg-white outline-hidden mb-4 text-center text-base tracking-widest font-mono transition-colors"
                        value={verificationMobile}
                        onChange={(e) => setVerificationMobile(e.target.value)}
                    />

                    <button
                        onClick={handleVerify}
                        disabled={isVerifying || !verificationMobile}
                        className="w-full bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold py-3 rounded-xl transition-all shadow-xs disabled:opacity-50 text-sm cursor-pointer"
                    >
                        {isVerifying ? "Fetching Candidate..." : "Fetch by Mobile & Proceed"}
                    </button>

                    <button
                        onClick={() => setStep("create")}
                        className="mt-4 w-full bg-slate-900 hover:bg-slate-800 text-white font-semibold py-2.5 rounded-xl transition-all text-xs cursor-pointer"
                    >
                        Create Custom / Blank Offer Letter →
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="flex flex-col xl:flex-row gap-8 items-start pb-16">
            {/* LEFT PANEL: FULL CUSTOMIZATION EDITOR */}
            <div className="w-full xl:w-[440px] bg-white border border-slate-200/90 rounded-2xl shadow-sm xl:sticky xl:top-5 shrink-0 overflow-hidden">
                {/* Panel Header */}
                <div className="p-5 pb-3 border-b border-slate-200 flex justify-between items-center bg-slate-50/70">
                    <div>
                        <h2 className="text-base font-bold text-slate-900">
                            Third Party Offer Customizer
                        </h2>
                        <p className="text-[11px] text-slate-500">
                            Full layout customization • Static authorised signature
                        </p>
                    </div>
                    <button
                        onClick={() => setStep("verify")}
                        className="text-xs font-semibold text-amber-700 hover:text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-lg cursor-pointer"
                    >
                        Fetch User
                    </button>
                </div>

                {/* Section Tabs */}
                <div className="grid grid-cols-3 border-b border-slate-200 bg-slate-50 text-xs font-bold">
                    <button
                        type="button"
                        onClick={() => setActiveTab("details")}
                        className={`py-2.5 transition-colors cursor-pointer border-b-2 ${
                            activeTab === "details"
                                ? "border-amber-500 text-slate-900 bg-white"
                                : "border-transparent text-slate-500 hover:text-slate-800"
                        }`}
                    >
                        1. Party &amp; Role
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveTab("clauses")}
                        className={`py-2.5 transition-colors cursor-pointer border-b-2 ${
                            activeTab === "clauses"
                                ? "border-amber-500 text-slate-900 bg-white"
                                : "border-transparent text-slate-500 hover:text-slate-800"
                        }`}
                    >
                        2. Clauses ({formData.clauses.length})
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveTab("design")}
                        className={`py-2.5 transition-colors cursor-pointer border-b-2 ${
                            activeTab === "design"
                                ? "border-amber-500 text-slate-900 bg-white"
                                : "border-transparent text-slate-500 hover:text-slate-800"
                        }`}
                    >
                        3. Design &amp; Note
                    </button>
                </div>

                {/* Scrollable Tab Content */}
                <div className="p-5 space-y-3.5 max-h-[62vh] overflow-y-auto custom-scrollbar">
                    {/* TAB 1: DETAILS & THIRD PARTY INFO */}
                    {activeTab === "details" && (
                        <>
                            <div className="bg-amber-50/70 border border-amber-200/80 rounded-xl p-3 space-y-2.5">
                                <p className="text-[10px] font-extrabold uppercase tracking-wider text-amber-800">
                                    Third Party &amp; Deployment Details
                                </p>
                                <div>
                                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                                        Collaboration / Payroll Partner Company
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="e.g. Gujarat Infosystem"
                                        className="w-full bg-white border border-slate-300 rounded-lg p-2 text-xs text-slate-900 focus:border-amber-500 outline-hidden"
                                        value={formData.partnerCompany}
                                        onChange={(e) => updateField("partnerCompany", e.target.value)}
                                    />
                                </div>
                                <div>
                                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                                        Assigned Work Location (Client Site)
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="e.g. TTEC, Ahmedabad"
                                        className="w-full bg-white border border-slate-300 rounded-lg p-2 text-xs text-slate-900 focus:border-amber-500 outline-hidden"
                                        value={formData.workLocation}
                                        onChange={(e) => updateField("workLocation", e.target.value)}
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-[11px] uppercase tracking-wider font-bold text-slate-500 mb-1">
                                    Employee / Candidate Name
                                </label>
                                <input
                                    type="text"
                                    placeholder="e.g. Om Hareshbhai Machhi"
                                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2.5 text-xs text-slate-900 focus:border-amber-500 focus:bg-white outline-hidden"
                                    value={formData.employeeName}
                                    onChange={(e) => updateField("employeeName", e.target.value)}
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-[11px] uppercase tracking-wider font-bold text-slate-500 mb-1">
                                        Email
                                    </label>
                                    <input
                                        type="email"
                                        placeholder="employee@gmail.com"
                                        className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-xs text-slate-900 focus:border-amber-500 focus:bg-white outline-hidden"
                                        value={formData.email}
                                        onChange={(e) => updateField("email", e.target.value)}
                                    />
                                </div>
                                <div>
                                    <label className="block text-[11px] uppercase tracking-wider font-bold text-slate-500 mb-1">
                                        Mobile (Optional)
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="Leave blank to hide"
                                        className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-xs text-slate-900 focus:border-amber-500 focus:bg-white outline-hidden"
                                        value={formData.mobile}
                                        onChange={(e) => updateField("mobile", e.target.value)}
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-[11px] uppercase tracking-wider font-bold text-slate-500 mb-1">
                                    Position / Job Title
                                </label>
                                <input
                                    type="text"
                                    placeholder="e.g. Desktop IT Engineer"
                                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2.5 text-xs text-slate-900 focus:border-amber-500 focus:bg-white outline-hidden"
                                    value={formData.position}
                                    onChange={(e) => updateField("position", e.target.value)}
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-[11px] uppercase tracking-wider font-bold text-slate-500 mb-1">
                                        Letter Date
                                    </label>
                                    <input
                                        type="date"
                                        className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-xs text-slate-900 focus:border-amber-500 focus:bg-white outline-hidden"
                                        value={formData.letterDate}
                                        onChange={(e) => updateField("letterDate", e.target.value)}
                                    />
                                </div>
                                <div>
                                    <label className="block text-[11px] uppercase tracking-wider font-bold text-slate-500 mb-1">
                                        Joining Date
                                    </label>
                                    <input
                                        type="date"
                                        className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-xs text-slate-900 focus:border-amber-500 focus:bg-white outline-hidden"
                                        value={formData.joiningDate}
                                        onChange={(e) => updateField("joiningDate", e.target.value)}
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-[11px] uppercase tracking-wider font-bold text-slate-500 mb-1">
                                        Monthly Salary (₹)
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="18,000"
                                        className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-xs text-slate-900 focus:border-amber-500 focus:bg-white outline-hidden font-semibold"
                                        value={formData.monthlySalary}
                                        onChange={(e) => updateField("monthlySalary", e.target.value)}
                                    />
                                </div>
                                <div>
                                    <label className="block text-[11px] uppercase tracking-wider font-bold text-slate-500 mb-1">
                                        Probation Period
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="3 months"
                                        className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-xs text-slate-900 focus:border-amber-500 focus:bg-white outline-hidden"
                                        value={formData.probationPeriod}
                                        onChange={(e) => updateField("probationPeriod", e.target.value)}
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-[11px] uppercase tracking-wider font-bold text-slate-500 mb-1">
                                    Salary in Words (for Clause 2)
                                </label>
                                <input
                                    type="text"
                                    placeholder="Rupees Eighteen Thousand only"
                                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-xs text-slate-900 focus:border-amber-500 focus:bg-white outline-hidden"
                                    value={formData.monthlySalaryWords}
                                    onChange={(e) => updateField("monthlySalaryWords", e.target.value)}
                                />
                            </div>

                            {/* Custom Metadata Fields */}
                            <div className="pt-2 border-t border-slate-200">
                                <div className="flex items-center justify-between mb-2">
                                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                                        Extra Summary Table Fields
                                    </span>
                                    <button
                                        type="button"
                                        onClick={addCustomField}
                                        className="text-[11px] font-bold text-amber-700 hover:text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md cursor-pointer"
                                    >
                                        + Add Field
                                    </button>
                                </div>
                                {formData.customFields.length === 0 ? (
                                    <p className="text-[11px] text-slate-400 italic">
                                        Add optional rows like Employee ID, Reporting Time, Shift, etc.
                                    </p>
                                ) : (
                                    <div className="space-y-2">
                                        {formData.customFields.map((field) => (
                                            <div key={field.id} className="flex gap-2 items-center">
                                                <input
                                                    type="text"
                                                    placeholder="Label"
                                                    className="w-1/2 bg-slate-50 border border-slate-300 rounded-lg p-1.5 text-xs"
                                                    value={field.label}
                                                    onChange={(e) => updateCustomField(field.id, "label", e.target.value)}
                                                />
                                                <input
                                                    type="text"
                                                    placeholder="Value"
                                                    className="w-1/2 bg-slate-50 border border-slate-300 rounded-lg p-1.5 text-xs"
                                                    value={field.value}
                                                    onChange={(e) => updateCustomField(field.id, "value", e.target.value)}
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => removeCustomField(field.id)}
                                                    className="text-red-500 hover:text-red-700 font-bold text-xs px-1 cursor-pointer"
                                                >
                                                    ✕
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </>
                    )}

                    {/* TAB 2: FULLY CUSTOMIZABLE CLAUSES & PARAGRAPHS */}
                    {activeTab === "clauses" && (
                        <>
                            <div className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                                <span className="text-[11px] text-slate-600">
                                    {autoSyncClauses ? (
                                        <span className="text-emerald-700 font-semibold">● Auto-syncing with Party &amp; Role</span>
                                    ) : (
                                        <span className="text-amber-700 font-semibold">● Custom Edited Mode</span>
                                    )}
                                </span>
                                <button
                                    type="button"
                                    onClick={handleManualSyncClauses}
                                    className="text-[11px] font-bold text-slate-800 bg-white border border-slate-300 hover:border-amber-500 px-2.5 py-1 rounded-md cursor-pointer"
                                >
                                    🔄 Sync from Details
                                </button>
                            </div>

                            <p className="text-[10.5px] text-slate-500">
                                Tip: Wrap words in <code className="bg-slate-100 px-1 rounded">**double stars**</code> to make them bold.
                            </p>

                            <div>
                                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                                    Opening Intro Paragraph
                                </label>
                                <textarea
                                    rows={3}
                                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-xs text-slate-900 focus:border-amber-500 focus:bg-white outline-hidden"
                                    value={formData.introParagraph}
                                    onChange={(e) => {
                                        setAutoSyncClauses(false);
                                        setFormData((p) => ({ ...p, introParagraph: e.target.value }));
                                    }}
                                />
                            </div>

                            <div className="space-y-3 pt-1">
                                <div className="flex items-center justify-between">
                                    <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                                        Offer Clauses
                                    </label>
                                    <button
                                        type="button"
                                        onClick={addClause}
                                        className="text-[11px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-md cursor-pointer"
                                    >
                                        + Add Clause
                                    </button>
                                </div>

                                {formData.clauses.map((clause, idx) => (
                                    <div
                                        key={clause.id}
                                        className="border border-slate-200 rounded-xl p-3 bg-slate-50/70 space-y-2"
                                    >
                                        <div className="flex items-center gap-2">
                                            <span className="text-xs font-extrabold text-amber-700 shrink-0">
                                                #{idx + 1}
                                            </span>
                                            <input
                                                type="text"
                                                className="flex-1 bg-white border border-slate-300 rounded-lg px-2 py-1 text-xs font-bold text-slate-900 focus:border-amber-500 outline-hidden"
                                                value={clause.title}
                                                onChange={(e) => updateClause(clause.id, "title", e.target.value)}
                                            />
                                            <button
                                                type="button"
                                                onClick={() => removeClause(clause.id)}
                                                className="text-red-500 hover:text-red-700 text-xs font-bold px-1.5 cursor-pointer"
                                                title="Remove Clause"
                                            >
                                                🗑
                                            </button>
                                        </div>
                                        <textarea
                                            rows={3}
                                            className="w-full bg-white border border-slate-300 rounded-lg p-2 text-xs text-slate-800 focus:border-amber-500 outline-hidden"
                                            value={clause.body}
                                            onChange={(e) => updateClause(clause.id, "body", e.target.value)}
                                        />
                                    </div>
                                ))}
                            </div>

                            <div>
                                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                                    Closing Line (Bottom of Page 1)
                                </label>
                                <textarea
                                    rows={2}
                                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-xs text-slate-900 focus:border-amber-500 focus:bg-white outline-hidden"
                                    value={formData.closingParagraph}
                                    onChange={(e) =>
                                        setFormData((p) => ({ ...p, closingParagraph: e.target.value }))
                                    }
                                />
                            </div>
                        </>
                    )}

                    {/* TAB 3: THEME, TITLES, NOTE & LOCKED SIGNATURE INFO */}
                    {activeTab === "design" && (
                        <>
                            <div>
                                <label className="block text-[11px] uppercase tracking-wider font-bold text-slate-500 mb-1.5">
                                    Document Color Theme
                                </label>
                                <div className="grid grid-cols-3 gap-2">
                                    {(Object.keys(THIRD_PARTY_THEMES) as ThirdPartyOfferTheme[]).map((key) => {
                                        const cfg = THIRD_PARTY_THEMES[key];
                                        const isSelected = formData.theme === key;
                                        return (
                                            <button
                                                key={key}
                                                type="button"
                                                onClick={() => updateField("theme", key)}
                                                className={`px-2 py-2 rounded-lg text-xs font-medium border flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                                                    isSelected
                                                        ? "border-amber-500 bg-slate-900 text-white font-bold shadow-xs"
                                                        : "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                                                }`}
                                            >
                                                <span
                                                    className="w-2.5 h-2.5 rounded-full"
                                                    style={{ backgroundColor: cfg.accent }}
                                                />
                                                <span className="truncate">{cfg.name.split(" ")[0]}</span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                                        Page 1 Heading
                                    </label>
                                    <input
                                        type="text"
                                        className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-xs font-bold"
                                        value={formData.documentTitle}
                                        onChange={(e) => updateField("documentTitle", e.target.value)}
                                    />
                                </div>
                                <div>
                                    <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                                        Partner Prefix
                                    </label>
                                    <input
                                        type="text"
                                        className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-xs"
                                        value={formData.partnerLabelPrefix}
                                        onChange={(e) => updateField("partnerLabelPrefix", e.target.value)}
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                                    Page 2 Heading (Acknowledgement)
                                </label>
                                <input
                                    type="text"
                                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-xs font-bold"
                                    value={formData.acknowledgementTitle}
                                    onChange={(e) => updateField("acknowledgementTitle", e.target.value)}
                                />
                            </div>

                            <div>
                                <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                                    Employer Signatory Date (Optional)
                                </label>
                                <input
                                    type="text"
                                    placeholder="Leave empty for blank signature line"
                                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-xs"
                                    value={formData.employerDateText}
                                    onChange={(e) => updateField("employerDateText", e.target.value)}
                                />
                            </div>

                            <div>
                                <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                                    Page 2 Bottom Note
                                </label>
                                <textarea
                                    rows={3}
                                    className="w-full bg-slate-50 border border-slate-300 rounded-lg p-2 text-xs"
                                    value={formData.acknowledgementNote}
                                    onChange={(e) => {
                                        setAutoSyncClauses(false);
                                        setFormData((p) => ({ ...p, acknowledgementNote: e.target.value }));
                                    }}
                                />
                            </div>

                            {/* Layout Visibility Toggles */}
                            <div className="space-y-2 pt-2 border-t border-slate-200">
                                <label className="flex items-center justify-between text-xs text-slate-700 cursor-pointer">
                                    <span className="font-medium">Show Collaboration Partner Header</span>
                                    <input
                                        type="checkbox"
                                        checked={formData.showPartnerSubtitle}
                                        onChange={(e) => updateField("showPartnerSubtitle", e.target.checked)}
                                        className="accent-amber-500 w-4 h-4"
                                    />
                                </label>
                                <label className="flex items-center justify-between text-xs text-slate-700 cursor-pointer">
                                    <span className="font-medium">Show Page 2 (Acknowledgement Box)</span>
                                    <input
                                        type="checkbox"
                                        checked={formData.showAcknowledgementPage}
                                        onChange={(e) => updateField("showAcknowledgementPage", e.target.checked)}
                                        className="accent-amber-500 w-4 h-4"
                                    />
                                </label>
                                <label className="flex items-center justify-between text-xs text-slate-700 cursor-pointer">
                                    <span className="font-medium">Show Subtle Company Watermark</span>
                                    <input
                                        type="checkbox"
                                        checked={formData.showWatermark}
                                        onChange={(e) => updateField("showWatermark", e.target.checked)}
                                        className="accent-amber-500 w-4 h-4"
                                    />
                                </label>
                                <label className="flex items-center justify-between text-xs text-slate-700 cursor-pointer">
                                    <span className="font-medium">Show Official Company Footer</span>
                                    <input
                                        type="checkbox"
                                        checked={formData.showCompanyFooter}
                                        onChange={(e) => updateField("showCompanyFooter", e.target.checked)}
                                        className="accent-amber-500 w-4 h-4"
                                    />
                                </label>
                            </div>

                            {/* Static Non-Changeable Signature & Logo Notice */}
                            <div className="bg-slate-900 text-slate-100 rounded-xl p-3 text-[11px] flex items-center gap-3">
                                <span className="text-lg">🔒</span>
                                <div>
                                    <p className="font-bold text-amber-400">Static Sign &amp; Official Logo Active</p>
                                    <p className="text-slate-300 text-[10px]">
                                        Authorised signature (/signature.png - Tejas Patel) and company logo (/logo.jpg) are permanently locked.
                                    </p>
                                </div>
                            </div>
                        </>
                    )}
                </div>

                {/* Sticky Action Buttons */}
                <div className="p-4 border-t border-slate-200 bg-slate-50/90 space-y-2">
                    <button
                        type="button"
                        onClick={handleDownload}
                        disabled={isGenerating}
                        className="w-full bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold py-2.5 rounded-xl transition-all shadow-xs flex items-center justify-center gap-2 text-xs cursor-pointer disabled:opacity-50"
                    >
                        <span>📥</span>
                        {isGenerating
                            ? "Generating Multi-Page PDF..."
                            : formData.showAcknowledgementPage
                            ? "Download 2-Page PDF"
                            : "Download PDF"}
                    </button>

                    <button
                        type="button"
                        onClick={handleSendEmail}
                        disabled={isSendingEmail || !formData.email}
                        className="w-full bg-slate-900 hover:bg-slate-800 text-white font-semibold py-2.5 rounded-xl transition-all shadow-xs flex items-center justify-center gap-2 text-xs cursor-pointer disabled:opacity-50"
                    >
                        <span>✉️</span>
                        {isSendingEmail ? "Sending Email..." : "Send Offer Letter via Email"}
                    </button>
                </div>
            </div>

            {/* RIGHT PANEL: LIVE 2-PAGE PREVIEW */}
            <div className="flex-1 overflow-auto flex justify-center bg-slate-100/80 p-6 rounded-2xl border border-slate-200/70 shadow-inner min-h-[85vh]">
                <div className="origin-top scale-[0.72] sm:scale-[0.82] md:scale-[0.9] xl:scale-[0.92]">
                    <ThirdPartyOfferLetterTemplate
                        formData={formData}
                        formatDate={formatDisplayDate}
                        page1Ref={page1Ref}
                        page2Ref={page2Ref}
                    />
                </div>
            </div>
        </div>
    );
}
