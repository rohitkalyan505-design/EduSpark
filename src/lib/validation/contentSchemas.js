import { z } from "zod";
import { RESOURCE_TYPE_VALUES } from "@/lib/content/resourceCategories";

const uuidSchema = (label) => z.string().trim().uuid(`${label} must be a valid UUID.`);
const optionalUuid = (label) => z.preprocess((v) => (v === "" || v === null ? undefined : v), uuidSchema(label).optional());
const optionalTrimmed = (max) =>
  z.preprocess(
    (v) => (typeof v === "string" && v.trim() === "" ? undefined : v),
    z.string().trim().max(max).optional()
  );
const optionalInt = (min, max) =>
  z.preprocess((v) => {
    if (v === "" || v === null || v === undefined) return undefined;
    const n = Number(v);
    return Number.isFinite(n) ? n : v;
  }, z.number().int().min(min).max(max).optional());

export const resourceSubmissionSchema = z.object({
  subjectOfferingId: uuidSchema("Subject offering"),
  syllabusUnitId: optionalUuid("Syllabus unit"),
  topicId: optionalUuid("Topic"),
  title: z.string().trim().min(3).max(200),
  description: optionalTrimmed(4000),
  resourceType: z.enum(RESOURCE_TYPE_VALUES),
  sourceOrigin: z.enum(["official_paper", "faculty_provided", "independent_practice"]),
  academicYearLabel: optionalTrimmed(40),
  sourceReference: optionalTrimmed(300),
  examYear: optionalInt(1900, 2200),
  examMonth: optionalInt(1, 12),
  examType: z
    .preprocess(
      (v) => (v === "" || v === null ? undefined : v),
      z.enum(["mid_1", "mid_2", "semester_end", "supplementary", "unknown"]).optional()
    ),
  paperCode: optionalTrimmed(60),
  classification: optionalTrimmed(60),
  publicationStatus: z
    .preprocess(
      (v) => (v === "" || v === null ? undefined : v),
      z.enum(["draft", "pending_review", "approved"]).optional()
    ),
}).strict();

export const resourceUpdateSchema = z.object({
  title: z.string().trim().min(3).max(200).optional(),
  description: optionalTrimmed(4000).nullable(),
  resourceType: z.enum(RESOURCE_TYPE_VALUES).optional(),
  sourceOrigin: z.enum(["official_paper", "faculty_provided", "independent_practice"]).optional(),
  academicYearLabel: optionalTrimmed(40).nullable(),
  sourceReference: optionalTrimmed(300).nullable(),
  publicationStatus: z.enum(["draft", "pending_review", "approved", "rejected", "archived"]).optional(),
}).strict();

export const questionSubmissionSchema = z.object({
  subjectOfferingId: uuidSchema("Subject offering"),
  syllabusUnitId: optionalUuid("Syllabus unit"),
  questionType: z.enum(["mcq", "short_answer", "long_answer", "numerical"]),
  sourceOrigin: z.enum(["official_paper", "faculty_provided", "independent_practice"]),
  difficultyLevel: z.enum(["easy", "medium", "hard"]).optional(),
  promptText: z.string().trim().min(3).max(4000),
  marks: z.number().min(0).max(100).optional(),
  topicIds: z.array(uuidSchema("Topic")).optional(),
  options: z.array(z.object({
    label: z.enum(["A", "B", "C", "D"]),
    text: z.string().trim().min(1).max(1000),
    isCorrect: z.boolean().optional(),
  })).optional(),
}).strict();

export const contentReviewDecisionSchema = z.object({
  decision: z.enum(["approve", "reject", "changes_requested"]),
  comments: z.string().trim().max(1000).optional(),
}).strict().superRefine((value, ctx) => {
  if (value.decision === "reject" && !value.comments) {
    ctx.addIssue({ code: "custom", path: ["comments"], message: "Comments are required when rejecting." });
  }
});

export const assessmentSubmissionSchema = z.object({
  subjectOfferingId: uuidSchema("Subject offering"),
  topicId: optionalUuid("Topic"),
  title: z.string().trim().min(3).max(200),
  assessmentType: z.enum(["topic_practice", "mock_exam", "reassessment"]).optional(),
  durationMinutes: z.number().int().min(1).max(240).optional(),
  totalMarks: z.number().min(0).max(1000).optional(),
  questionIds: z.array(uuidSchema("Question")).min(1),
}).strict();

export const answerSubmissionSchema = z.object({
  questionId: uuidSchema("Question"),
  answerText: z.string().trim().min(1).max(10000),
  explanation: z.string().trim().max(10000).optional(),
  supportingResourceId: optionalUuid("Supporting resource"),
}).strict();

export const taskStatusSchema = z.object({
  status: z.enum(["pending", "completed", "rescheduled", "skipped"]),
}).strict();

export const studyPlanGenerationSchema = z.object({
  title: z.string().trim().min(3).max(200).optional(),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  dailyStudyHours: z.number().min(0.5).max(12).optional(),
  examDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  subjectOfferingIds: z.array(uuidSchema("Subject offering")).optional(),
}).strict();

export const personalExamSchema = z.object({
  institutionId: optionalUuid("Institution"),
  subjectOfferingId: optionalUuid("Subject offering"),
  examTitle: z.string().trim().min(3).max(200),
  examDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  examType: z.string().trim().max(50).optional(),
}).strict();

export const profileStatusSchema = z.object({
  accountStatus: z.enum(["active", "suspended"]),
}).strict();

export const systemSettingSchema = z.object({
  key: z.string().trim().min(1).max(100),
  value: z.any(),
  description: z.string().trim().max(500).optional(),
}).strict();

export const attemptSubmissionSchema = z.object({
  assessmentId: uuidSchema("Assessment"),
}).strict();

export const answerAttemptSchema = z.object({
  attemptId: uuidSchema("Attempt"),
  questionId: uuidSchema("Question"),
  selectedOptionId: optionalUuid("Selected option"),
  textResponse: z.string().trim().max(4000).optional(),
}).strict();

export const bookmarkCreateSchema = z.object({
  resourceId: optionalUuid("Resource"),
  questionId: optionalUuid("Question"),
}).strict().refine((v) => Boolean(v.resourceId) !== Boolean(v.questionId), {
  message: "Provide exactly one bookmark target.",
});

export const missingSubjectRequestSchema = z.object({
  regulationId: optionalUuid("Regulation"),
  academicYearId: uuidSchema("Academic year"),
  semesterId: uuidSchema("Semester"),
  proposedSubjectName: z.string().trim().min(2, "Enter the proposed subject name.").max(150),
  proposedSubjectCode: optionalTrimmed(40),
  reason: optionalTrimmed(1000),
}).strict();

export const missingSubjectRequestStatusSchema = z.object({
  status: z.enum(["open", "in_review", "resolved", "closed"]),
  adminFeedback: optionalTrimmed(1000),
}).strict();

