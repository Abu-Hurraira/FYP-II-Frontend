import React, { Suspense, lazy, useContext } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AuthContext } from "./context/AuthContext.jsx";
import LoadingScreen from "./screens/common/LoadingScreen.jsx";

/* Eager: auth shell + layouts (needed on every role navigation) */
import LoginScreen from "./screens/auth/LoginScreen.jsx";
import TeacherLayout from "./layouts/TeacherLayout.jsx";
import AdminLayout from "./layouts/AdminLayout.jsx";
import HodLayout from "./layouts/HodLayout.jsx";
import GraderLayout from "./layouts/GraderLayout.jsx";
import StudentLayout from "./layouts/StudentLayout.jsx";
import DirectorLayout from "./layouts/DirectorLayout.jsx";
import { getHodWorkMode } from "./components/WorkModeToggle.jsx";
import {
  teacherExtraRoutes,
  adminExtraRoutes,
  hodExtraRoutes,
  directorExtraRoutes,
  graderExtraRoutes,
  studentExtraRoutes,
} from "./extraRoutes.jsx";

/* Lazy: screens load only when the route is visited */
/* ----- TEACHER screens ----- */
const TeacherHomeScreen = lazy(() => import("./screens/teacher/TeacherHomeScreen.jsx"));
const TeacherCourseMenuScreen = lazy(() => import("./screens/teacher/TeacherCourseMenuScreen.jsx"));
// QUESTION-POOL (switched off). TO SWITCH ON: remove the // from the next line.
// const TeacherQuestionPoolScreen = lazy(() => import("./screens/teacher/TeacherQuestionPoolScreen.jsx"));
const TeacherCloDetailsScreen = lazy(() => import("./screens/teacher/TeacherCloDetailsScreen.jsx"));
const TeacherClosScreen = lazy(() => import("./screens/teacher/TeacherClosScreen.jsx"));
const TeacherAssessmentScreen = lazy(() => import("./screens/teacher/TeacherAssessmentScreen.jsx"));
const TeacherAssignmentsScreen = lazy(() => import("./screens/teacher/TeacherAssignmentsScreen.jsx"));
const TeacherAssessmentMarksScreen = lazy(() => import("./screens/teacher/TeacherAssessmentMarksScreen.jsx"));
const TeacherCloResultsScreen = lazy(() => import("./screens/teacher/TeacherCloResultsScreen.jsx"));
const TeacherCourseResultsScreen = lazy(() => import("./screens/teacher/TeacherCourseResultsScreen.jsx"));
const TeacherComponentMarksScreen = lazy(() => import("./screens/teacher/TeacherComponentMarksScreen.jsx"));
const WeeklyContentScreen = lazy(() => import("./screens/teacher/WeeklyContentScreen.jsx"));
const TeacherPlaceholderScreen = lazy(() => import("./screens/teacher/TeacherPlaceholderScreen.jsx"));
const TeacherSubmitFoldersScreen = lazy(() => import("./screens/teacher/TeacherSubmitFoldersScreen.jsx"));
const TeacherFailStudentsScreen = lazy(() => import("./screens/teacher/TeacherFailStudentsScreen.jsx"));
const TeacherCourseFolderScreen = lazy(() => import("./screens/teacher/TeacherCourseFolderScreen.jsx"));
const TeacherFolderUploadScreen = lazy(() => import("./screens/teacher/TeacherFolderUploadScreen.jsx"));
const TeacherSynchronizationScreen = lazy(() => import("./screens/teacher/TeacherSynchronizationScreen.jsx"));
const TeacherProfileScreen = lazy(() => import("./screens/teacher/TeacherProfileScreen.jsx"));
const TeacherNotificationsScreen = lazy(() => import("./screens/teacher/TeacherNotificationsScreen.jsx"));
const TeacherAttendanceScreen = lazy(() => import("./screens/teacher/TeacherAttendanceScreen.jsx"));
const TeacherGraderTasksScreen = lazy(() => import("./screens/teacher/TeacherGraderTasksScreen.jsx"));
const TeacherFcarReportScreen = lazy(() => import("./screens/teacher/TeacherFcarReportScreen.jsx"));
const TeacherMappingsScreen = lazy(() => import("./screens/teacher/TeacherMappingsScreen.jsx"));
const TeacherTasksScreen = lazy(() => import("./screens/teacher/TeacherTasksScreen.jsx"));
const TeacherPaperQuestionsScreen = lazy(() => import("./screens/teacher/TeacherPaperQuestionsScreen.jsx"));
const RedirectToCourseMappings = lazy(() => import("./screens/teacher/RedirectToCourseMappings.jsx"));

