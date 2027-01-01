import { getSupabaseAdminClient } from "@/server/supabase/adminClient";
import { RepositoryError } from "@/server/errors";

function mapRepositoryError(error) {
  const code = error?.code;
  if (code === "23505") return new RepositoryError("conflict", "Unique constraint failed");
  if (code === "23503") return new RepositoryError("foreign_key", "Referenced row is missing");
  if (code === "22P02") return new RepositoryError("invalid", "Invalid input syntax");
  return new RepositoryError("unknown", "Database operation failed");
}

function unwrap(result) {
  if (result.error) throw mapRepositoryError(result.error);
  return result.data;
}

function getClient(client) {
  return client || getSupabaseAdminClient();
}

const RESOURCE_SELECT =
  "*, subject_offerings ( id, department_id, academic_program_id, regulation_id, academic_year_id, semester_id, subjects ( id, subject_code, name ), departments ( code, name ), regulations ( code, name ), academic_years ( year_number, label ), semesters ( semester_number, label ) ), syllabus_units ( id, unit_number, title ), topics ( id, title ), resource_files ( * ), question_papers ( * ), important_question_sets ( * ), profiles:created_by ( id, full_name )";

export async function listResources(filters = {}, client) {
  const db = getClient(client);
  const limit = Math.min(Math.max(Number(filters.limit) || 200, 1), 500);
  let query = db
    .from("resources")
    .select(RESOURCE_SELECT)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (filters.status) query = query.eq("publication_status", filters.status);
  if (filters.subjectOfferingId) query = query.eq("subject_offering_id", filters.subjectOfferingId);
  if (Array.isArray(filters.subjectOfferingIds) && filters.subjectOfferingIds.length > 0) {
    query = query.in("subject_offering_id", filters.subjectOfferingIds);
  }
  if (filters.syllabusUnitId) query = query.eq("syllabus_unit_id", filters.syllabusUnitId);
  if (filters.topicId) query = query.eq("topic_id", filters.topicId);
  if (filters.resourceType) query = query.eq("resource_type", filters.resourceType);
  if (filters.createdBy) query = query.eq("created_by", filters.createdBy);
  if (filters.search) {
    const safe = String(filters.search).replace(/[%_,()]/g, " ").trim();
    if (safe) {
      query = query.or(`title.ilike.%${safe}%,description.ilike.%${safe}%`);
    }
  }
  const { data, error } = await query;
  return unwrap({ data, error }) || [];
}

export async function findResourceById(resourceId, client) {
  const db = getClient(client);
  const { data, error } = await db
    .from("resources")
    .select(RESOURCE_SELECT)
    .eq("id", resourceId)
    .maybeSingle();
  return unwrap({ data, error });
}

export async function createResource(input, client) {
  const db = getClient(client);
  const payload = {
    subject_offering_id: input.subjectOfferingId,
    syllabus_unit_id: input.syllabusUnitId || null,
    topic_id: input.topicId || null,
    title: input.title,
    description: input.description || null,
    resource_type: input.resourceType,
    source_origin: input.sourceOrigin,
    publication_status: input.publicationStatus || "pending_review",
    created_by: input.createdBy,
    academic_year_label: input.academicYearLabel || null,
    source_reference: input.sourceReference || null,
  };
  if (input.publicationStatus === "approved") {
    payload.approved_by = input.approvedBy || input.createdBy;
    payload.published_at = input.publishedAt || new Date().toISOString();
  }
  const { data, error } = await db
    .from("resources")
    .insert(payload)
    .select("*")
    .single();
  return unwrap({ data, error });
}

export async function updateResource(resourceId, changes, client) {
  const db = getClient(client);
  const { data, error } = await db
    .from("resources")
    .update(changes)
    .eq("id", resourceId)
    .select(RESOURCE_SELECT)
    .single();
  return unwrap({ data, error });
}

