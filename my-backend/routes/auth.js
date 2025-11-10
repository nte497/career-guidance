const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { db } = require('../config/firebase');
const { validateEmail, validatePassword } = require('../utils/validators');

const router = express.Router();

// Register user
router.post('/register', async (req, res) => {
  try {
    const { email, password, role, name, institutionName, companyName } = req.body;

    // Validation
    if (!validateEmail(email)) {
      return res.status(400).json({ message: 'Invalid email format' });
    }

    if (!validatePassword(password)) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    // Check if user already exists
    const userRef = db.collection('users').doc(email);
    const userDoc = await userRef.get();

    if (userDoc.exists) {
      return res.status(400).json({ message: 'User already exists' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // Create user
    const userData = {
      email,
      password: hashedPassword,
      role,
      name: role === 'student' ? name : null,
      institutionName: role === 'institute' ? institutionName : null,
      companyName: role === 'company' ? companyName : null,
      isVerified: false,
      verificationToken: Math.random().toString(36).substring(7),
      createdAt: new Date()
    };

    await userRef.set(userData);

    // Create profile based on role
    if (role === 'student') {
      await db.collection('students').doc(email).set({
        email,
        name,
        personalInfo: {},
        academicHistory: [],
        applications: [],
        status: 'active',
        createdAt: new Date()
      });
    } else if (role === 'institute') {
      await db.collection('institutions').doc(email).set({
        email,
        name: institutionName,
        status: 'pending',
        faculties: [],
        profile: {},
        createdAt: new Date()
      });
    } else if (role === 'company') {
      await db.collection('companies').doc(email).set({
        email,
        name: companyName,
        status: 'pending',
        profile: {},
        jobs: [],
        createdAt: new Date()
      });
    }

    // Send verification email (simulated)
    console.log(`Verification token for ${email}: ${userData.verificationToken}`);

    res.status(201).json({ 
      message: 'User registered successfully. Please verify your email.',
      verificationToken: userData.verificationToken // Remove in production
    });

  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ message: 'Registration failed' });
  }
});

// Verify email
router.post('/verify-email', async (req, res) => {
  try {
    const { email, token } = req.body;

    const userRef = db.collection('users').doc(email);
    const userDoc = await userRef.get();

    if (!userDoc.exists) {
      return res.status(404).json({ message: 'User not found' });
    }

    const userData = userDoc.data();

    if (userData.verificationToken !== token) {
      return res.status(400).json({ message: 'Invalid verification token' });
    }

    await userRef.update({
      isVerified: true,
      verificationToken: null
    });

    res.json({ message: 'Email verified successfully' });

  } catch (error) {
    console.error('Verification error:', error);
    res.status(500).json({ message: 'Verification failed' });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    const userRef = db.collection('users').doc(email);
    const userDoc = await userRef.get();

    if (!userDoc.exists) {
      return res.status(404).json({ message: 'User not found' });
    }

    const userData = userDoc.data();

    if (!userData.isVerified) {
      return res.status(400).json({ message: 'Please verify your email first' });
    }

    const isPasswordValid = await bcrypt.compare(password, userData.password);

    if (!isPasswordValid) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    // Check account status based on role
    if (userData.role === 'institute') {
      const institutionDoc = await db.collection('institutions').doc(email).get();
      if (institutionDoc.data().status !== 'approved') {
        return res.status(400).json({ message: 'Institution account pending approval' });
      }
    } else if (userData.role === 'company') {
      const companyDoc = await db.collection('companies').doc(email).get();
      if (companyDoc.data().status !== 'approved') {
        return res.status(400).json({ message: 'Company account pending approval' });
      }
    }

    const token = jwt.sign(
      { email: userData.email, role: userData.role },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      token,
      user: {
        email: userData.email,
        role: userData.role,
        name: userData.name || userData.institutionName || userData.companyName
      }
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Login failed' });
  }
});

module.exports = router;