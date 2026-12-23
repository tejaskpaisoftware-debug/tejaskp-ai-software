import React, { forwardRef } from "react";

interface CertificateProps {
    name: string;
    duration: string;
    date: string;
    course?: string;
}

const formatIssueDate = (d: string) => {
    if (!d) return "";
    try {
        const parts = d.split('-');
        if (parts.length === 3 && parts[0].length === 4) {
            const year = parseInt(parts[0], 10);
            const month = parseInt(parts[1], 10) - 1;
            const day = parseInt(parts[2], 10);
            const dt = new Date(year, month, day);
            if (!isNaN(dt.getTime())) {
                return dt.toLocaleDateString("en-US", { day: 'numeric', month: 'long', year: 'numeric' });
            }
        }
        const dt = new Date(d);
        if (!isNaN(dt.getTime())) {
            return dt.toLocaleDateString("en-US", { day: 'numeric', month: 'long', year: 'numeric' });
        }
    } catch (e) {}
    return d;
};

const CertificateTemplate = forwardRef<HTMLDivElement, CertificateProps>(({ name, duration, date, course }, ref) => {
    return (
        <div
            id="certificate-template"
            ref={ref}
            className="w-[1123px] h-[794px] bg-white text-black relative overflow-hidden shrink-0 flex flex-col items-center justify-center px-14 py-10"
            style={{ fontFamily: '"Georgia", "Times New Roman", serif' }}
        >
            {/* 1. OUTER BORDER (GOLD FRAME) */}
            <div className="absolute inset-4 border-[2px] border-[#DAA520] opacity-100 pointer-events-none"></div>
            <div className="absolute inset-6 border-[1px] border-[#DAA520] opacity-50 pointer-events-none"></div>

            {/* Corner Accents - Luxury Style */}
            <div className="absolute top-6 left-6 w-28 h-28 border-t-4 border-l-4 border-[#DAA520] opacity-100 rounded-tl-3xl"></div>
            <div className="absolute top-6 right-6 w-28 h-28 border-t-4 border-r-4 border-[#DAA520] opacity-100 rounded-tr-3xl"></div>
            <div className="absolute bottom-6 left-6 w-28 h-28 border-b-4 border-l-4 border-[#DAA520] opacity-100 rounded-bl-3xl"></div>
            <div className="absolute bottom-6 right-6 w-28 h-28 border-b-4 border-r-4 border-[#DAA520] opacity-100 rounded-br-3xl"></div>

            {/* Background Texture/Pattern */}
            <div className="absolute inset-0 bg-[radial-gradient(#DAA520_1px,transparent_1px)] [background-size:20px_20px] opacity-[0.05] pointer-events-none"></div>

            {/* 3. CENTER CONTENT */}
            <div className="flex flex-col items-center justify-between w-full max-w-[920px] h-full py-6 text-center relative z-10">

                {/* LOGO AREA */}
                <div className="flex flex-col items-center">
                    <div className="w-16 h-16 border border-[#DAA520] p-1.5 flex items-center justify-center mb-2 bg-white rounded-lg shadow-sm">
                        <img src="/logo.jpg" alt="Logo" className="w-full h-full object-contain" />
                    </div>
                    <h2 className="text-lg uppercase tracking-[0.22em] text-[#333] font-bold">Tejaskp AI Software</h2>
                </div>

                {/* TITLE & RECIPIENT */}
                <div className="w-full flex flex-col items-center">
                    <div className="relative mb-4 w-full">
                        <h1 className="text-6xl text-[#DAA520] font-serif tracking-widest py-1 relative z-10 font-bold"
                            style={{
                                textShadow: '1px 1px 0px rgba(0,0,0,0.1)'
                            }}>
                            CERTIFICATE
                        </h1>
                        <div className="w-64 h-1 bg-[#DAA520] mx-auto mt-1.5 opacity-50"></div>
                    </div>

                    {/* PRESENTED TO TEXT */}
                    <p className="text-xs uppercase tracking-[0.3em] text-gray-500 mb-3">Of Internship Completion</p>
                    <p className="text-xs uppercase tracking-[0.2em] text-[#B8860B] mb-2">Proudly Presented To</p>

                    {/* RECIPIENT NAME */}
                    <h2 className="text-4xl font-serif text-[#1a1a1a] uppercase mb-5 tracking-wider w-full border-b border-gray-200 pb-3">
                        {name || "SAMPLE USER"}
                    </h2>

                    {/* BODY TEXT */}
                    <div className="max-w-[800px]">
                        <p className="text-lg text-gray-700 leading-relaxed font-light">
                            For successfully completing the internship program in <span className="font-bold text-[#B8860B] uppercase">{course || "WEB DEVELOPMENT"}</span> at <span className="font-bold text-black">TEJASKP AI SOFTWARE</span>.
                            The candidate has demonstrated exceptional dedication and skills during the period
                            <br />
                            <span className="font-bold text-black block mt-2 text-xl">{duration || "May-June 2025"}</span>
                        </p>
                    </div>
                </div>

                {/* FOOTER ROW */}
                <div className="w-full flex justify-between items-end px-12 pb-2">
                    {/* LEFT: ISSUE DATE */}
                    <div className="text-left min-w-[190px]">
                        <p className="text-[11px] text-gray-500 uppercase tracking-widest mb-1">Issue Date</p>
                        <p className="text-base text-[#1a1a1a] font-serif font-bold">{formatIssueDate(date)}</p>
                    </div>

                    {/* CENTER: GOLD SEAL */}
                    <div className="relative w-24 h-24 flex items-center justify-center shrink-0">
                        <div className="w-24 h-24 rounded-full border-4 border-[#DAA520] flex items-center justify-center relative z-10 bg-white shadow-lg">
                            <div className="w-[88%] h-[88%] rounded-full bg-[#DAA520] flex items-center justify-center border-double border-4 border-white text-white">
                                <div className="text-center font-bold leading-none">
                                    <span className="block text-[7px] uppercase tracking-widest mb-1">Genuine</span>
                                    <span className="block text-xl">🏅</span>
                                    <span className="block text-[7px] uppercase tracking-widest mt-1">Verified</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* RIGHT: SIGNATURE */}
                    <div className="flex flex-col items-center min-w-[190px]">
                        <div className="w-44 h-12 flex items-end justify-center mb-1.5 relative">
                            {/* Standard signature visibility for white background */}
                            <img src="/signature.png" alt="Signature" className="h-[135%] object-contain absolute bottom-0 mix-blend-multiply opacity-100" />
                            <div className="w-full border-b border-gray-400"></div>
                        </div>
                        <h3 className="font-bold text-base uppercase tracking-wide text-black">Tejas Patel</h3>
                        <p className="text-[#DAA520] text-[11px] uppercase tracking-widest font-bold">Founder &amp; CEO</p>
                    </div>
                </div>

            </div>

        </div>
    );
});

CertificateTemplate.displayName = "CertificateTemplate";

export default CertificateTemplate;
