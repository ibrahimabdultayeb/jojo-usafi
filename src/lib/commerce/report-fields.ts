import { parseTanzanianPhone } from "@/lib/domain/phone";

/**
 * The report form's own checks, field by field, so each problem is shown under its field
 * (Contact, redesign of 23 Dec 2026). The SAME rules as the server action
 * (`report-issue.ts`): an order number of 1–64 characters, a Tanzanian phone number, one of
 * the four kinds, and a description of 1–1,000 characters. The server still checks again.
 */
export const ISSUE_KINDS = ["damaged", "wrong_item", "missing_item", "other"] as const;
export type IssueKind = (typeof ISSUE_KINDS)[number];

/** In the order the fields appear, so the first problem is where focus goes. */
export const ISSUE_FIELDS = ["orderNumber", "phone", "kind", "message"] as const;
export type IssueField = (typeof ISSUE_FIELDS)[number];

/** "required": nothing usable was entered. "phone": a number that is not a Tanzanian mobile. */
export type IssueProblem = "required" | "phone";
export type IssueErrors = Partial<Record<IssueField, IssueProblem>>;

export function issueFieldErrors(values: { orderNumber: string; phone: string; kind: string; message: string }): IssueErrors {
  const errors: IssueErrors = {};
  const order = values.orderNumber.trim();
  if (!order || order.length > 64) errors.orderNumber = "required";
  if (!values.phone.trim()) errors.phone = "required";
  else if (!parseTanzanianPhone(values.phone).ok) errors.phone = "phone";
  if (!(ISSUE_KINDS as readonly string[]).includes(values.kind)) errors.kind = "required";
  const message = values.message.trim();
  if (!message || message.length > 1000) errors.message = "required";
  return errors;
}

/** The first field with a problem, in screen order. */
export function firstIssueField(errors: IssueErrors): IssueField | null {
  return ISSUE_FIELDS.find(field => errors[field]) ?? null;
}
