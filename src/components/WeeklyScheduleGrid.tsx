"use client";

import { useState } from "react";
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "framer-motion";
import { AlertTriangle, Calendar, Clock } from "lucide-react";
import { useCourseLoad } from "@/components/CourseLoadProvider";
import type { DayCode } from "@/data/cituCourses";
import { transitions } from "@/lib/transitions";

const ALL_DAYS: { code: DayCode; label: string; jsDay: number }[] = [
  { code: "M", label: "Monday", jsDay: 1 },
  { code: "T", label: "Tuesday", jsDay: 2 },
  { code: "W", label: "Wednesday", jsDay: 3 },
  { code: "TH", label: "Thursday", jsDay: 4 },
  { code: "F", label: "Friday", jsDay: 5 },
  { code: "S", label: "Saturday", jsDay: 6 },
];

const HOUR_HEIGHT = 56; // px per hour

// Wildcat One course card palette (harmonized for warm light mode)
const WILDCAT_COURSE_COLORS = [
  {
    bg: "#FCE8EC",
    accent: "#7A1B31",
    textPrimary: "#2B0B12",
    textSecondary: "#5A2431",
    roomBg: "#F5D0D8",
    roomText: "#5B1324",
  },
  {
    bg: "#E6F0FA",
    accent: "#2563EB",
    textPrimary: "#0F2544",
    textSecondary: "#2C4C75",
    roomBg: "#CFE2F7",
    roomText: "#163B6E",
  },
  {
    bg: "#E6F5EC",
    accent: "#15803D",
    textPrimary: "#0D2E1A",
    textSecondary: "#245437",
    roomBg: "#CBEAD7",
    roomText: "#114B27",
  },
  {
    bg: "#FEF3DF",
    accent: "#B45309",
    textPrimary: "#3B1D05",
    textSecondary: "#6B3C12",
    roomBg: "#FCE3B8",
    roomText: "#733608",
  },
  {
    bg: "#F1EAFB",
    accent: "#7C3AED",
    textPrimary: "#261047",
    textSecondary: "#4B2B7A",
    roomBg: "#E2D4F8",
    roomText: "#4C1D95",
  },
  {
    bg: "#FDECE6",
    accent: "#C2410C",
    textPrimary: "#3D1406",
    textSecondary: "#703018",
    roomBg: "#FAD6C8",
    roomText: "#7C2D12",
  },
] as const;

