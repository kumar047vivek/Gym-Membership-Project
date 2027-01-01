const Member = require('../models/Member');

/**
 * Generates a unique human-readable member code (e.g., FT-0001).
 * Finds the highest existing numeric suffix and increments safely.
 */
const generateMemberCode = async (session = null) => {
  const query = Member.findOne({ memberCode: /^FT-\d+$/ })
    .sort({ memberCode: -1 })
    .select('memberCode')
    .lean();

  if (session) {
    query.session(session);
  }

  const lastMember = await query;
  let nextNum = 1;

  if (lastMember && lastMember.memberCode) {
    const match = lastMember.memberCode.match(/^FT-(\d+)$/);
    if (match) {
      nextNum = parseInt(match[1], 10) + 1;
    }
  }

  // Handle possible gaps/collisions over 9999 digits gracefully
  const digits = Math.max(4, String(nextNum).length);
  return `FT-${String(nextNum).padStart(digits, '0')}`;
};

module.exports = generateMemberCode;
