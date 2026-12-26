/** Matches Roles table: Admin, SectionAdmin, Teacher, HOD, Grader */
export const ROLE_IDS = {
  ADMIN: 1,
  SECTION_ADMIN: 2,
  TEACHER: 3,
  HOD: 4,
  GRADER: 5,
  DIRECTOR: 7, // check: SELECT RoleID FROM Roles WHERE RoleName = 'Director'
};

export const GRADER_ROLE_ID = ROLE_IDS.GRADER;
