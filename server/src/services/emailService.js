const nodemailer = require('nodemailer');
require('dotenv').config();

let transporter = null;

// Only initialize nodemailer if SMTP credentials exist
const isSmtpConfigured = 
  process.env.SMTP_HOST && 
  process.env.SMTP_USER && 
  process.env.SMTP_PASS && 
  !process.env.SMTP_USER.includes('your_email@gmail.com');

if (isSmtpConfigured) {
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT || '587'),
    secure: process.env.SMTP_PORT === '465', // true for 465, false for other ports
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  });
  
  transporter.verify((err) => {
    if (err) {
      console.warn('Nodemailer SMTP verification failed. Falling back to log-only mode.', err.message);
      transporter = null;
    } else {
      console.log('Nodemailer SMTP transporter verified successfully.');
    }
  });
} else {
  console.log('Nodemailer SMTP is not fully configured. Starting email service in console LOG-ONLY mode.');
}

/**
 * Sends follow-up reminder email.
 */
exports.sendFollowUpReminder = async (toEmail, userName, appDetails) => {
  const subject = `Follow-up Reminder: ${appDetails.role} at ${appDetails.company}`;
  
  const htmlContent = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <title>Follow-up Reminder</title>
        <style>
          body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
            background-color: #0b0f19;
            color: #f3f4f6;
            margin: 0;
            padding: 20px;
          }
          .container {
            max-width: 600px;
            margin: 0 auto;
            background-color: #111827;
            border-radius: 12px;
            border: 1px solid #1f2937;
            padding: 32px;
            box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.5);
          }
          .logo {
            font-size: 20px;
            font-weight: 700;
            color: #6366f1;
            margin-bottom: 24px;
            text-align: center;
            letter-spacing: 0.5px;
          }
          h2 {
            font-size: 24px;
            margin-top: 0;
            color: #ffffff;
            font-weight: 600;
          }
          p {
            line-height: 1.6;
            color: #9ca3af;
            font-size: 16px;
          }
          .card {
            background-color: #1f2937;
            border-left: 4px solid #6366f1;
            padding: 20px;
            border-radius: 0 8px 8px 0;
            margin: 24px 0;
          }
          .card-title {
            font-weight: bold;
            color: #ffffff;
            font-size: 18px;
            margin-bottom: 4px;
          }
          .card-subtitle {
            color: #a5b4fc;
            font-size: 14px;
            margin-bottom: 12px;
          }
          .card-meta {
            font-size: 13px;
            color: #9ca3af;
          }
          .button-container {
            text-align: center;
            margin-top: 32px;
          }
          .btn {
            background-color: #6366f1;
            color: #ffffff !important;
            padding: 12px 28px;
            font-size: 16px;
            font-weight: 500;
            text-decoration: none;
            border-radius: 8px;
            display: inline-block;
            transition: background-color 0.2s;
            box-shadow: 0 4px 6px -1px rgba(99, 102, 241, 0.4);
          }
          .footer {
            margin-top: 40px;
            border-top: 1px solid #1f2937;
            padding-top: 20px;
            text-align: center;
            font-size: 12px;
            color: #4b5563;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="logo">✦ JOB APPLICATION TRACKER</div>
          <h2>Hello, ${userName}!</h2>
          <p>It's been <strong>7 days</strong> since your last action or update on your application for the following role. Reaching out to recruiters is a great way to stay top-of-mind and speed up the process.</p>
          
          <div class="card">
            <div class="card-title">${appDetails.company}</div>
            <div class="card-subtitle">${appDetails.role}</div>
            <div class="card-meta">
              <strong>Status:</strong> ${appDetails.status} | <strong>Applied Date:</strong> ${new Date(appDetails.date_applied).toLocaleDateString()}
            </div>
            ${appDetails.notes ? `<p style="margin-top: 8px; font-style: italic; font-size: 14px; color: #9ca3af;">Notes: "${appDetails.notes}"</p>` : ''}
          </div>
          
          <p>We recommend sending a polite email inquiry to the recruiter or hiring manager to ask about your application status.</p>
          
          <div class="button-container">
            <a href="${process.env.CLIENT_URL || 'http://localhost:5173'}" class="btn">View on Dashboard</a>
          </div>
          
          <div class="footer">
            Sent automatically by your Job Application Tracker background service.<br>
            Modify reminder settings inside your application dashboard.
          </div>
        </div>
      </body>
    </html>
  `;

  if (transporter) {
    try {
      await transporter.sendMail({
        from: process.env.EMAIL_FROM || '"AI Job Tracker" <job-tracker@example.com>',
        to: toEmail,
        subject,
        html: htmlContent
      });
      console.log(`[EMAIL SENT SUCCESS] Follow-up reminder dispatched to ${toEmail} for application ID: ${appDetails.id}`);
      return true;
    } catch (err) {
      console.error(`[EMAIL SEND FAILED] Error sending email to ${toEmail}:`, err.message);
      return false;
    }
  } else {
    // Print clear visual simulation log in developer environment
    console.log('\n=================== SMTP EMAIL EMULATOR ===================');
    console.log(`To: ${toEmail}`);
    console.log(`Subject: ${subject}`);
    console.log(`Content Summary: Reminding ${userName} to follow up on ${appDetails.role} at ${appDetails.company}.`);
    console.log('===========================================================\n');
    return true; // Return true as emulated success
  }
};
