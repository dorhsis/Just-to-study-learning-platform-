/* ═══════════════════════════════════════════════════════ */
/* VOICE MODULE — Web Speech API TTS                      */
/* ═══════════════════════════════════════════════════════ */

const VoiceModule = (() => {
    let synth = window.speechSynthesis;
    let selectedVoice = null;
    let isEnabled = true;
    let rate = 0.88; // Slower, more calming and gentle pace
    let pitch = 1.15; // Higher pitch for a softer, tender feminine voice
    let isSpeaking = false;

    // Preferred voices in priority order (focusing on soft/gentle voices)
    const PREFERRED_VOICES = [
        'Serena (Enhanced)', // Serena is often softer UK English
        'Google UK English Female',
        'Tessa',
        'Moira',
        'Samantha (Enhanced)',
        'Samantha (Premium)',
        'Karen (Enhanced)',
        'Microsoft Aria Online',
        'Google US English'
    ];

    /**
     * Initialize voice module — loads available voices
     */
    function init() {
        if (!synth) {
            console.warn('SpeechSynthesis not supported');
            return;
        }

        // Voices may load asynchronously
        if (synth.getVoices().length > 0) {
            _selectBestVoice();
        }
        synth.onvoiceschanged = () => {
            _selectBestVoice();
        };
    }

    /**
     * Select the best available English voice
     */
    function _selectBestVoice() {
        const voices = synth.getVoices();
        const englishVoices = voices.filter(v => v.lang.startsWith('en'));

        if (englishVoices.length === 0) {
            selectedVoice = voices[0] || null;
            return;
        }

        // 1. Try to find the exact preferred voice in order
        for (const preferred of PREFERRED_VOICES) {
            const match = englishVoices.find(v => v.name === preferred || v.name.includes(preferred));
            if (match) {
                selectedVoice = match;
                console.log(`🎤 Selected high-quality voice: ${match.name} (${match.lang})`);
                return;
            }
        }

        // 2. Fallback: prefer female voices, then any English
        const femaleVoice = englishVoices.find(v =>
            v.name.toLowerCase().includes('female') ||
            v.name.includes('Samantha') ||
            v.name.includes('Karen') ||
            v.name.includes('Aria') ||
            v.name.includes('Zira')
        );

        selectedVoice = femaleVoice || englishVoices[0];
        console.log(`🎤 Selected voice fallback: ${selectedVoice.name} (${selectedVoice.lang})`);
    }

    /**
     * Speak text with the selected voice
     * @param {string} text - Text to speak
     * @param {Function} onStart - Callback when speech starts
     * @param {Function} onEnd - Callback when speech ends
     */
    function speak(text, onStart, onEnd) {
        if (!synth || !isEnabled || !text) return;

        // Cancel any ongoing speech
        stop();

        // Clean text: remove markdown, emojis, HTML
        const cleanText = text
            .replace(/\*\*(.*?)\*\*/g, '$1')
            .replace(/\*(.*?)\*/g, '$1')
            .replace(/#{1,6}\s/g, '')
            .replace(/```[\s\S]*?```/g, '')
            .replace(/`(.*?)`/g, '$1')
            .replace(/[🎓📊🗣️📚📖💬📝🔑⚙️✅❌🎉🎤✨🌟💡]/g, '')
            .replace(/<[^>]*>/g, '')
            .trim();

        if (!cleanText) return;

        // Split long text into chunks (browser limit ~300 chars)
        const chunks = _splitIntoChunks(cleanText, 250);
        let currentChunk = 0;

        function speakNextChunk() {
            if (currentChunk >= chunks.length) {
                isSpeaking = false;
                if (onEnd) onEnd();
                return;
            }

            const utterance = new SpeechSynthesisUtterance(chunks[currentChunk]);
            if (selectedVoice) utterance.voice = selectedVoice;
            utterance.rate = rate;
            utterance.pitch = pitch;
            utterance.volume = 1.0;

            utterance.onstart = () => {
                isSpeaking = true;
                if (currentChunk === 0 && onStart) onStart();
            };

            utterance.onend = () => {
                currentChunk++;
                speakNextChunk();
            };

            utterance.onerror = (e) => {
                if (e.error !== 'canceled') {
                    console.error('Speech error:', e.error);
                }
                isSpeaking = false;
                if (onEnd) onEnd();
            };

            synth.speak(utterance);
        }

        speakNextChunk();
    }

    /**
     * Split text into smaller chunks at sentence boundaries
     */
    function _splitIntoChunks(text, maxLen) {
        if (text.length <= maxLen) return [text];

        const chunks = [];
        const sentences = text.split(/(?<=[.!?])\s+/);
        let current = '';

        for (const sentence of sentences) {
            if ((current + ' ' + sentence).trim().length > maxLen && current) {
                chunks.push(current.trim());
                current = sentence;
            } else {
                current = (current + ' ' + sentence).trim();
            }
        }
        if (current.trim()) chunks.push(current.trim());

        return chunks;
    }

    /**
     * Stop current speech
     */
    function stop() {
        if (synth) {
            synth.cancel();
            isSpeaking = false;
        }
    }

    /**
     * Set voice enabled/disabled
     */
    function setEnabled(enabled) {
        isEnabled = enabled;
        if (!enabled) stop();
    }

    /**
     * Set speech rate
     */
    function setRate(newRate) {
        rate = parseFloat(newRate);
    }

    /**
     * Check if currently speaking
     */
    function getIsSpeaking() {
        return isSpeaking;
    }

    return {
        init,
        speak,
        stop,
        setEnabled,
        setRate,
        getIsSpeaking
    };
})();
