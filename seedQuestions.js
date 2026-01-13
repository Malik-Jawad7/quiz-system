const mongoose = require('mongoose');
const Question = require('./models/Question');

// Default questions array (same as above)
const defaultQuestions = [
  // ... all your default questions
];

mongoose.connect('mongodb://localhost:27017/quizapp')
  .then(async () => {
    console.log('Connected to MongoDB');
    
    // Clear existing questions
    await Question.deleteMany({});
    console.log('Cleared existing questions');
    
    // Add default questions
    await Question.insertMany(defaultQuestions);
    console.log(`Added ${defaultQuestions.length} default questions`);
    
    process.exit(0);
  })
  .catch(error => {
    console.error('Error:', error);
    process.exit(1);
  });