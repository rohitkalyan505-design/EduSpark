export const RESOURCE_CATEGORIES = [
  {
    value: "question_paper",
    label: "Previous Year Question Papers",
    shortLabel: "Question Paper",
    description: "Past semester or mid-term examination question papers.",
  },
  {
    value: "important_questions",
    label: "Important Questions",
    shortLabel: "Important Questions",
    description: "Unit-wise or exam-focused important question sets.",
  },
  {
    value: "short_answer_questions",
    label: "Short Answer Questions",
    shortLabel: "Short Answer Qs",
    description: "Concise short-answer practice and revision questions.",
  },
  {
    value: "long_answer_questions",
    label: "Long Answer Questions",
    shortLabel: "Long Answer Qs",
    description: "Descriptive long-answer examination questions.",
  },
  {
    value: "notes",
    label: "Subject Notes",
    shortLabel: "Subject Notes",
    description: "Structured lecture or revision notes for a subject.",
  },
  {
    value: "unit_study_material",
    label: "Unit-wise Study Materials",
    shortLabel: "Unit Material",
    description: "Compiled study material tied to a specific syllabus unit.",
  },
  {
    value: "syllabus",
    label: "Syllabus",
    shortLabel: "Syllabus",
    description: "Authorized syllabus copy for a subject offering.",
  },
  {
    value: "answer_key",
    label: "Faculty-provided Answers",
    shortLabel: "Answer Key",
    description: "Model answers, solutions, or marking schemes provided by faculty.",
  },
  {
    value: "assignment",
    label: "Assignments",
    shortLabel: "Assignment",
    description: "Unit assignments or tutorial problem sheets.",
  },
  {
    value: "reference_material",
    label: "Reference Materials",
    shortLabel: "Reference",
    description: "Approved reference handouts, lab guides, or reading materials.",
  },
  {
    value: "diagram",
    label: "Diagrams & Visual Aids",
    shortLabel: "Diagram",
    description: "Subject diagrams, charts, or visual concept sheets.",
  },
  {
    value: "other",
    label: "Other Academic Resources",
    shortLabel: "Other",
    description: "Other authorized academic study resources.",
  },
];

export const RESOURCE_TYPE_VALUES = RESOURCE_CATEGORIES.map((item) => item.value);

export const RESOURCE_CATEGORY_BY_VALUE = Object.fromEntries(
  RESOURCE_CATEGORIES.map((item) => [item.value, item])
);

export const SOURCE_ORIGIN_OPTIONS = [
  { value: "faculty_provided", label: "Faculty provided" },
  { value: "official_paper", label: "Official paper / college material" },
  { value: "independent_practice", label: "Independent practice" },
];

export const SOURCE_ORIGIN_LABELS = Object.fromEntries(
  SOURCE_ORIGIN_OPTIONS.map((item) => [item.value, item.label])
);

export const EXAM_TYPE_OPTIONS = [
  { value: "mid_1", label: "Mid-Term 1" },
  { value: "mid_2", label: "Mid-Term 2" },
  { value: "semester_end", label: "Semester End Examination" },
  { value: "supplementary", label: "Supplementary" },
  { value: "unknown", label: "Other / Unspecified" },
];

export const QUESTION_SET_CLASSIFICATIONS = [
  { value: "unit_wise", label: "Unit-wise Important Questions" },
  { value: "short_answer", label: "Short Answer Focus" },
  { value: "long_answer", label: "Long Answer Focus" },
  { value: "mixed", label: "Mixed (Short & Long)" },
];

export const PUBLICATION_STATUS_LABELS = {
  draft: "Changes Requested / Draft",
  pending_review: "Pending Review",
  approved: "Approved / Published",
  rejected: "Rejected",
  archived: "Archived",
};

export const PUBLICATION_STATUS_BADGE_CLASSES = {
  draft: "border-amber-200 bg-amber-50 text-amber-800",
  pending_review: "border-indigo-200 bg-accent/10 text-accent",
  approved: "border-emerald-200 bg-emerald-50 text-emerald-800",
  rejected: "border-red-200 bg-red-50 text-red-800",
  archived: "border-slate-200 bg-slate-100 text-slate-600",
};

export const ALLOWED_UPLOAD_EXTENSIONS = [".pdf", ".docx", ".pptx", ".png", ".jpg", ".jpeg"];

export const ALLOWED_UPLOAD_MIME_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "image/png",
  "image/jpeg",
];

export const MAX_UPLOAD_SIZE_BYTES = 15 * 1024 * 1024;

export function getResourceCategoryLabel(value, short = false) {
  const entry = RESOURCE_CATEGORY_BY_VALUE[value];
  if (!entry) return value || "Academic Resource";
  return short ? entry.shortLabel : entry.label;
}

export function getSourceOriginLabel(value) {
  return SOURCE_ORIGIN_LABELS[value] || value || "Unknown source";
}

export function getPublicationStatusLabel(value) {
  return PUBLICATION_STATUS_LABELS[value] || value || "Unknown";
}

export function formatFileSize(bytes) {
  const num = Number(bytes || 0);
  if (!Number.isFinite(num) || num <= 0) return "";
  if (num < 1024) return `${num} B`;
  if (num < 1024 * 1024) return `${(num / 1024).toFixed(1)} KB`;
  return `${(num / (1024 * 1024)).toFixed(2)} MB`;
}
