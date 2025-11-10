const express = require('express');
const cors = require('cors');
const admin = require('firebase-admin');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const dotenv = require('dotenv');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Initialize Firebase Admin
const serviceAccount = {
  type: "service_account",
  project_id: process.env.FIREBASE_PROJECT_ID,
  private_key_id: process.env.FIREBASE_PRIVATE_KEY_ID,
  private_key: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
  client_email: process.env.FIREBASE_CLIENT_EMAIL,
  client_id: process.env.FIREBASE_CLIENT_ID,
  auth_uri: "https://accounts.google.com/o/oauth2/auth",
  token_uri: "https://oauth2.googleapis.com/token",
  auth_provider_x509_cert_url: "https://www.googleapis.com/oauth2/v1/certs",
  client_x509_cert_url: process.env.FIREBASE_CLIENT_CERT_URL
};

try {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
    databaseURL: `https://${process.env.FIREBASE_PROJECT_ID}.firebaseio.com`
  });
  console.log('✅ Firebase connected successfully');
} catch (error) {
  console.error('❌ Firebase initialization failed:', error);
  process.exit(1);
}

const db = admin.firestore();

// Middleware
app.use(cors({ 
  origin: ['http://localhost:3000', 'http://localhost:5000'], 
  credentials: true 
}));
app.use(express.json());

// Auth middleware
const authenticateToken = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    
    if (!token) {
      return res.status(401).json({ success: false, message: 'Access token required' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const userDoc = await db.collection('users').doc(decoded.email).get();
    
    if (!userDoc.exists) {
      return res.status(401).json({ success: false, message: 'User not found' });
    }
    
    const userData = userDoc.data();
    
    req.user = { ...userData, email: decoded.email };
    next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    return res.status(403).json({ success: false, message: 'Invalid or expired token' });
  }
};

// ========== HEALTH CHECK ==========
app.get('/api/health', async (req, res) => {
  try {
    await db.collection('health').doc('test').set({
      timestamp: admin.firestore.FieldValue.serverTimestamp()
    });
    
    res.json({ 
      success: true, 
      message: 'Server is running', 
      database: 'connected',
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || 'development'
    });
  } catch (error) {
    console.error('Health check failed:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Server error', 
      database: 'disconnected',
      error: error.message 
    });
  }
});

// ========== CREATE DEFAULT ADMIN USER ==========
const createDefaultAdmin = async () => {
  try {
    const adminEmail = 'admin@careerplatform.com';
    const adminDoc = await db.collection('users').doc(adminEmail).get();
    
    if (!adminDoc.exists) {
      const hashedPassword = await bcrypt.hash('admin123', 12);
      
      await db.collection('users').doc(adminEmail).set({
        email: adminEmail,
        password: hashedPassword,
        role: 'admin',
        name: 'Platform Administrator',
        isVerified: true,
        status: 'active',
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      });
      
      console.log('✅ Default admin user created:', adminEmail);
      console.log('🔑 Default admin password: admin123');
    } else {
      console.log('✅ Admin user already exists:', adminEmail);
    }
  } catch (error) {
    console.error('Error creating admin user:', error);
  }
};

createDefaultAdmin();

// ========== HELPER FUNCTIONS ==========
function checkCourseRequirements(course, academicResults) {
  if (!course.requiredSubjects || course.requiredSubjects.length === 0) {
    return true;
  }

  const meetsAllRequirements = course.requiredSubjects.every(required => {
    const studentSubject = academicResults.find(result => 
      result.subject.toLowerCase().trim() === required.subject.toLowerCase().trim()
    );
    
    if (!studentSubject) {
      return false;
    }

    const studentGradeValue = getGradeValue(studentSubject.grade);
    const requiredGradeValue = getGradeValue(required.minGrade);
    
    return studentGradeValue >= requiredGradeValue;
  });

  return meetsAllRequirements;
}

function calculateApplicationScore(academicResults) {
  const gradeValues = { 
    'A*': 6, 'A+': 6, 'A': 5, 'A-': 5,
    'B+': 4, 'B': 4, 'B-': 3,
    'C+': 3, 'C': 3, 'C-': 2,
    'D+': 2, 'D': 2, 'D-': 1,
    'E': 1, 'F': 0 
  };
  
  return academicResults.reduce((total, result) => {
    const gradeValue = gradeValues[result.grade] || 0;
    return total + gradeValue;
  }, 0);
}

function getGradeValue(grade) {
  const values = {
    'A*': 6, 'A+': 6, 'A': 5, 'A-': 5,
    'B+': 4, 'B': 4, 'B-': 3,
    'C+': 3, 'C': 3, 'C-': 2,
    'D+': 2, 'D': 2, 'D-': 1,
    'E': 1, 'F': 0
  };
  
  const normalizedGrade = grade ? grade.toUpperCase().trim() : 'F';
  return values[normalizedGrade] || 0;
}

function calculateJobMatchScore(studentProfile, job) {
  let score = 50;
  
  if (studentProfile.skills && job.requiredSkills && job.requiredSkills.length > 0) {
    const studentSkills = studentProfile.skills.map(skill => skill.toLowerCase().trim());
    const requiredSkills = job.requiredSkills.map(skill => skill.toLowerCase().trim());
    
    const matchingSkills = studentSkills.filter(studentSkill =>
      requiredSkills.some(requiredSkill =>
        studentSkill.includes(requiredSkill) || requiredSkill.includes(studentSkill)
      )
    );
    
    const skillsMatchPercentage = (matchingSkills.length / requiredSkills.length) * 100;
    score += (skillsMatchPercentage * 0.4);
  } else if (job.requiredSkills && job.requiredSkills.length > 0) {
    score -= 20;
  }
  
  if (studentProfile.workExperience) {
    const experienceYears = studentProfile.workExperience.length || 0;
    const requiredExperience = job.minExperience || 0;
    
    if (experienceYears >= requiredExperience) {
      score += 30;
    } else if (requiredExperience > 0) {
      const experiencePercentage = (experienceYears / requiredExperience) * 100;
      score += (experiencePercentage * 0.3);
    }
  } else if (job.minExperience && job.minExperience > 0) {
    score -= 15;
  }
  
  if (studentProfile.academicHistory && studentProfile.academicHistory.length > 0) {
    const hasHigherEducation = studentProfile.academicHistory.some(edu => 
      ['bachelor', 'master', 'phd', 'degree'].some(term => 
        edu.qualification.toLowerCase().includes(term)
      )
    );
    
    if (hasHigherEducation) {
      score += 20;
    } else {
      score += 10;
    }
  }
  
  score = Math.max(0, Math.min(100, score));
  return Math.round(score);
}

