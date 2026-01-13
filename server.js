const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bodyParser = require('body-parser');

const app = express();
const PORT = process.env.PORT || 5000;

// ========== ENHANCED CORS SETTINGS FOR MOBILE ==========
const corsOptions = {
  origin: function (origin, callback) {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);
    
    const allowedOrigins = [
      'http://localhost:5173',
      'http://localhost:3000',
      'https://quiz-project-mu-two.vercel.app',
      'https://quiz-project-ngau188xj-khalids-projects-3de9ee65.vercel.app',
      'https://backend-ajxi33z2d-khalids-projects-3de9ee65.vercel.app',
      'https://*.vercel.app'
    ];
    
    // Check if origin is allowed
    if (allowedOrigins.indexOf(origin) !== -1 || origin.includes('vercel.app')) {
      callback(null, true);
    } else {
      // For mobile or other origins, still allow but log
      console.log('Allowed origin from:', origin);
      callback(null, true);
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
  allowedHeaders: [
    'Content-Type', 
    'Authorization', 
    'Accept', 
    'Origin', 
    'X-Requested-With',
    'Access-Control-Allow-Headers',
    'Access-Control-Request-Headers',
    'Access-Control-Allow-Origin'
  ],
  exposedHeaders: ['Content-Length', 'Authorization'],
  optionsSuccessStatus: 200,
  preflightContinue: false
};

app.use(cors(corsOptions));

// Handle pre-flight requests
app.options('*', cors(corsOptions));

// Body parser with increased limit for mobile
app.use(bodyParser.json({ limit: '50mb' }));
app.use(bodyParser.urlencoded({ limit: '50mb', extended: true }));

// Mobile detection middleware
app.use((req, res, next) => {
  const userAgent = req.headers['user-agent'] || '';
  const isMobile = /mobile|android|iphone|ipad|phone/i.test(userAgent.toLowerCase());
  const isPostman = userAgent.includes('Postman');
  
  req.isMobile = isMobile;
  req.isPostman = isPostman;
  
  // Mobile ke liye additional logging
  if (isMobile && !isPostman) {
    console.log(`📱 Mobile Request: ${req.method} ${req.url} | IP: ${req.ip}`);
  }
  
  next();
});

// ========== MONGODB ATLAS CONNECTION ==========
const MONGODB_URI = 'mongodb+srv://khalid:khalid123@cluster0.e6gmkpo.mongodb.net/quiz_system?retryWrites=true&w=majority';

// Improved MongoDB connection with retry logic
const connectDB = async () => {
  try {
    await mongoose.connect(MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
      serverSelectionTimeoutMS: 30000, // 30 seconds
      socketTimeoutMS: 45000, // 45 seconds
      maxPoolSize: 10,
      minPoolSize: 2
    });
    
    console.log('✅ Connected to MongoDB Atlas successfully!');
    console.log(`📊 Database: ${mongoose.connection.name}`);
    console.log(`🎯 Host: ${mongoose.connection.host}`);
    
  } catch (error) {
    console.error('❌ MongoDB connection error:', error);
    
    // Retry connection after 5 seconds
    console.log('🔄 Retrying connection in 5 seconds...');
    setTimeout(connectDB, 5000);
  }
};

// Event listeners for MongoDB
mongoose.connection.on('connected', () => {
  console.log('🟢 Mongoose connected to DB');
});

mongoose.connection.on('error', (err) => {
  console.error('🔴 Mongoose connection error:', err);
});

mongoose.connection.on('disconnected', () => {
  console.log('🟡 Mongoose disconnected from DB');
});

// Connect to DB
connectDB();

// ========== MONGODB SCHEMAS ==========

// Question Schema
const questionSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  question: { type: String, required: true },
  options: { type: [String], required: true, validate: [arrayLimit, '{PATH} must have at least 2 options'] },
  correctAnswer: { type: Number, required: true, min: 0 },
  explanation: String,
  category: { type: String, required: true },
  difficulty: { type: String, enum: ['Easy', 'Medium', 'Hard'], default: 'Medium' },
  points: { type: Number, default: 10, min: 1 },
  isCustom: { type: Boolean, default: true },
  hint: String,
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

