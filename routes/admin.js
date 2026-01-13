// backend/routes/admin.js
const express = require('express');
const router = express.Router();
const Question = require('../models/Question');
const QuizResult = require('../models/QuizResult');

// Middleware to check admin authentication
const isAdmin = (req, res, next) => {
  const adminToken = req.headers['admin-token'] || req.query.adminToken;
  
  if (adminToken === process.env.ADMIN_TOKEN || adminToken === 'admin123') {
    next();
  } else {
    res.status(401).json({ error: 'Unauthorized: Admin access required' });
  }
};

// Apply admin middleware to all routes
router.use(isAdmin);

// Admin dashboard statistics
router.get('/dashboard', async (req, res) => {
  try {
    // Get total counts
    const totalQuestions = await Question.countDocuments();
    const totalResults = await QuizResult.countDocuments();
    const uniqueStudents = await QuizResult.distinct('studentInfo.rollNumber');
    
    // Get course statistics
    const courses = await Question.distinct('course');
    const courseStats = {};
    
    for (const course of courses) {
      const questionCount = await Question.countDocuments({ course });
      const resultCount = await QuizResult.countDocuments({ course });
      const passedCount = await QuizResult.countDocuments({ course, passed: true });
      
      courseStats[course] = {
        questions: questionCount,
        results: resultCount,
        passed: passedCount,
        failed: resultCount - passedCount,
        passRate: resultCount > 0 ? (passedCount / resultCount) * 100 : 0
      };
    }
    
    // Get recent results
    const recentResults = await QuizResult.find()
      .sort({ date: -1 })
      .limit(10)
      .select('studentInfo score percentage course date');
    
    // Get question statistics by difficulty
    const difficultyStats = {
      Easy: await Question.countDocuments({ difficulty: 'Easy' }),
      Medium: await Question.countDocuments({ difficulty: 'Medium' }),
      Hard: await Question.countDocuments({ difficulty: 'Hard' })
    };
    
    res.json({
      summary: {
        totalQuestions,
        totalResults,
        uniqueStudents: uniqueStudents.length,
        activeCourses: courses.length
      },
      courseStats,
      recentResults,
      difficultyStats
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get all batches
router.get('/batches', async (req, res) => {
  try {
    const batches = await QuizResult.distinct('studentInfo.batch');
    const batchesFromQuestions = await Question.distinct('batch');
    
    // Combine both and remove duplicates
    const allBatches = [...new Set([...batches, ...batchesFromQuestions])]
      .filter(batch => batch && batch.trim() !== '')
      .sort();
    
    res.json(allBatches);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get results by batch
router.get('/results/batch/:batch', async (req, res) => {
  try {
    const { page = 1, limit = 20, search } = req.query;
    const skip = (page - 1) * limit;
    
    let filter = { 'studentInfo.batch': req.params.batch };
    
    if (search) {
      filter.$or = [
        { 'studentInfo.name': { $regex: search, $options: 'i' } },
        { 'studentInfo.rollNumber': { $regex: search, $options: 'i' } }
      ];
    }
    
    const results = await QuizResult.find(filter)
      .sort({ date: -1 })
      .skip(skip)
      .limit(parseInt(limit));
    
    const total = await QuizResult.countDocuments(filter);
    
    // Calculate batch statistics
    const batchStats = await QuizResult.aggregate([
      { $match: { 'studentInfo.batch': req.params.batch } },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          passed: { $sum: { $cond: [{ $eq: ['$passed', true] }, 1, 0] } },
          avgScore: { $avg: '$score' },
          avgPercentage: { $avg: '$percentage' },
          avgTime: { $avg: '$timeTaken' }
        }
      }
    ]);
    
    res.json({
      results,
      total,
      page: parseInt(page),
      totalPages: Math.ceil(total / limit),
      batchStats: batchStats[0] || { total: 0, passed: 0, avgScore: 0, avgPercentage: 0, avgTime: 0 }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get all courses for admin
router.get('/courses', async (req, res) => {
  try {
    const courses = await Question.distinct('course');
    const courseData = [];
    
    for (const course of courses) {
      const questionCount = await Question.countDocuments({ course });
      const categories = await Question.distinct('category', { course });
      
      courseData.push({
        name: course,
        questionCount,
        categories,
        categoriesCount: categories.length
      });
    }
    
    res.json(courseData);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get categories for a specific course
router.get('/courses/:course/categories', async (req, res) => {
  try {
    const categories = await Question.distinct('category', { course: req.params.course });
    res.json(categories);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Bulk delete questions
router.delete('/questions/bulk', async (req, res) => {
  try {
    const { ids } = req.body;
    
    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ error: 'Question IDs array is required' });
    }
    
    const result = await Question.deleteMany({ _id: { $in: ids } });
    res.json({
      message: `Deleted ${result.deletedCount} questions successfully`,
      deletedCount: result.deletedCount
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Export results as CSV
router.get('/export/results', async (req, res) => {
  try {
    const { course, batch, startDate, endDate } = req.query;
    
    let filter = {};
    
    if (course && course !== 'all') {
      filter.course = course;
    }
    
    if (batch && batch !== 'all') {
      filter['studentInfo.batch'] = batch;
    }
    
    if (startDate) {
      filter.date = { ...filter.date, $gte: new Date(startDate) };
    }
    
    if (endDate) {
      filter.date = { ...filter.date, $lte: new Date(endDate) };
    }
    
    const results = await QuizResult.find(filter)
      .sort({ date: -1 })
      .select('-_id -__v -selectedAnswers -randomizedQuestions -config._id');
    
    // Convert to CSV
    const headers = [
      'Name',
      'Roll Number',
      'Batch',
      'Course',
      'Score',
      'Percentage',
      'Total Questions',
      'Correct Answers',
      'Time Taken (seconds)',
      'Grade',
      'Passed',
      'Date'
    ];
    
    let csv = headers.join(',') + '\n';
    
    results.forEach(result => {
      const row = [
        `"${result.studentInfo.name}"`,
        `"${result.studentInfo.rollNumber}"`,
        `"${result.studentInfo.batch || 'N/A'}"`,
        `"${result.course}"`,
        result.score,
        result.percentage.toFixed(2),
        result.totalQuestions,
        result.correctAnswers,
        result.timeTaken,
        `"${result.grade}"`,
        result.passed ? 'Yes' : 'No',
        `"${result.date.toISOString()}"`
      ];
      csv += row.join(',') + '\n';
    });
    
    res.header('Content-Type', 'text/csv');
    res.header('Content-Disposition', 'attachment; filename=quiz_results.csv');
    res.send(csv);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get system settings
router.get('/settings', (req, res) => {
  res.json({
    system: {
      name: 'Quiz Management System',
      version: '1.0.0',
      environment: process.env.NODE_ENV || 'development'
    },
    features: {
      maxQuestionsPerQuiz: 100,
      supportedCourses: ['Frontend Development', 'Backend Development', 'Full Stack Development', 'MERN Stack'],
      timeLimits: [1800, 2700, 3600],
      passingPercentage: 60
    }
  });
});

// Clear all results (admin only)
router.delete('/results/clear', async (req, res) => {
  try {
    await QuizResult.deleteMany({});
    res.json({ message: 'All results cleared successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;