// ========== COMPANY ENDPOINTS ==========
app.get('/api/companies/profile', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'company') {
      return res.status(403).json({ success: false, message: 'Company access required' });
    }

    console.log('🔍 Fetching company profile for:', req.user.email);

    const companyDoc = await db.collection('companies').doc(req.user.email).get();
    if (!companyDoc.exists) {
      console.log('❌ Company profile not found for:', req.user.email);
      
      // Create a default company profile if not found
      const defaultCompanyData = {
        email: req.user.email,
        name: req.user.companyName || 'Unknown Company',
        contact: '',
        location: '',
        description: '',
        industry: '',
        website: '',
        status: 'active',
        profile: {},
        jobs: [],
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        updatedAt: admin.firestore.FieldValue.serverTimestamp()
      };
      
      await db.collection('companies').doc(req.user.email).set(defaultCompanyData);
      
      console.log('✅ Created default company profile for:', req.user.email);
      
      return res.json({ 
        success: true, 
        company: defaultCompanyData,
        message: 'Default company profile created'
      });
    }

    const companyData = companyDoc.data();
    console.log('✅ Company profile found:', companyData.name);

    res.json({ 
      success: true, 
      company: companyData 
    });
  } catch (error) {
    console.error('❌ Fetch company profile error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch company profile',
      error: error.message 
    });
  }
});

app.put('/api/companies/profile', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'company') {
      return res.status(403).json({ success: false, message: 'Company access required' });
    }

    const { name, contact, location, description, industry, website, size, founded } = req.body;

    console.log('📝 Updating company profile for:', req.user.email);

    const updateData = {
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    };

    if (name) updateData.name = name;
    if (contact) updateData.contact = contact;
    if (location) updateData.location = location;
    if (description) updateData.description = description;
    if (industry) updateData.industry = industry;
    if (website) updateData.website = website;
    if (size) updateData.size = size;
    if (founded) updateData.founded = founded;

    await db.collection('companies').doc(req.user.email).update(updateData);

    console.log('✅ Company profile updated successfully');

    res.json({ 
      success: true, 
      message: 'Profile updated successfully' 
    });
  } catch (error) {
    console.error('❌ Update company profile error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to update profile',
      error: error.message 
    });
  }
});

app.get('/api/companies/jobs', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'company') {
      return res.status(403).json({ success: false, message: 'Company access required' });
    }

    console.log('🔍 Fetching jobs for company:', req.user.email);

    const jobsSnapshot = await db.collection('jobs')
      .where('companyEmail', '==', req.user.email)
      .get();
    
    const jobs = [];
    jobsSnapshot.forEach(doc => {
      const job = doc.data();
      // Ensure applications array exists
      if (!job.applications) {
        job.applications = [];
      }
      jobs.push(job);
    });

    console.log(`✅ Found ${jobs.length} jobs for company ${req.user.email}`);

    res.json({ 
      success: true, 
      jobs,
      message: `Found ${jobs.length} jobs`
    });
  } catch (error) {
    console.error('❌ Fetch company jobs error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch company jobs',
      error: error.message 
    });
  }
});

app.get('/api/companies/applicants', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'company') {
      return res.status(403).json({ success: false, message: 'Company access required' });
    }

    const { jobId } = req.query;
    
    console.log('🔍 Fetching applicants for company:', req.user.email, 'Job ID:', jobId);
    
    let applicants = [];
    
    if (jobId) {
      // Fetch applicants for specific job
      const jobApplicationsSnapshot = await db.collection('jobApplications')
        .where('jobId', '==', jobId)
        .where('companyEmail', '==', req.user.email)
        .get();
      
      applicants = await Promise.all(
        jobApplicationsSnapshot.docs.map(async (doc) => {
          const application = doc.data();
          const studentDoc = await db.collection('students').doc(application.studentEmail).get();
          const studentProfile = studentDoc.exists ? studentDoc.data() : { 
            name: application.studentName,
            skills: [],
            workExperience: [],
            academicHistory: []
          };
          
          const jobDoc = await db.collection('jobs').doc(application.jobId).get();
          const job = jobDoc.exists ? jobDoc.data() : null;
          
          return {
            ...application,
            studentProfile,
            jobLocation: job?.location || 'Remote',
            jobTitle: job?.title || 'Unknown Job'
          };
        })
      );
    } else {
      // Fetch all applicants for company
      const jobApplicationsSnapshot = await db.collection('jobApplications')
        .where('companyEmail', '==', req.user.email)
        .get();
      
      applicants = await Promise.all(
        jobApplicationsSnapshot.docs.map(async (doc) => {
          const application = doc.data();
          const studentDoc = await db.collection('students').doc(application.studentEmail).get();
          const studentProfile = studentDoc.exists ? studentDoc.data() : { 
            name: application.studentName,
            skills: [],
            workExperience: [],
            academicHistory: []
          };
          
          const jobDoc = await db.collection('jobs').doc(application.jobId).get();
          const job = jobDoc.exists ? jobDoc.data() : null;
          
          return {
            ...application,
            studentProfile,
            jobLocation: job?.location || 'Remote',
            jobTitle: job?.title || 'Unknown Job'
          };
        })
      );
    }

    console.log(`✅ Found ${applicants.length} applicants for company ${req.user.email}`);

    res.json({ 
      success: true, 
      applicants,
      message: `Found ${applicants.length} applicants`
    });
  } catch (error) {
    console.error('❌ Fetch company applicants error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch applicants',
      error: error.message 
    });
  }
});

