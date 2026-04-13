import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Upload, FileText, CheckCircle, AlertCircle, Database, Loader2, Plus } from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist';
import { getEmbedding } from '../lib/gemini';
import { supabase } from '../lib/supabase';

// Initialize PDF.js worker
pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;

export default function KnowledgeBaseManager({ isOpen, onClose, inline = false }) {
    const [isProcessing, setIsProcessing] = useState(false);
    const [progress, setProgress] = useState(0);
    const [status, setStatus] = useState(''); // 'extracting', 'embedding', 'uploading', 'done', 'error'
    const [logs, setLogs] = useState([]);
    const [showUpload, setShowUpload] = useState(false);
    const [stats, setStats] = useState({ totalDocs: 0, totalChunks: 0 });
    const [fileList, setFileList] = useState([]);
    const [showFiles, setShowFiles] = useState(false);
    const fileInputRef = useRef(null);

    const addLog = (msg) => setLogs(prev => [...prev, msg]);

    // Fetch Stats on Open or Mount (if inline)
    useEffect(() => {
        if (isOpen || inline) {
            fetchStats();
        }
    }, [isOpen, inline]);

    const fetchStats = async () => {
        try {
            // Get total chunks
            const { count: chunksCount, error: chunksError } = await supabase
                .from('documents')
                .select('*', { count: 'exact', head: true });

            if (chunksError) throw chunksError;

            // Get unique documents
            const { data: docsData, error: docsError } = await supabase
                .from('documents')
                .select('metadata')
                .range(0, 9999);

            if (docsError) throw docsError;

            const uniqueSources = [...new Set(docsData.map(d => d.metadata.source))];

            setStats({
                totalDocs: uniqueSources.length,
                totalChunks: chunksCount || 0
            });
            setFileList(uniqueSources.sort());

        } catch (error) {
            console.error("Error fetching stats:", error);
        }
    };

    const handleFileUpload = async (e) => {
        const files = Array.from(e.target.files);
        if (files.length === 0) return;

        setIsProcessing(true);
        setLogs([]);
        setProgress(0);

        for (let i = 0; i < files.length; i++) {
            const file = files[i];
            addLog(`Processing: ${file.name}...`);

            try {
                // 1. Extract Text
                setStatus('extracting');
                const text = await extractTextFromPDF(file);
                addLog(`Extracted ${text.length} characters.`);

                // 2. Chunk Text
                const chunks = splitTextIntoChunks(text, 1000, 200); // 1000 chars, 200 overlap
                addLog(`Created ${chunks.length} chunks.`);

                // 3. Generate Embeddings & Upload
                setStatus('embedding');
                for (let j = 0; j < chunks.length; j++) {
                    const chunk = chunks[j];
                    const embedding = await getEmbedding(chunk);

                    const { error } = await supabase.from('documents').insert({
                        content: chunk,
                        embedding: embedding,
                        metadata: {
                            source: file.name,
                            chunk_index: j,
                            total_chunks: chunks.length,
                            uploaded_at: new Date().toISOString()
                        }
                    });

                    if (error) throw error;

                    // Update progress for current file
                    const fileProgress = ((j + 1) / chunks.length) * 100;
                    setProgress(fileProgress);
                }

                addLog(`✅ Successfully added ${file.name} to Knowledge Base.`);

            } catch (error) {
                console.error(error);
                addLog(`❌ Error processing ${file.name}: ${error.message}`);
            }
        }

        setIsProcessing(false);
        setStatus('done');
        fetchStats(); // Refresh stats after upload
    };

    const extractTextFromPDF = async (file) => {
        const arrayBuffer = await file.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
        let fullText = '';

        for (let i = 1; i <= pdf.numPages; i++) {
            const page = await pdf.getPage(i);
            const textContent = await page.getTextContent();
            const pageText = textContent.items.map(item => item.str).join(' ');
            fullText += pageText + '\n';
        }

        return fullText;
    };

    const splitTextIntoChunks = (text, chunkSize, overlap) => {
        const chunks = [];
        let start = 0;
        while (start < text.length) {
            const end = Math.min(start + chunkSize, text.length);
            chunks.push(text.slice(start, end));
            start += chunkSize - overlap;
        }
        return chunks;
    };

    if (!isOpen && !inline) return null;

    const containerClass = inline
        ? "w-full bg-[#0a0a0a] border border-white/10 rounded-2xl overflow-hidden shadow-xl flex flex-col h-full"
        : "fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm";

    const contentClass = inline
        ? "flex-1 flex flex-col"
        : "bg-[#0a0a0a] border border-white/10 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl flex flex-col max-h-[80vh]";

    return (
        <div className={containerClass}>
            <motion.div
                initial={!inline ? { opacity: 0, scale: 0.9 } : { opacity: 1 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className={contentClass}
            >
                {/* Header */}
                <div className="p-4 border-b border-white/10 flex justify-between items-center bg-white/5">
                    <div className="flex items-center gap-2 text-neonBlue">
                        <Database size={20} />
                        <span className="font-bold tracking-wider">RAG KNOWLEDGE BASE</span>
                    </div>
                    {!inline && (
                        <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors">
                            <X size={20} />
                        </button>
                    )}
                </div>

                {/* Content */}
                <div className="p-6 flex-1 overflow-y-auto space-y-6">

                    {/* Stats Section */}
                    <div className="grid grid-cols-2 gap-4">
                        <div className="p-4 rounded-xl bg-white/5 border border-white/10 flex flex-col items-center justify-center text-center">
                            <span className="text-gray-400 text-sm mb-1">Total Documents</span>
                            <span className="text-3xl font-bold text-white">{stats.totalDocs}</span>
                            <button
                                onClick={() => setShowFiles(!showFiles)}
                                className="text-xs text-neonBlue mt-2 hover:underline"
                            >
                                {showFiles ? 'Hide List' : 'View List'}
                            </button>
                        </div>
                        <div className="p-4 rounded-xl bg-white/5 border border-white/10 flex flex-col items-center justify-center text-center">
                            <span className="text-gray-400 text-sm mb-1">Total Chunks (Rows)</span>
                            <span className="text-3xl font-bold text-neonBlue">{stats.totalChunks}</span>
                        </div>
                    </div>

                    {/* File List (Conditional) */}
                    <AnimatePresence>
                        {showFiles && (
                            <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                exit={{ opacity: 0, height: 0 }}
                                className="bg-white/5 rounded-xl p-4 border border-white/10 overflow-hidden"
                            >
                                <h4 className="font-bold text-white mb-2 text-sm">Uploaded Files:</h4>
                                <div className="max-h-40 overflow-y-auto space-y-1 custom-scrollbar">
                                    {fileList.map((file, i) => (
                                        <div key={i} className="text-xs text-gray-300 flex items-center gap-2">
                                            <CheckCircle size={12} className="text-green-500" />
                                            {file}
                                        </div>
                                    ))}
                                </div>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* Toggle Upload Button */}
                    {!showUpload && !isProcessing && (
                        <button
                            onClick={() => setShowUpload(true)}
                            className="w-full py-3 rounded-xl border border-dashed border-white/20 hover:border-neonBlue hover:bg-white/5 text-gray-400 hover:text-white transition-all flex items-center justify-center gap-2"
                        >
                            <Plus size={18} />
                            Add New Documents
                        </button>
                    )}

                    {/* Upload Area (Conditional) */}
                    <AnimatePresence>
                        {(showUpload || isProcessing) && (
                            <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                exit={{ opacity: 0, height: 0 }}
                                className="overflow-hidden space-y-6"
                            >
                                <div
                                    onClick={() => !isProcessing && fileInputRef.current.click()}
                                    className={`border-2 border-dashed rounded-xl p-8 flex flex-col items-center justify-center cursor-pointer transition-all ${isProcessing ? 'border-gray-600 opacity-50 cursor-not-allowed' : 'border-white/20 hover:border-neonBlue hover:bg-white/5'}`}
                                >
                                    <input
                                        type="file"
                                        multiple
                                        accept=".pdf"
                                        ref={fileInputRef}
                                        className="hidden"
                                        onChange={handleFileUpload}
                                        disabled={isProcessing}
                                    />
                                    <Upload size={48} className="text-gray-400 mb-4" />
                                    <h3 className="text-lg font-bold text-white">Upload Legal PDFs</h3>
                                    <p className="text-gray-400 text-sm mt-2">Click to select files (Supports multiple)</p>
                                </div>

                                {/* Status & Logs */}
                                {(isProcessing || logs.length > 0) && (
                                    <div className="bg-white/5 rounded-xl p-4 border border-white/10 space-y-4">
                                        <div className="flex justify-between items-center">
                                            <h4 className="font-bold text-white flex items-center gap-2">
                                                {isProcessing ? <Loader2 size={16} className="animate-spin text-neonBlue" /> : <FileText size={16} />}
                                                Processing Status
                                            </h4>
                                            <span className="text-xs text-gray-400 uppercase">{status}</span>
                                        </div>

                                        {isProcessing && (
                                            <div className="w-full bg-gray-700 rounded-full h-2 overflow-hidden">
                                                <div
                                                    className="bg-neonBlue h-full transition-all duration-300"
                                                    style={{ width: `${progress}%` }}
                                                ></div>
                                            </div>
                                        )}

                                        <div className="h-40 overflow-y-auto font-mono text-xs text-gray-400 space-y-1 p-2 bg-black/30 rounded-lg">
                                            {logs.map((log, i) => (
                                                <div key={i} className="border-b border-white/5 pb-1 last:border-0">{log}</div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </motion.div>
        </div>
    );
}
