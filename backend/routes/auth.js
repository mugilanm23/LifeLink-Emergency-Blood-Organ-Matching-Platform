const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');
const { authenticateToken } = require('../middleware/auth');
require('dotenv').config();

const JWT_SECRET = process.env.JWT_SECRET || 'supersecretlifelinkkey123!@#';

// 1. User Registration
router.post('/register', async (req, res) => {
  const { username, email, password, role, blood_group, city, availability } = req.body;

  if (!username || !email || !password || !role) {
    return res.status(400).json({ message: 'Username, email, password, and role are required.' });
  }

  if (!['donor', 'hospital', 'admin'].includes(role)) {
    return res.status(400).json({ message: 'Invalid role specified.' });
  }

  // If registering as donor, blood group and city are highly recommended
  if (role === 'donor' && (!blood_group || !city)) {
    return res.status(400).json({ message: 'Blood group and city are required for donor registration.' });
  }

  // If registering as hospital, city is required
  if (role === 'hospital' && !city) {
    return res.status(400).json({ message: 'City is required for hospital registration.' });
  }

  try {
    // Check if user already exists
    const [existingUsers] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
    if (existingUsers.length > 0) {
      return res.status(400).json({ message: 'User with this email already exists.' });
    }

    // Hash the password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Save user to database
    // Set availability to true by default for donors, null for others
    const isDonor = role === 'donor';
    const finalAvailability = isDonor ? (availability !== undefined ? availability : true) : null;
    const finalBloodGroup = isDonor ? blood_group : (role === 'admin' ? null : blood_group || null);
    const finalCity = role === 'admin' ? null : city;

    const [insertResult] = await db.query(
      'INSERT INTO users (username, email, password, role, blood_group, city, availability) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [username, email, hashedPassword, role, finalBloodGroup, finalCity, finalAvailability]
    );

    const newUserId = insertResult.insertId;

    // Generate JWT Token
    const userPayload = {
      id: newUserId,
      username,
      email,
      role,
      blood_group: finalBloodGroup,
      city: finalCity,
      availability: finalAvailability
    };
    const token = jwt.sign(userPayload, JWT_SECRET, { expiresIn: '24h' });

    res.status(201).json({
      message: 'User registered successfully.',
      token,
      user: userPayload
    });
  } catch (error) {
    console.error('Registration error:', error.message);
    res.status(500).json({ message: 'Server error during registration.', error: error.message });
  }
});

// 2. User Login
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required.' });
  }

  try {
    // Find user by email
    const [users] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
    if (users.length === 0) {
      return res.status(400).json({ message: 'Invalid email or password.' });
    }

    const user = users[0];

    // Verify password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid email or password.' });
    }

    // Generate JWT Token
    const userPayload = {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
      blood_group: user.blood_group,
      city: user.city,
      availability: user.availability
    };
    const token = jwt.sign(userPayload, JWT_SECRET, { expiresIn: '24h' });

    res.json({
      message: 'Login successful.',
      token,
      user: userPayload
    });
  } catch (error) {
    console.error('Login error:', error.message);
    res.status(500).json({ message: 'Server error during login.', error: error.message });
  }
});

// 3. Get Current User Details
router.get('/me', authenticateToken, async (req, res) => {
  try {
    const [users] = await db.query(
      'SELECT id, username, email, role, blood_group, city, availability, created_at FROM users WHERE id = ?',
      [req.user.id]
    );

    if (users.length === 0) {
      return res.status(404).json({ message: 'User not found.' });
    }

    res.json({ user: users[0] });
  } catch (error) {
    console.error('Get profile error:', error.message);
    res.status(500).json({ message: 'Server error retrieving profile.' });
  }
});

module.exports = router;