// Helper function for options validation
function arrayLimit(val) {
  return val.length >= 2 && val.length <= 6;
}

// Result Schema
const resultSchema = new mongoose.Schema({
  studentInfo: {
    name: { type: String, required: true },
    rollNumber: { type: String, required: true },
    batch: String,
    course: { type: String, required: true }
  },
  score: { type: Number, required: true },
  totalQuestions: { type: Number, required: true },
  totalPoints: Number,
  percentage: { type: Number, required: true },
  correctAnswers: { type: Number, required: true },
  incorrectAnswers: Number,
  unattempted: Number,
  timeTaken: Number,
  date: { type: Date, default: Date.now },
  course: { type: String, required: true },
  selectedAnswers: Object,
  randomizedQuestions: [String],
  config: Object,
  passed: { type: Boolean, required: true },
  grade: String,
  status: { type: String, enum: ['completed', 'timeout', 'failed'], default: 'completed' }
});

// Attempt Schema
const attemptSchema = new mongoose.Schema({
  rollNumber: { type: String, required: true },
  course: { type: String, required: true },
  date: { type: Date, default: Date.now },
  ipAddress: String,
  userAgent: String,
  status: { type: String, enum: ['started', 'completed', 'abandoned'], default: 'started' }
});

// Config Schema
const configSchema = new mongoose.Schema({
  passingPercentage: { type: Number, default: 60, min: 0, max: 100 },
  timeLimit: { type: Number, default: 1800, min: 60 },
  showTimer: { type: Boolean, default: true },
  randomizeQuestions: { type: Boolean, default: true },
  showResultsImmediately: { type: Boolean, default: false },
  enableAntiCheating: { type: Boolean, default: false },
  questionsPerQuiz: { type: Number, default: 20, min: 1, max: 100 },
  maxAttempts: { type: Number, default: 3, min: 1 },
  allowReview: { type: Boolean, default: true },
  updatedAt: { type: Date, default: Date.now },
  updatedBy: String
});

// Create Models
const Question = mongoose.model('Question', questionSchema);
const Result = mongoose.model('Result', resultSchema);
const Attempt = mongoose.model('Attempt', attemptSchema);
const Config = mongoose.model('Config', configSchema);

// ========== INITIALIZE DEFAULT DATA ==========
async function initializeDefaultData() {
  try {
    // Check if config exists
    const configCount = await Config.countDocuments();
    if (configCount === 0) {
      await Config.create({
        passingPercentage: 60,
        timeLimit: 1800,
        showTimer: true,
        randomizeQuestions: true,
        showResultsImmediately: false,
        enableAntiCheating: false,
        questionsPerQuiz: 20,
        maxAttempts: 3,
        allowReview: true,
        updatedBy: 'system'
      });
      console.log('✅ Default config created');
    }

    console.log('✅ Database initialization complete');
  } catch (error) {
    console.error('❌ Error initializing default data:', error);
  }
}

// ========== HELPER FUNCTIONS ==========

// Generate unique ID
const generateId = () => {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
};

// Mobile optimization helper
const optimizeForMobile = (data, isMobile) => {
  if (!isMobile) return data;
  
  // For mobile, remove unnecessary fields to reduce payload
  if (Array.isArray(data)) {
    return data.map(item => {
      const { __v, _id, ...rest } = item.toObject ? item.toObject() : item;
      return rest;
    });
  } else if (data && data.toObject) {
    const { __v, _id, ...rest } = data.toObject();
    return rest;
  }
  
  return data;
};

// ========== API ROUTES ==========

// 1. HEALTH & STATUS ENDPOINTS
app.get('/', (req, res) => {
  res.json({
    name: 'Quiz System API',
    version: '2.0.0',
    status: 'online',
    timestamp: new Date(),
    environment: process.env.NODE_ENV || 'production',
    mobileSupport: true,
    endpoints: {
      docs: '/api/docs',
      health: '/api/health',
      questions: '/api/quiz/questions',
      results: '/api/quiz/results',
      config: '/api/quiz/config'
    }
  });
});