/* ----- COMMON screen (Admin, HOD, Director and Grader profile) ----- */
const ProfileScreen = lazy(() => import("./screens/common/ProfileScreen.jsx"));

/* ----- ADMIN screens ----- */
const AdminDashboardScreen = lazy(() => import("./screens/admin/AdminDashboardScreen.jsx"));
const FacultyScreen = lazy(() => import("./screens/admin/FacultyScreen.jsx"));
const StudentEnrollmentScreen = lazy(() => import("./screens/admin/StudentEnrollmentScreen.jsx"));
const PlaceholderScreen = lazy(() => import("./screens/admin/PlaceholderScreen.jsx"));

const SectionAdminStudentsScreen = lazy(() => import("./screens/admin/SectionAdminStudentsScreen.jsx"));
const SectionAdminSectionsScreen = lazy(() => import("./screens/admin/SectionAdminSectionsScreen.jsx"));
const SectionAdminProgramsScreen = lazy(() => import("./screens/admin/SectionAdminProgramsScreen.jsx"));
const SectionAdminProgramSessionsScreen = lazy(() => import("./screens/admin/SectionAdminProgramSessionsScreen.jsx"));
const GraderAllocationsScreen = lazy(() => import("./screens/admin/GraderAllocationsScreen.jsx"));

