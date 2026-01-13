const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/quizapp', {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });
    
    console.log(`MongoDB Connected: ${conn.connection.host}`);
    
    // Check if default questions exist, if not, add them
    const Question = require('../models/Question');
    const count = await Question.countDocuments();
    
    if (count === 0) {
      console.log('No questions found, adding default questions...');
      await addDefaultQuestions();
    }
    
  } catch (error) {
    console.error(`Error: ${error.message}`);
    process.exit(1);
  }
};

const addDefaultQuestions = async () => {
  const defaultQuestions = [
    // HTML/CSS Questions
    {
      id: 'html_1',
      question: 'What does HTML stand for?',
      options: [
        'Hyper Text Markup Language',
        'High Tech Modern Language',
        'Hyper Transfer Markup Language',
        'Home Tool Markup Language'
      ],
      correctAnswer: 0,
      difficulty: 'Easy',
      points: 10,
      category: 'HTML/CSS',
      hint: 'Think about web page structure',
      explanation: 'HTML stands for Hyper Text Markup Language'
    },
    {
      id: 'html_2',
      question: 'Which HTML tag is used for the largest heading?',
      options: ['<h1>', '<heading>', '<h6>', '<head>'],
      correctAnswer: 0,
      difficulty: 'Easy',
      points: 10,
      category: 'HTML/CSS',
      hint: 'Numbers in heading tags',
      explanation: '<h1> is the largest heading tag'
    },
    // JavaScript Questions
    {
      id: 'js_1',
      question: 'Which keyword is used to declare a variable in JavaScript?',
      options: ['var', 'let', 'const', 'All of the above'],
      correctAnswer: 3,
      difficulty: 'Easy',
      points: 10,
      category: 'JavaScript',
      hint: 'Modern JavaScript has multiple options',
      explanation: 'JavaScript uses var, let, and const to declare variables'
    },
    {
      id: 'js_2',
      question: 'What is the result of 2 + "2" in JavaScript?',
      options: ['4', '22', 'NaN', 'Error'],
      correctAnswer: 1,
      difficulty: 'Easy',
      points: 10,
      category: 'JavaScript',
      hint: 'Type coercion in JavaScript',
      explanation: 'JavaScript converts 2 to string and concatenates'
    },
    // React JS Questions
    {
      id: 'react_1',
      question: 'What is React JS primarily used for?',
      options: [
        'Building user interfaces',
        'Server-side programming',
        'Database management',
        'Mobile app development only'
      ],
      correctAnswer: 0,
      difficulty: 'Easy',
      points: 10,
      category: 'React JS',
      hint: 'Think about frontend development',
      explanation: 'React is a JavaScript library for building user interfaces'
    },
    {
      id: 'react_2',
      question: 'In React, what is used to pass data to a component from outside?',
      options: ['State', 'Props', 'Render', 'Component'],
      correctAnswer: 1,
      difficulty: 'Easy',
      points: 10,
      category: 'React JS',
      hint: 'Think about component communication',
      explanation: 'Props are used to pass data to components'
    },
    // Add more categories...
  ];

  try {
    const Question = require('../models/Question');
    await Question.insertMany(defaultQuestions);
    console.log('Default questions added successfully');
  } catch (error) {
    console.error('Error adding default questions:', error);
  }
};

module.exports = connectDB;