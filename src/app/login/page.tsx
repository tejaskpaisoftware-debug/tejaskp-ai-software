"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { motion } from "framer-motion";
import { Phone, Lock, Eye, EyeOff, ArrowRight } from "lucide-react";
import GoldenWaveBackground from "@/components/login/GoldenWaveBackground";

const DonaldDuckWalker = dynamic(() => import("@/components/login/DonaldDuckWalker"), {
    ssr: false,
});

export default function LoginPage() {
    const [mobile, setMobile] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    // Auth State: 'LOGIN' | 'SET_PASSWORD' | 'FORGOT_PASSWORD'
    const [authStep, setAuthStep] = useState<"LOGIN" | "SET_PASSWORD" | "FORGOT_PASSWORD">("LOGIN");
    const [error, setError] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [preventAutofill, setPreventAutofill] = useState(true);
    const router = useRouter();

    // Clear stale client session on login page mount
    useEffect(() => {
        sessionStorage.removeItem("currentUser");
        sessionStorage.removeItem("user");
        localStorage.removeItem("currentUser");
        localStorage.removeItem("user");
        sessionStorage.clear();
    }, []);

    const redirectByRole = (role: string) => {
        if (role === "ADMIN" || role === "TEAM_LEAD" || role === "DEVELOPMENT_MANAGER") {
            router.push("/dashboard/admin");
        } else if (role === "STUDENT") {
            router.push("/dashboard/student");
        } else if (role === "EMPLOYEE") {
            router.push("/dashboard/employee");
        } else if (role === "CLIENT") {
            router.push("/dashboard/client");
        } else {
            router.push("/dashboard");
        }
    };

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        if (isSubmitting) return;
        setError("");
        setIsSubmitting(true);

        try {
            if (authStep === "SET_PASSWORD") {
                if (newPassword !== confirmPassword) {
                    setError("Passwords do not match.");
                    return;
                }
                if (newPassword.length < 6) {
                    setError("Password must be at least 6 characters.");
                    return;
                }

                const res = await fetch("/api/auth/set-password", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ mobile: mobile.trim(), password: newPassword }),
                });

                if (res.ok) {
                    alert("Password Set Successfully! Please log in.");
                    setAuthStep("LOGIN");
                    setPassword("");
                    setNewPassword("");
                    setConfirmPassword("");
                } else {
                    const data = await res.json();
                    setError(data.message || "Failed to set password");
                }
                return;
            }

            const res = await fetch("/api/auth/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    mobile: mobile.trim(),
                    password: password.trim(),
                }),
            });

            const data = await res.json();

            if (res.ok) {
                if (data.status === "PENDING_SETUP") {
                    setAuthStep("SET_PASSWORD");
                } else if (data.status === "SUCCESS") {
                    sessionStorage.setItem("currentUser", JSON.stringify(data.user));
                    redirectByRole(data.user.role);
                }
            } else {
                setError(data.message || "Login failed");
            }
        } catch (err) {
            console.error(err);
            setError("Connection Error");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleForgotPassword = (e: React.FormEvent) => {
        e.preventDefault();
        if (!mobile || mobile.trim().length < 3) {
            setError("Please enter your registered mobile number.");
            return;
        }
        setError("");
        setAuthStep("SET_PASSWORD");
    };

    const inputClasses =
        "w-full bg-[#0d0d0f] border border-white/15 rounded-xl pl-11 pr-4 py-3.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-400/20 transition-all font-medium [&:-webkit-autofill]:[-webkit-box-shadow:0_0_0_1000px_#0d0d0f_inset] [&:-webkit-autofill]:[-webkit-text-fill-color:#ffffff]";

    return (
        <div className="min-h-[100dvh] bg-[#040406] text-white font-sans flex items-center justify-center relative overflow-hidden py-8 sm:py-10">
            {/* Live Flowing Golden Silk Wave Background */}
            <GoldenWaveBackground />

            <div className="relative z-10 w-full max-w-5xl px-4 sm:px-6 grid md:grid-cols-2 gap-10 lg:gap-14 items-center">
                {/* Left Brand Showcase */}
                <motion.div
                    initial={{ x: -24, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    transition={{ duration: 0.5 }}
                    className="hidden md:block space-y-7"
                >
                    <div className="flex items-center gap-4">
                        <div className="relative">
                            <div className="absolute -inset-1 rounded-full bg-gradient-to-tr from-amber-500 to-yellow-300 opacity-35 blur-md" />
                            <img
                                src="/logo.jpg"
                                alt="TejasKP AI Software"
                                className="relative w-16 h-16 rounded-full border-2 border-amber-400/80 shadow-lg object-cover"
                            />
                        </div>
                        <div>
                            <h1 className="text-3xl font-black tracking-wider bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 bg-clip-text text-transparent">
                                TEJASKP AI
                            </h1>
                            <p className="text-amber-200/80 tracking-[0.25em] text-xs font-semibold uppercase mt-0.5">
                                Future Is Here
                            </p>
                        </div>
                    </div>

                    <p className="text-slate-300 leading-relaxed text-base font-light max-w-md border-l-2 border-amber-500/80 pl-4">
                        Access your dedicated learning and internship portal to track daily tasks, attendance, documents, and performance analytics seamlessly.
                    </p>
                </motion.div>

                {/* Right Sleek Glassmorphic Login Form Card */}
                <motion.div
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ duration: 0.45, delay: 0.1 }}
                    className="relative"
                >
                    {/* 3D Donald Duck walking left <-> right on top of the login card */}
                    <div className="relative z-20 -mb-3 px-4 pointer-events-none">
                        <DonaldDuckWalker />
                    </div>

                    {/* Subtle warm gold reflection glow under card */}
                    <div className="pointer-events-none absolute -bottom-6 left-8 right-8 h-10 bg-amber-500/20 blur-2xl rounded-full" />
                    <div className="relative bg-[#0c0c0f]/85 backdrop-blur-2xl border border-amber-400/35 rounded-3xl shadow-[0_0_50px_-12px_rgba(245,158,11,0.22),0_25px_70px_-15px_rgba(0,0,0,0.9)] overflow-hidden">
                        <div className="p-7 sm:p-9">
                            <motion.div
                                key={authStep}
                                initial={{ opacity: 0, y: 8 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.25 }}
                                className="space-y-6"
                            >
                                {/* Heading */}
                                <div className="text-center space-y-1.5">
                                    <h2 className="text-2xl sm:text-[26px] font-black text-white tracking-tight">
                                        {authStep === "SET_PASSWORD"
                                            ? "Setup Password"
                                            : authStep === "FORGOT_PASSWORD"
                                            ? "Reset Password"
                                            : "Interns Portal"}
                                    </h2>
                                    <p className="text-slate-400 text-xs sm:text-sm">
                                        {authStep === "SET_PASSWORD" ? (
                                            "Create a secure password for your account"
                                        ) : authStep === "FORGOT_PASSWORD" ? (
                                            "Enter your mobile number to reset password"
                                        ) : (
                                            <>
                                                Sign in with your{" "}
                                                <span className="text-amber-400 font-semibold">TEJASKP AI SOFTWARE</span>{" "}
                                                credentials
                                            </>
                                        )}
                                    </p>
                                </div>

                                <form
                                    className="space-y-4"
                                    autoComplete="off"
                                    onSubmit={authStep === "FORGOT_PASSWORD" ? handleForgotPassword : handleLogin}
                                >
                                    {(authStep === "LOGIN" || authStep === "FORGOT_PASSWORD") && (
                                        <div className="space-y-1.5">
                                            <label className="block text-[11px] font-bold text-amber-400 uppercase tracking-wider">
                                                Mobile Number
                                            </label>
                                            <div className="relative">
                                                <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                                                <input
                                                    type="text"
                                                    name="portal_identifier"
                                                    autoComplete="off"
                                                    readOnly={preventAutofill}
                                                    onFocus={() => setPreventAutofill(false)}
                                                    onClick={() => setPreventAutofill(false)}
                                                    value={mobile}
                                                    onChange={(e) => setMobile(e.target.value)}
                                                    className={inputClasses}
                                                    placeholder="Enter your mobile number"
                                                    required
                                                />
                                            </div>
                                        </div>
                                    )}

                                    {authStep === "LOGIN" && (
                                        <div className="space-y-1.5">
                                            <div className="flex items-center justify-between">
                                                <label className="block text-[11px] font-bold text-amber-400 uppercase tracking-wider">
                                                    Password
                                                </label>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setError("");
                                                        setAuthStep("FORGOT_PASSWORD");
                                                    }}
                                                    className="text-xs text-slate-400 hover:text-amber-300 transition-colors cursor-pointer"
                                                >
                                                    Forgot Password?
                                                </button>
                                            </div>
                                            <div className="relative">
                                                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                                                <input
                                                    type={showPassword ? "text" : "password"}
                                                    name="portal_secret"
                                                    autoComplete="new-password"
                                                    readOnly={preventAutofill}
                                                    onFocus={() => setPreventAutofill(false)}
                                                    onClick={() => setPreventAutofill(false)}
                                                    value={password}
                                                    onChange={(e) => setPassword(e.target.value)}
                                                    className={`${inputClasses} pr-11`}
                                                    placeholder="Enter your password"
                                                    required
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => setShowPassword((prev) => !prev)}
                                                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors cursor-pointer"
                                                    tabIndex={-1}
                                                    aria-label={showPassword ? "Hide password" : "Show password"}
                                                >
                                                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                                </button>
                                            </div>
                                        </div>
                                    )}

                                    {authStep === "SET_PASSWORD" && (
                                        <>
                                            <div className="space-y-1.5">
                                                <label className="block text-[11px] font-bold text-amber-400 uppercase tracking-wider">
                                                    New Password
                                                </label>
                                                <div className="relative">
                                                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                                                    <input
                                                        type="password"
                                                        value={newPassword}
                                                        onChange={(e) => setNewPassword(e.target.value)}
                                                        className={inputClasses}
                                                        placeholder="Enter new password"
                                                        required
                                                    />
                                                </div>
                                            </div>
                                            <div className="space-y-1.5">
                                                <label className="block text-[11px] font-bold text-amber-400 uppercase tracking-wider">
                                                    Confirm New Password
                                                </label>
                                                <div className="relative">
                                                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                                                    <input
                                                        type="password"
                                                        value={confirmPassword}
                                                        onChange={(e) => setConfirmPassword(e.target.value)}
                                                        className={inputClasses}
                                                        placeholder="Confirm new password"
                                                        required
                                                    />
                                                </div>
                                            </div>
                                        </>
                                    )}

                                    {error && (
                                        <motion.div
                                            initial={{ opacity: 0, y: -6 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            className="bg-rose-500/10 border border-rose-500/30 rounded-xl px-3.5 py-2.5 text-rose-400 text-xs text-center font-semibold"
                                        >
                                            {error}
                                        </motion.div>
                                    )}

                                    <button
                                        type="submit"
                                        disabled={isSubmitting}
                                        className="w-full mt-2 bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-extrabold py-3.5 rounded-xl transition-all active:scale-[0.99] shadow-lg shadow-amber-500/20 disabled:opacity-60 cursor-pointer flex items-center justify-center gap-2 text-sm"
                                    >
                                        <span>
                                            {isSubmitting
                                                ? "Signing in..."
                                                : authStep === "SET_PASSWORD"
                                                ? "Save & Set Password"
                                                : authStep === "FORGOT_PASSWORD"
                                                ? "Continue"
                                                : "Sign In to Portal"}
                                        </span>
                                        {!isSubmitting && <ArrowRight className="w-4 h-4" />}
                                    </button>

                                    {(authStep === "FORGOT_PASSWORD" || authStep === "SET_PASSWORD") && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setError("");
                                                setAuthStep("LOGIN");
                                            }}
                                            className="text-amber-400 hover:text-amber-300 hover:underline text-xs w-full text-center block pt-1 cursor-pointer font-semibold"
                                        >
                                            ← Back to Login
                                        </button>
                                    )}
                                </form>
                            </motion.div>
                        </div>
                    </div>
                </motion.div>
            </div>
        </div>
    );
}
