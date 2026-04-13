import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Trophy, Clock, AlertCircle, Play, RefreshCw, CheckCircle, XCircle } from 'lucide-react';
import { generateQuiz } from '../lib/gemini';
import confetti from 'canvas-confetti';

export default function QuizModal({ isOpen, onClose }) {
    const [gameState, setGameState] = useState('intro'); // intro, loading, playing, result
    const [language, setLanguage] = useState('English');
    const [questions, setQuestions] = useState([]);
    const [currentQIndex, setCurrentQIndex] = useState(0);
    const [score, setScore] = useState(0);
    const [timeLeft, setTimeLeft] = useState(20);
    const [selectedOption, setSelectedOption] = useState(null);
    const [isAnswered, setIsAnswered] = useState(false);
    const [quizData, setQuizData] = useState(null);

    // Timer Logic
    useEffect(() => {
        let timer;
        if (gameState === 'playing' && timeLeft > 0 && !isAnswered) {
            timer = setInterval(() => {
                setTimeLeft((prev) => prev - 1);
            }, 1000);
        } else if (timeLeft === 0 && !isAnswered) {
            handleTimeOut();
        }
        return () => clearInterval(timer);
    }, [gameState, timeLeft, isAnswered]);

    const startGame = async () => {
        setGameState('loading');
        try {
            const data = await generateQuiz(language);
            setQuizData(data);
            setQuestions(data.questions);
            setScore(0);
            setCurrentQIndex(0);
            setTimeLeft(20);
            setGameState('playing');
        } catch (error) {
            console.error("Quiz Error:", error);
            alert("Failed to load quiz. Please try again.");
            setGameState('intro');
        }
    };

    const handleOptionClick = (optionIndex) => {
        if (isAnswered) return;
        setSelectedOption(optionIndex);
        setIsAnswered(true);

        const currentQ = questions[currentQIndex];
        if (optionIndex === currentQ.correct_answer_index) {
            setScore((prev) => prev + 1);
            confetti({
                particleCount: 50,
                spread: 60,
                origin: { y: 0.7 }
            });
        }
    };

    const handleTimeOut = () => {
        setIsAnswered(true);
        setSelectedOption(-1); // No option selected
    };

    const nextQuestion = () => {
        if (currentQIndex < questions.length - 1) {
            setCurrentQIndex((prev) => prev + 1);
            setTimeLeft(20);
            setIsAnswered(false);
            setSelectedOption(null);
        } else {
            setGameState('result');
            if (score > questions.length / 2) {
                confetti({
                    particleCount: 200,
                    spread: 100,
                    origin: { y: 0.6 }
                });
            }
        }
    };

    if (!isOpen) return null;

    return (
        <AnimatePresence>
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md p-4"
            >
                <div className="bg-gray-900 border border-white/10 w-full max-w-2xl rounded-2xl overflow-hidden shadow-2xl relative">

                    {/* Close Button */}
                    <button
                        onClick={onClose}
                        className="absolute top-4 right-4 text-gray-400 hover:text-white transition-colors z-10"
                    >
                        <X size={24} />
                    </button>

                    {/* --- INTRO SCREEN --- */}
                    {gameState === 'intro' && (
                        <div className="p-8 text-center space-y-8">
                            <div className="w-24 h-24 bg-neonBlue/20 rounded-full flex items-center justify-center mx-auto mb-6">
                                <Trophy size={48} className="text-neonBlue" />
                            </div>
                            <h2 className="text-3xl font-bold text-white">Know Your Rights Quiz</h2>
                            <p className="text-gray-400">Test your knowledge of Indian Consumer Laws! <br /> 15 Questions • 20 Seconds each</p>

                            <div className="grid grid-cols-3 gap-3 max-h-60 overflow-y-auto pr-2 custom-scrollbar">
                                {[
                                    'English', 'Hindi', 'Bengali', 'Telugu',
                                    'Marathi', 'Tamil', 'Urdu', 'Gujarati',
                                    'Kannada', 'Malayalam', 'Odia', 'Punjabi', 'Assamese'
                                ].map(lang => (
                                    <button
                                        key={lang}
                                        onClick={() => setLanguage(lang)}
                                        className={`px-3 py-2 rounded-lg border text-sm transition-all ${language === lang ? 'bg-neonBlue text-black border-neonBlue font-bold' : 'bg-white/5 text-gray-400 border-white/10 hover:bg-white/10'}`}
                                    >
                                        {lang}
                                    </button>
                                ))}
                            </div>

                            <button
                                onClick={startGame}
                                className="w-full bg-gradient-to-r from-neonBlue to-blue-600 text-white font-bold py-4 rounded-xl text-xl hover:scale-[1.02] transition-transform flex items-center justify-center gap-3"
                            >
                                <Play size={24} fill="currentColor" /> Start Challenge
                            </button>
                        </div>
                    )}

                    {/* --- LOADING SCREEN --- */}
                    {gameState === 'loading' && (
                        <div className="p-12 text-center space-y-6">
                            <div className="animate-spin w-16 h-16 border-4 border-neonBlue border-t-transparent rounded-full mx-auto"></div>
                            <h3 className="text-xl text-white font-medium">Generating Quiz...</h3>
                        </div>
                    )}

                    {/* --- PLAYING SCREEN --- */}
                    {gameState === 'playing' && questions.length > 0 && (
                        <div className="p-6 md:p-8">
                            {/* Header Stats */}
                            <div className="flex justify-between items-center mb-8">
                                <div className="text-gray-400 text-sm font-mono">
                                    Question {currentQIndex + 1}/{questions.length}
                                </div>
                                <div className={`flex items-center gap-2 font-mono text-xl font-bold ${timeLeft < 5 ? 'text-red-500 animate-pulse' : 'text-neonBlue'}`}>
                                    <Clock size={20} /> {timeLeft}s
                                </div>
                            </div>

                            {/* Question */}
                            <h3 className="text-xl md:text-2xl text-white font-bold mb-8 leading-relaxed">
                                {questions[currentQIndex].question}
                            </h3>

                            {/* Options */}
                            <div className="space-y-3 mb-8">
                                {questions[currentQIndex].options.map((opt, idx) => {
                                    let statusClass = "bg-white/5 border-white/10 hover:bg-white/10";
                                    if (isAnswered) {
                                        if (idx === questions[currentQIndex].correct_answer_index) {
                                            statusClass = "bg-green-500/20 border-green-500 text-green-400";
                                        } else if (idx === selectedOption) {
                                            statusClass = "bg-red-500/20 border-red-500 text-red-400";
                                        } else {
                                            statusClass = "opacity-50";
                                        }
                                    }

                                    return (
                                        <button
                                            key={idx}
                                            onClick={() => handleOptionClick(idx)}
                                            disabled={isAnswered}
                                            className={`w-full text-left p-4 rounded-xl border transition-all flex justify-between items-center ${statusClass}`}
                                        >
                                            <span className="font-medium text-white">{opt}</span>
                                            {isAnswered && idx === questions[currentQIndex].correct_answer_index && <CheckCircle size={20} />}
                                            {isAnswered && idx === selectedOption && idx !== questions[currentQIndex].correct_answer_index && <XCircle size={20} />}
                                        </button>
                                    );
                                })}
                            </div>

                            {/* Explanation / Next */}
                            {isAnswered && (
                                <motion.div
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    className="bg-blue-900/20 border border-blue-500/30 p-4 rounded-xl mb-6"
                                >
                                    <p className="text-blue-300 text-sm">
                                        <span className="font-bold">Explanation:</span> {questions[currentQIndex].explanation}
                                    </p>
                                </motion.div>
                            )}

                            {isAnswered && (
                                <button
                                    onClick={nextQuestion}
                                    className="w-full bg-neonBlue text-black font-bold py-3 rounded-xl hover:bg-blue-400 transition-colors"
                                >
                                    {currentQIndex < questions.length - 1 ? "Next Question" : "See Results"}
                                </button>
                            )}
                        </div>
                    )}

                    {/* --- RESULT SCREEN --- */}
                    {gameState === 'result' && (
                        <div className="p-8 text-center space-y-8">
                            <div className="w-32 h-32 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full flex items-center justify-center mx-auto shadow-[0_0_50px_rgba(255,165,0,0.4)]">
                                <Trophy size={64} className="text-white" />
                            </div>

                            <div>
                                <h2 className="text-4xl font-bold text-white mb-2">{score} / {questions.length}</h2>
                                <p className="text-xl text-neonBlue font-medium">
                                    {score === questions.length ? "Consumer Protection Legend! 🏆" :
                                        score > 10 ? "Legal Eagle! 🦅" :
                                            score > 5 ? "Informed Citizen! 📜" : "Keep Learning! 📚"}
                                </p>
                            </div>

                            <div className="bg-white/5 p-6 rounded-xl border border-white/10 text-left">
                                <h4 className="text-gray-400 text-sm uppercase tracking-wider mb-2">Did You Know?</h4>
                                <p className="text-white italic">"{quizData?.fun_fact}"</p>
                            </div>

                            <div className="flex gap-4">
                                <button
                                    onClick={() => setGameState('intro')}
                                    className="flex-1 bg-white/10 hover:bg-white/20 text-white font-bold py-3 rounded-xl transition-colors flex items-center justify-center gap-2"
                                >
                                    <RefreshCw size={20} /> Play Again
                                </button>
                                <button
                                    onClick={onClose}
                                    className="flex-1 bg-neonBlue hover:bg-blue-500 text-black font-bold py-3 rounded-xl transition-colors"
                                >
                                    Close
                                </button>
                            </div>
                        </div>
                    )}

                </div>
            </motion.div>
        </AnimatePresence>
    );
}
