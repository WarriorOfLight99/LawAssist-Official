import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import MessageBubble from './MessageBubble';
import InputArea from './InputArea';
import TypingHeader from './TypingHeader';
import GuidanceCard from './GuidanceCard';
import RagDashboard from './RagDashboard';
import { model, fileToGenerativePart } from '../lib/gemini';
import { speak } from '../lib/voice';
import { searchLegalDatabase } from '../lib/legalDatabase';
import { Mic, Volume2, VolumeX, Phone, Database, Menu, X, Plus, Trash2, MessageSquare } from 'lucide-react';
import VoiceAssistant from './VoiceAssistant';
import { supabase } from '../lib/supabase';

export default function ChatInterface() {
    const [messages, setMessages] = useState([
        { role: 'model', text: "Namaste! I am LawAssist. How can I help you with your consumer rights today?" }
    ]);
    const [isLoading, setIsLoading] = useState(false);
    const [isVoiceMode, setIsVoiceMode] = useState(false);
    const [isTTSEnabled, setIsTTSEnabled] = useState(false);
    const [isRagOpen, setIsRagOpen] = useState(false);
    
    // Memory States
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [sessions, setSessions] = useState([]);
    const [activeSessionId, setActiveSessionId] = useState(null);
    const [guestId, setGuestId] = useState(null);
    const [chatLanguage, setChatLanguage] = useState('en-IN');

    const messagesEndRef = useRef(null);

    // Persistent Chat Session for Memory
    const chatSessionRef = useRef(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    useEffect(() => {
        let id = localStorage.getItem('lawassist_guest_id');
        if (!id) {
            id = crypto.randomUUID();
            localStorage.setItem('lawassist_guest_id', id);
        }
        setGuestId(id);
        loadSessions(id);
        startNewChat();
    }, []);

    const loadSessions = async (gId) => {
        const { data } = await supabase.from('chat_sessions').select('*').eq('guest_id', gId).order('created_at', { ascending: false });
        if (data) setSessions(data);
    };

    const startNewChat = async () => {
        setActiveSessionId(null);
        setMessages([{ role: 'model', text: "Namaste! I am LawAssist. How can I help you with your consumer rights today?" }]);
        chatSessionRef.current = await model.startChat({ history: [] }, chatLanguage);
        setIsSidebarOpen(false);
    };

    const loadSession = async (sessionId) => {
        setIsLoading(true);
        setActiveSessionId(sessionId);
        setIsSidebarOpen(false);
        const { data: msgs } = await supabase.from('chat_messages').select('*').eq('session_id', sessionId).order('created_at', { ascending: true });
        
        if (msgs) {
            const uiMessages = msgs.map(m => {
                let dt = m.content;
                if (m.structured_data) {
                    if (m.structured_data.type === 'general') dt = m.structured_data.message;
                    else if (m.structured_data.analysis) dt = m.structured_data.analysis;
                }
                return {
                    role: m.role,
                    text: dt,
                    structuredData: m.structured_data || null,
                    ragSources: m.rag_sources || null
                };
            });
            setMessages([{ role: 'model', text: "Namaste! I have loaded your previous conversation." }, ...uiMessages]);
            
            const history = msgs.map(m => ({
                role: m.role,
                parts: [{ text: m.content }]
            }));
            chatSessionRef.current = await model.startChat({ history }, chatLanguage);
        }
        setIsLoading(false);
    };

    const handleLanguageChange = async (e) => {
        const newLang = e.target.value;
        setChatLanguage(newLang);
        
        // Rebuild session history instantly from local memory to avoid database race conditions
        let history = [];
        if (chatSessionRef.current) {
            try {
                history = await chatSessionRef.current.getHistory();
            } catch (err) {
                console.warn("Could not fetch memory:", err);
            }
        }
        
        chatSessionRef.current = await model.startChat({ history }, newLang);
    };

    const deleteSession = async (sessionId, e) => {
        e.stopPropagation();
        await supabase.from('chat_sessions').delete().eq('id', sessionId);
        if (activeSessionId === sessionId) {
            startNewChat();
        }
        if (guestId) loadSessions(guestId);
    };

    const handleSend = async (text, attachment) => {
        console.log('[ChatInterface] handleSend called with:', text);
        const userMessage = {
            role: 'user',
            text,
            image: attachment ? URL.createObjectURL(attachment) : null,
            fileType: attachment ? attachment.type : null,
            fileName: attachment ? attachment.name : null
        };
        setMessages(prev => [...prev, userMessage]);
        setIsLoading(true);

        // Memory: Create session if it doesn't exist
        let currentSessionId = activeSessionId;
        if (!currentSessionId && guestId) {
            const { data: newSession } = await supabase
                .from('chat_sessions')
                .insert({ guest_id: guestId, title: text.substring(0, 30) + (text.length > 30 ? '...' : '') })
                .select()
                .single();
            if (newSession) {
                currentSessionId = newSession.id;
                setActiveSessionId(currentSessionId);
                loadSessions(guestId);
            }
        }

        // Memory: Save user message to DB
        if (currentSessionId) {
            await supabase.from('chat_messages').insert({ session_id: currentSessionId, role: 'user', content: text });
        }

        // Log query to Supabase (Fire & Forget)
        supabase.from('query_logs').insert({ query_text: text }).then(({ error }) => {
            if (error) console.error('Error logging query:', error);
        });

        try {
            let result;

            // RAG Retrieval Step (Real Vector Search)
            console.log('[ChatInterface] Starting RAG Search...');
            const ragResults = await searchLegalDatabase(text);
            let finalPrompt = text;

            if (ragResults.length > 0) {
                const contextBlock = ragResults.map(r =>
                    `SOURCE: ${r.source} (${r.section})\nCONTENT: ${r.text}`
                ).join("\n\n");

                finalPrompt = `[SYSTEM: Use the following LEGAL CONTEXT to answer the user's question. Cite the sources.]\n\n${contextBlock}\n\n[USER QUESTION]: ${text}`;
                console.log("RAG Context Injected:", ragResults.length, "documents");
            }

            if (attachment) {
                console.log('[ChatInterface] Processing attachment...');
                const imagePart = await fileToGenerativePart(attachment);
                result = await chatSessionRef.current.sendMessage([finalPrompt, imagePart]);
            } else {
                console.log('[ChatInterface] Sending text message...');
                result = await chatSessionRef.current.sendMessage(finalPrompt);
            }

            const response = await result.response;
            const fullText = response.text();
            console.log('[ChatInterface] Full response:', fullText);

            // Check for failure keywords to log failed query
            const failureKeywords = ["I don't know", "I cannot answer", "not enough information", "consult a lawyer"];
            if (failureKeywords.some(keyword => fullText.toLowerCase().includes(keyword.toLowerCase()))) {
                supabase.from('failed_queries').insert({
                    query_text: text,
                    reason: 'AI indicated uncertainty'
                }).then(({ error }) => {
                    if (error) console.error('Error logging failed query:', error);
                });
            }

            let structuredData = null;
            let displayText = fullText;

            // Try to parse JSON response
            try {
                let jsonString = fullText;

                // 1. Try to extract from markdown code block
                const codeBlockMatch = fullText.match(/```json\s*([\s\S]*?)\s*```/) || fullText.match(/```\s*([\s\S]*?)\s*```/);
                if (codeBlockMatch) {
                    jsonString = codeBlockMatch[1];
                } else {
                    // 2. If no code block, try to find the first '{' and last '}'
                    const firstBrace = fullText.indexOf('{');
                    const lastBrace = fullText.lastIndexOf('}');
                    if (firstBrace !== -1 && lastBrace !== -1) {
                        jsonString = fullText.substring(firstBrace, lastBrace + 1);
                    }
                }

                structuredData = JSON.parse(jsonString);

                // Handle different response types
                if (structuredData.type === 'general') {
                    displayText = structuredData.message;
                } else if (structuredData.type === 'assistance' || structuredData.type === 'complaint') {
                    displayText = structuredData.analysis;
                } else if (structuredData.analysis) {
                    // Fallback for legacy/mixed responses
                    displayText = structuredData.analysis;
                }
            } catch (jsonParseError) {
                console.warn("Could not parse structured JSON response:", jsonParseError);
                console.log("Raw response:", fullText);
                // If JSON parsing fails, use the fullText as is
                displayText = fullText;
            }

            const finalModelMessage = {
                role: 'model',
                text: displayText,
                structuredData: structuredData,
                ragSources: ragResults.map(r => ({ source: r.source, section: r.section }))
            };
            setMessages(prev => [...prev, finalModelMessage]);

            if (currentSessionId) {
                await supabase.from('chat_messages').insert({
                    session_id: currentSessionId,
                    role: 'model',
                    content: fullText, // Save raw text so Gemini history parser works
                    structured_data: structuredData,
                    rag_sources: finalModelMessage.ragSources
                });
            }
            if (isTTSEnabled) {
                speak(displayText);
            }
            return displayText; // Return for VoiceAssistant
        } catch (error) {
            console.error("Error sending message:", error);
            setMessages(prev => [...prev, { role: 'model', text: "Sorry, something went wrong. Please try again." }]);

            // Log technical error
            supabase.from('failed_queries').insert({
                query_text: text,
                reason: 'Technical Error: ' + error.message
            });
            return "Sorry, something went wrong. Please try again.";
        } finally {
            setIsLoading(false);
        }
    };

    const [isScrolled, setIsScrolled] = useState(false);

    const handleScroll = (e) => {
        const scrollTop = e.target.scrollTop;
        setIsScrolled(scrollTop > 20);
    };

    return (
        <div className="flex flex-col h-[100dvh] relative">
            {/* Sidebar Overlay */}
            <AnimatePresence>
                {isSidebarOpen && (
                    <>
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsSidebarOpen(false)} className="fixed inset-0 bg-black/60 z-40 backdrop-blur-sm" />
                        <motion.div initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }} transition={{ type: 'spring', damping: 25 }} className="fixed top-0 left-0 h-full w-72 bg-deepBlack border-r border-white/10 z-50 flex flex-col pt-4">
                            <div className="px-4 pb-4 border-b border-white/10 flex justify-between items-center">
                                <h2 className="font-bold text-white tracking-wider flex items-center gap-2">
                                    <MessageSquare size={18} className="text-neonBlue" /> CHAT HISTORY
                                </h2>
                                <button onClick={() => setIsSidebarOpen(false)} className="text-gray-400 hover:text-white p-1 rounded-full hover:bg-white/10 transition-colors">
                                    <X size={20} />
                                </button>
                            </div>

                            <div className="p-4">
                                <button onClick={startNewChat} className="w-full flex items-center justify-center gap-2 py-3 bg-neonBlue/10 text-neonBlue border border-neonBlue/30 hover:bg-neonBlue hover:text-white rounded-xl font-bold transition-all shadow-[0_0_15px_rgba(0,240,255,0.1)] hover:shadow-[0_0_20px_rgba(0,240,255,0.4)]">
                                    <Plus size={20} /> New Conversation
                                </button>
                            </div>

                            <div className="flex-1 overflow-y-auto px-2 space-y-1 custom-scrollbar pb-4">
                                {sessions.map(s => (
                                    <div key={s.id} onClick={() => loadSession(s.id)} className={`group relative cursor-pointer flex items-center justify-between p-3 rounded-xl transition-all border ${activeSessionId === s.id ? 'bg-white/10 border-white/20 text-white shadow-lg' : 'border-transparent text-gray-400 hover:bg-white/5 hover:text-gray-200'}`}>
                                        <div className="flex items-center gap-3 overflow-hidden pr-8">
                                            <MessageSquare size={16} className={`shrink-0 ${activeSessionId === s.id ? 'text-neonBlue' : 'text-gray-500'}`} />
                                            <span className="truncate text-sm font-medium">{s.title}</span>
                                        </div>
                                        <button onClick={(e) => deleteSession(s.id, e)} className="absolute right-3 opacity-0 group-hover:opacity-100 p-2 text-gray-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-all" title="Delete Chat">
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                ))}
                                {sessions.length === 0 && (
                                    <div className="text-center text-gray-500 text-sm mt-8 opacity-70">
                                        No past conversations found.
                                    </div>
                                )}
                            </div>
                        </motion.div>
                    </>
                )}
            </AnimatePresence>

            {/* Abstract Background Elements */}
            <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none z-0">
                <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-neonBlue/10 rounded-full blur-[100px] animate-float" style={{ animationDuration: '10s' }}></div>
                <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-saffron/10 rounded-full blur-[100px] animate-float" style={{ animationDuration: '15s', animationDelay: '2s' }}></div>
            </div>

            <AnimatePresence>
                {isVoiceMode && (
                    <VoiceAssistant
                        onClose={() => setIsVoiceMode(false)}
                        onSend={handleSend}
                        isProcessing={isLoading}
                    />
                )}
            </AnimatePresence>

            {/* RAG Dashboard Modal */}
            <RagDashboard isOpen={isRagOpen} onClose={() => setIsRagOpen(false)} />

            {/* Premium Header */}
            <header className={`relative z-10 pt-4 pb-2 px-4 md:px-6 flex items-center transition-all duration-300 ${isScrolled ? 'bg-black/40 backdrop-blur-md border-b border-white/5' : ''}`}>

                {/* Menu Button / History */}
                <div className="absolute left-4 md:left-6 z-30 transition-all">
                    <button onClick={() => setIsSidebarOpen(true)} className="p-2 text-gray-400 hover:text-white hover:bg-white/10 rounded-full transition-all border border-transparent hover:border-white/20">
                        <Menu size={24} />
                    </button>
                </div>

                {/* Dynamic Header - Absolute Positioning for True Center */}
                <div className={`absolute top-4 transition-all duration-500 ease-in-out z-20 ${isScrolled ? 'left-16 md:left-20 translate-x-0' : 'left-1/2 -translate-x-1/2'}`}>
                    <TypingHeader compact={isScrolled} />
                </div>

                {/* Right Buttons - Always on Right */}
                <div className="w-full flex justify-end items-center gap-2 md:gap-4 pointer-events-auto">

                    <select
                        value={chatLanguage}
                        onChange={handleLanguageChange}
                        className="bg-black/80 border border-white/20 text-white text-sm rounded-lg px-3 py-2 outline-none focus:border-neonBlue transition-all cursor-pointer shadow-lg hover:border-white/40 font-medium"
                    >
                        <option className="bg-gray-900 text-white" value="en-IN">English</option>
                        <option className="bg-gray-900 text-white" value="hi-IN">Hindi</option>
                        <option className="bg-gray-900 text-white" value="bn-IN">Bengali</option>
                        <option className="bg-gray-900 text-white" value="te-IN">Telugu</option>
                        <option className="bg-gray-900 text-white" value="ta-IN">Tamil</option>
                        <option className="bg-gray-900 text-white" value="mr-IN">Marathi</option>
                    </select>

                    <button
                        onClick={() => {
                            const newState = !isTTSEnabled;
                            setIsTTSEnabled(newState);
                            if (!newState) {
                                window.speechSynthesis.cancel();
                            }
                        }}
                        className={`p-3 rounded-full backdrop-blur-md border transition-all duration-300 ${isTTSEnabled
                            ? 'bg-green-500/20 text-green-400 border-green-500/30 shadow-[0_0_15px_rgba(74,222,128,0.2)]'
                            : 'bg-white/5 text-gray-400 border-white/10 hover:bg-white/10'}`}
                        title={isTTSEnabled ? "Mute TTS" : "Enable TTS"}
                    >
                        {isTTSEnabled ? <Volume2 size={20} /> : <VolumeX size={20} />}
                    </button>

                    <button
                        onClick={() => setIsVoiceMode(true)}
                        className="group relative p-3 rounded-full bg-gradient-to-r from-neonBlue to-blue-600 text-white shadow-[0_0_20px_rgba(0,240,255,0.3)] hover:shadow-[0_0_30px_rgba(0,240,255,0.5)] transition-all duration-300 border border-white/20"
                        title="Start Voice Call"
                    >
                        <Phone size={20} className="fill-current" />
                    </button>
                </div>
            </header>

            {/* Main Content Area */}
            <div className="flex-1 flex flex-col relative z-10 max-w-5xl mx-auto w-full overflow-hidden">

                {/* Chat Area */}
                <div
                    className="flex-1 overflow-y-auto px-4 md:px-8 space-y-6 pb-60 custom-scrollbar pt-24 md:pt-32"
                    onScroll={handleScroll}
                >
                    {messages.map((msg, idx) => (
                        <div key={idx}>
                            {msg.structuredData &&
                                (msg.structuredData.type === 'assistance' || msg.structuredData.type === 'complaint' || msg.structuredData.type === 'rti') &&
                                (msg.structuredData.guidance_ready || msg.structuredData.rti_draft) ? (
                                <GuidanceCard data={msg.structuredData} />
                            ) : (
                                <MessageBubble message={msg} />
                            )}
                        </div>
                    ))}
                    <div ref={messagesEndRef} />
                </div>

                {/* Input Area */}
                <div className="absolute bottom-0 left-0 w-full p-4 md:p-6 bg-gradient-to-t from-black via-black/90 to-transparent z-50 pointer-events-none">
                    <div className="pointer-events-auto">
                        <InputArea onSend={handleSend} isLoading={isLoading} />
                    </div>
                </div>
            </div>
        </div>
    );
}
