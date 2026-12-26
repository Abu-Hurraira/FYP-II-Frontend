// API for Topic -> CLO mapping (ticks only). Shown as the "Topic-CLO map" tab of the CLO-Task screen.
// "Upload for HOD" uses submitContentForReview(...) from teacherApi.js with contentTypeCode "TopicCloMapping".
import request from "./apiClient";

/**
 * Topic x CLO matrix of a section (GET /TopicCloMapping/offered-course/{id}).
 * Returns { programCourseId, status, canEdit, canSubmit, hodFeedback, blockedReason, clos: [...],
 * topics: [{ topicId, parentTopicId, level, weekNo, topicTitle, displayTitle, mappedCloIds }] }.
 */
export const getTopicCloMatrix = (offeredCourseId, teacherUserId) =>
  request(`/TopicCloMapping/offered-course/${offeredCourseId}?teacherUserId=${teacherUserId || ""}`);

/**
 * Saves the ticks of the topics sent (PUT /TopicCloMapping/offered-course/{id}).
 * payload = { teacherUserId, topics: [{ topicId, cloIds: [..] }] }. Returns { message, added, removed, matrix }.
 */
export const saveTopicCloMatrix = (offeredCourseId, payload) =>
  request(`/TopicCloMapping/offered-course/${offeredCourseId}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