export async function upsertQuestionPaperMetadata(input, client) {
  const db = getClient(client);
  const { data, error } = await db
    .from("question_papers")
    .upsert(
      {
        resource_id: input.resourceId,
        subject_offering_id: input.subjectOfferingId,
        exam_year: input.examYear,
        exam_month: input.examMonth || null,
        exam_type: input.examType || "unknown",
        paper_code: input.paperCode || null,
      },
      { onConflict: "resource_id" }
    )
    .select("*")
    .single();
  return unwrap({ data, error });
}

export async function upsertImportantQuestionSetMetadata(input, client) {
  const db = getClient(client);
  const { data, error } = await db
    .from("important_question_sets")
    .upsert(
      {
        resource_id: input.resourceId,
        subject_offering_id: input.subjectOfferingId,
        syllabus_unit_id: input.syllabusUnitId || null,
        classification: input.classification || "unit_wise",
      },
      { onConflict: "resource_id" }
    )
    .select("*")
    .single();
  return unwrap({ data, error });
}

export async function findSubjectOfferingById(offeringId, client) {
  const db = getClient(client);
  const { data, error } = await db
    .from("subject_offerings")
    .select(
      "id, department_id, academic_program_id, regulation_id, academic_year_id, semester_id, subject_id, is_active"
    )
    .eq("id", offeringId)
    .maybeSingle();
  return unwrap({ data, error });
}

export async function createMissingSubjectRequest(input, client) {
  const db = getClient(client);
  const { data, error } = await db
    .from("support_requests")
    .insert({
      profile_id: input.profileId,
      contact_email: input.contactEmail,
      category: "general",
      related_entity_type: "missing_subject_request",
      related_entity_id: input.departmentId,
      subject: input.subject,
      description: input.description,
      status: "open",
    })
    .select("*")
    .single();
  return unwrap({ data, error });
}

export async function listMissingSubjectRequests(filters = {}, client) {
  const db = getClient(client);
  const limit = Math.min(Math.max(Number(filters.limit) || 200, 1), 500);
  let query = db
    .from("support_requests")
    .select("*, profiles:profile_id ( id, full_name )")
    .eq("related_entity_type", "missing_subject_request")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (filters.status) query = query.eq("status", filters.status);
  if (filters.profileId) query = query.eq("profile_id", filters.profileId);
  if (filters.departmentId) query = query.eq("related_entity_id", filters.departmentId);
  const { data, error } = await query;
  return unwrap({ data, error }) || [];
}

export async function findMissingSubjectRequestById(requestId, client) {
  const db = getClient(client);
  const { data, error } = await db
    .from("support_requests")
    .select("*")
    .eq("id", requestId)
    .eq("related_entity_type", "missing_subject_request")
    .maybeSingle();
  return unwrap({ data, error });
}

export async function updateMissingSubjectRequestStatus({ requestId, status, resolvedBy, description }, client) {
  const db = getClient(client);
  const changes = { status, resolved_by: resolvedBy || null };
  if (description !== undefined) {
    changes.description = description;
  }
  const { data, error } = await db
    .from("support_requests")
    .update(changes)
    .eq("id", requestId)
    .eq("related_entity_type", "missing_subject_request")
    .select("*")
    .single();
  return unwrap({ data, error });
}

export async function findSyllabusUnitById(unitId, client) {
  const db = getClient(client);
  const { data, error } = await db
    .from("syllabus_units")
    .select("id, subject_offering_id, unit_number, title")
    .eq("id", unitId)
    .maybeSingle();
  return unwrap({ data, error });
}

export async function findTopicById(topicId, client) {
  const db = getClient(client);
  const { data, error } = await db
    .from("topics")
    .select("id, syllabus_unit_id, topic_order, title")
    .eq("id", topicId)
    .maybeSingle();
  return unwrap({ data, error });
}

export async function listContentReviewsByEntityIds(entityType, entityIds, client) {
  const ids = [...new Set((entityIds || []).filter(Boolean))];
  if (ids.length === 0) return [];
  const db = getClient(client);
  const { data, error } = await db
    .from("content_reviews")
    .select("*, reviewer:reviewer_id ( id, full_name )")
    .eq("entity_type", entityType)
    .in("entity_id", ids)
    .order("created_at", { ascending: false });
  return unwrap({ data, error }) || [];
}

