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
        {/* Top Institution Bar with Optional Live CIT-U WITS Sync */}
        <header className="border-b border-border bg-surface/85 backdrop-blur-sm">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className="h-2.5 w-2.5 rounded-full bg-maroon"
              />
              <span className="font-mono text-xs font-semibold tracking-tight text-foreground">
                CIT-U · ENROLLMENT
              </span>
              <span className="hidden text-xs text-subtle md:inline">
                / Study Load Checkout
              </span>
            </div>

            <WitsConnectButton />
          </div>
        </header>

        <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
          {/* Page Heading */}
          <div className="mb-7 max-w-2xl">
            <p className="font-mono text-xs font-medium uppercase tracking-[0.1em] text-maroon">
              CIT-U Course Load Planner
            </p>
            <h1 className="mt-2 text-2xl font-semibold tracking-[-0.025em] text-foreground sm:text-4xl">
              Pick sections, preview schedule &amp; check out.
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-muted sm:text-base">
              Choose your preferred section for each CIT-U BS CpE course—or
              connect your CIT-U WITS account to pull live offerings directly
              from CIT-U.
            </p>
          </div>

          {/* Two-column Enrollment Checkout Layout */}
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
            {/* Left Column: Search/Live WITS + Course Cards */}
            <div className="min-w-0 space-y-5">
              <LoadSummaryBar />

              <section
                aria-label="CIT-U CPE courses"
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

            {/* Right Column: Sticky Enrollment Checkout Slip */}
            <EnrollmentCheckout />
          </div>

          {/* Full-Width Amie-Inspired Weekly Schedule */}
          <div className="mt-8">
            <WeeklyScheduleGrid />
          </div>

          {/* Quiet Footer */}
          <footer className="mt-12 flex flex-col items-start justify-between gap-2 border-t border-border pt-6 text-xs text-subtle sm:flex-row sm:items-center">
            <p>
              Cebu Institute of Technology – University · Unofficial Study Load
              Checkout
            </p>
            <p className="font-mono text-[11px]">
              AY 2026–2027 · BS Computer Engineering
            </p>
          </footer>
        </main>
      </div>
    </CourseLoadProvider>
  );
}
