import {
  table,
  text,
  integer,
  now,
  ownableColumns,
  createSharesTable,
} from "@agent-native/core/db/schema";

// ─── Layer 1: School Identity ────────────────────────────────────────────────

export const schoolProfiles = table("school_profiles", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  schoolId: text("school_id").notNull(), // = orgId from framework
  schoolRole: text("school_role").notNull(), // school_admin | teacher | subject_coordinator | student
  subjectSpecialization: text("subject_specialization"), // for teachers
  displayName: text("display_name"), // the name this school invited them under
  status: text("status").notNull().default("active"), // active | suspended
  joinedAt: text("joined_at").notNull().default(now()),
  createdAt: text("created_at").notNull().default(now()),
  updatedAt: text("updated_at").notNull().default(now()),
});

// ─── Layer 2: Academic Structure ─────────────────────────────────────────────

export const academicYears = table("academic_years", {
  id: text("id").primaryKey(),
  schoolId: text("school_id").notNull(),
  name: text("name").notNull(), // e.g. "2025-2026"
  startDate: text("start_date").notNull(),
  endDate: text("end_date").notNull(),
  status: text("status").notNull().default("active"), // active | archived
  createdAt: text("created_at").notNull().default(now()),
  updatedAt: text("updated_at").notNull().default(now()),
  ...ownableColumns(),
});

export const terms = table("terms", {
  id: text("id").primaryKey(),
  academicYearId: text("academic_year_id").notNull(),
  schoolId: text("school_id").notNull(),
  name: text("name").notNull(), // "Term 1" | "Semester 1" | "Q1"
  startDate: text("start_date").notNull(),
  endDate: text("end_date").notNull(),
  sequence: integer("sequence").notNull().default(1),
  createdAt: text("created_at").notNull().default(now()),
  updatedAt: text("updated_at").notNull().default(now()),
  ...ownableColumns(),
});

export const departments = table("departments", {
  id: text("id").primaryKey(),
  schoolId: text("school_id").notNull(),
  name: text("name").notNull(),
  headTeacherUserId: text("head_teacher_user_id"),
  createdAt: text("created_at").notNull().default(now()),
  updatedAt: text("updated_at").notNull().default(now()),
  ...ownableColumns(),
});

export const gradeLevels = table("grade_levels", {
  id: text("id").primaryKey(),
  schoolId: text("school_id").notNull(),
  name: text("name").notNull(), // "Grade 7" | "Form 2" | "Year 8"
  sequence: integer("sequence").notNull().default(1), // for ordering
  createdAt: text("created_at").notNull().default(now()),
  updatedAt: text("updated_at").notNull().default(now()),
  ...ownableColumns(),
});

export const arms = table("arms", {
  id: text("id").primaryKey(),
  schoolId: text("school_id").notNull(),
  gradeLevelId: text("grade_level_id").notNull(),
  name: text("name").notNull(),
  stream: text("stream"),
  homeRoom: text("home_room"),
  formTeacherUserId: text("form_teacher_user_id"),
  sequence: integer("sequence").notNull().default(1),
  status: text("status").notNull().default("active"),
  createdAt: text("created_at").notNull().default(now()),
  updatedAt: text("updated_at").notNull().default(now()),
  ...ownableColumns(),
});

export const subjects = table("subjects", {
  id: text("id").primaryKey(),
  schoolId: text("school_id").notNull(),
  departmentId: text("department_id"),
  name: text("name").notNull(),
  code: text("code"),
  color: text("color"),
  iconName: text("icon_name"),
  position: integer("position").notNull().default(0),
  status: text("status").notNull().default("active"), // active | archived
  // JSON array of grade level ids that take this subject; null = not stated.
  gradeLevelsJson: text("grade_levels_json"),
  // Which assessment style this subject's questions follow. Null = none, and
  // questions are drafted without any house habits.
  assessmentStyleId: text("assessment_style_id"),
  // A named level from the school's courseLevels (Honors, AP) that weights
  // this subject's GPA. Null: a standard course.
  courseLevel: text("course_level"),
  // Credit the course earns, as a number in text ("0.5", "1"). Null: one credit.
  credits: text("credits"),
  createdAt: text("created_at").notNull().default(now()),
  updatedAt: text("updated_at").notNull().default(now()),
  ...ownableColumns(),
});

export const subjectShares = createSharesTable("subject_shares");

export const curriculumDrafts = table("curriculum_drafts", {
  id: text("id").primaryKey(),
  schoolId: text("school_id").notNull(),
  sessionTitle: text("session_title").notNull(),
  stateJson: text("state_json").notNull().default("{}"),
  status: text("status").notNull().default("in_progress"), // in_progress | committed
  createdAt: text("created_at").notNull().default(now()),
  updatedAt: text("updated_at").notNull().default(now()),
  ...ownableColumns(),
});

