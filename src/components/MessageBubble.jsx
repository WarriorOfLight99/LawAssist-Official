import React from 'react';
import { motion } from 'framer-motion';
import { Bot, User, FileText, Download } from 'lucide-react';
import { generatePDF } from '../lib/pdfGenerator';

export default function MessageBubble({ message }) {
    const isBot = message.role === 'model';

    const handleDownload = () => {
        if (message.draft) {
            generatePDF(message.draft);
        } else {
            generatePDF(message.text);
        }
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 20, x: isBot ? -20 : 20 }}
            animate={{ opacity: 1, y: 0, x: 0 }}
            transition={{ duration: 0.4, ease: "easeOut" }}
            className={`flex w-full mb-6 ${isBot ? 'justify-start' : 'justify-end'}`}
        >
            <div className={`flex max-w-[85%] md:max-w-[75%] ${isBot ? 'flex-row' : 'flex-row-reverse'} items-start gap-4`}>

                {/* Avatar */}
                <div className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center shadow-lg ${isBot
                    ? 'bg-gradient-to-br from-saffron to-orange-600 text-white shadow-[0_0_15px_rgba(255,153,51,0.3)]'
                    : 'bg-gradient-to-br from-neonBlue to-blue-600 text-white shadow-[0_0_15px_rgba(0,240,255,0.3)]'
                    }`}>
                    {isBot ? <Bot size={20} /> : <User size={20} />}
                </div>

                {/* Bubble */}
                <div className={`p-5 rounded-2xl backdrop-blur-xl border shadow-xl relative group transition-all duration-300 hover:shadow-2xl
          ${isBot
                        ? 'bg-white/[0.03] border-white/10 rounded-tl-none text-gray-100 hover:border-saffron/30'
                        : 'bg-neonBlue/[0.05] border-neonBlue/20 rounded-tr-none text-white hover:border-neonBlue/40'
                    }`}
                >
                    {/* Message Content */}
                    <div className="whitespace-pre-wrap leading-relaxed text-sm md:text-base font-light tracking-wide">
                        {message.text}
                    </div>

                    {/* Attachments */}
                    {message.image && (
                        <div className="mt-4 rounded-xl overflow-hidden border border-white/10 shadow-lg">
                            {message.fileType?.includes('pdf') ? (
                                <div className="flex items-center gap-3 p-4 bg-white/5 backdrop-blur-sm">
                                    <div className="w-10 h-10 rounded-lg bg-red-500/20 flex items-center justify-center text-red-400">
                                        <FileText size={24} />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-medium text-white truncate">{message.fileName || 'Document.pdf'}</p>
                                        <p className="text-xs text-gray-400">PDF Document</p>
                                    </div>
                                </div>
                            ) : (
                                <img src={message.image} alt="Uploaded" className="max-w-full h-auto max-h-60 object-cover hover:scale-105 transition-transform duration-500" />
                            )}
                        </div>
                    )}

                    {/* Draft Actions */}
                    {isBot && message.draft && (
                        <div className="mt-5 pt-4 border-t border-white/10 flex flex-col gap-3">
                            <div className="flex items-center gap-2 text-xs text-gray-400 italic">
                                <FileText size={14} className="text-saffron" />
                                <span>Formal letter drafted</span>
                            </div>
                            <button
                                onClick={handleDownload}
                                className="group flex items-center gap-2 px-4 py-2.5 text-sm font-medium bg-gradient-to-r from-saffron/10 to-orange-500/10 text-saffron border border-saffron/20 rounded-xl hover:bg-saffron/20 hover:border-saffron/40 transition-all w-fit shadow-[0_0_10px_rgba(255,153,51,0.1)] hover:shadow-[0_0_20px_rgba(255,153,51,0.2)]"
                            >
                                <Download size={16} className="group-hover:translate-y-0.5 transition-transform" />
                                Download PDF
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </motion.div>
    );
}
