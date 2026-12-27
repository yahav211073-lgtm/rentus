import { NAVIGATION_START } from "@/lib/navigation-event";

/** מודיע ל-RentusLoader שהתחיל מעבר לעמוד אחר. */
export function onRouterTransitionStart(url: string) {
  window.dispatchEvent(new CustomEvent(NAVIGATION_START, { detail: url }));
}
