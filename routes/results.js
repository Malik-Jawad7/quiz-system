const express = require('express');
const router = express.Router();
const QuizResult = require('../models/QuizResult');

// Save quiz result
router.post('/', async (req, res) => {
  try {
    const result = new QuizResult(req.body);
    await result.save();
    res.status(201).json(result);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Get all results
router.get('/', async (req, res) => {
  try {
    const { page = 1, limit = 20, course, search } = req.query;
    const skip = (page - 1) * limit;
    
    let filter = {};
    
    if (course && course !== 'all') {
      filter.course = course;
    }
    
    if (search) {
      filter.$or = [
        { 'studentInfo.name': { $regex: search, $options: 'i' } },
        { 'studentInfo.rollNumber': { $regex: search, $options: 'i' } },
        { course: { $regex: search, $options: 'i' } }
      ];
    }
    
    const results = await QuizResult.find(filter)
      .sort({ date: -1 })
      .skip(skip)
      .limit(parseInt(limit));
    
    const total = await QuizResult.countDocuments(filter);
    
    res.json({
      results,
      total,
      page: parseInt(page),
      totalPages: Math.ceil(total / limit)
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get results by course
router.get('/course/:course', async (req, res) => {
  try {
    const results = await QuizResult.find({ course: req.params.course }).sort({ date: -1 });
    res.json(results);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get results by student roll number
router.get('/student/:rollNumber', async (req, res) => {
  try {
    const results = await QuizResult.find({ 'studentInfo.rollNumber': req.params.rollNumber }).sort({ date: -1 });
    res.json(results);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get single result by ID
router.get('/:id', async (req, res) => {
  try {
    const result = await QuizResult.findById(req.params.id);
    if (!result) {
      return res.status(404).json({ error: 'Result not found' });
    }
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update result
router.put('/:id', async (req, res) => {
  try {
    const result = await QuizResult.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    if (!result) {
      return res.status(404).json({ error: 'Result not found' });
    }
    res.json(result);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Delete result
router.delete('/:id', async (req, res) => {
  try {
    const result = await QuizResult.findByIdAndDelete(req.params.id);
    if (!result) {
      return res.status(404).json({ error: 'Result not found' });
    }
    res.json({ message: 'Result deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Clear all results
router.delete('/', async (req, res) => {
  try {
    await QuizResult.deleteMany({});
    res.json({ message: 'All results cleared successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get statistics
router.get('/stats/summary', async (req, res) => {
  try {
    const totalResults = await QuizResult.countDocuments();
    const passedResults = await QuizResult.countDocuments({ passed: true });
    const failedResults = totalResults - passedResults;
    
    const avgPercentage = await QuizResult.aggregate([
      { $group: { _id: null, avgPercentage: { $avg: '$percentage' } } }
    ]);
    
    const avgTime = await QuizResult.aggregate([
      { $group: { _id: null, avgTime: { $avg: '$timeTaken' } } }
    ]);
    
    const avgScore = await QuizResult.aggregate([
      { $group: { _id: null, avgScore: { $avg: '$score' } } }
    ]);
    
    const uniqueStudents = await QuizResult.distinct('studentInfo.rollNumber');
    
    // Statistics by course
    const statsByCourse = await QuizResult.aggregate([
      {
        $group: {
          _id: '$course',
          total: { $sum: 1 },
          passed: { $sum: { $cond: [{ $eq: ['$passed', true] }, 1, 0] } },
          avgPercentage: { $avg: '$percentage' },
          avgTime: { $avg: '$timeTaken' },
          avgScore: { $avg: '$score' }
        }
      },
      {
        $project: {
          course: '$_id',
          total: 1,
          passed: 1,
          failed: { $subtract: ['$total', '$passed'] },
          passRate: { $multiply: [{ $divide: ['$passed', '$total'] }, 100] },
          avgPercentage: 1,
          avgTime: 1,
          avgScore: 1
        }
      },
      { $sort: { total: -1 } }
    ]);
    
    res.json({
      totalResults,
      passedResults,
      failedResults,
      passRate: totalResults > 0 ? (passedResults / totalResults) * 100 : 0,
      avgPercentage: avgPercentage[0]?.avgPercentage || 0,
      avgTime: avgTime[0]?.avgTime || 0,
      avgScore: avgScore[0]?.avgScore || 0,
      uniqueStudents: uniqueStudents.length,
      statsByCourse
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Check if roll number has attempted
router.get('/check-attempt/:rollNumber', async (req, res) => {
  try {
    const count = await QuizResult.countDocuments({ 'studentInfo.rollNumber': req.params.rollNumber });
    res.json({ hasAttempted: count > 0 });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;