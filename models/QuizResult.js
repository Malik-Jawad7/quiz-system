const mongoose = require('mongoose');

const studentInfoSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Student name is required'],
    trim: true
  },
  rollNumber: {
    type: String,
    required: [true, 'Roll number is required'],
    trim: true
  },
  batch: {
    type: String,
    default: 'Batch 2024'
  },
  email: String,
  phone: String
});

const quizResultSchema = new mongoose.Schema({
  studentInfo: {
    type: studentInfoSchema,
    required: true
  },
  course: {
    type: String,
    required: [true, 'Course is required'],
    trim: true
  },
  score: {
    type: Number,
    required: [true, 'Score is required'],
    min: 0
  },
  percentage: {
    type: Number,
    required: [true, 'Percentage is required'],
    min: 0,
    max: 100
  },
  totalQuestions: {
    type: Number,
    required: [true, 'Total questions count is required'],
    min: 1
  },
  correctAnswers: {
    type: Number,
    required: [true, 'Correct answers count is required'],
    min: 0
  },
  timeTaken: {
    type: Number,
    required: [true, 'Time taken is required'],
    min: 0
  },
  selectedAnswers: {
    type: Map,
    of: Number,
    default: {}
  },
  randomizedQuestions: [String],
  grade: {
    type: String,
    required: [true, 'Grade is required']
  },
  passed: {
    type: Boolean,
    required: [true, 'Pass status is required']
  },
  date: {
    type: Date,
    default: Date.now
  },
  config: {
    type: Object,
    default: {}
  }
});

// Indexes for better query performance
quizResultSchema.index({ 'studentInfo.rollNumber': 1 });
quizResultSchema.index({ course: 1 });
quizResultSchema.index({ date: -1 });
quizResultSchema.index({ 'studentInfo.name': 'text', course: 'text' });

module.exports = mongoose.model('QuizResult', quizResultSchema);