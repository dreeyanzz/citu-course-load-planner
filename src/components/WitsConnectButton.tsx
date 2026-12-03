"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Download, Loader2, LogOut, Radio, X } from "lucide-react";
import { useCourseLoad } from "@/components/CourseLoadProvider";
import { transitions } from "@/lib/transitions";

const EXTENSION_DOWNLOAD_URL =
  process.env.NEXT_PUBLIC_EXTENSION_DOWNLOAD_URL ||
  "https://wildcat-one-student-portal.vercel.app/wildcat-one-chrome-edge.zip";

export default function WitsConnectButton() {
  const load = useCourseLoad();
  const shouldReduceMotion = useReducedMotion();
  const [open, setOpen] = useState(false);
  const [userId, setUserId] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [recheckNotice, setRecheckNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !submitting) {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, submitting]);

  if (!load) return null;

  const {
    isExtensionAvailable,
    recheckExtension,
    witsSession,
    connectWits,
    disconnectWits,
  } = load;

  const handleOpen = () => {
    setError(null);
    setRecheckNotice(null);
    recheckExtension();
    setOpen(true);
  };

  const handleRecheck = () => {
    if (!recheckExtension()) {
      setRecheckNotice("Not detected yet—refresh after installing.");
    } else {
      setRecheckNotice(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId.trim() || !password) return;
    setSubmitting(true);
    setError(null);
    try {
      await connectWits(userId.trim(), password);
      setOpen(false);
      setPassword("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not connect to CIT-U WITS."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (witsSession) {
    return (
      <div className="flex items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-maroon-border bg-maroon-tint px-2.5 py-1 font-mono text-[11px] font-medium text-maroon">
          <span className="h-1.5 w-1.5 rounded-full bg-maroon" />
          <span className="hidden sm:inline">WITS ·</span>{" "}
          {witsSession.periodLabel}
        </span>
        <button
          type="button"
          onClick={disconnectWits}
          title="Disconnect CIT-U WITS"
          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-border bg-surface px-2.5 py-1 text-xs font-medium text-muted transition-colors hover:border-border-strong hover:text-foreground"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Disconnect</span>
        </button>
      </div>
    );
  }

  const modalContent = (
    <AnimatePresence>
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="wits-connect-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={transitions.smooth}
            onClick={() => !submitting && setOpen(false)}
            className="fixed inset-0 bg-foreground/30 backdrop-blur-[2px]"
          />

          <motion.div
            initial={
              shouldReduceMotion
                ? { opacity: 1 }
                : { opacity: 0, scale: 0.97, y: 8 }
            }
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={
              shouldReduceMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.97, y: 6 }
            }
            transition={transitions.spring}
            className="relative z-10 w-full max-w-xs rounded-xl border border-border bg-surface p-5 shadow-lg"
          >
            <div className="flex items-center justify-between gap-2">
              <h3
                id="wits-connect-title"
                className="text-sm font-semibold text-foreground"
              >
                {isExtensionAvailable
                  ? "Sign in to CIT-U WITS"
                  : "Wildcat One Extension Required"}
              </h3>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close modal"
                className="cursor-pointer rounded-md p-1 text-subtle hover:bg-surface-subtle hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {isExtensionAvailable ? (
              <form onSubmit={handleSubmit} className="mt-4 space-y-3">
                <input
                  id="wits-id"
                  type="text"
                  required
                  value={userId}
                  onChange={(e) => setUserId(e.target.value)}
                  placeholder="Student ID (e.g. 24-4339-705)"
                  aria-label="Student ID Number"
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-subtle focus:border-maroon focus:bg-surface focus:outline-none"
                />

                <input
                  id="wits-pw"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  aria-label="WITS Password"
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-subtle focus:border-maroon focus:bg-surface focus:outline-none"
                />

                {error && (
                  <p className="text-xs text-maroon">{error}</p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-maroon px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-maroon-hover disabled:opacity-60"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>{submitting ? "Signing in..." : "Sign in"}</span>
                </button>
              </form>
            ) : (
              <div className="mt-3 space-y-3">
                <p className="text-xs leading-relaxed text-muted">
                  Install and load the Wildcat One browser extension to pull
                  live CIT-U course offerings, then refresh this page.
                </p>

                {recheckNotice && (
                  <p className="text-xs text-muted">{recheckNotice}</p>
                )}

                <a
                  href={EXTENSION_DOWNLOAD_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-maroon px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-maroon-hover"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download Extension</span>
                </a>

                <button
                  type="button"
                  onClick={handleRecheck}
                  className="w-full cursor-pointer py-1 text-center text-xs text-muted hover:text-foreground"
                >
                  Already installed? Re-check
                </button>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-maroon-border hover:bg-maroon-tint hover:text-maroon"
      >
        <Radio className="h-3.5 w-3.5 text-maroon" />
        <span>Connect CIT-U WITS</span>
      </button>

      {typeof document !== "undefined" &&
        createPortal(modalContent, document.body)}
    </>
  );
}
