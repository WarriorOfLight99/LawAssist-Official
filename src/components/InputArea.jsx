import React, { useState, useRef } from 'react';
import { Send, Mic, Paperclip, X, Loader2, Image as ImageIcon, FileText } from 'lucide-react';
import { startListening } from '../lib/voice';

export default function InputArea({ onSend, disabled }) {
    const [input, setInput] = useState("");
    const [isListening, setIsListening] = useState(false);
    const [attachment, setAttachment] = useState(null);
    const fileInputRef = useRef(null);

    const handleSend = () => {
        if (!input.trim() && !attachment) return;
        onSend(input, attachment);
        setInput("");
        setAttachment(null);
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    const recognitionRef = useRef(null);

    const toggleListening = () => {
        if (isListening) {
            if (recognitionRef.current) {
                recognitionRef.current.stop();
                recognitionRef.current = null;
            }
            setIsListening(false);
        } else {
            setIsListening(true);
            recognitionRef.current = startListening(
                (text) => {
                    // Append text to input
                    setInput((prev) => (prev ? prev + " " : "") + text);
                },
                () => {
                    // On end
                    setIsListening(false);
                    recognitionRef.current = null;
                }
            );
        }
    };

    const handleFileChange = (e) => {
        if (e.target.files && e.target.files[0]) {
            setAttachment(e.target.files[0]);
        }
    };

    return (
        <div className="w-full">
            {/* Attachment Preview */}
            {attachment && (
                <div className="mb-3 ml-4 inline-flex items-center gap-3 bg-white/5 px-4 py-2 rounded-2xl text-sm text-white backdrop-blur-md border border-white/10 shadow-lg animate-in slide-in-from-bottom-2">
                    <div className={`w-8 h-8 rounded bg-white/10 flex items-center justify-center ${attachment.type.includes('pdf') ? 'text-red-400' : 'text-neonBlue'}`}>
                        {attachment.type.includes('pdf') ? <FileText size={16} /> : <ImageIcon size={16} />}
                    </div>
                    <span className="truncate max-w-[200px] font-medium">{attachment.name}</span>
                    <button onClick={() => setAttachment(null)} className="hover:text-red-400 p-1 hover:bg-white/5 rounded-full transition-colors"><X size={16} /></button>
                </div>
            )}

            <div className="relative flex items-end gap-2 p-2 pl-4 rounded-[2rem] bg-white/[0.03] backdrop-blur-2xl border border-white/10 shadow-[0_0_30px_rgba(0,0,0,0.3)] transition-all duration-300 focus-within:border-neonBlue/30 focus-within:shadow-[0_0_30px_rgba(0,240,255,0.15)] focus-within:bg-black/40">

                {/* File Upload */}
                <button
                    onClick={() => fileInputRef.current?.click()}
                    className="p-2 md:p-3 mb-1 text-gray-400 hover:text-neonBlue transition-all duration-300 rounded-full hover:bg-neonBlue/10"
                    title="Attach file"
                >
                    <Paperclip size={22} />
                </button>
                <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    className="hidden"
                    accept="image/*,application/pdf"
                />

                {/* Text Input */}
                <textarea
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Ask LawAssist..."
                    disabled={disabled}
                    className="flex-1 bg-transparent text-white placeholder-gray-500 text-base p-3.5 max-h-32 min-h-[52px] resize-none focus:outline-none scrollbar-hide leading-relaxed"
                    rows={1}
                />

                {/* Voice Input */}
                <button
                    onClick={toggleListening}
                    className={`p-2 md:p-3 mb-1 transition-all duration-300 rounded-full ${isListening
                        ? 'text-red-500 bg-red-500/10 animate-pulse shadow-[0_0_15px_rgba(239,68,68,0.3)]'
                        : 'text-gray-400 hover:text-white hover:bg-white/10'
                        }`}
                    title="Voice Dictation"
                >
                    <Mic size={22} />
                </button>

                {/* Send Button */}
                <button
                    onClick={handleSend}
                    disabled={disabled || (!input.trim() && !attachment)}
                    className={`p-2 md:p-3 mb-1 rounded-full transition-all duration-300 shadow-lg ${disabled || (!input.trim() && !attachment)
                        ? 'bg-white/5 text-gray-500 cursor-not-allowed'
                        : 'bg-gradient-to-r from-neonBlue to-blue-600 text-white hover:shadow-[0_0_20px_rgba(0,240,255,0.4)] hover:scale-105'
                        }`}
                >
                    {disabled ? <Loader2 size={22} className="animate-spin" /> : <Send size={22} className="ml-0.5" />}
                </button>
            </div>
        </div>
    );
}
