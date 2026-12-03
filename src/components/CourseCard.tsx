"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Check, Plus } from "lucide-react";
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
      initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        ...transitions.spring,
        delay: shouldReduceMotion ? 0 : Math.min(index, 6) * 0.035,
      }}
      className={[
        "flex flex-col justify-between gap-4 rounded-xl border p-4 sm:p-5 transition-colors duration-150",
        isEnrolled
          ? "border-maroon-border bg-maroon-tint/50"
          : "border-border bg-surface hover:border-border-strong",
      ].join(" ")}
    >
      <div>
        {/* Row 1: Code + Active Load badge | Units */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              className={[
                "font-mono text-xs font-semibold tracking-tight",
                isEnrolled ? "text-maroon" : "text-muted",
              ].join(" ")}
            >
              {code}
            </span>

            <AnimatePresence mode="wait">
              {isEnrolled && (
                <motion.span
                  key="active-load-badge"
                  initial={
                    shouldReduceMotion
                      ? { opacity: 1 }
                      : { opacity: 0, scale: 0.9 }
                  }
                  animate={{ opacity: 1, scale: 1 }}
                  exit={
                    shouldReduceMotion
                      ? { opacity: 0 }
                      : { opacity: 0, scale: 0.9 }
                  }
                  transition={transitions.springSnappy}
                  className="inline-flex items-center gap-1 rounded-full bg-maroon/10 px-2 py-0.5 text-[10.5px] font-medium text-maroon"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-maroon" />
                  Active Load
                </motion.span>
              )}
            </AnimatePresence>
          </div>

          <span className="shrink-0 font-mono text-xs font-medium tabular-nums text-subtle">
            {units} {units === 1 ? "Unit" : "Units"}
          </span>
        </div>

        {/* Row 2: Course Title */}
        <h2 className="mt-1.5 text-[15.5px] font-semibold leading-snug tracking-[-0.01em] text-foreground">
          {title}
        </h2>

        {/* Row 3: Section Pills + One-Line Schedule/Room */}
        {sections.length > 0 && (
          <div className="mt-3 space-y-2">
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
                      "inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 font-mono text-[11px] transition-colors",
                      option.isClosed
                        ? "cursor-not-allowed border-border bg-surface-subtle/60 text-subtle line-through"
                        : isSelected
                          ? "cursor-pointer border-maroon bg-maroon text-white"
                          : "cursor-pointer border-border bg-background text-muted hover:border-border-strong hover:text-foreground",
                    ].join(" ")}
                  >
                    <span className="font-semibold">{option.section}</span>
                    <span
                      className={
                        isSelected
                          ? "text-[10px] text-white/75"
                          : "text-[10px] text-subtle"
                      }
                    >
                      {option.isClosed
                        ? "Full"
                        : `${option.slotsOpen}/${option.maxStudents}`}
                    </span>
                  </button>
                );
              })}
            </div>

            {activeSection && (
              <p className="text-xs leading-relaxed text-muted">
                {activeSection.schedule}
                {activeSection.room && (
                  <span className="font-mono text-[11px] text-subtle">
                    {" "}
                    · {activeSection.room}
                  </span>
                )}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Row 4: Action Button */}
      <motion.button
        type="button"
        onClick={handleToggleEnrollment}
        whileTap={shouldReduceMotion ? undefined : { scale: 0.985 }}
        transition={transitions.springSnappy}
        aria-pressed={isEnrolled}
        className={[
          "flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-maroon",
          isEnrolled
            ? "border border-maroon-border bg-surface text-maroon hover:bg-maroon hover:text-white"
            : "bg-foreground text-surface hover:bg-maroon",
        ].join(" ")}
      >
        {isEnrolled ? (
          <Check className="h-3.5 w-3.5 shrink-0" />
        ) : (
          <Plus className="h-3.5 w-3.5 shrink-0" />
        )}
        <span>{isEnrolled ? "Enrolled (Click to Drop)" : "Enroll Now"}</span>
      </motion.button>
    </motion.article>
  );
}
