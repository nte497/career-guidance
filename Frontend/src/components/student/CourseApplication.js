import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { toast } from 'react-toastify';

const CourseApplication = ({ onApplicationSubmit }) => {
  const [courses, setCourses] = useState([]);
  const [filteredCourses, setFilteredCourses] = useState([]);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [academicResults, setAcademicResults] = useState([]);
  const [personalStatement, setPersonalStatement] = useState('');
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterFaculty, setFilterFaculty] = useState('');
  const { fetchCourses, submitApplication } = useAuth();

  const highSchoolSubjects = [
    'Mathematics', 'English', 'Physics', 'Chemistry', 'Biology',
    'History', 'Geography', 'Accounting', 'Economics', 'Business Studies',
    'Computer Studies', 'Agriculture', 'Sesotho', 'French', 'Religious Education'
  ];

  const grades = ['A*', 'A', 'B', 'C', 'D', 'E', 'F'];

  useEffect(() => {
    loadCourses();
    initializeAcademicResults();
  }, []);

  useEffect(() => {
    filterCourses();
  }, [courses, searchTerm, filterFaculty]);

  const loadCourses = async () => {
    try {
      setLoading(true);
      const result = await fetchCourses();
      if (result.success) {
        setCourses(result.courses);
      } else {
        toast.error(result.message);
      }
    } catch (error) {
      toast.error('Failed to load courses');
    } finally {
      setLoading(false);
    }
  };

  const initializeAcademicResults = () => {
    const initialResults = highSchoolSubjects.map(subject => ({
      subject,
      grade: ''
    }));
    setAcademicResults(initialResults);
  };

  const filterCourses = () => {
    let filtered = courses;

    if (searchTerm) {
      filtered = filtered.filter(course =>
        course.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        course.institution?.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        course.faculty.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (filterFaculty) {
      filtered = filtered.filter(course => course.faculty === filterFaculty);
    }

    setFilteredCourses(filtered);
  };

  const handleGradeChange = (subject, grade) => {
    setAcademicResults(prev => 
      prev.map(result => 
        result.subject === subject ? { ...result, grade } : result
      )
    );
  };

  const handleApply = async (course) => {
    const filledResults = academicResults.filter(result => result.grade !== '');
    if (filledResults.length === 0) {
      toast.error('Please enter at least one subject grade');
      return;
    }

    try {
      setApplying(true);
      
      const result = await submitApplication({
        courseId: course.id,
        academicResults: filledResults,
        personalStatement: personalStatement.trim()
      });
      
      if (result.success) {
        toast.success('Application submitted successfully!');
        if (onApplicationSubmit) onApplicationSubmit();
        setSelectedCourse(null);
        setPersonalStatement('');
        initializeAcademicResults();
      } else {
        toast.error(result.message);
      }
    } catch (error) {
      toast.error('Application failed');
    } finally {
      setApplying(false);
    }
  };

  const checkCourseEligibility = (course) => {
    if (!course.requiredSubjects || course.requiredSubjects.length === 0) return true;
    
    const filledResults = academicResults.filter(result => result.grade !== '');
    return course.requiredSubjects.every(required => {
      const studentGrade = filledResults.find(result => 
        result.subject.toLowerCase() === required.subject.toLowerCase()
      )?.grade;
      
      const gradeValues = {'A*': 6, 'A': 5, 'B': 4, 'C': 3, 'D': 2, 'E': 1, 'F': 0 };
      return studentGrade && gradeValues[studentGrade] >= gradeValues[required.minGrade];
    });
  };

  const getFaculties = () => {
    return [...new Set(courses.map(course => course.faculty))];
  };

  const calculateApplicationScore = (course) => {
    if (!course.requiredSubjects || course.requiredSubjects.length === 0) return 'N/A';
    
    const filledResults = academicResults.filter(result => result.grade !== '');
    const gradeValues = {'A*': 6, 'A': 5, 'B': 4, 'C': 3, 'D': 2, 'E': 1, 'F': 0 };
    
    const score = course.requiredSubjects.reduce((total, required) => {
      const studentGrade = filledResults.find(result => 
        result.subject.toLowerCase() === required.subject.toLowerCase()
      )?.grade;
      
      if (studentGrade) {
        return total + gradeValues[studentGrade];
      }
      return total;
    }, 0);

    return score;
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="loading loading-spinner loading-lg text-primary"></div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-6">
      <h2 className="text-3xl font-bold mb-6">Apply for Courses</h2>
      
      {selectedCourse ? (
        <div className="card">
          <div className="card-body">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="card-title text-2xl">{selectedCourse.name}</h3>
                <p className="text-lg text-primary font-semibold">{selectedCourse.institution?.name}</p>
              </div>
              <button 
                className="btn btn-ghost"
                onClick={() => setSelectedCourse(null)}
              >
                ← Back to Courses
              </button>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <span className="font-semibold">Faculty:</span>
                  <span className="badge badge-primary">{selectedCourse.faculty}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold">Duration:</span>
                  <span>{selectedCourse.duration}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold">Capacity:</span>
                  <span>{selectedCourse.capacity} students</span>
                </div>
              </div>
              <div className="space-y-3">
                <div>
                  <span className="font-semibold">Requirements:</span>
                  <p className="text-sm text-gray-700 mt-1">{selectedCourse.requirements}</p>
                </div>
                <div>
                  <span className="font-semibold">Estimated Application Score:</span>
                  <span className="badge badge-info ml-2">{calculateApplicationScore(selectedCourse)}</span>
                </div>
              </div>
            </div>

            {/* Required Subjects */}
            <div className="mb-6">
              <h4 className="font-bold mb-4 text-lg">Required Subjects & Minimum Grades</h4>
              {selectedCourse.requiredSubjects?.length > 0 ? (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                  {selectedCourse.requiredSubjects.map((req, index) => (
                    <div key={index} className="card bg-base-200 shadow-sm">
                      <div className="card-body p-4 text-center">
                        <div className="font-semibold">{req.subject}</div>
                        <div className="badge badge-lg badge-primary mt-1">Min: {req.minGrade}</div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500">No specific subject requirements</p>
              )}
            </div>

            {/* Course Description */}
            {selectedCourse.description && (
              <div className="mb-6">
                <h4 className="font-bold mb-2">Course Description</h4>
                <p className="text-gray-700 leading-relaxed">{selectedCourse.description}</p>
              </div>
            )}

            {/* Academic Results Input */}
            <div className="mb-6">
              <h4 className="font-bold mb-4 text-lg">Enter Your High School Results</h4>
              <p className="text-sm text-gray-600 mb-4">
                Fill in the grades for subjects you completed. Only filled subjects will be submitted.
                Required subjects are marked with <span className="text-red-500">*</span>.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-h-96 overflow-y-auto p-2">
                {academicResults.map((result, index) => {
                  const isRequired = selectedCourse.requiredSubjects?.some(req => 
                    req.subject.toLowerCase() === result.subject.toLowerCase()
                  );
                  
                  return (
                    <div key={result.subject} className="form-control">
                      <label className="label">
                        <span className="label-text font-medium">
                          {result.subject}
                          {isRequired && <span className="text-red-500 ml-1">*</span>}
                        </span>
                      </label>
                      <select
                        value={result.grade}
                        onChange={(e) => handleGradeChange(result.subject, e.target.value)}
                        className="select select-bordered select-sm"
                      >
                        <option value="">Select Grade</option>
                        {grades.map(grade => (
                          <option key={grade} value={grade}>{grade}</option>
                        ))}
                      </select>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Personal Statement */}
            <div className="mb-6">
              <h4 className="font-bold mb-4 text-lg">Personal Statement (Optional)</h4>
              <textarea
                value={personalStatement}
                onChange={(e) => setPersonalStatement(e.target.value)}
                className="textarea textarea-bordered w-full h-32"
                placeholder="Tell us why you're interested in this course and what makes you a good candidate..."
                maxLength={1000}
              />
              <div className="text-right text-sm text-gray-500 mt-1">
                {personalStatement.length}/1000 characters
              </div>
            </div>

            {/* Application Summary */}
            <div className="card bg-base-200 mb-6">
              <div className="card-body">
                <h4 className="font-bold mb-3">Application Summary</h4>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="font-semibold">Selected Course:</span>
                    <p>{selectedCourse.name}</p>
                  </div>
                  <div>
                    <span className="font-semibold">Institution:</span>
                    <p>{selectedCourse.institution?.name}</p>
                  </div>
                  <div>
                    <span className="font-semibold">Subjects Filled:</span>
                    <p>{academicResults.filter(r => r.grade !== '').length}</p>
                  </div>
                  <div>
                    <span className="font-semibold">Application Score:</span>
                    <p>{calculateApplicationScore(selectedCourse)}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="card-actions justify-end">
              <button 
                className="btn btn-primary btn-lg"
                onClick={() => handleApply(selectedCourse)}
                disabled={applying || !checkCourseEligibility(selectedCourse)}
              >
                {applying ? (
                  <>
                    <span className="loading loading-spinner loading-sm"></span>
                    Submitting Application...
                  </>
                ) : (
                  'Submit Application'
                )}
              </button>
            </div>

            {!checkCourseEligibility(selectedCourse) && (
              <div className="alert alert-warning mt-4">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.35 16.5c-.77.833.192 2.5 1.732 2.5z" />
                </svg>
                <span>You do not meet the course requirements based on your entered grades.</span>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div>
          {/* Search and Filters */}
          <div className="card mb-6">
            <div className="card-body">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="form-control">
                  <label className="label">
                    <span className="label-text">Search Courses</span>
                  </label>
                  <input
                    type="text"
                    placeholder="Search by course name, institution, or faculty..."
                    className="input input-bordered"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
                <div className="form-control">
                  <label className="label">
                    <span className="label-text">Filter by Faculty</span>
                  </label>
                  <select
                    className="select select-bordered"
                    value={filterFaculty}
                    onChange={(e) => setFilterFaculty(e.target.value)}
                  >
                    <option value="">All Faculties</option>
                    {getFaculties().map(faculty => (
                      <option key={faculty} value={faculty}>{faculty}</option>
                    ))}
                  </select>
                </div>
                <div className="form-control">
                  <label className="label">
                    <span className="label-text">Results</span>
                  </label>
                  <div className="text-lg font-semibold text-primary">
                    {filteredCourses.length} courses found
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Courses Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {filteredCourses.map((course) => (
              <div key={course.id} className="card hover:shadow-xl transition-all duration-300">
                <div className="card-body">
                  <h3 className="card-title text-lg">{course.name}</h3>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm">Institution:</span>
                      <span className="text-primary font-medium">{course.institution?.name}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm">Faculty:</span>
                      <span className="badge badge-primary badge-sm">{course.faculty}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm">Duration:</span>
                      <span className="text-sm">{course.duration}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm">Capacity:</span>
                      <span className="text-sm">{course.capacity} students</span>
                    </div>
                    
                    {course.requiredSubjects?.length > 0 && (
                      <div>
                        <span className="font-semibold text-sm">Requirements:</span>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {course.requiredSubjects.slice(0, 3).map((req, index) => (
                            <span key={index} className="badge badge-outline badge-sm">
                              {req.subject} ({req.minGrade}+)
                            </span>
                          ))}
                          {course.requiredSubjects.length > 3 && (
                            <span className="badge badge-ghost badge-sm">
                              +{course.requiredSubjects.length - 3} more
                            </span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                  
                  <div className="card-actions justify-end mt-4">
                    <button 
                      className="btn btn-primary btn-sm"
                      onClick={() => setSelectedCourse(course)}
                    >
                      Apply Now
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {filteredCourses.length === 0 && (
            <div className="card">
              <div className="card-body text-center py-12">
                <div className="text-6xl mb-4">🔍</div>
                <h3 className="text-xl font-semibold mb-2">No courses found</h3>
                <p className="text-gray-600">
                  Try adjusting your search criteria or filters to find more courses.
                </p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default CourseApplication;