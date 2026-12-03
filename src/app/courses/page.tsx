import Image from "next/image";
import CourseCard from "@/components/CourseCard";
import { CourseLoadProvider } from "@/components/CourseLoadProvider";
import EnrollmentCheckout from "@/components/EnrollmentCheckout";
import LoadSummaryBar from "@/components/LoadSummaryBar";
import WeeklyScheduleGrid from "@/components/WeeklyScheduleGrid";
import WitsConnectButton from "@/components/WitsConnectButton";
import { CORE_CPE_COURSES } from "@/data/cituCourses";

export default function CoursesPage() {
  return (
    <CourseLoadProvider>
      <div className="flex-1 bg-background">
        {/* Keyboard Skip Link */}
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-maroon focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
        >
          Skip to main content
        </a>

        {/* Official CIT-U Header Bar */}
        <header className="sticky top-0 z-30 border-b border-border bg-surface/95 backdrop-blur-sm">
          <div className="h-[3px] w-full bg-maroon" />
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-3">
              <Image
                src="/cit-logo.png"
                alt="Cebu Institute of Technology – University"
                width={205}
                height={40}
                priority
                className="hidden h-8 w-auto sm:block"
              />
              <div className="flex items-center gap-2 sm:hidden">
                <Image
                  src="/cit-seal.png"
                  alt="CIT-U Seal"
                  width={28}
                  height={28}
                  priority
                  className="h-7 w-7"
                />
                <span className="font-mono text-xs font-semibold tracking-tight text-maroon">
                  CIT-U
                </span>
              </div>
              <span
                aria-hidden="true"
                className="hidden h-4 w-px bg-border sm:inline-block"
              />
              <span className="hidden text-xs font-medium text-muted md:inline">
                College of Engineering &amp; Architecture
              </span>
            </div>

            <WitsConnectButton />
          </div>
        </header>

        <main
          id="main-content"
          className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10"
        >
          {/* Plain, Direct Page Header — Equal Edges */}
          <div className="mb-8 flex flex-col justify-between gap-3 border-b border-border pb-6 sm:flex-row sm:items-end">
            <div>
              <h1 className="text-2xl font-bold tracking-[-0.025em] text-foreground sm:text-[32px] sm:leading-tight">
                BSCpE Course Load Planner
              </h1>
              <p className="mt-1.5 text-sm text-muted">
                Select sections, check schedule conflicts, and confirm your
                study load.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-muted">
              <span className="rounded-md border border-border bg-surface px-2.5 py-1">
                AY 2026–2027 · 1st Sem
              </span>
              <span className="rounded-md border border-border bg-surface px-2.5 py-1">
                24-Unit Cap
              </span>
            </div>
          </div>

          {/* Primary Workspace: Courses + Sticky Study Load Slip */}
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_348px]">
            <div className="min-w-0 space-y-4">
              <LoadSummaryBar />

              <section
                aria-label="CIT-U BSCpE courses"
                className="grid grid-cols-1 gap-4 sm:grid-cols-2"
              >
                {CORE_CPE_COURSES.map((course, index) => (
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
                    index={index}
                  />
                ))}
              </section>
            </div>

            <EnrollmentCheckout />
          </div>

          {/* Full-Width Weekly Class Schedule */}
          <div className="mt-10 border-t border-border pt-8">
            <WeeklyScheduleGrid />
          </div>

          {/* Institutional Footer — Equal Edges */}
          <footer className="mt-12 flex flex-col items-start justify-between gap-3 border-t border-border pt-6 text-xs text-subtle sm:flex-row sm:items-center">
            <div className="flex items-center gap-2.5">
              <Image
                src="/cit-seal.png"
                alt="CIT-U Seal"
                width={20}
                height={20}
                className="h-5 w-5"
              />
              <p>
                Cebu Institute of Technology – University · N. Bacalso Ave.,
                Cebu City
              </p>
            </div>
            <p className="font-mono text-[11px]">
              BSCpE Curriculum · Unofficial Study Load Tool
            </p>
          </footer>
        </main>
      </div>
    </CourseLoadProvider>
  );
}
