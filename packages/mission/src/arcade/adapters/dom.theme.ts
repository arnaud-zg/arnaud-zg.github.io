// The site's theme, where the site keeps it (an <html> attribute, a storage key), else the system's.
import type { Shift } from "../../campaign/domain/levels/catalog/foes.ts";

export type ThemePlace = { readonly attribute: string; readonly storageKey: string };

const asShift = (value: string | null): Shift | undefined =>
  value === "dark" || value === "light" ? value : undefined;

export const themeOf = (place: ThemePlace) => {
  const root = document.documentElement;
  const name = `data-${place.attribute}`;
  return {
    read: (): Shift =>
      asShift(root.getAttribute(name)) ??
      (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"),
  };
};
