import { useState, useEffect, useRef, useCallback } from 'react';
import { speakWithSarvam, transcribeWithSarvam } from '../lib/sarvam';
import { startListening as startBrowserListening, speak as speakBrowser } from '../lib/voice';
import { supabase } from '../lib/supabase';
import { convertChunksToWavBlob } from '../lib/audioUtils';

export const useVoice = () => {
    const [state, setState] = useState('idle'); // idle, listening, processing, speaking
    const [transcript, setTranscript] = useState('');
    const [useSarvam, setUseSarvam] = useState(false);
    const [isConfigLoaded, setIsConfigLoaded] = useState(false);

    // Refs for managing state and resources
    const isCancelledRef = useRef(false);
    const mediaRecorderRef = useRef(null);
    const audioChunksRef = useRef([]);
    const currentAudioController = useRef(null);
    const streamRef = useRef(null);
    const browserRecognitionRef = useRef(null);

    // VAD (Voice Activity Detection) Refs
    const audioContextRef = useRef(null);
    const vadIntervalRef = useRef(null);
    const silenceStartRef = useRef(Date.now());

    // 1. Check Configuration on Mount
    useEffect(() => {
        const checkConfig = async () => {
            try {
                const { data } = await supabase.from('settings').select('value').eq('key', 'sarvam_api_key').single();
                if (data && data.value) {
                    console.log('[useVoice] Sarvam API Key found. Using Sarvam.');
                    setUseSarvam(true);
                } else {
                    console.log('[useVoice] Sarvam API Key missing. Using Browser Fallback.');
                    setUseSarvam(false);
                }
            } catch (error) {
                console.error('[useVoice] Config check failed:', error);
                setUseSarvam(false);
            } finally {
                setIsConfigLoaded(true);
            }
        };
        checkConfig();
    }, []);

    // 2. Cleanup on Unmount
    useEffect(() => {
        return () => {
            isCancelledRef.current = true; // Force cancel pending operations
            stopRecording();
            if (browserRecognitionRef.current) browserRecognitionRef.current.stop();
            if (currentAudioController.current) currentAudioController.current.stop();
            window.speechSynthesis.cancel();
        };
    }, []);

    // 3. Start Recording (Listening)
    const startRecording = async () => {
        isCancelledRef.current = false; // Reset cancellation flag

        if (!useSarvam) {
            // --- Browser Fallback ---
            setState('listening');
            browserRecognitionRef.current = startBrowserListening(
                (text) => setTranscript(text),
                () => setState('idle')
            );
            return;
        }

        // --- Sarvam Implementation ---
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            streamRef.current = stream;

            // Setup VAD (Silence Detection)
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            if (audioContext.state === 'suspended') {
                await audioContext.resume();
            }
            audioContextRef.current = audioContext;
            const analyser = audioContext.createAnalyser();
            analyser.fftSize = 256;
            const source = audioContext.createMediaStreamSource(stream);
            source.connect(analyser);
            const dataArray = new Uint8Array(analyser.frequencyBinCount);
            silenceStartRef.current = Date.now();

            const startTime = Date.now();
            vadIntervalRef.current = setInterval(() => {
                analyser.getByteFrequencyData(dataArray);
                const volume = dataArray.reduce((a, b) => a + b) / dataArray.length;

                // console.log('[useVoice] Volume:', volume.toFixed(1));

                if (volume > 20) { // Increased threshold (was 10)
                    silenceStartRef.current = Date.now();
                } else if (Date.now() - silenceStartRef.current > 2000) { // Reduced silence (was 2500)
                    console.log('[useVoice] Auto-stop: Silence detected.');
                    stopRecording();
                }

                // Safety: Stop after 10s max
                if (Date.now() - startTime > 10000) {
                    console.log('[useVoice] Auto-stop: Max duration reached.');
                    stopRecording();
                }
            }, 100);

            // Setup MediaRecorder
            const mediaRecorder = new MediaRecorder(stream);
            mediaRecorderRef.current = mediaRecorder;
            audioChunksRef.current = [];

            mediaRecorder.ondataavailable = (event) => {
                if (event.data.size > 0) audioChunksRef.current.push(event.data);
            };

            mediaRecorder.onstop = async () => {
                // Cleanup VAD
                if (vadIntervalRef.current) clearInterval(vadIntervalRef.current);
                if (audioContextRef.current?.state !== 'closed') audioContextRef.current.close();

                // Check Cancellation
                if (isCancelledRef.current) {
                    console.log('[useVoice] Recording cancelled. Discarding audio.');
                    setState('idle');
                    return;
                }

                // Process Audio
                if (audioChunksRef.current.length > 0) {
                    setState('processing');
                    try {
                        const mimeType = mediaRecorderRef.current ? mediaRecorderRef.current.mimeType : 'audio/webm';
                        const audioBlob = await convertChunksToWavBlob(audioChunksRef.current, mimeType);
                        const text = await transcribeWithSarvam(audioBlob);
                        if (text?.trim()) {
                            setTranscript(text);
                            setState('idle');
                        } else {
                            setState('idle');
                        }
                    } catch (error) {
                        console.error('[useVoice] Transcription failed:', error);
                        setState('idle');
                    }
                } else {
                    setState('idle');
                }
            };

            mediaRecorder.start();
            setState('listening');
            setTranscript('');

        } catch (err) {
            console.error('[useVoice] Microphone access error:', err);
            alert("Microphone access denied or not available.");
            setState('idle');
        }
    };

    // 4. Stop Recording
    const stopRecording = () => {
        if (!useSarvam) {
            if (browserRecognitionRef.current) browserRecognitionRef.current.stop();
            return;
        }

        if (vadIntervalRef.current) clearInterval(vadIntervalRef.current);
        if (mediaRecorderRef.current?.state !== 'inactive') mediaRecorderRef.current.stop();
        if (streamRef.current) streamRef.current.getTracks().forEach(track => track.stop());
    };

    // 5. Public Actions
    const listen = useCallback(() => {
        if (state === 'speaking' || state === 'processing') return;
        startRecording();
    }, [state, useSarvam]);

    const stop = useCallback(() => {
        stopRecording();
    }, [useSarvam]);

    const speak = useCallback(async (text, onEnd) => {
        setState('speaking');
        setTranscript(''); // Clear transcript to prevent double-processing

        try {
            stopRecording(); // Ensure mic is off

            if (useSarvam) {
                const controller = speakWithSarvam(text);
                currentAudioController.current = controller;
                await controller.complete;
            } else {
                await speakBrowser(text);
            }
        } catch (e) {
            console.error('[useVoice] TTS Error:', e);
            await speakBrowser(text); // Fallback
        } finally {
            setState('idle');
            if (onEnd) onEnd();
        }
    }, [useSarvam]);

    const cancel = useCallback(() => {
        isCancelledRef.current = true;
        stopRecording();
        if (currentAudioController.current) currentAudioController.current.stop();
        window.speechSynthesis.cancel();
        setState('idle');
        setTranscript('');
    }, [useSarvam]);

    return {
        state,
        transcript,
        listen,
        stop,
        speak,
        cancel,
        usingSarvam: useSarvam,
        isConfigLoaded
    };
};