app.post('/api/companies/jobs', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'company') {
      return res.status(403).json({ success: false, message: 'Company access required' });
    }

    const { 
      title, 
      description, 
      requirements, 
      responsibilities, 
      location, 
      salary, 
      type, 
      category, 
      applicationDeadline, 
      requiredQualifications, 
      requiredSkills, 
      minExperience, 
      employmentType 
    } = req.body;

    if (!title || !description) {
      return res.status(400).json({ success: false, message: 'Title and description are required' });
    }

    console.log('📝 Creating new job for company:', req.user.email);

    const companyDoc = await db.collection('companies').doc(req.user.email).get();
    const companyData = companyDoc.exists ? companyDoc.data() : {
      name: req.user.companyName || 'Unknown Company'
    };

    const jobData = {
      id: 'job_' + Date.now(),
      companyEmail: req.user.email,
      companyName: companyData.name,
      title,
      description,
      requirements: requirements || '',
      responsibilities: responsibilities || '',
      location: location || 'Remote',
      salary: salary || 'Negotiable',
      type: type || 'full-time',
      category: category || 'general',
      employmentType: employmentType || 'Full-time',
      applicationDeadline: applicationDeadline || '',
      requiredQualifications: requiredQualifications || [],
      requiredSkills: requiredSkills || ['Communication', 'Teamwork'],
      minExperience: minExperience || 0,
      status: 'active',
      postedAt: admin.firestore.FieldValue.serverTimestamp(),
      applications: [],
      createdAt: admin.firestore.FieldValue.serverTimestamp()
    };

    await db.collection('jobs').doc(jobData.id).set(jobData);

    console.log('✅ Job created successfully:', jobData.title);

    res.status(201).json({ 
      success: true, 
      message: 'Job posted successfully',
      job: jobData 
    });
  } catch (error) {
    console.error('❌ Post job error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to post job',
      error: error.message 
    });
  }
});

// ========== INSTITUTION ENDPOINTS ==========
app.get('/api/institutions/profile', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'institute') {
      return res.status(403).json({ success: false, message: 'Institution access required' });
    }

    if (!req.user.institutionId) {
      return res.status(404).json({ 
        success: false, 
        message: 'Institution profile not found. Please complete your registration.' 
      });
    }

    console.log('🔍 Fetching institution profile for:', req.user.institutionId);

    const institutionDoc = await db.collection('institutions').doc(req.user.institutionId).get();
    if (!institutionDoc.exists) {
      return res.status(404).json({ success: false, message: 'Institution not found' });
    }

    const institutionData = institutionDoc.data();
    console.log('✅ Institution profile found:', institutionData.name);

    res.json({ 
      success: true, 
      institution: institutionData 
    });
  } catch (error) {
    console.error('❌ Fetch institution profile error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch institution profile',
      error: error.message 
    });
  }
});

app.put('/api/institutions/profile', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'institute') {
      return res.status(403).json({ success: false, message: 'Institution access required' });
    }

    if (!req.user.institutionId) {
      return res.status(404).json({ 
        success: false, 
        message: 'Institution profile not found. Please complete your registration.' 
      });
    }

    const { name, contact, location, description, website } = req.body;

    console.log('📝 Updating institution profile for:', req.user.institutionId);

    const updateData = {
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    };

    if (name) updateData.name = name;
    if (contact) updateData.contact = contact;
    if (location) updateData.location = location;
    if (description) updateData.description = description;
    if (website) updateData.website = website;

    await db.collection('institutions').doc(req.user.institutionId).update(updateData);

    console.log('✅ Institution profile updated successfully');

    res.json({ 
      success: true, 
      message: 'Profile updated successfully' 
    });
  } catch (error) {
    console.error('❌ Update institution profile error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to update profile',
      error: error.message 
    });
  }
});

app.get('/api/institutions/applications', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'institute') {
      return res.status(403).json({ success: false, message: 'Institution access required' });
    }

    if (!req.user.institutionId) {
      return res.json({ 
        success: true, 
        applications: [],
        message: 'No institution profile found'
      });
    }

    console.log('🔍 Fetching applications for institution:', req.user.institutionId);

    const appsSnapshot = await db.collection('applications')
      .where('institutionId', '==', req.user.institutionId)
      .get();
    
    const applications = [];
    appsSnapshot.forEach(doc => {
      applications.push(doc.data());
    });

    applications.sort((a, b) => (b.score || 0) - (a.score || 0));

    console.log(`✅ Found ${applications.length} applications for institution ${req.user.institutionId}`);

    res.json({ 
      success: true, 
      applications 
    });
  } catch (error) {
    console.error('❌ Fetch institution applications error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch applications',
      error: error.message 
    });
  }
});

app.get('/api/institutions/courses', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'institute') {
      return res.status(403).json({ success: false, message: 'Institution access required' });
    }

    if (!req.user.institutionId) {
      return res.json({ 
        success: true, 
        courses: [],
        message: 'No institution profile found'
      });
    }

    console.log('🔍 Fetching courses for institution:', req.user.institutionId);

    const coursesSnapshot = await db.collection('courses')
      .where('institutionId', '==', req.user.institutionId)
      .get();
    
    const courses = [];
    coursesSnapshot.forEach(doc => {
      courses.push(doc.data());
    });

    console.log(`✅ Found ${courses.length} courses for institution ${req.user.institutionId}`);

    res.json({ 
      success: true, 
      courses 
    });
  } catch (error) {
    console.error('❌ Fetch institution courses error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch courses',
      error: error.message 
    });
  }
});