// ─── Layer 3: Curriculum Units & Objectives ──────────────────────────────────

export const units = table("units", {
  id: text("id").primaryKey(),
  subjectId: text("subject_id").notNull(),
  termId: text("term_id"),
  gradeLevelId: text("grade_level_id").notNull(),
  title: text("title").notNull(),
  description: text("description"),
  weekStart: integer("week_start"),
  weekEnd: integer("week_end"),
  // JSON array of { week, objectives[], note } — the pacing within the unit,
  // as agreed with the school. Null when nobody has set one, in which case
  // objectives are spread evenly across the unit's weeks.
  weekPlanJson: text("week_plan_json"),
  sequence: integer("sequence").notNull().default(1),
  // JSON array of { framework, code, description } — e.g. Common Core, WAEC, IGCSE
  standardsJson: text("standards_json").notNull().default("[]"),
  status: text("status").notNull().default("draft"), // draft | active | archived
  createdAt: text("created_at").notNull().default(now()),
  updatedAt: text("updated_at").notNull().default(now()),
  ...ownableColumns(),
});

export const learningObjectives = table("learning_objectives", {
  id: text("id").primaryKey(),
  unitId: text("unit_id").notNull(),
  description: text("description").notNull(),
  bloomsLevel: text("blooms_level"), // remember | understand | apply | analyze | evaluate | create
  sequence: integer("sequence").notNull().default(1),
  createdAt: text("created_at").notNull().default(now()),
});

// ─── Layer 4: Classes & Rosters ──────────────────────────────────────────────

export const classes = table("classes", {
  id: text("id").primaryKey(),
  subjectId: text("subject_id").notNull(),
  gradeLevelId: text("grade_level_id").notNull(),
  academicYearId: text("academic_year_id").notNull(),
  termId: text("term_id"),
  // Class type: whole-arm (arm_id set), option (rows in class_arms), or unattached (neither).
  // Every class that existed before arms is unattached. A class may not be both whole-arm and option.
  armId: text("arm_id"),
  name: text("name").notNull(),
  primaryTeacherUserId: text("primary_teacher_user_id").notNull(),
  roomNumber: text("room_number"),
  capacity: integer("capacity"),
  // Periods a week the class needs, and how many come as doubles (a double is 2 periods). Null: not said.
  periodsPerWeek: integer("periods_per_week"),
  doublesPerWeek: integer("doubles_per_week"),
  status: text("status").notNull().default("active"), // active | archived
  createdAt: text("created_at").notNull().default(now()),
  updatedAt: text("updated_at").notNull().default(now()),
  ...ownableColumns(),
});

export const classTeachers = table("class_teachers", {
  id: text("id").primaryKey(),
  classId: text("class_id").notNull(),
  teacherUserId: text("teacher_user_id").notNull(),
  role: text("role").notNull().default("support"), // primary | support | observer
  createdAt: text("created_at").notNull().default(now()),
});

export const classEnrollments = table("class_enrollments", {
  id: text("id").primaryKey(),
  classId: text("class_id").notNull(),
  studentUserId: text("student_user_id").notNull(),
  enrolledAt: text("enrolled_at").notNull().default(now()),
  status: text("status").notNull().default("active"), // active | withdrawn | suspended | completed (the class was archived with its year)
  createdAt: text("created_at").notNull().default(now()),
});

// Option classes: many-to-many join, holding the arms an option class draws from.
export const classArms = table("class_arms", {
  id: text("id").primaryKey(),
  classId: text("class_id").notNull(),
  armId: text("arm_id").notNull(),
  createdAt: text("created_at").notNull().default(now()),
});

export const classSchedules = table("class_schedules", {
  id: text("id").primaryKey(),
  classId: text("class_id").notNull(),
  schoolId: text("school_id").notNull(),
  dayOfWeek: integer("day_of_week").notNull(), // 1=Monday … 5=Friday (6=Sat, 7=Sun if needed)
  periodNumber: integer("period_number"), // optional human-readable period label (1–8)
  startTime: text("start_time").notNull(), // "08:00" — 24-hour HH:MM
  endTime: text("end_time").notNull(), // "08:45"
  room: text("room"), // room override (falls back to class.roomNumber)
  termId: text("term_id"),
  pairId: text("pair_id"), // the two rows of a double share it; null = single
  lessonLabel: text("lesson_label"), // the school's own name for the lesson
  createdAt: text("created_at").notNull().default(now()),
  updatedAt: text("updated_at").notNull().default(now()),
  ...ownableColumns(),
});

