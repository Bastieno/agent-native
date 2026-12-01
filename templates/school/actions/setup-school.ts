import { defineAction } from "@agent-native/core";
import { currentAccess } from "@agent-native/core/sharing";
import { getOrgSetting, putOrgSetting } from "@agent-native/core/settings";
import { writeAppState } from "@agent-native/core/application-state";
import { getDb, schema } from "../server/db/index.js";
import { eq, and } from "drizzle-orm";
import { nanoid } from "nanoid";
import { sql } from "drizzle-orm";
import { z } from "zod";
import { ensureAgentSettings } from "../server/lib/agent-settings-store.js";
import { withOrgSettingLock } from "../server/lib/org-setting-lock.js";
import {
  applyInvitedName,
  setProfileDisplayName,
} from "../server/lib/user-names.js";
import { mayRunSetup, orgRoleFor } from "../server/lib/school-access.js";
import { rowOf } from "../server/lib/raw-sql.js";

export default defineAction({
  description:
    "Initialize the school. Creates the school admin profile for the current user and saves the school's identity configuration. Run this once at the start of onboarding a new school.",
  schema: z.object({
    name: z.string().describe("School name, e.g. 'Green Valley Academy'"),
    type: z
      .string()
      .min(1)
      .describe(
        'What kind of school this is, in its own words — "secondary", "middle school", "junior high", "collège", "sixth form college". Nothing branches on it; it is how the school describes itself.',
      ),
    timezone: z
      .string()
      .optional()
      .describe("IANA timezone, e.g. 'Africa/Lagos'"),
    country: z.string().optional().describe("Country, e.g. 'Nigeria'"),
  }),
  http: { method: "POST" },
  run: async (args) => {
    const { orgId, userEmail } = currentAccess();
    if (!orgId) throw new Error("No org context. Are you logged in?");
    if (!userEmail) throw new Error("No user email in context.");

    const db = getDb();

    // Look up the current user's ID from the framework user table
    const userRow = await rowOf<{ id: string }>(
      sql`SELECT id FROM "user" WHERE email = ${userEmail} LIMIT 1`,
    );
    const userId = userRow?.id;

    if (!userId) {
      throw new Error(
        `User record not found for ${userEmail}. Please log out of the app and sign back in through the login page — this syncs your account to the database. Then try again.`,
      );
    }

    // This is the one action a person with no school role may run, so it is
    // also the one that has to make sure that cannot be abused: a school which
    // already has an admin is somebody else's, and setting it up again would
    // hand its records to whoever asked.
    const existingAdmins = await db
      .select({
        userId: schema.schoolProfiles.userId,
      })
      .from(schema.schoolProfiles)
      .where(
        and(
          eq(schema.schoolProfiles.schoolId, orgId),
          eq(schema.schoolProfiles.schoolRole, "school_admin"),
          eq(schema.schoolProfiles.status, "active"),
        ),
      );
    if (
      existingAdmins.length > 0 &&
      !existingAdmins.some((a: { userId: string }) => a.userId === userId)
    ) {
      throw new Error(
        "This school already has an administrator. Ask them to invite you rather than setting it up again.",
      );
    }
    // A school nobody runs yet is set up by the person it was made for: the
    // organisation's owner or an admin (a provisioned head is its owner).
    // Anyone else who belongs to it waits to be invited.
    if (
      existingAdmins.length === 0 &&
      !mayRunSetup(await orgRoleFor(orgId, userEmail))
    ) {
      throw new Error(
        "Only the person this school was created for can set it up. Ask them to invite you once it is ready.",
      );
    }

    // Create the school_admin profile for this user if it doesn't exist yet
    const existing = await db
      .select()
      .from(schema.schoolProfiles)
      .where(
        and(
          eq(schema.schoolProfiles.userId, userId),
          eq(schema.schoolProfiles.schoolId, orgId),
        ),
      )
      .limit(1);

    if (!existing.length) {
      await db.insert(schema.schoolProfiles).values({
        id: nanoid(),
        userId,
        schoolId: orgId,
        schoolRole: "school_admin",
        status: "active",
      });
    } else if (existing[0].schoolRole !== "school_admin") {
      // Already has a profile but not as admin — upgrade to admin
      await db
        .update(schema.schoolProfiles)
        .set({
          schoolRole: "school_admin",
          updatedAt: new Date().toISOString(),
        })
        .where(eq(schema.schoolProfiles.id, existing[0].id));
    }

    // A school we provisioned holds an invitation for its head. Setting up
    // over MCP never passes through the sign-in that would use it up, so use
    // it here: take the name it carries, and stop listing the head as pending.
    await withOrgSettingLock(`${orgId}:pending-staff-invites`, async () => {
      const pending = ((await getOrgSetting(orgId, "pending-staff-invites")) ??
        []) as Array<{ email?: string; name?: string }>;
      const mine = pending.find(
        (inv) => inv.email?.toLowerCase() === userEmail.toLowerCase(),
      );
      if (!mine) return;
      await applyInvitedName(db, userId, userEmail, mine.name);
      await setProfileDisplayName(userId, orgId, mine.name);
      await putOrgSetting(
        orgId,
        "pending-staff-invites",
        pending.filter((inv) => inv !== mine) as any,
      );
    });

    // Save school identity config
    const existingConfig =
      ((await getOrgSetting(orgId, "school-config")) as Record<
        string,
        unknown
      > | null) ?? {};

    await putOrgSetting(orgId, "school-config", {
      ...existingConfig,
      name: args.name,
      type: args.type,
      timezone: args.timezone ?? "UTC",
      country: args.country ?? "",
    });

    // The assistant's settings start as the defaults, written into the
    // school's own config so the admin edits the values that are enforced.
    await ensureAgentSettings(orgId);

    // Invalidate all UI caches so the admin overview reflects the new school immediately
    await writeAppState("refresh-signal", { ts: Date.now() });

    return {
      success: true,
      schoolId: orgId,
      name: args.name,
      type: args.type,
      // The order matters: blueprints are drafted from the subjects, and the
      // scheme of work needs the terms, so naming the sequence here keeps a
      // freshly created school from stalling at an empty dashboard.
      nextSteps: [
        "manage-grade-levels — the year groups this school actually teaches",
        "update-school-config — terms, grading scale, what learners are called, branding",
        "create-subject — the timetable",
        "manage-activity-blueprints — for each subject, how work is set and marked here",
        "start-curriculum-draft, then generate-scheme-of-work — the year, week by week",
      ],
      message: `School '${args.name}' initialized. Present the setup sheet for the admin to correct, then work through: grade levels, config, subjects, activity blueprints for each subject, and the curriculum.`,
    };
  },
});