app.post('/api/institutions/courses', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'institute') {
      return res.status(403).json({ success: false, message: 'Institution access required' });
    }

    if (!req.user.institutionId) {
      return res.status(404).json({ 
        success: false, 
        message: 'Institution profile not found. Please complete your registration.' 
      });
    }

    const { name, faculty, duration, requirements, description, capacity, requiredSubjects } = req.body;

    if (!name || !faculty) {
      return res.status(400).json({ success: false, message: 'Course name and faculty are required' });
    }

    console.log('📝 Creating new course for institution:', req.user.institutionId);

    const courseData = {
      id: 'course_' + Date.now(),
      institutionId: req.user.institutionId,
      name,
      faculty,
      duration,
      requirements,
      description,
      capacity: parseInt(capacity) || 50,
      requiredSubjects: requiredSubjects || [],
      status: 'active',
      createdAt: admin.firestore.FieldValue.serverTimestamp()
    };

    await db.collection('courses').doc(courseData.id).set(courseData);

    console.log('✅ Course created successfully:', courseData.name);

    res.status(201).json({ 
      success: true, 
      message: 'Course added successfully',
      course: courseData 
    });
  } catch (error) {
    console.error('❌ Add course error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to add course',
      error: error.message 
    });
  }
});

app.post('/api/institutions/admissions', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'institute') {
      return res.status(403).json({ success: false, message: 'Institution access required' });
    }

    if (!req.user.institutionId) {
      return res.status(404).json({ 
        success: false, 
        message: 'Institution profile not found. Please complete your registration.' 
      });
    }

    const { courseId, admittedStudents, waitlistedStudents } = req.body;
    
    if (!courseId) {
      return res.status(400).json({ success: false, message: 'Course ID is required' });
    }

    console.log('📝 Processing admissions for course:', courseId);

    const admissionData = {
      id: 'adm_' + Date.now(),
      institutionId: req.user.institutionId,
      courseId,
      admittedStudents: admittedStudents || [],
      waitlistedStudents: waitlistedStudents || [],
      processedAt: admin.firestore.FieldValue.serverTimestamp(),
      processedBy: req.user.email
    };

    await db.collection('admissions').doc(admissionData.id).set(admissionData);
    
    const batch = db.batch();
    
    for (const studentEmail of admittedStudents) {
      const appsSnapshot = await db.collection('applications')
        .where('studentEmail', '==', studentEmail)
        .where('courseId', '==', courseId)
        .get();
      
      appsSnapshot.forEach(doc => {
        batch.update(doc.ref, { status: 'admitted' });
      });
    }
    
    for (const studentEmail of waitlistedStudents) {
      const appsSnapshot = await db.collection('applications')
        .where('studentEmail', '==', studentEmail)
        .where('courseId', '==', courseId)
        .get();
      
      appsSnapshot.forEach(doc => {
        batch.update(doc.ref, { status: 'waitlisted' });
      });
    }

    await batch.commit();

    console.log('✅ Admissions processed successfully');

    res.json({ 
      success: true, 
      message: 'Admissions processed successfully',
      admission: admissionData 
    });
  } catch (error) {
    console.error('❌ Admissions error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to process admissions',
      error: error.message 
    });
  }
});

// ========== JOB APPLICATIONS ==========
app.post('/api/jobs/:jobId/apply', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'student') {
      return res.status(403).json({ success: false, message: 'Only students can apply for jobs' });
    }

    const { jobId } = req.params;
    const { coverLetter } = req.body;

    const jobDoc = await db.collection('jobs').doc(jobId).get();
    if (!jobDoc.exists) {
      return res.status(404).json({ success: false, message: 'Job not found' });
    }

    const job = jobDoc.data();

    if (job.status !== 'active') {
      return res.status(400).json({ 
        success: false, 
        message: 'This job is no longer accepting applications' 
      });
    }

    const existingApplication = await db.collection('jobApplications')
      .where('studentEmail', '==', req.user.email)
      .where('jobId', '==', jobId)
      .get();

    if (!existingApplication.empty) {
      return res.status(400).json({ 
        success: false, 
        message: 'Already applied to this job' 
      });
    }

    const studentDoc = await db.collection('students').doc(req.user.email).get();
    const studentProfile = studentDoc.exists ? studentDoc.data() : { 
      name: req.user.name,
      skills: ['Communication', 'Teamwork'],
      workExperience: [],
      academicHistory: []
    };
    
    const matchScore = calculateJobMatchScore(studentProfile, job);

    const applicationData = {
      id: 'jobapp_' + Date.now(),
      jobId,
      jobTitle: job.title,
      companyEmail: job.companyEmail,
      companyName: job.companyName,
      studentEmail: req.user.email,
      studentName: req.user.name,
      coverLetter: coverLetter || 'I am interested in this position and believe my skills are a good match.',
      status: 'pending',
      matchScore: matchScore,
      appliedAt: admin.firestore.FieldValue.serverTimestamp(),
      appliedDate: new Date().toISOString()
    };

    await db.collection('jobApplications').doc(applicationData.id).set(applicationData);

    // Update job applications array
    const jobApplications = job.applications || [];
    jobApplications.push({
      id: applicationData.id,
      studentEmail: req.user.email,
      studentName: req.user.name,
      appliedAt: applicationData.appliedAt,
      status: 'pending',
      matchScore: matchScore
    });

    await db.collection('jobs').doc(jobId).update({
      applications: jobApplications
    });

    // Update student's job applications
    const studentData = studentDoc.data();
    const studentJobApplications = studentData.jobApplications || [];
    studentJobApplications.push(applicationData.id);

    await db.collection('students').doc(req.user.email).update({
      jobApplications: studentJobApplications
    });

    console.log(`✅ Job application submitted by ${req.user.email} for ${job.title}`);

    res.status(201).json({ 
      success: true, 
      message: 'Job application submitted successfully',
      application: applicationData 
    });
  } catch (error) {
    console.error('❌ Job application error:', error);
    res.status(500).json({ success: false, message: 'Job application failed' });
  }
});

app.get('/api/jobs/:jobId/applicants', authenticateToken, async (req, res) => {
  try {
    const { jobId } = req.params;
    
    const jobApplicationsSnapshot = await db.collection('jobApplications')
      .where('jobId', '==', jobId)
      .get();
    
    const applicants = await Promise.all(
      jobApplicationsSnapshot.docs.map(async (doc) => {
        const application = doc.data();
        const studentDoc = await db.collection('students').doc(application.studentEmail).get();
        const studentProfile = studentDoc.exists ? studentDoc.data() : { name: application.studentName };
        
        return {
          ...application,
          studentProfile
        };
      })
    );

    res.json({ 
      success: true, 
      applicants 
    });
  } catch (error) {
    console.error('❌ Fetch job applicants error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch applicants' 
    });
  }
});

