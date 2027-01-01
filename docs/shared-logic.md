# Shared logic

The rules for habits, schedules and form input, in [`packages/shared`](../packages/shared). It is plain TypeScript with no React, database or network code, so the website and the API give the same answers.

The website already uses it. For the API, add `"@habit-tracker/shared": "workspace:*"` to the dependencies in `apps/api/package.json` and run `pnpm install`.

## How it fits together

A habit is a list of changes, and new ones are only ever added to the end. `habitPeriods` reads that list with the check-ins and says how each day or week turned out. Everything else, such as streaks and stats, reads its answer.

The [glossary](glossary.md) explains the words. The reasons are in the records on [calendar days](adr/0002-calendar-days.md) and [habit history](adr/0003-habit-history.md).

```ts
import { createHabit, habitPeriods, localDay } from "@habit-tracker/shared";

const today = localDay();
const settings = { name: "Gym", goal: { per: "week", days: 3 } } as const;

const history = [createHabit(settings, { today, startNow: true })];
const checkIns = [{ day: today, times: 1 }];

const current = habitPeriods(history, checkIns, today).at(-1);
// { goal: { per: "week", days: 3 }, progress: { days: 1, times: 1, amount: 0 }, result, daysLeft, start, end }
```

| File | What it has |
|---|---|
| [habit.ts](../packages/shared/src/habit.ts) | What a goal, habit, change and check-in look like |
| [periods.ts](../packages/shared/src/periods.ts) | `habitPeriods`: done, missed, open, off or not counted, for every day or week |
| [streaks.ts](../packages/shared/src/streaks.ts) | `habitStreaks`: the current and longest streak, from the list `habitPeriods` returns |
| [stats.ts](../packages/shared/src/stats.ts) | `completionRate` for one habit, and `overallCompletionRate` across all of them |
| [changes.ts](../packages/shared/src/changes.ts) | Creating, editing, archiving and restoring |
| [input.ts](../packages/shared/src/input.ts) | Checks for check-ins and the habit, sign-up and login forms |
| [day.ts](../packages/shared/src/day.ts) | Calendar days as `YYYY-MM-DD` text |

The tests beside these files show each rule with an example.

## Using it in a page

**Check a form.** Each message belongs to one field, and they come in form order, so the first one is the field to move the cursor to.

```ts
const checked = checkHabit(formValues);
if (checked.ok) save(checked.value);
else showErrors(checked.errors); // { name: "Enter a name." }
```

**Save a change.** `createHabit`, `editHabit`, `archiveHabit` and `restoreHabit` each return one entry to add to the history. `editHabit` returns nothing if the settings are the same.

**Show the "start now" checkbox.** `canStartNow` answers for creating and restoring, and `canApplyNow` for editing.

**Warn that ticking it means a missed week.** Try the change before saving it:

```ts
const change = editHabit(history, newSettings, { today, startNow: true, checkIns });
const preview = change && habitPeriods([...history, change], checkIns, today).at(-1);
if (preview?.result === "missed") warn(preview.daysLeft);
```

**List what is due today.** Skip habits where `isArchived(history)` is true or the last period's result is `off`.

**Show streaks and completion rates.** They read the list from `habitPeriods`, one habit at a time. Both start over when a habit switches between daily and weekly.

```ts
const periods = habitPeriods(history, checkIns, today);

habitStreaks(periods); // { current: 2, longest: 3 }
completionRate(periods); // 0.75, or undefined if nothing was done or missed yet
```

`overallCompletionRate` takes each habit's rate and returns the average. It skips habits without one.

## In the API

- Run the same input checks again, because a request doesn't have to come from the website.
- The user's date has to come from the browser. Refuse it if `isTodaySomewhere` says no.
