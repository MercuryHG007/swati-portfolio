import { describe, expect, it } from "vitest";
import {
  buildResumeTex,
  escapeLatex,
  formatShowDates,
  groupExhibitionsByVenue,
  latexUrl,
  resumeInputFromContent,
} from "./resume-latex";

const show = (overrides: Partial<Parameters<typeof groupExhibitionsByVenue>[0][number]> = {}) => ({
  title: "A show",
  venue: "Gallery One",
  city: "Delhi",
  startDate: "2024-04-01T00:00:00.000Z",
  ...overrides,
});

describe("escapeLatex", () => {
  it("escapes LaTeX special characters", () => {
    expect(escapeLatex("A & B 100% #1 _x_ {y} $5")).toBe("A \\& B 100\\% \\#1 \\_x\\_ \\{y\\} \\$5");
    expect(escapeLatex("a~b^c")).toBe("a\\textasciitilde{}b\\textasciicircum{}c");
  });

  it("neutralises a backslash without double-escaping the braces it produces", () => {
    expect(escapeLatex("a\\b")).toBe("a\\textbackslash{}b");
    expect(escapeLatex("\\input{secret}")).toBe("\\textbackslash{}input\\{secret\\}");
  });

  it("superscripts ordinals", () => {
    expect(escapeLatex("4th, 22nd and 3rd")).toBe("4\\textsuperscript{th}, 22\\textsuperscript{nd} and 3\\textsuperscript{rd}");
    expect(escapeLatex("Anthem")).toBe("Anthem");
  });

  it("turns straight quotes into curly ones", () => {
    expect(escapeLatex('He said "hi" to \'her\'')).toBe("He said \u201Chi\u201D to \u2018her'");
  });

  it("keeps dashes and curly quotes, drops characters the font cannot show, and flattens newlines", () => {
    expect(escapeLatex("A \u2013 B \u2019s \uD83C\uDFA8 C")).toBe("A \u2013 B \u2019s C");
    expect(escapeLatex("line one\n\nline two")).toBe("line one line two");
  });
});

describe("latexUrl", () => {
  it("only allows web, mail and phone links", () => {
    expect(latexUrl("https://example.com/a")).toBe("https://example.com/a");
    expect(latexUrl("javascript:alert(1)")).toBeNull();
    expect(latexUrl("\\input{x}")).toBeNull();
  });

  it("escapes characters that would break hyperref", () => {
    expect(latexUrl("https://example.com/a?b=1#top&x=100%")).toBe("https://example.com/a?b=1\\#top&x=100\\%");
    expect(latexUrl("https://example.com/}{x")).toBe("https://example.com/\\%7D\\%7Bx");
  });
});

describe("formatShowDates", () => {
  it("formats month and year in UTC", () => {
    expect(formatShowDates("2025-07-01T00:00:00.000Z")).toBe("07/2025");
    expect(formatShowDates(new Date("2023-12-01T00:00:00.000Z"))).toBe("12/2023");
  });

  it("shows a range only when the end month differs", () => {
    expect(formatShowDates("2025-07-01T00:00:00.000Z", "2025-08-01T00:00:00.000Z")).toBe("07/2025 \u2013 08/2025");
    expect(formatShowDates("2025-07-01T00:00:00.000Z", "2025-07-01T00:00:00.000Z")).toBe("07/2025");
  });

  it("returns an empty string for an invalid date", () => {
    expect(formatShowDates("nonsense")).toBe("");
  });
});