/**
 * A drafted timetable for a term, waiting to be accepted or discarded. The
 * fingerprint is the term's lessons when it was drafted: accepting refuses a
 * draft the timetable has moved on from.
 */
/**
 * Messages each person sent the assistant on one school day. The id is
 * "<userId>:<YYYY-MM-DD>", the day counted in the school's own timezone.
 */
export const agentMessageUsage = table("agent_message_usage", {
  id: text("id").primaryKey(),
  schoolId: text("school_id").notNull(),
  userId: text("user_id").notNull(),
  day: text("day").notNull(),
  count: integer("count").notNull().default(0),
  updatedAt: text("updated_at").notNull(),
});

/**
 * How a school pays for the assistant. One row per school, written only by
 * operator code and the school's own "use my key / use Ellai's credit" switch;
 * a school with no row is on its own key. `chargedTo` (ms since epoch, as
 * text) is how far `token_usage` has already been settled into the ledger.
 */
export const schoolBilling = table("school_billing", {
  schoolId: text("school_id").primaryKey(),
  mode: text("mode").notNull(), // managed | byo
  marginBp: integer("margin_bp"), // null: the default margin
  chargedTo: text("charged_to"),
  lowNotifiedAt: text("low_notified_at"),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

/**
 * Every credit a school was given or used, append-only: rows are inserted and
 * never changed or deleted, so it is the audit trail. Amounts are retail
 * centicents (see shared/credits.ts), positive for a grant, negative for use.
 */
export const schoolCreditLedger = table("school_credit_ledger", {
  id: text("id").primaryKey(),
  schoolId: text("school_id").notNull(),
  kind: text("kind").notNull(), // grant | debit | adjustment | refund
  amountCc: integer("amount_cc").notNull(),
  providerCostCc: integer("provider_cost_cc"),
  marginBp: integer("margin_bp"),
  usageFrom: text("usage_from"),
  usageTo: text("usage_to"),
  paymentRef: text("payment_ref"),
  note: text("note"),
  createdBy: text("created_by").notNull(), // operator email, a head's, or "system"
  createdAt: text("created_at").notNull(),
});

/** "We've paid": a head telling the operator a top-up is on its way. */
export const creditTopUpRequests = table("credit_top_up_requests", {
  id: text("id").primaryKey(),
  schoolId: text("school_id").notNull(),
  requestedBy: text("requested_by").notNull(),
  credits: integer("credits"),
  reference: text("reference"),
  note: text("note"),
  status: text("status").notNull(), // pending | granted
  createdAt: text("created_at").notNull(),
});

export const timetableProposals = table("timetable_proposals", {
  id: text("id").primaryKey(),
  schoolId: text("school_id").notNull(),
  termId: text("term_id").notNull(),
  createdByUserId: text("created_by_user_id"),
  createdAt: text("created_at").notNull().default(now()),
  baseFingerprint: text("base_fingerprint").notNull(),
  lessonsJson: text("lessons_json").notNull().default("[]"),
  unplacedJson: text("unplaced_json").notNull().default("[]"),
  summaryJson: text("summary_json").notNull().default("{}"),
  status: text("status").notNull().default("open"), // open | accepted | discarded
  ...ownableColumns(),
});

// ─── Layer 5: Content ────────────────────────────────────────────────────────

export const lessonNotes = table("lesson_notes", {
  id: text("id").primaryKey(),
  classId: text("class_id").notNull(),
  unitId: text("unit_id").notNull(),
  title: text("title").notNull(),
  content: text("content").notNull().default(""),
  summary: text("summary"),
  lessonDate: text("lesson_date"),
  status: text("status").notNull().default("draft"), // draft | finalized
  // Who declared this ready, and who last changed it. An admin may do either
  // on a teacher's behalf — that is a real privilege, and it is recorded
  // rather than silent, so a teacher is never surprised by a note they did
  // not write and "who said this was ready?" has an answer.
  finalizedByUserId: text("finalized_by_user_id"),
  finalizedAt: text("finalized_at"),
  lastEditedByUserId: text("last_edited_by_user_id"),
  // Reopening keeps the previous marking rather than erasing it: a note that
  // was declared ready and then pulled back has a history worth reading.
  reopenedByUserId: text("reopened_by_user_id"),
  reopenedAt: text("reopened_at"),
  customFieldsJson: text("custom_fields_json").notNull().default("{}"),
  createdAt: text("created_at").notNull().default(now()),
  updatedAt: text("updated_at").notNull().default(now()),
  ...ownableColumns(),
});

export const lessonNoteShares = createSharesTable("lesson_note_shares");

/**
 * One student's practice with one card, each time they look at it.
 *
 * Kept apart from `question_responses`, which records an answer to a
 * question once. A card is met again and again, and what is recorded is not
 * an answer but the learner's own verdict on themselves — which is a weaker
 * thing entirely, and must never be read as attainment. It schedules their
 * practice; it is not evidence of what they know, and no mark comes from it.
 *
 * Private to the learner. A teacher who could see "Ayomide said she did not
 * know this" would change what gets pressed: the ratings would turn into
 * performance and both the data and the practice would be lost. Staff see
 * only how a whole class fares on a card.
 */
export const cardReviews = table("card_reviews", {
  id: text("id").primaryKey(),
  studentId: text("student_id").notNull(),
  assessmentId: text("assessment_id").notNull(),
  /** Identifies the card itself; see shared/card-key.ts. */
  cardKey: text("card_key").notNull(),
  /** The learner's own verdict: "got_it" | "missed". */
  rating: text("rating").notNull(),
  reviewedAt: text("reviewed_at").notNull().default(now()),
  orgId: text("org_id"),
  createdAt: text("created_at").notNull().default(now()),
});

export const lessonResources = table("lesson_resources", {
  id: text("id").primaryKey(),
  lessonNoteId: text("lesson_note_id").notNull(),
  type: text("type").notNull(), // file | url | video
  title: text("title").notNull(),
  url: text("url"),
  storageId: text("storage_id"),
  mimeType: text("mime_type"),
  uploadedAt: text("uploaded_at").notNull().default(now()),
  createdAt: text("created_at").notNull().default(now()),
});

// ─── Layer 6: Assessments ────────────────────────────────────────────────────

export const assessments = table("assessments", {
  id: text("id").primaryKey(),
  classId: text("class_id").notNull(),
  unitId: text("unit_id"),
  // The week this belongs to. A unit runs seven weeks and its id cannot say
  // which of them a reading is for, so "what is this week's material?" had no
  // answer. Null for work that belongs to the unit at large.
  lessonNoteId: text("lesson_note_id"),
  /** The style its questions were written against, when the subject had one. */
  assessmentStyleId: text("assessment_style_id"),
  // Who shared it with the class, and when. An admin may publish to any class
  // in the school; the teacher whose class it is should be able to see that
  // they did, rather than finding work live and having to ask.
  publishedByUserId: text("published_by_user_id"),
  publishedAt: text("published_at"),
  title: text("title").notNull(),
  description: text("description"),
  assessmentType: text("assessment_type").notNull().default("homework"), // homework | quiz | test | project | oral | practical | custom
  // How the work is shaped. Free text on purpose: the set of sensible formats
  // differs by subject, country and school, and belongs in school data rather
  // than in an enum here. e.g. "worksheet", "reading", "problem set",
  // "practical write-up", "recitation".
  format: text("format"),
  // How a learner responds: "typed", "upload", "none" (nothing to hand in).
  responseMode: text("response_mode"),
  // "rubric", "points", or "none" for practice that carries no marks.
  gradingMode: text("grading_mode"),
  opensAt: text("opens_at"),
  closesAt: text("closes_at"),
  durationMinutes: integer("duration_minutes"),
  // The learning objectives this activity is meant to move, carried through to
  // the rubric, the marking and the report comment.
  objectivesJson: text("objectives_json").notNull().default("[]"),
  // "linear" serves one question at a time, no going back. Unset = the whole
  // paper at once, as it has always behaved.
  navigation: text("navigation"),
  // Tell the learner right or wrong as they go. Off for marked work.
  instantFeedback: integer("instant_feedback", { mode: "boolean" })
    .notNull()
    .default(false),
  // Display structure: prose | questions | cards | table | steps | criteria.
  // Unset means prose. Distinct from `format`, which is the school's own word
  // for the material and stays free text.
  renderAs: text("render_as"),
  dueDate: text("due_date"),
  totalPoints: integer("total_points").notNull().default(100),
  status: text("status").notNull().default("draft"), // draft | published | closed
  // JSON array of student record ids this was made for. Null is the whole
  // class. Only ever set on material (nothing marked, nothing handed in), so
  // no class figure has to know about it.
  audienceStudentIdsJson: text("audience_student_ids_json"),
  customFieldsJson: text("custom_fields_json").notNull().default("{}"),
  createdAt: text("created_at").notNull().default(now()),
  updatedAt: text("updated_at").notNull().default(now()),
  ...ownableColumns(),
});

export const assessmentShares = createSharesTable("assessment_shares");

/**
 * How a subject's questions are usually worded here.
 *
 * Not what is asked — the curriculum decides that — but the habits of the
 * asking: four options rather than five, stems that open "Which of the
 * following", one question in eight negated, answers spread evenly across the
 * letters. A school preparing for WAEC wants its Friday exercise to sound
 * like WAEC; a school in Nairobi wants KCSE. Neither is written into the app.
 *
 * `orgId` NULL is a sample shipped with the app, shared by every school and
 * removable by none — the same arrangement the curriculum libraries use.
 */
/**
 * A school's own papers, on their way to becoming a style.
 *
 * Reading them is the agent's job and counting them is the app's, so the
 * questions arrive here in batches and the statistics are recomputed each
 * time. Nothing reaches the library until somebody commits it, and what is
 * kept at the end is the arithmetic, not the questions.
 */
export const styleImports = table("style_imports", {
  id: text("id").primaryKey(),
  schoolId: text("school_id").notNull(),
  styleName: text("style_name").notNull(),
  subject: text("subject"),
  source: text("source"),
  /** The questions read so far, as JSON. Discarded once committed. */
  questionsJson: text("questions_json").notNull().default("[]"),
  status: text("status").notNull().default("in_progress"), // in_progress | committed | discarded
  createdAt: text("created_at").notNull().default(now()),
  updatedAt: text("updated_at").notNull().default(now()),
  ...ownableColumns(),
});

export const assessmentStyles = table("assessment_styles", {
  id: text("id").primaryKey(),
  name: text("name").notNull(), // "WAEC", "KCSE", "Our house style"
  subject: text("subject"), // NULL = any subject
  region: text("region"), // "Nigeria" — for telling samples apart
  orgId: text("org_id"), // NULL = shipped sample; orgId = the school's own
  isSample: integer("is_sample", { mode: "boolean" }).notNull().default(false),
  /** How a single question is worded. Applies to any assessment, any length. */
  itemStyleJson: text("item_style_json").notNull().default("{}"),
  /** The shape of a full paper. Only used when someone asks for a mock. */
  paperShapeJson: text("paper_shape_json"),
  /** What it was read from, so a reader can judge how much to trust it. */
  derivedFrom: text("derived_from"),
  questionsAnalysed: integer("questions_analysed"),
  createdAt: text("created_at").notNull().default(now()),
});

export const assessmentVariants = table("assessment_variants", {
  id: text("id").primaryKey(),
  assessmentId: text("assessment_id").notNull(),
  difficulty: text("difficulty").notNull(), // foundational | developing | advanced | custom
  label: text("label").notNull(),
  content: text("content").notNull().default(""),
  // Structured body, shaped by the activity's renderAs. The markdown above is
  // kept as the fallback renderer and the print view.
  contentJson: text("content_json"),
  instructions: text("instructions"),
  totalPoints: integer("total_points").notNull().default(100),
  position: integer("position").notNull().default(0),
  createdAt: text("created_at").notNull().default(now()),
  updatedAt: text("updated_at").notNull().default(now()),
});

export const rubrics = table("rubrics", {
  id: text("id").primaryKey(),
  assessmentId: text("assessment_id").notNull(),
  variantId: text("variant_id"), // null = applies to all variants
  title: text("title").notNull(),
  createdAt: text("created_at").notNull().default(now()),
  updatedAt: text("updated_at").notNull().default(now()),
  ...ownableColumns(),
});

export const rubricCriteria = table("rubric_criteria", {
  id: text("id").primaryKey(),
  rubricId: text("rubric_id").notNull(),
  description: text("description").notNull(),
  maxPoints: integer("max_points").notNull().default(10),
  sequence: integer("sequence").notNull().default(1),
  createdAt: text("created_at").notNull().default(now()),
});

// ─── Layer 7: Student Performance & Categorization ───────────────────────────

export const students = table("students", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  schoolId: text("school_id").notNull(),
  gradeLevelId: text("grade_level_id"),
  armId: text("arm_id"),
  admissionNumber: text("admission_number"),
  customFieldsJson: text("custom_fields_json").notNull().default("{}"),
  enrolledAt: text("enrolled_at").notNull().default(now()),
  status: text("status").notNull().default("active"), // active | graduated | withdrawn
  createdAt: text("created_at").notNull().default(now()),
  updatedAt: text("updated_at").notNull().default(now()),
  ...ownableColumns(),
});

export const studentCategories = table("student_categories", {
  id: text("id").primaryKey(),
  studentId: text("student_id").notNull(),
  classId: text("class_id").notNull(),
  category: text("category").notNull(), // foundational | developing | advanced
  basis: text("basis").notNull().default("teacher_manual"), // agent_assessed | teacher_manual
  assessedAt: text("assessed_at").notNull().default(now()),
  assessedBy: text("assessed_by"),
  notes: text("notes"),
  createdAt: text("created_at").notNull().default(now()),
  updatedAt: text("updated_at").notNull().default(now()),
});

export const studentAssessments = table("student_assessments", {
  id: text("id").primaryKey(),
  studentId: text("student_id").notNull(),
  assessmentId: text("assessment_id").notNull(),
  variantId: text("variant_id"),
  assignedAt: text("assigned_at").notNull().default(now()),
  assignedBy: text("assigned_by"),
  createdAt: text("created_at").notNull().default(now()),
});

// ─── Layer 8: Submissions & Grading ─────────────────────────────────────────

export const submissions = table("submissions", {
  id: text("id").primaryKey(),
  studentId: text("student_id").notNull(),
  assessmentId: text("assessment_id").notNull(),
  variantId: text("variant_id"),
  content: text("content").notNull().default(""),
  attachmentsJson: text("attachments_json").notNull().default("[]"),
  status: text("status").notNull().default("not_started"), // not_started | draft | submitted | resubmission_requested | graded
  // Set the first time a learner opens a timed activity; their own deadline is
  // startedAt + the activity's durationMinutes.
  startedAt: text("started_at"),
  submittedAt: text("submitted_at"),
  createdAt: text("created_at").notNull().default(now()),
  updatedAt: text("updated_at").notNull().default(now()),
  ...ownableColumns(),
});

/**
 * One learner's answer to one question, with the clock.
 *
 * Kept apart from `submissions.content` because the interesting data is the
 * timing: how long each question took, and whether the clock ran out. A mark
 * says a learner got it wrong; this says whether they were guessing quickly or
 * stuck for four minutes, which is a different conversation with them.
 */
export const questionResponses = table("question_responses", {
  id: text("id").primaryKey(),
  submissionId: text("submission_id").notNull(),
  assessmentId: text("assessment_id").notNull(),
  studentId: text("student_id").notNull(),
  blockIndex: integer("block_index").notNull(),
  answer: text("answer"),
  /** When this question was put in front of them — the server's clock. */
  servedAt: text("served_at"),
  answeredAt: text("answered_at"),
  elapsedMs: integer("elapsed_ms"),
  timedOut: integer("timed_out", { mode: "boolean" }).notNull().default(false),
  /** Null where the question needs a person to read it. */
  isCorrect: integer("is_correct", { mode: "boolean" }),
  awardedPoints: integer("awarded_points"),
  /**
   * Handwritten working as strokes — see shared/drawing.ts. Stored beside the
   * typed answer, because "show your working" is a second answer, not an
   * alternative to the first.
   */
  drawingJson: text("drawing_json"),
  /** What the learner is told about this answer. */
  feedback: text("feedback"),
  /**
   * Which of the learner's own words earned each mark, as
   * [{ criterion, points, quote }]. A teacher verifying a mark should be able
   * to see the evidence rather than re-read and re-decide.
   */
  evidenceJson: text("evidence_json"),
  /** high | medium | low — how sure the marker was. */
  confidence: text("confidence"),
  markedBy: text("marked_by"),
  markedAt: text("marked_at"),
  /** Put in front of a person before anything is published. */
  needsReview: integer("needs_review", { mode: "boolean" })
    .notNull()
    .default(false),
  createdAt: text("created_at").notNull().default(now()),
  updatedAt: text("updated_at").notNull().default(now()),
});

/**
 * A report card as it was issued.
 *
 * Everything a school app usually gets wrong about report cards comes from
 * treating them as a query. A Term 1 report reopened in Term 3 must show Term
 * 1's marks — not marks recomputed from data that has moved on, and not a
 * comment reworded since. So the figures are frozen in `snapshotJson` and the
 * words are frozen in `documentMarkdown`: reprinting renders what was stored,
 * which is the only way a reprint can be trusted to match the copy a parent
 * already holds.
 */
export const reportCards = table("report_cards", {
  id: text("id").primaryKey(),
  orgId: text("org_id").notNull(),
  studentId: text("student_id").notNull(),
  termId: text("term_id"),
  academicYearId: text("academic_year_id"),
  /** Human reference a parent can quote back to the school. */
  serial: text("serial"),
  /** The figures as they stood, for machines. */
  snapshotJson: text("snapshot_json").notNull().default("{}"),
  /** The document as it read, for people. Reprinting renders exactly this. */
  documentMarkdown: text("document_markdown").notNull().default(""),
  status: text("status").notNull().default("issued"),
  issuedAt: text("issued_at").notNull().default(now()),
  issuedBy: text("issued_by"),
  createdAt: text("created_at").notNull().default(now()),
  updatedAt: text("updated_at").notNull().default(now()),
});

export const submissionShares = createSharesTable("submission_shares");

export const grades = table("grades", {
  id: text("id").primaryKey(),
  submissionId: text("submission_id").notNull(),
  studentId: text("student_id").notNull(),
  assessmentId: text("assessment_id").notNull(),
  variantId: text("variant_id"),
  score: integer("score"),
  maxScore: integer("max_score").notNull().default(100),
  percentage: text("percentage"),
  letterGrade: text("letter_grade"),
  feedback: text("feedback"),
  rubricScoresJson: text("rubric_scores_json").notNull().default("{}"),
  gradedBy: text("graded_by"),
  gradedAt: text("graded_at"),
  isPublished: integer("is_published", { mode: "boolean" })
    .notNull()
    .default(false),
  createdAt: text("created_at").notNull().default(now()),
  updatedAt: text("updated_at").notNull().default(now()),
});

/**
 * A finished PDF set as a piece of learning material.
 *
 * The file is the branded copy, stored whole as base64 text so it works on
 * every database and needs no file service. One row per version of an
 * activity's document; the highest version is the one shown. Reached only
 * through the activity it belongs to (class access, publishing and the
 * learner audience all apply), never by its own id alone.
 */
export const documentFiles = table("document_files", {
  id: text("id").primaryKey(),
  assessmentId: text("assessment_id").notNull(),
  orgId: text("org_id").notNull(),
  version: integer("version").notNull().default(1),
  fileName: text("file_name").notNull(),
  byteSize: integer("byte_size").notNull(),
  pageCount: integer("page_count").notNull(),
  dataBase64: text("data_base64").notNull(),
  createdBy: text("created_by"),
  createdAt: text("created_at").notNull().default(now()),
});

/**
 * Which capabilities a person has seen, so the app mentions each new thing to
 * the people it is for, once, and never to someone who already knows it. One
 * row per person per capability; the id is "<userId>:<capabilityId>".
 */
export const capabilitySeen = table("capability_seen", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  schoolId: text("school_id").notNull(),
  capabilityId: text("capability_id").notNull(),
  seenAt: text("seen_at").notNull().default(now()),
});

