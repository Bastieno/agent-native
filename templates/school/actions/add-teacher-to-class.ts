import { defineAction } from "@agent-native/core";
import { currentAccess } from "@agent-native/core/sharing";
import { getDb, schema } from "../server/db/index.js";
import { eq, and } from "drizzle-orm";
import { nanoid } from "nanoid";
import { sql } from "drizzle-orm";
import { z } from "zod";
import { rowOf } from "../server/lib/raw-sql.js";

export default defineAction({
  description:
    "Give a teacher a class: the main teacher (primary), a supporting teacher (support), or an observer. When no role is given, a class with no main teacher gets this one as its main teacher, and otherwise they support. A teacher already on the class has their role changed rather than being added twice. Making someone the main teacher moves the previous main teacher to support.",
  schema: z.object({
    classId: z.string(),
    teacherUserId: z.string().optional(),
    teacherEmail: z
      .string()
      .optional()
      .describe("Their sign-in address, instead of an id; no lookup needed."),
    role: z.enum(["primary", "support", "observer"]).optional(),
  }),
  http: { method: "POST" },
  run: async (args) => {
    const { orgId } = currentAccess();
    if (!orgId) throw new Error("No school context.");
    const db = getDb();

    // Who: by id, or by the address they signed in with.
    let teacherUserId = args.teacherUserId;
    if (!teacherUserId && args.teacherEmail) {
      const found = (await rowOf(
        sql`SELECT id FROM "user" WHERE LOWER(email) = ${args.teacherEmail.trim().toLowerCase()} LIMIT 1`,
      )) as { id: string } | undefined;
      if (!found) {
        throw new Error(
          `${args.teacherEmail} has no account yet. They have to sign in once before they can be given a class.`,
        );
      }
      teacherUserId = found.id;
    }
    if (!teacherUserId) throw new Error("Say which teacher, by id or email.");

    // Verify class belongs to this school
    const [cls] = await db
      .select({ id: schema.classes.id, name: schema.classes.name })
      .from(schema.classes)
      .where(
        and(
          eq(schema.classes.id, args.classId),
          eq(schema.classes.orgId, orgId),
        ),
      )
      .limit(1);
    if (!cls) throw new Error("Class not found.");

    const rows = await db
      .select()
      .from(schema.classTeachers)
      .where(eq(schema.classTeachers.classId, args.classId));
    const hasMain = rows.some(
      (r) => r.role === "primary" && r.teacherUserId !== teacherUserId,
    );
    const role = args.role ?? (hasMain ? "support" : "primary");
    const mine = rows.filter((r) => r.teacherUserId === teacherUserId);

    if (role === "primary") {
      // One main teacher: whoever held it moves to supporting.
      await db
        .update(schema.classTeachers)
        .set({ role: "support" })
        .where(
          and(
            eq(schema.classTeachers.classId, args.classId),
            eq(schema.classTeachers.role, "primary"),
          ),
        );
      await db
        .update(schema.classes)
        .set({
          primaryTeacherUserId: teacherUserId,
          updatedAt: new Date().toISOString(),
        })
        .where(eq(schema.classes.id, args.classId));
    }

    if (mine.length > 0) {
      // Already on the class: change the role, and drop any repeats.
      await db
        .update(schema.classTeachers)
        .set({ role })
        .where(eq(schema.classTeachers.id, mine[0].id));
      for (const extra of mine.slice(1)) {
        await db
          .delete(schema.classTeachers)
          .where(eq(schema.classTeachers.id, extra.id));
      }
    } else {
      await db.insert(schema.classTeachers).values({
        id: nanoid(),
        classId: args.classId,
        teacherUserId,
        role,
      });
    }

    const who = (await rowOf(
      sql`SELECT name, email FROM "user" WHERE id = ${teacherUserId} LIMIT 1`,
    )) as { name: string | null; email: string } | undefined;
    const teacher = who?.name || who?.email || "The teacher";
    const part =
      role === "primary"
        ? "the main teacher"
        : role === "support"
          ? "a supporting teacher"
          : "an observer";
    return {
      classId: args.classId,
      className: cls.name,
      teacherUserId,
      teacher,
      role,
      // Said in full so the caller need not look the class up again to check.
      message: `${teacher} is now ${part} of ${cls.name}.`,
    };
  },
});
