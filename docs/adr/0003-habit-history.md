# A habit is a list of dated changes

**Status:** proposed, until the habit rules are agreed. How the list is saved in the database is still open.

Creating, editing, archiving or restoring a habit adds an entry with a start day and the full settings from then on. Entries are never edited, and only deleting the habit removes them. Each past day or week is judged by the goal it had, so making a habit harder today can't turn last month's done days into missed ones.

## Considered options

- **Keep only the current settings:** the simplest, but every edit would judge the whole past by the new goal. Restoring an archived habit would also make every day of the break look missed.
- **Save the result of each day and week:** past results would stay put, but they could disagree with the check-ins after a correction, and something would have to run when each day ends.
- **Keep dated changes and work out the results (chosen):** past results stay correct without saving them, and the list also serves as the change history that users could see later.

## Consequences

- Results are worked out each time by `habitPeriods` in [periods.ts](../../packages/shared/src/periods.ts). Streaks, statistics and screens should read its answer and not decide again what was due.
- One result does have to be saved. When a weekly goal is ended partway through a week, the entry keeps whether that week was already done or missed, because check-ins don't show whether they came before or after the change.
- There is no single "current settings" record to update. The newest entry has the latest settings, but they may not have started yet.
