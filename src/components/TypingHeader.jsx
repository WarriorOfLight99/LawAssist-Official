import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const LANGUAGES = [
    { text: "LawAssist", lang: "English" },
    { text: "लॉ असिस्ट", lang: "Hindi" },
    { text: "లా అసిస్ట్", lang: "Telugu" },
    { text: "லா அசிஸ்ட்", lang: "Tamil" },
    { text: "ಲಾ ಅಸಿಸ್ಟ್", lang: "Kannada" },
    { text: "લૉ એસિસ્ટ", lang: "Gujarati" },
    { text: "ਲਾ ਅਸਿਸਟ", lang: "Punjabi" },
    { text: "ലോ അസിസ്റ്റ്", lang: "Malayalam" }
];

export default function TypingHeader({ compact = false }) {
    const [index, setIndex] = useState(0);
    const [subIndex, setSubIndex] = useState(0);
    const [reverse, setReverse] = useState(false);
    const [blink, setBlink] = useState(true);

    // Typing effect logic
    useEffect(() => {
        if (index >= LANGUAGES.length) {
            setIndex(0);
            return;
        }

        if (subIndex === LANGUAGES[index].text.length + 1 && !reverse) {
            // Finished typing, wait before erasing
            const timeout = setTimeout(() => {
                setReverse(true);
            }, 2000);
            return () => clearTimeout(timeout);
        }

        if (subIndex === 0 && reverse) {
            // Finished erasing, move to next word
            setReverse(false);
            setIndex((prev) => (prev + 1) % LANGUAGES.length);
            return;
        }

        const timeout = setTimeout(() => {
            setSubIndex((prev) => prev + (reverse ? -1 : 1));
        }, reverse ? 50 : 100); // Erase faster than type

        return () => clearTimeout(timeout);
    }, [subIndex, index, reverse]);

    // Blinking cursor
    useEffect(() => {
        const timeout2 = setInterval(() => {
            setBlink((prev) => !prev);
        }, 500);
        return () => clearInterval(timeout2);
    }, []);

    return (
        <motion.div
            layout
            className={`flex flex-col relative z-20 transition-all duration-500 ease-in-out ${compact ? 'items-start py-0' : 'items-center justify-center py-8'}`}
        >
            <div className="relative">
                {/* Glow effect behind text - Hide in compact mode */}
                {!compact && (
                    <div className="absolute -inset-4 bg-gradient-to-r from-saffron/20 via-neonBlue/20 to-saffron/20 blur-xl opacity-50 animate-pulse"></div>
                )}

                <motion.h1
                    layout
                    className={`font-bold tracking-tight relative z-10 flex items-center gap-2 transition-all duration-500 ${compact ? 'text-lg' : 'text-2xl md:text-4xl lg:text-6xl'}`}
                >
                    <span className="bg-clip-text text-transparent bg-gradient-to-r from-white via-gray-200 to-gray-400 leading-relaxed py-2 -my-2 px-1 inline-block">
                        {LANGUAGES[index].text.substring(0, subIndex)}
                    </span>
                    <span className={`bg-neonBlue ${blink ? 'opacity-100' : 'opacity-0'} transition-opacity duration-100 ${compact ? 'w-0.5 h-5' : 'w-1 h-8 md:h-14'}`}></span>
                </motion.h1>
            </div>

            <AnimatePresence>
                {!compact && (
                    <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        key={index}
                        className="mt-2 text-sm font-medium text-gray-500 uppercase tracking-widest"
                    >
                        {LANGUAGES[index].lang}
                    </motion.div>
                )}
            </AnimatePresence>
        </motion.div>
    );
}
