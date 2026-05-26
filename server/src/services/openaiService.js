const { OpenAI } = require('openai');
require('dotenv').config();

let openai;

if (process.env.OPENAI_API_KEY && !process.env.OPENAI_API_KEY.includes('your_openai_api_key')) {
  openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY
  });
}

/**
 * Analyzes resume text against job description using OpenAI (GPT-4o-mini).
 * Returns structured metrics: score, missing keywords, and improvement steps.
 */
exports.analyzeResume = async (resumeText, jobDescription) => {
  if (!resumeText || !jobDescription) {
    throw new Error('Resume text and job description are required for analysis.');
  }

  // Fallback heuristic mode if OpenAI is not configured
  if (!openai) {
    console.warn('OpenAI API Key is missing. Using heuristic resume scoring fallback.');
    return generateMockAnalysis(resumeText, jobDescription);
  }

  try {
    const prompt = `
You are an expert technical recruiter and resume optimization system.
Compare the candidate's Resume Text and the Job Description below.

Analyze the text and return a JSON object containing:
1. "matchScore" (integer, 0 to 100): The overall alignment percentage based on skills, experience, and keywords.
2. "missingKeywords" (array of strings, max 5): Important technical skills, tools, or concepts mentioned in the Job Description but absent or weak in the Resume.
3. "matchedKeywords" (array of strings, max 5): Key matches where the resume aligned well with the job requirements.
4. "suggestions" (array of strings, exactly 3): Highly specific, constructive, actionable recommendations to tailor this resume for the role. Make them realistic and detailed.

Ensure your response is valid JSON only. Do not wrap it in markdown blocks.

--- JOB DESCRIPTION ---
${jobDescription}

--- RESUME TEXT ---
${resumeText}
`;

    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: 'You are an assistant that outputs structured analysis exclusively in JSON format. Do not include any other commentary.'
        },
        {
          role: 'user',
          content: prompt
        }
      ],
      response_format: { type: "json_object" },
      temperature: 0.3
    });

    const resultText = response.choices[0].message.content.trim();
    return JSON.parse(resultText);
  } catch (error) {
    console.error('OpenAI API request failure. Using heuristic fallback:', error.message);
    return generateMockAnalysis(resumeText, jobDescription);
  }
};

/**
 * Generates an intelligent fallback analysis using local word matching
 * if the OpenAI service is unavailable or credentials are not supplied.
 */
function generateMockAnalysis(resumeText, jobDescription) {
  const resumeLower = resumeText.toLowerCase();
  const jdLower = jobDescription.toLowerCase();

  // Common technical skills to scan for alignment
  const skillBank = [
    'React', 'Node.js', 'Express', 'PostgreSQL', 'SQL', 'MongoDB', 'Redis',
    'TypeScript', 'JavaScript', 'Python', 'Java', 'Docker', 'Kubernetes', 'AWS',
    'Tailwind CSS', 'Redux', 'GraphQL', 'REST API', 'Git', 'CI/CD', 'Jest'
  ];

  const matched = [];
  const missing = [];

  skillBank.forEach(skill => {
    const hasJd = jdLower.includes(skill.toLowerCase());
    const hasResume = resumeLower.includes(skill.toLowerCase());

    if (hasJd) {
      if (hasResume) {
        matched.push(skill);
      } else {
        missing.push(skill);
      }
    }
  });

  // Calculate score based on matches vs total required
  const totalTerms = matched.length + missing.length;
  let matchScore = 50; // default baseline

  if (totalTerms > 0) {
    matchScore = Math.round((matched.length / totalTerms) * 100);
    // Add some random variation between 60-95 if it turns out high
    matchScore = Math.max(35, Math.min(98, matchScore));
  } else {
    // Arbitrary reasonable baseline if no standard tech stack words found
    matchScore = Math.round(55 + Math.random() * 20);
  }

  // Dynamic recommendations based on what's missing
  const suggestions = [];
  if (missing.length > 0) {
    suggestions.push(`Integrate keywords like ${missing.slice(0, 2).join(', ')} directly into your summary or project descriptions.`);
  } else {
    suggestions.push('Perfect skill alignment! Accentuate your direct metrics and business achievements for these core competencies.');
  }

  suggestions.push('Quantify your contributions (e.g., "reduced latency by 30%", "built features supporting 50k DAU") to show scale capability.');
  
  if (jdLower.includes('architecture') || jdLower.includes('design')) {
    suggestions.push('Elaborate on how you designed schemas, structured directories, or established architectural patterns at your last role.');
  } else {
    suggestions.push('Tailor your experience bullet points to lead with high-impact action verbs matching the job requirements.');
  }

  return {
    matchScore,
    missingKeywords: missing.slice(0, 5),
    matchedKeywords: matched.slice(0, 5),
    suggestions: suggestions.slice(0, 3)
  };
}
