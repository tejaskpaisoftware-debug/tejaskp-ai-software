"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import "../stars.css";

export default function LoginPage() {
    const [mobile, setMobile] = useState("");
    const [password, setPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    // Auth State: 'LOGIN' | 'SET_PASSWORD' | 'FORGOT_PASSWORD'
    const [authStep, setAuthStep] = useState<"LOGIN" | "SET_PASSWORD" | "FORGOT_PASSWORD">("LOGIN");
    const [error, setError] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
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
            setError("Please enter a valid mobile number or username.");
            return;
        }
        setError("");
        setAuthStep("SET_PASSWORD");
    };

    return (
        <div className="min-h-screen bg-[#050505] text-gold-100 font-sans flex items-center justify-center relative overflow-hidden">
            <div className="absolute inset-0 z-0">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_#1a1a1a_0%,_#000000_100%)] opacity-80" />
                <div className="stars-small" />
                <div className="stars-medium" />
                <div className="stars-large" />
            </div>

            <div className="relative z-10 w-full max-w-5xl px-4 grid md:grid-cols-2 gap-8 items-center">
                <motion.div
                    initial={{ x: -30, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    transition={{ duration: 0.5 }}
                    className="hidden md:block space-y-6"
                >
                    <div className="flex items-center gap-4">
                        <img
                            src="/logo.jpg"
                            alt="TejasKP AI Software"
                            className="w-16 h-16 rounded-full border-2 border-yellow-500 shadow-[0_0_20px_rgba(255,215,0,0.3)]"
                        />
                        <div>
                            <h1 className="text-3xl font-bold text-[#FFD700] tracking-wider drop-shadow-md">TEJASKP AI</h1>
                            <p className="!text-yellow-200 tracking-[0.2em] text-sm font-medium">FUTURE IS HERE</p>
                        </div>
                    </div>
                    <p className="text-gray-200 leading-relaxed text-lg font-light">
                        Access your secure portal to manage data, view analytics, and experience the power of next-gen AI software.
                    </p>
                    <div className="flex gap-4 pt-4">
                        <div className="bg-[#1a1a1a] border border-yellow-500/30 p-4 rounded-xl backdrop-blur-sm">
                            <div className="text-2xl font-bold text-[#FFD700]">99.9%</div>
                            <div className="text-xs text-white uppercase tracking-wider font-semibold">Uptime</div>
                        </div>
                        <div className="bg-[#1a1a1a] border border-yellow-500/30 p-4 rounded-xl backdrop-blur-sm">
                            <div className="text-2xl font-bold text-[#FFD700]">SECURE</div>
                            <div className="text-xs text-white uppercase tracking-wider font-semibold">Encryption</div>
                        </div>
                    </div>
                </motion.div>

                <motion.div
                    initial={{ x: 30, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    transition={{ duration: 0.5, delay: 0.1 }}
                >
                    <div className="bg-[#121212]/80 backdrop-blur-xl border border-yellow-500/30 rounded-2xl shadow-[0_0_50px_rgba(0,0,0,0.5)] overflow-hidden">
                        {/* Single Header Badge: INTERNS */}
                        <div className="border-b border-yellow-500/20">
                            <div className="w-full py-3.5 text-center text-xs font-bold tracking-[0.2em] uppercase text-black bg-[#FFD700] relative">
                                INTERNS
                                <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/80" />
                            </div>
                        </div>

                        <div className="p-8">
                            <motion.div
                                key={authStep}
                                initial={{ opacity: 0, y: 8 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.25 }}
                                className="space-y-6"
                            >
                                <div className="text-center mb-6">
                                    <h2 className="text-2xl font-bold text-white mb-1">
                                        {authStep === "SET_PASSWORD"
                                            ? "Setup Password"
                                            : authStep === "FORGOT_PASSWORD"
                                            ? "Reset Password"
                                            : "Interns Portal"}
                                    </h2>
                                    <p className="!text-white text-sm">
                                        {authStep === "SET_PASSWORD"
                                            ? "Create a secure password for your account"
                                            : authStep === "FORGOT_PASSWORD"
                                            ? "Enter your mobile number or username to reset password"
                                            : "Please sign in with your TEJASKP AI SOFTWARE credentials"}
                                    </p>
                                </div>

                                <form
                                    className="space-y-4"
                                    onSubmit={authStep === "FORGOT_PASSWORD" ? handleForgotPassword : handleLogin}
                                >
                                    {(authStep === "LOGIN" || authStep === "FORGOT_PASSWORD") && (
                                        <div className="space-y-2">
                                            <label className="text-xs font-bold !text-yellow-500 uppercase tracking-wider">
                                                Mobile or Username
                                            </label>
                                            <input
                                                type="text"
                                                value={mobile}
                                                onChange={(e) => setMobile(e.target.value)}
                                                className="w-full bg-[#1a1a1a] border border-yellow-600/50 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-yellow-500 focus:ring-1 focus:ring-yellow-500 transition-all font-medium"
                                                placeholder="Enter mobile or username"
                                                required
                                            />
                                        </div>
                                    )}

                                    {authStep === "LOGIN" && (
                                        <div className="space-y-2">
                                            <label className="text-xs font-bold !text-yellow-500 uppercase tracking-wider">
                                                Password
                                            </label>
                                            <input
                                                type="password"
                                                value={password}
                                                onChange={(e) => setPassword(e.target.value)}
                                                className="w-full bg-[#1a1a1a] border border-yellow-600/50 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-yellow-500 focus:ring-1 focus:ring-yellow-500 transition-all font-medium"
                                                placeholder="Enter your password"
                                                required
                                            />
                                        </div>
                                    )}

                                    {authStep === "SET_PASSWORD" && (
                                        <>
                                            <div className="space-y-2">
                                                <label className="text-xs font-bold !text-yellow-500 uppercase tracking-wider">
                                                    New Password
                                                </label>
                                                <input
                                                    type="password"
                                                    value={newPassword}
                                                    onChange={(e) => setNewPassword(e.target.value)}
                                                    className="w-full bg-[#1a1a1a] border border-yellow-600/50 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-yellow-500 focus:ring-1 focus:ring-yellow-500 transition-all font-medium"
                                                    placeholder="Enter new password"
                                                    required
                                                />
                                            </div>
                                            <div className="space-y-2">
                                                <label className="text-xs font-bold !text-yellow-500 uppercase tracking-wider">
                                                    Confirm New Password
                                                </label>
                                                <input
                                                    type="password"
                                                    value={confirmPassword}
                                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                                    className="w-full bg-[#1a1a1a] border border-yellow-600/50 rounded-lg px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-yellow-500 focus:ring-1 focus:ring-yellow-500 transition-all font-medium"
                                                    placeholder="Confirm new password"
                                                    required
                                                />
                                            </div>
                                        </>
                                    )}

                                    {error && (
                                        <motion.div
                                            initial={{ opacity: 0, y: -8 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            className="text-red-500 text-sm text-center font-medium"
                                        >
                                            {error}
                                        </motion.div>
                                    )}

                                    <button
                                        type="submit"
                                        disabled={isSubmitting}
                                        className="w-full bg-[#FFD700] text-black font-bold py-3 rounded-lg hover:bg-[#e6c200] transition-all active:scale-95 shadow-lg shadow-yellow-500/30 disabled:opacity-60 cursor-pointer"
                                    >
                                        {isSubmitting
                                            ? "Signing in..."
                                            : authStep === "SET_PASSWORD"
                                            ? "Set Password"
                                            : authStep === "FORGOT_PASSWORD"
                                            ? "Continue"
                                            : "Login"}
                                    </button>

                                    {authStep === "LOGIN" && (
                                        <div className="flex justify-between text-sm pt-1">
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setError("");
                                                    setAuthStep("FORGOT_PASSWORD");
                                                }}
                                                className="text-yellow-400 hover:underline cursor-pointer"
                                            >
                                                Forgot Password?
                                            </button>
                                        </div>
                                    )}

                                    {(authStep === "FORGOT_PASSWORD" || authStep === "SET_PASSWORD") && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setError("");
                                                setAuthStep("LOGIN");
                                            }}
                                            className="text-yellow-400 hover:underline text-sm w-full text-center cursor-pointer"
                                        >
                                            Back to Login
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
