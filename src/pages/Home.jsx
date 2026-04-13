import React, { useState } from 'react';
import IntroAnimation from '../components/IntroAnimation';
import ChatInterface from '../components/ChatInterface';

export default function Home() {
    const [showIntro, setShowIntro] = useState(true);

    return (
        <div className="min-h-screen bg-deepBlack text-white relative overflow-hidden font-sans">
            {/* Global Background Effects */}
            <div className="fixed inset-0 z-0 pointer-events-none">
                <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-neonBlue/10 rounded-full blur-[120px] animate-pulse-slow"></div>
                <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-saffron/10 rounded-full blur-[120px] animate-pulse-slow" style={{ animationDelay: '1.5s' }}></div>
            </div>

            {showIntro ? (
                <IntroAnimation onComplete={() => setShowIntro(false)} />
            ) : (
                <ChatInterface />
            )}
        </div>
    );
}
