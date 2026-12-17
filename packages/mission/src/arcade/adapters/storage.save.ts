// The best scores and the maps cleared between visits, in localStorage, checked once here, as the
// settings are (storage.settings.ts). Nothing in it can stop the game: a browser that blocks
// storage, a full quota or a save someone edited by hand leave a run that simply is not remembered.
import * as z from "zod/mini"; // the small build: the schema loads with the game, not the page

import type { Run, Save } from "../domain/save.ts";
import type { Place } from "./storage.settings.ts";
import { NOTHING, recorded } from "../domain/save.ts";

const KEY = "mission";

const saved = z.object({
  best: z.record(z.string(), z.number()),
  cleared: z.array(z.string()),
});

export type SaveStore = { readonly record: (run: Run) => boolean }; // true: it beat the best

export const saveStoreOf = ({ storage }: Pick<Place, "storage">): SaveStore => {
  const read = (): Save => {
    try {
      const parsed = saved.safeParse(JSON.parse(storage().getItem(KEY) ?? "null"));
      return parsed.success ? parsed.data : NOTHING;
    } catch {
      return NOTHING; // no storage, or a save that is not JSON
    }
  };
  return {
    // Read again at each record, so two tabs open never undo each other's best.
    record: (run) => {
      const { save, beaten } = recorded(read(), run);
      try {
        storage().setItem(KEY, JSON.stringify(save));
      } catch {
        // private mode or a full quota: this run is not remembered
      }
      return beaten;
    },
  };
};
