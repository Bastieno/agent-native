import { runMigrations } from "@agent-native/core/db";
import { readyBeforeServing } from "../lib/plugin-readiness.js";

const migrations = runMigrations(
  [
    {
      version: 1,
      sql: `CREATE TABLE IF NOT EXISTS school_profiles (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        school_id TEXT NOT NULL,
        school_role TEXT NOT NULL,
        subject_specialization TEXT,
        status TEXT NOT NULL DEFAULT 'active',
        joined_at TEXT NOT NULL DEFAULT (datetime('now')),
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      )`,
    },
    {
      version: 2,
      sql: `CREATE TABLE IF NOT EXISTS academic_years (
        id TEXT PRIMARY KEY,
        school_id TEXT NOT NULL,
        name TEXT NOT NULL,
        start_date TEXT NOT NULL,
        end_date TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'active',
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),
        owner_email TEXT,
        org_id TEXT,
        visibility TEXT NOT NULL DEFAULT 'private'
      )`,
    },
    {
      version: 3,
      sql: `CREATE TABLE IF NOT EXISTS terms (
        id TEXT PRIMARY KEY,
        academic_year_id TEXT NOT NULL,
        school_id TEXT NOT NULL,
        name TEXT NOT NULL,
        start_date TEXT NOT NULL,
        end_date TEXT NOT NULL,
        sequence INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),
        owner_email TEXT,
        org_id TEXT,
        visibility TEXT NOT NULL DEFAULT 'private'
      )`,
    },
    {
      version: 4,
      sql: `CREATE TABLE IF NOT EXISTS departments (
        id TEXT PRIMARY KEY,
        school_id TEXT NOT NULL,
        name TEXT NOT NULL,
        head_teacher_user_id TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),
        owner_email TEXT,
        org_id TEXT,
        visibility TEXT NOT NULL DEFAULT 'private'
      )`,
    },
    {
      version: 5,
      sql: `CREATE TABLE IF NOT EXISTS grade_levels (
        id TEXT PRIMARY KEY,
        school_id TEXT NOT NULL,
        name TEXT NOT NULL,
        sequence INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),
        owner_email TEXT,
        org_id TEXT,
        visibility TEXT NOT NULL DEFAULT 'private'
      )`,
    },
    {
      version: 6,
      sql: `CREATE TABLE IF NOT EXISTS subjects (
        id TEXT PRIMARY KEY,
        school_id TEXT NOT NULL,
        department_id TEXT,
        name TEXT NOT NULL,
        code TEXT,
        color TEXT,
        icon_name TEXT,
        position INTEGER NOT NULL DEFAULT 0,
        status TEXT NOT NULL DEFAULT 'active',
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),
        owner_email TEXT,
        org_id TEXT,
        visibility TEXT NOT NULL DEFAULT 'private'
      )`,
    },
    {
      version: 7,
      sql: `CREATE TABLE IF NOT EXISTS subject_shares (
        id TEXT PRIMARY KEY,
        resource_id TEXT NOT NULL,
        principal_type TEXT NOT NULL,
        principal_id TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'viewer',
        granted_by TEXT,
        granted_at TEXT NOT NULL DEFAULT (datetime('now'))
      )`,
    },
    {
      version: 8,
      sql: `CREATE TABLE IF NOT EXISTS curriculum_drafts (
        id TEXT PRIMARY KEY,
        school_id TEXT NOT NULL,
        session_title TEXT NOT NULL,
        state_json TEXT NOT NULL DEFAULT '{}',
        status TEXT NOT NULL DEFAULT 'in_progress',
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),
        owner_email TEXT,
        org_id TEXT,
        visibility TEXT NOT NULL DEFAULT 'private'
      )`,
    },
    {
      version: 9,
      sql: `CREATE TABLE IF NOT EXISTS units (
        id TEXT PRIMARY KEY,
        subject_id TEXT NOT NULL,
        term_id TEXT,
        grade_level_id TEXT NOT NULL,
        title TEXT NOT NULL,
        description TEXT,
        week_start INTEGER,
        week_end INTEGER,
        sequence INTEGER NOT NULL DEFAULT 1,
        status TEXT NOT NULL DEFAULT 'draft',
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),
        owner_email TEXT,
        org_id TEXT,
        visibility TEXT NOT NULL DEFAULT 'private'
      )`,
    },
    {
      version: 10,
      sql: `CREATE TABLE IF NOT EXISTS learning_objectives (
        id TEXT PRIMARY KEY,
        unit_id TEXT NOT NULL,
        description TEXT NOT NULL,
        blooms_level TEXT,
        sequence INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      )`,
    },
    {
      version: 11,
      sql: `CREATE TABLE IF NOT EXISTS classes (
        id TEXT PRIMARY KEY,
        subject_id TEXT NOT NULL,
        grade_level_id TEXT NOT NULL,
        academic_year_id TEXT NOT NULL,
        term_id TEXT,
        name TEXT NOT NULL,
        primary_teacher_user_id TEXT NOT NULL,
        room_number TEXT,
        capacity INTEGER,
        status TEXT NOT NULL DEFAULT 'active',
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),
        owner_email TEXT,
        org_id TEXT,
        visibility TEXT NOT NULL DEFAULT 'private'
      )`,
    },
    {
      version: 12,
      sql: `CREATE TABLE IF NOT EXISTS class_teachers (
        id TEXT PRIMARY KEY,
        class_id TEXT NOT NULL,
        teacher_user_id TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'support',
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      )`,
    },
    {
      version: 13,
      sql: `CREATE TABLE IF NOT EXISTS class_enrollments (
        id TEXT PRIMARY KEY,
        class_id TEXT NOT NULL,
        student_user_id TEXT NOT NULL,
        enrolled_at TEXT NOT NULL DEFAULT (datetime('now')),
        status TEXT NOT NULL DEFAULT 'active',
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      )`,
    },
    {
      version: 14,
      sql: `CREATE TABLE IF NOT EXISTS lesson_notes (
        id TEXT PRIMARY KEY,
        class_id TEXT NOT NULL,
        unit_id TEXT NOT NULL,
        title TEXT NOT NULL,
        content TEXT NOT NULL DEFAULT '',
        summary TEXT,
        lesson_date TEXT,
        status TEXT NOT NULL DEFAULT 'draft',
        custom_fields_json TEXT NOT NULL DEFAULT '{}',
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),
        owner_email TEXT,
        org_id TEXT,
        visibility TEXT NOT NULL DEFAULT 'private'
      )`,
    },
    {
      version: 15,
      sql: `CREATE TABLE IF NOT EXISTS lesson_note_shares (
        id TEXT PRIMARY KEY,
        resource_id TEXT NOT NULL,
        principal_type TEXT NOT NULL,
        principal_id TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'viewer',
        granted_by TEXT,
        granted_at TEXT NOT NULL DEFAULT (datetime('now'))
      )`,
    },
    {
      version: 16,
      sql: `CREATE TABLE IF NOT EXISTS lesson_resources (
        id TEXT PRIMARY KEY,
        lesson_note_id TEXT NOT NULL,
        type TEXT NOT NULL,
        title TEXT NOT NULL,
        url TEXT,
        storage_id TEXT,
        mime_type TEXT,
        uploaded_at TEXT NOT NULL DEFAULT (datetime('now')),
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      )`,
    },
    {
      version: 17,
      sql: `CREATE TABLE IF NOT EXISTS assessments (
        id TEXT PRIMARY KEY,
        class_id TEXT NOT NULL,
        unit_id TEXT,
        title TEXT NOT NULL,
        description TEXT,
        assessment_type TEXT NOT NULL DEFAULT 'homework',
        due_date TEXT,
        total_points INTEGER NOT NULL DEFAULT 100,
        status TEXT NOT NULL DEFAULT 'draft',
        custom_fields_json TEXT NOT NULL DEFAULT '{}',
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),
        owner_email TEXT,
        org_id TEXT,
        visibility TEXT NOT NULL DEFAULT 'private'
      )`,
    },
    {
      version: 18,
      sql: `CREATE TABLE IF NOT EXISTS assessment_shares (
        id TEXT PRIMARY KEY,
        resource_id TEXT NOT NULL,
        principal_type TEXT NOT NULL,
        principal_id TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'viewer',
        granted_by TEXT,
        granted_at TEXT NOT NULL DEFAULT (datetime('now'))
      )`,
    },
    {
      version: 19,
      sql: `CREATE TABLE IF NOT EXISTS assessment_variants (
        id TEXT PRIMARY KEY,
        assessment_id TEXT NOT NULL,
        difficulty TEXT NOT NULL,
        label TEXT NOT NULL,
        content TEXT NOT NULL DEFAULT '',
        instructions TEXT,
        total_points INTEGER NOT NULL DEFAULT 100,
        position INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      )`,
    },
    {
      version: 20,
      sql: `CREATE TABLE IF NOT EXISTS rubrics (
        id TEXT PRIMARY KEY,
        assessment_id TEXT NOT NULL,
        variant_id TEXT,
        title TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),
        owner_email TEXT,
        org_id TEXT,
        visibility TEXT NOT NULL DEFAULT 'private'
      )`,
    },
    {
      version: 21,
      sql: `CREATE TABLE IF NOT EXISTS rubric_criteria (
        id TEXT PRIMARY KEY,
        rubric_id TEXT NOT NULL,
        description TEXT NOT NULL,
        max_points INTEGER NOT NULL DEFAULT 10,
        sequence INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      )`,
    },
    {
      version: 22,
      sql: `CREATE TABLE IF NOT EXISTS students (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        school_id TEXT NOT NULL,
        grade_level_id TEXT,
        admission_number TEXT,
        custom_fields_json TEXT NOT NULL DEFAULT '{}',
        enrolled_at TEXT NOT NULL DEFAULT (datetime('now')),
        status TEXT NOT NULL DEFAULT 'active',
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),
        owner_email TEXT,
        org_id TEXT,
        visibility TEXT NOT NULL DEFAULT 'private'
      )`,
    },
    {
      version: 23,
      sql: `CREATE TABLE IF NOT EXISTS student_categories (
        id TEXT PRIMARY KEY,
        student_id TEXT NOT NULL,
        class_id TEXT NOT NULL,
        category TEXT NOT NULL,
        basis TEXT NOT NULL DEFAULT 'teacher_manual',
        assessed_at TEXT NOT NULL DEFAULT (datetime('now')),
        assessed_by TEXT,
        notes TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      )`,
    },
    {
      version: 24,
      sql: `CREATE TABLE IF NOT EXISTS student_assessments (
        id TEXT PRIMARY KEY,
        student_id TEXT NOT NULL,
        assessment_id TEXT NOT NULL,
        variant_id TEXT,
        assigned_at TEXT NOT NULL DEFAULT (datetime('now')),
        assigned_by TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      )`,
    },
    {
      version: 25,
      sql: `CREATE TABLE IF NOT EXISTS submissions (
        id TEXT PRIMARY KEY,
        student_id TEXT NOT NULL,
        assessment_id TEXT NOT NULL,
        variant_id TEXT,
        content TEXT NOT NULL DEFAULT '',
        attachments_json TEXT NOT NULL DEFAULT '[]',
        status TEXT NOT NULL DEFAULT 'not_started',
        submitted_at TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),
        owner_email TEXT,
        org_id TEXT,
        visibility TEXT NOT NULL DEFAULT 'private'
      )`,
    },
    {
      version: 26,
      sql: `CREATE TABLE IF NOT EXISTS submission_shares (
        id TEXT PRIMARY KEY,
        resource_id TEXT NOT NULL,
        principal_type TEXT NOT NULL,
        principal_id TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'viewer',
        granted_by TEXT,
        granted_at TEXT NOT NULL DEFAULT (datetime('now'))
      )`,
    },
    {
      version: 27,
      sql: `CREATE TABLE IF NOT EXISTS grades (
        id TEXT PRIMARY KEY,
        submission_id TEXT NOT NULL,
        student_id TEXT NOT NULL,
        assessment_id TEXT NOT NULL,
        variant_id TEXT,
        score INTEGER,
        max_score INTEGER NOT NULL DEFAULT 100,
        percentage TEXT,
        letter_grade TEXT,
        feedback TEXT,
        rubric_scores_json TEXT NOT NULL DEFAULT '{}',
        graded_by TEXT,
        graded_at TEXT,
        is_published INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      )`,
    },
    {
      version: 28,
      sql: `CREATE TABLE IF NOT EXISTS gradebook_entries (
        id TEXT PRIMARY KEY,
        student_id TEXT NOT NULL,
        class_id TEXT NOT NULL,
        term_id TEXT NOT NULL,
        computed_score TEXT,
        letter_grade TEXT,
        is_published INTEGER NOT NULL DEFAULT 0,
        published_at TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),
        owner_email TEXT,
        org_id TEXT,
        visibility TEXT NOT NULL DEFAULT 'private'
      )`,
    },
    {
      version: 29,
      sql: `CREATE TABLE IF NOT EXISTS announcements (
        id TEXT PRIMARY KEY,
        school_id TEXT NOT NULL,
        scope TEXT NOT NULL DEFAULT 'school',
        class_id TEXT,
        title TEXT NOT NULL,
        content TEXT NOT NULL,
        published_at TEXT,
        author_user_id TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),
        owner_email TEXT,
        org_id TEXT,
        visibility TEXT NOT NULL DEFAULT 'private'
      )`,
    },
    {
      version: 30,
      sql: `ALTER TABLE units ADD COLUMN standards_json TEXT NOT NULL DEFAULT '[]'`,
    },
    {
      version: 31,
      sql: `CREATE TABLE IF NOT EXISTS class_schedules (
        id TEXT PRIMARY KEY,
        class_id TEXT NOT NULL,
        school_id TEXT NOT NULL,
        day_of_week INTEGER NOT NULL,
        period_number INTEGER,
        start_time TEXT NOT NULL,
        end_time TEXT NOT NULL,
        room TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),
        owner_email TEXT,
        org_id TEXT,
        visibility TEXT NOT NULL DEFAULT 'private'
      )`,
    },
    {
      version: 32,
      sql: `CREATE TABLE IF NOT EXISTS curriculum_frameworks (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        subject TEXT,
        grade_range TEXT,
        version TEXT,
        source_url TEXT,
        org_id TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      )`,
    },
    {
      version: 33,
      sql: `CREATE TABLE IF NOT EXISTS framework_objectives (
        id TEXT PRIMARY KEY,
        framework_id TEXT NOT NULL,
        code TEXT NOT NULL,
        strand TEXT,
        sub_strand TEXT,
        subject TEXT,
        description TEXT NOT NULL,
        grade_level TEXT,
        sequence INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      )`,
    },
    // Activities: how the work is shaped, when it runs, and how it is marked.
    // All free text — a school names its own formats ("WAEC practical
    // write-up", "recitation") without a code change.
    {
      version: 34,
      sql: `ALTER TABLE assessments ADD COLUMN format TEXT`,
    },
    {
      version: 35,
      sql: `ALTER TABLE assessments ADD COLUMN response_mode TEXT`,
    },
    {
      version: 36,
      sql: `ALTER TABLE assessments ADD COLUMN grading_mode TEXT`,
    },
    {
      version: 37,
      sql: `ALTER TABLE assessments ADD COLUMN opens_at TEXT`,
    },
    {
      version: 38,
      sql: `ALTER TABLE assessments ADD COLUMN closes_at TEXT`,
    },
    {
      version: 39,
      sql: `ALTER TABLE assessments ADD COLUMN duration_minutes INTEGER`,
    },
    {
      version: 40,
      sql: `ALTER TABLE assessments ADD COLUMN objectives_json TEXT NOT NULL DEFAULT '[]'`,
    },
    // When this learner started. A timed activity's clock is per-learner —
    // twenty students open the same paper at different moments — so the
    // deadline is derived from here, not from the activity.
    {
      version: 41,
      sql: `ALTER TABLE submissions ADD COLUMN started_at TEXT`,
    },
    // How the work is shaped on screen. `format` stays the school's own word
    // ("vocabulary drill"); `render_as` is the structure it displays as
    // ("cards"), from a small closed set. The markdown in
    // assessment_variants.content is kept as the fallback and the print view,
    // so content_json is strictly an addition.
    {
      version: 42,
      sql: `ALTER TABLE assessments ADD COLUMN render_as TEXT`,
    },
    {
      version: 43,
      sql: `ALTER TABLE assessment_variants ADD COLUMN content_json TEXT`,
    },
    // How a paper is sat: "linear" serves one question at a time and does not
    // let a learner go back, which is what makes a per-question time limit
    // mean anything. Unset behaves as it always did — the whole paper at once.
    {
      version: 44,
      sql: `ALTER TABLE assessments ADD COLUMN navigation TEXT`,
    },
    // Whether a learner is told right or wrong as they go. Off for anything
    // that carries marks, on for practice — the teacher decides per activity.
    {
      version: 45,
      sql: `ALTER TABLE assessments ADD COLUMN instant_feedback INTEGER NOT NULL DEFAULT 0`,
    },
    // One row per learner per question: what they answered, when it was put in
    // front of them, and how long they took. The timing is the point — a mark
    // alone cannot tell a teacher the difference between fluent and guessing.
    {
      version: 46,
      sql: `CREATE TABLE IF NOT EXISTS question_responses (
        id TEXT PRIMARY KEY,
        submission_id TEXT NOT NULL,
        assessment_id TEXT NOT NULL,
        student_id TEXT NOT NULL,
        block_index INTEGER NOT NULL,
        answer TEXT,
        served_at TEXT,
        answered_at TEXT,
        elapsed_ms INTEGER,
        timed_out INTEGER NOT NULL DEFAULT 0,
        is_correct INTEGER,
        awarded_points INTEGER,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      )`,
    },
    {
      version: 47,
      sql: `CREATE UNIQUE INDEX IF NOT EXISTS question_responses_unique
        ON question_responses (submission_id, block_index)`,
    },
    // Marking an open answer: what it earned, why, and how sure the marker
    // was. The evidence is the point — a teacher checking twenty scripts needs
    // to see which words earned each mark, not just a number to re-derive.
    {
      version: 48,
      sql: `ALTER TABLE question_responses ADD COLUMN feedback TEXT`,
    },
    {
      version: 49,
      sql: `ALTER TABLE question_responses ADD COLUMN evidence_json TEXT`,
    },
    {
      version: 50,
      sql: `ALTER TABLE question_responses ADD COLUMN confidence TEXT`,
    },
    {
      version: 51,
      sql: `ALTER TABLE question_responses ADD COLUMN marked_by TEXT`,
    },
    {
      version: 52,
      sql: `ALTER TABLE question_responses ADD COLUMN marked_at TEXT`,
    },
    {
      version: 53,
      sql: `ALTER TABLE question_responses ADD COLUMN needs_review INTEGER NOT NULL DEFAULT 0`,
    },
    // Handwritten working, as strokes. Beside the typed answer rather than
    // instead of it: a maths question wants the method and the value.
    {
      version: 54,
      sql: `ALTER TABLE question_responses ADD COLUMN drawing_json TEXT`,
    },
    // A report card is a document of record, not a view of live data. Parents
    // keep it, schools archive it, and it can be disputed — so what it said on
    // the day it was issued is stored, marks and wording both, and reprinting
    // it renders the stored words rather than recomputing them.
    {
      version: 55,
      sql: `CREATE TABLE IF NOT EXISTS report_cards (
        id TEXT PRIMARY KEY,
        org_id TEXT NOT NULL,
        student_id TEXT NOT NULL,
        term_id TEXT,
        academic_year_id TEXT,
        serial TEXT,
        snapshot_json TEXT NOT NULL DEFAULT '{}',
        document_markdown TEXT NOT NULL DEFAULT '',
        status TEXT NOT NULL DEFAULT 'issued',
        issued_at TEXT NOT NULL DEFAULT (datetime('now')),
        issued_by TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      )`,
    },
    {
      version: 56,
      sql: `CREATE INDEX IF NOT EXISTS report_cards_student
        ON report_cards (org_id, student_id, term_id)`,
    },
    // Which year groups take a subject. Null means the school has not said,
    // which is different from "none" — a subject is not missing from a year
    // group's plan until we know that year group takes it.
    {
      version: 57,
      sql: `ALTER TABLE subjects ADD COLUMN grade_levels_json TEXT`,
    },
    // A unit's week-by-week plan: which objectives each week carries, and
    // what a week is for when it carries none — a mid-term test, revision,
    // a practical. Without it a committed unit knows only its first and last
    // week, and the pacing an agent worked out with the school was discarded
    // the moment it was committed.
    {
      version: 58,
      sql: `ALTER TABLE units ADD COLUMN week_plan_json TEXT`,
    },
    // The shipped NERDC and WAEC libraries are samples — a couple of dozen
    // objectives per subject, enough to show the shape. An agent that treats
    // one as the whole syllabus plans a thin year from it, which is exactly
    // what happened to JSS1 Basic Science.
    {
      version: 59,
      sql: `ALTER TABLE curriculum_frameworks ADD COLUMN is_sample INTEGER NOT NULL DEFAULT 0`,
    },
    {
      version: 60,
      sql: `UPDATE curriculum_frameworks SET is_sample = 1 WHERE org_id IS NULL`,
    },
    // A school's own syllabus, on its way in from whatever they had — a PDF,
    // a scan, photographs of paper. Extraction is not reliable enough to write
    // straight into the library, so it lands here first and is reviewed.
    {
      version: 61,
      sql: `CREATE TABLE IF NOT EXISTS syllabus_imports (
        id TEXT PRIMARY KEY,
        school_id TEXT NOT NULL,
        title TEXT NOT NULL,
        source TEXT,
        state_json TEXT NOT NULL DEFAULT '{}',
        status TEXT NOT NULL DEFAULT 'in_progress',
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),
        owner_email TEXT,
        org_id TEXT,
        visibility TEXT NOT NULL DEFAULT 'org'
      )`,
    },
    // Where an objective came from, and whether its code is the syllabus's own
    // or one this app made up. A teacher asking "where does this come from?"
    // deserves an answer, and a generated code must never be cited as official.
    {
      version: 62,
      sql: `ALTER TABLE framework_objectives ADD COLUMN source_note TEXT`,
    },
    {
      version: 63,
      sql: `ALTER TABLE framework_objectives ADD COLUMN code_generated INTEGER NOT NULL DEFAULT 0`,
    },
    // Which import a school's library entry came from, so removing it can
    // hand the import back for correcting rather than losing the reading.
    {
      version: 64,
      sql: `ALTER TABLE curriculum_frameworks ADD COLUMN import_id TEXT`,
    },
    // An admin may write, edit and finalize a lesson note on a teacher's
    // behalf — covering an absence, or setting a subject up before its
    // teacher exists. The privilege is real, so it is attributed: a teacher
    // opening a note they did not write can see who did.
    {
      version: 65,
      sql: `ALTER TABLE lesson_notes ADD COLUMN finalized_by_user_id TEXT`,
    },
    {
      version: 66,
      sql: `ALTER TABLE lesson_notes ADD COLUMN finalized_at TEXT`,
    },
    {
      version: 67,
      sql: `ALTER TABLE lesson_notes ADD COLUMN last_edited_by_user_id TEXT`,
    },
    // Marking a note ready can be wrong — an admin who moved too early, a
    // teacher who was not finished. Reopening it records who did that and
    // keeps the earlier marking, so the disagreement is legible instead of
    // silently overwritten.
    {
      version: 68,
      sql: `ALTER TABLE lesson_notes ADD COLUMN reopened_by_user_id TEXT`,
    },
    {
      version: 69,
      sql: `ALTER TABLE lesson_notes ADD COLUMN reopened_at TEXT`,
    },
    // Which week's lesson an activity belongs to, so a learner can be shown
    // "this week: read this, practise these, hand this in on Friday".
    {
      version: 70,
      sql: `ALTER TABLE assessments ADD COLUMN lesson_note_id TEXT`,
    },
    // How a subject's questions are usually worded — WAEC, KCSE, a school's
    // own habits. Data, never code: an app that knows no exam board by name
    // works the same in Lagos and in Nairobi.
    {
      version: 71,
      sql: `CREATE TABLE IF NOT EXISTS assessment_styles (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        subject TEXT,
        region TEXT,
        org_id TEXT,
        is_sample INTEGER NOT NULL DEFAULT 0,
        item_style_json TEXT NOT NULL DEFAULT '{}',
        paper_shape_json TEXT,
        derived_from TEXT,
        questions_analysed INTEGER,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      )`,
    },
    {
      version: 72,
      sql: `ALTER TABLE subjects ADD COLUMN assessment_style_id TEXT`,
    },
    // Which style an activity's questions were written against — so "was this
    // actually written WAEC-style?" has an answer months later.
    {
      version: 73,
      sql: `ALTER TABLE assessments ADD COLUMN assessment_style_id TEXT`,
    },
    // A school's own past papers on their way to becoming a style.
    {
      version: 74,
      sql: `CREATE TABLE IF NOT EXISTS style_imports (
        id TEXT PRIMARY KEY,
        school_id TEXT NOT NULL,
        style_name TEXT NOT NULL,
        subject TEXT,
        source TEXT,
        questions_json TEXT NOT NULL DEFAULT '[]',
        status TEXT NOT NULL DEFAULT 'in_progress',
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),
        owner_email TEXT,
        org_id TEXT,
        visibility TEXT NOT NULL DEFAULT 'private'
      )`,
    },
    // A learner's own practice with a card, over time. Private to them:
    // self-reports schedule their revision and never become a mark.
    {
      version: 75,
      sql: `CREATE TABLE IF NOT EXISTS card_reviews (
        id TEXT PRIMARY KEY,
        student_id TEXT NOT NULL,
        assessment_id TEXT NOT NULL,
        card_key TEXT NOT NULL,
        rating TEXT NOT NULL,
        reviewed_at TEXT NOT NULL DEFAULT (datetime('now')),
        org_id TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      )`,
    },
    {
      version: 76,
      sql: `CREATE INDEX IF NOT EXISTS card_reviews_student_card
        ON card_reviews (student_id, assessment_id, card_key)`,
    },
    // Who gave this to the class, and when. An admin may publish to any class
    // in the school — someone has to, when a teacher is absent or not yet
    // appointed — but a teacher should never find work live to their class
    // with nothing saying who put it there.
    {
      version: 77,
      sql: `ALTER TABLE assessments ADD COLUMN published_by_user_id TEXT`,
    },
    {
      version: 78,
      sql: `ALTER TABLE assessments ADD COLUMN published_at TEXT`,
    },
    // Arm-based class groupings and option classes for flexible timetabling.
    {
      version: 79,
      sql: `CREATE TABLE IF NOT EXISTS arms (
        id TEXT PRIMARY KEY,
        school_id TEXT NOT NULL,
        grade_level_id TEXT NOT NULL,
        name TEXT NOT NULL,
        stream TEXT,
        home_room TEXT,
        form_teacher_user_id TEXT,
        sequence INTEGER NOT NULL DEFAULT 1,
        status TEXT NOT NULL DEFAULT 'active',
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),
        owner_email TEXT,
        org_id TEXT,
        visibility TEXT NOT NULL DEFAULT 'private'
      )`,
    },
    // Which arm a student belongs to; null if unattached or school has no arms.
    {
      version: 80,
      sql: `ALTER TABLE students ADD COLUMN arm_id TEXT`,
    },
    // Marks a class as whole-arm or null if option or unattached.
    {
      version: 81,
      sql: `ALTER TABLE classes ADD COLUMN arm_id TEXT`,
    },
    // Option classes: many-to-many join of arms a class draws from.
    {
      version: 82,
      sql: `CREATE TABLE IF NOT EXISTS class_arms (
        id TEXT PRIMARY KEY,
        class_id TEXT NOT NULL,
        arm_id TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      )`,
    },
    // Which term this timetable slot belongs to. A row with no term serves any
    // term for which the school has no rows of its own.
    {
      version: 83,
      sql: `ALTER TABLE class_schedules ADD COLUMN term_id TEXT`,
    },
    // Index for finding schedules by term and day, fast lookups when showing the timetable.
    {
      version: 84,
      sql: `CREATE INDEX IF NOT EXISTS class_schedules_term_day ON class_schedules (org_id, term_id, day_of_week)`,
    },
    // How many periods a week a class needs, and how many of them come as
    // doubles. Null: the school hasn't said.
    {
      version: 85,
      sql: `ALTER TABLE classes ADD COLUMN periods_per_week INTEGER`,
    },
    {
      version: 86,
      sql: `ALTER TABLE classes ADD COLUMN doubles_per_week INTEGER`,
    },
    // A double period: its two rows share a pair id. Null: a single period.
    {
      version: 87,
      sql: `ALTER TABLE class_schedules ADD COLUMN pair_id TEXT`,
    },
    // The school's own name for this lesson, typed freely. Null: none.
    {
      version: 88,
      sql: `ALTER TABLE class_schedules ADD COLUMN lesson_label TEXT`,
    },
    // A drafted timetable for a term, kept until it is accepted or discarded.
    {
      version: 89,
      sql: `CREATE TABLE IF NOT EXISTS timetable_proposals (id TEXT PRIMARY KEY, school_id TEXT NOT NULL, term_id TEXT NOT NULL, created_by_user_id TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now')), base_fingerprint TEXT NOT NULL, lessons_json TEXT NOT NULL DEFAULT '[]', unplaced_json TEXT NOT NULL DEFAULT '[]', summary_json TEXT NOT NULL DEFAULT '{}', status TEXT NOT NULL DEFAULT 'open', owner_email TEXT, org_id TEXT, visibility TEXT NOT NULL DEFAULT 'private')`,
    },
    // How many messages each person sent the assistant on a school day, so
    // the admin's daily limit holds across devices and restarts. One row per
    // person per day; the id is "<userId>:<YYYY-MM-DD>".
    {
      version: 90,
      sql: `CREATE TABLE IF NOT EXISTS agent_message_usage (id TEXT PRIMARY KEY, school_id TEXT NOT NULL, user_id TEXT NOT NULL, day TEXT NOT NULL, count INTEGER NOT NULL DEFAULT 0, updated_at TEXT NOT NULL)`,
    },
    {
      // The schema declares these flags as booleans (`integer(..., { mode:
      // "boolean" })`), which Postgres reads as real BOOLEAN columns, but the
      // migrations that created them wrote INTEGER. SQLite is happy with 0 and
      // 1; Postgres refuses `is_published = true` against an integer with
      // "operator does not exist". Postgres only, values kept as they are.
      version: 91,
      sql: {
        postgres: `ALTER TABLE assessments ALTER COLUMN instant_feedback DROP DEFAULT;
          ALTER TABLE assessments ALTER COLUMN instant_feedback TYPE BOOLEAN USING (instant_feedback <> 0);
          ALTER TABLE assessments ALTER COLUMN instant_feedback SET DEFAULT FALSE;
          ALTER TABLE assessment_styles ALTER COLUMN is_sample DROP DEFAULT;
          ALTER TABLE assessment_styles ALTER COLUMN is_sample TYPE BOOLEAN USING (is_sample <> 0);
          ALTER TABLE assessment_styles ALTER COLUMN is_sample SET DEFAULT FALSE;
          ALTER TABLE question_responses ALTER COLUMN timed_out DROP DEFAULT;
          ALTER TABLE question_responses ALTER COLUMN timed_out TYPE BOOLEAN USING (timed_out <> 0);
          ALTER TABLE question_responses ALTER COLUMN timed_out SET DEFAULT FALSE;
          ALTER TABLE question_responses ALTER COLUMN is_correct TYPE BOOLEAN USING (is_correct <> 0);
          ALTER TABLE question_responses ALTER COLUMN needs_review DROP DEFAULT;
          ALTER TABLE question_responses ALTER COLUMN needs_review TYPE BOOLEAN USING (needs_review <> 0);
          ALTER TABLE question_responses ALTER COLUMN needs_review SET DEFAULT FALSE;
          ALTER TABLE grades ALTER COLUMN is_published DROP DEFAULT;
          ALTER TABLE grades ALTER COLUMN is_published TYPE BOOLEAN USING (is_published <> 0);
          ALTER TABLE grades ALTER COLUMN is_published SET DEFAULT FALSE;
          ALTER TABLE gradebook_entries ALTER COLUMN is_published DROP DEFAULT;
          ALTER TABLE gradebook_entries ALTER COLUMN is_published TYPE BOOLEAN USING (is_published <> 0);
          ALTER TABLE gradebook_entries ALTER COLUMN is_published SET DEFAULT FALSE;
          ALTER TABLE curriculum_frameworks ALTER COLUMN is_sample DROP DEFAULT;
          ALTER TABLE curriculum_frameworks ALTER COLUMN is_sample TYPE BOOLEAN USING (is_sample <> 0);
          ALTER TABLE curriculum_frameworks ALTER COLUMN is_sample SET DEFAULT FALSE;
          ALTER TABLE framework_objectives ALTER COLUMN code_generated DROP DEFAULT;
          ALTER TABLE framework_objectives ALTER COLUMN code_generated TYPE BOOLEAN USING (code_generated <> 0);
          ALTER TABLE framework_objectives ALTER COLUMN code_generated SET DEFAULT FALSE`,
      },
    },
    // Work made for particular learners rather than the whole class: the ids
    // of the students who may see it. Null is the whole class, as before.
    {
      version: 92,
      sql: `ALTER TABLE assessments ADD COLUMN audience_student_ids_json TEXT`,
    },
    // Branded PDFs set as learning material, one row per version.
    {
      version: 93,
      sql: `CREATE TABLE IF NOT EXISTS document_files (id TEXT PRIMARY KEY, assessment_id TEXT NOT NULL, org_id TEXT NOT NULL, version INTEGER NOT NULL DEFAULT 1, file_name TEXT NOT NULL, byte_size INTEGER NOT NULL, page_count INTEGER NOT NULL, data_base64 TEXT NOT NULL, created_by TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now')))`,
    },
    {
      version: 94,
      sql: `CREATE INDEX IF NOT EXISTS document_files_assessment_idx ON document_files (assessment_id, version)`,
    },
    // Which Help entries each person has seen, for the tour and hints.
    {
      version: 95,
      sql: `CREATE TABLE IF NOT EXISTS capability_seen (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, school_id TEXT NOT NULL, capability_id TEXT NOT NULL, seen_at TEXT NOT NULL DEFAULT (datetime('now')))`,
    },
    {
      version: 96,
      sql: `CREATE INDEX IF NOT EXISTS capability_seen_user_idx ON capability_seen (user_id)`,
    },
    // Which address belongs to which school, for schools with their own URL.
    {
      version: 97,
      sql: `CREATE TABLE IF NOT EXISTS school_domains (host TEXT PRIMARY KEY, org_id TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT (datetime('now')))`,
    },
    {
      version: 98,
      sql: `CREATE INDEX IF NOT EXISTS school_domains_org_idx ON school_domains (org_id)`,
    },
    // Notifications: what a person should hear about, how they want to hear,
    // and the phones that agreed to push. The table is school_notifications
    // because the framework already has its own `notifications`.
    {
      version: 99,
      sql: `CREATE TABLE IF NOT EXISTS school_notifications (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, school_id TEXT NOT NULL, kind TEXT NOT NULL, title TEXT NOT NULL, body TEXT NOT NULL DEFAULT '', link TEXT, dedupe_key TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT (datetime('now')), read_at TEXT, emailed_at TEXT)`,
    },
    // Databases that applied 99 before it was renamed did nothing for this
    // table; this makes sure it exists everywhere.
    {
      version: 100,
      sql: `CREATE TABLE IF NOT EXISTS school_notifications (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, school_id TEXT NOT NULL, kind TEXT NOT NULL, title TEXT NOT NULL, body TEXT NOT NULL DEFAULT '', link TEXT, dedupe_key TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT (datetime('now')), read_at TEXT, emailed_at TEXT)`,
    },
    {
      version: 101,
      sql: `CREATE UNIQUE INDEX IF NOT EXISTS school_notifications_dedupe_idx ON school_notifications (user_id, dedupe_key)`,
    },
    {
      version: 102,
      sql: `CREATE TABLE IF NOT EXISTS notification_prefs (user_id TEXT PRIMARY KEY, school_id TEXT NOT NULL, email_digest TEXT NOT NULL DEFAULT 'off', push TEXT NOT NULL DEFAULT 'on', updated_at TEXT NOT NULL DEFAULT (datetime('now')))`,
    },
    {
      version: 103,
      sql: `CREATE TABLE IF NOT EXISTS push_subscriptions (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, school_id TEXT NOT NULL, endpoint TEXT NOT NULL, p256dh TEXT NOT NULL, auth TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT (datetime('now')))`,
    },
    {
      version: 104,
      sql: `CREATE UNIQUE INDEX IF NOT EXISTS push_subscriptions_endpoint_idx ON push_subscriptions (endpoint)`,
    },
    {
      version: 105,
      sql: `CREATE INDEX IF NOT EXISTS school_notifications_user_idx ON school_notifications (user_id, created_at)`,
    },
    // Who changed whose password, and when.
    {
      version: 106,
      sql: `CREATE TABLE IF NOT EXISTS password_resets (id TEXT PRIMARY KEY, school_id TEXT NOT NULL, learner_user_id TEXT NOT NULL, learner_name TEXT NOT NULL, reset_by_user_id TEXT NOT NULL, reset_by_name TEXT NOT NULL, reset_by_role TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT (datetime('now')))`,
    },
    {
      version: 107,
      sql: `CREATE INDEX IF NOT EXISTS password_resets_school_idx ON password_resets (school_id, created_at)`,
    },
    // A subject's course level (Honors, AP), which weights a GPA.
    {
      version: 108,
      sql: `ALTER TABLE subjects ADD COLUMN course_level TEXT`,
    },
    // Credit a course earns, which weights a GPA. Null: one credit.
    {
      version: 109,
      sql: `ALTER TABLE subjects ADD COLUMN credits TEXT`,
    },
    // Calls booked from the landing page, written by the Cal.com webhook.
    // The operator's, not any school's: no school_id.
    {
      version: 110,
      sql: `CREATE TABLE IF NOT EXISTS pilot_bookings (id TEXT PRIMARY KEY, status TEXT NOT NULL, name TEXT, email TEXT, time_zone TEXT, start_time TEXT, end_time TEXT, responses_json TEXT, edition TEXT, rescheduled_from TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now')), updated_at TEXT NOT NULL DEFAULT (datetime('now')))`,
    },
    {
      version: 111,
      sql: `CREATE INDEX IF NOT EXISTS pilot_bookings_start_idx ON pilot_bookings (start_time)`,
    },
    // How a school pays for the assistant: its own key, or Ellai's credit.
    // A school with no row is on its own key. Additive only.
    {
      version: 112,
      sql: `CREATE TABLE IF NOT EXISTS school_billing (school_id TEXT PRIMARY KEY, mode TEXT NOT NULL, margin_bp BIGINT, charged_to TEXT, low_notified_at TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL)`,
    },
    // Every credit given or used, append-only: the audit trail of grants.
    {
      version: 113,
      sql: `CREATE TABLE IF NOT EXISTS school_credit_ledger (id TEXT PRIMARY KEY, school_id TEXT NOT NULL, kind TEXT NOT NULL, amount_cc BIGINT NOT NULL, provider_cost_cc BIGINT, margin_bp BIGINT, usage_from TEXT, usage_to TEXT, payment_ref TEXT, note TEXT, created_by TEXT NOT NULL, created_at TEXT NOT NULL)`,
    },
    {
      version: 114,
      sql: `CREATE INDEX IF NOT EXISTS school_credit_ledger_school_idx ON school_credit_ledger (school_id, created_at)`,
    },
    {
      version: 115,
      sql: `CREATE TABLE IF NOT EXISTS credit_top_up_requests (id TEXT PRIMARY KEY, school_id TEXT NOT NULL, requested_by TEXT NOT NULL, credits BIGINT, reference TEXT, note TEXT, status TEXT NOT NULL, created_at TEXT NOT NULL)`,
    },
    // One announcement posted to several classes is one row per class, tied
    // together by this id so the list can show it as a single card.
    {
      version: 116,
      sql: `ALTER TABLE announcements ADD COLUMN group_id TEXT`,
    },
    // Everything an operator does from the operator console: who, what, which
    // school. Append-only, and the operator's own: no school reads it.
    {
      version: 117,
      sql: `CREATE TABLE IF NOT EXISTS operator_audit (id TEXT PRIMARY KEY, actor TEXT NOT NULL, action TEXT NOT NULL, school_id TEXT, detail TEXT, created_at TEXT NOT NULL)`,
    },
    {
      version: 118,
      sql: `CREATE INDEX IF NOT EXISTS operator_audit_created_idx ON operator_audit (created_at)`,
    },
    // One-time sign-in codes for the operator console, emailed to an address on
    // the operator list. Only a hash of the code is kept. Operators have no
    // school account, so the console signs them in by email alone.
    {
      version: 119,
      sql: `CREATE TABLE IF NOT EXISTS operator_login_codes (id TEXT PRIMARY KEY, email TEXT NOT NULL, code_hash TEXT NOT NULL, attempts BIGINT NOT NULL, expires_at TEXT NOT NULL, used_at TEXT, created_at TEXT NOT NULL)`,
    },
    {
      version: 120,
      sql: `CREATE INDEX IF NOT EXISTS operator_login_codes_email_idx ON operator_login_codes (email, created_at)`,
    },
    // One account serves every school a person belongs to, so the name on it
    // is shared. A school that invited someone under a different name keeps
    // that name here, for its own screens, without touching the account.
    {
      version: 121,
      sql: `ALTER TABLE school_profiles ADD COLUMN display_name TEXT`,
    },
  ],
  { table: "school_migrations" },
);

export default readyBeforeServing(migrations);