app.get('/api/health', (req, res) => {
  const dbStatus = mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';
  
  res.json({ 
    status: 'OK', 
    timestamp: new Date(),
    mongodb: dbStatus,
    database: mongoose.connection.name,
    platform: req.isMobile ? 'mobile' : 'desktop',
    environment: process.env.NODE_ENV || 'production',
    uptime: process.uptime(),
    memory: process.memoryUsage()
  });
});

// Mobile specific health check
app.get('/api/mobile/health', (req, res) => {
  res.json({
    success: true,
    message: 'Mobile API is working',
    serverTime: new Date().toISOString(),
    dbConnected: mongoose.connection.readyState === 1,
    apiVersion: '2.0.0-mobile'
  });
});

// 2. QUESTIONS ENDPOINTS

// Get all questions (mobile optimized)
app.get('/api/quiz/questions', async (req, res) => {
  try {
    const { category, difficulty, limit, mobile } = req.query;
    const isMobile = mobile === 'true' || req.isMobile;
    
    let query = {};
    
    if (category && category !== 'all') {
      query.category = { $regex: new RegExp(category, 'i') };
    }
    
    if (difficulty && difficulty !== 'all') {
      query.difficulty = difficulty;
    }
    
    const questionsLimit = isMobile ? (parseInt(limit) || 50) : (parseInt(limit) || 100);
    
    const questions = await Question.find(query)
      .sort({ createdAt: -1 })
      .limit(questionsLimit);
    
    const optimizedQuestions = optimizeForMobile(questions, isMobile);
    
    res.json({
      success: true,
      count: optimizedQuestions.length,
      mobileOptimized: isMobile,
      data: optimizedQuestions
    });
  } catch (error) {
    console.error('Error fetching questions:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to fetch questions',
      mobileHint: req.isMobile ? 'Try using cached data' : ''
    });
  }
});

// Get questions by category (mobile friendly)
app.get('/api/quiz/questions/category/:category', async (req, res) => {
  try {
    const { category } = req.params;
    const { mobile } = req.query;
    const isMobile = mobile === 'true' || req.isMobile;
    
    const questions = await Question.find({ 
      category: { $regex: new RegExp(category, 'i') } 
    });
    
    const optimizedQuestions = optimizeForMobile(questions, isMobile);
    
    res.json({
      success: true,
      category: category,
      count: optimizedQuestions.length,
      data: optimizedQuestions
    });
  } catch (error) {
    console.error('Error fetching questions by category:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to fetch questions'
    });
  }
});

// Get question by ID
app.get('/api/quiz/questions/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const question = await Question.findOne({ id: id });
    
    if (!question) {
      return res.status(404).json({ 
        success: false,
        error: 'Question not found' 
      });
    }
    
    res.json({
      success: true,
      data: question
    });
  } catch (error) {
    console.error('Error fetching question:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to fetch question'
    });
  }
});

// Add new question
app.post('/api/quiz/questions', async (req, res) => {
  try {
    const questionData = {
      ...req.body,
      id: req.body.id || generateId(),
      isCustom: true,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    
    // Validate options
    if (!questionData.options || questionData.options.length < 2) {
      return res.status(400).json({
        success: false,
        error: 'At least 2 options are required'
      });
    }
    
    if (questionData.correctAnswer < 0 || questionData.correctAnswer >= questionData.options.length) {
      return res.status(400).json({
        success: false,
        error: 'Invalid correct answer index'
      });
    }
    
    const newQuestion = new Question(questionData);
    await newQuestion.save();
    
    res.status(201).json({
      success: true,
      message: 'Question added successfully',
      data: newQuestion,
      id: newQuestion.id
    });
  } catch (error) {
    console.error('Error adding question:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to add question',
      details: error.message 
    });
  }
});