/* ----- HOD screens ----- */
const HodWelcomeScreen = lazy(() => import("./screens/hod/HodWelcomeScreen.jsx"));
const HodPaperQuestionsScreen = lazy(() => import("./screens/hod/HodPaperQuestionsScreen.jsx"));
const HodProgramsScreen = lazy(() => import("./screens/hod/HodProgramsScreen.jsx"));
const HodProgramMenuScreen = lazy(() => import("./screens/hod/HodProgramMenuScreen.jsx"));
const HodPLOsScreen = lazy(() => import("./screens/hod/PLOsScreen.jsx"));
const HodPEOsScreen = lazy(() => import("./screens/hod/PEOsScreen.jsx"));
const HodGradersScreen = lazy(() => import("./screens/hod/HodGradersScreen.jsx"));
const HodSessionsScreen = lazy(() => import("./screens/hod/HodSessionsScreen.jsx"));
const HodSessionDetailsScreen = lazy(() => import("./screens/hod/HodSessionDetailsScreen.jsx"));
const HodSectionStudentsScreen = lazy(() => import("./screens/hod/HodSectionStudentsScreen.jsx"));
const HodOfferedCoursesScreen = lazy(() => import("./screens/hod/HodOfferedCoursesScreen.jsx"));
const HodMappingMenuScreen = lazy(() => import("./screens/hod/HodMappingMenuScreen.jsx"));
const HodPeoPloMappingScreen = lazy(() => import("./screens/hod/HodPeoPloMappingScreen.jsx"));
const HodPloCourseMappingScreen = lazy(() => import("./screens/hod/HodPloCourseMappingScreen.jsx"));
const HodProgramCoursesScreen = lazy(() => import("./screens/hod/HodProgramCoursesScreen.jsx"));
const HodCourseProgressScreen = lazy(() => import("./screens/hod/HodCourseProgressScreen.jsx"));
const HodWeeklyStatusScreen = lazy(() => import("./screens/hod/HodWeeklyStatusScreen.jsx"));
const HodSubmittedFoldersScreen = lazy(() => import("./screens/hod/HodSubmittedFoldersScreen.jsx"));
const HodTeacherRequestsScreen = lazy(() => import("./screens/hod/HodTeacherRequestsScreen.jsx"));
const HodCloApprovalsScreen = lazy(() => import("./screens/hod/HodCloApprovalsScreen.jsx"));
const HodNotificationsScreen = lazy(() => import("./screens/hod/HodNotificationsScreen.jsx"));
const HodAllocationScreen = lazy(() => import("./screens/hod/HodAllocationScreen.jsx"));
const HodPloResultsScreen = lazy(() => import("./screens/hod/HodPloResultsScreen.jsx"));
const HodSubmittedFolderDetailScreen = lazy(() => import("./screens/hod/HodSubmittedFolderDetailScreen.jsx"));
const HodSubmittedFolderFilesScreen = lazy(() => import("./screens/hod/HodSubmittedFolderFilesScreen.jsx"));
/* ----- GRADER screens ----- */
const GraderHomeScreen = lazy(() => import("./screens/grader/GraderHomeScreen.jsx"));
const GraderCourseMenuScreen = lazy(() => import("./screens/grader/GraderCourseMenuScreen.jsx"));
const GraderExamSamplesScreen = lazy(() => import("./screens/grader/GraderExamSamplesScreen.jsx"));
const GraderExamMarksScreen = lazy(() => import("./screens/grader/GraderExamMarksScreen.jsx"));
/* ----- STUDENT screens ----- */
const StudentHomeScreen = lazy(() => import("./screens/student/StudentHomeScreen.jsx"));
const StudentCourseScreen = lazy(() => import("./screens/student/StudentCourseScreen.jsx"));
const StudentPloResultsScreen = lazy(() => import("./screens/student/StudentPloResultsScreen.jsx"));
const StudentProfileScreen = lazy(() => import("./screens/student/StudentProfileScreen.jsx"));
/* ----- MIXED: Admin, Student and common screens ----- */
// Audit log (Admin) and transcript / GPA (Student, Admin, HOD, Director).
const AdminAuditLogScreen = lazy(() => import("./screens/admin/AdminAuditLogScreen.jsx"));
const StudentTranscriptScreen = lazy(() => import("./screens/student/StudentTranscriptScreen.jsx"));
const TranscriptLookupScreen = lazy(() => import("./screens/common/TranscriptLookupScreen.jsx"));
/* ----- DIRECTOR screens ----- */
const DirectorHomeScreen = lazy(() => import("./screens/director/DirectorHomeScreen.jsx"));
const DirectorCoursesScreen = lazy(() => import("./screens/director/DirectorCoursesScreen.jsx"));
const DirectorTeachersScreen = lazy(() => import("./screens/director/DirectorTeachersScreen.jsx"));
const DirectorPloResultsScreen = lazy(() => import("./screens/director/DirectorPloResultsScreen.jsx"));
const DirectorAnnouncementsScreen = lazy(() => import("./screens/director/DirectorAnnouncementsScreen.jsx"));
/* ----- MIXED: HOD, Teacher, Director and shared quality screens ----- */
// Optional quality modules (folder reviews, attendance rule, PLO targets, CLO trend, exam coverage, Director pages).
const HodQualitySettingsScreen = lazy(() => import("./screens/hod/HodQualitySettingsScreen.jsx"));
const HodCloTrendScreen = lazy(() => import("./screens/hod/HodCloTrendScreen.jsx"));
const ExamCoverageScreen = lazy(() => import("./screens/quality/ExamCoverageScreen.jsx"));
const TeacherExamCoverageScreen = lazy(() => import("./screens/teacher/TeacherExamCoverageScreen.jsx"));
const DirectorFolderDashboardScreen = lazy(() => import("./screens/director/DirectorFolderDashboardScreen.jsx"));
const DirectorFeedbackScreen = lazy(() => import("./screens/director/DirectorFeedbackScreen.jsx"));
const DirectorProgramDetailsScreen = lazy(() => import("./screens/director/DirectorProgramDetailsScreen.jsx"));
const DirectorCloTrendScreen = lazy(() => import("./screens/director/DirectorCloTrendScreen.jsx"));
const DirectorNotificationsScreen = lazy(() => import("./screens/director/DirectorNotificationsScreen.jsx"));

