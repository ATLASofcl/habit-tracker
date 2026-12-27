# Habits use calendar days, not moments in time

**Status:** proposed, until the habit rules are agreed.

A check-in counts for the date the user sees on their own device. That date is passed around as text, such as `2026-12-27`, with no time or time zone. A habit is about "did I do it today", and a server set to UTC is often already on tomorrow when it is still evening in Ontario.

## Considered options

- **Save the exact time and work out the day later:** the usual choice for events. Every place that needs the day would then also need the user's time zone, and travelling could move a past check-in to another day.
- **JavaScript's `Date`:** it is always a moment in time, so a plain date can turn into the day before when it is shown in another time zone.
- **`Temporal.PlainDate`:** a plain date made for this, but Safari only added it in version 27.3 in December 2026, so many iPhones don't have it yet.
- **Text (chosen):** works everywhere, and two days can be compared directly. The few calculations it needs are all in [day.ts](../../packages/shared/src/day.ts), so moving to `Temporal` later mostly means changing that file.

## Consequences

- Any request that depends on the date has to include the user's date. The server can't work it out, only refuse a date that isn't today anywhere in the world.
- The day changes at midnight on the user's device. Something done just after midnight counts for the new day.
- Reminders would need a time zone, which nothing records today.
