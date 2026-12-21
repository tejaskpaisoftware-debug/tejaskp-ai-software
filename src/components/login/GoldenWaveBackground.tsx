"use client";

import { useEffect, useRef } from "react";

interface Particle {
    x: number;
    y: number;
    r: number;
    vx: number;
    vy: number;
    alpha: number;
    pulse: number;
}

/**
 * 60fps flowing golden silk ribbon waves + subtle ember particles + corner dot matrix
 * matching the signature obsidian-and-gold TejasKP AI aesthetic.
 */
export default function GoldenWaveBackground() {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        let animId = 0;
        let width = 0;
        let height = 0;
        let dpr = 1;
        let particles: Particle[] = [];

        const prefersReducedMotion =
            typeof window !== "undefined" &&
            window.matchMedia("(prefers-reduced-motion: reduce)").matches;

        const initParticles = (w: number, h: number) => {
            const count = Math.min(55, Math.max(22, Math.floor((w * h) / 28000)));
            particles = Array.from({ length: count }, () => ({
                x: Math.random() * w,
                y: Math.random() * h,
                r: 0.7 + Math.random() * 1.8,
                vx: 0.12 + Math.random() * 0.25,
                vy: -0.08 + (Math.random() - 0.5) * 0.16,
                alpha: 0.2 + Math.random() * 0.65,
                pulse: Math.random() * Math.PI * 2,
            }));
        };

        const resize = () => {
            dpr = Math.min(window.devicePixelRatio || 1, 2);
            width = window.innerWidth;
            height = window.innerHeight;
            canvas.width = Math.floor(width * dpr);
            canvas.height = Math.floor(height * dpr);
            canvas.style.width = `${width}px`;
            canvas.style.height = `${height}px`;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            initParticles(width, height);
        };

        resize();
        window.addEventListener("resize", resize);

        const drawDotMatrix = (originX: number, originY: number, cols: number, rows: number, flipX: boolean, flipY: boolean) => {
            const spacing = 16;
            for (let ix = 0; ix < cols; ix++) {
                for (let iy = 0; iy < rows; iy++) {
                    const fade = (1 - ix / cols) * (1 - iy / rows);
                    if (fade <= 0.05) continue;
                    const px = originX + (flipX ? -ix * spacing : ix * spacing);
                    const py = originY + (flipY ? -iy * spacing : iy * spacing);
                    ctx.fillStyle = `rgba(245, 158, 11, ${(fade * 0.22).toFixed(3)})`;
                    ctx.fillRect(px, py, 2, 2);
                }
            }
        };

        const drawSilkRibbon = (
            t: number,
            baseYRatio: number,
            slope: number,
            amp1: number,
            amp2: number,
            strands: number,
            spread: number,
            intensity: number,
            direction: 1 | -1
        ) => {
            const steps = 64;
            for (let s = 0; s < strands; s++) {
                const strandRatio = s / Math.max(1, strands - 1); // 0..1
                const isCore = Math.abs(strandRatio - 0.5) < 0.12;
                const offset = (strandRatio - 0.5) * spread;

                ctx.beginPath();
                for (let i = 0; i <= steps; i++) {
                    const p = i / steps;
                    const x = p * width;
                    const base = height * baseYRatio + (p - 0.5) * height * slope;
                    const waveA = Math.sin(p * 4.2 + t * 0.9 * direction + strandRatio * 1.4) * amp1;
                    const waveB = Math.cos(p * 2.4 - t * 0.55 * direction + strandRatio * 2.1) * amp2;
                    const twist = Math.sin(p * 3.1 + t * 0.45 * direction) * offset;
                    const y = base + waveA + waveB + twist;

                    if (i === 0) ctx.moveTo(x, y);
                    else ctx.lineTo(x, y);
                }

                const grad = ctx.createLinearGradient(0, 0, width, 0);
                if (isCore) {
                    grad.addColorStop(0, `rgba(254, 240, 138, ${(0.08 * intensity).toFixed(3)})`);
                    grad.addColorStop(0.28, `rgba(251, 191, 36, ${(0.75 * intensity).toFixed(3)})`);
                    grad.addColorStop(0.55, `rgba(255, 251, 235, ${(0.88 * intensity).toFixed(3)})`);
                    grad.addColorStop(0.82, `rgba(245, 158, 11, ${(0.65 * intensity).toFixed(3)})`);
                    grad.addColorStop(1, `rgba(217, 119, 6, ${(0.08 * intensity).toFixed(3)})`);
                    ctx.lineWidth = 1.8;
                } else {
                    const alpha = (0.04 + (1 - Math.abs(strandRatio - 0.5) * 2) * 0.14) * intensity;
                    grad.addColorStop(0, `rgba(217, 119, 6, 0)`);
                    grad.addColorStop(0.3, `rgba(245, 158, 11, ${alpha.toFixed(3)})`);
                    grad.addColorStop(0.7, `rgba(251, 191, 36, ${alpha.toFixed(3)})`);
                    grad.addColorStop(1, `rgba(217, 119, 6, 0)`);
                    ctx.lineWidth = 0.9;
                }

                ctx.strokeStyle = grad;
                ctx.stroke();
            }
        };

        let start = performance.now();

        const render = (now: number) => {
            const elapsed = prefersReducedMotion ? 0 : (now - start) * 0.001;

            // Deep obsidian base
            ctx.fillStyle = "#040406";
            ctx.fillRect(0, 0, width, height);

            // Warm ambient radial glows
            const topGlow = ctx.createRadialGradient(width * 0.12, height * 0.1, 0, width * 0.12, height * 0.1, width * 0.5);
            topGlow.addColorStop(0, "rgba(245, 158, 11, 0.12)");
            topGlow.addColorStop(1, "rgba(4, 4, 6, 0)");
            ctx.fillStyle = topGlow;
            ctx.fillRect(0, 0, width, height);

            const bottomGlow = ctx.createRadialGradient(width * 0.85, height * 0.92, 0, width * 0.85, height * 0.92, width * 0.55);
            bottomGlow.addColorStop(0, "rgba(234, 179, 8, 0.14)");
            bottomGlow.addColorStop(1, "rgba(4, 4, 6, 0)");
            ctx.fillStyle = bottomGlow;
            ctx.fillRect(0, 0, width, height);

            // Corner dotted grids
            drawDotMatrix(18, 18, 14, 9, false, false);
            drawDotMatrix(width - 18, height - 18, 14, 9, true, true);

            // Flowing golden silk waves (top-left sweeping right & bottom-right sweeping left)
            ctx.save();
            ctx.globalCompositeOperation = "lighter";

            // Top wave ribbon
            drawSilkRibbon(elapsed, 0.11, -0.18, 34, 18, 15, 42, 0.85, 1);

            // Bottom sweeping golden wave
            drawSilkRibbon(elapsed + 1.6, 0.88, -0.12, 42, 22, 18, 54, 1.0, -1);

            // Subtle mid ambient strand connecting left-to-right
            drawSilkRibbon(elapsed + 3.1, 0.54, -0.22, 26, 14, 6, 20, 0.28, 1);

            // Floating golden embers
            for (const p of particles) {
                if (!prefersReducedMotion) {
                    p.x += p.vx;
                    p.y += p.vy;
                    p.pulse += 0.025;
                    if (p.x > width + 10) p.x = -10;
                    if (p.y < -10) p.y = height + 10;
                    if (p.y > height + 10) p.y = -10;
                }
                const a = p.alpha * (0.65 + 0.35 * Math.sin(p.pulse));
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(253, 224, 71, ${a.toFixed(3)})`;
                ctx.fill();
            }

            ctx.restore();

            if (!prefersReducedMotion) {
                animId = requestAnimationFrame(render);
            }
        };

        animId = requestAnimationFrame(render);

        return () => {
            cancelAnimationFrame(animId);
            window.removeEventListener("resize", resize);
        };
    }, []);

    return (
        <canvas
            ref={canvasRef}
            aria-hidden="true"
            className="fixed inset-0 w-full h-full z-0 pointer-events-none"
        />
    );
}
