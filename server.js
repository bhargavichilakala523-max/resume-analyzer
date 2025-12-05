const express = require('express');
const multer = require('multer');
const pdfParse = require('pdf-parse');
const natural = require('natural');
const path = require('path');

const app = express();
const port = 3000;

// Set up multer for file uploads
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

// Serve static files from 'public' directory
app.use(express.static('public'));

// Route for home page
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Route for uploading and analyzing resume
app.post('/analyze', upload.single('resume'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }

  try {
    // Extract text from PDF
    const data = await pdfParse(req.file.buffer);
    const text = data.text.replace(/\n/g, ' ').replace(/\s+/g, ' ').trim();

    // Classify domain
    const domain = classifyDomain(text);

    // Extract skills
    const skills = extractSkills(text);

    // Analyze resume quality
    const analysis = analyzeResume(text);

    // Prepare output
    const result = {
      domain: domain,
      skills: skills,
      strengths: analysis.strengths,
      weaknesses: analysis.weaknesses,
      improvements: analysis.improvements,
      summary_message: generateSummary(domain, skills, analysis)
    };

    res.json(result);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error processing resume' });
  }
});

// Function to classify domain
function classifyDomain(text) {
  const lowerText = text.toLowerCase();
  if (lowerText.includes('javascript') || lowerText.includes('python') || lowerText.includes('software') || lowerText.includes('developer')) {
    return 'IT / Software';
  } else if (lowerText.includes('medical') || lowerText.includes('healthcare') || lowerText.includes('nurse') || lowerText.includes('doctor')) {
    return 'Medical / Healthcare';
  } else if (lowerText.includes('business') || lowerText.includes('marketing') || lowerText.includes('sales')) {
    return 'Non-Tech / Business';
  } else {
    return 'Other';
  }
}

// Function to extract skills
function extractSkills(text) {
  const tokenizer = new natural.WordTokenizer();
  const tokens = tokenizer.tokenize(text.toLowerCase());
  const skills = [];
  const skillKeywords = ['javascript', 'python', 'java', 'react', 'node.js', 'communication', 'leadership', 'project management', 'sql', 'aws', 'docker'];
  skillKeywords.forEach(skill => {
    if (tokens.includes(skill)) {
      skills.push(skill.charAt(0).toUpperCase() + skill.slice(1));
    }
  });
  return skills;
}

// Function to analyze resume
function analyzeResume(text) {
  const analysis = {
    strengths: [],
    weaknesses: [],
    improvements: []
  };

  if (text.length > 500) {
    analysis.strengths.push('Detailed content');
  } else {
    analysis.weaknesses.push('Resume is too short');
    analysis.improvements.push('Add more details about your experience and skills');
  }

  if (text.toLowerCase().includes('education')) {
    analysis.strengths.push('Education section present');
  } else {
    analysis.weaknesses.push('Missing education section');
    analysis.improvements.push('Include your educational background');
  }

  if (text.toLowerCase().includes('experience')) {
    analysis.strengths.push('Experience section present');
  } else {
    analysis.weaknesses.push('Missing experience section');
    analysis.improvements.push('Add your work experience');
  }

  return analysis;
}

// Function to generate summary message
function generateSummary(domain, skills, analysis) {
  return `Your resume is classified in the ${domain} domain. You have skills in ${skills.join(', ')}. Strengths include ${analysis.strengths.join(', ')}. Areas for improvement: ${analysis.improvements.join(', ')}.`;
}

app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
});
