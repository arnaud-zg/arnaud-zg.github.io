// What a maturity game says of the tools: the names of those with at least one quest met.
export interface Scorecards {
  proven(): Promise<ReadonlySet<string>>;
}
