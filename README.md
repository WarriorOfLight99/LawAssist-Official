# 🏛️ LawAssist

**LawAssist** is an intelligent, multi-lingual AI legal assistant designed to help Indian citizens understand and exercise their consumer rights. Built using advanced Retrieval-Augmented Generation (RAG) architecture, it references real legal documents to provide accurate guidance, draft legal complaints (like RTIs), and offer voice-assisted support.

---

## ✨ Key Features

* **🤖 Advanced AI Legal Guidance:** Powered by Gemini AI, fine-tuned to parse complex legal scenarios and provide actionable, easy-to-understand advice.
* **📚 RAG-Powered Vector Database:** Integrates with Supabase (using `pgvector`) to retrieve exact legal precedents and statutes from chunked PDF embeddings.
* **🗣️ Multilingual Voice Assistant:** Incorporates Sarvam AI for real-time speech-to-text and text-to-speech interaction in multiple Indian languages (Hindi, Bengali, Marathi, Tamil, etc.).
* **📝 Automated Legal Drafting:** Automatically generates downloadable PDF complaint letters, RTI applications, and email drafts.
* **🔒 Seamless Session Memory:** Remembers conversations across sessions securely using Supabase without requiring user accounts or passwords.
* **🎛️ Dynamic Admin Dashboard:** A dedicated control panel for administrators to manage AI hyperparameters, swap models, track failed queries, and review legal trends in real-time.

---

## 🛠️ Technology Stack

* **Frontend:** React, Vite, TailwindCSS, Framer Motion
* **Database & Auth:** Supabase (Postgres with `pgvector`)
* **AI Model:** Google Gemini (Generative AI)
* **Voice Integration:** Sarvam AI
* **Data Processing Pipeline:** Python, Node.js, Hugging Face Transformers (for embeddings)

---

## 🚀 Getting Started

Follow these steps to run the application locally on your machine.

### Prerequisites
* Node.js (v18 or higher)
* Active accounts for Supabase, Google AI Studio, and Sarvam AI.

### 1. Clone the Repository
```bash
git clone https://github.com/YourUsername/LawAssist-Project.git
cd LawAssist-Project
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Environment Configuration
The project requires several API keys to function securely.
1. Copy the provided sample environment file:
   ```bash
   cp .env.example .env
   ```
2. Open the newly created `.env` file and insert your respective keys:
   * **VITE_SUPABASE_URL** & **VITE_SUPABASE_ANON_KEY**: Found in your Supabase project settings.
   * **VITE_GEMINI_API_KEY**: From Google AI Studio.
   * *(Note: The Sarvam API configuration is managed directly via the application's Admin Dashboard).*

### 4. Run the Development Server
```bash
npm run dev
```
Open [http://localhost:5173](http://localhost:5173) to view LawAssist in your browser.

---

## 📂 Project Structure

* `/src/components`: Reusable UI elements (ChatInterface, VoiceAssistant, GuidanceCard).
* `/src/lib`: Core integrations (Gemini, Supabase, Sarvam, PDF generators).
* `/src/pages`: Main application routes (Home, Admin Dashboard).
* `/upload_to_supabase.py` & `/process_pdfs.mjs`: Scripts used to process legal PDFs, create vector embeddings, and ingest them into the RAG database.

---

## ⚖️ Disclaimer
*LawAssist provides automated guidance based on language models and is intended for informational purposes only. It does not constitute formal legal advice.*
