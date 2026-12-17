/** API call for logging in. */
import request from "./apiClient";

/** Login user (POST /Auth/login). */
export const loginUser = async (email, password) => {
  return await request("/Auth/login", {
    method: "POST",
    skipAuth: true,
    body: JSON.stringify({
      email,
      password,
    }),
  });
};

/** Switch to the linked account of the same person (student <-> grader). role: "Grader" | "Student". */
export const switchUserRole = async (role) => {
  return await request("/Auth/switch-role", {
    method: "POST",
    body: JSON.stringify({ role }),
  });
};

// export const registerUser = async (email, password) => {//
