// Who this docs site is, and its pages. Everything visual comes from @arnaud-zg/design.
export const repo = "https://github.com/arnaud-zg/arnaud-zg.github.io";

// Keep `sites` in step with the portfolio's portfolio.config.ts.
export const info = {
  id: "docs",
  brand: "arnaud-zg",
  sites: [
    { id: "home", label: "arnaud-zg", path: "/", line: "Portfolio", live: true },
    {
      id: "docs",
      label: "docs",
      path: "/docs/",
      line: "An example docs site",
      live: false,
    },
  ],
};

export const sidebar = [
  { label: "Start", items: ["getting-started"] },
  { label: "Guides", items: ["guides/write-a-page", "guides/components"] },
  { label: "Reference", items: ["reference"] },
];