function formatHour(hour24: number): string {
  const period = hour24 >= 12 ? "PM" : "AM";
  const h12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${h12}:00 ${period}`;
}

interface PlottedBlock {
  key: string;
  code: string;
  title: string;
  section?: string;
  room?: string;
  type: "Lec" | "Lab";
  day: DayCode;
  startMinutes: number;
  endMinutes: number;
  hasConflict: boolean;
  colorIndex: number;
  colIndex: number;
  colCount: number;
}

function layoutDayBlocks(blocks: PlottedBlock[]): PlottedBlock[] {
  const sorted = [...blocks].sort(
    (a, b) => a.startMinutes - b.startMinutes || a.endMinutes - b.endMinutes
  );

  const clusters: PlottedBlock[][] = [];
  for (const block of sorted) {
    const lastCluster = clusters[clusters.length - 1];
    if (
      lastCluster &&
      lastCluster.some((b) => b.endMinutes > block.startMinutes)
    ) {
      lastCluster.push(block);
    } else {
      clusters.push([block]);
    }
  }

  const laidOut: PlottedBlock[] = [];
  for (const cluster of clusters) {
    const colEnds: number[] = [];
    const assigned: { block: PlottedBlock; col: number }[] = [];

    for (const block of cluster) {
      let col = colEnds.findIndex((end) => end <= block.startMinutes);
      if (col === -1) {
        col = colEnds.length;
        colEnds.push(block.endMinutes);
      } else {
        colEnds[col] = block.endMinutes;
      }
      assigned.push({ block, col });
    }

    const totalCols = Math.max(1, colEnds.length);
    for (const item of assigned) {
      laidOut.push({
        ...item.block,
        colIndex: item.col,
        colCount: totalCols,
      });
    }
  }

  return laidOut;
}

export default function WeeklyScheduleGrid() {
  const load = useCourseLoad();
  const shouldReduceMotion = useReducedMotion();
  const [viewMode, setViewMode] = useState<"compact" | "full">("compact");
  const [focusedCode, setFocusedCode] = useState<string | null>(null);

  if (!load) return null;

  const { enrolledCourses, conflicts } = load;

  const conflictPairs = new Set<string>();
  for (const c of conflicts) {
    conflictPairs.add(`${c.courseA}|${c.day}`);
    conflictPairs.add(`${c.courseB}|${c.day}`);
  }

  const rawByDay: Record<DayCode, PlottedBlock[]> = {
    M: [],
    T: [],
    W: [],
    TH: [],
    F: [],
    S: [],
  };

  let totalWeeklyMinutes = 0;
  let earliestStartMin = Infinity;
  let latestEndMin = -Infinity;

  enrolledCourses.forEach((course, courseIdx) => {
    for (const slot of course.slots ?? []) {
      const duration = Math.max(0, slot.endMinutes - slot.startMinutes);
      const schedType: "Lec" | "Lab" = slot.type === "LAB" ? "Lab" : "Lec";
      for (const day of slot.days) {
        if (!(day in rawByDay)) continue;
        totalWeeklyMinutes += duration;
        earliestStartMin = Math.min(earliestStartMin, slot.startMinutes);
        latestEndMin = Math.max(latestEndMin, slot.endMinutes);
        rawByDay[day].push({
          key: `${course.code}-${course.section ?? "sec"}-${day}-${slot.startMinutes}`,
          code: course.code,
          title: course.title,
          section: course.section,
          room: slot.room ?? course.room,
          type: schedType,
          day,
          startMinutes: slot.startMinutes,
          endMinutes: slot.endMinutes,
          hasConflict: conflictPairs.has(`${course.code}|${day}`),
          colorIndex: courseIdx % WILDCAT_COURSE_COLORS.length,
          colIndex: 0,
          colCount: 1,
        });
      }
    }
  });

  const blocksByDay: Record<DayCode, PlottedBlock[]> = {
    M: layoutDayBlocks(rawByDay.M),
    T: layoutDayBlocks(rawByDay.T),
    W: layoutDayBlocks(rawByDay.W),
    TH: layoutDayBlocks(rawByDay.TH),
    F: layoutDayBlocks(rawByDay.F),
    S: layoutDayBlocks(rawByDay.S),
  };

  const isEmpty = enrolledCourses.length === 0 || earliestStartMin === Infinity;

  // Compact hides empty days (and empty Saturday) and trims dead hours; Full shows Mon-Sat 7AM-7PM
  const visibleDays =
    viewMode === "compact" && !isEmpty
      ? ALL_DAYS.filter((d) => blocksByDay[d.code].length > 0)
      : ALL_DAYS.filter((d) => d.code !== "S" || blocksByDay.S.length > 0 || viewMode === "full");

  let startHour = 7;
  let endHour = 19;
  if (viewMode === "compact") {
    if (isEmpty) {
      startHour = 8;
      endHour = 14;
    } else {
      startHour = Math.max(7, Math.floor(earliestStartMin / 60));
      endHour = Math.min(21, Math.ceil(latestEndMin / 60));
      if (endHour - startHour < 4) {
        endHour = Math.min(21, startHour + 4);
      }
    }
  }

  const hours = Array.from(
    { length: endHour - startHour + 1 },
    (_, i) => startHour + i
  );
  const totalMinutes = (endHour - startHour) * 60;
  const gridHeight = (endHour - startHour) * HOUR_HEIGHT;
  const totalHours = (totalWeeklyMinutes / 60).toFixed(1).replace(/\.0$/, "");

  const activeFocusCode =
    focusedCode && enrolledCourses.some((c) => c.code === focusedCode)
      ? focusedCode
      : null;

  const focusedCourse = activeFocusCode
    ? enrolledCourses.find((c) => c.code === activeFocusCode)
    : null;
  const focusedMeetingsCount = activeFocusCode
    ? Object.values(blocksByDay)
        .flat()
        .filter((b) => b.code === activeFocusCode).length
    : 0;

  return (
    <section aria-label="My Class Schedule" className="space-y-3">
      {/* Wildcat One Schedule Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Calendar className="h-4 w-4 text-maroon" />
          <h2 className="text-base font-semibold tracking-tight text-foreground">
            Class Schedule
          </h2>
          <span className="inline-flex items-center gap-1 rounded-full border border-border bg-surface px-2.5 py-0.5 font-mono text-[11px] tabular-nums text-muted">
            <Clock className="h-3 w-3 text-subtle" />
            {totalHours} hrs/wk
          </span>
          {conflicts.length > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full border border-maroon-border bg-maroon-tint px-2.5 py-0.5 font-mono text-[11px] font-medium text-maroon">
              <AlertTriangle className="h-3 w-3" />
              {conflicts.length}{" "}
              {conflicts.length === 1 ? "Conflict" : "Conflicts"}
            </span>
          )}
        </div>

        {/* Wildcat One Full / Compact Sliding Pill Toggle */}
        <LayoutGroup id="schedule-view-toggle">
          <div
            role="tablist"
            aria-label="Schedule grid density"
            className="inline-grid grid-cols-2 rounded-full border border-border bg-surface-subtle p-0.5"
          >
            {(["compact", "full"] as const).map((mode) => {
              const isActive = viewMode === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setViewMode(mode)}
                  className={[
                    "relative cursor-pointer rounded-full px-3.5 py-1 text-xs font-semibold capitalize transition-colors",
                    isActive
                      ? "text-white"
                      : "text-muted hover:text-foreground",
                  ].join(" ")}
                >
                  {isActive && (
                    <motion.span
                      layoutId="wildcatScheduleThumb"
                      transition={
                        shouldReduceMotion
                          ? { duration: 0 }
                          : transitions.springTab
                      }
                      className="absolute inset-0 rounded-full bg-maroon shadow-xs"
                    />
                  )}
                  <span className="relative z-10">{mode}</span>
                </button>
              );
            })}
          </div>
        </LayoutGroup>
      </div>

      {/* Wildcat One .week-grid Container */}
      <div className="overflow-x-auto pb-1">
        <div
          onClick={() => activeFocusCode && setFocusedCode(null)}
          className="flex min-w-[640px] w-full overflow-hidden rounded-xl border-2 border-border bg-surface text-xs shadow-[0_2px_10px_rgba(25,24,22,0.04)]"
        >
          {/* Time Column (.schedule-time-col) */}
          <div className="w-[78px] shrink-0 border-r-2 border-border bg-gradient-to-r from-surface-subtle to-background">
            <div className="border-b-2 border-border bg-gradient-to-b from-surface-subtle to-background px-2 py-2.5 text-center text-[12.5px] font-semibold text-foreground">
              Time
            </div>
            <div
              className="relative overflow-hidden transition-[height] duration-300"
              style={{ height: `${gridHeight}px` }}
            >
              {hours.slice(0, -1).map((hour, idx) => (
                <div
                  key={hour}
                  style={{ top: `${idx * HOUR_HEIGHT}px` }}
                  className="absolute right-2 z-20 -translate-y-1/2 text-[11px] font-semibold tabular-nums leading-none text-foreground first:translate-y-1.5"
                >
                  {formatHour(hour)}
                </div>
              ))}
            </div>
          </div>

          {/* Day Columns (.schedule-day-col) */}
          {visibleDays.map((day, idx) => (
            <div
              key={day.code}
              className={[
                "min-w-[110px] flex-1 overflow-hidden",
                idx > 0 ? "border-l border-border/80" : "",
              ].join(" ")}
            >
              {/* Day Header (.day-header) */}
              <div className="border-b-2 border-border bg-gradient-to-b from-surface-subtle to-background px-2 py-2.5 text-center text-[12.5px] font-semibold text-foreground">
                {day.label}
              </div>

              {/* Day Body (.schedule-day-body) */}
              <div
                className="relative overflow-hidden bg-surface transition-[height] duration-300"
                style={{ height: `${gridHeight}px` }}
              >
                {/* Hour Gridlines (.schedule-gridline) */}
                {hours.slice(0, -1).map((hour, hIdx) => (
                  <div
                    key={hour}
                    style={{ top: `${hIdx * HOUR_HEIGHT}px` }}
                    className="pointer-events-none absolute inset-x-0 border-t border-border/60 first:border-t-0"
                  />
                ))}

                {/* Wildcat One Class Blocks (.class-block--week) */}
                <AnimatePresence>
                  {blocksByDay[day.code].map((block) => {
                    const clampedStart = Math.max(
                      block.startMinutes,
                      startHour * 60
                    );
                    const clampedEnd = Math.min(block.endMinutes, endHour * 60);
                    const topPx =
                      ((clampedStart - startHour * 60) / totalMinutes) *
                      gridHeight;
                    const heightPx = Math.max(
                      ((clampedEnd - clampedStart) / totalMinutes) * gridHeight,
                      38
                    );

                    const widthPct = 100 / block.colCount;
                    const leftPct = block.colIndex * widthPct;
                    const palette = WILDCAT_COURSE_COLORS[block.colorIndex];
                    const isCompactBlock = heightPx < 72;

                    const isDimmed =
                      Boolean(activeFocusCode) &&
                      activeFocusCode !== block.code;
                    const isMatched =
                      Boolean(activeFocusCode) &&
                      activeFocusCode === block.code;

                    return (
                      <motion.button
                        key={block.key}
                        type="button"
                        disabled={isDimmed}
                        onClick={(e) => {
                          e.stopPropagation();
                          setFocusedCode((prev) =>
                            prev === block.code ? null : block.code
                          );
                        }}
                        layout={!shouldReduceMotion}
                        initial={
                          shouldReduceMotion
                            ? { opacity: 1 }
                            : { opacity: 0, scale: 0.96 }
                        }
                        animate={{
                          opacity: isDimmed ? 0.25 : 1,
                          scale: 1,
                        }}
                        exit={
                          shouldReduceMotion
                            ? { opacity: 0 }
                            : { opacity: 0, scale: 0.96 }
                        }
                        whileHover={
                          shouldReduceMotion || isDimmed
                            ? undefined
                            : { y: -1, scale: 1.01, zIndex: 20 }
                        }
                        transition={transitions.springSnappy}
                        style={{
                          top: `${topPx + 2}px`,
                          height: `${heightPx - 4}px`,
                          left: `calc(${leftPct}% + 3px)`,
                          width: `calc(${widthPct}% - 6px)`,
                          backgroundColor: block.hasConflict
                            ? "#7A1B31"
                            : palette.bg,
                          borderLeftColor: block.hasConflict
                            ? "#FFFFFF"
                            : palette.accent,
                          boxShadow: isMatched
                            ? `0 0 0 2px ${palette.accent}, 0 4px 12px rgba(25,24,22,0.12)`
                            : "0 1px 2px rgba(25,24,22,0.08)",
                        }}
                        className={[
                          "absolute z-10 flex cursor-pointer flex-col overflow-hidden rounded-md border-0 border-l-[3px] px-2 py-1.5 text-left transition-shadow focus-visible:outline-2 focus-visible:outline-maroon",
                          isDimmed ? "pointer-events-none grayscale-[50%]" : "",
                        ].join(" ")}
                      >
                        {/* 1. Course Code */}
                        <span
                          style={{
                            color: block.hasConflict
                              ? "#FFFFFF"
                              : palette.textPrimary,
                          }}
                          className="truncate text-[12px] font-bold leading-tight tracking-[0.2px]"
                        >
                          {block.code}
                        </span>

                        {/* 2. Section + Lec/Lab Tag */}
                        <span
                          style={{
                            color: block.hasConflict
                              ? "rgba(255,255,255,0.88)"
                              : palette.textSecondary,
                          }}
                          className="mt-0.5 flex items-center gap-1.5 text-[10px] font-semibold"
                        >
                          <span>{block.section || "N/A"}</span>
                          <span
                            className={[
                              "inline-flex items-center rounded-[3px] px-1.5 py-[1px] text-[8.5px] font-bold uppercase tracking-[0.25px] leading-tight",
                              block.hasConflict
                                ? "bg-white/20 text-white"
                                : block.type === "Lab"
                                  ? "bg-amber-700/15 text-amber-900"
                                  : "bg-black/8 text-foreground/85",
                            ].join(" ")}
                          >
                            {block.type}
                          </span>
                        </span>

                        {/* 3. Course Name */}
                        {!isCompactBlock && (
                          <span
                            style={{
                              color: block.hasConflict
                                ? "rgba(255,255,255,0.9)"
                                : palette.textSecondary,
                            }}
                            className="mt-1 line-clamp-2 text-[10.5px] leading-[1.25] opacity-90"
                          >
                            {block.title}
                          </span>
                        )}

                        {/* 4. Room Pill (pinned to bottom, Wildcat One signature) */}
                        <span
                          style={
                            block.hasConflict
                              ? {
                                  backgroundColor: "rgba(255,255,255,0.18)",
                                  color: "#FFFFFF",
                                }
                              : {
                                  backgroundColor: palette.roomBg,
                                  color: palette.roomText,
                                }
                          }
                          className="mt-auto max-w-full self-start truncate rounded-full px-2 py-0.5 text-[9.5px] font-semibold leading-snug shadow-[0_0_0_1px_rgba(0,0,0,0.1)]"
                        >
                          Room: {block.room || "TBA"}
                        </span>
                      </motion.button>
                    );
                  })}
                </AnimatePresence>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Empty hint below/overlay when no classes enrolled */}
      {isEmpty && (
        <p className="text-center text-xs text-muted">
          Enroll in any course above to plot your weekly class schedule.
        </p>
      )}

      {/* Wildcat One Course Focus Bar (appears when clicking a block) */}
      <AnimatePresence>
        {activeFocusCode && focusedCourse && (
          <motion.div
            initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 6 }}
            transition={transitions.springSnappy}
            className="flex items-center justify-between gap-3 rounded-full border border-border bg-surface px-4 py-2 text-xs shadow-sm"
          >
            <div className="flex min-w-0 items-center gap-2">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-maroon" />
              <span className="truncate font-semibold text-foreground">
                {focusedCourse.code} — {focusedCourse.title}
              </span>
              <span className="hidden text-subtle sm:inline">
                ({focusedMeetingsCount}{" "}
                {focusedMeetingsCount === 1 ? "meeting" : "meetings"})
              </span>
            </div>
            <button
              type="button"
              onClick={() => setFocusedCode(null)}
              className="shrink-0 cursor-pointer rounded-full border border-border px-3 py-0.5 text-[11px] font-semibold text-foreground transition-colors hover:bg-surface-subtle"
            >
              Clear focus
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
