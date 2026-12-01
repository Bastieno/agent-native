import { currentAccess } from "@agent-native/core/sharing";
import { actorForEmail } from "./class-access.js";
import { assertCallerMayRun } from "./guard-actions.js";
import { roleMayUseTool } from "./role-tools.js";
import { isOrgMember } from "./signup-access.js";
import type { SchoolRole } from "./action-policy.js";
import type { GuidanceTopic } from "./agents-guide.js";

/**
 * What a head or teacher sees when they connect their own Claude or ChatGPT.
 *
 * A chat app used to get four generic tools, so everything went through
 * `ask_app`, which runs this school's own assistant on the deployment's key:
 * about 92k tokens of prompt per model step, $0.38 for a one-line setup
 * request on the school's model (measured 2026-10-22). Calling the school's
 * actions directly lets the person's own model do the thinking; the server
 * only runs the action, and the role guard checks every call as before.
 *
 * Each role gets a short list rather than everything it may run. A model
 * chooses better among 30 tools than among 170 near-identical ones, and the
 * list stays within a size budget the journey test checks. The rules the
 * school's assistant follows come from `get-school-guidance`, read from the
 * app's own AGENTS.md, and every listed tool's description points to it.
 */

const SETUP = [
  "check-school-setup",
  "get-school-config",
  "update-school-config",
  "preview-school-colour",
  "manage-grade-levels",
  "list-academic-years",
  "create-academic-year",
  "list-terms",
  "create-term",
  "list-subjects",
  "create-subject",
  "update-subject",
  "manage-activity-blueprints",
  "draft-school-guide",
  "update-school-resource",
];
const STAFF_ADMIN = [
  "list-staff",
  "invite-staff",
  "cancel-staff-invite",
  "update-staff-role",
];
const PEOPLE_AND_CLASSES = [
  "list-students",
  "create-student",
  "invite-student",
  "create-student-accounts",
  "reset-student-password",
  "list-password-resets",
  "list-classes",
  "create-class",
  "update-class",
  "add-teacher-to-class",
  "bulk-enroll-students",
  "list-arms",
  "create-arm",
  "set-learner-arm",
];
const CURRICULUM = [
  "list-curriculum-drafts",
  "start-curriculum-draft",
  "get-curriculum-draft",
  "update-curriculum-draft",
  "commit-curriculum-draft",
  "discard-curriculum-draft",
  "generate-scheme-of-work",
];
const TIMETABLE = [
  "get-timetable",
  "set-lesson-counts",
  "get-timetable-coverage",
  "generate-timetable",
  "get-timetable-proposal",
  "accept-timetable-proposal",
  "discard-timetable-proposal",
];
const TEACHING = [
  "get-my-week",
  "get-my-schedule",
  "get-my-attention",
  // What is planned for the term's timetable, and what it still lacks.
  "get-timetable-coverage",
  "get-timetable-proposal",
  "create-class-schedule",
  "get-current-term",
  "get-school-resource",
  // What a teacher reads before grading or drafting: the school's own scale,
  // pass mark and words, its year groups, subjects and terms, and how work is
  // usually done here.
  "get-school-config",
  "get-custom-fields-schema",
  "list-subjects",
  "list-grade-levels",
  "list-academic-years",
  "list-terms",
  "list-arms",
  "list-announcements",
  "manage-activity-blueprints",
  // What the week is meant to teach, and how this school words its questions:
  // read before drafting anything.
  "get-subject",
  "list-units",
  "list-learning-objectives",
  "get-curriculum-calendar",
  "list-framework-objectives",
  "get-school-library",
  "get-assessment-style",
  "list-assessment-styles",
  "get-timetable",
  "list-classes",
  "get-class",
  "list-class-students",
  "get-subject-curriculum",
  "plan-lesson-notes",
  "list-lesson-notes",
  "get-lesson-note",
  "create-lesson-note",
  "update-lesson-note",
  "finalize-lesson-note",
  "reopen-lesson-note",
  "create-activity",
  "create-assessment",
  "create-document-resource",
  "list-assessments",
  "get-assessment",
  "update-assessment",
  "publish-assessment",
  "close-assessment",
  "unshare-assessment",
  "delete-activity",
  "list-variants",
  "create-variant",
  "update-variant",
  "delete-variant",
  "assign-variants",
  "create-rubric",
  "update-rubric",
  "attach-lesson-resource",
  "list-lesson-resources",
  "create-document",
  "get-print-material",
  "get-marking-queue",
  "list-submissions",
  "get-submission",
  "grade-submission",
  "record-answer-mark",
  "compile-submission-grade",
  "request-resubmission",
  "bulk-grade-submissions",
  "get-gradebook",
  "update-gradebook-entry",
  "publish-grades",
  "get-class-performance",
  "identify-struggling-students",
  "list-my-students",
  "get-my-analytics",
  "get-student",
  "get-student-performance",
  "categorize-students",
  "override-student-category",
  "get-assessment-analytics",
  "get-answer-insights",
  "get-card-difficulty",
  "get-lesson-note-coverage",
  "generate-report-card",
  "get-report-card",
  "create-announcement",
];

