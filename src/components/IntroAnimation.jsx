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

export default function IntroAnimation({ onComplete }) {
    const [index, setIndex] = useState(0);
    const [displayText, setDisplayText] = useState("");
    const [isDeleting, setIsDeleting] = useState(false);

    useEffect(() => {
        const currentLang = LANGUAGES[index];
        const fullText = currentLang.text;

        const typeSpeed = isDeleting ? 50 : 150;
        const pauseTime = 2000;

        const timeout = setTimeout(() => {
            if (!isDeleting) {
                // Typing
                setDisplayText(fullText.substring(0, displayText.length + 1));
                if (displayText === fullText) {
                    setTimeout(() => setIsDeleting(true), pauseTime);
                }
            } else {
                // Deleting
                setDisplayText(fullText.substring(0, displayText.length - 1));
                if (displayText === "") {
                    setIsDeleting(false);
                    setIndex((prev) => (prev + 1) % LANGUAGES.length);
                }
            }
        }, typeSpeed);

        return () => clearTimeout(timeout);
    }, [displayText, isDeleting, index]);

    return (
        <div className="flex flex-col items-center justify-center h-screen bg-deepBlack text-white relative overflow-hidden z-50">
            {/* Background Effects */}
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-neonBlue/10 via-transparent to-transparent opacity-50 animate-pulse-slow"></div>

            <div className="z-10 text-center">
                <h1 className="text-5xl md:text-7xl font-bold mb-4 tracking-tight min-h-[6rem] md:min-h-[8rem] flex items-center justify-center">
                    <span className="bg-clip-text text-transparent bg-gradient-to-r from-neonBlue to-white neon-text leading-relaxed py-2 -my-2 px-1 inline-block">
                        {displayText}
                    </span>
                    <span className="typing-cursor text-saffron ml-1 text-5xl md:text-7xl"></span>
                </h1>

                <motion.p
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.5 }}
                    className="text-gray-400 text-lg md:text-xl mt-8 font-light"
                >
                    AI-Powered Consumer Rights Assistant for Every Indian 🇮🇳
                </motion.p>

                <motion.button
                    whileHover={{ scale: 1.05, boxShadow: "0 0 20px rgba(0, 180, 216, 0.5)" }}
                    whileTap={{ scale: 0.95 }}
                    onClick={onComplete}
                    className="mt-12 px-8 py-3 bg-neonBlue/20 border border-neonBlue text-neonBlue rounded-full font-semibold tracking-wide backdrop-blur-sm hover:bg-neonBlue hover:text-black transition-all duration-300"
                >
                    START ASSISTANCE
                </motion.button>
            </div>
        </div>
    );
}