// Update question
app.put('/api/quiz/questions/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const updatedQuestion = await Question.findOneAndUpdate(
      { id: id },
      { 
        ...req.body,
        updatedAt: new Date()
      },
      { new: true, runValidators: true }
    );
    
    if (!updatedQuestion) {
      return res.status(404).json({ 
        success: false,
        error: 'Question not found' 
      });
    }
    
    res.json({
      success: true,
      message: 'Question updated successfully',
      data: updatedQuestion
    });
  } catch (error) {
    console.error('Error updating question:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to update question' 
    });
  }
});

// Delete question
app.delete('/api/quiz/questions/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const deletedQuestion = await Question.findOneAndDelete({ id: id });
    
    if (!deletedQuestion) {
      return res.status(404).json({ 
        success: false,
        error: 'Question not found' 
      });
    }
    
    res.json({
      success: true,
      message: 'Question deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting question:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to delete question' 
    });
  }
});

// Bulk delete questions
app.delete('/api/quiz/questions/bulk', async (req, res) => {
  try {
    const { ids } = req.body;
    
    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ 
        success: false,
        error: 'Question IDs array is required' 
      });
    }
    
    const result = await Question.deleteMany({ id: { $in: ids } });
    
    res.json({
      success: true,
      message: `Deleted ${result.deletedCount} questions successfully`,
      deletedCount: result.deletedCount
    });
  } catch (error) {
    console.error('Error bulk deleting questions:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to delete questions' 
    });
  }
});

// Bulk add questions
app.post('/api/quiz/questions/bulk', async (req, res) => {
  try {
    const questions = req.body;
    
    if (!Array.isArray(questions) || questions.length === 0) {
      return res.status(400).json({ 
        success: false,
        error: 'Questions array is required' 
      });
    }
    
    // Process questions
    const questionsToAdd = questions.map(q => ({
      ...q,
      id: q.id || generateId(),
      isCustom: true,
      createdAt: new Date(),
      updatedAt: new Date()
    }));
    
    // Validate each question
    for (const q of questionsToAdd) {
      if (!q.options || q.options.length < 2) {
        return res.status(400).json({
          success: false,
          error: `Question "${q.question.substring(0, 50)}..." must have at least 2 options`
        });
      }
    }
    
    const result = await Question.insertMany(questionsToAdd, { ordered: false });
    
    res.status(201).json({
      success: true,
      message: `Added ${result.length} questions successfully`,
      count: result.length,
      ids: result.map(q => q.id)
    });
  } catch (error) {
    console.error('Error bulk adding questions:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to add questions',
      details: error.message 
    });
  }
});

// Get question categories
app.get('/api/quiz/categories', async (req, res) => {
  try {
    const categories = await Question.distinct('category');
    
    res.json({
      success: true,
      count: categories.length,
      data: categories.filter(cat => cat).sort()
    });
  } catch (error) {
    console.error('Error fetching categories:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to fetch categories' 
    });
  }
});

// Get categories with counts (mobile optimized)
app.get('/api/quiz/categories/stats', async (req, res) => {
  try {
    const categories = await Question.aggregate([
      { $group: {
        _id: '$category',
        count: { $sum: 1 },
        easy: { $sum: { $cond: [{ $eq: ['$difficulty', 'Easy'] }, 1, 0] } },
        medium: { $sum: { $cond: [{ $eq: ['$difficulty', 'Medium'] }, 1, 0] } },
        hard: { $sum: { $cond: [{ $eq: ['$difficulty', 'Hard'] }, 1, 0] } }
      }},
      { $sort: { count: -1 } }
    ]);
    
    res.json({
      success: true,
      data: categories
    });
  } catch (error) {
    console.error('Error fetching category stats:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to fetch category statistics' 
    });
  }
});

// 3. RESULTS ENDPOINTS