/**
 * (Named school_notifications: the framework already owns a table called
 * notifications, with other columns.)
 *
 * Things a person should hear about: a new announcement, work due soon, work
 * waiting to be marked. One row per person per thing. `dedupeKey` makes the
 * daily job safe to run twice: the same thing is never added for the same
 * person again. `emailedAt` marks what a digest email has already carried.
 */
export const notifications = table("school_notifications", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  schoolId: text("school_id").notNull(),
  kind: text("kind").notNull(), // announcement | due-soon | to-mark | ...
  title: text("title").notNull(),
  body: text("body").notNull().default(""),
  link: text("link"),
  dedupeKey: text("dedupe_key").notNull(),
  createdAt: text("created_at").notNull().default(now()),
  readAt: text("read_at"),
  emailedAt: text("emailed_at"),
});

/** How a person wants to hear: by email digest, and by push on their phone. */
export const notificationPrefs = table("notification_prefs", {
  userId: text("user_id").primaryKey(),
  schoolId: text("school_id").notNull(),
  emailDigest: text("email_digest").notNull().default("off"), // off | daily
  push: text("push").notNull().default("on"), // on | off
  updatedAt: text("updated_at").notNull().default(now()),
});

/**
 * Every time someone other than the learner changed a learner's password: who,
 * for whom, when. Names are copied in, so the record still reads if an account
 * is later renamed. Never holds a password.
 */
