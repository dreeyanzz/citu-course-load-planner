"use client";

import { LayoutGroup, motion, useReducedMotion } from "framer-motion";
import { Loader2, Plus, Search, Sparkles, X } from "lucide-react";
import { useMemo, useState } from "react";
import {
  useCourseLoad,
  type FilterMode,
} from "@/components/CourseLoadProvider";
import CourseCard from "@/components/CourseCard";
import { transitions } from "@/lib/transitions";

const STATUS_TABS: { id: FilterMode; label: string }[] = [
  { id: "all", label: "All" },
  { id: "enrolled", label: "Enrolled" },
  { id: "available", label: "Available" },
];

const QUICK_PICKS = ["CPEPE361", "CPE363", "CPE361", "CPE463"];

export default function LoadSummaryBar() {
  const load = useCourseLoad();
  const shouldReduceMotion = useReducedMotion();
  const [liveQuery, setLiveQuery] = useState("");

  const witsMatches = useMemo(() => {
    const catalog = load?.witsCatalog ?? [];
    if (!liveQuery.trim()) return [];
    const q = liveQuery.trim().toLowerCase();
    return catalog.filter(
      (c) =>
        c.courseCode.toLowerCase().includes(q) ||
        c.courseName.toLowerCase().includes(q)
    );
  }, [load?.witsCatalog, liveQuery]);

  const quickPickItems = useMemo(() => {
    const catalog = load?.witsCatalog ?? [];
    return QUICK_PICKS.map((prefix) =>
      catalog.find((c) =>
        c.courseCode.toUpperCase().startsWith(prefix.toUpperCase())
      )
    ).filter((item): item is NonNullable<typeof item> => Boolean(item));
  }, [load?.witsCatalog]);

  if (!load) return null;

  const {
    searchQuery,
    setSearchQuery,
    filterMode,
    setFilterMode,
    witsSession,
    witsCatalog,
    liveCourses,
    loadingLiveCode,
    witsError,
    fetchLiveCourseOfferings,
  } = load;

  // MODE 2: Live CIT-U WITS Mode (single unified search + status tabs + live cards only)
  if (witsSession) {
    return (
      <div className="space-y-4">
        <section
          aria-label="Live CIT-U WITS course search"
          className="rounded-xl border border-maroon-border bg-surface p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-maroon">
              Live CIT-U WITS · {witsSession.periodLabel}
            </p>
            <span className="font-mono text-[11px] text-subtle">
              {witsCatalog.length.toLocaleString()} live courses
            </span>
          </div>

          <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle" />
              <input
                type="text"
                value={liveQuery}
                onChange={(e) => setLiveQuery(e.target.value)}
                placeholder="Search any CIT-U course (e.g. CPE363, CSIT221, MATH137)..."
                aria-label="Search live CIT-U courses"
                className="w-full rounded-lg border border-border bg-background py-2 pl-9 pr-8 text-sm text-foreground placeholder:text-subtle transition-colors focus:border-maroon focus:bg-surface focus:outline-none"
              />
              {liveQuery && (
                <button
                  type="button"
                  onClick={() => setLiveQuery("")}
                  aria-label="Clear live course search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer rounded p-0.5 text-subtle hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {liveCourses.length > 0 && (
              <LayoutGroup id="live-status-tabs">
                <div
                  role="tablist"
                  aria-label="Filter loaded courses by enrollment status"
                  className="inline-flex self-start rounded-lg border border-border bg-surface-subtle p-1 sm:self-auto"
                >
                  {STATUS_TABS.map((option) => {
                    const isActive = filterMode === option.id;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => setFilterMode(option.id)}
                        className={[
                          "relative cursor-pointer rounded-md px-3 py-1 text-xs font-medium transition-colors",
                          isActive
                            ? "text-foreground"
                            : "text-muted hover:text-foreground",
                        ].join(" ")}
                      >
                        {isActive && (
                          <motion.span
                            layoutId="activeLiveFilterPill"
                            transition={
                              shouldReduceMotion
                                ? { duration: 0 }
                                : transitions.springTab
                            }
                            className="absolute inset-0 rounded-md border border-border/70 bg-surface shadow-[0_1px_2px_rgba(25,24,22,0.05)]"
                          />
                        )}
                        <span className="relative z-10">{option.label}</span>
                      </button>
                    );
                  })}
                </div>
              </LayoutGroup>
            )}
          </div>

          {witsMatches.length > 0 && (
            <div className="mt-2.5 overflow-hidden rounded-lg border border-border bg-background/60">
              <div className="border-b border-border/70 bg-surface-subtle/60 px-3 py-1.5 font-mono text-[10.5px] text-subtle">
                {witsMatches.length}{" "}
                {witsMatches.length === 1 ? "course" : "courses"} found
              </div>
              <ul className="max-h-72 divide-y divide-border/70 overflow-y-auto">
                {witsMatches.map((item) => {
                  const isLoading = loadingLiveCode === item.courseCode;
                  return (
                    <li
                      key={item.idCourse}
                      className="flex items-center justify-between gap-3 px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <span className="font-mono font-semibold text-foreground">
                          {item.courseCode}
                        </span>
                        <span className="ml-2 text-muted">
                          {item.courseName}
                        </span>
                      </div>
                      <button
                        type="button"
                        disabled={isLoading}
                        onClick={() => {
                          fetchLiveCourseOfferings(item);
                          setLiveQuery("");
                        }}
                        className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-md border border-maroon-border bg-maroon-tint px-2.5 py-1 font-medium text-maroon transition-colors hover:bg-maroon hover:text-white disabled:opacity-50"
                      >
                        {isLoading ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Plus className="h-3.5 w-3.5" />
                        )}
                        <span>Load Sections</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {witsError && (
            <p className="mt-2.5 text-xs font-medium text-maroon">
              {witsError}
            </p>
          )}
        </section>

        {/* Live WITS course cards or clean quick-pick empty state */}
        {liveCourses.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {liveCourses.map((course, idx) => (
              <CourseCard
                key={course.id}
                code={course.code}
                title={course.title}
                units={course.units}
                lecUnits={course.lecUnits}
                labUnits={course.labUnits}
                prerequisites={course.prerequisites}
                term={course.term}
                sections={course.sections}
                isLiveWits
                index={idx}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-border bg-surface/70 p-6 text-center">
            <Sparkles className="mx-auto h-5 w-5 text-maroon" />
            <p className="mt-2 text-sm font-medium text-foreground">
              Search above to pull live CIT-U sections
            </p>
            <p className="mt-1 text-xs text-muted">
              Real-time schedules, rooms, instructors, and open slot counts load
              directly from CIT-U WITS.
            </p>

            {quickPickItems.length > 0 && (
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                {quickPickItems.map((item) => {
                  const isLoading = loadingLiveCode === item.courseCode;
                  return (
                    <button
                      key={item.idCourse}
                      type="button"
                      disabled={isLoading}
                      onClick={() => fetchLiveCourseOfferings(item)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-surface px-3 py-1.5 font-mono text-xs font-medium text-foreground transition-colors hover:border-maroon-border hover:bg-maroon-tint hover:text-maroon disabled:opacity-50"
                    >
                      {isLoading ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Plus className="h-3.5 w-3.5 text-maroon" />
                      )}
                      <span>{item.courseCode}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  // MODE 1: Default Planner Mode (clean borderless toolbar row — zero box-in-box nesting)
  return (
    <section
      aria-label="Filter courses"
      className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search by code, title, section, or room..."
          aria-label="Filter courses"
          className="min-h-[40px] w-full rounded-md border border-border bg-surface py-2 pl-9 pr-8 text-sm text-foreground placeholder:text-subtle transition-colors focus:border-maroon focus:outline-none"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery("")}
            aria-label="Clear filter"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer rounded p-0.5 text-subtle hover:text-foreground"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      <LayoutGroup id="status-tabs">
        <div
          role="tablist"
          aria-label="Filter courses by enrollment status"
          className="inline-flex self-start rounded-md border border-border bg-surface-subtle p-1 sm:self-auto"
        >
          {STATUS_TABS.map((option) => {
            const isActive = filterMode === option.id;
            return (
              <button
                key={option.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setFilterMode(option.id)}
                className={[
                  "relative min-h-[32px] cursor-pointer rounded px-3 py-1 text-xs font-medium transition-colors",
                  isActive
                    ? "text-foreground"
                    : "text-muted hover:text-foreground",
                ].join(" ")}
              >
                {isActive && (
                  <motion.span
                    layoutId="activeFilterPill"
                    transition={
                      shouldReduceMotion
                        ? { duration: 0 }
                        : transitions.springTab
                    }
                    className="absolute inset-0 rounded border border-border/70 bg-surface shadow-[0_1px_2px_rgba(20,19,18,0.05)]"
                  />
                )}
                <span className="relative z-10">{option.label}</span>
              </button>
            );
          })}
        </div>
      </LayoutGroup>
    </section>
  );
}
