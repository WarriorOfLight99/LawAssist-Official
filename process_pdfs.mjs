import { GoogleGenerativeAI } from "@google/generative-ai";
import fs from 'fs';
import path from 'path';

const API_KEY = process.env.GEMINI_API_KEY;
const genAI = new GoogleGenerativeAI(API_KEY);

// Models
const flashModel = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
const embeddingModel = genAI.getGenerativeModel({ model: "models/gemini-embedding-001" });

// Directory
const DATA_DIR = path.join(process.cwd(), 'data');
const OUTPUT_FILE = path.join(process.cwd(), 'src', 'lib', 'realLegalData.json');

// Files to Process (Priority List)
const TARGET_FILES = [
    "CP Act 2019_1732700731.pdf",
    "The-Reserve-Bank-Integrated-Ombudsman-Scheme-2021.pdf",
    "Telecom Consumer Protection Regulations, 2012.pdf",
    "IT-Act-Rules_2000_0.pdf"
];

async function fileToGenerativePart(filePath, mimeType) {
    return {
        inlineData: {
            data: Buffer.from(fs.readFileSync(filePath)).toString("base64"),
            mimeType
        },
    };
}

async function processPDFs() {
    console.log("🚀 Starting PDF Processing & Indexing (Chunking Mode)...");

    // Load existing data if any
    let existingData = [];
    if (fs.existsSync(OUTPUT_FILE)) {
        // existingData = JSON.parse(fs.readFileSync(OUTPUT_FILE)); // Start fresh for this run
    }

    for (const fileName of TARGET_FILES) {
        const filePath = path.join(DATA_DIR, fileName);
        if (!fs.existsSync(filePath)) {
            console.warn(`⚠️ File not found: ${fileName}`);
            continue;
        }

        console.log(`\n📄 Processing: ${fileName}`);

        try {
            // Step 1: Extract FULL TEXT via Gemini Flash
            console.log("   ...Extracting FULL TEXT via Gemini Flash");
            const pdfPart = await fileToGenerativePart(filePath, "application/pdf");

            const prompt = `
                Extract the FULL TEXT content from this legal document.
                Do not summarize. Return the raw text content as is.
                Start the output directly with the text.
            `;

            const result = await flashModel.generateContent([prompt, pdfPart]);
            const fullText = result.response.text();
            console.log(`   ✅ Extracted ${fullText.length} characters.`);

            // Step 2: Chunk the Text (Sliding Window)
            const CHUNK_SIZE = 1000;
            const OVERLAP = 200;
            const chunks = [];

            for (let i = 0; i < fullText.length; i += (CHUNK_SIZE - OVERLAP)) {
                const chunk = fullText.slice(i, i + CHUNK_SIZE);
                if (chunk.length < 100) continue; // Skip tiny chunks
                chunks.push(chunk);
            }
            console.log(`   ✂️  Split into ${chunks.length} chunks.`);

            // Step 3: Generate Embeddings for each CHUNK
            for (let i = 0; i < chunks.length; i++) {
                const chunkText = chunks[i];
                console.log(`   ...Embedding Chunk ${i + 1}/${chunks.length}`);

                try {
                    const embeddingResult = await embeddingModel.embedContent(chunkText);

                    existingData.push({
                        id: `${fileName.substring(0, 10)}-chunk-${i + 1}`,
                        source: fileName,
                        section: `Part ${i + 1}`, // Generic section for chunks
                        text: chunkText,
                        keywords: ["chunk", "segment"], // Simplified metadata
                        embedding: embeddingResult.embedding.values
                    });

                    // Rate Limit Pause (to avoid hitting API limits)
                    await new Promise(resolve => setTimeout(resolve, 1000));

                } catch (err) {
                    console.error(`   ⚠️ Error embedding chunk ${i}:`, err.message);
                }
            }

        } catch (error) {
            console.error(`   ❌ Error processing ${fileName}:`, error.message);
        }
    }

    // Save Updated Database
    fs.writeFileSync(OUTPUT_FILE, JSON.stringify(existingData, null, 2));
    console.log(`\n✅ Database Updated! Total Documents: ${existingData.length}`);
    console.log(`Saved to: ${OUTPUT_FILE}`);
}

processPDFs();