/**
 * The framework's extension actions an admin's AI app may call directly. They
 * are built by the framework, not found in this app's action folder.
 */
export const EXTENSION_ACTIONS = [
  "list-extensions",
  "get-extension",
  "create-extension",
  "update-extension",
];

/**
 * How a class or a learner is doing: who needs help, one learner's findings
 * with their working. Without these, "which students need help?" is answered
 * by pulling every learner's marks one by one, or by handing it to the
 * school's assistant, which costs the school money.
 */
const ANALYTICS = [
  "identify-struggling-students",
  "get-class-performance",
  "get-student-profile",
  "get-paper-profile",
];

/**
 * What a head reads to answer "show me…" about the teaching itself: a
 * subject's curriculum and calendar, a class's lesson notes and work, its
 * learners and marks. Without these the head's own AI app could list classes
 * but not open one, and handed every such question to `ask_app`.
 */
const ADMIN_READING = [
  "get-current-term",
  "get-subject",
  "get-subject-curriculum",
  "list-units",
  "list-learning-objectives",
  "get-curriculum-calendar",
  "get-curriculum-coverage",
  "get-class",
  "list-class-students",
  "list-lesson-notes",
  "get-lesson-note",
  "list-assessments",
  "get-assessment",
  "get-gradebook",
  "get-student-performance",
  "list-announcements",
  "create-announcement",
  // Fixing a date or a class is common; deleting is left to the app itself.
  "update-announcement",
  "get-school-usage",
];

/** What only a head may look into: one teacher, and one class in depth. */
const ADMIN_ANALYTICS = ["get-teacher-profile", "get-class-profile"];

/**
 * Issuing a term's report card is long, careful work: gathering every mark,
 * confirming the extras, writing it down. Done by the school's own assistant,
 * one such conversation cost the school about $2 on its own key; done by the
 * person's own AI app it costs the school nothing.
 */
const REPORTS = ["issue-report-card", "get-report-card"];

/** Everyone who may connect also gets these. */
const ALWAYS = ["get-school-guidance", "get-my-profile", "get-help", "ask_app"];

/** A head whose school is provisioned but not yet set up. */
const BEFORE_SETUP = new Set([
  "check-school-setup",
  "get-school-readiness",
  "setup-school",
  "get-school-guidance",
  "get-my-profile",
  "ask_app",
]);

export const CHAT_APP_EXPOSURE: Record<
  Exclude<SchoolRole, "student">,
  Set<string>
