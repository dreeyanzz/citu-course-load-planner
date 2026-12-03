"use client";

import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  AlertTriangle,
  ArrowRight,
  Printer,
  RotateCcw,
  Trash2,
  X,
} from "lucide-react";
import { useCourseLoad } from "@/components/CourseLoadProvider";
import { transitions } from "@/lib/transitions";

const MAX_REGULAR_UNITS = 24;

function getLoadStatus(units: number): {
  label: string;
  isOverload: boolean;
} {
  if (units === 0) return { label: "Empty Slip", isOverload: false };
  if (units < 12) return { label: "Underload", isOverload: false };
  if (units <= MAX_REGULAR_UNITS) {
    return { label: "Regular Load", isOverload: false };
  }
  return { label: "Overload", isOverload: true };
}

export default function EnrollmentCheckout() {
  const load = useCourseLoad();
  const shouldReduceMotion = useReducedMotion();

  if (!load) return null;

  const {
    enrolledCourses,
    enrolledCount,
    enrolledUnits,
    enrolledLecUnits,
    enrolledLabUnits,
    conflicts,
    checkoutReceipt,
    confirmEnrollment,
    closeReceipt,
    dropCourseByCode,
    clearAllEnrolled,
  } = load;

  const status = getLoadStatus(enrolledUnits);
  const progressRatio = Math.min(enrolledUnits / MAX_REGULAR_UNITS, 1);
  const hasConflicts = conflicts.length > 0;

  return (
    <>
      <aside
        aria-label="Enrollment checkout slip"
        className="rounded-lg border border-border bg-surface p-5 lg:sticky lg:top-20"
      >
        {/* Slip Header */}
        <div className="flex items-start justify-between gap-3 border-b border-border pb-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-subtle">
              Study Load Slip
            </p>
            <h2 className="mt-0.5 text-base font-semibold tracking-tight text-foreground">
              Enrollment Checkout
            </h2>
          </div>

          <span
            className={[
              "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors",
              enrolledUnits > 0
                ? "border-maroon-border bg-maroon-tint text-maroon"
                : "border-border bg-surface-subtle text-muted",
            ].join(" ")}
          >
            {status.label}
          </span>
        </div>

        {/* Unit Cap Progress */}
        <div className="mt-4">
          <div className="flex items-baseline justify-between gap-2">
            <div className="flex items-baseline gap-1.5">
              <motion.span
                key={enrolledUnits}
                initial={shouldReduceMotion ? false : { opacity: 0.4, y: -2 }}
                animate={{ opacity: 1, y: 0 }}
                transition={transitions.springSnappy}
                className="font-mono text-2xl font-semibold tabular-nums tracking-tight text-foreground"
              >
                {enrolledUnits}
              </motion.span>
              <span className="font-mono text-xs tabular-nums text-subtle">
                / {MAX_REGULAR_UNITS} max units
              </span>
            </div>
            <span className="font-mono text-[11px] tabular-nums text-muted">
              {enrolledLecUnits} lecture · {enrolledLabUnits} laboratory
            </span>
          </div>

          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-surface-subtle">
            <motion.div
              initial={false}
              animate={{ scaleX: progressRatio }}
              transition={
                shouldReduceMotion ? { duration: 0 } : transitions.spring
              }
              className="h-full w-full origin-left rounded-full bg-maroon"
            />
          </div>
        </div>

        {/* Schedule Conflict Warning */}
        <AnimatePresence>
          {hasConflicts && (
            <motion.div
              initial={
                shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: -4 }
              }
              animate={{ opacity: 1, y: 0 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
              transition={transitions.smooth}
              className="mt-4 rounded-lg border border-maroon-border bg-maroon-tint p-3 text-xs text-maroon"
            >
              <div className="flex items-center gap-1.5 font-semibold">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                <span>Schedule Conflict Detected</span>
              </div>
              <ul className="mt-1.5 space-y-1 font-mono text-[11px]">
                {conflicts.map((c) => (
                  <li key={`${c.courseA}-${c.courseB}-${c.day}`}>
                    {c.courseA} &amp; {c.courseB} overlap ({c.day})
                  </li>
                ))}
              </ul>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Line Items */}
        <div className="mt-4 border-t border-border/80 pt-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-subtle">
              Selected Courses ({enrolledCount})
            </span>
            {enrolledCount > 0 && (
              <button
                type="button"
                onClick={clearAllEnrolled}
                className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium text-muted transition-colors hover:text-maroon"
              >
                <RotateCcw className="h-3 w-3" />
                Clear all
              </button>
            )}
          </div>

          {enrolledCount === 0 ? (
            <div className="rounded-lg border border-dashed border-border bg-background/70 px-4 py-6 text-center">
              <p className="text-xs font-medium text-muted">
                No courses in your study load yet.
              </p>
              <p className="mt-1 text-[11px] text-subtle">
                Click <span className="font-medium text-foreground">Enroll Now</span> on any course card to add it to your checkout slip.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-border/70">
              <AnimatePresence initial={false}>
                {enrolledCourses.map((course) => (
                  <motion.li
                    key={course.code}
                    layout={!shouldReduceMotion}
                    initial={
                      shouldReduceMotion
                        ? { opacity: 1 }
                        : { opacity: 0, y: 6 }
                    }
                    animate={{ opacity: 1, y: 0 }}
                    exit={
                      shouldReduceMotion
                        ? { opacity: 0 }
                        : { opacity: 0, x: -8 }
                    }
                    transition={transitions.springSnappy}
                    className="flex items-start justify-between gap-2.5 py-2.5 first:pt-1 last:pb-1"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-xs font-semibold text-foreground">
                          {course.code}
                        </span>
                        {course.section && (
                          <span className="font-mono text-[10px] text-subtle">
                            {course.section}
                          </span>
                        )}
                      </div>
                      <p className="truncate text-xs text-muted">
                        {course.title}
                      </p>
                      {course.schedule && (
                        <p className="mt-0.5 text-[10px] text-subtle">
                          {course.schedule}
                        </p>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <span className="font-mono text-xs font-medium tabular-nums text-foreground">
                        {course.units} {course.units === 1 ? "unit" : "units"}
                      </span>
                      <button
                        type="button"
                        onClick={() => dropCourseByCode(course.code)}
                        aria-label={`Drop ${course.code}`}
                        className="cursor-pointer rounded p-1 text-subtle transition-colors hover:bg-maroon-tint hover:text-maroon"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          )}
        </div>

        {/* Checkout CTA */}
        <div className="mt-5 border-t border-border pt-4">
          <div className="mb-3 flex items-center justify-between text-xs">
            <span className="text-muted">Total Study Load</span>
            <span className="font-mono font-semibold tabular-nums text-foreground">
              {enrolledUnits} {enrolledUnits === 1 ? "Unit" : "Units"}
            </span>
          </div>

          <motion.button
            type="button"
            disabled={enrolledCount === 0 || hasConflicts}
            onClick={confirmEnrollment}
            whileTap={
              shouldReduceMotion || enrolledCount === 0 || hasConflicts
                ? undefined
                : { scale: 0.985 }
            }
            transition={transitions.springSnappy}
            className={[
              "flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors",
              enrolledCount === 0 || hasConflicts
                ? "cursor-not-allowed border border-border bg-surface-subtle text-subtle"
                : "cursor-pointer bg-maroon text-white hover:bg-maroon-hover",
            ].join(" ")}
          >
            <span>
              {hasConflicts
                ? "Resolve Schedule Conflict"
                : "Confirm Study Load"}
            </span>
            {!hasConflicts && <ArrowRight className="h-4 w-4" />}
          </motion.button>

          <p className="mt-2.5 text-center text-[11px] text-subtle">
            Instant study load slip · No login required
          </p>
        </div>
      </aside>

      {/* Checkout Confirmation Slip Modal */}
      <AnimatePresence>
        {checkoutReceipt && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="receipt-title"
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={transitions.smooth}
              onClick={closeReceipt}
              className="fixed inset-0 bg-foreground/35 backdrop-blur-[2px]"
            />

            <motion.div
              initial={
                shouldReduceMotion
                  ? { opacity: 1 }
                  : { opacity: 0, scale: 0.96, y: 14 }
              }
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={
                shouldReduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.97, y: 10 }
              }
              transition={transitions.spring}
              className="relative z-10 w-full max-w-lg overflow-hidden rounded-2xl border border-border bg-surface shadow-xl"
            >
              {/* Top maroon hairline */}
              <div className="h-1 w-full bg-maroon" />

              <div className="p-6">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <Image
                      src="/cit-seal.png"
                      alt="CIT-U Seal"
                      width={34}
                      height={34}
                      className="h-8 w-8 shrink-0"
                    />
                    <div>
                      <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-maroon">
                        Study Load Confirmed
                      </p>
                      <h3
                        id="receipt-title"
                        className="text-lg font-semibold tracking-tight text-foreground"
                      >
                        CIT-U Unofficial Study Load Slip
                      </h3>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={closeReceipt}
                    aria-label="Close confirmation slip"
                    className="cursor-pointer rounded-md p-1 text-subtle transition-colors hover:bg-surface-subtle hover:text-foreground"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {/* Reference Meta */}
                <div className="mt-4 grid grid-cols-2 gap-3 rounded-lg border border-border bg-background p-3 text-xs">
                  <div>
                    <span className="font-mono text-[10px] uppercase text-subtle">
                      Reference No.
                    </span>
                    <p className="mt-0.5 font-mono font-semibold text-foreground">
                      {checkoutReceipt.referenceNo}
                    </p>
                  </div>
                  <div>
                    <span className="font-mono text-[10px] uppercase text-subtle">
                      Confirmed At
                    </span>
                    <p className="mt-0.5 font-medium text-foreground">
                      {checkoutReceipt.confirmedAt}
                    </p>
                  </div>
                </div>

                {/* Itemized Courses */}
                <div className="mt-4 max-h-60 overflow-y-auto rounded-lg border border-border">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-border bg-surface-subtle font-mono text-[10px] uppercase text-subtle">
                      <tr>
                        <th className="px-3 py-2 font-medium">Course</th>
                        <th className="px-3 py-2 font-medium">Schedule</th>
                        <th className="px-3 py-2 text-right font-medium">
                          Units
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/70">
                      {checkoutReceipt.courses.map((course) => (
                        <tr key={course.code}>
                          <td className="px-3 py-2.5 align-top">
                            <p className="font-mono font-semibold text-foreground">
                              {course.code}
                            </p>
                            <p className="text-[11px] text-muted">
                              {course.title}
                            </p>
                          </td>
                          <td className="px-3 py-2.5 align-top text-[11px] text-muted">
                            <p>{course.schedule ?? "TBA"}</p>
                            {course.room && (
                              <p className="font-mono text-[10px] text-subtle">
                                {course.room}
                              </p>
                            )}
                          </td>
                          <td className="px-3 py-2.5 text-right align-top font-mono font-semibold tabular-nums text-foreground">
                            {course.units}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Totals */}
                <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-sm">
                  <span className="text-muted">
                    Total ({checkoutReceipt.courses.length}{" "}
                    {checkoutReceipt.courses.length === 1
                      ? "course"
                      : "courses"}
                    {" · "}
                    <span className="font-mono text-xs">
                      {checkoutReceipt.totalLecUnits} lecture ·{" "}
                      {checkoutReceipt.totalLabUnits} laboratory
                    </span>
                    )
                  </span>
                  <span className="font-mono text-base font-semibold tabular-nums text-maroon">
                    {checkoutReceipt.totalUnits}{" "}
                    {checkoutReceipt.totalUnits === 1 ? "unit" : "units"}
                  </span>
                </div>

                {/* Modal Actions */}
                <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={closeReceipt}
                    className="cursor-pointer rounded-lg border border-border bg-surface px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-surface-subtle"
                  >
                    Edit Load
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-maroon px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-maroon-hover"
                  >
                    <Printer className="h-4 w-4" />
                    Print Study Load
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