describe("groupExhibitionsByVenue", () => {
  it("groups by venue ignoring case and spacing, adding the city to the heading", () => {
    const groups = groupExhibitionsByVenue([
      show({ title: "One" }),
      show({ title: "Two", venue: " gallery one ", startDate: "2023-01-01T00:00:00.000Z" }),
    ]);
    expect(groups).toHaveLength(1);
    expect(groups[0].heading).toBe("Gallery One, Delhi");
    expect(groups[0].shows.map((entry) => entry.title)).toEqual(["One", "Two"]);
  });

  it("does not repeat a city already in the venue name", () => {
    expect(groupExhibitionsByVenue([show({ venue: "Art Gallery, Delhi" })])[0].heading).toBe("Art Gallery, Delhi");
  });

  it("orders venues by their newest show and shows newest first", () => {
    const groups = groupExhibitionsByVenue([
      show({ venue: "Old Venue", title: "Old", startDate: "2022-01-01T00:00:00.000Z" }),
      show({ venue: "New Venue", title: "New A", startDate: "2026-01-01T00:00:00.000Z" }),
      show({ venue: "Old Venue", title: "Old Newer", startDate: "2023-06-01T00:00:00.000Z" }),
      show({ venue: "Mid Venue", title: "Mid", startDate: "2024-01-01T00:00:00.000Z" }),
    ]);
    expect(groups.map((group) => group.heading)).toEqual(["New Venue, Delhi", "Mid Venue, Delhi", "Old Venue, Delhi"]);
    expect(groups[2].shows.map((entry) => entry.title)).toEqual(["Old Newer", "Old"]);
  });

  it("merges shows sharing an edition group at one venue, listing dates oldest first", () => {
    const groups = groupExhibitionsByVenue([
      show({ title: "5th edition", editionGroup: "Mahsu", startDate: "2024-07-01T00:00:00.000Z" }),
      show({
        title: "4th edition",
        editionGroup: " mahsu ",
        editionTitle: "4th\u20137th Annual Exhibition",
        startDate: "2023-05-01T00:00:00.000Z",
      }),
      show({ title: "Other", startDate: "2022-01-01T00:00:00.000Z" }),
    ]);
    expect(groups[0].shows).toEqual([
      { title: "4th\u20137th Annual Exhibition", dates: "05/2023, 07/2024" },
      { title: "Other", dates: "01/2022" },
    ]);
  });

  it("keeps the same edition group at different venues apart and dedupes repeated dates", () => {
    const groups = groupExhibitionsByVenue([
      show({ venue: "A", editionGroup: "g" }),
      show({ venue: "A", editionGroup: "g", title: "again" }),
      show({ venue: "B", editionGroup: "g" }),
    ]);
    expect(groups).toHaveLength(2);
    expect(groups.find((group) => group.heading.startsWith("A"))?.shows).toHaveLength(1);
    expect(groups.find((group) => group.heading.startsWith("A"))?.shows[0].dates).toBe("04/2024");
  });

  it("skips entries without a usable venue or start date", () => {
    expect(groupExhibitionsByVenue([show({ venue: "  " }), show({ startDate: "bad" })])).toEqual([]);
  });
});

describe("buildResumeTex", () => {
  const base = resumeInputFromContent({
    name: "Swati Garg",
    about: {
      tagline: "Artist",
      bio: "Line one.\n\nLine two & more.",
      contactEmail: "me@example.com",
      phone: "+91 96503 57394",
      location: "Ghaziabad",
      socials: { instagram: "https://instagram.com/swati_22022" },
      education: [{ title: "BA", detail: "Uni", date: "1993 \u2013 1996" }, { title: "" }],
      awards: [{ title: "Gold Award", date: "03/2024" }],
    },
    exhibitions: [show({ venue: "R&D Hall", title: "Show #1" })],
    mediums: ["Watercolor", "Acrylic"],
    websiteUrl: "https://www.example.com",
    photoFile: "photo.jpg",
  });

  it("builds a complete document with every section and the contact bar", () => {
    const tex = buildResumeTex(base);
    expect(tex).toContain("\\begin{document}");
    expect(tex).toContain("\\end{document}");
    expect(tex).toContain("\\sectionhead{Education}");
    expect(tex).toContain("\\sectionhead{Working mediums}");
    expect(tex).toContain("\\pill{Watercolor}\\pill{Acrylic}");
    expect(tex).toContain("\\sectionhead{Exhibitions}");
    expect(tex).toContain("\\sectionhead{Honor awards}");
    expect(tex).toContain("\\begin{venue}{R\\&D Hall, Delhi}");
    expect(tex).toContain("\\showitem{Show \\#1}{04/2024}");
    expect(tex).toContain("\\href{mailto:me@example.com}{me@example.com}");
    expect(tex).toContain("+91 96503 57394");
    expect(tex).toContain("instagram.com/swati\\_22022");
    expect(tex).toContain("example.com");
    expect(tex).toContain("includegraphics[width=2.8cm,height=2.8cm]{photo.jpg}");
  });

  it("uses the bio, collapsed to one paragraph, as the summary", () => {
    expect(buildResumeTex(base)).toContain("Line one. Line two \\& more.");
  });

  it("omits empty sections, the photo and missing contact items", () => {
    const tex = buildResumeTex({ name: "Swati Garg" });
    expect(tex).not.toMatch(/\\sectionhead\{/);
    expect(tex).not.toContain("includegraphics");
    expect(tex).not.toContain("\\faEnvelope");
    expect(tex).toContain("Swati Garg");
  });

  it("drops entries without a title and refuses an unsafe photo file name", () => {
    expect(buildResumeTex(base)).not.toContain("\\entry{}");
    expect(buildResumeTex({ ...base, photoFile: "x}\\input{y" })).not.toContain("includegraphics");
  });

  it("falls back to the default tagline and never throws on an empty About", () => {
    const input = resumeInputFromContent({ name: "N", about: null, exhibitions: [], mediums: [] });
    expect(input.tagline).toBe("Watercolor & mixed media artist");
    expect(() => buildResumeTex(input)).not.toThrow();
  });
});
