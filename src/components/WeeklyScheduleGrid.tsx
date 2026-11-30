"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Calendar } from "lucide-react";
import { useCourseLoad } from "@/components/CourseLoadProvider";
import type { DayCode } from "@/data/cituCourses";
import { transitions } from "@/lib/transitions";

const DAYS: { code: DayCode; label: string }[] = [
  { code: "M", label: "Mon" },
  { code: "T", label: "Tue" },
  { code: "W", label: "Wed" },
  { code: "TH", label: "Thu" },
  { code: "F", label: "Fri" },
  { code: "S", label: "Sat" },
];

const START_HOUR = 7; // 7:00 AM
const END_HOUR = 19; // 7:00 PM
const TOTAL_MINUTES = (END_HOUR - START_HOUR) * 60;
const HOUR_HEIGHT = 44; // px per hour
const GRID_HEIGHT = (END_HOUR - START_HOUR) * HOUR_HEIGHT;

const HOURS = Array.from(
  { length: END_HOUR - START_HOUR + 1 },
  (_, i) => START_HOUR + i
);

function formatHour(hour24: number): string {
  const period = hour24 >= 12 ? "PM" : "AM";
  const h12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${h12} ${period}`;
}

function formatMinutes(totalMin: number): string {
  const h24 = Math.floor(totalMin / 60);
  const mins = totalMin % 60;
  const period = h24 >= 12 ? "PM" : "AM";
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(mins).padStart(2, "0")} ${period}`;
}

interface PlottedBlock {
  key: string;
  code: string;
  section?: string;
  room?: string;
  type?: "LEC" | "LAB";
  day: DayCode;
  startMinutes: number;
  endMinutes: number;
  hasConflict: boolean;
}

