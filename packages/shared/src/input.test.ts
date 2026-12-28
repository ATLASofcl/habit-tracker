import { expect, test } from "vitest";
import { checkHabit, checkLogin, checkSignUp, PASSWORD_MAX } from "./input.ts";

/** The fields with a message for a habit with this goal and unit. */
function wrongFields(goal: unknown, unit?: string) {
  const checked = checkHabit({ name: "Read", unit, goal });
  return checked.ok ? [] : Object.keys(checked.errors);
}

test("a valid habit comes back cleaned up", () => {
  const input = {
    name: "  Read ",
    unit: " pages ",
    archived: true,
    goal: { per: "day", weekdays: [5, 1, 3, 1], amount: 20, days: 4 },
  };
  expect(checkHabit(input)).toEqual({
    ok: true,
    value: { name: "Read", unit: "pages", goal: { per: "day", weekdays: [1, 3, 5], amount: 20 } },
  });
});

test("every combination in the habit rules is allowed", () => {
  expect(wrongFields({ per: "day", weekdays: [1] })).toEqual([]);
  expect(wrongFields({ per: "week", days: 3 })).toEqual([]);
  expect(wrongFields({ per: "week", times: 3 })).toEqual([]);
  expect(wrongFields({ per: "week", days: 3, amount: 5 }, "km")).toEqual([]);
  expect(wrongFields({ per: "week", total: 100 }, "pages")).toEqual([]);
  expect(wrongFields({ per: "week", total: 100, days: 3 }, "pages")).toEqual([]);
  expect(wrongFields({ per: "week", total: 99.5, times: 3 }, "pages")).toEqual([]);
});

test("other combinations are refused", () => {
  expect(wrongFields({ per: "week" })).toEqual(["days"]);
  expect(wrongFields({ per: "week", days: 3, times: 3 })).toEqual(["times"]);
  expect(wrongFields({ per: "week", times: 3, amount: 5 }, "km")).toEqual(["days"]);
  expect(wrongFields({ per: "week", days: 3, amount: 5, total: 9 }, "km")).toEqual(["total"]);
  expect(wrongFields({ per: "week", days: 3 }, "km")).toEqual(["amount"]);
  expect(wrongFields({ per: "day", weekdays: [1] }, "km")).toEqual(["amount"]);
  expect(wrongFields({ per: "day", weekdays: [1], amount: 5 })).toEqual(["unit"]);
});

test("bad values are refused", () => {
  for (const weekdays of [[], [0], [8], ["1"], "1", undefined]) {
    expect(wrongFields({ per: "day", weekdays })).toEqual(["weekdays"]);
  }
  for (const days of [0, 8, 2.5, "3", Number.NaN]) {
    expect(wrongFields({ per: "week", days })).toEqual(["days"]);
  }
  for (const total of [0, -1, "100", Number.NaN, Number.POSITIVE_INFINITY]) {
    expect(wrongFields({ per: "week", total }, "pages")).toEqual(["total"]);
  }
  for (const input of [undefined, null, "text", [], {}]) {
    expect(checkHabit(input)).toMatchObject({ ok: false, errors: { name: "Enter a name." } });
  }
  expect(checkHabit({ name: "a".repeat(101), goal: { per: "week", days: 1 } }).ok).toBe(false);
});

test("sign-up needs an email address and a long enough password", () => {
  expect(checkSignUp({ email: " name@example.com ", password: " 8 chars" })).toEqual({
    ok: true,
    value: { email: "name@example.com", password: " 8 chars" },
  });
  expect(checkSignUp({ email: "name@example", password: "short" })).toEqual({
    ok: false,
    errors: {
      email: "Enter an email address like name@example.com.",
      password: "Use at least 8 characters.",
    },
  });
  const tooLong = "a".repeat(PASSWORD_MAX + 1);
  expect(checkSignUp({ email: "name@example.com", password: tooLong }).ok).toBe(false);
});

test("login accepts a password of any length, but not an empty one", () => {
  expect(checkLogin({ email: "name@example.com", password: "short" }).ok).toBe(true);
  expect(checkLogin({ email: "name@example.com", password: "" })).toEqual({
    ok: false,
    errors: { password: "Enter your password." },
  });
  expect(checkLogin(null).ok).toBe(false);
});
