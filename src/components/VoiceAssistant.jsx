import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Mic, Volume2, Loader2 } from 'lucide-react';
import { useVoice } from '../hooks/useVoice';

export default function VoiceAssistant({ onClose, onSend }) {
    const { state, transcript, listen, stop, speak, cancel, isConfigLoaded } = useVoice();
    const [internalState, setInternalState] = useState('idle'); // idle, listening, processing, speaking
    const [displayTranscript, setDisplayTranscript] = useState('');

    // 1. Auto-start listening when config is ready
    useEffect(() => {
        if (isConfigLoaded) {
            startListeningSession();
        }
    }, [isConfigLoaded]);

    // 2. Cleanup on unmount
    useEffect(() => {
        return () => cancel();
    }, []);

    // 3. Sync UI with Hook State
    useEffect(() => {
        if (state === 'listening') {
            setInternalState('listening');
            setDisplayTranscript(transcript);
        } else if (state === 'speaking') {
            setInternalState('speaking');
        } else if (state === 'idle' && internalState === 'listening' && transcript) {
            // Hook went to idle after listening -> User finished speaking
            handleProcessing(transcript);
        }
    }, [state, transcript]);

    const startListeningSession = () => {
        setInternalState('listening');
        setDisplayTranscript('');
        listen();
    };

    const handleProcessing = async (text) => {
        // Filter noise
        if (!text || text.trim().length < 2) {
            setInternalState('speaking');
            speak("I didn't catch that. Could you please say it again?", () => {
                setInternalState('idle');
                startListeningSession(); // Retry listening
            });
            return;
        }

        setInternalState('processing');
        try {
            // Send to Gemini
            const responseText = await onSend(text);

            if (responseText) {
                setInternalState('speaking');
                speak(responseText, () => {
                    // On finish speaking, listen again
                    setInternalState('idle');
                    startListeningSession();
                });
            } else {
                setInternalState('idle');
                startListeningSession();
            }
        } catch (error) {
            console.error("Error processing voice:", error);
            setInternalState('idle');
            speak("I'm sorry, something went wrong.", () => startListeningSession());
        }
    };

    // Manual Interaction
    const handleMicClick = () => {
        if (internalState === 'idle') {
            startListeningSession();
        } else if (internalState === 'listening') {
            stop();
        }
    };

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/90 backdrop-blur-xl flex flex-col items-center justify-center p-6"
        >
            {/* Close Button */}
            <button
                onClick={() => {
                    cancel();
                    onClose();
                }}
                className="absolute top-6 right-6 p-4 rounded-full bg-white/10 hover:bg-white/20 text-white transition-all"
            >
                <X size={24} />
            </button>

            {/* Main Visual Area */}
            <div className="flex-1 flex flex-col items-center justify-center w-full max-w-2xl text-center space-y-12">

                {/* Status Text */}
                <div className="space-y-4">
                    <h2 className="text-3xl md:text-4xl font-bold text-white tracking-tight">
                        {internalState === 'listening' && "I'm listening..."}
                        {internalState === 'processing' && "Thinking..."}
                        {internalState === 'speaking' && "Speaking..."}
                        {internalState === 'idle' && "Tap to speak"}
                    </h2>

                    {/* Transcript Display */}
                    <p className="text-xl text-gray-400 min-h-[3rem] max-w-xl mx-auto leading-relaxed">
                        {internalState === 'listening' ? transcript : displayTranscript}
                    </p>
                </div>

                {/* Visualizer / Button */}
                <div className="relative">
                    {/* Rings Animation */}
                    {internalState === 'listening' && (
                        <>
                            <div className="absolute inset-0 bg-neonBlue/30 rounded-full animate-ping" style={{ animationDuration: '2s' }}></div>
                            <div className="absolute inset-0 bg-neonBlue/20 rounded-full animate-ping" style={{ animationDuration: '2s', animationDelay: '0.5s' }}></div>
                        </>
                    )}

                    {/* Main Button */}
                    <button
                        onClick={handleMicClick}
                        className={`relative z-10 w-32 h-32 rounded-full flex items-center justify-center transition-all duration-500 ${internalState === 'listening' ? 'bg-neonBlue shadow-[0_0_50px_rgba(0,240,255,0.5)] scale-110' :
                            internalState === 'processing' ? 'bg-saffron shadow-[0_0_50px_rgba(255,153,51,0.5)] animate-pulse' :
                                internalState === 'speaking' ? 'bg-green-500 shadow-[0_0_50px_rgba(74,222,128,0.5)]' :
                                    'bg-white/10 hover:bg-white/20 border-2 border-white/20'
                            }`}
                    >
                        {internalState === 'listening' && <Mic size={40} className="text-black" />}
                        {internalState === 'processing' && <Loader2 size={40} className="text-black animate-spin" />}
                        {internalState === 'speaking' && <Volume2 size={40} className="text-black" />}
                        {internalState === 'idle' && <Mic size={40} className="text-white" />}
                    </button>
                </div>
            </div>

            {/* Footer Hint */}
            <div className="pb-12 text-gray-500 text-sm uppercase tracking-widest">
                LawAssist Voice
            </div>
        </motion.div>
    );
}
