import type { Month } from "../../shared/domain/Month.ts";
import type { Lead } from "../domain/PackageFamilies.ts";
import type { QuestFacts } from "../domain/Quest.ts";
import type { PackageRegistry } from "../ports/PackageRegistry.ts";
import type { Scorecards } from "../ports/Scorecards.ts";
import { PackageFamilies } from "../domain/PackageFamilies.ts";
import { Quest } from "../domain/Quest.ts";

export type QuestCatalogNeeds = {
  registry: PackageRegistry;
  scores: Scorecards;
  today: Month;
  maintainer: string;
  parked: RegExp;
  lines: Readonly<Record<string, string | undefined>>;
};

export class QuestCatalog {
  readonly #needs: QuestCatalogNeeds;

  constructor(needs: QuestCatalogNeeds) {
    this.#needs = needs;
  }

  async read(): Promise<QuestFacts[]> {
    const { registry, scores, maintainer, parked } = this.#needs;
    const packages = await registry.publishedBy(maintainer);
    const leads = new PackageFamilies({ packages, parked }).leads();
    const [downloads, proven] = await Promise.all([
      this.#downloadsOf(leads.map(({ lead }) => lead.name)),
      scores.proven(),
    ]);
    const quests = await Promise.all(
      leads.map((lead) =>
        this.#questOf({ ...lead, downloads, counts: proven.has(lead.lead.name) }),
      ),
    );
    // By name, a key no refresh changes: the saved file keeps its order. Pages sort their own.
    return quests.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  }

  // The days of every release, its plugins' too: a tool releases through them.
  async #releasesOf(names: readonly string[]): Promise<string[]> {
    const { registry, parked } = this.#needs;
    const versions = await Promise.all(names.map((one) => registry.versionsOf(one)));
    return versions.flatMap((some) =>
      Object.entries(some).flatMap(([one, date]) => (Quest.isRelease(one, parked) ? [date] : [])),
    );
  }

  async #questOf({
    lead,
    updated,
    members,
    names,
    downloads,
    counts,
  }: Lead & { downloads: Map<string, number>; counts: boolean }) {
    const { lines, today } = this.#needs;
    const { name, href, keywords, description } = lead;
    const dates = await this.#releasesOf(names);
    const [launched] = dates.filter(Boolean).sort();
    const month = today.previous();
    // This month so far and the eleven before it: the last year, up to the refresh.
    const isInYear = (date: string) => date !== "" && today.monthsSince(date) < 12;
    return {
      name,
      month: month.label(),
      downloads: downloads.get(name),
      line: lines[name] ?? Quest.lineFrom(description),
      href,
      keywords: [...keywords],
      updated,
      members,
      releases: dates.length,
      monthlyReleases: dates.filter((date) => date && month.includes(date)).length,
      yearlyReleases: dates.filter(isInYear).length,
      // The scorecard alone says whether a launch counts.
      ...(counts && launched ? { launched } : {}),
    };
  }

  #downloadsOf(names: string[]): Promise<Map<string, number>> {
    const { registry, today } = this.#needs;
    return registry.downloadsIn({ month: today.previous(), names });
  }
}
