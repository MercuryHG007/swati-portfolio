// Builds the LaTeX résumé from the site's content. Pure and dependency-free on purpose: scripts/build-resume.mjs
// imports this file directly under Node, so it must not use the "@/" alias or any package.

export type ResumeCvEntry = { title?: string; detail?: string; date?: string };

export type ResumeExhibition = {
  title: string;
  venue: string;
  city?: string;
  startDate: Date | string;
  endDate?: Date | string | null;
  editionGroup?: string;
  editionTitle?: string;
};

export type ResumeInput = {
  name: string;
  tagline?: string;
  summary?: string;
  email?: string;
  phone?: string;
  location?: string;
  instagramUrl?: string;
  websiteUrl?: string;
  // File name of the square photo that ships next to the .tex. Omitted when there is no photo.
  photoFile?: string;
  mediums?: string[];
  education?: ResumeCvEntry[];
  awards?: ResumeCvEntry[];
  achievements?: ResumeCvEntry[];
  exhibitions?: ResumeExhibition[];
};

export type VenueGroup = { heading: string; shows: { title: string; dates: string }[] };

const ALLOWED_CHARS = /[^\n\u0020-\u007E\u00A0-\u017F\u2013\u2014\u2018\u2019\u201C\u201D\u2022\u2026\u20AC]/g;

