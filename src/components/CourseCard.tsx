"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Check, Clock, MapPin, Plus, User } from "lucide-react";
import { useCourseLoad } from "@/components/CourseLoadProvider";
import type { CourseSectionOption } from "@/data/cituCourses";
import { transitions } from "@/lib/transitions";

export interface CourseCardProps {
  code: string;
  title: string;
  units: number;
  lecUnits?: number;
  labUnits?: number;
  prerequisites?: string[];
  term?: string;
  sections?: CourseSectionOption[];
  isLiveWits?: boolean;
  index?: number;
}

export default function CourseCard({
  code,
  title,
  units,
  lecUnits = units,
  labUnits = 0,
  prerequisites = [],
  term,
  sections = [],
  isLiveWits = false,
  index = 0,
}: CourseCardProps) {
  const [isEnrolled, setIsEnrolled] = useState(false);
  const [selectedSectionId, setSelectedSectionId] = useState<string>(
    sections[0]?.id ?? ""
  );

  const shouldReduceMotion = useReducedMotion();
  const loadContext = useCourseLoad();
  const subscribeDrop = loadContext?.subscribeDrop;

  const activeSection =
    sections.find((s) => s.id === selectedSectionId) ?? sections[0];

  useEffect(() => {
    if (!subscribeDrop) return;
    return subscribeDrop(code, () => setIsEnrolled(false));
  }, [subscribeDrop, code]);

  const syncWithSection = (
    enrolled: boolean,
    sectionOption?: CourseSectionOption
  ) => {
    loadContext?.syncCourseEnrollment(
      {
        code,
        title,
        units,
        lecUnits,
        labUnits,
        section: sectionOption?.section,
        schedule: sectionOption?.schedule,
        room: sectionOption?.room,
        faculty: sectionOption?.faculty,
        slots: sectionOption?.slots,
      },
      enrolled
    );
  };

  const handleToggleEnrollment = () => {
    const nextState = !isEnrolled;
    setIsEnrolled(nextState);
    syncWithSection(nextState, activeSection);
  };

  const handleSelectSection = (option: CourseSectionOption) => {
    if (option.isClosed) return;
    setSelectedSectionId(option.id);
    // If already enrolled, immediately update the schedule grid & checkout slip
    if (isEnrolled) {
      syncWithSection(true, option);
    }
  };

  // Show 1 mode at a time: hide default static cards while Live CIT-U WITS mode is active
  if (!isLiveWits && loadContext?.witsSession) {
    return null;
  }

  const normalizedQuery = loadContext?.searchQuery.trim().toLowerCase() ?? "";
  const matchesQuery =
    !normalizedQuery ||
    code.toLowerCase().includes(normalizedQuery) ||
    title.toLowerCase().includes(normalizedQuery) ||
    sections.some(
      (s) =>
        s.section.toLowerCase().includes(normalizedQuery) ||
        s.room.toLowerCase().includes(normalizedQuery) ||
        (s.faculty?.toLowerCase().includes(normalizedQuery) ?? false)
    ) ||
    prerequisites.some((p) => p.toLowerCase().includes(normalizedQuery));

  const filterMode = loadContext?.filterMode ?? "all";
  const matchesFilter =
    filterMode === "all" ||
    (filterMode === "enrolled" && isEnrolled) ||
    (filterMode === "available" && !isEnrolled);

  if (!matchesQuery || !matchesFilter) {
    return null;
  }

  return (
    <motion.article
      layout={!shouldReduceMotion}
      initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        ...transitions.spring,
        delay: shouldReduceMotion ? 0 : Math.min(index, 6) * 0.04,
      }}
      whileHover={shouldReduceMotion ? undefined : { y: -2 }}
      className={[
        "group relative flex flex-col justify-between rounded-xl border p-5 transition-colors duration-200",
        isEnrolled
          ? "border-maroon-border bg-maroon-tint/55"
          : "border-border bg-surface hover:border-border-strong",
      ].join(" ")}
    >
      {/* Top accent hairline when enrolled */}
      <AnimatePresence>
        {isEnrolled && (
          <motion.span
            aria-hidden="true"
            initial={
              shouldReduceMotion ? { opacity: 1 } : { scaleX: 0, opacity: 0 }
            }
            animate={{ scaleX: 1, opacity: 1 }}
            exit={
              shouldReduceMotion ? { opacity: 0 } : { scaleX: 0, opacity: 0 }
            }
            transition={transitions.smooth}
            className="absolute inset-x-5 top-0 h-[2px] origin-left rounded-full bg-maroon"
          />
        )}
      </AnimatePresence>

      <div>
        {/* Top Row: Monospace Code + Unit Readout */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={[
                "inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-xs font-semibold tracking-tight transition-colors",
                isEnrolled
                  ? "border-maroon-border bg-surface text-maroon"
                  : "border-border bg-surface-subtle text-foreground",
              ].join(" ")}
            >
              {code}
            </span>
            {isLiveWits && (
              <span className="inline-flex items-center gap-1 rounded border border-maroon-border bg-maroon-tint px-1.5 py-0.5 font-mono text-[10px] font-medium text-maroon">
                <span className="h-1.5 w-1.5 rounded-full bg-maroon" />
                LIVE WITS
              </span>
            )}
          </div>

          <div className="shrink-0 text-right">
            <span className="font-mono text-sm font-semibold tabular-nums text-foreground">
              {units} {units === 1 ? "Unit" : "Units"}
            </span>
            {(lecUnits > 0 || labUnits > 0) && (
              <p className="font-mono text-[11px] tabular-nums text-subtle">
                {lecUnits}L · {labUnits}Lab
              </p>
            )}
          </div>
        </div>

        {/* Course Title */}
        <h2 className="mt-3 text-[16px] font-semibold leading-snug tracking-[-0.015em] text-foreground">
          {title}
        </h2>

        {/* Section Picker */}
        {sections.length > 0 && (
          <div className="mt-3.5">
            <p className="mb-1.5 font-mono text-[10px] uppercase tracking-[0.08em] text-subtle">
              Pick Section ({sections.length} available)
            </p>
            <div className="flex flex-wrap gap-1.5">
              {sections.map((option) => {
                const isSelected = activeSection?.id === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    disabled={option.isClosed}
                    onClick={() => handleSelectSection(option)}
                    className={[
                      "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-[11px] transition-colors",
                      option.isClosed
                        ? "cursor-not-allowed border-border bg-surface-subtle/60 text-subtle line-through"
                        : isSelected
                          ? "cursor-pointer border-maroon bg-maroon text-white"
                          : "cursor-pointer border-border bg-background text-foreground hover:border-border-strong",
                    ].join(" ")}
                  >
                    <span className="font-semibold">{option.section}</span>
                    <span
                      className={[
                        "text-[10px]",
                        isSelected ? "text-white/80" : "text-subtle",
                      ].join(" ")}
                    >
                      {option.isClosed
                        ? "Full"
                        : `${option.slotsOpen}/${option.maxStudents}`}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Active Section Details (Schedule, Room, Faculty) */}
        {activeSection && (
          <div className="mt-3 rounded-lg border border-border/80 bg-background/70 p-2.5 text-xs text-muted">
            <div className="flex items-start gap-1.5">
              <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-subtle" />
              <span className="leading-snug">{activeSection.schedule}</span>
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-muted">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-subtle" />
                {activeSection.room}
              </span>
              {activeSection.faculty && (
                <span className="inline-flex items-center gap-1 text-[11px] text-subtle">
                  <User className="h-3 w-3 shrink-0" />
                  <span className="truncate">{activeSection.faculty}</span>
                </span>
              )}
            </div>
          </div>
        )}

        {/* Prerequisites + Active Load Badge */}
        <div className="mt-3.5 flex min-h-[24px] flex-wrap items-center justify-between gap-2">
          {prerequisites.length > 0 ? (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-subtle">Pre-req:</span>
              {prerequisites.map((pre) => (
                <span
                  key={pre}
                  className="rounded border border-border bg-surface-subtle px-1.5 py-0.5 font-mono text-[10px] text-muted"
                >
                  {pre}
                </span>
              ))}
            </div>
          ) : (
            <span className="text-[11px] text-subtle">
              {term ?? "CIT-U Active Term"}
            </span>
          )}

          <AnimatePresence mode="wait">
            {isEnrolled && (
              <motion.span
                key="active-load-badge"
                initial={
                  shouldReduceMotion
                    ? { opacity: 1 }
                    : { opacity: 0, scale: 0.9, y: 2 }
                }
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={
                  shouldReduceMotion
                    ? { opacity: 0 }
                    : { opacity: 0, scale: 0.9, y: -2 }
                }
                transition={transitions.springSnappy}
                className="inline-flex items-center gap-1.5 rounded-full border border-maroon-border bg-surface px-2.5 py-0.5 text-[11px] font-medium text-maroon"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-maroon" />
                Active Load
              </motion.span>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Action Footer */}
      <div className="mt-4 border-t border-border/80 pt-3.5">
        <motion.button
          type="button"
          onClick={handleToggleEnrollment}
          whileTap={shouldReduceMotion ? undefined : { scale: 0.985 }}
          transition={transitions.springSnappy}
          aria-pressed={isEnrolled}
          className={[
            "flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-maroon",
            isEnrolled
              ? "border border-maroon-border bg-surface text-maroon hover:bg-maroon hover:text-white"
              : "bg-foreground text-surface hover:bg-maroon",
          ].join(" ")}
        >
          {isEnrolled ? (
            <Check className="h-4 w-4 shrink-0" />
          ) : (
            <Plus className="h-4 w-4 shrink-0" />
          )}
          <span>{isEnrolled ? "Enrolled (Click to Drop)" : "Enroll Now"}</span>
        </motion.button>
      </div>
    </motion.article>
  );
}
