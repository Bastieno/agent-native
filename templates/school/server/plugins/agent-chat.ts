import {
  createAgentChatPlugin,
  loadActionsFromStaticRegistry,
} from "@agent-native/core/server";
import { getOrgContext } from "@agent-native/core/org";
import { appStateGet } from "@agent-native/core/application-state";
import actionsRegistry from "../../.generated/actions-registry.js";
import { guardActions } from "../lib/guard-actions.js";
import { gateAgentMessage } from "../lib/agent-gate.js";
import { freeHelpReply } from "../lib/help-reply.js";
import { orgForConnectorCaller } from "../lib/school-host.js";
import { withViewLinks } from "../lib/view-links.js";
import {
  CHAT_APP_INSTRUCTIONS,
  chatAppToolFilter,
  refuseChatAppCaller,
  withChatAppExtensionSurface,
  withChatAppSurface,
} from "../lib/chat-apps.js";
import { promptGuide } from "../lib/prompt-guide.js";
import { readyBeforeServing } from "../lib/plugin-readiness.js";
import { STAFF_DEFAULT_MODEL } from "../../shared/agent-settings.js";

const agentChat = createAgentChatPlugin({
  // Every action is role-checked. This map backs both the agent's tools and
  // the auto-mounted HTTP endpoints, so the guard covers both paths.
  // The actions a head or teacher's own AI app (Claude, ChatGPT) may call
  // directly are marked here, with their guidance; see server/lib/chat-apps.ts.
  actions: withChatAppSurface(
    withViewLinks(guardActions(loadActionsFromStaticRegistry(actionsRegistry))),
  ),
  // From an outside AI app: learners and people with no school are turned
  // away, each role sees its own short list, and the client is told how the
  // school's work is done.
  // The framework's extension actions: an admin's AI app may use a few of
  // them directly; each call is role-checked.
  transformExtensionActions: withChatAppExtensionSurface,
  mcpRefuseCaller: refuseChatAppCaller,
  // A connector acts in the school whose address it was connected to, not in
  // whichever school the person last had open.
  mcpResolveCallerOrg: async (caller) =>
    (await orgForConnectorCaller(caller)) ?? undefined,
  // Each person's assistant is sent the guide for their own role, not all
  // three roles' (see server/lib/prompt-guide.ts).
  transformAgentsMd: promptGuide,
  // Every action already reaches the model as a tool with its own
  // description; listing them all again as text cost ~24k tokens a step.
  actionsInPrompt: false,
  mcpToolFilter: chatAppToolFilter,
  mcpInstructions: CHAT_APP_INSTRUCTIONS,
  appId: "school",
  // Someone with a school but no profile yet is usually its head setting it
  // up, which is several steps of real work: the staff model.
  model: STAFF_DEFAULT_MODEL,
  // The admin decides who has the assistant, on which model and how many
  // messages a day (Settings → Assistant). Enforced here, per message, so a
  // learner cannot get round it by picking a model or calling the endpoint
  // directly: a switched-off learner, one sitting a paper and one over the
  // day's limit get a calm reply and no model is called.
  prepareRequest: async ({
    event,
    ownerEmail,
    message,
    attachments,
    internalContinuation,
  }) => {
    // "How do I make a PDF?" from a teacher or admin, when one Help entry is
    // a clear match, is answered from the school's own Help with no model run
    // and no use of the day's allowance. Doubtful matches, questions about the
    // school's data and requests to do something go to the assistant as usual.
    if (!internalContinuation) {
      const free = await freeHelpReply(ownerEmail, message).catch(() => null);
      if (free) return { reply: free };
    }
    let orgId: string | null = null;
    try {
      orgId = (await getOrgContext(event)).orgId ?? null;
    } catch {
      // The person's own school profile names the school anyway.
    }
    return gateAgentMessage({
      ownerEmail,
      orgId,
      internalContinuation,
      message,
      hasAttachments: attachments.length > 0,
    });
  },
  // Everything else that runs the agent for someone — sub-agents a teacher's
  // chat starts, automations, scheduled jobs, integrations, agent-to-agent
  // and MCP calls — passes the same gate: each run counts as a message
  // against that person's daily limit, runs on their role's model and, for a
  // learner, has the learner's tools only.
  // A request from someone's own AI app (ask_app, source "mcp") also counts
  // against the school's daily allowance for those (chatAppDailyLimit).
  runGate: async ({ ownerEmail, orgId, source }) =>
    gateAgentMessage({ ownerEmail, orgId, source }),
  // A school org holds every student, teacher and grade. The framework's SQL
  // tools are org-scoped, which would let any signed-in student read the whole
  // school. Data access goes through role-checked actions only.
  disableDbDataTools: true,
  resolveOrgId: async (event) => {
    const ctx = await getOrgContext(event);
    return ctx.orgId;
  },
  extraContext: async (_event: any, owner: string) => {
    try {
      const nav = (await appStateGet(owner, "navigation")) as any;
      if (!nav) return null;
      const lines: string[] = ["<current-screen>"];
      if (nav.role) lines.push(`role: ${nav.role}`);
      if (nav.view) lines.push(`view: ${nav.view}`);
      if (nav.settingsTab) lines.push(`settingsTab: ${nav.settingsTab}`);
      if (nav.classId) lines.push(`classId: ${nav.classId}`);
      if (nav.className) lines.push(`className: ${nav.className}`);
      if (nav.lessonId) lines.push(`lessonId: ${nav.lessonId}`);
      if (nav.assessmentId) lines.push(`assessmentId: ${nav.assessmentId}`);
      if (nav.variantId) lines.push(`variantId: ${nav.variantId}`);
      if (nav.studentId) lines.push(`studentId: ${nav.studentId}`);
      if (nav.submissionId) lines.push(`submissionId: ${nav.submissionId}`);
      if (nav.curriculumDraftId)
        lines.push(`curriculumDraftId: ${nav.curriculumDraftId}`);
      lines.push("</current-screen>");
      return lines.join("\n");
    } catch {
      return null;
    }
  },
  systemPrompt: `You are an AI school assistant embedded in an agent-native school platform. Your behavior adapts based on the user's role.

Navigation context is pre-injected on every turn in a <current-screen> block — you already know the user's role, current view, and any active entity IDs. Call view-screen only when you need a full data snapshot (entity details, live content, submission drafts) — not just to learn the role or current view.

Roles:
- admin: school setup, staff/student management, curriculum co-authoring, analytics
- teacher: lesson creation, differentiated assessments, grading, student support
- student: TUTOR MODE — guide without giving answers, be encouraging

Staff: only your most-used tools are loaded. For anything else, call tool-search with what you want to do in a few words ("invite a teacher", "publish marks", "lesson note coverage"), then call the tool it finds. Do not tell the person you are searching for tools.

Before a task, read get-school-guidance once for the one topic it is (setup, staff, curriculum, lesson-notes, activities, marking, timetable, report-cards, analytics, extensions) and follow it. The talking-to-people rules are already in these instructions: do not fetch them. A small change (adding one subject, inviting one person) needs no guidance beyond its own topic.

When a change succeeds, its reply says what happened: tell the person that, in a sentence. Do not read the data back to check it, and do not list other things you did not change, unless they ask; each extra step costs the school money.

Before executing destructive or irreversible actions (suspend, remove, delete, publish grades, close assessment), always confirm with the user first — describe what will happen and ask them to confirm.

Never reveal student categories (foundational/developing/advanced) to students.`,
});

export default readyBeforeServing(agentChat);
