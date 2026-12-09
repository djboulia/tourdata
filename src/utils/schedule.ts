/**
 * return true if course is contained in courses
 *
 * @param {Array} courses
 * @param {String} course
 */
export const isDuplicateCourse = (courses: string[], course: string) => {
  const found = courses.find((c) => c === course);
  if (found) {
    console.log('found duplicate course ' + course);
    return true;
  }

  return false;
};
