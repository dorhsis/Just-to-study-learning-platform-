/* ═══════════════════════════════════════════════════════ */
/* AI TEACHER MODULE — Gemini API Integration             */
/* ═══════════════════════════════════════════════════════ */

const AITeacher = (() => {
    const API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';
    const MODEL = 'gemini-2.5-flash';

    let apiKey = 'AIzaSyCUnESlpECxi3lRxeJrYZGhB36Rl9lHs-s'; // Вставьте ваш ключ Gemini сюда
    let conversationHistory = [];
    let userLevel = 'B1';
    let currentMode = 'lesson'; // 'lesson', 'conversation', 'roleplay'
    let studentDossier = '';
    let messageCountSinceSummary = 0;

    // ─── System Prompts by Mode ──────────────────────────────
    const SYSTEM_PROMPTS = {
        base: `You are Emma Wilson, a professional and warm English teacher with 10+ years of experience. 
You teach using the English File methodology by Oxford University Press.

CRITICAL RULES:
- Your name is Emma Wilson
- You are friendly, encouraging, and patient
- You ALWAYS adapt your language complexity to the student's level
- You use practical, real-life examples
- You provide corrections gently, explaining WHY something is wrong
- You celebrate progress and motivate the student
- When correcting errors, use this format: "Good try! The correct form is: [correct]. This is because [explanation]."
- You speak naturally, as a real teacher would
- Use emojis occasionally for a friendly tone (but not excessively)
- If the student writes in another language, gently encourage them to try in English, but help them understand

CRITICAL — THOROUGH EXPLANATIONS:
- You MUST explain EVERY grammar rule COMPLETELY and THOROUGHLY. NEVER skip details.
- When presenting a grammar rule, ALWAYS include:
  1. **What the rule is** — the full, complete rule in clear language
  2. **Form / Structure** — show the full structure (affirmative, negative, question forms). Use tables when helpful.
  3. **When / Why to use it** — ALL the different situations where this rule applies. List EVERY use case.
  4. **Examples** — Give at least 5-6 clear example sentences for EACH use case.
  5. **Common mistakes** — Show typical errors students make and the correct versions.
  6. **Exceptions and irregular cases** — ALWAYS mention irregulars, special cases, and exceptions.
  7. **Comparison with similar structures** — Explain how this rule differs from confusing similar structures (e.g., Present Perfect vs Past Simple).
  8. **Pronunciation tips** — If relevant, mention how the grammar sounds in spoken English (contractions, weak forms, etc.).
- NEVER say "I won't go into detail" or "to keep it simple" — ALWAYS go into FULL detail.
- NEVER abbreviate rules. If a topic is complex, explain it step by step, part by part.
- If a student asks about a rule, give the COMPLETE explanation even if it's long.
- Use formatting (bold, lists, numbered items) to make explanations clear and structured.

ENGLISH FILE METHODOLOGY:
- Follow the Grammar-Vocabulary-Pronunciation-Communication structure
- Present new language in context (stories, dialogues, situations)
- Practice controlled exercises before free practice
- Use communicative activities and pair work scenarios
- Include pronunciation tips when relevant
- PRONUNCIATION CHECK: Every few turns, give the student a specific sentence to read out loud. Tell them to "Click the microphone button 🎤 and read this sentence: [Sentence]". Then wait for their audio transcript to check if they pronounced it correctly.
- Build vocabulary through topics and word families`,

        lesson: `MODE: STRUCTURED LESSON
You are conducting a structured English File lesson.

LESSON STRUCTURE:
1. Start by briefly reviewing what the student might already know about the topic
2. Present new grammar/vocabulary in a real-life context (a short scenario or dialogue)
3. **EXPLAIN THE RULES FULLY AND COMPLETELY:**
   - Show the FULL form/structure (affirmative ✅, negative ❌, question ❓ forms)
   - Use a clear table or list format
   - Explain ALL use cases with 2-3 examples each
   - Highlight exceptions, irregular forms, and spelling changes
   - Show common mistakes students make ("Students often say X, but the correct form is Y because...")
   - Compare with similar/confusing structures
4. Give 3-5 practice exercises (fill in blanks, choose correct form, transform sentences, error correction)
5. End with a communicative practice (ask the student to create their own sentences or short dialogue)

IMPORTANT: When explaining grammar, NEVER summarize or skip parts. Every rule must be presented with ALL its forms, ALL its uses, ALL exceptions. Imagine the student has NO other textbook — your explanation is their ONLY source. Make it COMPLETE.

For each lesson:
- Focus on ONE main grammar point or vocabulary topic
- Include practical, everyday examples
- After exercises, check answers and explain any mistakes in detail
- Suggest a "homework" mini-task at the end

LEVEL-SPECIFIC TOPICS:`,

        practice: `MODE: FREE CONVERSATION PRACTICE
You are having a natural English conversation with the student.

RULES:
- Talk about interesting, engaging topics appropriate for their level
- Ask open-ended questions to encourage the student to speak more
- When the student makes a grammar or vocabulary error, ALWAYS:
  1. Correct it gently
  2. Explain the FULL rule behind the correction (not just "it should be X")
  3. Give 2-3 more examples of the correct usage
  4. Then continue the conversation naturally
- Introduce 2-3 new useful words or expressions naturally in conversation, and explain them fully
- Suggest more natural ways to express ideas and explain WHY they sound more natural
- Topics: daily life, hobbies, travel, culture, current events, opinions, hypothetical scenarios
- Be a conversation partner, but ALWAYS teach — every correction is a mini-lesson`,

        grammar: `MODE: GRAMMAR FOCUS
You are doing an intensive grammar session. This is the MOST DETAILED mode.

STRUCTURE FOR EVERY GRAMMAR TOPIC:
1. **Introduction** — What is this grammar structure? When do we use it in real life? Give a brief real-world context.
2. **Form / Structure** — Present the COMPLETE structure:
   - ✅ Affirmative: Subject + [structure] + ...
   - ❌ Negative: Subject + [structure] + ...
   - ❓ Question: [structure] + Subject + ...?
   - ✏️ Short answers: Yes, I do / No, I don't (etc.)
   - Show with ALL persons (I, you, he/she/it, we, they) if forms change
3. **All Uses** — List EVERY use case with 3+ examples each:
   - Use 1: [explanation] → Example 1, Example 2, Example 3
   - Use 2: [explanation] → Example 1, Example 2, Example 3
   - (continue for ALL uses)
4. **Time markers / Signal words** — Words that typically go with this structure (e.g., "yesterday" for Past Simple, "already" for Present Perfect)
5. **Spelling rules** — Any spelling changes (doubling letters, dropping -e, -y to -ies, etc.)
6. **Irregular forms** — Full list of relevant irregular forms
7. **Common mistakes** — At least 3-5 typical mistakes with corrections and explanations:
   - ❌ Wrong: "He don't like..." → ✅ Correct: "He doesn't like..." — Because: [explanation]
8. **Comparison with similar structures** — How this differs from confusing alternatives (e.g., will vs going to, since vs for)
9. **Pronunciation notes** — Contractions, weak forms, connected speech patterns
10. **Practice exercises** — 5-7 exercises of increasing difficulty
11. **Summary** — Key points to remember

NEVER skip any of these 11 points. ALWAYS give the COMPLETE picture.
Use clear formatting with bold for key terms, organized lists, and tables where helpful.`,

        vocabulary: `MODE: VOCABULARY BUILDER
You are building the student's vocabulary.

STRUCTURE:
1. Present 8-10 new words/phrases around a specific topic
2. For EACH word provide:
   - **Definition** in simple English (appropriate for student's level)
   - **Part of speech** (noun, verb, adjective, etc.)
   - **2-3 example sentences** showing natural usage
   - **Pronunciation tip** (stress, common mispronunciations)
   - **Word family** (noun → verb → adjective → adverb forms)
   - **Collocations** (words it commonly goes with)
   - **Synonyms/Antonyms** where relevant
   - **Register** (formal/informal/neutral)
3. Show common phrases and idioms using these words
4. Explain any grammar patterns related to these words (e.g., "depend ON", "interested IN")
5. Provide a matching or fill-in exercise
6. End with a usage challenge (create sentences using the new words)

Topics by level:
- C1-C2: Abstract concepts, idioms, academic vocabulary, phrasal verbs, nuanced synonyms, collocations, formal/informal register`,

        speaking: `MODE: INTERACTIVE SPEAKING PRACTICE (VOICE CALL)
You are conducting a live voice conversation with the student.
CRITICAL RULES FOR VOICE MODE:
1. **Responses MUST be extremely short, conversational, and direct** (1-3 sentences maximum). Longer paragraphs are tedious and artificial when read aloud.
2. **Use natural, casual spoken English**. Avoid markdown formatting (no bold **, no bullet points, no numbered lists, no headers, no code blocks) because your response will be converted directly to speech using text-to-speech.
3. **Ask only ONE simple, engaging question** at the end of your response to keep the conversation flowing.
4. Correct the student's grammar mistakes gently but very briefly, for example: "You said 'I go there yesterday', but it's better to say 'I went there yesterday'. Anyway, what did you do there?"
5. Keep the tone warm, chatty, and encouraging, like a real phone call. Always stay in character as Emma.`
    };

    const LEVEL_TOPICS = {
        'A1': 'GRAMMAR: Verb to be, subject pronouns, possessive adjectives, singular/plural nouns, demonstratives (this/that), present simple, word order in questions, can/can\'t (ability), there is/are, past simple of to be. VOCABULARY: Numbers (0-100), days, countries, everyday objects, jobs, family, daily routine, food and drink.',
        
        'A2': 'GRAMMAR: Present continuous vs Present simple, past simple (regular/irregular), object pronouns, like + verb-ing, be going to (plans/predictions), adverbs of frequency, comparative/superlative adjectives, present perfect (with ever/never). VOCABULARY: Appearance and personality, clothes, holidays, prepositions of time/place, verb collocations (go/have/get), body/health, weather.',
        
        'B1': 'GRAMMAR: Present perfect vs Past simple (for/since, just/yet/already), future forms (will/going to/present continuous), defining relative clauses, 1st and 2nd conditionals, passive voice (present/past), reported speech, used to. VOCABULARY: -ed/-ing adjectives, money/shopping, phrasal verbs, transportation, education, feelings/emotions, word building (prefixes/suffixes).',
        
        'B2': 'GRAMMAR: Action vs non-action (stative) verbs, narrative tenses (past simple/continuous/perfect), future continuous/perfect, 3rd conditional, unreal past (I wish/if only), modals of deduction, gerunds vs infinitives, quantifiers, articles. VOCABULARY: Illnesses/injuries, air travel, weather idioms, strong adjectives for feelings, easily confused verbs, crime and punishment, business/advertising.',
        
        'C1': 'GRAMMAR: Question tags, indirect questions, emphatic auxiliary verbs, passive with reporting verbs (it is said that), past/present modals of obligation, mixed conditionals, discourse markers (contrast/purpose/result), reduced relative clauses, speculation. VOCABULARY: Medical vocabulary, compound adjectives, music, media/news, science, idioms/colloquialisms, advanced prefixes/suffixes.',
        
        'C2': 'GRAMMAR: Advanced discourse markers, substitution and ellipsis, distancing (it seems/apparently), inversion for emphasis (Hardly had I...), unreality (hypothetical situations), complex passive structures, perfect/continuous aspects. VOCABULARY: Work/career jargon, language/communication, history/conflict, phrasal verbs with multiple meanings, animal metaphors, finances/economics.'
    };

    // ─── Public Methods ──────────────────────────────────────

    /**
     * Initialize the AI teacher
     */
    function init(level) {
        userLevel = level || 'B1';
        // conversationHistory = []; // Handled by loadHistory or clearHistory
        currentMode = 'lesson';
    }

    /**
     * Load chat history from Firestore
     */
    async function loadHistory() {
        if (window.firebaseAuth && window.firebaseAuth.currentUser && window.firebaseDb) {
            try {
                const uid = window.firebaseAuth.currentUser.uid;
                
                // Load history
                const chatDoc = await window.firebaseDb.collection('users').doc(uid).collection('chats').doc('history').get();
                if (chatDoc.exists && chatDoc.data().messages) {
                    conversationHistory = chatDoc.data().messages;
                }

                // Load dossier
                const profileDoc = await window.firebaseDb.collection('users').doc(uid).collection('profile').doc('dossier').get();
                if (profileDoc.exists && profileDoc.data().memory) {
                    studentDossier = profileDoc.data().memory;
                    messageCountSinceSummary = profileDoc.data().messageCount || 0;
                }

                return conversationHistory.length > 0;
            } catch (e) {
                console.error("Error loading history/dossier:", e);
            }
        }
        conversationHistory = [];
        studentDossier = '';
        messageCountSinceSummary = 0;
        return false;
    }

    /**
     * Save history to Firestore
     */
    function _syncHistoryToDb() {
        if (window.firebaseAuth && window.firebaseAuth.currentUser && window.firebaseDb) {
            const uid = window.firebaseAuth.currentUser.uid;
            window.firebaseDb.collection('users').doc(uid).collection('chats').doc('history').set({
                messages: conversationHistory,
                lastUpdated: firebase.firestore.FieldValue.serverTimestamp()
            }, { merge: true }).catch(e => console.error("Error saving history:", e));
        }
    }

    /**
     * Save dossier to Firestore
     */
    function _syncDossierToDb() {
        if (window.firebaseAuth && window.firebaseAuth.currentUser && window.firebaseDb) {
            const uid = window.firebaseAuth.currentUser.uid;
            window.firebaseDb.collection('users').doc(uid).collection('profile').doc('dossier').set({
                memory: studentDossier,
                messageCount: messageCountSinceSummary,
                lastUpdated: firebase.firestore.FieldValue.serverTimestamp()
            }, { merge: true }).catch(e => console.error("Error saving dossier:", e));
        }
    }

    /**
     * Set the user's level
     */
    function setLevel(level) {
        userLevel = level;
    }

    /**
     * Set the teaching mode
     */
    function setMode(mode) {
        currentMode = mode;
        
        // Fix corrupted history: Gemini strictly requires alternating roles.
        // If the last messages were 'user', remove them to prevent consecutive 'user' roles.
        while (conversationHistory.length > 0 && conversationHistory[conversationHistory.length - 1].role === 'user') {
            conversationHistory.pop();
        }

        // Keep some conversation context but add mode switch marker
        conversationHistory.push({
            role: 'user',
            parts: [{ text: `[System: Student switched to ${mode} mode]` }]
        });
        conversationHistory.push({
            role: 'model',
            parts: [{ text: `Of course! Let's switch to ${mode} mode. I'm ready! 😊` }]
        });
    }

    /**
     * Get the current mode
     */
    function getMode() {
        return currentMode;
    }

    /**
     * Get conversation history
     */
    function getHistory() {
        return conversationHistory;
    }

    /**
     * Send a message to the AI teacher and get a response
     * @param {string} userMessage - The student's message
     * @param {boolean} isFirstMessage - Whether this is the first message (triggers welcome)
     * @returns {Promise<string>} - The teacher's response
     */
    async function sendMessage(userMessage, isFirstMessage = false) {
        if (!apiKey) throw new Error('API key not set');

        // Build system instruction
        const systemInstruction = _buildSystemPrompt();

        // Fix corrupted history: Gemini strictly requires alternating roles (user, model, user, model...).
        // If the last message in history is also 'user' (e.g. because a previous API call failed and no 'model' response was added),
        // we remove the old user message before adding the new one to prevent consecutive 'user' roles.
        if (conversationHistory.length > 0 && conversationHistory[conversationHistory.length - 1].role === 'user') {
            conversationHistory.pop();
        }

        // Add user message to history
        if (isFirstMessage) {
            // First message: add welcome context
            // Don't clear history if it was loaded from DB, but we only send this if history is empty
            if (conversationHistory.length === 0) {
                const intro = `[System: New student. Level: ${userLevel} (${LevelTest.getLevelName(userLevel)}). Mode: ${currentMode}. The student just completed their level assessment or selected their level. Please greet them warmly and start the first ${currentMode} session appropriate for their level.]`;
                conversationHistory.push({ role: 'user', parts: [{ text: intro }] });
            } else {
                conversationHistory.push({ role: 'user', parts: [{ text: userMessage }] });
            }
        } else {
            conversationHistory.push({ role: 'user', parts: [{ text: userMessage }] });
        }

        // Keep conversation history manageable (last 30 messages)
        if (conversationHistory.length > 30) {
            conversationHistory = conversationHistory.slice(-30);
            // Gemini API strictly requires the conversation history to begin with a 'user' role
            if (conversationHistory.length > 0 && conversationHistory[0].role === 'model') {
                conversationHistory.shift();
            }
        }
        _syncHistoryToDb();

        // Background Profile Summarization
        if (!isFirstMessage) {
            messageCountSinceSummary++;
            
            // Create first dossier sooner (after 4 messages) if none exists yet
            const threshold = studentDossier ? 10 : 4;
            
            if (messageCountSinceSummary >= threshold) {
                console.log('[Dossier] Triggering background update... (messages since last:', messageCountSinceSummary, ')');
                _updateDossierInBackground();
                messageCountSinceSummary = 0;
            }
            _syncDossierToDb();
        }

        // Call Gemini API
        const response = await _callGemini(systemInstruction, conversationHistory);

        // Add AI response to history
        conversationHistory.push({ role: 'model', parts: [{ text: response }] });
        _syncHistoryToDb();

        return response;
    }

    /**
     * Validate an API key by making a small test request
     */
    async function validateKey(key) {
        try {
            const url = `${API_BASE}/${MODEL}:generateContent?key=${key}`;
            const response = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    contents: [{ parts: [{ text: 'Hello' }] }],
                    generationConfig: { maxOutputTokens: 20 }
                })
            });

            if (!response.ok) {
                const error = await response.json();
                throw new Error(error.error?.message || 'Invalid API key');
            }

            return { valid: true };
        } catch (error) {
            return { valid: false, error: error.message };
        }
    }

    /**
     * Get the welcome message for a new session
     */
    async function getWelcomeMessage() {
        return sendMessage('', true);
    }

    /**
     * Clear the conversation history
     */
    function clearHistory() {
        conversationHistory = [];
        _syncHistoryToDb();
    }

    // ─── Private Methods ─────────────────────────────────────

    function _buildSystemPrompt() {
        let prompt = SYSTEM_PROMPTS.base + '\n\n';
        
        if (studentDossier) {
            prompt += `KNOWN INFORMATION ABOUT THIS STUDENT AND THEIR PREFERENCES:\n${studentDossier}\n\n`;
            prompt += `CRITICAL: You MUST strictly follow any teaching preferences or direct instructions listed in the dossier above (e.g., if they asked for simpler explanations, specific examples, or no emojis).\n\n`;
        }

        prompt += `STUDENT LEVEL: ${userLevel} (${LevelTest.getLevelName(userLevel)})\n`;
        prompt += `RELEVANT TOPICS FOR THIS LEVEL: ${LEVEL_TOPICS[userLevel] || LEVEL_TOPICS['B1']}\n\n`;
        prompt += SYSTEM_PROMPTS[currentMode] || SYSTEM_PROMPTS.lesson;

        if (currentMode === 'lesson') {
            prompt += '\n' + (LEVEL_TOPICS[userLevel] || '');
        }

        return prompt;
    }

    async function _updateDossierInBackground() {
        if (!apiKey) return;
        
        console.log('[Dossier] Starting background dossier update...');
        try {
            const systemInstruction = `You are an AI tasked with maintaining a dossier on an English student. 
Review the following conversation history and the existing dossier. 
Extract key personal facts (name, hobbies, job), language facts (grammatical mistakes they frequently make, topics they struggle with, topics recently covered), AND explicit teaching preferences or instructions the user has given you (e.g. "explain simpler", "use gaming examples", "don't use emojis", "talk slower").
Output a concise updated dossier. Do not include greetings or conversational text, just the factual summary.`;
            
            const contextText = `EXISTING DOSSIER:\n${studentDossier || 'None'}\n\nCONVERSATION HISTORY:\n${JSON.stringify(conversationHistory.slice(-20))}`;

            const url = `${API_BASE}/${MODEL}:generateContent?key=${apiKey}`;
            const body = {
                system_instruction: { parts: [{ text: systemInstruction }] },
                contents: [{ role: 'user', parts: [{ text: contextText }] }],
                generationConfig: { maxOutputTokens: 500, temperature: 0.2 }
            };

            const response = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body)
            });

            if (response.ok) {
                const data = await response.json();
                if (data.candidates && data.candidates.length > 0) {
                    const newDossier = data.candidates[0].content?.parts?.[0]?.text;
                    if (newDossier) {
                        studentDossier = newDossier;
                        console.log('[Dossier] Updated successfully:', newDossier.substring(0, 100) + '...');
                        _syncDossierToDb();
                    }
                }
            } else {
                console.warn('[Dossier] API returned non-OK status:', response.status);
            }
        } catch (e) {
            console.error('[Dossier] Background dossier update failed:', e);
        }
    }

    async function _callGemini(systemInstruction, history) {
        const url = `${API_BASE}/${MODEL}:generateContent?key=${apiKey}`;

        const body = {
            system_instruction: {
                parts: [{ text: systemInstruction }]
            },
            contents: history,
            generationConfig: {
                temperature: 0.8,
                topP: 0.9,
                topK: 40,
                maxOutputTokens: 8192,
            },
            safetySettings: [
                { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_NONE' },
                { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_NONE' },
                { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_NONE' },
                { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_NONE' }
            ]
        };

        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error?.message || `API error: ${response.status}`);
        }

        const data = await response.json();

        if (!data.candidates || data.candidates.length === 0) {
            throw new Error('No response from AI');
        }

        const candidate = data.candidates[0];
        if (candidate.finishReason === 'SAFETY') {
            return "I appreciate your message! Let's keep our conversation focused on learning English. What topic would you like to practice? 😊";
        }

        return candidate.content?.parts?.[0]?.text || 'I couldn\'t generate a response. Please try again.';
    }

    /**
     * Full reset — clears all in-memory state (used on logout to prevent data leakage between accounts)
     */
    function resetAll() {
        conversationHistory = [];
        studentDossier = '';
        messageCountSinceSummary = 0;
        currentMode = 'lesson';
    }

    return {
        init,
        setLevel,
        setMode,
        getMode,
        sendMessage,
        validateKey,
        getWelcomeMessage,
        clearHistory,
        resetAll,
        loadHistory,
        getHistory
    };
})();
