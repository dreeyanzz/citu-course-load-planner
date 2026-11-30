"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  parseWitsDays,
  parseWitsTimeRange,
  type CituCourse,
  type CourseSectionOption,
  type ScheduleSlot,
} from "@/data/cituCourses";
import {
  extensionLogin,
  extensionRequest,
  isWildcatExtensionActive,
} from "@/lib/wildcatExtension";

export type FilterMode = "all" | "enrolled" | "available";

export interface EnrolledCourseEntry {
  code: string;
  title: string;
  units: number;
  lecUnits: number;
  labUnits: number;
  section?: string;
  schedule?: string;
  room?: string;
  faculty?: string;
  slots?: ScheduleSlot[];
}

export interface ScheduleConflict {
  courseA: string;
  courseB: string;
  day: string;
}

export interface CheckoutReceipt {
  referenceNo: string;
  confirmedAt: string;
  courses: EnrolledCourseEntry[];
  totalUnits: number;
  totalLecUnits: number;
  totalLabUnits: number;
}

export interface WitsCatalogItem {
  idCourse: number;
  courseCode: string;
  courseName: string;
  units?: number;
}

export interface WitsSessionState {
  sid: string;
  studentName: string;
  idBranch: number;
  idDepartment: number;
  idAcademicYear: number;
  idTerm: number;
  periodLabel: string;
}

interface CourseLoadContextValue {
  enrolledCourses: EnrolledCourseEntry[];
  enrolledCount: number;
  enrolledUnits: number;
  enrolledLecUnits: number;
  enrolledLabUnits: number;
  conflicts: ScheduleConflict[];
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  filterMode: FilterMode;
  setFilterMode: (mode: FilterMode) => void;
  checkoutReceipt: CheckoutReceipt | null;
  confirmEnrollment: () => void;
  closeReceipt: () => void;
  subscribeDrop: (code: string, listener: () => void) => () => void;
  syncCourseEnrollment: (
    course: EnrolledCourseEntry,
    isEnrolled: boolean
  ) => void;
  dropCourseByCode: (code: string) => void;
  clearAllEnrolled: () => void;
  // Live CIT-U WITS dynamic integration (extension-aware)
  isExtensionAvailable: boolean;
  recheckExtension: () => boolean;
  witsSession: WitsSessionState | null;
  witsCatalog: WitsCatalogItem[];
  liveCourses: CituCourse[];
  loadingLiveCode: string | null;
  witsError: string | null;
  connectWits: (userId: string, password: string) => Promise<void>;
  disconnectWits: () => void;
  fetchLiveCourseOfferings: (item: WitsCatalogItem) => Promise<void>;
}

const CourseLoadContext = createContext<CourseLoadContextValue | null>(null);

function detectScheduleConflicts(
  courses: EnrolledCourseEntry[]
): ScheduleConflict[] {
  const conflicts: ScheduleConflict[] = [];
  const seen = new Set<string>();

  for (let i = 0; i < courses.length; i++) {
    for (let j = i + 1; j < courses.length; j++) {
      const a = courses[i];
      const b = courses[j];
      if (!a.slots?.length || !b.slots?.length) continue;

      for (const slotA of a.slots) {
        for (const slotB of b.slots) {
          const overlapsTime =
            slotA.startMinutes < slotB.endMinutes &&
            slotB.startMinutes < slotA.endMinutes;
          if (!overlapsTime) continue;

          for (const day of slotA.days) {
            if (slotB.days.includes(day)) {
              const key = `${a.code}|${b.code}|${day}`;
              if (!seen.has(key)) {
                seen.add(key);
                conflicts.push({ courseA: a.code, courseB: b.code, day });
              }
            }
          }
        }
      }
    }
  }

  return conflicts;
}

interface RawWitsScheduleRow {
  day?: string;
  time?: string;
  roomNo?: string;
  lab?: boolean;
  isLab?: boolean;
  type?: string;
}

