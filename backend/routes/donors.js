const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { authenticateToken, requireRole } = require('../middleware/auth');

// Apply donor auth to all routes in this file
router.use(authenticateToken);
router.use(requireRole('donor'));

// 1. Toggle Donor Availability
router.put('/availability', async (req, res) => {
  const { availability } = req.body;

  if (availability === undefined || typeof availability !== 'boolean') {
    return res.status(400).json({ message: 'Availability boolean value is required.' });
  }

  try {
    await db.query(
      'UPDATE users SET availability = ? WHERE id = ?',
      [availability ? 1 : 0, req.user.id]
    );

    res.json({
      message: `Availability updated to ${availability ? 'Available' : 'Unavailable'}.`,
      availability
    });
  } catch (error) {
    console.error('Update availability error:', error.message);
    res.status(500).json({ message: 'Server error updating availability status.' });
  }
});

// 2. Update Donor Profile (Blood Group & City)
router.put('/profile', async (req, res) => {
  const { blood_group, city } = req.body;

  if (!blood_group || !city) {
    return res.status(400).json({ message: 'Blood group and city are required.' });
  }

  try {
    await db.query(
      'UPDATE users SET blood_group = ?, city = ? WHERE id = ?',
      [blood_group, city, req.user.id]
    );

    res.json({
      message: 'Profile updated successfully.',
      blood_group,
      city
    });
  } catch (error) {
    console.error('Update profile error:', error.message);
    res.status(500).json({ message: 'Server error updating donor profile.' });
  }
});

module.exports = router;