export const passwordResets = table("password_resets", {
  id: text("id").primaryKey(),
  schoolId: text("school_id").notNull(),
  learnerUserId: text("learner_user_id").notNull(),
  learnerName: text("learner_name").notNull(),
  resetByUserId: text("reset_by_user_id").notNull(),
  resetByName: text("reset_by_name").notNull(),
  resetByRole: text("reset_by_role").notNull(),
  createdAt: text("created_at").notNull().default(now()),
});

/**
 * A call booked from the landing page through Cal.com: one row per booking,
 * kept current by the webhook (booked, rescheduled, cancelled). The
 * operator's own list; it belongs to no school.
 */
export const pilotBookings = table("pilot_bookings", {
  id: text("id").primaryKey(), // Cal.com booking uid
  status: text("status").notNull(), // booked | rescheduled | cancelled
  name: text("name"),
  email: text("email"),
  timeZone: text("time_zone"),
  startTime: text("start_time"),
  endTime: text("end_time"),
  responsesJson: text("responses_json"),
  edition: text("edition"), // ng | us: the landing page the visitor saw
  rescheduledFrom: text("rescheduled_from"),
  createdAt: text("created_at").notNull().default(now()),
  updatedAt: text("updated_at").notNull().default(now()),
});

/** A phone or browser that agreed to receive push notifications. */
export const pushSubscriptions = table("push_subscriptions", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  schoolId: text("school_id").notNull(),
  endpoint: text("endpoint").notNull(),
  p256dh: text("p256dh").notNull(),
  auth: text("auth").notNull(),
  createdAt: text("created_at").notNull().default(now()),
});

