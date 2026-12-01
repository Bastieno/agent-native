/**
 * How an address is shown. A learner made without an email has one made up
 * behind the scenes (`<id>@<school address>.invalid`, see
 * `server/lib/student-login.ts`); people know them by the ID, so show that.
 */
export function displayAddress(email: string | null | undefined): string {
  if (!email) return "";
  if (!email.toLowerCase().endsWith(".invalid")) return email;
  return `ID ${email.slice(0, email.lastIndexOf("@"))}`;
}
