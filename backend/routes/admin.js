const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { authenticateToken, requireRole } = require('../middleware/auth');

// Apply admin auth to all routes in this file
router.use(authenticateToken);
router.use(requireRole('admin'));

// 1. Get Platform Statistics
router.get('/stats', async (req, res) => {
  try {
    // Total users breakdown
    const [userCounts] = await db.query(
      `SELECT role, COUNT(*) as count FROM users GROUP BY role`
    );

    const stats = {
      donors: 0,
      hospitals: 0,
      admins: 0,
      total_users: 0,
      total_requests: 0,
      active_requests: 0,
      resolved_requests: 0,
      matches: {
        pending: 0,
        accepted: 0,
        rejected: 0,
        total: 0
      }
    };

    userCounts.forEach(row => {
      if (row.role === 'donor') stats.donors = row.count;
      else if (row.role === 'hospital') stats.hospitals = row.count;
      else if (row.role === 'admin') stats.admins = row.count;
      stats.total_users += row.count;
    });

    // Request counts
    const [requestCounts] = await db.query(
      `SELECT status, COUNT(*) as count FROM emergency_requests GROUP BY status`
    );

    requestCounts.forEach(row => {
      if (row.status === 'active') stats.active_requests = row.count;
      else if (row.status === 'resolved') stats.resolved_requests = row.count;
      stats.total_requests += row.count;
    });
    stats.total_requests = stats.active_requests + stats.resolved_requests;

    // Match counts
    const [matchCounts] = await db.query(
      `SELECT status, COUNT(*) as count FROM matches GROUP BY status`
    );

    matchCounts.forEach(row => {
      if (row.status === 'pending') stats.matches.pending = row.count;
      else if (row.status === 'accepted') stats.matches.accepted = row.count;
      else if (row.status === 'rejected') stats.matches.rejected = row.count;
      stats.matches.total += row.count;
    });

    // Recent system activities
    const [activities] = await db.query(
      `SELECT m.id as match_id, m.status as match_status, m.updated_at,
              r.blood_group, r.city, r.urgency,
              h.username as hospital_name, d.username as donor_name
       FROM matches m
       JOIN emergency_requests r ON m.request_id = r.id
       JOIN users h ON r.hospital_id = h.id
       JOIN users d ON m.donor_id = d.id
       ORDER BY m.updated_at DESC LIMIT 15`
    );

    res.json({
      stats,
      activities
    });
  } catch (error) {
    console.error('Fetch admin stats error:', error.message);
    res.status(500).json({ message: 'Server error retrieving system stats.' });
  }
});

module.exports = router;
