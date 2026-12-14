// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { armLeaveGuard, interceptLeave } from "./leave-guard";

const navigation = Object.assign(new EventTarget(), { traverseTo: vi.fn() });
let disarms: Array<() => void> = [];

type Ask = (proceed: () => void) => void;
const askMock = () => vi.fn<Ask>();

function arm(ask: Ask) {
  const disarm = armLeaveGuard(ask);
  disarms.push(disarm);
  return disarm;
}

function navigate(navigationType: string, { cancelable = true, key = "entry-1" } = {}) {
  const event = Object.assign(new Event("navigate", { cancelable }), { navigationType, destination: { key } });
  navigation.dispatchEvent(event);
  return event;
}

beforeEach(() => {
  Object.defineProperty(window, "navigation", { configurable: true, value: navigation });
});

afterEach(() => {
  disarms.forEach((disarm) => disarm());
  disarms = [];
  navigation.traverseTo.mockReset();
  Reflect.deleteProperty(window, "navigation");
});

it("does not intercept when no guard is armed", () => {
  const proceed = vi.fn();
  expect(interceptLeave(proceed)).toBe(false);
  expect(proceed).not.toHaveBeenCalled();
});

it("asks the armed guard and leaves only after it confirms, without asking again", () => {
  const ask = askMock();
  arm(ask);
  const proceed = vi.fn();

  expect(interceptLeave(proceed)).toBe(true);
  expect(proceed).not.toHaveBeenCalled();

  ask.mock.lastCall?.[0]();
  expect(proceed).toHaveBeenCalledTimes(1);
  expect(interceptLeave(vi.fn())).toBe(false);
});

it("stops intercepting after the guard is disarmed, and an old disarm keeps a newer guard", () => {
  const disarmFirst = arm(askMock());
  disarmFirst();
  expect(interceptLeave(vi.fn())).toBe(false);

  const disarmOld = arm(askMock());
  arm(askMock());
  disarmOld();
  expect(interceptLeave(vi.fn())).toBe(true);
});

it("cancels a browser back or forward and traverses to the same entry after the guard confirms", () => {
  const ask = askMock();
  arm(ask);

  const back = navigate("traverse", { key: "previous" });
  expect(back.defaultPrevented).toBe(true);
  expect(ask).toHaveBeenCalledTimes(1);

  ask.mock.lastCall?.[0]();
  expect(navigation.traverseTo).toHaveBeenCalledWith("previous");
  expect(navigate("traverse", { key: "previous" }).defaultPrevented).toBe(false);
});

it("leaves push, replace and non-cancelable traversals alone", () => {
  const ask = askMock();
  arm(ask);

  expect(navigate("push").defaultPrevented).toBe(false);
  expect(navigate("replace").defaultPrevented).toBe(false);
  expect(navigate("traverse", { cancelable: false }).defaultPrevented).toBe(false);
  expect(ask).not.toHaveBeenCalled();
});

it("stops listening for back and forward once disarmed", () => {
  const ask = askMock();
  arm(ask)();

  expect(navigate("traverse").defaultPrevented).toBe(false);
  expect(ask).not.toHaveBeenCalled();
});

it("still guards in-app links when the browser has no Navigation API", () => {
  Reflect.deleteProperty(window, "navigation");
  const ask = askMock();
  arm(ask);

  expect(interceptLeave(vi.fn())).toBe(true);
  expect(ask).toHaveBeenCalledTimes(1);
});
