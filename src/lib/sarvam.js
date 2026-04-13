import { supabase } from './supabase';

let cachedConfig = {
    apiKey: null,
    speaker: "anushka",
    pace: 1.0,
    pitch: 0,
    language: "hi-IN"
};

const getSarvamConfig = async () => {
    // Always fetch fresh to ensure updates apply immediately
    const { data } = await supabase.from('settings').select('*');
    if (data) {
        const settings = data.reduce((acc, curr) => ({ ...acc, [curr.key]: curr.value }), {});
        if (settings.sarvam_api_key) cachedConfig.apiKey = settings.sarvam_api_key;
        if (settings.sarvam_speaker) cachedConfig.speaker = settings.sarvam_speaker;
        if (settings.sarvam_pace) cachedConfig.pace = Number(settings.sarvam_pace);
        if (settings.sarvam_pitch) cachedConfig.pitch = Number(settings.sarvam_pitch);
        if (settings.sarvam_language) cachedConfig.language = settings.sarvam_language;
    }
    return cachedConfig;
};

export const speakWithSarvam = (text) => {
    let audio = null;
    let audioUrl = null;
    let isCancelled = false;

    const promise = new Promise(async (resolve, reject) => {
        try {
            const config = await getSarvamConfig();
            if (!config.apiKey) throw new Error("Sarvam API Key is missing. Please configure it in the Admin Dashboard.");

            if (isCancelled) return resolve(); // Abort if cancelled before fetch

            console.log(`[${new Date().toLocaleTimeString()}] Sarvam TTS: Speaker=${config.speaker}, Pace=${config.pace}`);

            const response = await fetch('https://api.sarvam.ai/text-to-speech', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'api-subscription-key': config.apiKey,
                },
                body: JSON.stringify({
                    text: text.replace(/[*#_`~]/g, ''), // Strip markdown symbols for clean speech
                    target_language_code: config.language,
                    speaker: config.speaker,
                    pitch: config.pitch,
                    pace: config.pace,
                    loudness: 1.5,
                    speech_sample_rate: 16000,
                    enable_preprocessing: true,
                    model: "bulbul:v2"
                }),
            });

            if (isCancelled) return resolve(); // Abort if cancelled during fetch

            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(`Sarvam API Error: ${response.status} ${response.statusText} - ${errorText}`);
            }

            const data = await response.json();
            // Sarvam returns base64 audio in 'audios' array
            const base64Audio = data.audios[0];

            // Convert base64 to blob
            const binaryString = window.atob(base64Audio);
            const len = binaryString.length;
            const bytes = new Uint8Array(len);
            for (let i = 0; i < len; i++) {
                bytes[i] = binaryString.charCodeAt(i);
            }
            const audioBlob = new Blob([bytes], { type: 'audio/wav' });

            if (isCancelled) return resolve(); // Abort if cancelled before play

            audioUrl = URL.createObjectURL(audioBlob);
            audio = new Audio(audioUrl);

            audio.onended = () => {
                resolve();
                if (audioUrl) URL.revokeObjectURL(audioUrl);
            };

            audio.onerror = (e) => {
                console.error("Audio playback error", e);
                resolve();
            };

            await audio.play();

        } catch (error) {
            console.error("Sarvam TTS Error:", error);
            if (!isCancelled) {
                // Fallback to browser TTS
                const utterance = new SpeechSynthesisUtterance(text);
                utterance.onend = resolve;
                window.speechSynthesis.speak(utterance);
            } else {
                resolve();
            }
        }
    });

    return {
        complete: promise,
        stop: () => {
            isCancelled = true;
            if (audio) {
                audio.pause();
                audio.currentTime = 0;
            }
            if (window.speechSynthesis.speaking) {
                window.speechSynthesis.cancel();
            }
        }
    };
};

export const transcribeWithSarvam = async (audioBlob) => {
    const config = await getSarvamConfig();
    if (!config.apiKey) throw new Error("Sarvam API Key is missing. Please configure it in the Admin Dashboard.");

    const formData = new FormData();
    formData.append('file', audioBlob, 'recording.wav');
    formData.append('model', 'saarika:v2.5'); // Using saarika:v2.5 for STT

    try {
        console.log(`[${new Date().toLocaleTimeString()}] Sarvam STT Request started...`);
        // Use 'speech-to-text' instead of 'speech-to-text-translate' to get original language transcript
        const response = await fetch('https://api.sarvam.ai/speech-to-text', {
            method: 'POST',
            headers: {
                'api-subscription-key': config.apiKey,
            },
            body: formData,
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`Sarvam STT Error: ${response.status} ${response.statusText} - ${errorText}`);
        }

        const data = await response.json();
        console.log("Sarvam STT Response:", data);
        return data.transcript;

    } catch (error) {
        console.error("Sarvam STT Failed:", error);
        throw error;
    }
};
