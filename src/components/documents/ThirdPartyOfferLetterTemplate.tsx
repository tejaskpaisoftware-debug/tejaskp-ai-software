import React from "react";

export type ThirdPartyOfferTheme = "bronze" | "official" | "navy" | "emerald" | "indigo" | "minimal";

export interface OfferClauseItem {
    id: string;
    title: string;
    body: string;
}

export interface OfferCustomFieldItem {
    id: string;
    label: string;
    value: string;
}

export interface ThirdPartyOfferFormData {
    // Theme & Document Framing
    theme: ThirdPartyOfferTheme;
    documentTitle: string;
    acknowledgementTitle: string;
    partnerLabelPrefix: string; // e.g. "In collaboration with"
    partnerCompany: string; // e.g. "Gujarat Infosystem"
    showPartnerSubtitle: boolean;
    showWatermark: boolean;
    showAcknowledgementPage: boolean;
    showCompanyFooter: boolean;

    // Candidate & Assignment Metadata
    letterDate: string;
    employeeName: string;
    email: string;
    mobile: string;
    position: string;
    joiningDate: string;
    workLocation: string;
    monthlySalary: string;
    monthlySalaryWords: string;
    probationPeriod: string;
    customFields: OfferCustomFieldItem[];

    // Customizable Content
    salutationPrefix: string; // e.g. "Dear"
    introParagraph: string;
    clauses: OfferClauseItem[];
    closingParagraph: string;
    acknowledgementNote: string;
    employerDateText: string; // optional pre-filled date or blank line
}

export const THIRD_PARTY_THEMES: Record<
    ThirdPartyOfferTheme,
    {
        name: string;
        primary: string;
        accent: string;
        headingColor: string;
        tableBg: string;
        tableBorder: string;
        footerBg: string;
    }
> = {
    bronze: {
        name: "Executive Bronze",
        primary: "#1A1A1A",
        accent: "#9C6B19",
        headingColor: "#9C6B19",
        tableBg: "#F7F4EE",
        tableBorder: "#E5DFD2",
        footerBg: "#1A1A1A",
    },
    official: {
        name: "Official Tejaskp",
        primary: "#0A192F",
        accent: "#D49520",
        headingColor: "#9A670C",
        tableBg: "#F8FAFC",
        tableBorder: "#E2E8F0",
        footerBg: "#0A192F",
    },
    navy: {
        name: "Corporate Navy",
        primary: "#0F2942",
        accent: "#2563EB",
        headingColor: "#1E40AF",
        tableBg: "#F1F5F9",
        tableBorder: "#CBD5E1",
        footerBg: "#0B1D30",
    },
    emerald: {
        name: "Emerald Legal",
        primary: "#064E3B",
        accent: "#059669",
        headingColor: "#047857",
        tableBg: "#F0FDF4",
        tableBorder: "#D1FAE5",
        footerBg: "#04382A",
    },
    indigo: {
        name: "Modern Indigo",
        primary: "#1E1B4B",
        accent: "#4F46E5",
        headingColor: "#3730A3",
        tableBg: "#EEF2FF",
        tableBorder: "#E0E7FF",
        footerBg: "#131033",
    },
    minimal: {
        name: "Classic Charcoal",
        primary: "#111827",
        accent: "#374151",
        headingColor: "#111827",
        tableBg: "#F9FAFB",
        tableBorder: "#E5E7EB",
        footerBg: "#111827",
    },
};

/**
 * Renders text supporting simple **bold** inline syntax cleanly for letter clauses.
 */
function renderFormattedText(text: string): React.ReactNode {
    if (!text) return null;
    const parts = text.split(/(\*\*[^*]+\*\*)/g);
    return parts.map((part, idx) => {
        if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
            return (
                <strong key={idx} className="font-bold text-slate-950">
                    {part.slice(2, -2)}
                </strong>
            );
        }
        return <React.Fragment key={idx}>{part}</React.Fragment>;
    });
}

interface ThirdPartyOfferLetterTemplateProps {
    formData: ThirdPartyOfferFormData;
    formatDate: (date: string) => string;
    page1Ref: React.RefObject<HTMLDivElement | null>;
    page2Ref: React.RefObject<HTMLDivElement | null>;
}

