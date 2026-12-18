import { useEffect, useEffectEvent } from "react";

import { armLeaveGuard } from "@/lib/leave-guard";

export function usePlanReorderLeaveGuard(
  hasChanges: boolean,
  isSaving: boolean,
  onLeaveRequest: (proceed: () => void) => void,
) {
  const requestLeave = useEffectEvent(onLeaveRequest);
  const guardsInAppLeave = hasChanges && !isSaving;

  useEffect(() => {
    if (!guardsInAppLeave) return;
    return armLeaveGuard((proceed) => requestLeave(proceed));
  }, [guardsInAppLeave]);

  useEffect(() => {
    if (!hasChanges) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [hasChanges]);
}