export const gradebookEntries = table("gradebook_entries", {
  id: text("id").primaryKey(),
  studentId: text("student_id").notNull(),
  classId: text("class_id").notNull(),
  termId: text("term_id").notNull(),
  computedScore: text("computed_score"),
  letterGrade: text("letter_grade"),
  isPublished: integer("is_published", { mode: "boolean" })
    .notNull()
    .default(false),
  publishedAt: text("published_at"),
  createdAt: text("created_at").notNull().default(now()),
  updatedAt: text("updated_at").notNull().default(now()),
  ...ownableColumns(),
});

// ─── Standards Library ───────────────────────────────────────────────────────
// Built-in reference tables for curriculum frameworks (WAEC, Common Core, etc.)
// These are not user-owned — orgId = null means available to all schools.

export const curriculumFrameworks = table("curriculum_frameworks", {
  id: text("id").primaryKey(),
  name: text("name").notNull(), // "WAEC", "Common Core", "Cambridge IGCSE"
  subject: text("subject"), // "Mathematics", NULL = cross-subject
  gradeRange: text("grade_range"), // "SS1-SS3", "Grade 6-8"
  version: text("version"), // "2024-2025 syllabus"
  sourceUrl: text("source_url"),
  orgId: text("org_id"), // NULL = built-in global; orgId = school-custom framework
  // A shipped sample rather than a school's real syllabus: enough objectives
  // to show the shape, nowhere near a term's worth of teaching.
  isSample: integer("is_sample", { mode: "boolean" }).notNull().default(false),
  /** The syllabus import this came from, when a school brought it in. */
  importId: text("import_id"),
  createdAt: text("created_at").notNull().default(now()),
});

