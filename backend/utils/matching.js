/**
 * Blood Compatibility Matching Engine
 * 
 * Rules for Red Blood Cell Compatibility:
 * Recipient (Request) <- Donor (Available Donors)
 */
const COMPATIBILITY_MAP = {
  'O-': ['O-'],
  'O+': ['O-', 'O+'],
  'A-': ['O-', 'A-'],
  'A+': ['O-', 'O+', 'A-', 'A+'],
  'B-': ['O-', 'B-'],
  'B+': ['O-', 'O+', 'B-', 'B+'],
  'AB-': ['O-', 'A-', 'B-', 'AB-'],
  'AB+': ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+']
};

/**
 * Checks if a donor's blood group is compatible with the recipient's blood group.
 * @param {string} donorBlood - Donor's blood type (e.g. 'O+', 'AB-')
 * @param {string} recipientBlood - Recipient's blood type (e.g. 'A-', 'O-')
 * @returns {boolean} - true if compatible, false otherwise
 */
function isBloodCompatible(donorBlood, recipientBlood) {
  if (!donorBlood || !recipientBlood) return false;
  
  const donor = donorBlood.trim().toUpperCase();
  const recipient = recipientBlood.trim().toUpperCase();
  
  const compatibleDonors = COMPATIBILITY_MAP[recipient];
  if (!compatibleDonors) {
    // Fallback to exact match if group is unrecognized
    return donor === recipient;
  }
  
  return compatibleDonors.includes(donor);
}

/**
 * Returns list of compatible donor blood groups for a given recipient blood group.
 * @param {string} recipientBlood 
 * @returns {string[]}
 */
function getCompatibleDonorGroups(recipientBlood) {
  if (!recipientBlood) return [];
  const recipient = recipientBlood.trim().toUpperCase();
  return COMPATIBILITY_MAP[recipient] || [recipient];
}

module.exports = {
  isBloodCompatible,
  getCompatibleDonorGroups,
  COMPATIBILITY_MAP
};
