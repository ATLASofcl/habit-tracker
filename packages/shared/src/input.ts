/**
 * Checks for what people type into forms. The website uses them to show messages, and the API has
 * to run them again, because a request doesn't have to come from the website.
 */
import { isDay, type Weekday } from "./day.ts";
import type { CheckIn, Goal, HabitSettings } from "./habit.ts";

/** One message per field that needs fixing, in the order the fields should appear in the form. */
export type FieldErrors<Field extends string> = Partial<Record<Field, string>>;

/** The cleaned-up value, or what to fix. */
export type Checked<Value, Field extends string> =
  | { ok: true; value: Value }
  | { ok: false; errors: FieldErrors<Field> };

export type HabitField =
  | "name"
  | "unit"
  | "goal"
  | "weekdays"
  | "days"
  | "times"
  | "amount"
  | "total";

export interface Credentials {
  email: string;
  password: string;
}

export const NAME_MAX = 100;
export const UNIT_MAX = 20;
export const TIMES_MAX = 100;
export const AMOUNT_MAX = 1_000_000;
/** Better Auth's own defaults. If one changes, change it in the API's Better Auth settings too. */
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 128;

/**
 * Checks the create and edit form, or a request to the API. Extra spaces and unknown fields are
 * dropped. Numbers have to be numbers, so read them with `valueAsNumber`.
 */
export function checkHabit(input: unknown): Checked<HabitSettings, HabitField> {
  const fields = asFields(input);
  const goalFields = asFields(fields.goal);
  const errors: FieldErrors<HabitField> = {};

  const name = asText(fields.name);
  if (!name) errors.name = "Enter a name.";
  else if (name.length > NAME_MAX) errors.name = `Use ${NAME_MAX} characters or fewer.`;

  const unit = asText(fields.unit) || undefined;
  const hasAmount = isGiven(goalFields.amount) || isGiven(goalFields.total);
  if (!unit && hasAmount) errors.unit = "Enter a unit, such as pages.";
  else if (unit && unit.length > UNIT_MAX) errors.unit = `Use ${UNIT_MAX} characters or fewer.`;

  const goal = checkGoal(goalFields, unit !== undefined, errors);
  if (!goal || Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, value: unit ? { name, unit, goal } : { name, goal } };
}

/**
 * Checks a check-in before it is saved. The amount is optional, because some habits don't have one.
 *
 * Returns only the day, times and amount, or a message for each wrong field.
 */
export function checkCheckIn(input: unknown): Checked<CheckIn, keyof CheckIn>{
  const {day, times, amount} = asFields(input);
  const errors : FieldErrors<keyof CheckIn> = {};

  if (!isDay(day)){errors.day = "Enter a real date"} 
  if (!isWhole(times, TIMES_MAX)){errors.times = `Enter a whole number from 1 to ${TIMES_MAX}`};
  if (isGiven(amount) && !isAmount(amount)){errors.amount = AMOUNT_MESSAGE} 

  if (!isDay(day) || !isWhole(times, TIMES_MAX) || Object.keys(errors).length > 0) {
    return {ok: false, errors};
  }
  return {ok: true, value: {day, times, ...(isGiven(amount) && { amount: Number(amount)})}};
}

/** Reads the goal and adds a message to `errors` for each part that is wrong. */
function checkGoal(
  { per, weekdays, days, times, amount, total }: Record<string, unknown>,
  hasUnit: boolean,
  errors: FieldErrors<HabitField>,
): Goal | undefined {
  const goalAmount = { ...(isGiven(amount) && { amount: Number(amount) }) };

  if (per === "day") {
    if (!isWeekdays(weekdays)) errors.weekdays = "Choose at least one day.";
    if ((hasUnit || isGiven(amount)) && !isAmount(amount)) errors.amount = AMOUNT_MESSAGE;
    if (!isWeekdays(weekdays)) return undefined;
    return { per, weekdays: [...new Set(weekdays)].toSorted((a, b) => a - b), ...goalAmount };
  }

  if (per === "week") {
    if (isGiven(days) && !isWhole(days, 7)) errors.days = "Enter a number from 1 to 7.";
    else if (isGiven(amount) && !isGiven(days)) errors.days = "Enter how many days a week.";
    else if (!isGiven(days) && !isGiven(times) && !isGiven(total)) {
      errors.days = "Enter how many days or times a week.";
    }

    if (isGiven(times) && !isWhole(times, TIMES_MAX)) {
      errors.times = `Enter a whole number from 1 to ${TIMES_MAX}.`;
    } else if (isGiven(times) && isGiven(days)) {
      errors.times = "Choose a number of days or a number of times, not both.";
    }

    if (isGiven(amount) && !isAmount(amount)) errors.amount = AMOUNT_MESSAGE;
    else if (hasUnit && !isGiven(amount) && !isGiven(total)) errors.amount = AMOUNT_MESSAGE;

    if (isGiven(total) && !isAmount(total)) errors.total = AMOUNT_MESSAGE;
    else if (isGiven(total) && isGiven(amount)) {
      errors.total = "Choose an amount per day or a weekly total, not both.";
    }

    return {
      per,
      ...(isGiven(days) && { days: Number(days) }),
      ...(isGiven(times) && { times: Number(times) }),
      ...(isGiven(total) && { total: Number(total) }),
      ...goalAmount,
    };
  }

  errors.goal = "Choose how often it repeats.";
  return undefined;
}

/** Checks the sign-up form. */
export function checkSignUp(input: unknown): Checked<Credentials, keyof Credentials> {
  const { email, password, errors } = readCredentials(input);
  if (password.length < PASSWORD_MIN) {
    errors.password = `Use at least ${PASSWORD_MIN} characters.`;
  } else if (password.length > PASSWORD_MAX) {
    errors.password = `Use ${PASSWORD_MAX} characters or fewer.`;
  }
  return credentialsResult(email, password, errors);
}

/**
 * Checks the login form. It doesn't check the password's length, so people can still log in with an
 * older password if the limits ever change.
 */
export function checkLogin(input: unknown): Checked<Credentials, keyof Credentials> {
  const { email, password, errors } = readCredentials(input);
  if (!password) errors.password = "Enter your password.";
  return credentialsResult(email, password, errors);
}

function readCredentials(input: unknown) {
  const fields = asFields(input);
  const email = asText(fields.email);
  // Spaces in a password are kept, because they can be part of it
  const password = typeof fields.password === "string" ? fields.password : "";
  const errors: FieldErrors<keyof Credentials> = {};
  // Only catches typing mistakes. Sending an email is the one real test of an address.
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = "Enter an email address like name@example.com.";
  }
  return { email, password, errors };
}

function credentialsResult(
  email: string,
  password: string,
  errors: FieldErrors<keyof Credentials>,
): Checked<Credentials, keyof Credentials> {
  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, value: { email, password } };
}

const AMOUNT_MESSAGE = `Enter an amount above 0, up to ${AMOUNT_MAX.toLocaleString("en")}.`;

function asFields(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null ? { ...value } : {};
}

function asText(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function isGiven(value: unknown): boolean {
  return value !== undefined && value !== null;
}

function isWhole(value: unknown, max: number): value is number {
  return Number.isInteger(value) && Number(value) >= 1 && Number(value) <= max;
}

function isAmount(value: unknown): value is number {
  return typeof value === "number" && value > 0 && value <= AMOUNT_MAX;
}

function isWeekdays(value: unknown): value is Weekday[] {
  return Array.isArray(value) && value.length > 0 && value.every((day) => isWhole(day, 7));
}
