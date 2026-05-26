const openaiService = require('../services/openaiService');
const db = require('../db');

// SCAN RESUME AGAINST A JOB DESCRIPTION
exports.scanResume = async (req, res) => {
  const { resumeText, jobDescription, applicationId } = req.body;

  if (!resumeText || !jobDescription) {
    return res.status(400).json({ error: 'Both Resume Text and Job Description are required for scan.' });
  }

  try {
    // 1. Analyze using OpenAI/Fallback Service
    const analysis = await openaiService.analyzeResume(resumeText, jobDescription);

    // 2. If applicationId is provided, persist it automatically in the application record
    let updatedApplication = null;
    if (applicationId) {
      const userId = req.user.id;
      
      // Verify owner
      const appCheck = await db.query('SELECT * FROM applications WHERE id = $1 AND user_id = $2', [applicationId, userId]);
      if (appCheck.rows.length > 0) {
        const updateResult = await db.query(
          `UPDATE applications 
           SET resume_match_score = $1, resume_feedback = $2
           WHERE id = $3 AND user_id = $4
           RETURNING *`,
          [analysis.matchScore, JSON.stringify(analysis), applicationId, userId]
        );
        updatedApplication = updateResult.rows[0];
      }
    }

    res.status(200).json({
      message: 'Resume analyzed successfully!',
      analysis,
      application: updatedApplication
    });
  } catch (error) {
    console.error('AI Scan controller error:', error);
    res.status(500).json({ error: 'Failed to analyze resume. Please try again.' });
  }
};
