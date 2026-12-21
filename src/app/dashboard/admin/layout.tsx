"use client";

import { useState } from "react";
import AdminSidebar from "@/components/admin/AdminSidebar";
import AdminTopNavbar from "@/components/admin/AdminTopNavbar";

export default function AdminDashboardLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const [isSidebarOpen, setIsSidebarOpen] = useState(true);
    const [isMobileOpen, setIsMobileOpen] = useState(false);
    const [sidebarWidth, setSidebarWidth] = useState(260);

    const handleToggleSidebar = () => {
        if (typeof window !== "undefined" && window.innerWidth < 768) {
            setIsMobileOpen((prev) => !prev);
        } else {
            setIsSidebarOpen((prev) => !prev);
        }
    };

    return (
        <div className="min-h-screen bg-slate-50 text-slate-900 font-sans antialiased flex flex-col overflow-x-clip">
            {/* Sidebar */}
            <AdminSidebar
                isDesktopOpen={isSidebarOpen}
                toggleDesktop={() => setIsSidebarOpen(!isSidebarOpen)}
                isMobileOpen={isMobileOpen}
                setIsMobileOpen={setIsMobileOpen}
                width={sidebarWidth}
                setWidth={setSidebarWidth}
            />

            {/* Content Wrapper — full width on mobile, offset by sidebar only on md+ */}
            <div
                className="flex-1 flex flex-col transition-all duration-150 ease-out min-h-screen min-w-0 md:pl-[var(--admin-sidebar-w)]"
                style={{
                    ["--admin-sidebar-w" as string]: isSidebarOpen ? `${sidebarWidth}px` : "0px",
                }}
            >
                {/* Global Admin Top Header */}
                <AdminTopNavbar
                    toggleSidebar={handleToggleSidebar}
                    isSidebarOpen={isSidebarOpen}
                />

                {/* Page Content Viewport */}
                <main className="flex-1 p-3 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto min-w-0">
                    {children}
                </main>

                {/* Subtle Global Admin Footer */}
                <footer className="py-4 px-4 sm:px-6 border-t border-slate-200/80 bg-white/50 text-center text-xs text-slate-500 flex flex-col sm:flex-row items-center justify-between gap-1">
                    <span>TEJASKP Management Portal &bull; Enterprise Edition</span>
                    <span className="text-[11px] text-slate-400">Version 2.4 &bull; All systems secure</span>
                </footer>
            </div>
        </div>
    );
}