export const frameworkObjectives = table("framework_objectives", {
  id: text("id").primaryKey(),
  frameworkId: text("framework_id").notNull(),
  code: text("code").notNull(), // "MATH-ALG-1", "8.EE.C.7"
  strand: text("strand"), // "Algebra", "Number and Numeration"
  subStrand: text("sub_strand"), // "Linear Equations"
  subject: text("subject"), // "Mathematics"
  description: text("description").notNull(),
  gradeLevel: text("grade_level"), // "SS1-SS3", "Grade 8"
  sequence: integer("sequence").notNull().default(1),
  // Where this objective came from — "Basic Science syllabus 2024, p.14".
  sourceNote: text("source_note"),
  // True when the app invented the code because the syllabus had none. Such a
  // code orders the library; it is not a reference anyone should quote.
  codeGenerated: integer("code_generated", { mode: "boolean" })
    .notNull()
    .default(false),
  createdAt: text("created_at").notNull().default(now()),
});

/**
 * A school's own syllabus, being brought in from paper or a document.
 *
 * Extraction from a scan is never certain, so nothing reaches the standards
 * library until someone at the school has read it back: the import holds the
 * proposed framework, its objectives and whatever could not be read, and is
 * committed as one act.
 */
export const syllabusImports = table("syllabus_imports", {
  id: text("id").primaryKey(),
  schoolId: text("school_id").notNull(),
  title: text("title").notNull(),
  /** What it was taken from, for the record. */
  source: text("source"),
  stateJson: text("state_json").notNull().default("{}"),
  status: text("status").notNull().default("in_progress"), // in_progress | committed | discarded
  createdAt: text("created_at").notNull().default(now()),
  updatedAt: text("updated_at").notNull().default(now()),
  ...ownableColumns(),
});

// ─── Layer 9: Communication ──────────────────────────────────────────────────

export const announcements = table("announcements", {
  id: text("id").primaryKey(),
  schoolId: text("school_id").notNull(),
  scope: text("scope").notNull().default("school"), // school | class
  classId: text("class_id"),
  title: text("title").notNull(),
  content: text("content").notNull(),
  publishedAt: text("published_at"),
  authorUserId: text("author_user_id").notNull(),
  // Shared by the rows of one announcement posted to several classes.
  groupId: text("group_id"),
  createdAt: text("created_at").notNull().default(now()),
  updatedAt: text("updated_at").notNull().default(now()),
  ...ownableColumns(),
});