app.put('/api/job-applications/:applicationId/status', authenticateToken, async (req, res) => {
  try {
    const { applicationId } = req.params;
    const { status, interviewDate, interviewLocation, notes } = req.body;

    const applicationDoc = await db.collection('jobApplications').doc(applicationId).get();
    if (!applicationDoc.exists) {
      return res.status(404).json({ success: false, message: 'Application not found' });
    }

    const application = applicationDoc.data();

    await db.collection('jobApplications').doc(applicationId).update({
      status,
      interviewDate: interviewDate || null,
      interviewLocation: interviewLocation || null,
      notes: notes || '',
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });

    const jobDoc = await db.collection('jobs').doc(application.jobId).get();
    if (jobDoc.exists) {
      const job = jobDoc.data();
      const updatedApplications = job.applications?.map(app => 
        app.id === applicationId ? { ...app, status } : app
      ) || [];
      
      await db.collection('jobs').doc(application.jobId).update({
        applications: updatedApplications
      });
    }

    res.json({ 
      success: true, 
      message: 'Application status updated successfully' 
    });
  } catch (error) {
    console.error('❌ Update job application status error:', error);
    res.status(500).json({ success: false, message: 'Failed to update application status' });
  }
});

app.put('/api/jobs/:jobId/status', authenticateToken, async (req, res) => {
  try {
    const { jobId } = req.params;
    const { status } = req.body;

    const jobDoc = await db.collection('jobs').doc(jobId).get();
    if (!jobDoc.exists) {
      return res.status(404).json({ success: false, message: 'Job not found' });
    }

    const job = jobDoc.data();

    await db.collection('jobs').doc(jobId).update({
      status,
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });

    res.json({ 
      success: true, 
      message: `Job ${status} successfully` 
    });
  } catch (error) {
    console.error('❌ Update job status error:', error);
    res.status(500).json({ success: false, message: 'Failed to update job status' });
  }
});

// ========== NOTIFICATION ENDPOINTS ==========
app.post('/api/notifications', authenticateToken, async (req, res) => {
  try {
    const { recipientEmail, title, message, type, relatedTo, relatedId } = req.body;

    console.log('📧 Creating notification for:', recipientEmail, title);

    const notificationData = {
      id: 'notif_' + Date.now(),
      recipientEmail,
      title,
      message,
      type: type || 'info',
      relatedTo: relatedTo || '',
      relatedId: relatedId || '',
      isRead: false,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      createdDate: new Date().toISOString()
    };

    await db.collection('notifications').doc(notificationData.id).set(notificationData);

    console.log('✅ Notification created:', notificationData.id);

    res.status(201).json({ 
      success: true, 
      message: 'Notification sent',
      notification: notificationData 
    });
  } catch (error) {
    console.error('❌ Send notification error:', error);
    res.status(500).json({ success: false, message: 'Failed to send notification' });
  }
});

app.get('/api/notifications', authenticateToken, async (req, res) => {
  try {
    console.log('📥 Fetching notifications for:', req.user.email);
    
    const notificationsSnapshot = await db.collection('notifications')
      .where('recipientEmail', '==', req.user.email)
      .orderBy('createdAt', 'desc')
      .get();
    
    const notifications = [];
    notificationsSnapshot.forEach(doc => {
      const data = doc.data();
      // Convert Firestore timestamp to JavaScript Date
      const notification = {
        ...data,
        id: data.id || doc.id,
        createdAt: data.createdAt ? data.createdAt.toDate().toISOString() : new Date().toISOString()
      };
      notifications.push(notification);
    });

    console.log(`✅ Found ${notifications.length} notifications for ${req.user.email}`);

    res.json({ success: true, notifications });
  } catch (error) {
    console.error('❌ Fetch notifications error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch notifications' });
  }
});

app.put('/api/notifications/:id/read', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    await db.collection('notifications').doc(id).update({
      isRead: true,
      readAt: admin.firestore.FieldValue.serverTimestamp()
    });

    console.log('✅ Notification marked as read:', id);

    res.json({ success: true, message: 'Notification marked as read' });
  } catch (error) {
    console.error('❌ Mark notification read error:', error);
    res.status(500).json({ success: false, message: 'Failed to update notification' });
  }
});

