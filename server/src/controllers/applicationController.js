const db = require('../db');

// FETCH ALL APPLICATIONS FOR AUTHENTICATED USER
exports.getAllApplications = async (req, res) => {
  try {
    const userId = req.user.id;
    const result = await db.query(
      'SELECT * FROM applications WHERE user_id = $1 ORDER BY status, column_order ASC, date_applied DESC',
      [userId]
    );
    res.status(200).json({ applications: result.rows });
  } catch (error) {
    console.error('Fetch applications error:', error);
    res.status(500).json({ error: 'Internal server error while fetching applications.' });
  }
};

// CREATE A NEW JOB APPLICATION
exports.createApplication = async (req, res) => {
  const {
    company,
    role,
    salary_range,
    jd_link,
    date_applied,
    notes,
    status,
    resume_match_score,
    resume_feedback
  } = req.body;

  if (!company || !role) {
    return res.status(400).json({ error: 'Company and Job Role are required fields.' });
  }

  try {
    const userId = req.user.id;
    const appStatus = status || 'Wishlist';
    const appDate = date_applied || new Date().toISOString().split('T')[0];

    // Find the next column_order index in the column to append it to the end
    const orderResult = await db.query(
      'SELECT COALESCE(MAX(column_order), -1) + 1 AS next_order FROM applications WHERE user_id = $1 AND status = $2',
      [userId, appStatus]
    );
    const columnOrder = orderResult.rows[0].next_order;

    const result = await db.query(
      `INSERT INTO applications (
        user_id, company, role, salary_range, jd_link, date_applied, notes, status, column_order, resume_match_score, resume_feedback
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) 
      RETURNING *`,
      [
        userId,
        company.trim(),
        role.trim(),
        salary_range ? salary_range.trim() : null,
        jd_link ? jd_link.trim() : null,
        appDate,
        notes ? notes.trim() : null,
        appStatus,
        columnOrder,
        resume_match_score || null,
        resume_feedback ? JSON.stringify(resume_feedback) : null
      ]
    );

    res.status(201).json({
      message: 'Job application tracked successfully!',
      application: result.rows[0]
    });
  } catch (error) {
    console.error('Create application error:', error);
    res.status(500).json({ error: 'Internal server error while tracking application.' });
  }
};

// UPDATE AN APPLICATION (DETAILS OR DRAG & DROP STATUS)
exports.updateApplication = async (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;

  const {
    company,
    role,
    salary_range,
    jd_link,
    date_applied,
    notes,
    status,
    column_order,
    resume_match_score,
    resume_feedback
  } = req.body;

  try {
    // 1. Verify application ownership
    const appCheck = await db.query('SELECT * FROM applications WHERE id = $1 AND user_id = $2', [id, userId]);
    if (appCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Application not found or access denied.' });
    }

    const currentApp = appCheck.rows[0];

    // Prepare updated fields (default to current database values if not provided)
    const newCompany = company !== undefined ? company.trim() : currentApp.company;
    const newRole = role !== undefined ? role.trim() : currentApp.role;
    const newSalary = salary_range !== undefined ? salary_range : currentApp.salary_range;
    const newJdLink = jd_link !== undefined ? jd_link : currentApp.jd_link;
    const newDate = date_applied !== undefined ? date_applied : currentApp.date_applied;
    const newNotes = notes !== undefined ? notes : currentApp.notes;
    const newStatus = status !== undefined ? status : currentApp.status;
    const newOrder = column_order !== undefined ? column_order : currentApp.column_order;
    const newScore = resume_match_score !== undefined ? resume_match_score : currentApp.resume_match_score;
    
    let newFeedback = currentApp.resume_feedback;
    if (resume_feedback !== undefined) {
      newFeedback = resume_feedback ? JSON.stringify(resume_feedback) : null;
    }

    // 2. Perform the update
    const result = await db.query(
      `UPDATE applications 
       SET company = $1, role = $2, salary_range = $3, jd_link = $4, date_applied = $5, 
           notes = $6, status = $7, column_order = $8, resume_match_score = $9, resume_feedback = $10
       WHERE id = $11 AND user_id = $12
       RETURNING *`,
      [
        newCompany,
        newRole,
        newSalary,
        newJdLink,
        newDate,
        newNotes,
        newStatus,
        newOrder,
        newScore,
        newFeedback,
        id,
        userId
      ]
    );

    res.status(200).json({
      message: 'Application updated successfully!',
      application: result.rows[0]
    });
  } catch (error) {
    console.error('Update application error:', error);
    res.status(500).json({ error: 'Internal server error while updating application.' });
  }
};

// PERSIST DRAG AND DROP ORDER REARRANGEMENTS (BATCH UPDATE)
exports.reorderApplications = async (req, res) => {
  const userId = req.user.id;
  const { orders } = req.body; // Expecting array of { id, status, column_order }

  if (!orders || !Array.isArray(orders)) {
    return res.status(400).json({ error: 'Orders array is required.' });
  }

  try {
    // We execute updates sequentially or in a simple SQL TRANSACTION
    await db.query('BEGIN');
    
    for (const item of orders) {
      await db.query(
        'UPDATE applications SET status = $1, column_order = $2 WHERE id = $3 AND user_id = $4',
        [item.status, item.column_order, item.id, userId]
      );
    }

    await db.query('COMMIT');
    res.status(200).json({ message: 'Kanban board order synchronized successfully.' });
  } catch (error) {
    await db.query('ROLLBACK');
    console.error('Batch reordering applications error:', error);
    res.status(500).json({ error: 'Internal server error while updates column orders.' });
  }
};

// DELETE A JOB APPLICATION
exports.deleteApplication = async (req, res) => {
  const { id } = req.params;
  const userId = req.user.id;

  try {
    const result = await db.query(
      'DELETE FROM applications WHERE id = $1 AND user_id = $2 RETURNING *',
      [id, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Application not found or access denied.' });
    }

    res.status(200).json({
      message: 'Application deleted successfully.',
      application: result.rows[0]
    });
  } catch (error) {
    console.error('Delete application error:', error);
    res.status(500).json({ error: 'Internal server error while deleting application.' });
  }
};
