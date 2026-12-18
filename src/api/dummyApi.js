/** DUMMY (learning example): connects DummyScreen to DummyController. */
import request from "./apiClient";

/** Get dummy data (GET /Dummy). skipAuth = no login token needed. */
export const getDummyData = async () => {
  return await request("/Dummy", { skipAuth: true });
};