export default function ThirdPartyOfferLetterTemplate({
    formData,
    formatDate,
    page1Ref,
    page2Ref,
}: ThirdPartyOfferLetterTemplateProps) {
    const t = THIRD_PARTY_THEMES[formData.theme] || THIRD_PARTY_THEMES.bronze;

    // Pair custom fields two per row cleanly
    const customFieldRows: Array<[OfferCustomFieldItem, OfferCustomFieldItem | null]> = [];
    const validCustomFields = (formData.customFields || []).filter((f) => f.label.trim() || f.value.trim());
    for (let i = 0; i < validCustomFields.length; i += 2) {
        customFieldRows.push([validCustomFields[i], validCustomFields[i + 1] || null]);
    }

    const totalPages = formData.showAcknowledgementPage ? 2 : 1;

    return (
        <div className="flex flex-col items-center gap-8">
            {/* ==================== PAGE 1: OFFER LETTER ==================== */}
            <div
                id="third-party-offer-page1"
                ref={page1Ref}
                className="w-[794px] min-h-[1123px] bg-white text-slate-900 shadow-2xl relative overflow-hidden shrink-0 flex flex-col justify-between"
                style={{ fontFamily: '"Segoe UI", "Inter", -apple-system, BlinkMacSystemFont, Roboto, sans-serif' }}
            >
                {/* Top Subtle Gold/Accent Strip */}
                <div className="h-[5px] w-full shrink-0" style={{ backgroundColor: t.accent }} />

                {/* Subtle Centered Watermark */}
                {formData.showWatermark && (
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-0">
                        <img
                            src="/assets/watermark-clean.png"
                            alt="TEJASKP AI Watermark"
                            className="w-[440px] h-[440px] object-contain opacity-[0.045] select-none"
                        />
                    </div>
                )}

                {/* Main Content Wrapper */}
                <div className="relative z-10 px-12 pt-7 pb-6 flex-1 flex flex-col">
                    {/* Brand Header with Original Company Logo */}
                    <div className="flex items-center justify-between pb-3.5 border-b-2" style={{ borderColor: t.accent }}>
                        <div className="flex items-center gap-3.5">
                            <div
                                className="w-14 h-14 p-1 rounded-lg bg-black border-2 flex items-center justify-center shadow-xs shrink-0"
                                style={{ borderColor: t.accent }}
                            >
                                <img
                                    src="/logo.jpg"
                                    alt="TEJASKP AI SOFTWARE"
                                    className="w-full h-full object-contain"
                                />
                            </div>
                            <div>
                                <h1
                                    className="text-[21px] font-black tracking-wide uppercase leading-none"
                                    style={{ color: t.primary }}
                                >
                                    TEJASKP AI SOFTWARE
                                </h1>
                                <p className="text-[9.5px] font-bold tracking-[0.22em] text-slate-500 uppercase mt-1">
                                    INNOVATIVE SOLUTIONS FOR FUTURE
                                </p>
                            </div>
                        </div>

                        {formData.showPartnerSubtitle && (formData.partnerCompany || formData.partnerLabelPrefix) && (
                            <div className="text-right pl-4">
                                <p className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">
                                    {formData.partnerLabelPrefix || "In collaboration with"}
                                </p>
                                <p className="text-[13px] font-extrabold text-slate-900 mt-0.5">
                                    {formData.partnerCompany || "Partner Organization"}
                                </p>
                            </div>
                        )}
                    </div>

                    {/* Centered Document Title */}
                    <div className="text-center my-4">
                        <h2
                            className="text-[18px] font-extrabold tracking-[0.14em] uppercase"
                            style={{ color: t.headingColor }}
                        >
                            {formData.documentTitle || "OFFER LETTER"}
                        </h2>
                    </div>

                    {/* Structured Candidate & Assignment Summary Table */}
                    <div
                        className="rounded-sm overflow-hidden border mb-5 text-[11.5px]"
                        style={{
                            backgroundColor: t.tableBg,
                            borderColor: t.tableBorder,
                        }}
                    >
                        {/* Row 1 */}
                        <div className="grid grid-cols-2 border-b" style={{ borderColor: t.tableBorder }}>
                            <div className="px-3.5 py-2 border-r" style={{ borderColor: t.tableBorder }}>
                                <span className="font-bold text-slate-900">Letter date: </span>
                                <span className="text-slate-800">{formatDate(formData.letterDate) || formData.letterDate}</span>
                            </div>
                            <div className="px-3.5 py-2">
                                <span className="font-bold text-slate-900">Employee: </span>
                                <span className="text-slate-900 font-semibold">{formData.employeeName || "Employee Name"}</span>
                            </div>
                        </div>

                        {/* Row 2 */}
                        <div className="grid grid-cols-2 border-b" style={{ borderColor: t.tableBorder }}>
                            <div className="px-3.5 py-2 border-r" style={{ borderColor: t.tableBorder }}>
                                <span className="font-bold text-slate-900">Email: </span>
                                <span className="text-slate-800">{formData.email || "-"}</span>
                            </div>
                            <div className="px-3.5 py-2">
                                <span className="font-bold text-slate-900">Position: </span>
                                <span className="text-slate-800">{formData.position || "-"}</span>
                            </div>
                        </div>

                        {/* Row 3 */}
                        <div className="grid grid-cols-2 border-b" style={{ borderColor: t.tableBorder }}>
                            <div className="px-3.5 py-2 border-r" style={{ borderColor: t.tableBorder }}>
                                <span className="font-bold text-slate-900">Joining date: </span>
                                <span className="text-slate-800">{formatDate(formData.joiningDate) || formData.joiningDate || "-"}</span>
                            </div>
                            <div className="px-3.5 py-2">
                                <span className="font-bold text-slate-900">Work location: </span>
                                <span className="text-slate-800">{formData.workLocation || "-"}</span>
                            </div>
                        </div>

                        {/* Row 4 */}
                        <div
                            className={`grid grid-cols-2 ${customFieldRows.length > 0 || formData.mobile ? "border-b" : ""}`}
                            style={{ borderColor: t.tableBorder }}
                        >
                            <div className="px-3.5 py-2 border-r" style={{ borderColor: t.tableBorder }}>
                                <span className="font-bold text-slate-900">Monthly salary: </span>
                                <span className="text-slate-900 font-semibold">
                                    ₹{formData.monthlySalary || "0"}
                                </span>
                            </div>
                            <div className="px-3.5 py-2">
                                <span className="font-bold text-slate-900">Probation: </span>
                                <span className="text-slate-800">{formData.probationPeriod || "-"}</span>
                            </div>
                        </div>

                        {/* Optional Mobile / Custom Rows */}
                        {formData.mobile && (
                            <div
                                className={`grid grid-cols-2 ${customFieldRows.length > 0 ? "border-b" : ""}`}
                                style={{ borderColor: t.tableBorder }}
                            >
                                <div className="px-3.5 py-2 border-r" style={{ borderColor: t.tableBorder }}>
                                    <span className="font-bold text-slate-900">Mobile: </span>
                                    <span className="text-slate-800 font-mono">{formData.mobile}</span>
                                </div>
                                <div className="px-3.5 py-2">
                                    <span className="font-bold text-slate-900">Payroll Partner: </span>
                                    <span className="text-slate-800">{formData.partnerCompany || "-"}</span>
                                </div>
                            </div>
                        )}

                        {customFieldRows.map(([leftField, rightField], rowIdx) => (
                            <div
                                key={leftField.id}
                                className={`grid grid-cols-2 ${rowIdx < customFieldRows.length - 1 ? "border-b" : ""}`}
                                style={{ borderColor: t.tableBorder }}
                            >
                                <div className="px-3.5 py-2 border-r" style={{ borderColor: t.tableBorder }}>
                                    <span className="font-bold text-slate-900">{leftField.label}: </span>
                                    <span className="text-slate-800">{leftField.value}</span>
                                </div>
                                <div className="px-3.5 py-2">
                                    {rightField && (
                                        <>
                                            <span className="font-bold text-slate-900">{rightField.label}: </span>
                                            <span className="text-slate-800">{rightField.value}</span>
                                        </>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Salutation & Opening Paragraph */}
                    <div className="text-[12px] leading-[1.6] text-slate-800 space-y-2.5">
                        <p className="font-medium text-slate-900">
                            {formData.salutationPrefix || "Dear"} {formData.employeeName || "Candidate"},
                        </p>

                        <p className="text-justify">{renderFormattedText(formData.introParagraph)}</p>
                    </div>

                    {/* Numbered Clauses */}
                    <div className="mt-3.5 space-y-3 text-[11.8px] leading-[1.58] text-slate-800">
                        {(formData.clauses || []).map((clause, index) => (
                            <div key={clause.id}>
                                <h3
                                    className="text-[13px] font-bold mb-0.5"
                                    style={{ color: t.headingColor }}
                                >
                                    {index + 1}. {clause.title}
                                </h3>
                                <p className="text-justify whitespace-pre-line">
                                    {renderFormattedText(clause.body)}
                                </p>
                            </div>
                        ))}
                    </div>

                    {/* Closing Paragraph */}
                    {formData.closingParagraph && (
                        <p className="mt-4 text-[11.8px] leading-[1.58] text-slate-800 font-medium">
                            {renderFormattedText(formData.closingParagraph)}
                        </p>
                    )}

                    {/* If Page 2 is disabled, include compact static signature right at bottom of Page 1 */}
                    {!formData.showAcknowledgementPage && (
                        <div className="mt-8 pt-4 border-t border-slate-200 flex justify-between items-end">
                            <div>
                                <p className="text-[11px] font-bold text-slate-900">For TEJASKP AI SOFTWARE</p>
                                <div className="h-11 mt-1 mb-1 flex items-center">
                                    <img
                                        src="/signature.png"
                                        alt="Authorised Signatory Signature"
                                        className="h-full object-contain mix-blend-multiply select-none pointer-events-none"
                                    />
                                </div>
                                <div className="w-44 border-t border-slate-400 pt-1">
                                    <p className="text-[11px] font-bold text-slate-900">Tejas Patel</p>
                                    <p className="text-[10px] text-slate-500">Authorised Signatory</p>
                                </div>
                            </div>
                            <div className="text-right">
                                <p className="text-[11px] font-bold text-slate-900 mb-10">Accepted by the Employee</p>
                                <div className="w-44 border-t border-slate-400 pt-1">
                                    <p className="text-[11px] font-bold text-slate-900">{formData.employeeName || "Employee Name"}</p>
                                    <p className="text-[10px] text-slate-500">Signature & Date</p>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* Page 1 Footer */}
                {formData.showCompanyFooter && (
                    <div className="relative z-10 px-12 py-3 border-t border-slate-200 bg-slate-50/70 flex justify-between items-center text-[9.5px] text-slate-500 shrink-0">
                        <span>
                            TEJASKP AI SOFTWARE • Makarpura GIDC, Vadodara, Gujarat • +91 9104630598 • www.tejaskpaisoftware.com
                        </span>
                        <span className="font-semibold text-slate-600">
                            Page 1 of {totalPages}
                        </span>
                    </div>
                )}
            </div>

            {/* ==================== PAGE 2: ACKNOWLEDGEMENT ==================== */}
            {formData.showAcknowledgementPage && (
                <div
                    id="third-party-offer-page2"
                    ref={page2Ref}
                    className="w-[794px] min-h-[1123px] bg-white text-slate-900 shadow-2xl relative overflow-hidden shrink-0 flex flex-col justify-between"
                    style={{ fontFamily: '"Segoe UI", "Inter", -apple-system, BlinkMacSystemFont, Roboto, sans-serif' }}
                >
                    {/* Top Subtle Gold/Accent Strip */}
                    <div className="h-[5px] w-full shrink-0" style={{ backgroundColor: t.accent }} />

                    {/* Subtle Centered Watermark */}
                    {formData.showWatermark && (
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-0">
                            <img
                                src="/assets/watermark-clean.png"
                                alt="TEJASKP AI Watermark"
                                className="w-[420px] h-[420px] object-contain opacity-[0.045] select-none"
                            />
                        </div>
                    )}

                    {/* Main Acknowledgement Content */}
                    <div className="relative z-10 px-12 pt-10 pb-8 flex-1 flex flex-col justify-between">
                        <div>
                            {/* Centered Header with Original Company Logo */}
                            <div className="flex flex-col items-center text-center pb-5 border-b-2" style={{ borderColor: t.accent }}>
                                <div className="flex items-center gap-3.5 mb-2">
                                    <div
                                        className="w-12 h-12 p-1 rounded-lg bg-black border-2 flex items-center justify-center shadow-xs"
                                        style={{ borderColor: t.accent }}
                                    >
                                        <img
                                            src="/logo.jpg"
                                            alt="TEJASKP AI SOFTWARE"
                                            className="w-full h-full object-contain"
                                        />
                                    </div>
                                    <div className="text-left">
                                        <h1
                                            className="text-[20px] font-black tracking-wide uppercase leading-none"
                                            style={{ color: t.primary }}
                                        >
                                            TEJASKP AI SOFTWARE
                                        </h1>
                                        {formData.showPartnerSubtitle && formData.partnerCompany && (
                                            <p className="text-[10px] font-semibold text-slate-500 mt-1">
                                                {formData.partnerLabelPrefix || "In collaboration with"}{" "}
                                                <span className="text-slate-800 font-bold">{formData.partnerCompany}</span>
                                            </p>
                                        )}
                                    </div>
                                </div>

                                <h2
                                    className="text-[17px] font-extrabold tracking-[0.12em] uppercase mt-3"
                                    style={{ color: t.headingColor }}
                                >
                                    {formData.acknowledgementTitle || "OFFER LETTER — ACKNOWLEDGEMENT"}
                                </h2>
                            </div>

                            {/* Two-Column Signature & Acceptance Box */}
                            <div
                                className="mt-10 grid grid-cols-2 border rounded-xs bg-white/95"
                                style={{ borderColor: "#C8C1B4" }}
                            >
                                {/* LEFT: For TEJASKP AI SOFTWARE (STATIC SIGNATURE) */}
                                <div
                                    className="p-7 border-r flex flex-col justify-between min-h-[235px]"
                                    style={{ borderColor: "#C8C1B4" }}
                                >
                                    <h3 className="text-[13px] font-bold text-slate-900">
                                        For TEJASKP AI SOFTWARE
                                    </h3>

                                    <div className="mt-4 space-y-3 text-[12px] text-slate-800">
                                        <div>
                                            <span className="font-medium text-slate-700 block mb-1">
                                                Authorised Signatory:
                                            </span>
                                            {/* STATIC NON-CHANGEABLE COMPANY SIGNATURE */}
                                            <div className="h-12 flex items-end pb-1">
                                                <img
                                                    src="/signature.png"
                                                    alt="Tejas Patel Authorised Signature"
                                                    className="h-11 object-contain mix-blend-multiply select-none pointer-events-none"
                                                    draggable={false}
                                                />
                                            </div>
                                            <div className="w-48 border-b border-slate-700" />
                                        </div>

                                        <p className="pt-1">
                                            <span className="font-medium text-slate-700">Name: </span>
                                            <span className="font-bold text-slate-950">Tejas Patel</span>
                                        </p>

                                        <div className="flex items-end gap-1.5 pt-1">
                                            <span className="font-medium text-slate-700">Date:</span>
                                            {formData.employerDateText ? (
                                                <span className="border-b border-slate-700 px-2 pb-0.5 text-slate-900 font-medium min-w-[150px]">
                                                    {formData.employerDateText}
                                                </span>
                                            ) : (
                                                <span className="border-b border-slate-700 inline-block w-44" />
                                            )}
                                        </div>
                                    </div>
                                </div>

                                {/* RIGHT: Accepted by the Employee */}
                                <div className="p-7 flex flex-col justify-between min-h-[235px]">
                                    <h3 className="text-[13px] font-bold text-slate-900">
                                        Accepted by the Employee
                                    </h3>

                                    <div className="mt-4 space-y-3 text-[12px] text-slate-800">
                                        <div>
                                            <span className="font-medium text-slate-700 block mb-1">
                                                Signature:
                                            </span>
                                            <div className="h-12" />
                                            <div className="w-48 border-b border-slate-700" />
                                        </div>

                                        <p className="pt-1">
                                            <span className="font-medium text-slate-700">Name: </span>
                                            <span className="font-bold text-slate-950">
                                                {formData.employeeName || "Employee Name"}
                                            </span>
                                        </p>

                                        <div className="flex items-end gap-1.5 pt-1">
                                            <span className="font-medium text-slate-700">Date:</span>
                                            <span className="border-b border-slate-700 inline-block w-44" />
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Bottom Note */}
                            {formData.acknowledgementNote && (
                                <div className="mt-6 text-[11.5px] leading-[1.6] text-slate-800">
                                    <span className="font-bold text-slate-950">Note: </span>
                                    <span>{renderFormattedText(formData.acknowledgementNote)}</span>
                                </div>
                            )}
                        </div>

                        {/* Bottom Official Verification Strip on Page 2 */}
                        {formData.showCompanyFooter && (
                            <div className="pt-4">
                                <div
                                    className="h-[3px] w-full mb-0"
                                    style={{ backgroundColor: t.accent }}
                                />
                                <div
                                    className="px-6 py-3.5 text-white flex justify-between items-center rounded-b-xs"
                                    style={{ backgroundColor: t.footerBg }}
                                >
                                    <div className="space-y-1 text-[10.5px] text-slate-200">
                                        <div className="flex flex-wrap items-center gap-3 font-medium">
                                            <span>📞 +91 9104630598</span>
                                            <span style={{ color: t.accent }}>|</span>
                                            <span>✉️ salesandmarketing@tejaskpaisoftware.com</span>
                                            <span style={{ color: t.accent }}>|</span>
                                            <span>🌐 www.tejaskpaisoftware.com</span>
                                        </div>
                                        <p className="text-[10px] text-slate-300">
                                            📍 Pramukh Vandana, 441/6, Makarpura GIDC, Makarpura, Vadodara, Gujarat 390010
                                        </p>
                                    </div>

                                    <div className="flex items-center gap-3">
                                        <span className="text-[10px] text-slate-300 font-semibold">Page 2 of 2</span>
                                        <div
                                            className="bg-white p-1 rounded-xs border"
                                            style={{ borderColor: t.accent }}
                                        >
                                            <img
                                                src={`https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=${encodeURIComponent("https://tejaskpaisoftware.com")}`}
                                                alt="QR"
                                                className="w-11 h-11"
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
