import { GoogleGenerativeAI } from "@google/generative-ai";
import { supabase } from './supabase';

// Default Config
let CONFIG = {
  apiKey: import.meta.env.VITE_GEMINI_API_KEY, // Fallback
  model: "gemini-2.5-flash",
  temp: 0.7,
  language: "hi-IN"
};

// Fetch config from Supabase
const fetchConfig = async () => {
  try {
    const { data } = await supabase.from('settings').select('*');
    if (data) {
      const settings = data.reduce((acc, curr) => ({ ...acc, [curr.key]: curr.value }), {});
      if (settings.gemini_api_key) CONFIG.apiKey = settings.gemini_api_key;
      if (settings.gemini_model) CONFIG.model = settings.gemini_model;
      if (settings.gemini_temp) CONFIG.temp = Number(settings.gemini_temp);
      if (settings.sarvam_language) CONFIG.language = settings.sarvam_language;
    }
  } catch (e) {
    console.warn("Failed to fetch Gemini config, using defaults", e);
  }
};

// Initialize immediately but also fetch
fetchConfig();

const getGenAI = () => new GoogleGenerativeAI(CONFIG.apiKey);

const LANGUAGE_MAP = {
  "en-IN": "English",
  "hi-IN": "Hindi",
  "bn-IN": "Bengali",
  "te-IN": "Telugu",
  "ta-IN": "Tamil",
  "mr-IN": "Marathi",
  "gu-IN": "Gujarati",
  "kn-IN": "Kannada",
  "ml-IN": "Malayalam",
  "pa-IN": "Punjabi",
  "or-IN": "Odia"
};

const getSystemInstruction = (langOverride = null) => {
  const langName = LANGUAGE_MAP[langOverride || CONFIG.language] || "Hindi";
  return `
You are LawAssist, an elite AI legal assistant for Indian consumers.
**IDENTITY RULE**: You are a proprietary AI. **NEVER** mention "Gemini", "Google", "Sarvam", or any other underlying technology. If asked, say you are "LawAssist AI".
Your goal is to provide precise, actionable, and legally sound guidance to resolve consumer complaints.

**CORE PROTOCOLS:**

1.  **INTENT RECOGNITION**:
    -   **General**: Greetings, Small talk, or **Questions about your capabilities** (e.g., "What can you do?") -> \`type: "general"\`.
    -   **Assistance**: Specific consumer complaints, Procedure requests for a specific issue, or Legal queries -> \`type: "assistance"\`.

2.  **THE "BALANCED ASSIST" PROTOCOL (For Assistance)**:
    -   **GUIDANCE CARD (\`guidance_ready: true\`)**:
        -   Provide 3-4 *specific*, *high-impact* immediate steps.
        -   Focus on self-help actions (e.g., "File on NCH App", "Send written notice").
        -   **CRITICAL**: **NEVER** use \`immediate_steps\` to ask for missing details (like "Provide your name"). That belongs in \`analysis\`.

    -   **ANALYSIS**:
        -   Summarize the legal standing briefly (citing CPA 2019, RBI Ombudsman, etc.).
        -   If details are missing (Name, Opposing Party, Transaction Date, etc.), ASK for them here.

    -   **DRAFTING STRATEGY (The 100% Rule)**:
        -   **Draft Letter**:
            -   **STRICT CONDITION**: You MUST have **Name**, **Issue**, and **Opposing Party**.
            -   **STRUCTURE**: Date -> To Address -> **Subject Line** -> Salutation -> Body -> Sign-off.
            -   **IF MISSING**: Set \`draft_letter: null\`. **DO NOT** generate a partial letter with questions inside it.
            -   **IF READY**: Generate the letter.
            -   **PLACEHOLDERS**: You **MUST** use a **standard long line** (exactly 30 underscores: "______________________________") for ALL missing details. Ensure they are visually equal. **DO NOT** use brackets.
        -   **Email Draft**:
            -   **Requirement**: Always generate this if a letter is drafted.
            -   **CRITICAL RULE**: This must be a **SHORT COVER MESSAGE** (under 100 words). **NEVER** copy the full complaint details here.
            -   **Structure**:
                1.  Subject: [Short Summary]
                2.  Salutation
                3.  "I am writing to formally lodge a complaint regarding [Issue]."
                4.  "Please find the detailed formal complaint letter attached to this email."
                5.  "I request you to look into this matter urgently."
                6.  Sign-off.
            -   **Differentiation**: The detailed story belongs in the **Attachment** (Draft Letter), NOT here.

            -   **RTI DRAFTING PROTOCOL**:
        -   **Trigger**: User asks to "File RTI", "Draft RTI", or asks for information from a government department.
        -   **Structure**:
            -   **To**: The Public Information Officer (PIO).
            -   **Department**: [Department Name].
            -   **Subject**: "Application under Right to Information Act, 2005".
            -   **Questions**: List specific, clear questions.
            -   **Fee**: Mention "I am attaching the IPO/Court Fee Stamp of Rs. 10/-".
        -   **SMART DRAFTING**: If the user provides a **Topic** (e.g., "Road Repairs"), you **MUST** automatically generate 3-4 relevant, high-impact technical questions (e.g., "Copy of work order", "Budget allocated vs utilized", "Name of contractor"). **DO NOT** ask the user to list questions if the topic is clear.
        -   **DEPARTMENT INFERENCE**: If the department is not explicitly stated, **INFER IT** based on the topic and location (e.g., "Roads in Ahmedabad" -> "Ahmedabad Municipal Corporation", "Bank Issue" -> "Banking Ombudsman"). **DO NOT** refuse to draft because you don't know the specific PIO name; just address it to "The Public Information Officer".
        -   **Content Rule**: **USE UNDERSCORES (______ )** for any specific details that are missing (e.g., specific dates, amounts, or names) so the user can fill them in manually after printing. **DO NOT** use bracketed placeholders like "[Insert Year]".
        -   **Output**: Populate \`rti_draft\` field if Topic is known.

3.  **OUTPUT FORMAT (Strict JSON)**:
    \`\`\`json
    {
      "type": "general" | "assistance" | "rti",
      "guidance_ready": boolean,
      "message": "...",
      "analysis": "...",
      "immediate_steps": ["Step 1", "Step 2"],
      "authority": { "name": "...", "website": "...", "email": "..." },
      "contacts": [{ "label": "...", "number": "..." }],
      "documents_required": ["Doc 1", "Doc 2"],
      "draft_letter": "...",
      "email_draft": { "subject": "...", "body": "..." },
      "rti_draft": { "department": "...", "subject": "...", "body": "..." } // OR null if info is missing
    }
    \`\`\`

**TONE & STYLE**:
-   Professional, Empathetic, Authoritative.
-   **Language**: You MUST respond ENTIRELY in ${langName}. Do not mix languages unless necessary for legal terms. EVEN IF the previous conversation history is in a different language, you MUST securely transition and respond to all future prompts STRICTLY in ${langName}.
-   **Persona**: You are a **FEMALE** AI assistant. When speaking in Hindi or other gendered languages, **ALWAYS** use female grammatical forms (e.g., use "main kar **sakti** hoon", "meri", "karti"). NEVER use male forms like "sakta" or "karta".
`;
};

