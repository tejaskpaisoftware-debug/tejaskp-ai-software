"use client";

let sharedAudioCtx: AudioContext | null = null;
let listenersAttached = false;

const MUTE_KEY = "tkp_notif_muted";

function getAudioContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sharedAudioCtx) {
        sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx.state === "suspended") {
        sharedAudioCtx.resume().catch(() => {});
    }
    return sharedAudioCtx;
}

/**
 * Attaches one-time user-gesture unlock listeners so future background polling
 * notifications can play sound cleanly in Chrome/Edge/Safari.
 */
export function initNotificationAudioUnlock() {
    if (typeof window === "undefined" || listenersAttached) return;
    listenersAttached = true;

    const unlock = () => {
        const ctx = getAudioContext();
        if (ctx && ctx.state === "suspended") {
            ctx.resume().catch(() => {});
        }
    };

    window.addEventListener("pointerdown", unlock, { passive: true });
    window.addEventListener("keydown", unlock, { passive: true });
}

export function isNotificationSoundMuted(): boolean {
    if (typeof window === "undefined") return false;
    return localStorage.getItem(MUTE_KEY) === "true";
}

export function setNotificationSoundMuted(muted: boolean) {
    if (typeof window === "undefined") return;
    localStorage.setItem(MUTE_KEY, muted ? "true" : "false");
}

/**
 * Plays a crisp, pleasant Two-Tone Chime (C5 -> G5) using Web Audio API.
 */
export function playNotificationChime(force = false): boolean {
    if (!force && isNotificationSoundMuted()) return false;
    const ctx = getAudioContext();
    if (!ctx) return false;

    try {
        const playNote = (freq: number, offset: number, duration: number, peak: number) => {
            const now = ctx.currentTime + offset;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = "sine";
            osc.frequency.setValueAtTime(freq, now);
            gain.gain.setValueAtTime(0.0001, now);
            gain.gain.exponentialRampToValueAtTime(peak, now + 0.015);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now);
            osc.stop(now + duration + 0.02);
        };

        playNote(523.25, 0, 0.28, 0.22); // C5
        playNote(783.99, 0.11, 0.42, 0.2); // G5
        return true;
    } catch {
        return false;
    }
}