// Escapes text for pdflatex: special characters, smart quotes, superscript ordinals, and characters the
// engine has no glyph for (which would otherwise abort the build) are dropped.
export function escapeLatex(text: string): string {
  const cleaned = text
    .replace(/[\r\t]+/g, " ")
    .replace(/[\u2010-\u2012]/g, "-")
    .replace(ALLOWED_CHARS, "")
    .replace(/\s*\n\s*/g, " ")
    .replace(/ {2,}/g, " ")
    .trim();
  const escaped = cleaned
    .replace(/\\/g, "\u0001")
    .replace(/[&%$#_{}]/g, (char) => `\\${char}`)
    .replace(/~/g, "\\textasciitilde{}")
    .replace(/\^/g, "\\textasciicircum{}")
    .replace(/\u0001/g, "\\textbackslash{}")
    .replace(/(^|[\s(\u2013\u2014])"/g, "$1\u201C")
    .replace(/"/g, "\u201D")
    .replace(/(^|[\s(\u2013\u2014])'/g, "$1\u2018");
  return escaped.replace(/\b(\d+)(st|nd|rd|th)\b/g, "$1\\textsuperscript{$2}");
}

// Only web and mail links are allowed. `%` and `#` are escaped for hyperref, and braces and backslashes are
// percent-encoded so a URL can never close the argument.
export function latexUrl(url: string, schemes = ["http:", "https:", "mailto:", "tel:"]): string | null {
  const value = url.trim();
  if (!schemes.some((scheme) => value.toLowerCase().startsWith(scheme))) return null;
  return value
    .replace(/\s/g, "%20")
    .replace(/[{}\\]/g, (char) => encodeURIComponent(char))
    .replace(/[%#]/g, (char) => `\\${char}`);
}

function toDate(value: Date | string | number | null | undefined): Date | null {
  if (value === null || value === undefined || value === "") return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

// Dates are stored at UTC midnight, so they're read in UTC to avoid showing the previous month.
function monthYear(date: Date): string {
  return `${String(date.getUTCMonth() + 1).padStart(2, "0")}/${date.getUTCFullYear()}`;
}

export function formatShowDates(start: Date | string, end?: Date | string | null): string {
  const startDate = toDate(start);
  if (!startDate) return "";
  const from = monthYear(startDate);
  const endDate = toDate(end);
  const to = endDate ? monthYear(endDate) : "";
  return to && to !== from ? `${from} \u2013 ${to}` : from;
}

function venueHeading(venue: string, city: string | undefined): string {
  const name = venue.trim();
  const place = (city ?? "").trim();
  if (!place || name.toLowerCase().includes(place.toLowerCase())) return name;
  return `${name}, ${place}`;
}

type PendingShow = { title: string; sortTime: number; dates: { time: number; label: string }[]; hasTitle: boolean };

// Groups published exhibitions by venue. Venues are ordered by their newest show, and shows inside a venue
// newest first. Shows sharing an editionGroup at one venue merge into a single line with every date.
export function groupExhibitionsByVenue(exhibitions: ResumeExhibition[]): VenueGroup[] {
  const venues = new Map<string, { heading: string; newest: number; shows: Map<string, PendingShow> }>();

  exhibitions.forEach((exhibition, index) => {
    const start = toDate(exhibition.startDate);
    const venue = exhibition.venue?.trim();
    if (!start || !venue) return;
    const time = start.getTime();
    const venueKey = venue.toLowerCase();
    const group = (exhibition.editionGroup ?? "").trim().toLowerCase();
    const showKey = group ? `group:${group}` : `single:${index}`;

    let entry = venues.get(venueKey);
    if (!entry) {
      entry = { heading: venueHeading(venue, exhibition.city), newest: time, shows: new Map() };
      venues.set(venueKey, entry);
    }
    if (time > entry.newest) {
      entry.newest = time;
      entry.heading = venueHeading(venue, exhibition.city);
    }

    const label = formatShowDates(exhibition.startDate, exhibition.endDate);
    const mergedTitle = (exhibition.editionTitle ?? "").trim();
    const show = entry.shows.get(showKey);
    if (!show) {
      entry.shows.set(showKey, {
        title: mergedTitle || exhibition.title.trim(),
        sortTime: time,
        dates: [{ time, label }],
        hasTitle: Boolean(mergedTitle),
      });
      return;
    }
    if (mergedTitle && !show.hasTitle) {
      show.title = mergedTitle;
      show.hasTitle = true;
    }
    show.sortTime = Math.max(show.sortTime, time);
    if (!show.dates.some((date) => date.label === label)) show.dates.push({ time, label });
  });

  return [...venues.values()]
    .sort((a, b) => b.newest - a.newest || a.heading.localeCompare(b.heading))
    .map((venue) => ({
      heading: venue.heading,
      shows: [...venue.shows.values()]
        .sort((a, b) => b.sortTime - a.sortTime || a.title.localeCompare(b.title))
        .map((show) => ({
          title: show.title,
          dates: show.dates
            .sort((a, b) => a.time - b.time)
            .map((date) => date.label)
            .join(", "),
        })),
    }));
}

function hostAndPath(url: string | undefined): string | null {
  if (!url?.trim()) return null;
  try {
    const parsed = new URL(url.trim());
    return `${parsed.host.replace(/^www\./, "")}${parsed.pathname.replace(/\/$/, "")}`;
  } catch {
    return null;
  }
}

function contactItems(input: ResumeInput): string[] {
  const items: string[] = [];
  const email = input.email?.trim();
  if (email) {
    const link = latexUrl(`mailto:${email}`);
    items.push(`\\faEnvelope\\ ${link ? `\\href{${link}}{${escapeLatex(email)}}` : escapeLatex(email)}`);
  }
  const phone = input.phone?.trim();
  if (phone) items.push(`\\faMobile*\\ ${escapeLatex(phone)}`);
  const location = input.location?.trim();
  if (location) items.push(`\\faMapMarker*\\ ${escapeLatex(location)}`);
  const instagram = hostAndPath(input.instagramUrl);
  const instagramLink = input.instagramUrl ? latexUrl(input.instagramUrl, ["http:", "https:"]) : null;
  if (instagram && instagramLink) items.push(`\\faInstagram\\ \\href{${instagramLink}}{${escapeLatex(instagram)}}`);
  const website = hostAndPath(input.websiteUrl);
  const websiteLink = input.websiteUrl ? latexUrl(input.websiteUrl, ["http:", "https:"]) : null;
  if (website && websiteLink) items.push(`\\faGlobe\\ \\href{${websiteLink}}{${escapeLatex(website)}}`);
  return items;
}

function cvEntries(entries: ResumeCvEntry[] | undefined): string[] {
  return (entries ?? [])
    .filter((entry) => entry.title?.trim())
    .map((entry) => `\\entry{${escapeLatex(entry.title ?? "")}}{${escapeLatex(entry.detail ?? "")}}{${escapeLatex(entry.date ?? "")}}`);
}

function section(title: string, body: string[]): string {
  if (body.length === 0) return "";
  return [`\\sectionhead{${title}}`, ...body, ""].join("\n");
}

const PREAMBLE = String.raw`\documentclass[10pt,a4paper]{article}
\usepackage{iftex}
\ifPDFTeX
  \usepackage[utf8]{inputenc}
  \usepackage[T1]{fontenc}
  \usepackage{tgheros}
\else
  \usepackage{fontspec}
  \setsansfont{texgyreheros}[Extension=.otf,UprightFont=*-regular,BoldFont=*-bold,ItalicFont=*-italic,BoldItalicFont=*-bolditalic]
\fi
\renewcommand{\familydefault}{\sfdefault}
\usepackage[a4paper,top=1.3cm,bottom=1.7cm,left=1.7cm,right=1.7cm]{geometry}
\usepackage{xcolor}
\usepackage{graphicx}
\usepackage{tikz}
\usepackage{multicol}
\usepackage{needspace}
\usepackage{fontawesome5}
\usepackage{fancyhdr}
\usepackage{lastpage}
\usepackage[hidelinks]{hyperref}
\usepackage{microtype}

\definecolor{accent}{HTML}{334155}
\definecolor{muted}{HTML}{6B7280}
\definecolor{barbg}{HTML}{EDEDED}
\definecolor{pillbg}{HTML}{8E98A6}

\setlength{\parindent}{0pt}
\setlength{\parskip}{0pt}
\raggedright
\setlength{\columnsep}{1.1cm}
\raggedbottom
\pagestyle{fancy}
\fancyhf{}
\renewcommand{\headrulewidth}{0pt}
\fancyfoot[R]{\fontsize{7}{8}\selectfont Page \textbf{\thepage} of \textbf{\pageref*{LastPage}}}

\newcommand{\datestamp}[1]{{\fontsize{6.5}{7.5}\selectfont\itshape\color{muted}#1\par}}
\newcommand{\sectionhead}[1]{\needspace{6\baselineskip}\vspace{11pt}{\Large\bfseries\color{accent}\MakeUppercase{#1}}\par\vspace{5pt}}
\newcommand{\entry}[3]{\needspace{4\baselineskip}\textbf{#1}\par\if\relax\detokenize{#2}\relax\else #2\par\fi\if\relax\detokenize{#3}\relax\else\nopagebreak\datestamp{#3}\fi\vspace{6pt}}
\newcommand{\pill}[1]{\colorbox{pillbg}{\strut\,\color{white}\footnotesize #1\,}\,}
\newenvironment{venue}[1]
  {\needspace{5\baselineskip}\textbf{#1}\par\nopagebreak
   \begin{list}{}{\setlength{\leftmargin}{0.9em}\setlength{\itemsep}{0pt}\setlength{\topsep}{1pt}\setlength{\parsep}{0pt}\setlength{\partopsep}{0pt}\setlength{\listparindent}{0pt}}}
  {\end{list}\vspace{6pt}}
\newcommand{\showitem}[2]{\item[]#1\par\nopagebreak\if\relax\detokenize{#2}\relax\else\datestamp{#2}\fi\vspace{2pt}}
`;

export function buildResumeTex(input: ResumeInput): string {
  const lines: string[] = [PREAMBLE, "\\begin{document}", ""];

  const summary = input.summary?.trim() ?? "";
  const titleBlock = [
    `{\\fontsize{26}{29}\\selectfont ${escapeLatex(input.name)}\\par}`,
    input.tagline?.trim() ? `{\\large\\color{muted} ${escapeLatex(input.tagline)}\\par}\\vspace{3pt}` : "",
    summary ? `{\\fontsize{8.5}{10.5}\\selectfont ${escapeLatex(summary)}\\par}` : "",
  ].filter(Boolean);

  if (input.photoFile && /^[\w.-]+$/.test(input.photoFile)) {
    lines.push(
      "\\noindent",
      "\\begin{minipage}[c]{3.1cm}",
      `\\begin{tikzpicture}\\clip (0,0) circle (1.4cm); \\node at (0,0) {\\includegraphics[width=2.8cm,height=2.8cm]{${input.photoFile}}};\\end{tikzpicture}`,
      "\\end{minipage}\\hfill",
      "\\begin{minipage}[c]{\\dimexpr\\textwidth-3.5cm\\relax}",
      ...titleBlock,
      "\\end{minipage}"
    );
  } else {
    lines.push(...titleBlock);
  }
  lines.push("");

  const contacts = contactItems(input);
  if (contacts.length > 0) {
    lines.push(
      "\\vspace{10pt}",
      "{\\setlength{\\fboxsep}{7pt}\\noindent\\colorbox{barbg}{\\parbox{\\dimexpr\\textwidth-2\\fboxsep\\relax}{\\centering\\footnotesize",
      contacts.join("\\quad\\quad "),
      "}}}",
      "\\vspace{6pt}",
      ""
    );
  }

  const mediums = (input.mediums ?? []).map((medium) => medium.trim()).filter(Boolean);
  const venueBlocks = groupExhibitionsByVenue(input.exhibitions ?? []).map((group) => {
    const shows = group.shows.map((show) => `\\showitem{${escapeLatex(show.title)}}{${escapeLatex(show.dates)}}`);
    return [`\\begin{venue}{${escapeLatex(group.heading)}}`, ...shows, "\\end{venue}"].join("\n");
  });

  lines.push(
    "\\begin{multicols*}{2}",
    section("Education", cvEntries(input.education)),
    section("Working mediums", mediums.length > 0 ? [mediums.map((medium) => `\\pill{${escapeLatex(medium)}}`).join("")] : []),
    section("Exhibitions", venueBlocks),
    section("Honor awards", cvEntries(input.awards)),
    section("Achievements", cvEntries(input.achievements)),
    "\\end{multicols*}",
    "\\end{document}",
    ""
  );
  return lines.join("\n");
}

export type ResumeAbout = {
  tagline?: string | null;
  bio?: string | null;
  contactEmail?: string | null;
  phone?: string | null;
  location?: string | null;
  socials?: { instagram?: string | null } | null;
  education?: ResumeCvEntry[] | null;
  awards?: ResumeCvEntry[] | null;
  achievements?: ResumeCvEntry[] | null;
};

const DEFAULT_TAGLINE = "Watercolor & mixed media artist";

export function resumeInputFromContent(content: {
  name: string;
  about: ResumeAbout | null | undefined;
  exhibitions: ResumeExhibition[];
  mediums: string[];
  websiteUrl?: string;
  photoFile?: string;
}): ResumeInput {
  const about = content.about ?? {};
  const summary = (about.bio ?? "").replace(/\s+/g, " ").trim();
  return {
    name: content.name,
    tagline: about.tagline?.trim() || DEFAULT_TAGLINE,
    summary,
    email: about.contactEmail ?? undefined,
    phone: about.phone ?? undefined,
    location: about.location ?? undefined,
    instagramUrl: about.socials?.instagram ?? undefined,
    websiteUrl: content.websiteUrl,
    photoFile: content.photoFile,
    mediums: content.mediums,
    education: about.education ?? [],
    awards: about.awards ?? [],
    achievements: about.achievements ?? [],
    exhibitions: content.exhibitions,
  };
}