export async function updateResourceStatus(input, client) {
  const db = getClient(client);
  const changes = {
    publication_status: input.status,
    approved_by: input.reviewerId || null,
  };
  if (input.status === "approved") changes.published_at = new Date().toISOString();
  else changes.published_at = null;
  const { data, error } = await db
    .from("resources")
    .update(changes)
    .eq("id", input.resourceId)
    .select("*")
    .single();
  return unwrap({ data, error });
}

export async function createResourceFile(input, client) {
  const db = getClient(client);
  const { data, error } = await db
    .from("resource_files")
    .insert({
      resource_id: input.resourceId,
      bucket_name: input.bucketName || "academic-resources",
      storage_path: input.storagePath,
      original_filename: input.originalFilename,
      mime_type: input.mimeType,
      file_size_bytes: input.fileSizeBytes,
      checksum_sha256: input.checksumSha256 || null,
      uploaded_by: input.uploadedBy,
    })
    .select("*")
    .single();
  return unwrap({ data, error });
}

export async function listResourceFiles(resourceId, client) {
  const db = getClient(client);
  const { data, error } = await db
    .from("resource_files")
    .select("*")
    .eq("resource_id", resourceId)
    .order("created_at", { ascending: false });
  return unwrap({ data, error }) || [];
}

export async function listQuestions(filters = {}, client) {
  const db = getClient(client);
  const limit = Math.min(Math.max(Number(filters.limit) || 200, 1), 500);
  let query = db
    .from("questions")
    .select("*, subject_offerings ( id, subjects ( subject_code, name ) ), syllabus_units ( id, unit_number, title ), question_options ( * ), question_topic_mappings ( * ), answers ( * )")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (filters.status) query = query.eq("publication_status", filters.status);
  if (filters.subjectOfferingId) query = query.eq("subject_offering_id", filters.subjectOfferingId);
  if (filters.createdBy) query = query.eq("created_by", filters.createdBy);
  const { data, error } = await query;
  return unwrap({ data, error }) || [];
}

export async function findQuestionById(questionId, client) {
  const db = getClient(client);
  const { data, error } = await db
    .from("questions")
    .select("*, subject_offerings ( id, subjects ( subject_code, name ) ), syllabus_units ( id, unit_number, title ), question_options ( * ), question_topic_mappings ( * ), answers ( * )")
    .eq("id", questionId)
    .maybeSingle();
  return unwrap({ data, error });
}

export async function createQuestion(input, client) {
  const db = getClient(client);
  const { data, error } = await db
    .from("questions")
    .insert({
      subject_offering_id: input.subjectOfferingId,
      syllabus_unit_id: input.syllabusUnitId || null,
      question_paper_id: input.questionPaperId || null,
      question_type: input.questionType,
      source_origin: input.sourceOrigin,
      difficulty_level: input.difficultyLevel || null,
      prompt_text: input.promptText,
      marks: input.marks || 0,
      publication_status: input.publicationStatus || "pending_review",
      created_by: input.createdBy,
    })
    .select("*")
    .single();
  const question = unwrap({ data, error });
  if (input.options?.length) {
    const rows = input.options.map((option, index) => ({
      question_id: question.id,
      option_label: option.label,
      option_text: option.text,
      is_correct: Boolean(option.isCorrect),
      display_order: index,
    }));
    const { error: optionError } = await db.from("question_options").insert(rows);
    if (optionError) throw mapRepositoryError(optionError);
  }
  if (input.topicIds?.length) {
    const rows = input.topicIds.map((topicId) => ({
      question_id: question.id,
      topic_id: topicId,
      weight: 1,
    }));
    const { error: mappingError } = await db.from("question_topic_mappings").insert(rows);
    if (mappingError) throw mapRepositoryError(mappingError);
  }
  return question;
}

