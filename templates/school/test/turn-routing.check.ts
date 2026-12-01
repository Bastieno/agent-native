import { isQuickStaffMessage } from "../server/lib/turn-routing.js";

let failed = 0;
function check(message: string, quick: boolean) {
  const got = isQuickStaffMessage(message);
  const ok = got === quick;
  if (!ok) failed++;
  console.log(
    `  ${ok ? "ok  " : "FAIL"}  ${quick ? "quick " : "role  "} ${message}`,
  );
}

// One small change: the cheap model.
check("Make Andrew Joseph the main teacher of JAMB Science Physics", true);
check("Invite Dr Seb Bastien as a teacher, sebastienohub@gmail.com", true);
check("Rename Francis Nduamaka's account to Francis Ndumaka", true);
check("Change Ben's role to subject coordinator", true);
// Questions as before.
check("Who has not prepared this week?", true);
// Anything bigger or irreversible stays on the role's model.
check("Make every teacher a coordinator", false);
check("Remove Andrew Joseph from the school", false);
check("Make a worksheet for JSS1 on fractions", false);
check("Write the curriculum for Biology", false);
check("Publish the marks", false);
check("go ahead", false);
check("Assign each class a teacher", false);

if (failed) {
  console.log(`\n${failed} failed`);
  process.exit(1);
}
console.log("\nall passed");
