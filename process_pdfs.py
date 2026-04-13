import os
import json
import time
import requests
import google.generativeai as genai
from pathlib import Path
from dotenv import load_dotenv

load_dotenv()

# Configuration
GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY")
HF_API_KEY = os.environ.get("HF_API_KEY")
HF_MODEL_ID = "sentence-transformers/all-MiniLM-L6-v2"
HF_API_URL = f"https://api-inference.huggingface.co/models/{HF_MODEL_ID}"

DATA_DIR = Path("data")
OUTPUT_FILE = Path("src/lib/realLegalData.json")

# Target Files (Priority List)
TARGET_FILES = [
    "CP Act 2019_1732700731.pdf",
    "The-Reserve-Bank-Integrated-Ombudsman-Scheme-2021.pdf",
    "Telecom Consumer Protection Regulations, 2012.pdf",
    "IT-Act-Rules_2000_0.pdf"
]

# Configure Gemini (for Text Extraction only)
genai.configure(api_key=GEMINI_API_KEY)
flash_model = genai.GenerativeModel('gemini-2.5-flash')

def get_pdf_content(file_path):
    with open(file_path, "rb") as f:
        return f.read()

def chunk_text(text, chunk_size=1000, overlap=200):
    chunks = []
    start = 0
    while start < len(text):
        end = start + chunk_size
        chunk = text[start:end]
        if len(chunk) > 100: # Skip tiny chunks
            chunks.append(chunk)
        start += (chunk_size - overlap)
    return chunks

def get_hf_embedding(text):
    headers = {"Authorization": f"Bearer {HF_API_KEY}"}
    payload = {"inputs": text}
    
    # Retry logic for API
    for _ in range(3):
        try:
            response = requests.post(HF_API_URL, headers=headers, json=payload)
            if response.status_code == 200:
                return response.json()
            elif "estimated_time" in response.json():
                wait_time = response.json()["estimated_time"]
                print(f"   ⏳ Model loading, waiting {wait_time}s...")
                time.sleep(wait_time + 1)
                continue
            else:
                print(f"   ⚠️ HF API Error: {response.status_code} - {response.text}")
                time.sleep(2)
        except Exception as e:
            print(f"   ⚠️ Request Failed: {e}")
            time.sleep(2)
    return None

def process_pdfs():
    print("🚀 Starting Python RAG Pipeline (HF Embeddings)...")
    
    existing_data = []

    for file_name in TARGET_FILES:
        file_path = DATA_DIR / file_name
        if not file_path.exists():
            print(f"⚠️ File not found: {file_name}")
            continue

        print(f"\n📄 Processing: {file_name}")

        try:
            # Step 1: Extract Full Text via Gemini Flash
            print("   ...Extracting FULL TEXT via Gemini Flash")
            pdf_data = get_pdf_content(file_path)
            
            prompt = """
                Extract the FULL TEXT content from this legal document.
                Do not summarize. Return the raw text content as is.
                Start the output directly with the text.
            """
            
            response = flash_model.generate_content([
                prompt,
                {"mime_type": "application/pdf", "data": pdf_data}
            ])
            
            full_text = response.text
            print(f"   ✅ Extracted {len(full_text)} characters.")

            # Step 2: Chunking
            chunks = chunk_text(full_text)
            print(f"   ✂️  Split into {len(chunks)} chunks.")

            # Step 3: Vectorization via Hugging Face
            for i, chunk in enumerate(chunks):
                print(f"   ...Embedding Chunk {i + 1}/{len(chunks)}")
                
                embedding = get_hf_embedding(chunk)
                
                if embedding and isinstance(embedding, list):
                    # HF sometimes returns nested list for batch, or single list for single input
                    # For single input, it might be [0.1, 0.2...] or [[0.1, 0.2...]] depending on endpoint version
                    # Usually for "inputs": "string", it returns [0.1, 0.2...] (1D array)
                    # But let's handle potential nested list
                    if len(embedding) > 0 and isinstance(embedding[0], list):
                        embedding = embedding[0]

                    doc_entry = {
                        "id": f"{file_name[:10]}-chunk-{i + 1}",
                        "source": file_name,
                        "section": f"Part {i + 1}",
                        "text": chunk,
                        "keywords": ["chunk", "segment"],
                        "embedding": embedding
                    }
                    existing_data.append(doc_entry)
                else:
                    print("   ❌ Failed to get embedding")
                
                # Rate Limit Pause
                time.sleep(0.5)

        except Exception as e:
            print(f"   ❌ Error processing {file_name}: {e}")

    # Save to JSON
    print(f"\n💾 Saving {len(existing_data)} vectors to {OUTPUT_FILE}...")
    with open(OUTPUT_FILE, 'w') as f:
        json.dump(existing_data, f, indent=2)
    
    print("✅ RAG Database Updated Successfully!")

if __name__ == "__main__":
    process_pdfs()
