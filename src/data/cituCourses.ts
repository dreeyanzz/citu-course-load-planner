export type DayCode = "M" | "T" | "W" | "TH" | "F" | "S";

export interface ScheduleSlot {
  days: DayCode[];
  startMinutes: number; // minutes from midnight, e.g. 630 = 10:30 AM
  endMinutes: number;
  room?: string;
  type?: "LEC" | "LAB";
}

export interface CourseSectionOption {
  id: string;
  section: string;
  schedule: string;
  room: string;
  faculty?: string;
  slotsOpen: number;
  maxStudents: number;
  isClosed?: boolean;
  slots: ScheduleSlot[];
}

export interface CituCourse {
  id: string;
  code: string;
  title: string;
  units: number;
  lecUnits: number;
  labUnits: number;
  prerequisites: string[];
  term: string;
  sections: CourseSectionOption[];
}

// Parse WITS day strings like "MWF", "TTH", "M", "TH", "T / F" into DayCode[]
export function parseWitsDays(rawDay: string): DayCode[] {
  const upper = rawDay.toUpperCase().replace(/[^A-Z]/g, "");
  const days: DayCode[] = [];
  let i = 0;
  while (i < upper.length) {
    if (upper.slice(i, i + 2) === "TH") {
      days.push("TH");
      i += 2;
      continue;
    }
    const ch = upper[i];
    if (ch === "M" || ch === "T" || ch === "W" || ch === "F" || ch === "S") {
      days.push(ch);
    }
    i += 1;
  }
  return Array.from(new Set(days));
}

// Parse time strings like "10:30 AM - 1:30 PM" into { startMinutes, endMinutes }
export function parseWitsTimeRange(
  rawTime: string
): { startMinutes: number; endMinutes: number } | null {
  const match = rawTime.match(
    /(\d{1,2}):(\d{2})\s*(AM|PM)\s*[-–]\s*(\d{1,2}):(\d{2})\s*(AM|PM)/i
  );
  if (!match) return null;

  const toMinutes = (hStr: string, mStr: string, meridiem: string) => {
    let h = Number(hStr) % 12;
    if (meridiem.toUpperCase() === "PM") h += 12;
    return h * 60 + Number(mStr);
  };

  const startMinutes = toMinutes(match[1], match[2], match[3]);
  const endMinutes = toMinutes(match[4], match[5], match[6]);
  if (endMinutes <= startMinutes) return null;
  return { startMinutes, endMinutes };
}

