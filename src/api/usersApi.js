/** API calls for user accounts (faculty, HOD, graders ...): list, by role, create, update, delete, import. */
import request from "./apiClient";
import { appendFormFile } from "../utils/appendFormFile";
import { GRADER_ROLE_ID } from "../utils/constants";

/** True when the user has the Grader role. */
function isGraderUser(user) {
  const roleId = Number(user?.roleId ?? user?.RoleId);
  const roleName = String(user?.roleName ?? user?.RoleName ?? "").toLowerCase();
  return roleId === GRADER_ROLE_ID || roleName.includes("grader");
}

/** Get users (GET /Users). */
export const getUsers = async () => {
  return await request("/Users");
};

/** Get faculty (GET /Users/faculty). */
export const getFaculty = async (includeDirectors = false) => {
  return await request(`/Users/faculty${includeDirectors ? "?includeDirectors=true" : ""}`);
};

/** Get users by role (GET /Users/by-role/{roleName}). */
export const getUsersByRole = async (roleName) => {
  return await request(`/Users/by-role/${roleName}`);
};

/** Gets all grader accounts (by role, falling back to filtering the full user list). */
export const getGraderUsers = async () => {
  try {
    const byRole = await getUsersByRole("Grader");
    if (Array.isArray(byRole) && byRole.length > 0) return byRole;
  } catch {
    // Fall back to full user list when by-role endpoint misses rows.
  }

  const all = await getUsers();
  return (all || []).filter(isGraderUser);
};

/** Get users dropdown by role (GET /Users/dropdown/by-role/{roleName}). */
export const getUsersDropdownByRole = async (roleName) => {
  return await request(`/Users/dropdown/by-role/${roleName}`);
};

/** Create user (POST /Users). */
export const createUser = async (user) => {
  return await request("/Users", {
    method: "POST",
    body: JSON.stringify(user),
  });
};

/** Get user by id (GET /Users/{userId}). */
export const getUserById = async (userId) => {
  return await request(`/Users/${userId}`);
};

/** Update user (PUT /Users/{userId}). */
export const updateUser = async (userId, user) => {
  return await request(`/Users/${userId}`, {
    method: "PUT",
    body: JSON.stringify(user),
  });
};

/** Update the logged-in user's name and email in the Users table (role preserved). */
export const updateProfile = async (userId, { fullName, email, roleId, rank, aridNo }) => {
  const payload = {
    fullName: fullName.trim(),
    email: email.trim(),
    roleId: Number(roleId),
    rank: rank ?? null,
    aridNo: aridNo ?? null,
  };
  await updateUser(userId, payload);
  return await getUserById(userId);
};

/** Delete user (DELETE /Users/{userId}). */
export const deleteUser = async (userId) => {
  return await request(`/Users/${userId}`, {
    method: "DELETE",
  });
};

/** Import faculty from excel (POST /Users/import-faculty). */
export const importFacultyFromExcel = async (file) => {
  const formData = new FormData();
  appendFormFile(formData, "file", file, "faculty.xlsx");

  return await request("/Users/import-faculty", {
    method: "POST",
    body: formData,
    timeoutMs: 120000,
  });
};