interface RawWitsOffering {
  id?: number;
  idCourseOffering?: number;
  courseSection?: string;
  faculty?: string;
  maxStudents?: number;
  enrolled?: number;
  assessed?: number;
  isClosed?: string;
  reserved?: string;
  units?: number;
  schedule?: RawWitsScheduleRow[];
}

function mapRawWitsOfferings(
  item: WitsCatalogItem,
  rawOfferings: RawWitsOffering[],
  periodLabel: string
): CituCourse {
  const sections: CourseSectionOption[] = rawOfferings.map((off, idx) => {
    const occupied = (off.assessed ?? 0) + (off.enrolled ?? 0);
    const maxStudents = off.maxStudents ?? 40;
    const slotsOpen = Math.max(0, maxStudents - occupied);
    const isClosed =
      off.isClosed === "Y" || off.reserved === "Y" || slotsOpen === 0;

    const scheduleParts: string[] = [];
    const rooms = new Set<string>();
    const parsedSlots: ScheduleSlot[] = [];

    for (const row of off.schedule ?? []) {
      const dayStr = row.day?.trim() || "TBA";
      const timeStr = row.time?.trim() || "TBA";
      const roomStr = row.roomNo?.trim() || "TBA";
      if (roomStr !== "TBA") rooms.add(roomStr);
      scheduleParts.push(`${dayStr} ${timeStr}`);

      const days = parseWitsDays(dayStr);
      const timeRange = parseWitsTimeRange(timeStr);
      if (days.length > 0 && timeRange) {
        const isLab = Boolean(row.lab || row.isLab || row.type === "LAB");
        parsedSlots.push({
          days,
          startMinutes: timeRange.startMinutes,
          endMinutes: timeRange.endMinutes,
          room: roomStr,
          type: isLab ? "LAB" : "LEC",
        });
      }
    }

    return {
      id: String(off.idCourseOffering ?? off.id ?? `${item.idCourse}-${idx}`),
      section: off.courseSection?.trim() || `S${idx + 1}`,
      schedule:
        scheduleParts.length > 0 ? scheduleParts.join(" · ") : "Schedule TBA",
      room: rooms.size > 0 ? Array.from(rooms).join(" / ") : "TBA",
      faculty: off.faculty?.trim() || "Instructor TBA",
      slotsOpen,
      maxStudents,
      isClosed,
      slots: parsedSlots,
    };
  });

  const inferredUnits =
    rawOfferings.find((o) => typeof o.units === "number" && o.units > 0)
      ?.units ??
    item.units ??
    3;

  return {
    id: `wits-${item.idCourse}`,
    code: item.courseCode,
    title: item.courseName,
    units: inferredUnits,
    lecUnits: inferredUnits,
    labUnits: 0,
    prerequisites: [],
    term: periodLabel,
    sections,
  };
}

