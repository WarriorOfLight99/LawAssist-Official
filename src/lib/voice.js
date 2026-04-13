export const startListening = (onResult, onEnd) => {
    // Check for browser support
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
        alert('Speech recognition is not supported in this browser.');
        return null;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();

    // Continuous listening like a phone call? No, for assistant we want turn-based usually.
    // Or make it configurable. For now, let's set to false to fix the loop issue.
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-IN'; // Default to Indian English
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
        // Concatenate all results for a full transcript
        const transcript = Array.from(event.results)
            .map(result => result[0].transcript)
            .join(' ');
        console.log('[Voice] Recognized:', transcript);
        if (onResult) onResult(transcript);
    };

    recognition.onend = () => {
        console.log('[Voice] Recognition ended');
        if (onEnd) onEnd();
    };

    recognition.onerror = (event) => {
        // Suppress 'no-speech' error as it's a normal part of the loop
        if (event.error === 'no-speech') {
            // console.log('[Voice] No speech detected, will retry');
        } else {
            console.error('[Voice] Speech recognition error', event.error);
        }
        if (onEnd) onEnd();
    };

    recognition.start();
    console.log('[Voice] Recognition started');
    return recognition;
};

export const speak = (text) => {
    return new Promise((resolve, reject) => {
        if (!('speechSynthesis' in window)) {
            resolve();
            return;
        }

        // Cancel any ongoing speech
        window.speechSynthesis.cancel();

        const utterance = new SpeechSynthesisUtterance(text);

        // Safety timeout: If speech takes too long or hangs, resolve anyway
        const safetyTimeout = setTimeout(() => {
            console.warn('[Voice] Speech timed out, resolving promise');
            resolve();
        }, 15000); // 15 seconds max

        const setVoice = () => {
            const voices = window.speechSynthesis.getVoices();
            // Priority: Indian English -> Any English -> First available
            const indianVoice = voices.find(v => v.lang.includes('IN') || v.lang.includes('hi-IN'));
            const englishVoice = voices.find(v => v.lang.includes('en-US') || v.lang.includes('en-GB'));

            if (indianVoice) {
                utterance.voice = indianVoice;
            } else if (englishVoice) {
                utterance.voice = englishVoice;
            }

            // Adjust rate and pitch for a more natural feel
            utterance.rate = 1.0;
            utterance.pitch = 1.0;

            utterance.onend = () => {
                clearTimeout(safetyTimeout);
                resolve();
            };

            utterance.onerror = (err) => {
                clearTimeout(safetyTimeout);
                console.error('[Voice] Speech synthesis error:', err);
                resolve(); // Resolve anyway to continue flow
            };

            window.speechSynthesis.speak(utterance);
        };

        if (window.speechSynthesis.getVoices().length > 0) {
            setVoice();
        } else {
            window.speechSynthesis.onvoiceschanged = setVoice;
        }
    });
};
