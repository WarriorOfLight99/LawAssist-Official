import os
import json
import time
import requests
import google.generativeai as genai
from pathlib import Path
from supabase import create_client, Client
from dotenv import load_dotenv

load_dotenv()

# Configuration
GEMINI_API_KEY = os.environ.get("GEMINI_API_KEY")
HF_API_KEY = os.environ.get("HF_API_KEY")
HF_MODEL_ID = "sentence-transformers/all-MiniLM-L6-v2"
HF_API_URL = f"https://api-inference.huggingface.co/models/{HF_MODEL_ID}"

# Supabase Configuration
SUPABASE_URL = os.environ.get("SUPABASE_URL")
SUPABASE_KEY = os.environ.get("SUPABASE_KEY")

DATA_DIR = Path("data")

# Initialize Clients
genai.configure(api_key=GEMINI_API_KEY)
flash_model = genai.GenerativeModel('gemini-2.5-flash')
supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)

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
    
    for _ in range(3):
        try:
            response = requests.post(HF_API_URL, headers=headers, json=payload)
            if response.status_code == 200:
                result = response.json()
                if isinstance(result, list):
                    if len(result) > 0 and isinstance(result[0], list):
                        return result[0]
                    return result
                return result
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
    print("🚀 Starting Supabase Ingestion Pipeline...")
    
    # Get all PDF files in data directory
    pdf_files = list(DATA_DIR.glob("*.pdf"))
    print(f"Found {len(pdf_files)} PDF files.")

    for file_path in pdf_files:
        file_name = file_path.name
        print(f"\n📄 Processing: {file_name}")

        try:
            # Check if already processed (Optional optimization)
            # existing = supabase.table("documents").select("id").eq("metadata->source", file_name).limit(1).execute()
            # if existing.data:
            #     print("   Skipping (Already Indexed)")
            #     continue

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

            # Step 3: Vectorization & Upload (Using Gemini Text-Embedding-004)
            for i, chunk in enumerate(chunks):
                print(f"   ...Embedding & Uploading Chunk {i + 1}/{len(chunks)}")
                
                try:
                    # Gemini Embedding (768 dimensions)
                    result = genai.embed_content(
                        model="models/gemini-embedding-001",
                        content=chunk,
                        task_type="retrieval_document"
                    )
                    embedding = result['embedding']
                    
                    data = {
                        "content": chunk,
                        "metadata": {
                            "source": file_name,
                            "chunk_index": i,
                            "total_chunks": len(chunks)
                        },
                        "embedding": embedding
                    }
                    
                    supabase.table("documents").insert(data).execute()
                    
                    # Rate Limit Pause
                    time.sleep(0.5)
                    
                except Exception as e:
                    print(f"   ❌ Upload Failed: {e}")

        except Exception as e:
            print(f"   ❌ Error processing {file_name}: {e}")

    print("\n✅ Supabase Ingestion Complete!")

if __name__ == "__main__":
    process_pdfs()