export async function updateQuestionStatus(input, client) {
  const db = getClient(client);
  const changes = {
    publication_status: input.status,
    approved_by: input.reviewerId || null,
  };
  const { data, error } = await db
    .from("questions")
    .update(changes)
    .eq("id", input.questionId)
    .select("*")
    .single();
  return unwrap({ data, error });
}

export async function createAnswer(input, client) {
  const db = getClient(client);
  const { data, error } = await db
    .from("answers")
    .insert({
      question_id: input.questionId,
      answer_text: input.answerText,
      step_by_step_explanation: input.explanation || null,
      supporting_resource_id: input.supportingResourceId || null,
      publication_status: input.publicationStatus || "pending_review",
      created_by: input.createdBy,
    })
    .select("*")
    .single();
  return unwrap({ data, error });
}

export async function createContentReview(input, client) {
  const db = getClient(client);
  const { data, error } = await db
    .from("content_reviews")
    .insert({
      entity_type: input.entityType,
      entity_id: input.entityId,
      submitted_by: input.submittedBy,
      reviewer_id: input.reviewerId || null,
      decision: input.decision || "pending",
      comments: input.comments || null,
      reviewed_at: input.reviewedAt || null,
    })
    .select("*")
    .single();
  return unwrap({ data, error });
}

export async function listContentReviews(filters = {}, client) {
  const db = getClient(client);
  let query = db.from("content_reviews").select("*").order("created_at", { ascending: false });
  if (filters.entityType) query = query.eq("entity_type", filters.entityType);
  if (filters.decision) query = query.eq("decision", filters.decision);
  const { data, error } = await query;
  return unwrap({ data, error }) || [];
}

export async function ensureStorageBucket(bucketName, client) {
  const db = getClient(client);
  try {
    await db.storage.createBucket(bucketName, { public: false });
  } catch {
    // Bucket may already exist; ignore.
  }
}

export async function uploadStorageFile(input, client) {
  const db = getClient(client);
  await ensureStorageBucket(input.bucketName, db);
  const { data, error } = await db.storage
    .from(input.bucketName)
    .upload(input.storagePath, input.fileBuffer, {
      contentType: input.mimeType,
      upsert: false,
    });
  if (error) throw mapRepositoryError(error);
  return data;
}

export async function createSignedStorageUrl(input, client) {
  const db = getClient(client);
  const { data, error } = await db.storage
    .from(input.bucketName)
    .createSignedUrl(input.storagePath, input.expiresInSeconds || 300);
  if (error) throw mapRepositoryError(error);
  return data?.signedUrl || null;
}

export async function listAssessments(filters = {}, client) {
  const db = getClient(client);
  const limit = Math.min(Math.max(Number(filters.limit) || 200, 1), 500);
  let query = db
    .from("assessments")
    .select("*, subject_offerings ( id, subjects ( subject_code, name ) ), assessment_questions ( * )")
    .order("created_at", { ascending: false })
    .limit(limit);
  if (filters.status) query = query.eq("publication_status", filters.status);
  if (filters.subjectOfferingId) query = query.eq("subject_offering_id", filters.subjectOfferingId);
  if (filters.createdBy) query = query.eq("created_by", filters.createdBy);
  const { data, error } = await query;
  return unwrap({ data, error }) || [];
}

export async function findAssessmentById(assessmentId, client) {
  const db = getClient(client);
  const { data, error } = await db
    .from("assessments")
    .select("*, subject_offerings ( id, subjects ( subject_code, name ) ), assessment_questions ( * )")
    .eq("id", assessmentId)
    .maybeSingle();
  return unwrap({ data, error });
}

export async function createAssessment(input, client) {
  const db = getClient(client);
  const { data, error } = await db
    .from("assessments")
    .insert({
      subject_offering_id: input.subjectOfferingId,
      topic_id: input.topicId || null,
      title: input.title,
      assessment_type: input.assessmentType || "topic_practice",
      duration_minutes: input.durationMinutes || 30,
      total_marks: input.totalMarks || 0,
      publication_status: input.publicationStatus || "pending_review",
      created_by: input.createdBy,
    })
    .select("*")
    .single();
  const assessment = unwrap({ data, error });
  if (input.questionIds?.length) {
    const rows = input.questionIds.map((questionId, index) => ({
      assessment_id: assessment.id,
      question_id: questionId,
      question_order: index + 1,
      marks_override: null,
    }));
    const { error: linkError } = await db.from("assessment_questions").insert(rows);
    if (linkError) throw mapRepositoryError(linkError);
  }
  return assessment;
}