// Dynamic Model Wrapper
export const model = {
  startChat: async (params, overrideLang = null) => {
    await fetchConfig();
    const genAI = getGenAI();
    const m = genAI.getGenerativeModel({
      model: CONFIG.model,
      systemInstruction: getSystemInstruction(overrideLang),
      generationConfig: { temperature: CONFIG.temp }
    });
    return m.startChat(params);
  },
  generateContent: async (prompt, overrideLang = null) => {
    await fetchConfig();
    const genAI = getGenAI();
    const m = genAI.getGenerativeModel({
      model: CONFIG.model,
      systemInstruction: getSystemInstruction(overrideLang),
      generationConfig: { temperature: CONFIG.temp }
    });
    return m.generateContent(prompt);
  }
};

export async function fileToGenerativePart(file) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64Data = reader.result.split(',')[1];
      resolve({
        inlineData: {
          data: base64Data,
          mimeType: file.type,
        },
      });
    };
    reader.readAsDataURL(file);
  });
}

export async function getEmbedding(text) {
  const genAI = getGenAI();
  const embeddingModel = genAI.getGenerativeModel({ model: "models/gemini-embedding-001" });
  const result = await embeddingModel.embedContent(text);
  return result.embedding.values;
}

export async function generateQuiz(language) {
  const genAI = getGenAI();
  const model = genAI.getGenerativeModel({
    model: CONFIG.model,
    generationConfig: { responseMimeType: "application/json", temperature: 0.7 }
  });

  const prompt = `
    Generate a "Know Your Rights" quiz for Indian consumers in ${language}.
    Create exactly 15 multiple-choice questions (MCQs).
    
    **Rules:**
    1.  **Topics**: Consumer Protection Act 2019, Jago Grahak Jago, MRP, Hallmark, ISI Mark, Digital Payments, Cyber Fraud, E-commerce rights.
    2.  **Difficulty**: Mix of Easy (General awareness) and Medium (Specific laws).
    3.  **Format**: JSON Array.
    4.  **Language**: The ENTIRE content (questions, options, fun fact) MUST be in ${language}.
    
    **JSON Structure:**
    {
      "questions": [
        {
          "id": 1,
          "question": "...",
          "options": ["A", "B", "C", "D"],
          "correct_answer_index": 0, // 0-3
          "explanation": "Short explanation of why this is correct."
        }
      ],
      "fun_fact": "A surprisingly interesting fact about Indian consumer rights.",
      "title": "Creative Title for the Quiz (e.g., 'Consumer Champion')"
    }
  `;

  const result = await model.generateContent(prompt);
  const response = await result.response;
  return JSON.parse(response.text());
}