// ========== AUTH ENDPOINTS ==========
app.post('/api/auth/register', async (req, res) => {
  try {
    const { email, password, role, name, institutionName, companyName, phone, location } = req.body;

    if (!email || !password || !role) {
      return res.status(400).json({ success: false, message: 'Email, password, and role are required' });
    }

    if (password.length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters' });
    }

    const userDoc = await db.collection('users').doc(email).get();
    if (userDoc.exists) {
      return res.status(400).json({ success: false, message: 'User already exists with this email' });
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    
    const userData = {
      email,
      password: hashedPassword,
      role,
      name: role === 'student' ? name : null,
      institutionName: role === 'institute' ? institutionName : null,
      companyName: role === 'company' ? companyName : null,
      phone: phone || null,
      location: location || null,
      isVerified: true,
      status: 'active',
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    };

    await db.collection('users').doc(email).set(userData);
    
    if (role === 'student') {
      await db.collection('students').doc(email).set({
        email,
        name,
        personalInfo: {
          phone: phone || '',
          location: location || '',
          dateOfBirth: '',
          gender: '',
          nationality: ''
        },
        academicHistory: [],
        applications: [],
        transcripts: [],
        certificates: [],
        workExperience: [],
        skills: [],
        jobApplications: [],
        status: 'active',
        createdAt: admin.firestore.FieldValue.serverTimestamp()
      });
    } else if (role === 'institute') {
      const institutionId = 'inst_' + Date.now();
      await db.collection('institutions').doc(institutionId).set({
        id: institutionId,
        email,
        name: institutionName,
        contact: phone || '',
        location: location || '',
        description: '',
        status: 'active',
        faculties: [],
        profile: {},
        createdAt: admin.firestore.FieldValue.serverTimestamp()
      });
      
      userData.institutionId = institutionId;
      await db.collection('users').doc(email).update(userData);
    } else if (role === 'company') {
      await db.collection('companies').doc(email).set({
        email,
        name: companyName,
        contact: phone || '',
        location: location || '',
        description: '',
        industry: '',
        website: '',
        status: 'active',
        profile: {},
        jobs: [],
        createdAt: admin.firestore.FieldValue.serverTimestamp()
      });
    }

    const token = jwt.sign(
      { email, role }, 
      process.env.JWT_SECRET, 
      { expiresIn: '24h' }
    );

    const userResponse = {
      email,
      role,
      name: name || institutionName || companyName,
      status: 'active'
    };

    if (role === 'institute' && userData.institutionId) {
      userResponse.institutionId = userData.institutionId;
    }

    console.log('✅ Registration successful for:', email);

    res.status(201).json({
      success: true,
      message: 'Registration successful! You can now login.',
      token,
      user: userResponse
    });
  } catch (error) {
    console.error('❌ Registration error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Registration failed. Please try again.' 
    });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    const userDoc = await db.collection('users').doc(email).get();
    if (!userDoc.exists) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    const userData = userDoc.data();
    
    const validPassword = await bcrypt.compare(password, userData.password);
    if (!validPassword) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    const token = jwt.sign(
      { email, role: userData.role }, 
      process.env.JWT_SECRET, 
      { expiresIn: '24h' }
    );

    let userResponse = {
      email,
      role: userData.role,
      name: userData.name || userData.institutionName || userData.companyName,
      status: userData.status || 'active'
    };

    if (userData.role === 'institute' && userData.institutionId) {
      userResponse.institutionId = userData.institutionId;
    }

    console.log('✅ Login successful for:', email, 'Role:', userData.role);

    res.json({
      success: true,
      message: 'Login successful',
      token,
      user: userResponse
    });
  } catch (error) {
    console.error('❌ Login error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Login failed. Please try again.' 
    });
  }
});

// ========== STUDENT ENDPOINTS ==========
app.get('/api/students/profile', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'student') {
      return res.status(403).json({ success: false, message: 'Student access required' });
    }

    const studentDoc = await db.collection('students').doc(req.user.email).get();
    if (!studentDoc.exists) {
      return res.status(404).json({ success: false, message: 'Student profile not found' });
    }

    res.json({ success: true, student: studentDoc.data() });
  } catch (error) {
    console.error('❌ Fetch student profile error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch student profile' });
  }
});

app.put('/api/students/profile', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'student') {
      return res.status(403).json({ success: false, message: 'Student access required' });
    }

    const { personalInfo, academicHistory, workExperience, skills } = req.body;

    await db.collection('students').doc(req.user.email).update({
      personalInfo: personalInfo || {},
      academicHistory: academicHistory || [],
      workExperience: workExperience || [],
      skills: skills || [],
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });

    res.json({ success: true, message: 'Profile updated successfully' });
  } catch (error) {
    console.error('❌ Update student profile error:', error);
    res.status(500).json({ success: false, message: 'Failed to update profile' });
  }
});

app.post('/api/students/transcripts', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'student') {
      return res.status(403).json({ success: false, message: 'Student access required' });
    }

    const { url, name, uploadedAt } = req.body;

    if (!url || !name) {
      return res.status(400).json({ success: false, message: 'URL and name are required' });
    }

    const studentDoc = await db.collection('students').doc(req.user.email).get();
    if (!studentDoc.exists) {
      return res.status(404).json({ success: false, message: 'Student profile not found' });
    }

    const transcriptData = {
      url,
      name,
      uploadedAt: uploadedAt || admin.firestore.FieldValue.serverTimestamp()
    };

    await db.collection('students').doc(req.user.email).update({
      transcripts: admin.firestore.FieldValue.arrayUnion(transcriptData),
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });

    res.json({ 
      success: true, 
      message: 'Transcript uploaded successfully',
      transcript: transcriptData 
    });
  } catch (error) {
    console.error('❌ Upload transcript error:', error);
    res.status(500).json({ success: false, message: 'Failed to upload transcript' });
  }
});

app.post('/api/students/certificates', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'student') {
      return res.status(403).json({ success: false, message: 'Student access required' });
    }

    const { url, name, issuingOrganization, issueDate, uploadedAt } = req.body;

    if (!url || !name) {
      return res.status(400).json({ success: false, message: 'URL and name are required' });
    }

    const studentDoc = await db.collection('students').doc(req.user.email).get();
    if (!studentDoc.exists) {
      return res.status(404).json({ success: false, message: 'Student profile not found' });
    }

    const certificateData = {
      url,
      name,
      issuingOrganization: issuingOrganization || 'Unknown Organization',
      issueDate: issueDate || new Date().toISOString(),
      uploadedAt: uploadedAt || admin.firestore.FieldValue.serverTimestamp()
    };

    await db.collection('students').doc(req.user.email).update({
      certificates: admin.firestore.FieldValue.arrayUnion(certificateData),
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });

    res.json({ 
      success: true, 
      message: 'Certificate uploaded successfully',
      certificate: certificateData 
    });
  } catch (error) {
    console.error('❌ Upload certificate error:', error);
    res.status(500).json({ success: false, message: 'Failed to upload certificate' });
  }
});

app.get('/api/students/applications', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'student') {
      return res.status(403).json({ success: false, message: 'Student access required' });
    }

    const appsSnapshot = await db.collection('applications')
      .where('studentEmail', '==', req.user.email)
      .get();
    
    const applications = [];
    appsSnapshot.forEach(doc => {
      applications.push(doc.data());
    });

    res.json({ success: true, applications });
  } catch (error) {
    console.error('❌ Fetch student applications error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch applications' });
  }
});

