const express = require('express');
const { db } = require('../config/firebase');
const auth = require('../middleware/auth');

const router = express.Router();

// Get student profile
router.get('/profile', auth, async (req, res) => {
  try {
    const studentDoc = await db.collection('students').doc(req.user.email).get();
    
    if (!studentDoc.exists) {
      return res.status(404).json({ message: 'Student profile not found' });
    }

    res.json(studentDoc.data());
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ message: 'Failed to fetch profile' });
  }
});

// Update student profile
router.put('/profile', auth, async (req, res) => {
  try {
    const { personalInfo, academicHistory } = req.body;

    await db.collection('students').doc(req.user.email).update({
      personalInfo,
      academicHistory,
      updatedAt: new Date()
    });

    res.json({ message: 'Profile updated successfully' });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ message: 'Failed to update profile' });
  }
});

// Get available courses
router.get('/courses', auth, async (req, res) => {
  try {
    const coursesSnapshot = await db.collection('courses')
      .where('status', '==', 'active')
      .get();

    const courses = [];
    coursesSnapshot.forEach(doc => {
      courses.push({ id: doc.id, ...doc.data() });
    });

    res.json(courses);
  } catch (error) {
    console.error('Get courses error:', error);
    res.status(500).json({ message: 'Failed to fetch courses' });
  }
});

// Apply for course
router.post('/apply', auth, async (req, res) => {
  try {
    const { courseId, institutionId, documents } = req.body;
    const studentEmail = req.user.email;

    // Check if student already has 2 applications for this institution
    const applicationsSnapshot = await db.collection('applications')
      .where('studentEmail', '==', studentEmail)
      .where('institutionId', '==', institutionId)
      .get();

    if (applicationsSnapshot.size >= 2) {
      return res.status(400).json({ 
        message: 'Maximum of 2 applications per institution allowed' 
      });
    }

    // Check if already applied to this course
    const existingApplication = await db.collection('applications')
      .where('studentEmail', '==', studentEmail)
      .where('courseId', '==', courseId)
      .get();

    if (!existingApplication.empty) {
      return res.status(400).json({ 
        message: 'Already applied to this course' 
      });
    }

    // Create application
    const applicationId = `${studentEmail}_${courseId}_${Date.now()}`;
    
    await db.collection('applications').doc(applicationId).set({
      applicationId,
      studentEmail,
      courseId,
      institutionId,
      documents,
      status: 'pending',
      appliedAt: new Date()
    });

    // Update student's applications
    const studentRef = db.collection('students').doc(studentEmail);
    await studentRef.update({
      applications: admin.firestore.FieldValue.arrayUnion(applicationId)
    });

    res.json({ message: 'Application submitted successfully' });

  } catch (error) {
    console.error('Application error:', error);
    res.status(500).json({ message: 'Application failed' });
  }
});

// Upload transcript
router.post('/upload-transcript', auth, async (req, res) => {
  try {
    const { transcriptUrl, transcriptName } = req.body;

    const studentRef = db.collection('students').doc(req.user.email);
    
    await studentRef.update({
      transcripts: admin.firestore.FieldValue.arrayUnion({
        url: transcriptUrl,
        name: transcriptName,
        uploadedAt: new Date()
      })
    });

    res.json({ message: 'Transcript uploaded successfully' });
  } catch (error) {
    console.error('Upload transcript error:', error);
    res.status(500).json({ message: 'Failed to upload transcript' });
  }
});

// Get job recommendations
router.get('/jobs/recommended', auth, async (req, res) => {
  try {
    const studentDoc = await db.collection('students').doc(req.user.email).get();
    const studentData = studentDoc.data();

    const jobsSnapshot = await db.collection('jobs')
      .where('status', '==', 'active')
      .get();

    const jobs = [];
    jobsSnapshot.forEach(doc => {
      jobs.push({ id: doc.id, ...doc.data() });
    });

    // Simple matching algorithm
    const recommendedJobs = jobs.filter(job => {
      return matchStudentToJob(studentData, job);
    });

    res.json(recommendedJobs);
  } catch (error) {
    console.error('Get jobs error:', error);
    res.status(500).json({ message: 'Failed to fetch jobs' });
  }
});

// Match student to job function
function matchStudentToJob(student, job) {
  let score = 0;

  // Academic performance matching
  if (student.transcripts && student.transcripts.length > 0) {
    score += 30; // Base score for having transcripts
  }

  // Certificate matching
  if (student.certificates && student.certificates.length > 0) {
    score += student.certificates.length * 5;
  }

  // Work experience matching
  if (student.workExperience && student.workExperience.length > 0) {
    score += student.workExperience.length * 10;
  }

  return score >= 40; // Threshold for recommendation
}

module.exports = router;