import { prisma } from "./prisma";
import { adminTransporter, ADMIN_SENDER_IDENTITY } from "./admin-mailer";
import WhatsAppManager from "./whatsappClient";
import {
    formatDisplayDate,
    getDaysLeftUntilEndDate,
    getEffectiveEndDate,
} from "./internship-dates";

const ENDING_NOTIF_TYPE = "INTERNSHIP_ENDING";

export async function sendOneDayLeftCongratulations() {
    const interns = await prisma.user.findMany({
        where: {
            role: "STUDENT",
            status: "ACTIVE",
        },
        select: {
            id: true,
            name: true,
            email: true,
            mobile: true,
            endDate: true,
            course: true,
            department: true,
            joiningLetters: {
                select: { endDate: true },
                take: 1,
            },
        },
    });

    const adminUser = await prisma.user.findFirst({
        where: { role: "ADMIN" },
        select: { id: true },
    });

    let notified = 0;
    let emailed = 0;
    let whatsappSent = 0;
    let skipped = 0;

    for (const intern of interns) {
        const effectiveEnd = getEffectiveEndDate(intern);
        const daysLeft = getDaysLeftUntilEndDate(effectiveEnd);

        if (daysLeft !== 1) {
            continue;
        }

        // Prevent duplicate notifications for the same internship ending
        const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
        const existingNotif = await prisma.notification.findFirst({
            where: {
                userId: intern.id,
                type: ENDING_NOTIF_TYPE,
                createdAt: { gte: thirtyDaysAgo },
            },
            select: { id: true },
        });

        if (existingNotif) {
            skipped++;
            continue;
        }

        const internName = intern.name || "Intern";
        const domain = intern.course || intern.department || "Internship";
        const formattedEnd = formatDisplayDate(effectiveEnd);

        const title = "🎉 Congratulations & All the Best!";
        const message =
            `Dear ${internName}, congratulations on successfully reaching the final day of your ${domain} internship (ending ${formattedEnd}) with Tejaskp AI Software! ` +
            `We truly appreciate your dedication, hard work, and contributions. Wishing you the very best for your future endeavors and a bright career ahead!`;

        // 1. In-app Notification (always works on Vercel & local)
        await prisma.notification.create({
            data: {
                userId: intern.id,
                title,
                message,
                type: ENDING_NOTIF_TYPE,
            },
        });
        notified++;

        // 2. Email congratulation if email is available
        if (intern.email) {
            try {
                await adminTransporter.sendMail({
                    from: ADMIN_SENDER_IDENTITY,
                    to: intern.email,
                    subject: `🎉 Congratulations ${internName}! Best Wishes on Completing Your Internship`,
                    html: `
                        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px; background-color: #ffffff;">
                            <h2 style="color: #0f172a; margin-top: 0;">🎉 Congratulations, ${internName}!</h2>
                            <p style="color: #334155; font-size: 15px; line-height: 1.6;">
                                Only <strong>1 day left</strong> until your <strong>${domain}</strong> internship concludes on <strong>${formattedEnd}</strong>.
                            </p>
                            <p style="color: #334155; font-size: 15px; line-height: 1.6;">
                                Thank you for your dedication, hard work, and positive spirit during your time with <strong>Tejaskp AI Software</strong>.
                                We are proud of your growth and wish you <strong>all the very best</strong> for your future career and upcoming milestones!
                            </p>
                            <div style="margin-top: 24px; padding-top: 16px; border-top: 1px solid #e2e8f0; color: #64748b; font-size: 13px;">
                                Warm regards,<br />
                                <strong>Tejaskp AI Software Team</strong>
                            </div>
                        </div>
                    `,
                });
                emailed++;
            } catch (emailErr) {
                console.error(`[Ending Notifier] Email failed for ${intern.email}:`, emailErr);
            }
        }

        // 3. WhatsApp congratulation (supported on non-Vercel/Render when session is active)
        const isVercel =
            process.env.VERCEL === "1" ||
            Boolean(process.env.VERCEL_ENV) ||
            Boolean(process.env.NEXT_PUBLIC_VERCEL_ENV);

        if (!isVercel && adminUser?.id && intern.mobile) {
            try {
                const waText =
                    `🎉 *Congratulations ${internName}!* 🎉\n\n` +
                    `Only *1 day left* for your *${domain}* internship to complete (End Date: ${formattedEnd}).\n\n` +
                    `Thank you for your hard work and dedication at *Tejaskp AI Software*. Wishing you all the very best for a bright and successful future ahead! 🌟\n\n` +
                    `Warm regards,\n*Tejaskp AI Software Team*`;

                const sent = await WhatsAppManager.sendMessage(adminUser.id, intern.mobile, waText);
                if (sent) whatsappSent++;
            } catch (waErr) {
                console.error(`[Ending Notifier] WhatsApp failed for ${intern.mobile}:`, waErr);
            }
        }
    }

    return {
        checkedInterns: interns.length,
        notified,
        emailed,
        whatsappSent,
        skippedAlreadyNotified: skipped,
    };
}