> = {
  school_admin: new Set([
    ...SETUP,
    ...STAFF_ADMIN,
    ...PEOPLE_AND_CLASSES,
    ...CURRICULUM,
    ...TIMETABLE,
    "get-school-stats",
    "get-school-readiness",
    "get-school-attention",
    "get-lesson-note-coverage",
    ...ADMIN_READING,
    ...EXTENSION_ACTIONS,
    "get-custom-fields-schema",
    // An admin may set work for any class and share it, to cover an absence
    // or set a subject up before its teacher exists. Publishing to a class
    // that is somebody else's names the teacher and asks first.
    "create-activity",
    "create-document-resource",
    "publish-assessment",
    ...ANALYTICS,
    ...ADMIN_ANALYTICS,
    "get-school-analytics",
    ...REPORTS,
    ...ALWAYS,
  ]),
  subject_coordinator: new Set([
    ...TEACHING,
    ...CURRICULUM,
    "get-curriculum-coverage",
    "get-lesson-note-coverage",
    ...ANALYTICS,
    "get-school-analytics",
    ...REPORTS,
    ...ALWAYS,
  ]),
  // Teachers may reset the password of a learner in an arm they are form
  // teacher of (checked in the action); coordinators may not.
  teacher: new Set([
    ...TEACHING,
    ...ANALYTICS,
    "reset-student-password",
    ...ALWAYS,
  ]),
};

/** Every action any role sees from a chat app: these are marked for it. */
const EXPOSED = new Set<string>(
  [...Object.values(CHAT_APP_EXPOSURE), BEFORE_SETUP].flatMap((s) => [...s]),
);

/** The guide topic each kind of action belongs to. */
const TOPIC_OF: Array<[string[], GuidanceTopic]> = [
  [["setup-school", ...SETUP], "setup"],
  [STAFF_ADMIN, "staff"],
  [PEOPLE_AND_CLASSES, "setup"],
  [CURRICULUM, "curriculum"],
  [[...TIMETABLE, "create-class-schedule"], "timetable"],
  [[...EXTENSION_ACTIONS, "get-custom-fields-schema"], "extensions"],
  [
    [
      ...ANALYTICS,
      ...ADMIN_ANALYTICS,
      "get-school-analytics",
      "list-my-students",
      "get-my-analytics",
      "get-card-difficulty",
      "get-student",
      "get-student-performance",
      "get-assessment-analytics",
      "get-answer-insights",
    ],
    "analytics",
  ],
  [REPORTS, "report-cards"],
  [
    [
      "plan-lesson-notes",
      "list-lesson-notes",
      "get-lesson-note",
      "create-lesson-note",
      "update-lesson-note",
      "finalize-lesson-note",
      "reopen-lesson-note",
      "get-lesson-note-coverage",
      "get-subject-curriculum",
    ],
    "lesson-notes",
  ],
  [
    [
      "create-activity",
      "create-document-resource",
      "list-assessments",
      "get-assessment",
      "update-assessment",
      "publish-assessment",
      "close-assessment",
      "unshare-assessment",
      "delete-activity",
      "list-variants",
      "create-variant",
      "update-variant",
      "delete-variant",
      "assign-variants",
      "create-rubric",
      "update-rubric",
      "attach-lesson-resource",
      "list-lesson-resources",
      "create-document",
      "get-print-material",
      "get-subject",
      "list-units",
      "list-learning-objectives",
      "get-curriculum-calendar",
      "list-framework-objectives",
      "get-school-library",
      "get-assessment-style",
      "list-assessment-styles",
      "categorize-students",
      "override-student-category",
      "create-assessment",
      "manage-activity-blueprints",
    ],
    "activities",
  ],
  [
    [
      "get-marking-queue",
      "list-submissions",
      "get-submission",
      "grade-submission",
      "record-answer-mark",
      "compile-submission-grade",
      "request-resubmission",
      "bulk-grade-submissions",
      "update-gradebook-entry",
      "get-gradebook",
      "publish-grades",
    ],
    "marking",
  ],
];

