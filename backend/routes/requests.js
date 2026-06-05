const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { authenticateToken, requireRole } = require('../middleware/auth');
const { getCompatibleDonorGroups } = require('../utils/matching');
const { sendEmergencyEmail } = require('../utils/email');

// 1. Hospital: Create Emergency Blood Request
router.post('/', authenticateToken, requireRole('hospital'), async (req, res) => {
  const { blood_group, city, urgency } = req.body;

  if (!blood_group || !city || !urgency) {
    return res.status(400).json({ message: 'Blood group, city, and urgency level are required.' });
  }

  if (!['low', 'medium', 'high', 'critical'].includes(urgency)) {
    return res.status(400).json({ message: 'Invalid urgency level.' });
  }

  try {
    // A. Insert emergency request
    const [requestResult] = await db.query(
      'INSERT INTO emergency_requests (hospital_id, blood_group, city, urgency, status) VALUES (?, ?, ?, ?, "active")',
      [req.user.id, blood_group.trim().toUpperCase(), city.trim(), urgency]
    );
    const requestId = requestResult.insertId;

    // B. Find matching donors
    // Matching logic: same city, availability = true, and compatible blood groups
    const compatibleGroups = getCompatibleDonorGroups(blood_group);
    
    // We fetch available donors in the same city with compatible blood groups
    const [matchingDonors] = await db.query(
      'SELECT id, username, email, blood_group, city FROM users WHERE role = "donor" AND availability = 1 AND LOWER(city) = LOWER(?) AND blood_group IN (?)',
      [city.trim(), compatibleGroups]
    );

    // C. Insert matches into DB and emit real-time notifications
    const matchesCreated = [];
    if (matchingDonors.length > 0) {
      const matchValues = matchingDonors.map(donor => [requestId, donor.id, 'pending']);
      
      // mysql2 bulk insert format: [[val1, val2, val3], [val4, val5, val6]]
      await db.query(
        'INSERT INTO matches (request_id, donor_id, status) VALUES ?',
        [matchValues]
      );

      // Fetch Socket.IO context
      const io = req.app.get('io');
      const onlineUsers = req.app.get('onlineUsers');

      matchingDonors.forEach(donor => {
        matchesCreated.push({
          donor_id: donor.id,
          username: donor.username,
          blood_group: donor.blood_group,
          status: 'pending'
        });

        // Notify matching donor in real-time if they are online
        const donorSocketId = onlineUsers.get(String(donor.id));
        if (donorSocketId) {
          io.to(donorSocketId).emit('new_emergency_request', {
            request_id: requestId,
            hospital_name: req.user.username,
            blood_group: blood_group.toUpperCase(),
            city: city,
            urgency: urgency,
            created_at: new Date()
          });
        }

        // Email matching donor asynchronously using Nodemailer
        sendEmergencyEmail(
          donor.email,
          donor.username,
          req.user.username,
          blood_group,
          city,
          urgency
        ).catch(err => {
          console.error(`Error sending match email asynchronously to ${donor.email}:`, err.message);
        });
      });
    }

    res.status(201).json({
      message: 'Emergency request created successfully.',
      request: {
        id: requestId,
        blood_group,
        city,
        urgency,
        status: 'active',
        created_at: new Date()
      },
      matches: matchesCreated,
      matched_count: matchingDonors.length
    });
  } catch (error) {
    console.error('Create request error:', error.message);
    res.status(500).json({ message: 'Server error creating request.', error: error.message });
  }
});

// 2. Hospital: Retrieve All Requests & Matches Created by Hospital
router.get('/hospital', authenticateToken, requireRole('hospital'), async (req, res) => {
  try {
    // Get all requests
    const [requests] = await db.query(
      'SELECT id, blood_group, city, urgency, status, created_at FROM emergency_requests WHERE hospital_id = ? ORDER BY created_at DESC',
      [req.user.id]
    );

    if (requests.length === 0) {
      return res.json({ requests: [] });
    }

    // Get all matches for these requests
    const [matches] = await db.query(
      `SELECT m.id as match_id, m.request_id, m.status as match_status, m.updated_at,
              u.id as donor_id, u.username as donor_name, u.email as donor_email, u.blood_group as donor_blood, u.city as donor_city
       FROM matches m
       JOIN users u ON m.donor_id = u.id
       JOIN emergency_requests r ON m.request_id = r.id
       WHERE r.hospital_id = ?`,
      [req.user.id]
    );

    // Group matches under requests
    const requestsWithMatches = requests.map(reqItem => {
      const itemMatches = matches
        .filter(m => m.request_id === reqItem.id)
        .map(m => ({
          match_id: m.match_id,
          status: m.match_status,
          updated_at: m.updated_at,
          donor: {
            id: m.donor_id,
            username: m.donor_name,
            email: m.donor_email,
            blood_group: m.donor_blood,
            city: m.donor_city
          }
        }));

      return {
        ...reqItem,
        matches: itemMatches
      };
    });

    res.json({ requests: requestsWithMatches });
  } catch (error) {
    console.error('Fetch hospital requests error:', error.message);
    res.status(500).json({ message: 'Server error retrieving requests.' });
  }
});