/* DUMMY (learning example) */
const DummyScreen = lazy(() => import("./screens/dummy/DummyScreen.jsx"));

/** Works out the user's role name (Admin, HOD, Teacher, Grader, Student) from the user object. */
export const normalizeRole = (user) => {
  const rawRoleId =
    user?.roleId ||
    user?.RoleId ||
    user?.roleID ||
    user?.RoleID ||
    user?.role_id ||
    user?.role?.roleId ||
    user?.role?.RoleId ||
    null;

  const roleId = rawRoleId != null && rawRoleId !== "" ? Number(rawRoleId) : null;
  if (Number.isFinite(roleId)) {
    if (roleId === 1) return "admin";
    if (roleId === 2) return "sectionadmin";
    if (roleId === 3) return "teacher";
    if (roleId === 4) return "hod";
    if (roleId === 5) return "grader";
  }

  const rawRole =
    user?.roleName ||
    user?.RoleName ||
    user?.role ||
    user?.Role ||
    user?.role_name ||
    user?.role?.roleName ||
    user?.role?.name ||
    "";

  const normalized = String(rawRole).replace(/[\s_-]/g, "").toLowerCase();
  if (normalized.includes("director")) return "director";
  if (normalized.includes("section")) return "sectionadmin";
  if (normalized.includes("admin")) return "admin";
  if (normalized.includes("faculty")) return "faculty";
  if (normalized.includes("teacher")) return "teacher";
  if (normalized.includes("hod")) return "hod";
  if (normalized.includes("grader")) return "grader";
  if (normalized.includes("student")) return "student";
  return normalized;
};

/** Sends the user from "/" to their role's home page (or to login). */
function RoleHomeRedirect() {
  const { user, isLoading } = useContext(AuthContext);
  if (isLoading) return <LoadingScreen />;
  if (!user) return <Navigate to="/login" replace />;
  const role = normalizeRole(user);
  if (role === "admin" || role === "sectionadmin") return <Navigate to="/admin" replace />;
  // HOD also teaches: open the mode they last chose (HOD by default).
  if (role === "hod")
    return <Navigate to={getHodWorkMode(user) === "teacher" ? "/teacher" : "/hod"} replace />;
  if (role === "teacher" || role === "faculty")
    return <Navigate to="/teacher" replace />;
  if (role === "grader") return <Navigate to="/grader" replace />;
  if (role === "director") return <Navigate to="/director" replace />;
  if (role === "student") return <Navigate to="/student" replace />;
  return <Navigate to="/login" replace />;
}

/** Protects a page: login required, and optionally only for certain roles. */
function RequireAuth({ children, roles }) {
  const { user, isLoading } = useContext(AuthContext);
  const location = useLocation();

  if (isLoading) return <LoadingScreen />;
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;

  const role = normalizeRole(user);
  if (roles && !roles.includes(role)) {
    return <Navigate to="/" replace />;
  }

  return children;
}

/** Shows a loading screen while a lazily loaded page is downloading. */
function LazyPage({ children }) {
  return <Suspense fallback={<LoadingScreen />}>{children}</Suspense>;
}

