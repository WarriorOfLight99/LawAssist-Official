import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Search, Database, FileText, Hash } from 'lucide-react';
import { legalDatabase } from '../lib/legalDatabase';

export default function RagDashboard({ isOpen, onClose }) {
    const [searchTerm, setSearchTerm] = useState("");

    const filteredData = legalDatabase.filter(item =>
        item.text.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.source.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.id.toLowerCase().includes(searchTerm.toLowerCase())
    );

    if (!isOpen) return null;

    return (
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            >
                <motion.div
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.9, opacity: 0 }}
                    className="bg-gray-900 border border-white/10 w-full max-w-6xl h-[80vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden"
                >
                    {/* Header */}
                    <div className="p-6 border-b border-white/10 flex justify-between items-center bg-black/20">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-neonBlue/10 rounded-lg border border-neonBlue/20">
                                <Database className="text-neonBlue" size={24} />
                            </div>
                            <div>
                                <h2 className="text-xl font-bold text-white">RAG Knowledge Base</h2>
                                <p className="text-sm text-gray-400">Vectorized Legal Documents & Policies</p>
                            </div>
                        </div>
                        <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full transition-colors">
                            <X className="text-gray-400 hover:text-white" size={24} />
                        </button>
                    </div>

                    {/* Stats Bar */}
                    <div className="grid grid-cols-4 gap-4 p-6 bg-black/10 border-b border-white/5">
                        <div className="bg-white/5 p-4 rounded-xl border border-white/5">
                            <div className="text-gray-400 text-xs uppercase tracking-wider mb-1">Total Documents</div>
                            <div className="text-2xl font-bold text-white">{legalDatabase.length}</div>
                        </div>
                        <div className="bg-white/5 p-4 rounded-xl border border-white/5">
                            <div className="text-gray-400 text-xs uppercase tracking-wider mb-1">Vector Dimensions</div>
                            <div className="text-2xl font-bold text-neonBlue">1536</div>
                        </div>
                        <div className="bg-white/5 p-4 rounded-xl border border-white/5">
                            <div className="text-gray-400 text-xs uppercase tracking-wider mb-1">Index Status</div>
                            <div className="text-2xl font-bold text-green-400">Active</div>
                        </div>
                        <div className="bg-white/5 p-4 rounded-xl border border-white/5">
                            <div className="text-gray-400 text-xs uppercase tracking-wider mb-1">Search Latency</div>
                            <div className="text-2xl font-bold text-saffron">~12ms</div>
                        </div>
                    </div>

                    {/* Search Bar */}
                    <div className="p-4 border-b border-white/10">
                        <div className="relative">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500" size={20} />
                            <input
                                type="text"
                                placeholder="Search database by keyword, ID, or content..."
                                className="w-full bg-black/30 border border-white/10 rounded-xl py-3 pl-12 pr-4 text-white focus:outline-none focus:border-neonBlue/50 transition-colors"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                    </div>

                    {/* Data Table */}
                    <div className="flex-1 overflow-auto custom-scrollbar">
                        <table className="w-full text-left border-collapse">
                            <thead className="bg-white/5 sticky top-0 z-10 backdrop-blur-md">
                                <tr>
                                    <th className="p-4 text-xs font-medium text-gray-400 uppercase tracking-wider border-b border-white/10 w-24">ID</th>
                                    <th className="p-4 text-xs font-medium text-gray-400 uppercase tracking-wider border-b border-white/10 w-48">Source</th>
                                    <th className="p-4 text-xs font-medium text-gray-400 uppercase tracking-wider border-b border-white/10">Content Snippet</th>
                                    <th className="p-4 text-xs font-medium text-gray-400 uppercase tracking-wider border-b border-white/10 w-64">Vector Embedding (Preview)</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-white/5">
                                {filteredData.map((item, idx) => (
                                    <tr key={idx} className="hover:bg-white/5 transition-colors group">
                                        <td className="p-4 text-neonBlue font-mono text-sm">{item.id}</td>
                                        <td className="p-4 text-gray-300 text-sm font-medium">{item.source}</td>
                                        <td className="p-4 text-gray-400 text-sm leading-relaxed">
                                            <div className="line-clamp-2 group-hover:line-clamp-none transition-all duration-300">
                                                <span className="text-saffron mr-2">[{item.section}]</span>
                                                {item.text}
                                            </div>
                                        </td>
                                        <td className="p-4">
                                            <div className="flex gap-1 flex-wrap font-mono text-[10px] text-gray-500 bg-black/30 p-2 rounded border border-white/5">
                                                {item.embedding.map((val, i) => (
                                                    <span key={i} className={val > 0 ? "text-green-500/70" : "text-red-500/70"}>
                                                        {val}
                                                    </span>
                                                ))}
                                                <span className="text-gray-600">...</span>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </motion.div>
            </motion.div>
        </AnimatePresence>
    );
}
