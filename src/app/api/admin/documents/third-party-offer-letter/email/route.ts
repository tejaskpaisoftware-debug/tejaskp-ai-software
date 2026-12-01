import { NextResponse } from "next/server";
import { adminTransporter, ADMIN_SENDER_IDENTITY } from "@/lib/admin-mailer";

export async function POST(request: Request) {
    try {
        const {
            email,
            name,
            position,
            partnerCompany,
            workLocation,
            joiningDate,
            monthlySalary,
            pdfBase64,
        } = await request.json();

        if (!email || !pdfBase64) {
            return NextResponse.json(
                { success: false, error: "Missing required fields (email or PDF data)" },
                { status: 400 }
            );
        }

        const safeName = (name || "Candidate").trim();
        const partnerText = partnerCompany ? ` (in collaboration with ${partnerCompany})` : "";

        const mailOptions = {
            from: ADMIN_SENDER_IDENTITY,
            to: email,
            subject: `Official Offer Letter${partnerText} - TejasKP AI Software`,
            text: `Dear ${safeName},\n\nWe are pleased to offer you the position of ${position || "Team Member"} with TEJASKP AI SOFTWARE${workLocation ? `, assigned to work at ${workLocation}` : ""}${partnerCompany ? ` under the payroll arrangement with ${partnerCompany}` : ""}.\n\nPlease find attached your official Offer Letter & Acknowledgement document.\n\nWarm regards,\nTejas Patel\nFounder & Director\nTEJASKP AI SOFTWARE`,
            html: `
                <div style="font-family: Arial, sans-serif; color: #333; line-height: 1.6; max-width: 620px; margin: auto; padding: 24px; border: 1px solid #e5dfd2; border-radius: 8px; background: #ffffff;">
                    <div style="text-align: center; border-bottom: 2px solid #9C6B19; padding-bottom: 14px; margin-bottom: 20px;">
                        <h2 style="color: #0A192F; margin: 0; text-transform: uppercase; letter-spacing: 1px;">TEJASKP AI SOFTWARE</h2>
                        ${partnerCompany ? `<p style="color: #64748b; font-size: 12px; margin: 4px 0 0;">In collaboration with <strong style="color: #0f172a;">${partnerCompany}</strong></p>` : ""}
                    </div>

                    <p>Dear <strong>${safeName}</strong>,</p>

                    <p>We are pleased to extend to you an official offer of employment for the position of <strong>${position || "Engineer"}</strong> with <strong>TEJASKP AI SOFTWARE</strong>${workLocation ? `, assigned to work at <strong>${workLocation}</strong>` : ""}${partnerCompany ? `, under the payroll arrangement associated with <strong>${partnerCompany}</strong>` : ""}.</p>

                    <div style="background: #F7F4EE; padding: 15px; border-left: 4px solid #9C6B19; margin: 20px 0; border-radius: 4px;">
                        <h3 style="margin-top: 0; margin-bottom: 8px; color: #1a1a1a; font-size: 14px;">Offer Summary:</h3>
                        <p style="margin: 4px 0;"><strong>Employee Name:</strong> ${safeName}</p>
                        <p style="margin: 4px 0;"><strong>Position:</strong> ${position || "N/A"}</p>
                        ${workLocation ? `<p style="margin: 4px 0;"><strong>Work Location:</strong> ${workLocation}</p>` : ""}
                        ${partnerCompany ? `<p style="margin: 4px 0;"><strong>Payroll Partner:</strong> ${partnerCompany}</p>` : ""}
                        ${joiningDate ? `<p style="margin: 4px 0;"><strong>Joining Date:</strong> ${joiningDate}</p>` : ""}
                        ${monthlySalary ? `<p style="margin: 4px 0;"><strong>Monthly Salary:</strong> ₹${monthlySalary}</p>` : ""}
                    </div>

                    <p>Please review the attached two-page <strong>Offer Letter &amp; Acknowledgement</strong> carefully, sign the acknowledgement copy, and return it to us at your earliest convenience.</p>

                    <p>We look forward to a successful collaboration with you.</p>

                    <br/>
                    <p style="margin-bottom: 2px;">Warm regards,</p>
                    <p style="margin-top: 0;"><strong>Tejas Patel</strong><br/>
                    Founder &amp; Director<br/>
                    <span style="color: #9C6B19; font-weight: bold;">TEJASKP AI SOFTWARE</span></p>

                    <hr style="border: 0; border-top: 1px solid #eee; margin: 24px 0 14px;" />
                    <p style="font-size: 12px; color: #666; line-height: 1.5;">
                        📞 Contact: +91 9104630598<br/>
                        ✉️ Email: salesandmarketing@tejaskpaisoftware.com<br/>
                        🌐 Website: <a href="https://tejaskpaisoftware.com" style="color: #9C6B19; text-decoration: none;">www.tejaskpaisoftware.com</a><br/>
                        📍 Makarpura GIDC, Vadodara, Gujarat 390010
                    </p>
                </div>
            `,
            attachments: [
                {
                    filename: `${safeName.replace(/\s+/g, "_")}_Offer_Letter.pdf`,
                    content: pdfBase64.split("base64,")[1],
                    encoding: "base64",
                },
            ],
        };

        await adminTransporter.sendMail(mailOptions);

        return NextResponse.json({
            success: true,
            message: "Third Party Offer Letter sent successfully via email",
        });
    } catch (error: any) {
        console.error("Error sending third party offer letter email:", error);
        return NextResponse.json(
            { success: false, error: error?.message || "Failed to send email" },
            { status: 500 }
        );
    }
}
