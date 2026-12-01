import posthog from "posthog-js";
import type { Action } from "@/features/prototype/model";

const configured = Boolean(
  import.meta.env.VITE_PUBLIC_POSTHOG_PROJECT_TOKEN && import.meta.env.VITE_PUBLIC_POSTHOG_HOST,
);

export function logPrototypeTransition(action: Action) {
  if (!configured) return;

  switch (action.type) {
    case "submit":
      posthog.logger.info("application submitted", { workflow: "candidate" });
      break;
    case "publish":
      posthog.logger.info("job publication saved", {
        publication_status: action.job.publicationStatus,
      });
      break;
    case "stage":
      posthog.logger.info("application stage changed", { stage: action.stage });
      break;
  }
}
