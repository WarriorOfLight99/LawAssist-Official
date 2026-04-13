import { getEmbedding } from './gemini';
import { supabase } from './supabase';

// Async Vector Search via Supabase
export const searchLegalDatabase = async (query) => {
    try {
        console.log(`[RAG] Generating embedding for query: "${query}"`);
        const queryEmbedding = await getEmbedding(query);

        console.log(`[RAG] Searching Supabase documents...`);

        const { data: documents, error } = await supabase.rpc('match_documents', {
            query_embedding: queryEmbedding,
            match_threshold: 0.4, // Similarity threshold
            match_count: 5 // Top 5 results
        });

        if (error) {
            console.error("[RAG] Supabase RPC Error:", error);
            return [];
        }

        // Transform to match expected format
        const results = documents.map(doc => ({
            id: doc.id,
            text: doc.content,
            source: doc.metadata.source,
            section: `Chunk ${doc.metadata.chunk_index + 1}`,
            score: doc.similarity
        }));

        console.log(`[RAG] Found ${results.length} relevant docs.`);
        return results;

    } catch (error) {
        console.error("[RAG] Search Error:", error);
        return [];
    }
};

// Placeholder for the dashboard to prevent build errors.
// Since we moved to Supabase, we don't have a local static array of all docs.
// TODO: Implement a 'fetchAllDocuments' RPC in Supabase if needed for the dashboard.
export const legalDatabase = [];
