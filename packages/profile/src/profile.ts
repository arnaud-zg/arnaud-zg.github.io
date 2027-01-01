// The profile: shown from its saved data, which `live` renews through the ports.
import type { Article } from "./articles/domain/Article.ts";
import type { Feed } from "./articles/ports/Feed.ts";
import type { CareerFacts } from "./career/domain/Career.ts";
import type { ContributionRules } from "./contributions/domain/ContributionPolicy.ts";
import type { Records } from "./contributions/domain/PullRequest.ts";
import type { CodeHost } from "./contributions/ports/CodeHost.ts";
import type { QuestFacts } from "./quests/domain/Quest.ts";
import type { QuestMapRules } from "./quests/domain/QuestMap.ts";
import type { PackageRegistry } from "./quests/ports/PackageRegistry.ts";
import type { Scorecards } from "./quests/ports/Scorecards.ts";
import type { Skill } from "./skills/domain/Skill.ts";
import type { SkillList } from "./skills/ports/SkillList.ts";
import { FeedRefused } from "./articles/ports/Feed.ts";
import { Career } from "./career/domain/Career.ts";
import { ContributionLog } from "./contributions/application/ContributionLog.ts";
import { careerQuiltOf } from "./contributions/domain/CareerQuilt.ts";
import { ContributionPolicy } from "./contributions/domain/ContributionPolicy.ts";
import { OpenSource } from "./contributions/domain/OpenSource.ts";
import { shownPullRequests } from "./contributions/domain/ShownChanges.ts";
import { QuestCatalog } from "./quests/application/QuestCatalog.ts";
import { QuestMap } from "./quests/domain/QuestMap.ts";
import { Quests } from "./quests/domain/Quests.ts";
import { Month } from "./shared/domain/Month.ts";

export type ProfileSettings = {
  readonly career: CareerFacts;
  readonly github: ContributionRules;
  readonly npm: QuestMapRules & {
    readonly maintainer: string;
    readonly parkedVersion: RegExp;
    readonly activeMonths: number;
    readonly lines: Readonly<Record<string, string | undefined>>;
    // The save file of the tools' maturity game, and the quests that make a launch count.
    readonly maturity: {
      readonly save: string;
      readonly quests: readonly string[];
    };
  };
  readonly skills: { readonly repo: string };
  readonly substack: { readonly feed: string };
};
export type Ports = {
  readonly registry: PackageRegistry;
  readonly scores: Scorecards;
  readonly host: CodeHost;
  readonly feed: Feed;
  readonly list: SkillList;
};
// What each source said at the last refresh: all a build reads.
export type Saved = {
  readonly github: Records;
  readonly npm: QuestFacts[];
  readonly skills: Skill[];
  readonly substack: Article[];
};
export type Run = { readonly now: Date; readonly saved: Saved };
export type Profile = { settings: ProfileSettings; ports: Ports; run: Run };

export const profileOf = ({ settings, ports, run }: Profile) => {
  const { github, npm } = settings;
  const { registry, scores, host, feed, list } = ports;
  const { saved } = run;
  const today = Month.at(run.now);
  const policy = new ContributionPolicy(github);
  const log = new ContributionLog({ host, policy, author: github.user, now: run.now });
  const since = policy.since(run.now);
  const catalog = new QuestCatalog({
    registry,
    scores,
    today,
    maintainer: npm.maintainer,
    parked: npm.parkedVersion,
    lines: npm.lines,
  });

  return {
    career() {
      const career = new Career(settings.career);
      return {
        roles: career.roles(),
        early: career.early(),
        current: career.current(),
        years: career.yearsAt(today),
        longestYears: career.longestYearsAt(today),
      };
    },
    sideQuests() {
      const quests = Quests.of(saved.npm);
      const age = { months: npm.activeMonths, today };
      const active = quests.updatedWithin(age);
      return {
        tools: active.count(),
        releases: active.releases(),
        monthlyReleases: active.monthlyReleases(),
        yearlyReleases: active.yearlyReleases(),
        downloads: active.downloads(),
        month: active.asFacts().at(0)?.month,
        groups: new QuestMap({ rules: npm, today }).groupsOf(active),
        earlier: quests.olderThan(age).asFacts(),
      };
    },
    // The whole record by repository, latest activity first: lines merged, years, and what is
    // happening there now.
    contributions() {
      const work = new OpenSource({ records: saved.github, policy, since });
      return {
        figures: work.figures(),
        repos: work.byRepository(),
        // The profile's "contributions in the last year", as of the last refresh; none if the
        // saved total is not one.
        calendar: saved.github.contributions.asOf ? saved.github.contributions : undefined,
      };
    },
    // Every year of contributions, oldest first; none until a refresh has read them.
    quilt: () =>
      saved.github.years &&
      careerQuiltOf({
        saved: saved.github.years,
        merged: shownPullRequests({ prs: saved.github.prs, policy }),
        tools: saved.npm,
      }),
    articles: () =>
      saved.substack.map((article) => ({ ...article, image: feed.coverOf(article.image) })),
    skills: () => saved.skills,
    // What `data:refresh` saves.
    live: {
      github: () => log.read(),
      npm: () => catalog.read(),
      skills: () => list.skills(),
      // A refused feed keeps the saved articles; any other failure stops the refresh.
      substack: () =>
        feed.articles().catch((error: unknown) => {
          if (!(error instanceof FeedRefused)) throw error;
          console.warn(`! the feed refused (${error.message}): the saved articles are kept`);
          return saved.substack;
        }),
    },
  };
};
