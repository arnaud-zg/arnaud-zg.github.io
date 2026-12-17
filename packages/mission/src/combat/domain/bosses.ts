// Each boss falls the way its migration really works: strangled, pruned, or garbage collected.
export type Seam = { readonly name: string; readonly health: number };
export type Package = { readonly name: string; readonly parent?: string; readonly health: number };
export type Reference = { readonly name: string; readonly health: number };

export type Mechanic =
  | { readonly kind: "strangler"; readonly gateway: number; readonly seams: readonly Seam[] }
  | { readonly kind: "prune"; readonly packages: readonly Package[] }
  | {
      readonly kind: "gc";
      readonly references: readonly Reference[];
      readonly heal: number; // health a second while referenced
      readonly referenced: number; // share of a blow that lands while referenced
      readonly sweep: number; // an explosion, once unreferenced, hits this many times harder
    };

// ── Strangler fig: the seam to extract now is the first still standing, the least coupled ──
export const litSeam = (healths: readonly number[]) => healths.findIndex((h) => h > 0);
export const OFF_SEAM = 0.1; // a blow on a coupled seam: a distributed monolith, barely a dent
export const seamBlow = ({
  lit,
  row,
  damage,
  root = false, // as root (the sudo window below) a blow lands in full on any seam
}: {
  lit: number;
  row: number;
  damage: number;
  root?: boolean;
}) => (row === lit || root ? damage : damage * OFF_SEAM);

// ── sudo: a root token, held from its crate (campaign/domain/levels/catalog/eggs.ts), opens a
// window at the strangler's second phase, once the gateway is down and the seams show; for the
// window every blow lands in full. It opens once, and only on the strangler ────────────────────
export const SUDO = { window: 10, phase: 2 } as const; // seconds root holds; the phase that opens it
export type Sudo = { readonly held: boolean; readonly openedAt?: number };
export const sudoAt = (
  sudo: Sudo,
  { mechanic, phase, now }: { mechanic: Mechanic["kind"]; phase: number; now: number },
): Sudo =>
  sudo.held && sudo.openedAt === undefined && mechanic === "strangler" && phase >= SUDO.phase
    ? { held: true, openedAt: now }
    : sudo;
export const isRoot = (sudo: Sudo, now: number) =>
  sudo.openedAt !== undefined && now - sudo.openedAt < SUDO.window;

// ── Pruning ──────────────────────────────────────────────────────────────────────────────────
export const importersOf = ({
  packages,
  alive,
  name,
}: {
  packages: readonly Package[];
  alive: ReadonlySet<string>;
  name: string;
}) => packages.filter((p) => p.parent === name && alive.has(p.name)).length;
export const prunable = (args: {
  packages: readonly Package[];
  alive: ReadonlySet<string>;
  name: string;
}) => importersOf(args) === 0;

// ── Garbage collection ───────────────────────────────────────────────────────────────────────
export const gcBlow = ({
  damage,
  referenced,
  blast,
  spec,
}: {
  damage: number;
  referenced: boolean;
  blast: boolean;
  spec: { readonly referenced: number; readonly sweep: number };
}) => {
  if (referenced) return damage * spec.referenced;
  return blast ? damage * spec.sweep : damage;
};

export const healthOf = (mechanic: Mechanic) => {
  const parts = {
    strangler: () =>
      mechanic.kind === "strangler" ? mechanic.seams.reduce((n, s) => n + s.health, 0) : 0,
    prune: () =>
      mechanic.kind === "prune" ? mechanic.packages.reduce((n, p) => n + p.health, 0) : 0,
    gc: () => 0,
  } as const satisfies { [K in Mechanic["kind"]]: () => number };
  return parts[mechanic.kind]();
};

// ── The boss's health after a blow or a heal ─────────────────────────────────────────────────
// When the parts are the boss, its health is their sum, never a running total: blows taken
// away one by one drift in floating point, and left it a hair above zero with no part to hit.
export const healthAfter = ({
  parts,
  hp,
  change,
  max,
}: {
  parts: number | undefined;
  hp: number;
  change: number;
  max: number;
}) => parts ?? Math.min(max, hp + change);

// A boss falls once: blows that land while it is already falling do not fell it again.
export const falls = ({ hp, fighting }: { hp: number; fighting: boolean }) => fighting && hp <= 0;