export async function updateAssessmentStatus(input, client) {
  const db = getClient(client);
  const changes = {
    publication_status: input.status,
    approved_by: input.reviewerId || null,
  };
  const { data, error } = await db
    .from("assessments")
    .update(changes)
    .eq("id", input.assessmentId)
    .select("*")
    .single();
  return unwrap({ data, error });
}

export async function createAssessmentAttempt(input, client) {
  const db = getClient(client);
  const { data, error } = await db
    .from("assessment_attempts")
    .insert({
      assessment_id: input.assessmentId,
      student_profile_id: input.studentProfileId,
      status: "in_progress",
      score: null,
      max_score: input.maxScore || null,
      accuracy_pct: null,
      started_at: new Date().toISOString(),
    })
    .select("*")
    .single();
  return unwrap({ data, error });
}

export async function findAssessmentAttemptById(attemptId, client) {
  const db = getClient(client);
  const { data, error } = await db
    .from("assessment_attempts")
    .select("*")
    .eq("id", attemptId)
    .maybeSingle();
  return unwrap({ data, error });
}

export async function submitAttemptAnswer(input, client) {
  const db = getClient(client);
  const { data, error } = await db
    .from("attempt_answers")
    .upsert(
      {
        attempt_id: input.attemptId,
        question_id: input.questionId,
        selected_option_id: input.selectedOptionId || null,
        text_response: input.textResponse || null,
        is_correct: input.isCorrect ?? null,
        marks_awarded: input.marksAwarded || 0,
      },
      { onConflict: "attempt_id,question_id" }
    )
    .select("*")
    .single();
  return unwrap({ data, error });
}

export async function finalizeAssessmentAttempt(input, client) {
  const db = getClient(client);
  const { data, error } = await db
    .from("assessment_attempts")
    .update({
      status: "submitted",
      score: input.score,
      max_score: input.maxScore,
      accuracy_pct: input.accuracyPct,
      submitted_at: new Date().toISOString(),
    })
    .eq("id", input.attemptId)
    .select("*")
    .single();
  return unwrap({ data, error });
}

export async function listAttemptsByStudent(studentProfileId, client) {
  const db = getClient(client);
  const { data, error } = await db
    .from("assessment_attempts")
    .select("*")
    .eq("student_profile_id", studentProfileId)
    .order("started_at", { ascending: false });
  return unwrap({ data, error }) || [];
}

export async function listAttemptAnswers(attemptId, client) {
  const db = getClient(client);
  const { data, error } = await db
    .from("attempt_answers")
    .select("*")
    .eq("attempt_id", attemptId);
  return unwrap({ data, error }) || [];
}

export async function upsertTopicPerformance(input, client) {
  const db = getClient(client);
  const { data, error } = await db
    .from("topic_performance")
    .upsert(
      {
        student_profile_id: input.studentProfileId,
        topic_id: input.topicId,
        attempts_count: input.attemptsCount,
        correct_count: input.correctCount,
        total_questions: input.totalQuestions,
        accuracy_pct: input.accuracyPct,
        previous_accuracy_pct: input.previousAccuracyPct ?? null,
        repeated_mistake_count: input.repeatedMistakeCount || 0,
        mastery_status: input.masteryStatus,
        last_assessed_at: new Date().toISOString(),
      },
      { onConflict: "student_profile_id,topic_id" }
    )
    .select("*")
    .single();
  return unwrap({ data, error });
}

export async function deleteLearningRecommendationsByStudent(studentProfileId, client) {
  const db = getClient(client);
  const { error } = await db
    .from("learning_recommendations")
    .delete()
    .eq("student_profile_id", studentProfileId)
    .eq("is_resolved", false);
  if (error) throw mapRepositoryError(error);
}