// Required 4 CIT-U BS CpE courses (authentic WITS schedules & selectable sections)
export const CORE_CPE_COURSES: CituCourse[] = [
  {
    id: "citu-cpepe361-sd",
    code: "CPEPE361/SD",
    title: "Software Development 1",
    units: 3,
    lecUnits: 2,
    labUnits: 1,
    prerequisites: ["CPE262", "CPE264"],
    term: "3rd Year · 1st Sem",
    sections: [
      {
        id: "cpepe361-h1",
        section: "H1",
        schedule: "Mon 3:00–6:00 PM · Thu 3:00–5:00 PM",
        room: "GLE603 / GLE703",
        faculty: "Mr. Tampus, Mervin John C",
        slotsOpen: 14,
        maxStudents: 40,
        slots: [
          { days: ["M"], startMinutes: 15 * 60, endMinutes: 18 * 60, room: "GLE603", type: "LAB" },
          { days: ["TH"], startMinutes: 15 * 60, endMinutes: 17 * 60, room: "GLE703", type: "LEC" },
        ],
      },
      {
        id: "cpepe361-h2",
        section: "H2",
        schedule: "Tue 1:30–4:30 PM · Fri 1:30–3:30 PM",
        room: "GLE603 / GLE703",
        faculty: "Mr. Tampus, Mervin John C",
        slotsOpen: 9,
        maxStudents: 40,
        slots: [
          { days: ["T"], startMinutes: 13 * 60 + 30, endMinutes: 16 * 60 + 30, room: "GLE603", type: "LAB" },
          { days: ["F"], startMinutes: 13 * 60 + 30, endMinutes: 15 * 60 + 30, room: "GLE703", type: "LEC" },
        ],
      },
    ],
  },
  {
    id: "citu-cpe363",
    code: "CPE363",
    title: "Software Design",
    units: 4,
    lecUnits: 3,
    labUnits: 1,
    prerequisites: ["CPE264"],
    term: "3rd Year · 1st Sem",
    sections: [
      {
        id: "cpe363-h1",
        section: "H1",
        schedule: "Mon / Thu 10:30 AM–1:30 PM",
        room: "GLE604 / GLE704",
        faculty: "Mr. Tampus, Mervin John C",
        slotsOpen: 14,
        maxStudents: 40,
        slots: [
          { days: ["M"], startMinutes: 10 * 60 + 30, endMinutes: 13 * 60 + 30, room: "GLE604", type: "LAB" },
          { days: ["TH"], startMinutes: 10 * 60 + 30, endMinutes: 13 * 60 + 30, room: "GLE704", type: "LEC" },
        ],
      },
      {
        id: "cpe363-h2",
        section: "H2",
        schedule: "Wed / Sat 7:30–10:30 AM",
        room: "GLE604 / GLE704",
        faculty: "Engr. Villanueva, Carlos D.",
        slotsOpen: 18,
        maxStudents: 40,
        slots: [
          { days: ["W"], startMinutes: 7 * 60 + 30, endMinutes: 10 * 60 + 30, room: "GLE604", type: "LAB" },
          { days: ["S"], startMinutes: 7 * 60 + 30, endMinutes: 10 * 60 + 30, room: "GLE704", type: "LEC" },
        ],
      },
    ],
  },
  {
    id: "citu-cpe361",
    code: "CPE361",
    title: "Logic Circuits and Design",
    units: 4,
    lecUnits: 3,
    labUnits: 1,
    prerequisites: ["ECE204", "ECE254"],
    term: "3rd Year · 1st Sem",
    sections: [
      {
        id: "cpe361-h1",
        section: "H1",
        schedule: "Tue / Fri 10:30 AM–1:30 PM",
        room: "GLE704",
        faculty: "Ms. Cortes, Stephanie Grace V.",
        slotsOpen: 9,
        maxStudents: 40,
        slots: [
          { days: ["T"], startMinutes: 10 * 60 + 30, endMinutes: 13 * 60 + 30, room: "GLE704", type: "LEC" },
          { days: ["F"], startMinutes: 10 * 60 + 30, endMinutes: 13 * 60 + 30, room: "GLE704", type: "LAB" },
        ],
      },
      {
        id: "cpe361-h2",
        section: "H2",
        schedule: "Mon / Wed 1:30–4:30 PM",
        room: "GLE404",
        faculty: "Engr. Bautista, Elena R.",
        slotsOpen: 11,
        maxStudents: 40,
        slots: [
          { days: ["M"], startMinutes: 13 * 60 + 30, endMinutes: 16 * 60 + 30, room: "GLE404", type: "LEC" },
          { days: ["W"], startMinutes: 13 * 60 + 30, endMinutes: 16 * 60 + 30, room: "GLE404", type: "LAB" },
        ],
      },
    ],
  },
  {
    id: "citu-cpe463",
    code: "CPE463",
    title: "Computer Architecture and Organization",
    units: 4,
    lecUnits: 3,
    labUnits: 1,
    prerequisites: ["CPE366"],
    term: "4th Year · 1st Sem",
    sections: [
      {
        id: "cpe463-h1",
        section: "H1",
        schedule: "Tue / Thu 7:30–10:30 AM",
        room: "GLE703",
        faculty: "Mr. Semblante, Julian N",
        slotsOpen: 16,
        maxStudents: 40,
        slots: [
          { days: ["T"], startMinutes: 7 * 60 + 30, endMinutes: 10 * 60 + 30, room: "GLE703", type: "LEC" },
          { days: ["TH"], startMinutes: 7 * 60 + 30, endMinutes: 10 * 60 + 30, room: "GLE703", type: "LAB" },
        ],
      },
      {
        id: "cpe463-h2",
        section: "H2",
        schedule: "Wed / Fri 3:00–6:00 PM",
        room: "GLE704",
        faculty: "Engr. Alonzo, Marco V.",
        slotsOpen: 6,
        maxStudents: 40,
        slots: [
          { days: ["W"], startMinutes: 15 * 60, endMinutes: 18 * 60, room: "GLE704", type: "LEC" },
          { days: ["F"], startMinutes: 15 * 60, endMinutes: 18 * 60, room: "GLE704", type: "LAB" },
        ],
      },
    ],
  },
];
