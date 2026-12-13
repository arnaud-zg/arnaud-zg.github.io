import fs from "node:fs";
import { docsLoader } from "@astrojs/starlight/loaders";
import { docsSchema } from "@astrojs/starlight/schema";
import { defineCollection } from "astro:content";
import { z } from "astro/zod";
import { changelogsLoader } from "starlight-changelogs/loader";

// Written by scripts/site.mjs: each package's Changesets changelog, served at <name>/changelog/.
const file = new URL("../changelogs.json", import.meta.url);
const Changelogs = z.array(z.object({ name: z.string(), base: z.string(), changelog: z.string() }));
const changelogs = fs.existsSync(file)
  ? Changelogs.parse(JSON.parse(fs.readFileSync(file, "utf8")))
  : [];

export const collections = {
  docs: defineCollection({ loader: docsLoader(), schema: docsSchema() }),
  changelogs: defineCollection({
    loader: changelogsLoader(
      changelogs.map(({ name, base, changelog }) => ({
        provider: "changeset",
        base,
        changelog,
        title: `${name} changelog`,
      })),
    ),
  }),
};