export function CourseLoadProvider({ children }: { children: ReactNode }) {
  const [enrolledMap, setEnrolledMap] = useState<
    Record<string, EnrolledCourseEntry>
  >({});
  const [searchQuery, setSearchQuery] = useState("");
  const [filterMode, setFilterMode] = useState<FilterMode>("all");
  const [checkoutReceipt, setCheckoutReceipt] =
    useState<CheckoutReceipt | null>(null);

  // Live WITS state (only activated when the Wildcat One companion extension is detected)
  const [isExtensionAvailable, setIsExtensionAvailable] = useState(false);
  const [witsSession, setWitsSession] = useState<WitsSessionState | null>(null);
  const [witsCatalog, setWitsCatalog] = useState<WitsCatalogItem[]>([]);
  const [liveCourses, setLiveCourses] = useState<CituCourse[]>([]);
  const [loadingLiveCode, setLoadingLiveCode] = useState<string | null>(null);
  const [witsError, setWitsError] = useState<string | null>(null);

  const recheckExtension = useCallback(() => {
    if (isWildcatExtensionActive()) {
      setIsExtensionAvailable(true);
      return true;
    }
    return isExtensionAvailable;
  }, [isExtensionAvailable]);

  useEffect(() => {
    const check = () => {
      if (isWildcatExtensionActive()) {
        setIsExtensionAvailable(true);
        return true;
      }
      return false;
    };

    if (check()) return;

    const onReady = () => {
      check();
    };
    window.addEventListener("wildcat-extension-ready", onReady);

    const observer = new MutationObserver(() => {
      if (check()) observer.disconnect();
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-wildcat-extension"],
    });
    const timer = setTimeout(() => observer.disconnect(), 4000);
    return () => {
      clearTimeout(timer);
      observer.disconnect();
      window.removeEventListener("wildcat-extension-ready", onReady);
    };
  }, []);

  const dropListenersRef = useRef<Map<string, Set<() => void>>>(new Map());

  const subscribeDrop = useCallback((code: string, listener: () => void) => {
    const existing = dropListenersRef.current.get(code) ?? new Set();
    existing.add(listener);
    dropListenersRef.current.set(code, existing);

    return () => {
      const set = dropListenersRef.current.get(code);
      if (!set) return;
      set.delete(listener);
      if (set.size === 0) {
        dropListenersRef.current.delete(code);
      }
    };
  }, []);

  const syncCourseEnrollment = useCallback(
    (course: EnrolledCourseEntry, isEnrolled: boolean) => {
      setEnrolledMap((prev) => {
        if (isEnrolled) {
          return { ...prev, [course.code]: course };
        }
        const next = { ...prev };
        delete next[course.code];
        return next;
      });
    },
    []
  );

  const dropCourseByCode = useCallback((code: string) => {
    setEnrolledMap((prev) => {
      if (!(code in prev)) return prev;
      const next = { ...prev };
      delete next[code];
      return next;
    });
    dropListenersRef.current.get(code)?.forEach((listener) => listener());
  }, []);

  const clearAllEnrolled = useCallback(() => {
    setEnrolledMap({});
    dropListenersRef.current.forEach((listeners) => {
      listeners.forEach((listener) => listener());
    });
  }, []);

  const connectWits = useCallback(async (userId: string, password: string) => {
    setWitsError(null);

    let loginRes;
    try {
      loginRes = await extensionLogin(userId, password);
    } catch (err) {
      throw new Error(
        `[Login] ${err instanceof Error ? err.message : "Request failed"}. Try reloading the Wildcat One extension in chrome://extensions and refreshing this page.`
      );
    }

    const token = loginRes?.data?.token ?? loginRes?.data?.sid;
    if (loginRes?.status === 401) {
      throw new Error(
        "Invalid CIT-U WITS credentials. Please check your ID and password."
      );
    }
    if (!token || (loginRes?.status && loginRes.status >= 400)) {
      throw new Error(
        `[Login HTTP ${loginRes?.status ?? "?"}] ${loginRes?.data?.message || "Could not sign in to CIT-U WITS."}`
      );
    }

    const info = (loginRes.data?.userInfo ?? {}) as {
      userId?: string | number;
      studentId?: number;
      fullName?: string;
      idBranch?: number;
      branchId?: number;
      idDepartment?: number;
      departmentId?: number;
    };

    // Fetch full student profile to resolve real idBranch & idDepartment
    const profileUserId = info.userId ?? userId;
    let studentInfoRes;
    try {
      studentInfoRes = await extensionRequest<{
        items?: {
          idBranch?: number;
          branchId?: number;
          idDepartment?: number;
          departmentId?: number;
          fullName?: string;
          studentFullName?: string;
        };
        message?: string;
      }>("GET", "app", `/api/user/student/${profileUserId}/info`, null, token);
    } catch (err) {
      throw new Error(
        `[Profile] ${err instanceof Error ? err.message : "Failed to fetch student profile."}`
      );
    }

    const studentProfile = studentInfoRes?.data?.items ?? {};
    const idBranch = Number(
      studentProfile.idBranch ??
        studentProfile.branchId ??
        info.idBranch ??
        info.branchId ??
        0
    );
    const idDepartment = Number(
      studentProfile.idDepartment ??
        studentProfile.departmentId ??
        info.idDepartment ??
        info.departmentId ??
        0
    );

    if (!idBranch || !idDepartment) {
      throw new Error(
        `[Profile HTTP ${studentInfoRes?.status ?? "?"}] Signed in, but could not resolve branch/department (${studentInfoRes?.data?.message || "missing idBranch/idDepartment"}).`
      );
    }

    // Fetch active CIT-U academic year and term via extension bridge
    const periodRes = await extensionRequest<{
      items?: {
        academicYear?: { id?: number; yearFrom?: number; yearTo?: number };
        term?: { id?: number; name?: string };
      };
      message?: string;
    }>(
      "POST",
      "app",
      "/api/preenrollmentconfig/defaultacademicyearterm/branchid/departmentid",
      { idBranch, idDepartment },
      token
    );

    const item = periodRes?.data?.items ?? {};
    const idAcademicYear = Number(item?.academicYear?.id ?? 0);
    const idTerm = Number(item?.term?.id ?? 0);

    if (!idAcademicYear || !idTerm) {
      throw new Error(
        `[Term HTTP ${periodRes?.status ?? "?"}] Could not resolve active CIT-U term (${periodRes?.data?.message || "missing academicYear/term"}).`
      );
    }

    const yearLabel =
      item?.academicYear?.yearFrom && item?.academicYear?.yearTo
        ? `${item.academicYear.yearFrom}–${item.academicYear.yearTo}`
        : `AY ${idAcademicYear}`;
    const termLabel = item?.term?.name ?? "Active Term";
    const periodLabel = `${yearLabel} · ${termLabel}`;

    // Fetch live CIT-U course catalog for the active term
    const catalogRes = await extensionRequest<{
      items?: WitsCatalogItem[];
      message?: string;
    }>(
      "POST",
      "app",
      "/api/program/acadyear/term/coursecode",
      { idAcademicYear, idTerm },
      token
    );
    if (catalogRes?.status && catalogRes.status >= 400) {
      throw new Error(
        `[Catalog HTTP ${catalogRes.status}] Could not load course catalog (${catalogRes?.data?.message || "request failed"}).`
      );
    }
    const items: WitsCatalogItem[] = Array.isArray(catalogRes?.data?.items)
      ? catalogRes.data.items
      : [];

    // Clear static default selections when entering Live CIT-U WITS mode
    setEnrolledMap({});
    dropListenersRef.current.forEach((listeners) => {
      listeners.forEach((listener) => listener());
    });
    setFilterMode("all");
    setSearchQuery("");

    setWitsSession({
      sid: token,
      studentName:
        studentProfile.studentFullName ||
        studentProfile.fullName ||
        info.fullName ||
        userId,
      idBranch,
      idDepartment,
      idAcademicYear,
      idTerm,
      periodLabel,
    });
    setWitsCatalog(items);
  }, []);

  const disconnectWits = useCallback(() => {
    setEnrolledMap({});
    dropListenersRef.current.forEach((listeners) => {
      listeners.forEach((listener) => listener());
    });
    setFilterMode("all");
    setSearchQuery("");
    setWitsSession(null);
    setWitsCatalog([]);
    setLiveCourses([]);
    setWitsError(null);
  }, []);

  const fetchLiveCourseOfferings = useCallback(
    async (item: WitsCatalogItem) => {
      if (!witsSession) return;
      setLoadingLiveCode(item.courseCode);
      setWitsError(null);

      try {
        const res = await extensionRequest<{
          items?: { courseOfferings?: RawWitsOffering[] };
        }>(
          "POST",
          "student",
          "/api/courseoffering/search",
          {
            idBranch: witsSession.idBranch,
            idProgram: null,
            idYearLevel: null,
            idAcademicYear: witsSession.idAcademicYear,
            idTerm: witsSession.idTerm,
            idSectionBlock: null,
            idCourse: item.idCourse,
            courseTitle: "",
          },
          witsSession.sid
        );

        const rawOfferings: RawWitsOffering[] =
          res?.data?.items?.courseOfferings ?? [];

        if (res?.status !== 200 || rawOfferings.length === 0) {
          setWitsError(
            `No live sections found for ${item.courseCode} this term.`
          );
          return;
        }

        const mapped = mapRawWitsOfferings(
          item,
          rawOfferings,
          witsSession.periodLabel
        );

        setLiveCourses((prev) => {
          const exists = prev.some((c) => c.code === mapped.code);
          if (exists) {
            return prev.map((c) => (c.code === mapped.code ? mapped : c));
          }
          return [mapped, ...prev];
        });
      } catch {
        setWitsError(`Failed to load live sections for ${item.courseCode}.`);
      } finally {
        setLoadingLiveCode(null);
      }
    },
    [witsSession]
  );

  const enrolledCourses = useMemo(
    () => Object.values(enrolledMap),
    [enrolledMap]
  );

  const stats = useMemo(() => {
    return {
      enrolledCount: enrolledCourses.length,
      enrolledUnits: enrolledCourses.reduce((sum, item) => sum + item.units, 0),
      enrolledLecUnits: enrolledCourses.reduce(
        (sum, item) => sum + item.lecUnits,
        0
      ),
      enrolledLabUnits: enrolledCourses.reduce(
        (sum, item) => sum + item.labUnits,
        0
      ),
      conflicts: detectScheduleConflicts(enrolledCourses),
    };
  }, [enrolledCourses]);

  const confirmEnrollment = useCallback(() => {
    if (enrolledCourses.length === 0) return;
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const now = new Date();
    const formattedDate = now.toLocaleString("en-PH", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });

    setCheckoutReceipt({
      referenceNo: `CITU-2627-${randomSuffix}`,
      confirmedAt: formattedDate,
      courses: enrolledCourses,
      totalUnits: stats.enrolledUnits,
      totalLecUnits: stats.enrolledLecUnits,
      totalLabUnits: stats.enrolledLabUnits,
    });
  }, [enrolledCourses, stats]);

  const closeReceipt = useCallback(() => {
    setCheckoutReceipt(null);
  }, []);

  const value = useMemo<CourseLoadContextValue>(
    () => ({
      enrolledCourses,
      ...stats,
      searchQuery,
      setSearchQuery,
      filterMode,
      setFilterMode,
      checkoutReceipt,
      confirmEnrollment,
      closeReceipt,
      subscribeDrop,
      syncCourseEnrollment,
      dropCourseByCode,
      clearAllEnrolled,
      isExtensionAvailable,
      recheckExtension,
      witsSession,
      witsCatalog,
      liveCourses,
      loadingLiveCode,
      witsError,
      connectWits,
      disconnectWits,
      fetchLiveCourseOfferings,
    }),
    [
      enrolledCourses,
      stats,
      searchQuery,
      filterMode,
      checkoutReceipt,
      confirmEnrollment,
      closeReceipt,
      subscribeDrop,
      syncCourseEnrollment,
      dropCourseByCode,
      clearAllEnrolled,
      isExtensionAvailable,
      recheckExtension,
      witsSession,
      witsCatalog,
      liveCourses,
      loadingLiveCode,
      witsError,
      connectWits,
      disconnectWits,
      fetchLiveCourseOfferings,
    ]
  );

  return (
    <CourseLoadContext.Provider value={value}>
      {children}
    </CourseLoadContext.Provider>
  );
}

export function useCourseLoad() {
  return useContext(CourseLoadContext);
}