app.get('/api/students/admissions', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'student') {
      return res.status(403).json({ success: false, message: 'Student access required' });
    }

    const appsSnapshot = await db.collection('applications')
      .where('studentEmail', '==', req.user.email)
      .where('status', 'in', ['admitted', 'waitlisted'])
      .get();
    
    const admissions = [];
    appsSnapshot.forEach(doc => {
      admissions.push(doc.data());
    });

    res.json({ success: true, admissions });
  } catch (error) {
    console.error('❌ Fetch student admissions error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch admissions' });
  }
});

app.post('/api/students/accept-admission', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'student') {
      return res.status(403).json({ success: false, message: 'Student access required' });
    }

    const { courseId } = req.body;

    if (!courseId) {
      return res.status(400).json({ success: false, message: 'Course ID is required' });
    }

    const appSnapshot = await db.collection('applications')
      .where('studentEmail', '==', req.user.email)
      .where('courseId', '==', courseId)
      .where('status', '==', 'admitted')
      .get();

    if (appSnapshot.empty) {
      return res.status(404).json({ success: false, message: 'Admission not found or already processed' });
    }

    const otherAdmissions = await db.collection('applications')
      .where('studentEmail', '==', req.user.email)
      .where('status', '==', 'admitted')
      .get();

    const batch = db.batch();
    otherAdmissions.forEach(doc => {
      if (doc.data().courseId !== courseId) {
        batch.update(doc.ref, { status: 'rejected' });
      } else {
        batch.update(doc.ref, { status: 'accepted' });
      }
    });

    await batch.commit();

    res.json({ success: true, message: 'Admission accepted successfully' });
  } catch (error) {
    console.error('❌ Accept admission error:', error);
    res.status(500).json({ success: false, message: 'Failed to accept admission' });
  }
});

// ========== COURSE ENDPOINTS ==========
app.get('/api/courses', async (req, res) => {
  try {
    const coursesSnapshot = await db.collection('courses').where('status', '==', 'active').get();
    
    const courses = [];
    
    for (const doc of coursesSnapshot.docs) {
      const course = doc.data();
      
      if (course.institutionId) {
        const institutionDoc = await db.collection('institutions').doc(course.institutionId).get();
        if (institutionDoc.exists) {
          course.institutionName = institutionDoc.data().name;
        } else {
          course.institutionName = 'Educational Institution';
        }
      } else {
        course.institutionName = 'Educational Institution';
      }
      
      courses.push(course);
    }

    res.json({ success: true, courses });
  } catch (error) {
    console.error('❌ Fetch courses error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch courses' });
  }
});

// ========== APPLICATION ENDPOINTS ==========
app.post('/api/applications', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'student') {
      return res.status(403).json({ success: false, message: 'Only students can apply' });
    }

    const { courseId, academicResults, personalStatement } = req.body;
    
    if (!courseId || !academicResults) {
      return res.status(400).json({ 
        success: false, 
        message: 'Course ID and academic results are required' 
      });
    }

    const courseDoc = await db.collection('courses').doc(courseId).get();
    if (!courseDoc.exists) {
      return res.status(404).json({ success: false, message: 'Course not found' });
    }
    const course = courseDoc.data();

    let institutionName = 'Educational Institution';
    if (course.institutionId) {
      const institutionDoc = await db.collection('institutions').doc(course.institutionId).get();
      if (institutionDoc.exists) {
        institutionName = institutionDoc.data().name;
      }
    }

    const appsSnapshot = await db.collection('applications')
      .where('studentEmail', '==', req.user.email)
      .where('institutionId', '==', course.institutionId)
      .get();

    if (appsSnapshot.size >= 2) {
      return res.status(400).json({ 
        success: false, 
        message: 'Maximum 2 applications per institution allowed' 
      });
    }

    const existingApp = await db.collection('applications')
      .where('studentEmail', '==', req.user.email)
      .where('courseId', '==', courseId)
      .get();

    if (!existingApp.empty) {
      return res.status(400).json({ 
        success: false, 
        message: 'Already applied to this course' 
      });
    }

    const meetsRequirements = checkCourseRequirements(course, academicResults);

    if (!meetsRequirements) {
      return res.status(400).json({ 
        success: false, 
        message: 'You do not meet the course requirements. Please check the required subjects and minimum grades.' 
      });
    }

    const applicationData = {
      id: 'app_' + Date.now(),
      studentEmail: req.user.email,
      studentName: req.user.name,
      courseId,
      courseName: course.name,
      institutionId: course.institutionId,
      institutionName: institutionName,
      academicResults,
      personalStatement: personalStatement || '',
      status: 'pending',
      appliedAt: admin.firestore.FieldValue.serverTimestamp(),
      score: calculateApplicationScore(academicResults)
    };

    await db.collection('applications').doc(applicationData.id).set(applicationData);

    res.status(201).json({ 
      success: true, 
      message: 'Application submitted successfully',
      application: applicationData 
    });
  } catch (error) {
    console.error('❌ Application error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Application failed. Please try again.' 
    });
  }
});

// ========== JOB ENDPOINTS ==========
app.get('/api/jobs', async (req, res) => {
  try {
    const jobsSnapshot = await db.collection('jobs')
      .where('status', '==', 'active')
      .get();
    
    const jobs = [];
    jobsSnapshot.forEach(doc => {
      jobs.push(doc.data());
    });

    res.json({ success: true, jobs });
  } catch (error) {
    console.error('❌ Fetch jobs error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch jobs' });
  }
});

