// The whole portfolio, configured in one place.
//
// Data is fetched when the site builds, from four sources, each with a saved snapshot if it is
// down: GitHub (pull requests merged or in review, the profile's contributions, day by day), npm (tools, releases, downloads), the skills repo README
// (agent skills) and Substack (articles). This file holds everything else: who I am, the words
// on the page, which sections show, and how fetched data is filtered and grouped.
//
// Sections:  site · hero · sections (page order) · labels · career · data sources
// Edit, rebuild, done. Fetched numbers are as fresh as the last deploy.

// `highlights` are what a recruiter reads first: two or three things shipped, plain and specific.
// A milestone can carry a new title (a promotion), shown as the title progression.
import type { EggMotion } from "@arnaud-zg/design/flight";

export type Station = {
  name: string;
  industry?: string;
  // Travels from the name to the dates when it is pressed: a small easter egg.
  emoji?: string;
  // How it travels, after the domain: see @arnaud-zg/design/flight.
  motion?: EggMotion;
  role: string;
  start: string;
  end?: string;
  fullTime: boolean;
  note?: string;
  highlights?: string[];
  stack: string;
  milestones?: { at: string; label: string; title?: string }[];
};

// Where the site is served: `/`, or a preview's folder.
const home = process.env.BASE_PATH ?? "/";

// One repository whose docs the site serves. `only` names the docs to publish, each getting a Docs
// link beside "View on npm"; unset, all of them. `options` go to @starlight-importer/github, such as
// `{ layout: "single" }` when its detection is not enough. Every older line of a package gets its
// docs, from its release tags. `excludeVersions` leaves some out: a semver range per package, as
// in package.json, such as `{ kit: "<0.2.0" }` or `{ kit: "<0.2.0 || 0.5.x" }`.
export type DocsRepo = {
  repo: string;
  only?: string[];
  options?: Record<string, unknown>;
  excludeVersions?: Record<string, string>;
};

// Docs of other repositories, served at /<prefix>/<name>/ and fetched when the site builds. A new
// prefix is a new site, with its menu entry; none, no docs site and nothing downloaded.
const docs: Record<string, DocsRepo[]> = {
  packages: [
    { repo: "arnaud-zg/js-packages", only: ["expo-native-guard"] },
    {
      repo: "arnaud-zg/migration-preflight",
      only: ["migration-preflight"],
      // Written before the docs had their current layout: they do not import.
      excludeVersions: { "migration-preflight": "<0.2.0" },
    },
  ],
  // skills: [{ repo: "arnaud-zg/skills" }], once @starlight-importer/github reads its layout
};

// Every docs page `only` names, with its address: what gets a Docs link, read from `docs` alone.
const docsPages = Object.entries(docs).flatMap(([prefix, repos]) =>
  repos.flatMap(({ only = [] }) =>
    only.map((name) => ({ name, href: `${home}${prefix}/${name}/` })),
  ),
);

// What a prefix's site holds, for its menu line: the docs it publishes, by name.
const lineOf = (repos: DocsRepo[]) =>
  repos.flatMap(({ repo, only }) => only ?? [repo.split("/")[1]]).join(", ");