// Save quiz result (mobile friendly)
app.post('/api/quiz/results', async (req, res) => {
  try {
    const resultData = req.body;
    
    // Calculate percentage if not provided
    if (resultData.percentage === undefined && resultData.score !== undefined && resultData.totalQuestions !== undefined) {
      resultData.percentage = (resultData.score / resultData.totalQuestions) * 100;
    }
    
    // Determine if passed
    if (resultData.passed === undefined && resultData.percentage !== undefined) {
      const config = await Config.findOne();
      const passingPercentage = config ? config.passingPercentage : 60;
      resultData.passed = resultData.percentage >= passingPercentage;
    }
    
    // Add grade
    if (!resultData.grade && resultData.percentage !== undefined) {
      if (resultData.percentage >= 90) resultData.grade = 'A+';
      else if (resultData.percentage >= 80) resultData.grade = 'A';
      else if (resultData.percentage >= 70) resultData.grade = 'B';
      else if (resultData.percentage >= 60) resultData.grade = 'C';
      else if (resultData.percentage >= 50) resultData.grade = 'D';
      else resultData.grade = 'F';
    }
    
    const newResult = new Result(resultData);
    await newResult.save();
    
    // Also record attempt
    if (resultData.studentInfo && resultData.studentInfo.rollNumber) {
      const attempt = new Attempt({
        rollNumber: resultData.studentInfo.rollNumber,
        course: resultData.course,
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'],
        status: 'completed'
      });
      await attempt.save();
    }
    
    res.status(201).json({
      success: true,
      message: 'Result saved successfully',
      data: newResult,
      resultId: newResult._id
    });
  } catch (error) {
    console.error('Error saving result:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to save result',
      details: error.message 
    });
  }
});

// Get all results (mobile optimized)
app.get('/api/quiz/results', async (req, res) => {
  try {
    const { page = 1, limit = 20, course, search, mobile } = req.query;
    const isMobile = mobile === 'true' || req.isMobile;
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    let filter = {};
    
    if (course && course !== 'all') {
      filter.course = { $regex: new RegExp(course, 'i') };
    }
    
    if (search) {
      filter.$or = [
        { 'studentInfo.name': { $regex: search, $options: 'i' } },
        { 'studentInfo.rollNumber': { $regex: search, $options: 'i' } },
        { course: { $regex: search, $options: 'i' } }
      ];
    }
    
    const resultsLimit = isMobile ? Math.min(parseInt(limit), 10) : parseInt(limit);
    
    const results = await Result.find(filter)
      .sort({ date: -1 })
      .skip(skip)
      .limit(resultsLimit);
    
    const total = await Result.countDocuments(filter);
    
    const optimizedResults = optimizeForMobile(results, isMobile);
    
    res.json({
      success: true,
      data: optimizedResults,
      pagination: {
        page: parseInt(page),
        limit: resultsLimit,
        total,
        totalPages: Math.ceil(total / resultsLimit)
      },
      mobileOptimized: isMobile
    });
  } catch (error) {
    console.error('Error fetching results:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to fetch results' 
    });
  }
});

// Get results by roll number
app.get('/api/quiz/results/rollnumber/:rollNumber', async (req, res) => {
  try {
    const { rollNumber } = req.params;
    const { mobile } = req.query;
    const isMobile = mobile === 'true' || req.isMobile;
    
    const results = await Result.find({ 'studentInfo.rollNumber': rollNumber })
      .sort({ date: -1 })
      .limit(isMobile ? 5 : 20);
    
    const optimizedResults = optimizeForMobile(results, isMobile);
    
    res.json({
      success: true,
      count: optimizedResults.length,
      data: optimizedResults,
      student: results[0]?.studentInfo?.name || 'Unknown'
    });
  } catch (error) {
    console.error('Error fetching results by roll number:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to fetch results' 
    });
  }
});

