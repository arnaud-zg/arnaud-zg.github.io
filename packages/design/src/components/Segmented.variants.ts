import { defineVariants } from "../variants";

// `look`: "pills" for a setting, "tabs" for what is on show: the two side by side stay apart.
export const segmentedVariants = defineVariants({ look: ["pills", "tabs"] }, { look: "pills" });