export default function WeeklyScheduleGrid() {
  const load = useCourseLoad();
  const shouldReduceMotion = useReducedMotion();

  if (!load) return null;

  const { enrolledCourses, conflicts } = load;

  const conflictPairs = new Set<string>();
  for (const c of conflicts) {
    conflictPairs.add(`${c.courseA}|${c.day}`);
    conflictPairs.add(`${c.courseB}|${c.day}`);
  }

  const blocksByDay: Record<DayCode, PlottedBlock[]> = {
    M: [],
    T: [],
    W: [],
    TH: [],
    F: [],
    S: [],
  };

  for (const course of enrolledCourses) {
    for (const slot of course.slots ?? []) {
      for (const day of slot.days) {
        if (!(day in blocksByDay)) continue;
        blocksByDay[day].push({
          key: `${course.code}-${course.section ?? "sec"}-${day}-${slot.startMinutes}`,
          code: course.code,
          section: course.section,
          room: slot.room ?? course.room,
          type: slot.type,
          day,
          startMinutes: slot.startMinutes,
          endMinutes: slot.endMinutes,
          hasConflict: conflictPairs.has(`${course.code}|${day}`),
        });
      }
    }
  }

  const totalBlocks = Object.values(blocksByDay).reduce(
    (sum, arr) => sum + arr.length,
    0
  );

  return (
    <section
      aria-label="Weekly class schedule"
      className="rounded-xl border border-border bg-surface p-4 sm:p-5"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-maroon" />
          <h2 className="text-sm font-semibold tracking-tight text-foreground">
            Weekly Schedule Preview
          </h2>
        </div>
        <span className="font-mono text-[11px] text-subtle">
          {totalBlocks === 0
            ? "Enroll in a course to plot your timetable"
            : `${enrolledCourses.length} ${enrolledCourses.length === 1 ? "course" : "courses"} plotted`}
        </span>
      </div>

      {/* Scrollable inner container on narrow viewports so page never overflows */}
      <div className="overflow-x-auto pb-1">
        <div className="min-w-[540px]">
          {/* Day Headers */}
          <div className="grid grid-cols-[54px_repeat(6,minmax(0,1fr))] border-b border-border pb-2">
            <div />
            {DAYS.map((day) => (
              <div
                key={day.code}
                className="text-center font-mono text-[11px] font-semibold uppercase tracking-wider text-muted"
              >
                {day.label}
              </div>
            ))}
          </div>

          {/* Timetable Body */}
          <div
            className="relative grid grid-cols-[54px_repeat(6,minmax(0,1fr))]"
            style={{ height: `${GRID_HEIGHT}px` }}
          >
            {/* Time Labels Column */}
            <div className="relative border-r border-border/70 pr-2">
              {HOURS.slice(0, -1).map((hour, idx) => (
                <div
                  key={hour}
                  style={{ top: `${idx * HOUR_HEIGHT}px` }}
                  className="absolute right-2 -translate-y-1/2 font-mono text-[10px] tabular-nums text-subtle first:translate-y-0"
                >
                  {formatHour(hour)}
                </div>
              ))}
            </div>

            {/* Day Columns */}
            {DAYS.map((day) => (
              <div
                key={day.code}
                className="relative border-r border-border/50 last:border-r-0"
              >
                {/* Horizontal Hour Hairlines */}
                {HOURS.slice(0, -1).map((hour, idx) => (
                  <div
                    key={hour}
                    style={{
                      top: `${idx * HOUR_HEIGHT}px`,
                      height: `${HOUR_HEIGHT}px`,
                    }}
                    className="absolute inset-x-0 border-b border-border/40"
                  />
                ))}

                {/* Plotted Class Blocks */}
                <AnimatePresence>
                  {blocksByDay[day.code].map((block) => {
                    const clampedStart = Math.max(
                      block.startMinutes,
                      START_HOUR * 60
                    );
                    const clampedEnd = Math.min(
                      block.endMinutes,
                      END_HOUR * 60
                    );
                    const topPx =
                      ((clampedStart - START_HOUR * 60) / TOTAL_MINUTES) *
                      GRID_HEIGHT;
                    const heightPx = Math.max(
                      ((clampedEnd - clampedStart) / TOTAL_MINUTES) *
                        GRID_HEIGHT,
                      28
                    );

                    return (
                      <motion.div
                        key={block.key}
                        layout={!shouldReduceMotion}
                        initial={
                          shouldReduceMotion
                            ? { opacity: 1 }
                            : { opacity: 0, scale: 0.94 }
                        }
                        animate={{ opacity: 1, scale: 1 }}
                        exit={
                          shouldReduceMotion
                            ? { opacity: 0 }
                            : { opacity: 0, scale: 0.94 }
                        }
                        transition={transitions.springSnappy}
                        style={{
                          top: `${topPx + 2}px`,
                          height: `${heightPx - 4}px`,
                        }}
                        title={`${block.code} (${block.section ?? ""}) · ${formatMinutes(block.startMinutes)}–${formatMinutes(block.endMinutes)} · ${block.room ?? ""}`}
                        className={[
                          "absolute inset-x-1 z-10 overflow-hidden rounded-md border px-1.5 py-1 text-left shadow-[0_1px_2px_rgba(25,24,22,0.06)]",
                          block.hasConflict
                            ? "border-maroon bg-maroon text-white"
                            : "border-maroon-border bg-maroon-tint text-maroon",
                        ].join(" ")}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="truncate font-mono text-[10px] font-bold leading-tight">
                            {block.code}
                          </span>
                          {block.section && (
                            <span
                              className={[
                                "shrink-0 font-mono text-[9px]",
                                block.hasConflict
                                  ? "text-white/85"
                                  : "text-maroon/75",
                              ].join(" ")}
                            >
                              {block.section}
                            </span>
                          )}
                        </div>
                        {heightPx >= 46 && (
                          <p
                            className={[
                              "mt-0.5 truncate font-mono text-[9px] leading-tight",
                              block.hasConflict
                                ? "text-white/90"
                                : "text-muted",
                            ].join(" ")}
                          >
                            {block.room}
                            {block.type ? ` · ${block.type}` : ""}
                          </p>
                        )}
                        {heightPx >= 64 && (
                          <p
                            className={[
                              "mt-0.5 truncate font-mono text-[9px] tabular-nums leading-tight",
                              block.hasConflict
                                ? "text-white/80"
                                : "text-subtle",
                            ].join(" ")}
                          >
                            {formatMinutes(block.startMinutes)}
                          </p>
                        )}
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