export async function createLearningRecommendation(input, client) {
  const db = getClient(client);
  const { data, error } = await db
    .from("learning_recommendations")
    .insert({
      student_profile_id: input.studentProfileId,
      topic_id: input.topicId,
      priority_score: input.priorityScore,
      recommendation_type: input.recommendationType,
      rationale_text: input.rationaleText || null,
      is_resolved: false,
    })
    .select("*")
    .single();
  return unwrap({ data, error });
}

export async function createStudyPlan(input, client) {
  const db = getClient(client);
  const { data, error } = await db
    .from("study_plans")
    .insert({
      student_profile_id: input.studentProfileId,
      title: input.title,
      start_date: input.startDate,
      end_date: input.endDate,
      generation_mode: input.generationMode || "rule_based",
      status: "active",
    })
    .select("*")
    .single();
  const plan = unwrap({ data, error });
  if (input.items?.length) {
    const itemRows = input.items.map((item) => ({
      study_plan_id: plan.id,
      subject_offering_id: item.subjectOfferingId,
      topic_id: item.topicId || null,
      priority_rank: item.priorityRank,
      target_minutes: item.targetMinutes,
    }));
    const { data: items, error: itemError } = await db
      .from("study_plan_items")
      .insert(itemRows)
      .select("*");
    if (itemError) throw mapRepositoryError(itemError);
    if (input.tasks?.length) {
      const taskRows = input.tasks.map((task) => ({
        study_plan_id: plan.id,
        study_plan_item_id: task.studyPlanItemId || null,
        topic_id: task.topicId || null,
        title: task.title,
        task_type: task.taskType || "study",
        scheduled_date: task.scheduledDate,
        planned_minutes: task.plannedMinutes,
        status: "pending",
      }));
      const { data: tasks, error: taskError } = await db.from("study_tasks").insert(taskRows).select("*");
      if (taskError) throw mapRepositoryError(taskError);
      plan.tasks = tasks || [];
    }
    plan.items = items || [];
  }
  if (!plan.tasks) plan.tasks = [];
  return plan;
}

export async function updateStudyTaskStatus(input, client) {
  const db = getClient(client);
  const changes = { status: input.status };
  if (input.status === "rescheduled") {
    changes.reschedule_count = (input.rescheduleCount || 0) + 1;
  }
  const { data, error } = await db
    .from("study_tasks")
    .update(changes)
    .eq("id", input.taskId)
    .select("*")
    .single();
  return unwrap({ data, error });
}

export async function createExamSchedule(input, client) {
  const db = getClient(client);
  const { data, error } = await db
    .from("exam_schedules")
    .insert({
      schedule_source: input.scheduleSource || "student_personal",
      institution_id: input.institutionId,
      regulation_id: input.regulationId || null,
      semester_id: input.semesterId || null,
      subject_offering_id: input.subjectOfferingId || null,
      student_profile_id: input.studentProfileId || null,
      exam_title: input.examTitle,
      exam_date: input.examDate,
      exam_type: input.examType || null,
      created_by: input.createdBy || null,
    })
    .select("*")
    .single();
  return unwrap({ data, error });
}

export async function listExamSchedules(filters = {}, client) {
  const db = getClient(client);
  let query = db.from("exam_schedules").select("*").order("exam_date", { ascending: true });
  if (filters.studentProfileId) query = query.eq("student_profile_id", filters.studentProfileId);
  if (filters.scheduleSource) query = query.eq("schedule_source", filters.scheduleSource);
  const { data, error } = await query;
  return unwrap({ data, error }) || [];
}

