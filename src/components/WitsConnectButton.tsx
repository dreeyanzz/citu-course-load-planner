"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Download,
  ExternalLink,
  Loader2,
  LogOut,
  Puzzle,
  Radio,
  RefreshCw,
  X,
} from "lucide-react";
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
    const found = recheckExtension();
    if (!found) {
      setRecheckNotice(
        "Extension not detected yet. After installing, refresh this page."
      );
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
          <span className="hidden sm:inline">WITS Live ·</span>{" "}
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
            className="fixed inset-0 bg-foreground/35 backdrop-blur-[2px]"
          />

          <motion.div
            initial={
              shouldReduceMotion
                ? { opacity: 1 }
                : { opacity: 0, scale: 0.96, y: 12 }
            }
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={
              shouldReduceMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.97, y: 8 }
            }
            transition={transitions.spring}
            className="relative z-10 w-full max-w-sm overflow-hidden rounded-2xl border border-border bg-surface shadow-xl"
          >
            <div className="h-1 w-full bg-maroon" />

            {isExtensionAvailable ? (
              <div className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-maroon">
                      Live CIT-U Offerings
                    </p>
                    <h3
                      id="wits-connect-title"
                      className="mt-0.5 text-base font-semibold tracking-tight text-foreground"
                    >
                      Connect CIT-U WITS Account
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    aria-label="Close WITS connect modal"
                    className="cursor-pointer rounded-md p-1 text-subtle hover:bg-surface-subtle hover:text-foreground"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <p className="mt-2 text-xs leading-relaxed text-muted">
                  Companion extension detected. Sign in with your CIT-U WITS
                  Student ID to pull live sections, rooms, and open slots
                  directly from CIT-U. Your credentials are never stored.
                </p>

                <form onSubmit={handleSubmit} className="mt-4 space-y-3">
                  <div>
                    <label
                      htmlFor="wits-id"
                      className="block font-mono text-[11px] font-medium text-muted"
                    >
                      Student ID Number
                    </label>
                    <input
                      id="wits-id"
                      type="text"
                      required
                      value={userId}
                      onChange={(e) => setUserId(e.target.value)}
                      placeholder="e.g. 24-4339-705"
                      className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-subtle focus:border-maroon focus:bg-surface focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="wits-pw"
                      className="block font-mono text-[11px] font-medium text-muted"
                    >
                      WITS Password
                    </label>
                    <input
                      id="wits-pw"
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-subtle focus:border-maroon focus:bg-surface focus:outline-none"
                    />
                  </div>

                  {error && (
                    <p className="rounded-lg border border-maroon-border bg-maroon-tint px-3 py-2 text-xs text-maroon">
                      {error}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-maroon px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-maroon-hover disabled:opacity-60"
                  >
                    {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                    <span>
                      {submitting
                        ? "Connecting to WITS..."
                        : "Load Live Offerings"}
                    </span>
                  </button>
                </form>
              </div>
            ) : (
              <div className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-maroon-border bg-maroon-tint text-maroon">
                      <Puzzle className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-maroon">
                        Companion Extension Required
                      </p>
                      <h3
                        id="wits-connect-title"
                        className="text-base font-semibold tracking-tight text-foreground"
                      >
                        Install Wildcat One Extension
                      </h3>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    aria-label="Close extension prompt"
                    className="cursor-pointer rounded-md p-1 text-subtle hover:bg-surface-subtle hover:text-foreground"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <p className="mt-3 text-xs leading-relaxed text-muted">
                  To fetch live course offerings, sections, and open slots
                  directly from CIT-U WITS in your browser, install the Wildcat
                  One companion extension first.
                </p>

                <ol className="mt-3.5 space-y-2 rounded-lg border border-border bg-background p-3 text-xs text-muted">
                  <li className="flex gap-2">
                    <span className="font-mono font-semibold text-maroon">
                      01.
                    </span>
                    <span>Download and extract the Wildcat One extension.</span>
                  </li>
                  <li className="flex gap-2">
                    <span className="font-mono font-semibold text-maroon">
                      02.
                    </span>
                    <span>
                      Open <code className="font-mono text-[11px] text-foreground">chrome://extensions</code>, enable Developer Mode, and click <strong className="font-medium text-foreground">Load unpacked</strong>.
                    </span>
                  </li>
                  <li className="flex gap-2">
                    <span className="font-mono font-semibold text-maroon">
                      03.
                    </span>
                    <span>Refresh this page to sign in to CIT-U WITS.</span>
                  </li>
                </ol>

                {recheckNotice && (
                  <p className="mt-3 rounded-lg border border-border bg-surface-subtle px-3 py-2 text-[11px] text-muted">
                    {recheckNotice}
                  </p>
                )}

                <div className="mt-4 flex flex-col gap-2">
                  <a
                    href={EXTENSION_DOWNLOAD_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex w-full items-center justify-center gap-2 rounded-lg bg-maroon px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-maroon-hover"
                  >
                    <Download className="h-4 w-4" />
                    <span>Download Companion Extension</span>
                    <ExternalLink className="h-3.5 w-3.5 opacity-80" />
                  </a>

                  <button
                    type="button"
                    onClick={handleRecheck}
                    className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-border bg-surface px-4 py-2 text-xs font-medium text-muted transition-colors hover:border-border-strong hover:text-foreground"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>I already installed it — Re-check</span>
                  </button>
                </div>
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
