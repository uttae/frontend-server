type AskToLeave = (proceed: () => void) => void;

interface NavigateEvent extends Event {
  readonly navigationType: "push" | "replace" | "reload" | "traverse";
  readonly destination: { readonly key: string };
}

interface BrowserNavigation {
  traverseTo(key: string): unknown;
  addEventListener(type: "navigate", listener: (event: NavigateEvent) => void): void;
  removeEventListener(type: "navigate", listener: (event: NavigateEvent) => void): void;
}

declare global {
  interface Window {
    navigation?: BrowserNavigation;
  }
}

let askToLeave: AskToLeave | null = null;

function disarm(ask: AskToLeave) {
  if (askToLeave !== ask) return;
  askToLeave = null;
  window.navigation?.removeEventListener("navigate", onNavigate);
}

function onNavigate(event: NavigateEvent) {
  if (event.navigationType !== "traverse" || !event.cancelable) return;
  const { key } = event.destination;
  if (interceptLeave(() => window.navigation?.traverseTo(key))) event.preventDefault();
}

export function armLeaveGuard(ask: AskToLeave): () => void {
  askToLeave = ask;
  window.navigation?.addEventListener("navigate", onNavigate);
  return () => disarm(ask);
}

export function interceptLeave(proceed: () => void): boolean {
  const ask = askToLeave;
  if (ask === null) return false;
  ask(() => {
    disarm(ask);
    proceed();
  });
  return true;
}