// 3. Donor: Retrieve All Emergency Request Matches Sent to Donor
router.get('/donor', authenticateToken, requireRole('donor'), async (req, res) => {
  try {
    const [matches] = await db.query(
      `SELECT m.id as match_id, m.status as match_status, m.created_at as matched_at,
              r.id as request_id, r.blood_group as requested_blood, r.city as requested_city, r.urgency, r.status as request_status, r.created_at as requested_at,
              u.username as hospital_name, u.email as hospital_email
       FROM matches m
       JOIN emergency_requests r ON m.request_id = r.id
       JOIN users u ON r.hospital_id = u.id
       WHERE m.donor_id = ?
       ORDER BY r.created_at DESC`,
      [req.user.id]
    );

    res.json({ matches });
  } catch (error) {
    console.error('Fetch donor matches error:', error.message);
    res.status(500).json({ message: 'Server error retrieving emergency requests.' });
  }
});

// 4. Donor: Accept or Reject Request Match
router.post('/match/:matchId/respond', authenticateToken, requireRole('donor'), async (req, res) => {
  const { matchId } = req.params;
  const { status } = req.body; // 'accepted' or 'rejected'

  if (!status || !['accepted', 'rejected'].includes(status)) {
    return res.status(400).json({ message: 'Valid status ("accepted" or "rejected") is required.' });
  }

  try {
    // Verify the match belongs to the current donor
    const [matches] = await db.query(
      'SELECT m.*, r.hospital_id, u.username as donor_name, u.email as donor_email, u.blood_group as donor_blood, u.city as donor_city FROM matches m JOIN emergency_requests r ON m.request_id = r.id JOIN users u ON m.donor_id = u.id WHERE m.id = ? AND m.donor_id = ?',
      [matchId, req.user.id]
    );

    if (matches.length === 0) {
      return res.status(404).json({ message: 'Match request not found or unauthorized.' });
    }

    const matchInfo = matches[0];

    // Update match status
    await db.query(
      'UPDATE matches SET status = ? WHERE id = ?',
      [status, matchId]
    );

    // Notify the hospital in real-time
    const io = req.app.get('io');
    const onlineUsers = req.app.get('onlineUsers');
    const hospitalSocketId = onlineUsers.get(String(matchInfo.hospital_id));

    if (hospitalSocketId) {
      io.to(hospitalSocketId).emit('donor_match_response', {
        match_id: parseInt(matchId),
        request_id: matchInfo.request_id,
        status: status,
        donor: {
          id: req.user.id,
          username: matchInfo.donor_name,
          email: matchInfo.donor_email,
          blood_group: matchInfo.donor_blood,
          city: matchInfo.donor_city
        }
      });
    }

    res.json({
      message: `Request successfully ${status}.`,
      match_id: parseInt(matchId),
      status
    });
  } catch (error) {
    console.error('Respond to match error:', error.message);
    res.status(500).json({ message: 'Server error responding to match request.' });
  }
});

// 5. Hospital: Resolve Emergency Request (close it)
router.put('/:requestId/resolve', authenticateToken, requireRole('hospital'), async (req, res) => {
  const { requestId } = req.params;

  try {
    const [result] = await db.query(
      'UPDATE emergency_requests SET status = "resolved" WHERE id = ? AND hospital_id = ?',
      [requestId, req.user.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Request not found or unauthorized.' });
    }

    res.json({ message: 'Emergency request marked as resolved.', request_id: parseInt(requestId) });
  } catch (error) {
    console.error('Resolve request error:', error.message);
    res.status(500).json({ message: 'Server error resolving request.' });
  }
});

module.exports = router;