export default {
  // ─── Site ──────────────────────────────────────────────────────────────────────────────────
  site: {
    id: "home",
    url: "https://arnaud-zg.github.io",
    // Where the code lives, printed in the console with the version.
    source: "https://github.com/arnaud-zg/arnaud-zg.github.io",
    // Shown top left on every page.
    brand: "arnaud-zg",
    // One of the photos of @arnaud-zg/design, with its credit.
    photo: "bund",
    // What a shared link shows: the top of the home page. After a change to the hero, the name or
    // the role, build, then `pnpm --filter portfolio social:image`.
    image: {
      path: `${home}social.jpg`,
      width: 1200,
      height: 630,
      alt: "Arnaud Zheng, Software Engineer at Doctolib, over the Shanghai skyline",
    },
    title: "Arnaud Zheng · Software engineer",
    description:
      "Arnaud Zheng, software engineer working on platform at Doctolib, previously senior engineer at PayFit. Open-source tools for monorepos, Expo and Vite, agent skills, and contributions to rspack and Module Federation.",
  },

  docs,

  // Sites under the same address, linked from the header and the footer. Home follows BASE_PATH,
  // which a preview ship sets; then one docs site per kind of `docs`, read by apps/docs too.
  sites: [
    {
      id: "home",
      label: "arnaud-zg",
      path: home,
      line: "Portfolio",
      live: true,
    },
    ...Object.entries(docs).map(([prefix, repos]) => ({
      id: prefix,
      label: prefix,
      path: `${home}${prefix}/`,
      line: lineOf(repos),
      live: true,
    })),
  ],
  docsPages,

  // ─── Hero ──────────────────────────────────────────────────────────────────────────────────
  name: "Arnaud Zheng",
  // Describes src/assets/profile.jpeg, shown in About.
  portraitAlt: "Arnaud Zheng, smiling, with headphones around the neck",
  // Words between ** are shown in bold. Under the name: what I do, then where.
  tagline: "I build **features** people use, and the **tooling** that helps engineers ship them.",
  role: { text: "Software Engineer at", company: "Doctolib" },
  links: [
    { label: "GitHub", href: "https://github.com/arnaud-zg", icon: "github" },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/arnaudzheng", icon: "linkedin" },
    { label: "Substack", href: "https://arnaudzg.substack.com", icon: "substack" },
  ],

  // ─── Sections, in page order ───────────────────────────────────────────────────────────────
  // `show: false` hides a section and its nav link. `nav` is the label in the header.
  sections: {
    // Figures under the hero, computed from GitHub, the career and npm; only the words live here.
    // Years of experience lead: the first thing a reader checks. The longest stay is in the journey.
    glance: {
      show: true,
      experience: "of full-time experience",
      contributions: "on GitHub in the last 12 months",
      releases: "in the last 12 months, of open-source tools I build and maintain",
    },
    about: {
      show: true,
      nav: "About",
      title: "Hi, I'm Arnaud.",
      // Words between ** are shown in bold: two or three at most.
      lede: "Full-stack engineer. I shipped **product features**, then designed **event-sourced systems** with DDD. Now I build the **tools other engineers rely on**: release pipelines, database migration checks, bundler fixes.",
    },
    journey: {
      show: true,
      nav: "Journey",
      title: "Journey",
      lede: "From agency and startup to scale-up and large company.",
      stay: "in one company, promoted to Senior",
      educationTitle: "Education",
    },
    quests: {
      show: true,
      nav: "Side quests",
      title: "Side quests",
      lede: "Open-source tools that take the toil out of shipping: releases, migrations, tech debt, mobile.",
    },
    skills: {
      show: true,
      nav: "Skills",
      title: "Agent skills",
      lede: "Reusable workflows for AI coding agents, published and maintained: linted, tested and versioned, so they install cleanly instead of being copy-pasted.",
    },
    writing: { show: true, nav: "Writing", title: "Writing", lede: "Notes on code design." },
    openSource: {
      show: true,
      nav: "Open source",
      title: "Open source",
      lede: "Fixes and features I send upstream, to tools other teams rely on. Largest first.",
    },
    // Every year of GitHub contributions: one at a time on the page, all of them behind the button.
    quilt: {
      show: true,
      title: "Career quilt",
      lede: (total: string, since: number) =>
        `${total} contributions on GitHub since ${since}, one stitch per day.`,
      year: (total: string, events: number) =>
        [
          `${total} ${total === "1" ? "contribution" : "contributions"}`,
          events > 0 && `${events} key ${events === 1 ? "event" : "events"}`,
        ]
          .filter(Boolean)
          .join(" · "),
      // It opens on the year under way once it has `enough` days with contributions, and on the last
      // twelve months until then. The visitor switches; `recent.show: false` leaves only the years.
      enough: 90,
      recent: { show: true },
      views: { label: "Period", recent: "Last 12 months", years: "By year" },
      steps: { back: "Earlier year", next: "Later year" },
      all: (n: number) => `See all ${n} years`,
      // A key event: a tool launched, when its maturity scorecard has a quest met, or a fix or a
      // feature another project merged.
      event: {
        launch: (name: string) => `Launched ${name}`,
        merge: (repo: string) => `Contributed to ${repo}`,
      },
      legend: { less: "Less", more: "More", event: "Key event" },
      // One day, under the pointer.
      day: {
        none: "No contributions on {date}",
        one: "1 contribution on {date}",
        many: "{n} contributions on {date}",
      },
      allTitle: "The whole quilt",
      allLede: "One colour scale for every year.",
    },
    // The last words on the page, above the profile links.
    ending: {
      show: true,
      title: "Let's catch up 👋",
      line: "A question, an idea, or just to say hi: I'd love to hear from you.",
    },
  },

  // ─── Labels ────────────────────────────────────────────────────────────────────────────────
  // The small words around fetched data.
  labels: {
    glance: "At a glance",
    years: "years",
    contributions: "contributions",
    tools: "tools",
    now: "Now",
    at: "at",
    longestStay: "Longest stay",
    education: "Education",
    stack: "Stack",
    skillsTaught: "Skills",
    then: "then",
    releases: "releases",
    plugins: "plugins",
    monthlyDownloads: (month: string) => `downloads in ${month}`,
    npmDownloads: "npm downloads",
    monthlyReleases: (month: string) => `releases in ${month}`,
    inMonth: (month: string) => `In ${month}`,
    viewOnNpm: "View on npm",
    docs: "Docs",
    onNpm: (name: string) => `${name} on npm`,
    showDetails: (name: string) => `${name}: show details`,
    earlier: (n: number, from: string, to: string) => `See ${n} earlier libraries · ${from}–${to}`,
    skills: "skills",
    install: "Install, any agent",
    skillDetails: (name: string) => `${name}: why it works`,
    allSkills: (n: number) => `See all ${n} skills`,
    allSkillsTitle: "All agent skills",
    diagramFit: "See it whole",
    diagramActual: "Back to full size",
    skillOnGitHub: (name: string) => `${name} on GitHub`,
    getInTouch: "Get in touch",
    openSkill: "Open the skill on GitHub",
    readArticles: "Read them on Substack",
    added: "lines added",
    removed: "removed",
    merged: "merged",
    inReview: "in review",
    reportedFirst: (n: string) => `reported it first (#${n})`,
    prs: (n: number) => `${n} ${n === 1 ? "PR" : "PRs"}`,
    allPrs: (n: number) => `All ${n} pull requests`,
    smallerContributions: (n: number) => `See ${n} smaller contributions`,
    smallerTitle: "Smaller contributions",
    prsOnGitHub: "Pull requests on GitHub",
    // The page for an address that leads nowhere.
    notFound: "Page not found",
    notFoundLine: "Nothing lives at this address.",
    goHome: "Back to the home page",
    projects: (n: number) => (n === 1 ? "project" : "projects"),
    openSourceFigures: "Open source, merged code",
  },

  // ─── Analytics ─────────────────────────────────────────────────────────────────────────────
  // PostHog, set when building by POSTHOG_KEY and POSTHOG_REGION: see .env.example. Here, the words.
  // `pnpm dev` uses a mock. ANALYTICS=on uses PostHog there, ANALYTICS=off removes it anywhere.
  analytics: {
    words: {
      link: "Privacy",
      ask: "Can I learn from your visit?",
      askText:
        "I'd like to know which parts people read. No cookies, and I won't know who you are.",
      yes: "Yes",
      no: "No",
      more: "Details",
      title: "Privacy",
      state:
        "Nothing is sent unless you say yes. Change your mind here anytime. Do Not Track counts as a no, and so does Global Privacy Control.",
      listTitle: "If you say yes, I see",
      limits:
        "No cookies, name, location or profile. Your IP address reaches PostHog, but stays out of what it records.",
      who: (region: string) =>
        `I'm Arnaud Zheng. I ask for your consent, only to improve this site. PostHog keeps visits in ${region === "eu" ? "Germany" : "the United States"} for a year. I ask again after six months.`,
      rights:
        "I can't tell which visits are yours, so I can't look them up. You can complain to your data protection authority. Questions?",
      contact: "Write to me on LinkedIn",
    },
  },

  // ─── Secret mission ────────────────────────────────────────────────────────────────────────
  // The Konami code starts it. Its three maps tell the career in three chapters, in this order;
  // each chapter's crates hold the stack of the stations named here, from the career below.
  mission: {
    chapters: [
      {
        title: "THE EARLY YEARS",
        line: "SIX-MONTH INTERNSHIPS ALONGSIDE EPITECH",
        stations: ["Adveris", "Testapic", "Valeo", "ASC", "Solive"],
      },
      {
        title: "FRONT-END AND MOBILE",
        line: "TICKETING AT VEEPEE, PARKING APPS AT ONEPARK",
        stations: ["Veepee", "Onepark"],
      },
      {
        title: "PLATFORM AND ARCHITECTURE",
        line: "SENIOR AT PAYFIT, PLATFORM AT DOCTOLIB",
        stations: ["PayFit", "Doctolib"],
      },
    ],
    // The engineer you play, the debrief's buttons, and the message it copies for LinkedIn.
    labels: {
      hero: "ARNAUD",
      message: "MESSAGE ARNAUD",
      messageNote: "COPIES A MESSAGE, OPENS LINKEDIN",
      exit: "BACK TO THE PORTFOLIO",
      messageText:
        "Hi Arnaud! I just played your secret mission. {played}: {score} points, {skills} of {total} skills unlocked.",
    },
  },

  // ─── Career ────────────────────────────────────────────────────────────────────────────────
  // Career, oldest first. Months are "YYYY-MM"; leave `end` out for the current role.
  // `fullTime: false` stints fold into one school row and are not counted in tenure.
  career: {
    school: { name: "Early career", role: "Six-month internships alongside Epitech" },
    // Education, newest first. `short` is what the summary strip shows.
    education: [
      {
        school: "Epitech",
        emoji: "🎓",
        motion: "climb",
        degree: "Master-level, Computer Software Engineering",
        start: "2012",
        end: "2017",
        short: "Master-level, Epitech",
        highlights: [
          "Project-based learning, in teams",
          "3-year product built from scratch: team of 6, 3 time zones",
        ],
        skills: ["C", "C++", "C#", ".NET", "SQL", "Angular", "Project management"],
      },
      {
        school: "Tongji University",
        emoji: "🌏",
        motion: "voyage",
        degree: "Master's program, Software Engineering",
        start: "2015",
        end: "2017",
        highlights: ["International exchange", "Software engineering and project leadership"],
        skills: ["C++", "SQL", "Software engineering", "Leadership"],
      },
    ] as {
      school: string;
      // Travels from the name to the years when it is pressed, in its own motion.
      emoji?: string;
      motion?: EggMotion;
      degree: string;
      start: string;
      end: string;
      short?: string;
      highlights: string[];
      skills?: string[];
    }[],
    stations: [
      {
        name: "Adveris",
        emoji: "✨",
        motion: "flourish",
        role: "Full-stack developer",
        start: "2013-07",
        end: "2013-12",
        fullTime: false,
        note: "Eight projects: showcase sites, portals, e-commerce",
        stack: "PHP, WordPress, PrestaShop",
      },
      {
        name: "Testapic",
        emoji: "🧪",
        motion: "fizz",
        role: "Full-stack developer",
        start: "2014-09",
        end: "2015-02",
        fullTime: false,
        note: "Back office to manage remote user tests",
        stack: "PHP, Laminas, SQL",
      },
      {
        name: "Valeo",
        emoji: "⚙️",
        motion: "gear",
        role: "R&D project developer",
        start: "2015-03",
        end: "2015-08",
        fullTime: false,
        note: "Internal tools for the lighting R&D teams, to track project progress",
        stack: "Go",
      },
      {
        name: "ASC",
        emoji: "🏮",
        motion: "float",
        role: "Full-stack developer",
        start: "2016-01",
        end: "2016-06",
        fullTime: false,
        note: "In Shanghai: e-commerce email automation, abandoned cart and post-purchase",
        stack: "Shopify, Liquid",
      },
      {
        name: "Solive",
        emoji: "⚽",
        motion: "bounce",
        role: "Full-stack developer",
        start: "2016-09",
        end: "2017-02",
        fullTime: false,
        note: "Real-time branded visuals for sports teams, published automatically on social media",
        stack: "Node.js, MongoDB",
      },
      {
        name: "Veepee",
        emoji: "🎟️",
        motion: "concert",
        industry: "E-commerce, ticketing",
        role: "Front-end Developer",
        start: "2017-03",
        end: "2019-05",
        fullTime: true,
        highlights: [
          "Ticket sales for shows, museums and concerts: SEO with structured data, faster time to first byte",
          "Components shared with the mobile app through the design system",
        ],
        stack: "React, SSR, Design systems",
      },
      {
        name: "Onepark",
        emoji: "🚗",
        motion: "drive",
        industry: "Mobility",
        role: "Mobile Software Engineer",
        start: "2019-06",
        end: "2020-01",
        fullTime: true,
        highlights: [
          "Parking booking app on iOS and Android: better user experience and shopping funnel",
          "Maps on Google Maps, Mapbox and OpenStreetMap, payments with Stripe",
        ],
        stack: "React Native, TypeScript",
      },
      {
        name: "PayFit",
        emoji: "💸",
        motion: "pay",
        industry: "HR & payroll SaaS",
        role: "Software Engineer",
        start: "2020-01",
        end: "2025-12",
        fullTime: true,
        highlights: [
          "Designed and built the event-sourced company lifecycle (CQRS, DDD), for data integrity and resilience",
          "Worked on the migration from a monolith to microservices, split by business domain, with SDKs and packages",
          "Monitored latency and error SLOs on the services",
        ],
        stack: "TypeScript, Microservices, Event sourcing, CQRS, DDD",
        milestones: [{ at: "2023-01", label: "Senior", title: "Senior Software Engineer" }],
      },
      {
        name: "Doctolib",
        emoji: "🩺",
        motion: "pulse",
        industry: "Health tech",
        role: "Software Engineer, Platform",
        start: "2026-01",
        fullTime: true,
        highlights: ["Platform products that help engineers ship faster"],
        stack: "Monorepos, Module Federation, TypeScript",
      },
    ] as Station[],
  },

  // ─── Data sources ──────────────────────────────────────────────────────────────────────────
  // Open source: pull requests in other people's public repos, by repository, latest activity
  // first, with the lines they merged. Those of the last `recentMonths`, merged or in review, are
  // listed by title. Comments, pull requests closed without merging and open ones older than the
  // window are left out.
  github: {
    user: "arnaud-zg",
    // Organisations I run. Work on their repos never counts as an open-source contribution.
    // Add an organisation here when you join or start one.
    ownOrgs: [
      "airmelon-studio",
      "contraband-corp",
      "crispy-best",
      "semaphore-corporation",
      "Solfanto",
      "hangry-community",
      "imagette",
    ],
    // Organisations to keep even though I am a member (my employer's open source counts).
    keepOrgs: ["doctolib"],
    // Repos that are not contributions: school group projects, data-file edits, sandboxes.
    excludeRepos: ["Orlands/snake-tj", "pqvst/cafeandcowork", "muan/hello-world"],
    // How many months back counts as current activity.
    recentMonths: 6,
    // Only changes that say something about the work: no chores, docs or bare "Update X".
    shownKinds: ["Feature", "Fix", "Performance", "Types", "Refactor", "Test"],
    trivial:
      /typo|console log|optimi[sz]e images|readme|faq|^docs\b|hello-world|update \S+\.json|add ".*" on/i,
  },

  // Side quests: packages I maintain on npm, with last month's stable releases and downloads.
  npm: {
    maintainer: "arnaud-zg",
    // Versions that only reserve a name (0.0.0, 0.0.0-x): not a release. A package whose latest
    // version is one of these is parked and stays off the page.
    parkedVersion: /^0\.0\.0(-|$)/,
    // A tool with no release in this many months folds into "Earlier".
    activeMonths: 24,
    // Treemap groups, drawn in this order. A tool joins the first group with a matching keyword
    // or name part.
    groups: [
      { name: "Shipping", emoji: "🚢", match: ["release", "deploy", "migration", "database"] },
      {
        name: "Code health",
        emoji: "🩺",
        match: ["technical-debt", "code-quality", "eslint", "feature-flags"],
      },
      { name: "Mobile", emoji: "📱", match: ["expo", "react-native"] },
      { name: "AI agents", emoji: "🤖", match: ["llm", "ai-agents", "claude-code"] },
      { name: "Web build", emoji: "⚡", match: ["vite", "react", "frontend"] },
    ],
    otherGroup: "Other",
    otherEmoji: "🧪",
    // Every tile is drawn at least this share of the treemap so its name always fits.
    // The release count printed on it stays exact.
    minTileShare: 0.075,
    // And at least this share of the largest tile in its group, so it never reads as a sliver.
    minTileBeside: 0.6,
    // Optional descriptions, by package name, when the npm one is too long for a tile or does not say
    // what the tool is for.
    lines: {
      "maturity-score": "Scores how mature each package or service is, and shows its next step",
      "vite-workspace-resolver": "Resolves workspace package imports in Vite and Vitest",
    } as Record<string, string>,
    // The maturity game of the tools (maturity-score, on npm), played at each of their releases.
    // One of these quests met makes a tool's launch a key event of the quilt. "Popular" is left out:
    // npm downloads are inflated.
    maturity: {
      save: "https://raw.githubusercontent.com/arnaud-zg/js-packages/main/.maturity-score/save.json",
      quests: ["Calm API", "Bug free", "Has friends"],
    },
  },

  // Agent skills, read from the "Available skills" table in this repo's README.
  skills: {
    repo: "arnaud-zg/skills",
    install: "npx skills add arnaud-zg/skills",
    // Cards on the page; past this, the button opens them all in a dialog.
    shown: 12,
  },

  // Writing: the latest articles from the RSS feed.
  substack: {
    feed: "https://arnaudzg.substack.com/feed",
  },
} as const;