export async function upsertPlannerPreferences(input, client) {
  const db = getClient(client);
  const { data, error } = await db
    .from("planner_preferences")
    .upsert(
      {
        student_profile_id: input.studentProfileId,
        daily_study_hours_limit: input.dailyStudyHoursLimit,
        preferred_break_minutes: input.preferredBreakMinutes,
        max_sessions_per_day: input.maxSessionsPerDay,
        weekly_target_hours: input.weeklyTargetHours,
        preferred_days_mask: input.preferredDaysMask,
      },
      { onConflict: "student_profile_id" }
    )
    .select("*")
    .single();
  return unwrap({ data, error });
}

export async function findPlannerPreferences(studentProfileId, client) {
  const db = getClient(client);
  const { data, error } = await db
    .from("planner_preferences")
    .select("*")
    .eq("student_profile_id", studentProfileId)
    .maybeSingle();
  return unwrap({ data, error });
}

export async function listProfilesForAdmin(filters = {}, client) {
  const db = getClient(client);
  const limit = Math.min(Math.max(Number(filters.limit) || 200, 1), 500);
  let query = db.from("profiles").select("*").order("created_at", { ascending: false }).limit(limit);
  if (filters.accountStatus) query = query.eq("account_status", filters.accountStatus);
  const { data, error } = await query;
  return unwrap({ data, error }) || [];
}

export async function updateProfileStatus(profileId, accountStatus, client) {
  const db = getClient(client);
  const { data, error } = await db
    .from("profiles")
    .update({ account_status: accountStatus })
    .eq("id", profileId)
    .select("*")
    .single();
  return unwrap({ data, error });
}

export async function listAuditLogs(filters = {}, client) {
  const db = getClient(client);
  let query = db.from("audit_logs").select("*").order("created_at", { ascending: false }).limit(filters.limit || 100);
  if (filters.action) query = query.ilike("action", `%${filters.action}%`);
  const { data, error } = await query;
  return unwrap({ data, error }) || [];
}

export async function listSystemSettings(client) {
  const db = getClient(client);
  const { data, error } = await db.from("system_settings").select("*").order("key");
  return unwrap({ data, error }) || [];
}

export async function upsertSystemSetting(key, value, description, updatedBy, client) {
  const db = getClient(client);
  const { data, error } = await db
    .from("system_settings")
    .upsert({ key, value, description: description || null, updated_by: updatedBy || null })
    .select("*")
    .single();
  return unwrap({ data, error });
}

export async function writeAuditLog(entry, client) {
  const db = getClient(client);
  const { error } = await db.from("audit_logs").insert({
    actor_profile_id: entry.actorProfileId || null,
    actor_role: entry.actorRole || "admin",
    action: entry.action,
    target_table: entry.targetTable || null,
    target_id: entry.targetId || null,
    metadata: entry.metadata || {},
  });
  if (error) throw mapRepositoryError(error);
}

export async function logResourceAccess(input, client) {
  const db = getClient(client);
  const { error } = await db.from("resource_access_logs").insert({
    profile_id: input.profileId,
    resource_id: input.resourceId,
    action_type: input.actionType || "view",
  });
  if (error) throw mapRepositoryError(error);
}

export async function updateAnswerStatus(input, client) {
  const db = getClient(client);
  const changes = {
    publication_status: input.status,
    reviewed_by: input.reviewerId || null,
  };
  const { data, error } = await db
    .from("answers")
    .update(changes)
    .eq("id", input.answerId)
    .select("*")
    .single();
  return unwrap({ data, error });
}


export async function createStudySession(input, client) {
  const db = getClient(client);
  const { data, error } = await db
    .from("study_sessions")
    .insert({
      student_profile_id: input.studentProfileId,
      study_task_id: input.studyTaskId || null,
      topic_id: input.topicId || null,
      started_at: input.startedAt || new Date().toISOString(),
      ended_at: input.endedAt || null,
      actual_minutes: input.actualMinutes ?? null,
      notes: input.notes || null,
    })
    .select("*")
    .single();
  return unwrap({ data, error });
}

export async function listAnswersByQuestion(questionId, client) {
  const db = getClient(client);
  const { data, error } = await db
    .from("answers")
    .select("*")
    .eq("question_id", questionId)
    .order("created_at", { ascending: true });
  return unwrap({ data, error }) || [];
}