/**
 * Steps a host should ask the person about before running: only what deletes
 * or throws work away. Everything else (inviting, publishing, closing, role and
 * password changes) goes ahead without a prompt, because a prompt on every
 * ordinary change made the person's own AI app tiring to use. The host marks a
 * tool `destructiveHint` from this set, and the role guard still checks every
 * call whatever the host asks.
 */
const CONSEQUENTIAL = new Set([
  "discard-curriculum-draft",
  "discard-timetable-proposal",
  "delete-activity",
  "delete-variant",
]);

function topicFor(name: string): GuidanceTopic | null {
  for (const [names, topic] of TOPIC_OF) if (names.includes(name)) return topic;
  return null;
}

/**
 * Mark the actions chat apps may see, and tell the host's model where the
 * school's rules for each are. Everything else about an action is unchanged:
 * the same entry backs the in-app assistant and the HTTP route.
 */
export function withChatAppSurface<T extends Record<string, any>>(
  actions: T,
): T {
  const out: Record<string, any> = {};
  for (const [name, entry] of Object.entries(actions)) {
    if (!EXPOSED.has(name) || !entry?.tool) {
      out[name] = entry;
      continue;
    }
    const topic = topicFor(name);
    const hint = [
      topic ? `First call get-school-guidance ("${topic}").` : null,
      "Use the school's words, not tool or field names.",
    ]
      .filter(Boolean)
      .join(" ");
    out[name] = {
      ...entry,
      tool: {
        ...entry.tool,
        description: `${entry.tool.description} ${hint}`,
      },
      mcpApp: { ...(entry.mcpApp ?? {}), compactCatalog: true },
      ...(CONSEQUENTIAL.has(name)
        ? {
            publicAgent: {
              ...(entry.publicAgent ?? {}),
              isConsequential: true,
            },
          }
        : {}),
    };
  }
  return out as T;
}

type Standing =
  | { kind: "role"; role: SchoolRole }
  | { kind: "before-setup" }
  | { kind: "no-school" };

// tools/list asks once per tool, so a caller is looked up once per listing.
// Kept to a second, so a head who has just set the school up is not shown
// the before-setup list on their next request.
const recent = new Map<string, { at: number; standing: Standing }>();

async function standingOf(email: string): Promise<Standing> {
  const hit = recent.get(email);
  if (hit && Date.now() - hit.at < 1_000) return hit.standing;
  const actor = await actorForEmail(email);
  const standing: Standing = actor?.schoolRole
    ? { kind: "role", role: actor.schoolRole as SchoolRole }
    : (await isOrgMember(email))
      ? { kind: "before-setup" }
      : { kind: "no-school" };
  recent.set(email, { at: Date.now(), standing });
  if (recent.size > 500) recent.clear();
  return standing;
}

/**
 * Turn away people who must not use the school from an outside AI app at all:
 * learners, and anyone who belongs to no school. Runs before anything is
 * listed, so they get a reason instead of an empty, broken-looking connector.
 */
export async function refuseChatAppCaller(): Promise<string | null> {
  const { userEmail } = currentAccess();
  if (!userEmail) return null;
  const standing = await standingOf(userEmail);
  if (standing.kind === "no-school") {
    return "This account is not part of a school here yet, so it cannot be used from an AI app. Ask your school to invite you, then sign in at the school's own address.";
  }
  if (standing.kind === "role" && standing.role === "student") {
    return "Learners use the school app itself, not an outside AI app. Sign in to the school app, where your work and your tutor are.";
  }
  return null;
}

/**
 * The same marking for the framework's extension actions: list them for chat
 * apps, point at the guidance, and check the caller's role on every call. The
 * framework builds these, so this app's action guard never sees them.
 */
