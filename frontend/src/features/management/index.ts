export {
  default as managementReducer, fetchStudents, fetchAllCourses, createCourse, updateCourse, deleteCourse,
  updateRoles, rebuildModel, resetSaveStatus,
} from './managementSlice'
export type { ManagementState } from './managementSlice'
