import os
from supabase import create_client, Client
from dotenv import load_dotenv

load_dotenv()

# Supabase Configuration
SUPABASE_URL = os.environ.get("SUPABASE_URL")
SUPABASE_KEY = os.environ.get("SUPABASE_KEY")

def check_status():
    try:
        supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)
        
        # Get count of documents
        response = supabase.table("documents").select("*", count="exact", head=True).execute()
        
        print(f"📊 Supabase Status Check:")
        print(f"-------------------------")
        print(f"✅ Total Documents Indexed: {response.count}")
        
        if response.count == 0:
            print("⚠️ No documents found yet. The ingestion might be starting or failed.")
        else:
            print("🚀 Ingestion is working!")

    except Exception as e:
        print(f"❌ Error checking Supabase: {e}")

if __name__ == "__main__":
    check_status()