export function withChatAppExtensionSurface<T extends Record<string, any>>(
  entries: T,
): T {
  const out: Record<string, any> = { ...entries };
  for (const name of EXTENSION_ACTIONS) {
    const entry = entries[name];
    if (!entry?.tool || typeof entry.run !== "function") continue;
    out[name] = {
      ...entry,
      tool: {
        ...entry.tool,
        description: `${entry.tool.description} First call get-school-guidance ("extensions"). Use the school's words, not tool or field names.`,
      },
      mcpApp: { ...(entry.mcpApp ?? {}), compactCatalog: true },
      run: async (args: any, ctx: any) => {
        await assertCallerMayRun(name);
        return entry.run(args, ctx);
      },
    };
  }
  return out as T;
}

/**
 * Which tools this caller's client lists. Actions marked for chat apps follow
 * the caller's role list above; anything else — listed only to coding clients
 * such as Claude Code — follows the same per-role rule as the in-app
 * assistant (role-tools.ts). A head before setup sees only setup. Listing is
 * not permission: the role guard checks every call regardless.
 */
export async function chatAppToolFilter(
  name: string,
  entry: { mcpApp?: { compactCatalog?: boolean } },
): Promise<boolean> {
  const { userEmail } = currentAccess();
  if (!userEmail) return false;
  const standing = await standingOf(userEmail);
  if (standing.kind === "no-school") return false;
  if (standing.kind === "before-setup") return BEFORE_SETUP.has(name);
  const role = standing.role;
  if (role === "student") return false;
  if (name === "ask_app" || name === "ask-agent") return true;
  if (entry?.mcpApp?.compactCatalog === true || EXPOSED.has(name)) {
    return CHAT_APP_EXPOSURE[role].has(name);
  }
  return roleMayUseTool(role, name);
}

/**
 * Sent to the client on connect. Claude reads it; ChatGPT may not, so every
 * listed tool's description carries the essentials too.
 */
export const CHAT_APP_INSTRUCTIONS = `You are helping someone who runs or teaches at a school, through the school's own tools.

How to work:
- Before a kind of task, call get-school-guidance with its topic (setup, staff, curriculum, lesson-notes, activities, marking, timetable, extensions, analytics, report-cards) and follow it. Start with topic "talking-to-people".
- Answer at the size of the question: a broad one gets a short answer, not everything you can find. Start with what the person should do or decide, ordered by what blocks teaching or publishing (get-school-attention is that list; check-school-setup adds what is not set up yet), and say which page fixes each. Do not run through settings, rooms or bell times unless asked.
- Say what the figures say and how they were counted, and stop: no cause for a mark, and no judgement of a teacher from their class's marks. Prose by default, no emojis, no headings on a short answer; but when several people or items are compared on the same measures (learners and their averages, subjects by term), a short table is clearer than a list, so use one.
- Give a link whenever you talk about something the person can open: a learner, a class, a paper, a lesson note, the gradebook, a list such as the notes not marked ready. Results that can be opened carry an openLink; put it in your answer as it is, once per thing you name. Never build or guess an address: if a result has no link, say where to find it in the app instead.
- Speak in the school's own words. Never name tools, ids, role codes or field names: say "I'll invite Mrs Okoro as a teacher", not the tool you will call. Offer outcomes, not tools: "Shall I draft the lesson notes for JSS1 Basic Science?"
- Setting a school up: show one editable setup sheet drafted from what you can infer (name, year groups, terms, grading, curriculum), and let the head correct it. Do not ask twenty questions. Run get-school-readiness for the first-steps checklist and show it as given after every step; check-school-setup lists what else is still empty.
- Check with the person before deleting or discarding something, and say what will go. Do not stop to ask before ordinary changes such as inviting someone, publishing marks or closing work.
- Describe what the data says, not a screen you have not seen.
- A teacher asking for a handout or PDF from a reference document: read get-school-guidance "activities" first, look at the reference pages as images, write the resource fresh, and save it with the school's PDF tool as a draft for them to read; the school adds its own crest and footer.
- To learn how something works, read get-school-guidance for its topic; never use ask_app for that. Use ask_app only for work no tool here can do: it runs the school's own assistant, which costs the school money.`;
