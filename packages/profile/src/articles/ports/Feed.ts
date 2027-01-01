import type { Article } from "../domain/Article.ts";

// The feed turned this machine away: it is up, and another machine can read it.
export class FeedRefused extends Error {}

export interface Feed {
  // Rejects with FeedRefused when the feed turns this machine away.
  articles(): Promise<Article[]>;
  // The address of a small version of an article's image.
  coverOf(image: string): string;
}
