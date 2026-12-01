import { defineAction } from "@agent-native/core";
import { currentAccess } from "@agent-native/core/sharing";
import { getDb, schema } from "../server/db/index.js";
import { eq, and } from "drizzle-orm";
import { nanoid } from "nanoid";
import { z } from "zod";

export default defineAction({
  description:
    "Give a teacher a class: the main teacher (primary), a supporting teacher (support), or an observer. When no role is given, a class with no main teacher gets this one as its main teacher, and otherwise they support. A teacher already on the class has their role changed rather than being added twice. Making someone the main teacher moves the previous main teacher to support.",
  schema: z.object({
    classId: z.string(),
    teacherUserId: z.string(),
    role: z.enum(["primary", "support", "observer"]).optional(),
  }),
  http: { method: "POST" },
  run: async (args) => {
    const { orgId } = currentAccess();
    if (!orgId) throw new Error("No school context.");
    const db = getDb();

    // Verify class belongs to this school
    const [cls] = await db
      .select({ id: schema.classes.id })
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
      (r) => r.role === "primary" && r.teacherUserId !== args.teacherUserId,
    );
    const role = args.role ?? (hasMain ? "support" : "primary");
    const mine = rows.filter((r) => r.teacherUserId === args.teacherUserId);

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
          primaryTeacherUserId: args.teacherUserId,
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
        teacherUserId: args.teacherUserId,
        role,
      });
    }

    return {
      classId: args.classId,
      teacherUserId: args.teacherUserId,
      role,
    };
  },
});