// Get results by course
app.get('/api/quiz/results/course/:course', async (req, res) => {
  try {
    const { course } = req.params;
    const { mobile } = req.query;
    const isMobile = mobile === 'true' || req.isMobile;
    
    const results = await Result.find({ course: { $regex: new RegExp(course, 'i') } })
      .sort({ date: -1 })
      .limit(isMobile ? 10 : 50);
    
    const optimizedResults = optimizeForMobile(results, isMobile);
    
    res.json({
      success: true,
      course: course,
      count: optimizedResults.length,
      data: optimizedResults
    });
  } catch (error) {
    console.error('Error fetching results by course:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to fetch results' 
    });
  }
});

// Get single result by ID
app.get('/api/quiz/results/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const result = await Result.findById(id);
    
    if (!result) {
      return res.status(404).json({ 
        success: false,
        error: 'Result not found' 
      });
    }
    
    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    console.error('Error fetching result:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to fetch result' 
    });
  }
});

// Delete result
app.delete('/api/quiz/results/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const result = await Result.findByIdAndDelete(id);
    
    if (!result) {
      return res.status(404).json({ 
        success: false,
        error: 'Result not found' 
      });
    }
    
    res.json({
      success: true,
      message: 'Result deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting result:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to delete result' 
    });
  }
});

// Delete all results
app.delete('/api/quiz/results', async (req, res) => {
  try {
    const result = await Result.deleteMany({});
    
    res.json({
      success: true,
      message: `Deleted ${result.deletedCount} results successfully`,
      deletedCount: result.deletedCount
    });
  } catch (error) {
    console.error('Error deleting all results:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to delete results' 
    });
  }
});

// Get statistics
app.get('/api/quiz/results/stats/summary', async (req, res) => {
  try {
    const totalResults = await Result.countDocuments();
    const passedResults = await Result.countDocuments({ passed: true });
    const failedResults = totalResults - passedResults;
    
    const avgStats = await Result.aggregate([
      {
        $group: {
          _id: null,
          avgPercentage: { $avg: '$percentage' },
          avgTime: { $avg: '$timeTaken' },
          avgScore: { $avg: '$score' }
        }
      }
    ]);
    
    const uniqueStudents = await Result.distinct('studentInfo.rollNumber');
    
    // Statistics by course
    const statsByCourse = await Result.aggregate([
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
      success: true,
      data: {
        totalResults,
        passedResults,
        failedResults,
        passRate: totalResults > 0 ? (passedResults / totalResults) * 100 : 0,
        avgPercentage: avgStats[0]?.avgPercentage || 0,
        avgTime: avgStats[0]?.avgTime || 0,
        avgScore: avgStats[0]?.avgScore || 0,
        uniqueStudents: uniqueStudents.length,
        statsByCourse
      }
    });
  } catch (error) {
    console.error('Error fetching statistics:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to fetch statistics' 
    });
  }
});

// 4. ATTEMPT TRACKING ENDPOINTS

// Check if roll number has attempted
app.get('/api/quiz/attempts/check/:rollNumber', async (req, res) => {
  try {
    const { rollNumber } = req.params;
    const { course } = req.query;
    
    let filter = { rollNumber: rollNumber };
    if (course && course !== 'all') {
      filter.course = course;
    }
    
    const attemptCount = await Attempt.countDocuments(filter);
    
    res.json({
      success: true,
      attempted: attemptCount > 0,
      count: attemptCount,
      lastAttempt: attemptCount > 0 ? await Attempt.findOne(filter).sort({ date: -1 }) : null
    });
  } catch (error) {
    console.error('Error checking attempt:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to check attempt' 
    });
  }
});

// Record new attempt
app.post('/api/quiz/attempts/record', async (req, res) => {
  try {
    const { rollNumber, course } = req.body;
    
    const newAttempt = new Attempt({
      rollNumber,
      course,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      status: 'started'
    });
    
    await newAttempt.save();
    
    res.status(201).json({
      success: true,
      message: 'Attempt recorded successfully',
      attemptId: newAttempt._id
    });
  } catch (error) {
    console.error('Error recording attempt:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to record attempt' 
    });
  }
});