/** All routes (pages) of the app and which roles can open them. */
const App = () => {
  return (
    <Routes>
      {/* ========== COMMON ROUTES: login, home redirect and dummy example (no role check) ========== */}
      <Route path="/login" element={<LoginScreen />} />
      <Route path="/" element={<RoleHomeRedirect />} />
      <Route path="/dummy" element={<LazyPage><DummyScreen /></LazyPage>} />

      {/* ========== TEACHER MODULE: addresses start with /teacher (Teacher, Faculty, and HOD in teacher mode) ========== */}
      <Route
        path="/teacher"
        element={
          <RequireAuth roles={["teacher", "faculty", "hod"]}>
            <TeacherLayout />
          </RequireAuth>
        }
      >
        <Route index element={<LazyPage><TeacherHomeScreen /></LazyPage>} />
        <Route path="profile" element={<LazyPage><TeacherProfileScreen /></LazyPage>} />
        <Route path="notifications" element={<LazyPage><TeacherNotificationsScreen /></LazyPage>} />
        <Route path="submit-folders" element={<LazyPage><TeacherSubmitFoldersScreen /></LazyPage>} />
        <Route path="attendance" element={<LazyPage><TeacherAttendanceScreen /></LazyPage>} />
        <Route path="graders" element={<LazyPage><TeacherGraderTasksScreen /></LazyPage>} />
        <Route path="fail-students" element={<LazyPage><TeacherFailStudentsScreen /></LazyPage>} />
        <Route path="tasks" element={<LazyPage><TeacherTasksScreen /></LazyPage>} />
        <Route path="paper-questions" element={<LazyPage><TeacherPaperQuestionsScreen /></LazyPage>} />
        <Route path="course/:offeredCourseId/menu" element={<LazyPage><TeacherCourseMenuScreen /></LazyPage>} />
        <Route path="course/:offeredCourseId/clos/details" element={<LazyPage><TeacherCloDetailsScreen /></LazyPage>} />
        <Route path="course/:offeredCourseId/weekly-content" element={<LazyPage><WeeklyContentScreen /></LazyPage>} />
        <Route path="course/:offeredCourseId/clos" element={<LazyPage><TeacherClosScreen /></LazyPage>} />
        <Route path="course/:offeredCourseId/assessment" element={<LazyPage><TeacherAssessmentScreen /></LazyPage>} />
        <Route path="course/:offeredCourseId/assignments" element={<LazyPage><TeacherAssignmentsScreen key="assignments" /></LazyPage>} />
        <Route path="course/:offeredCourseId/quizzes" element={<LazyPage><TeacherAssignmentsScreen key="quizzes" variant="Quiz" /></LazyPage>} />
        <Route path="course/:offeredCourseId/mid-exams" element={<LazyPage><TeacherAssignmentsScreen key="mid-exams" variant="Mid" /></LazyPage>} />
        <Route path="course/:offeredCourseId/final-exams" element={<LazyPage><TeacherAssignmentsScreen key="final-exams" variant="Final" /></LazyPage>} />
        {/* QUESTION-POOL (switched off). TO SWITCH ON: remove {/* and the closing mark around the next line. */}
        {/* <Route path="course/:offeredCourseId/question-pool" element={<LazyPage><TeacherQuestionPoolScreen /></LazyPage>} /> */}
        <Route path="course/:offeredCourseId/assessments/:assessmentId/marks" element={<LazyPage><TeacherAssessmentMarksScreen /></LazyPage>} />
        <Route path="course/:offeredCourseId/results" element={<LazyPage><TeacherCloResultsScreen /></LazyPage>} />
        <Route path="course/:offeredCourseId/course-result" element={<LazyPage><TeacherCourseResultsScreen /></LazyPage>} />
        <Route path="course/:offeredCourseId/mappings" element={<LazyPage><TeacherMappingsScreen /></LazyPage>} />
        <Route path="course/:offeredCourseId/homework-marks" element={<LazyPage><RedirectToCourseMappings section="homework" /></LazyPage>} />
        <Route path="course/:offeredCourseId/lab-marks" element={<LazyPage><RedirectToCourseMappings section="lab" /></LazyPage>} />
        <Route path="course/:offeredCourseId/component-marks" element={<LazyPage><TeacherComponentMarksScreen /></LazyPage>} />
        <Route path="course/:offeredCourseId/clo-plo" element={<LazyPage><RedirectToCourseMappings section="clo-plo" /></LazyPage>} />
        <Route path="course/:offeredCourseId/fcar-report" element={<LazyPage><TeacherFcarReportScreen /></LazyPage>} />
        <Route path="course/:offeredCourseId/exam-coverage" element={<LazyPage><TeacherExamCoverageScreen /></LazyPage>} />
        <Route path="exam-coverage/:assessmentId" element={<LazyPage><ExamCoverageScreen /></LazyPage>} />
        <Route path="course/:offeredCourseId/folder" element={<LazyPage><TeacherCourseFolderScreen /></LazyPage>} />
        <Route path="course/:offeredCourseId/sync" element={<LazyPage><TeacherSynchronizationScreen /></LazyPage>} />
        <Route path="folder-upload" element={<LazyPage><TeacherFolderUploadScreen /></LazyPage>} />
        <Route path="placeholder" element={<LazyPage><TeacherPlaceholderScreen /></LazyPage>} />
        {/* Pages added with the + button on a screen (see extraRoutes.jsx) */}
        {teacherExtraRoutes}
      </Route>

      {/* ========== ADMIN MODULE: addresses start with /admin (Admin and Section Admin) ========== */}
      <Route
        path="/admin"
        element={
          <RequireAuth roles={["admin", "sectionadmin"]}>
            <AdminLayout />
          </RequireAuth>
        }
      >
        <Route index element={<LazyPage><AdminDashboardScreen /></LazyPage>} />
        <Route path="faculty" element={<LazyPage><FacultyScreen /></LazyPage>} />
        <Route path="programs" element={<LazyPage><SectionAdminProgramsScreen /></LazyPage>} />
        <Route path="program/:programId/sessions" element={<LazyPage><SectionAdminProgramSessionsScreen /></LazyPage>} />
        <Route path="session/:sessionId/sections" element={<LazyPage><SectionAdminSectionsScreen /></LazyPage>} />
        <Route path="students" element={<LazyPage><SectionAdminStudentsScreen /></LazyPage>} />
        <Route path="enrollment" element={<LazyPage><StudentEnrollmentScreen /></LazyPage>} />
        <Route path="grader-allocations" element={<LazyPage><GraderAllocationsScreen /></LazyPage>} />
        <Route path="profile" element={<LazyPage><ProfileScreen /></LazyPage>} />
        <Route path="audit" element={<LazyPage><AdminAuditLogScreen /></LazyPage>} />
        <Route path="transcripts" element={<LazyPage><TranscriptLookupScreen /></LazyPage>} />
        {/* Pages added with the + button on a screen (see extraRoutes.jsx) */}
        {adminExtraRoutes}
      </Route>

      {/* ========== OLD SECTION ADMIN ADDRESS: sends the user to /admin/programs ========== */}
      <Route
        path="/section-admin/*"
        element={<Navigate to="/admin/programs" replace />}
      />

      {/* ========== HOD MODULE: addresses start with /hod (HOD only) ========== */}
      <Route
        path="/hod"
        element={
          <RequireAuth roles={["hod"]}>
            <HodLayout />
          </RequireAuth>
        }
      >
        <Route index element={<LazyPage><HodWelcomeScreen /></LazyPage>} />
        <Route path="offered-course/:offeredCourseId/progress" element={<LazyPage><HodCourseProgressScreen /></LazyPage>} />
        <Route path="offered-course/:offeredCourseId/weekly" element={<LazyPage><HodWeeklyStatusScreen /></LazyPage>} />
        <Route path="offered-course/:offeredCourseId/compare" element={<LazyPage><TeacherSynchronizationScreen /></LazyPage>} />
        <Route path="courses" element={<Navigate to="/hod/programs" replace />} />
        <Route path="programs" element={<LazyPage><HodProgramsScreen /></LazyPage>} />
        <Route path="program/:programId/menu" element={<LazyPage><HodProgramMenuScreen /></LazyPage>} />
        <Route path="program/:programId/courses" element={<LazyPage><HodProgramCoursesScreen /></LazyPage>} />
        <Route path="program/:programId/sessions" element={<LazyPage><HodSessionsScreen /></LazyPage>} />
        <Route path="program/:programId/session/:sessionId" element={<LazyPage><HodSessionDetailsScreen /></LazyPage>} />
        <Route path="program/:programId/session/:sessionId/section/:sectionId/students" element={<LazyPage><HodSectionStudentsScreen /></LazyPage>} />
        <Route path="program/:programId/session/:sessionId/offered-courses" element={<LazyPage><HodOfferedCoursesScreen /></LazyPage>} />
        <Route path="program/:programId/plos" element={<LazyPage><HodPLOsScreen /></LazyPage>} />
        <Route path="program/:programId/peos" element={<LazyPage><HodPEOsScreen /></LazyPage>} />
        <Route path="program/:programId/mapping" element={<LazyPage><HodMappingMenuScreen /></LazyPage>} />
        <Route path="program/:programId/mapping/peo-plo" element={<LazyPage><HodPeoPloMappingScreen /></LazyPage>} />
        <Route path="program/:programId/mapping/plo-course" element={<LazyPage><HodPloCourseMappingScreen /></LazyPage>} />
        <Route path="graders" element={<LazyPage><HodGradersScreen /></LazyPage>} />
        <Route path="allocation" element={<LazyPage><HodAllocationScreen /></LazyPage>} />
        <Route path="paper-questions" element={<LazyPage><HodPaperQuestionsScreen /></LazyPage>} />
        <Route path="exam-coverage/:assessmentId" element={<LazyPage><ExamCoverageScreen /></LazyPage>} />
        <Route path="clo-trend" element={<LazyPage><HodCloTrendScreen /></LazyPage>} />
        <Route path="program/:programId/quality" element={<LazyPage><HodQualitySettingsScreen /></LazyPage>} />
        <Route path="plo-results" element={<LazyPage><HodPloResultsScreen /></LazyPage>} />
        <Route path="transcripts" element={<LazyPage><TranscriptLookupScreen /></LazyPage>} />
        <Route path="submitted-folders" element={<LazyPage><HodSubmittedFoldersScreen /></LazyPage>} />
        <Route path="teacher-requests" element={<LazyPage><HodTeacherRequestsScreen /></LazyPage>} />
        <Route path="clo-approvals" element={<LazyPage><HodCloApprovalsScreen /></LazyPage>} />
        <Route path="notifications" element={<LazyPage><HodNotificationsScreen /></LazyPage>} />
        <Route path="submitted-folders/:offeredCourseId" element={<LazyPage><HodSubmittedFolderDetailScreen /></LazyPage>} />
        <Route path="submitted-folders/:offeredCourseId/folder/:directoryId" element={<LazyPage><HodSubmittedFolderFilesScreen /></LazyPage>} />
        <Route path="profile" element={<LazyPage><ProfileScreen /></LazyPage>} />
        {/* Pages added with the + button on a screen (see extraRoutes.jsx) */}
        {hodExtraRoutes}
      </Route>

      {/* ========== DIRECTOR MODULE: addresses start with /director (Director only) ========== */}
      <Route
        path="/director"
        element={
          <RequireAuth roles={["director"]}>
            <DirectorLayout />
          </RequireAuth>
        }
      >
        <Route index element={<LazyPage><DirectorHomeScreen /></LazyPage>} />
        <Route path="courses" element={<LazyPage><DirectorCoursesScreen /></LazyPage>} />
        <Route path="teachers" element={<LazyPage><DirectorTeachersScreen /></LazyPage>} />
        <Route path="plo-results" element={<LazyPage><DirectorPloResultsScreen /></LazyPage>} />
        <Route path="transcripts" element={<LazyPage><TranscriptLookupScreen /></LazyPage>} />
        {/* The old "Folders" page is merged into the Folder Dashboard. */}
        <Route path="folders" element={<Navigate to="/director/folder-dashboard" replace />} />
        {/* The HOD folder pages are reused here. They only read data. */}
        <Route path="folders/:offeredCourseId" element={<LazyPage><HodSubmittedFolderDetailScreen /></LazyPage>} />
        <Route path="folders/:offeredCourseId/folder/:directoryId" element={<LazyPage><HodSubmittedFolderFilesScreen /></LazyPage>} />
        <Route path="announcements" element={<LazyPage><DirectorAnnouncementsScreen /></LazyPage>} />
        <Route path="folder-dashboard" element={<LazyPage><DirectorFolderDashboardScreen /></LazyPage>} />
        <Route path="teacher-feedback" element={<LazyPage><DirectorFeedbackScreen /></LazyPage>} />
        <Route path="program-details" element={<LazyPage><DirectorProgramDetailsScreen /></LazyPage>} />
        <Route path="clo-trend" element={<LazyPage><DirectorCloTrendScreen /></LazyPage>} />
        <Route path="exam-coverage/:assessmentId" element={<LazyPage><ExamCoverageScreen /></LazyPage>} />
        <Route path="offered-course/:offeredCourseId/progress" element={<LazyPage><HodCourseProgressScreen /></LazyPage>} />
        <Route path="offered-course/:offeredCourseId/weekly" element={<LazyPage><HodWeeklyStatusScreen /></LazyPage>} />
        <Route path="notifications" element={<LazyPage><DirectorNotificationsScreen /></LazyPage>} />
        <Route path="profile" element={<LazyPage><ProfileScreen /></LazyPage>} />
        {/* Pages added with the + button on a screen (see extraRoutes.jsx) */}
        {directorExtraRoutes}
      </Route>

      {/* ========== GRADER MODULE: addresses start with /grader (Grader only) ========== */}
      <Route
        path="/grader"
        element={
          <RequireAuth roles={["grader"]}>
            <GraderLayout />
          </RequireAuth>
        }
      >
        <Route index element={<LazyPage><GraderHomeScreen /></LazyPage>} />
        <Route path="profile" element={<LazyPage><ProfileScreen /></LazyPage>} />
        <Route path="attendance" element={<LazyPage><TeacherAttendanceScreen /></LazyPage>} />
        <Route path="course/:offeredCourseId/menu" element={<LazyPage><GraderCourseMenuScreen /></LazyPage>} />
        <Route path="course/:offeredCourseId/exam-samples" element={<LazyPage><GraderExamSamplesScreen key="grader-exam-samples" /></LazyPage>} />
        <Route path="course/:offeredCourseId/exam-solution" element={<LazyPage><GraderExamSamplesScreen key="grader-exam-solution" mode="solution" /></LazyPage>} />
        <Route path="course/:offeredCourseId/exam-marks" element={<LazyPage><GraderExamMarksScreen /></LazyPage>} />
        <Route path="course/:offeredCourseId/assignments" element={<LazyPage><TeacherAssignmentsScreen key="grader-assignments" /></LazyPage>} />
        <Route path="course/:offeredCourseId/quizzes" element={<LazyPage><TeacherAssignmentsScreen key="grader-quizzes" variant="Quiz" /></LazyPage>} />
        <Route path="course/:offeredCourseId/mid-exams" element={<LazyPage><TeacherAssignmentsScreen key="grader-mid" variant="Mid" /></LazyPage>} />
        <Route path="course/:offeredCourseId/final-exams" element={<LazyPage><TeacherAssignmentsScreen key="grader-final" variant="Final" /></LazyPage>} />
        <Route path="course/:offeredCourseId/component-marks" element={<LazyPage><TeacherComponentMarksScreen /></LazyPage>} />
        <Route path="course/:offeredCourseId/assessments/:assessmentId/marks" element={<LazyPage><TeacherAssessmentMarksScreen /></LazyPage>} />
        {/* Pages added with the + button on a screen (see extraRoutes.jsx) */}
        {graderExtraRoutes}
      </Route>

      {/* ========== STUDENT MODULE: addresses start with /student (Student only) ========== */}
      <Route
        path="/student"
        element={
          <RequireAuth roles={["student"]}>
            <StudentLayout />
          </RequireAuth>
        }
      >
        <Route index element={<LazyPage><StudentHomeScreen /></LazyPage>} />
        <Route path="course/:offeredCourseId" element={<LazyPage><StudentCourseScreen /></LazyPage>} />
        <Route path="course/:offeredCourseId/:section" element={<LazyPage><StudentCourseScreen /></LazyPage>} />
        <Route path="course/:offeredCourseId/:section/:assessmentId" element={<LazyPage><StudentCourseScreen /></LazyPage>} />
        <Route path="plo-results" element={<LazyPage><StudentPloResultsScreen /></LazyPage>} />
        <Route path="transcript" element={<LazyPage><StudentTranscriptScreen /></LazyPage>} />
        <Route path="profile" element={<LazyPage><StudentProfileScreen /></LazyPage>} />
        {/* Pages added with the + button on a screen (see extraRoutes.jsx) */}
        {studentExtraRoutes}
      </Route>

      {/* ========== UNKNOWN ADDRESS: any other address goes back to the home page ========== */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default App;
