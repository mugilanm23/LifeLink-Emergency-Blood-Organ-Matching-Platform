const nodemailer = require('nodemailer');
require('dotenv').config();

let transporter = null;
let testAccount = null;

/**
 * Initializes the Nodemailer transporter.
 * If SMTP credentials are not configured, it spawns a temporary Ethereal test account.
 */
async function getTransporter() {
  if (transporter) {
    return transporter;
  }

  const host = process.env.SMTP_HOST || 'smtp.ethereal.email';
  const port = parseInt(process.env.SMTP_PORT || '587');
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (user && pass) {
    console.log(`Using custom SMTP configuration: ${host}:${port}`);
    transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465, // true for port 465, false for others
      auth: {
        user,
        pass,
      },
    });
  } else {
    try {
      console.log('No SMTP credentials in .env. Creating dynamic Ethereal test mail account...');
      testAccount = await nodemailer.createTestAccount();
      console.log(`Ethereal Test account generated: ${testAccount.user}`);
      
      transporter = nodemailer.createTransport({
        host: 'smtp.ethereal.email',
        port: 587,
        secure: false,
        auth: {
          user: testAccount.user,
          pass: testAccount.pass,
        },
      });
    } catch (err) {
      console.error('Failed to create Ethereal test email account:', err.message);
      throw err;
    }
  }

  return transporter;
}

/**
 * Sends a high-priority emergency blood matching alert email to a donor.
 */
async function sendEmergencyEmail(donorEmail, donorName, hospitalName, bloodGroup, city, urgency) {
  try {
    const mailTransporter = await getTransporter();
    const fromAddress = process.env.SMTP_FROM || '"LifeLink Network" <no-reply@lifelink.com>';
    
    const urgencyColors = {
      low: '#3b82f6',
      medium: '#f59e0b',
      high: '#ef4444',
      critical: '#e50914'
    };
    const urgencyColor = urgencyColors[urgency.toLowerCase()] || '#e50914';

    const mailOptions = {
      from: fromAddress,
      to: donorEmail,
      subject: `🔴 URGENT: Emergency ${bloodGroup.toUpperCase()} Match Request in ${city}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e1e4e8; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.08);">
          <div style="background-color: #0e1117; padding: 24px; text-align: center; border-bottom: 3px solid #e50914;">
            <h1 style="color: #ffffff; margin: 0; font-size: 24px; letter-spacing: -0.02em;">LifeLink Network</h1>
            <span style="color: #e50914; font-weight: bold; text-transform: uppercase; font-size: 11px; letter-spacing: 0.1em;">Emergency Alert System</span>
          </div>
          <div style="padding: 24px; background-color: #ffffff; color: #1f2937;">
            <p style="font-size: 16px; line-height: 1.5;">Dear <strong>${donorName}</strong>,</p>
            <p style="font-size: 15px; line-height: 1.5; color: #4b5563;">
              You have been matched by our real-time emergency matching system for a critical blood request. A patient requires your compatible blood type nearby.
            </p>
            
            <div style="background-color: #f9fafb; border: 1px solid #e5e7eb; border-radius: 8px; padding: 18px; margin: 24px 0;">
              <table style="width: 100%; border-collapse: collapse;">
                <tr>
                  <td style="padding: 6px 0; font-size: 14px; color: #6b7280; font-weight: 600; width: 130px;">HOSPITAL:</td>
                  <td style="padding: 6px 0; font-size: 15px; color: #1f2937; font-weight: bold;">${hospitalName}</td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; font-size: 14px; color: #6b7280; font-weight: 600;">BLOOD GROUP:</td>
                  <td style="padding: 6px 0; font-size: 16px; color: #e50914; font-weight: bold;">${bloodGroup.toUpperCase()}</td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; font-size: 14px; color: #6b7280; font-weight: 600;">LOCATION CITY:</td>
                  <td style="padding: 6px 0; font-size: 15px; color: #1f2937;">${city}</td>
                </tr>
                <tr>
                  <td style="padding: 6px 0; font-size: 14px; color: #6b7280; font-weight: 600;">URGENCY:</td>
                  <td style="padding: 6px 0; font-size: 14px; color: ${urgencyColor}; font-weight: bold; text-transform: uppercase;">
                    <span style="background-color: ${urgencyColor}12; padding: 2px 8px; border-radius: 12px; border: 1px solid ${urgencyColor}33;">
                      ${urgency}
                    </span>
                  </td>
                </tr>
              </table>
            </div>

            <p style="font-size: 14px; color: #4b5563; line-height: 1.5;">
              Please log in to your LifeLink dashboard immediately to accept or decline this emergency request. Accepting this request will reveal your contact information to the hospital staff.
            </p>

            <div style="text-align: center; margin: 28px 0;">
              <a href="http://localhost:5173" style="background-color: #e50914; color: #ffffff; text-decoration: none; padding: 12px 28px; font-weight: bold; border-radius: 6px; display: inline-block; box-shadow: 0 4px 6px rgba(229,9,20,0.15);">
                Respond to Emergency Alert
              </a>
            </div>
            
            <hr style="border: 0; border-top: 1px solid #e5e7eb; margin: 24px 0;" />
            <p style="font-size: 11px; color: #9ca3af; text-align: center; margin: 0;">
              You received this high-priority email because you are registered as an active donor on the LifeLink Network platform. To disable notifications, toggle off your donor availability status.
            </p>
          </div>
        </div>
      `
    };

    const info = await mailTransporter.sendMail(mailOptions);
    console.log(`[Email Sent] Matched donor alert sent to ${donorEmail}. Message ID: ${info.messageId}`);
    
    // Print test preview link to console if using ethereal test account
    if (testAccount) {
      console.log(`✉️ [Test Email Preview URL]: ${nodemailer.getTestMessageUrl(info)}`);
    }
    return true;
  } catch (error) {
    console.error(`[Email Failed] Could not email matched donor (${donorEmail}):`, error.message);
    return false;
  }
}

module.exports = {
  sendEmergencyEmail
};