// Get all attempts
app.get('/api/quiz/attempts', async (req, res) => {
  try {
    const attempts = await Attempt.find().sort({ date: -1 }).limit(50);
    
    res.json({
      success: true,
      count: attempts.length,
      data: attempts
    });
  } catch (error) {
    console.error('Error fetching attempts:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to fetch attempts' 
    });
  }
});

// 5. CONFIG ENDPOINTS

// Get quiz config
app.get('/api/quiz/config', async (req, res) => {
  try {
    let config = await Config.findOne();
    
    if (!config) {
      // Create default config
      config = await Config.create({
        passingPercentage: 60,
        timeLimit: 1800,
        showTimer: true,
        randomizeQuestions: true,
        showResultsImmediately: false,
        enableAntiCheating: false,
        questionsPerQuiz: 20,
        maxAttempts: 3,
        allowReview: true,
        updatedBy: 'system'
      });
    }
    
    res.json({
      success: true,
      data: config
    });
  } catch (error) {
    console.error('Error fetching config:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to fetch config' 
    });
  }
});

// Update quiz config
app.post('/api/quiz/config', async (req, res) => {
  try {
    const configData = req.body;
    
    // Add update info
    configData.updatedAt = new Date();
    configData.updatedBy = req.ip || 'admin';
    
    let config = await Config.findOne();
    
    if (config) {
      // Update existing config
      config = await Config.findOneAndUpdate(
        {},
        configData,
        { new: true, runValidators: true }
      );
    } else {
      // Create new config
      config = await Config.create(configData);
    }
    
    res.json({
      success: true,
      message: 'Configuration updated successfully',
      data: config
    });
  } catch (error) {
    console.error('Error updating config:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to update config' 
    });
  }
});

// 6. ADMIN AUTH ENDPOINTS

// Admin login
app.post('/api/auth/admin/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    
    // Hardcoded admin credentials
    const adminUsername = "admin";
    const adminPassword = "admin123";
    
    if (username === adminUsername && password === adminPassword) {
      res.json({
        success: true,
        message: 'Login successful',
        token: 'admin-token-' + Date.now(),
        user: {
          username: adminUsername,
          role: 'admin',
          permissions: ['all']
        }
      });
    } else {
      res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ 
      success: false,
      error: 'Login failed' 
    });
  }
});

// 7. STATISTICS ENDPOINTS

// Get system statistics
app.get('/api/quiz/statistics', async (req, res) => {
  try {
    const totalQuestions = await Question.countDocuments();
    const totalResults = await Result.countDocuments();
    const totalAttempts = await Attempt.countDocuments();
    
    const categories = await Question.distinct('category');
    
    // Get recent activity
    const recentResults = await Result.find()
      .sort({ date: -1 })
      .limit(5)
      .select('studentInfo score percentage course date');
    
    res.json({
      success: true,
      data: {
        totalQuestions,
        totalResults,
        totalAttempts,
        categories: categories,
        recentActivity: recentResults,
        database: mongoose.connection.name,
        uptime: process.uptime()
      }
    });
  } catch (error) {
    console.error('Statistics error:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to load statistics' 
    });
  }
});

// 8. UTILITY ENDPOINTS

// Delete all questions
app.delete('/api/quiz/questions/delete-all', async (req, res) => {
  try {
    const result = await Question.deleteMany({});
    
    res.json({
      success: true,
      message: `Deleted ${result.deletedCount} questions successfully`,
      deletedCount: result.deletedCount
    });
  } catch (error) {
    console.error('Error deleting all questions:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to delete all questions' 
    });
  }
});

// Reset database (development only)
app.delete('/api/reset-database', async (req, res) => {
  try {
    if (process.env.NODE_ENV !== 'development') {
      return res.status(403).json({
        success: false,
        error: 'This endpoint is only available in development mode'
      });
    }
    
    await Question.deleteMany({});
    await Result.deleteMany({});
    await Attempt.deleteMany({});
    await Config.deleteMany({});
    
    // Reinitialize default data
    await initializeDefaultData();
    
    res.json({
      success: true,
      message: 'Database reset successfully'
    });
  } catch (error) {
    console.error('Reset error:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to reset database' 
    });
  }
});