// ========== ADMIN ENDPOINTS ==========
app.get('/api/admin/dashboard', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      console.log('❌ Admin access denied for user:', req.user.email, 'Role:', req.user.role);
      return res.status(403).json({ success: false, message: 'Admin access required' });
    }

    console.log('🔍 Fetching admin dashboard data for:', req.user.email);

    const [
      usersSnapshot,
      institutionsSnapshot,
      companiesSnapshot,
      applicationsSnapshot,
      jobsSnapshot
    ] = await Promise.all([
      db.collection('users').get(),
      db.collection('institutions').get(),
      db.collection('companies').get(),
      db.collection('applications').get(),
      db.collection('jobs').get()
    ]);

    const users = usersSnapshot.docs.map(doc => doc.data());
    const institutions = institutionsSnapshot.docs.map(doc => doc.data());
    const companies = companiesSnapshot.docs.map(doc => doc.data());

    // Calculate pending counts
    const pendingInstitutions = institutions.filter(inst => inst.status === 'pending').length;
    const pendingCompanies = companies.filter(comp => comp.status === 'pending').length;

    const stats = {
      totalUsers: users.length,
      totalInstitutions: institutions.length,
      totalCompanies: companies.length,
      totalApplications: applicationsSnapshot.size,
      totalJobs: jobsSnapshot.size,
      pendingInstitutions: pendingInstitutions,
      pendingCompanies: pendingCompanies
    };

    console.log('📊 Admin dashboard stats:', stats);

    res.json({ 
      success: true, 
      stats,
      message: 'Dashboard data fetched successfully'
    });
  } catch (error) {
    console.error('❌ Admin dashboard error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to fetch dashboard data',
      error: error.message 
    });
  }
});

app.get('/api/admin/institutions', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Admin access required' });
    }

    const institutionsSnapshot = await db.collection('institutions').get();
    const institutions = institutionsSnapshot.docs.map(doc => doc.data());

    console.log(`📊 Found ${institutions.length} institutions`);

    res.json({ success: true, institutions });
  } catch (error) {
    console.error('❌ Fetch institutions error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch institutions' });
  }
});

app.get('/api/admin/companies', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Admin access required' });
    }

    const companiesSnapshot = await db.collection('companies').get();
    const companies = companiesSnapshot.docs.map(doc => doc.data());

    console.log(`📊 Found ${companies.length} companies`);

    res.json({ success: true, companies });
  } catch (error) {
    console.error('❌ Fetch companies error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch companies' });
  }
});

app.post('/api/admin/institutions', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Admin access required' });
    }

    const { name, email, location, description, contact } = req.body;

    if (!name || !email) {
      return res.status(400).json({ success: false, message: 'Name and email are required' });
    }

    const institutionData = {
      id: 'inst_' + Date.now(),
      name,
      email,
      location,
      description,
      contact,
      status: 'active',
      createdAt: admin.firestore.FieldValue.serverTimestamp()
    };

    await db.collection('institutions').doc(institutionData.id).set(institutionData);

    // Also create a user account for the institution
    const hashedPassword = await bcrypt.hash('temp123', 12);
    await db.collection('users').doc(email).set({
      email,
      password: hashedPassword,
      role: 'institute',
      institutionName: name,
      institutionId: institutionData.id,
      isVerified: true,
      status: 'active',
      createdAt: admin.firestore.FieldValue.serverTimestamp()
    });

    console.log('✅ Institution added:', institutionData.name);

    res.status(201).json({ 
      success: true, 
      message: 'Institution added successfully',
      institution: institutionData 
    });
  } catch (error) {
    console.error('❌ Add institution error:', error);
    res.status(500).json({ success: false, message: 'Failed to add institution' });
  }
});

app.post('/api/admin/courses', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Admin access required' });
    }

    const { name, faculty, duration, requirements, description, capacity, institutionId, requiredSubjects } = req.body;

    if (!name || !faculty || !institutionId) {
      return res.status(400).json({ success: false, message: 'Name, faculty, and institution are required' });
    }

    const courseData = {
      id: 'course_' + Date.now(),
      institutionId,
      name,
      faculty,
      duration,
      requirements,
      description,
      capacity: parseInt(capacity) || 50,
      requiredSubjects: requiredSubjects || [],
      status: 'active',
      createdAt: admin.firestore.FieldValue.serverTimestamp()
    };

    await db.collection('courses').doc(courseData.id).set(courseData);

    console.log('✅ Course added:', courseData.name);

    res.status(201).json({ 
      success: true, 
      message: 'Course added successfully',
      course: courseData 
    });
  } catch (error) {
    console.error('❌ Add course error:', error);
    res.status(500).json({ success: false, message: 'Failed to add course' });
  }
});

app.put('/api/admin/institutions/:id/status', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Admin access required' });
    }

    const { id } = req.params;
    const { status } = req.body;

    await db.collection('institutions').doc(id).update({
      status,
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });

    console.log(`✅ Institution ${id} status updated to: ${status}`);

    res.json({ success: true, message: `Institution ${status} successfully` });
  } catch (error) {
    console.error('❌ Update institution status error:', error);
    res.status(500).json({ success: false, message: 'Failed to update institution status' });
  }
});

app.put('/api/admin/companies/:email/status', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Admin access required' });
    }

    const { email } = req.params;
    const { status } = req.body;

    await db.collection('companies').doc(email).update({
      status,
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });

    // Also update user status
    await db.collection('users').doc(email).update({
      status,
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });

    console.log(`✅ Company ${email} status updated to: ${status}`);

    res.json({ success: true, message: `Company ${status} successfully` });
  } catch (error) {
    console.error('❌ Update company status error:', error);
    res.status(500).json({ success: false, message: 'Failed to update company status' });
  }
});

// ========== ERROR HANDLING ==========
app.use((error, req, res, next) => {
  console.error('❌ Unhandled error:', error);
  res.status(500).json({ 
    success: false, 
    message: 'Internal server error' 
  });
});

app.use('/api/*', (req, res) => {
  res.status(404).json({ 
    success: false, 
    message: 'API endpoint not found',
    path: req.originalUrl
  });
});

// ========== START SERVER ==========
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📚 Health Check: http://localhost:${PORT}/api/health`);
  console.log(`🔐 API Base: http://localhost:${PORT}/api`);
  console.log(`⚡ Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🔥 Firebase Project: ${process.env.FIREBASE_PROJECT_ID}`);
  console.log(`👑 Admin Login: admin@careerplatform.com / admin123`);
  console.log(`🏢 Company endpoints: /api/companies/*`);
  console.log(`🏫 Institution endpoints: /api/institutions/*`);
  console.log(`🎓 Student endpoints: /api/students/*`);
  console.log(`💼 Job endpoints: /api/jobs/*`);
});