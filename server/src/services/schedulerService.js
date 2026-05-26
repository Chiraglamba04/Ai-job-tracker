const cron = require('node-cron');
const db = require('../db');
const emailService = require('./emailService');

/**
 * Scans the database for job applications matching follow-up criteria:
 * 1. Status is 'Applied' or 'Interview'
 * 2. Inactive (updated_at) for more than 7 days
 * 3. No reminder sent in the last 7 days
 */
const checkReminders = async () => {
  console.log('[SCHEDULER] Initiating scan for application follow-up reminders...');
  
  try {
    const queryText = `
      SELECT a.*, u.email as user_email, u.name as user_name
      FROM applications a
      JOIN users u ON a.user_id = u.id
      WHERE a.status IN ('Applied', 'Interview')
        AND a.updated_at < NOW() - INTERVAL '7 days'
        AND NOT EXISTS (
          SELECT 1 FROM reminders r
          WHERE r.application_id = a.id
            AND r.created_at > NOW() - INTERVAL '7 days'
        )
    `;
    
    const result = await db.query(queryText);
    const eligibleApps = result.rows;
    
    console.log(`[SCHEDULER] Found ${eligibleApps.length} applications requiring follow-up reminders.`);
    
    for (const app of eligibleApps) {
      console.log(`[SCHEDULER] Application ID ${app.id} (${app.role} at ${app.company}) requires reminder.`);
      
      const appDetails = {
        id: app.id,
        company: app.company,
        role: app.role,
        status: app.status,
        date_applied: app.date_applied,
        notes: app.notes
      };
      
      // Dispatch the notification
      const emailSent = await emailService.sendFollowUpReminder(
        app.user_email,
        app.user_name || 'Job Seeker',
        appDetails
      );
      
      if (emailSent) {
        // Record reminder transactional log in DB
        await db.query(
          `INSERT INTO reminders (user_id, application_id, reminder_date, is_sent)
           VALUES ($1, $2, CURRENT_DATE, true)`,
          [app.user_id, app.id]
        );
        console.log(`[SCHEDULER] Successfully logged reminder event for Application ID ${app.id}`);
      }
    }
    
    console.log('[SCHEDULER] Reminder check cycle completed.');
  } catch (error) {
    console.error('[SCHEDULER ERROR] Failed to execute reminder scanning cycle:', error.message);
  }
};

/**
 * Initializes background cron schedule (runs daily at 9:00 AM)
 */
exports.initializeScheduler = () => {
  console.log('[SCHEDULER] Follow-up reminder scheduler daemon registered successfully.');
  
  // Schedule to check every day at 9:00 AM
  // cron expression: '0 9 * * *'
  cron.schedule('0 9 * * *', () => {
    checkReminders();
  });

  // Run a quick check 5 seconds after startup in development to test (only if not production)
  if (process.env.NODE_ENV !== 'production') {
    console.log('[SCHEDULER] Dev environment detected. Scheduling a single manual follow-up check in 5 seconds...');
    setTimeout(() => {
      checkReminders();
    }, 5000);
  }
};

// Export raw check to enable manual REST API triggering if wanted for testing
exports.checkRemindersManual = checkReminders;