// 9. MOBILE-SPECIFIC ENDPOINTS

// Mobile sync endpoint
app.post('/api/mobile/sync', async (req, res) => {
  try {
    const { lastSync, rollNumber } = req.body;
    
    // Get questions since last sync
    const questionsQuery = lastSync ? 
      { updatedAt: { $gte: new Date(lastSync) } } : {};
    
    const questions = await Question.find(questionsQuery)
      .sort({ updatedAt: -1 })
      .limit(100);
    
    // Get user's results
    const userResults = rollNumber ? 
      await Result.find({ 'studentInfo.rollNumber': rollNumber })
        .sort({ date: -1 })
        .limit(10) : [];
    
    // Get config
    const config = await Config.findOne();
    
    res.json({
      success: true,
      syncTime: new Date(),
      data: {
        questions: optimizeForMobile(questions, true),
        userResults: optimizeForMobile(userResults, true),
        config: config
      },
      counts: {
        questions: questions.length,
        results: userResults.length
      }
    });
  } catch (error) {
    console.error('Mobile sync error:', error);
    res.status(500).json({
      success: false,
      error: 'Sync failed',
      offlineMode: true
    });
  }
});

// Mobile cache endpoint
app.get('/api/mobile/cache', async (req, res) => {
  try {
    const { categories } = req.query;
    const categoryList = categories ? categories.split(',') : [];
    
    let query = {};
    if (categoryList.length > 0) {
      query.category = { $in: categoryList };
    }
    
    const questions = await Question.find(query)
      .select('id question options correctAnswer category difficulty points')
      .limit(50);
    
    res.json({
      success: true,
      cachedAt: new Date(),
      data: questions,
      count: questions.length
    });
  } catch (error) {
    console.error('Mobile cache error:', error);
    res.status(500).json({
      success: false,
      error: 'Cache failed'
    });
  }
});

// ========== ERROR HANDLING MIDDLEWARE ==========

// 404 handler
app.use((req, res, next) => {
  res.status(404).json({
    success: false,
    error: 'Endpoint not found',
    requestedUrl: req.url,
    method: req.method,
    mobileTip: req.isMobile ? 'Check your API endpoint URL' : ''
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('🔥 Global error:', err);
  
  const statusCode = err.status || 500;
  const errorMessage = err.message || 'Internal server error';
  
  res.status(statusCode).json({
    success: false,
    error: errorMessage,
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
    mobileSupport: req.isMobile ? 'Contact support if issue persists' : ''
  });
});

// ========== START SERVER ==========
app.listen(PORT, async () => {
  console.log(`
🚀 ===========================================
🚀 Quiz System API Server v2.0.0
🚀 ===========================================
📡 Port: ${PORT}
🌐 URL: http://localhost:${PORT}
📱 Mobile Support: ENABLED
🔗 MongoDB: Atlas Connected
📊 Database: quiz_system
🕐 Time: ${new Date().toLocaleString()}
🚀 ===========================================
  `);
  
  // Initialize default data
  await initializeDefaultData();
  
  console.log(`
📋 Available Endpoints:
  📍 GET  /                    - API Status
  📍 GET  /api/health          - Health Check
  📍 GET  /api/mobile/health   - Mobile Health
  📍 GET  /api/quiz/questions  - Get Questions
  📍 POST /api/quiz/questions  - Add Question
  📍 GET  /api/quiz/results    - Get Results
  📍 POST /api/quiz/results    - Save Result
  📍 GET  /api/quiz/config     - Get Config
  📍 POST /api/quiz/config     - Update Config
  📍 POST /api/mobile/sync     - Mobile Sync
  📍 GET  /api/mobile/cache    - Mobile Cache
  
📱 Mobile Features:
  ✓ Mobile detection
  ✓ Optimized responses
  ✓ Offline support hints
  ✓ CORS for all origins
  ✓ Large payload support
  `);
});