/* ═══════════════════════════════════════════════════════ */
/* LEVEL TEST MODULE — Adaptive English Level Assessment  */
/* ═══════════════════════════════════════════════════════ */

const LevelTest = (() => {
    // ─── Question Bank (organized by CEFR level) ─────────────
    const QUESTIONS = [
        // A1 — Beginner
        { level: 'A1', category: 'Grammar', question: 'She ___ a student.', options: ['is', 'are', 'am', 'be'], correct: 0 },
        { level: 'A1', category: 'Grammar', question: 'I ___ from London.', options: ['is', 'am', 'are', 'be'], correct: 1 },
        { level: 'A1', category: 'Vocabulary', question: 'What is the opposite of "hot"?', options: ['warm', 'cold', 'cool', 'wet'], correct: 1 },
        { level: 'A1', category: 'Grammar', question: '___ you like coffee?', options: ['Are', 'Is', 'Do', 'Does'], correct: 2 },
        { level: 'A1', category: 'Vocabulary', question: 'A "cat" is a type of ___.', options: ['food', 'animal', 'place', 'color'], correct: 1 },
        { level: 'A1', category: 'Grammar', question: 'They ___ three children.', options: ['has', 'have', 'is', 'are'], correct: 1 },
        { level: 'A1', category: 'Vocabulary', question: 'Monday, Tuesday, ___', options: ['Thursday', 'Friday', 'Wednesday', 'Sunday'], correct: 2 },
        { level: 'A1', category: 'Grammar', question: 'He ___ to school every day.', options: ['go', 'goes', 'going', 'gone'], correct: 1 },

        // A2 — Elementary
        { level: 'A2', category: 'Grammar', question: 'I ___ TV when the phone rang.', options: ['watched', 'was watching', 'watch', 'have watched'], correct: 1 },
        { level: 'A2', category: 'Grammar', question: 'She is ___ than her sister.', options: ['tall', 'taller', 'tallest', 'more tall'], correct: 1 },
        { level: 'A2', category: 'Vocabulary', question: '"Friendly" means someone who is ___.', options: ['angry', 'nice and kind', 'tired', 'hungry'], correct: 1 },
        { level: 'A2', category: 'Grammar', question: 'We ___ to Paris last summer.', options: ['go', 'goes', 'went', 'have gone'], correct: 2 },
        { level: 'A2', category: 'Vocabulary', question: 'You buy food at a ___.', options: ['library', 'supermarket', 'hospital', 'cinema'], correct: 1 },
        { level: 'A2', category: 'Grammar', question: 'There ___ a lot of people at the party.', options: ['was', 'were', 'is', 'has'], correct: 1 },
        { level: 'A2', category: 'Grammar', question: 'I have ___ finished my homework.', options: ['yet', 'already', 'still', 'ago'], correct: 1 },
        { level: 'A2', category: 'Vocabulary', question: 'The weather is cold. You should wear a ___.', options: ['shorts', 'coat', 'sandals', 'swimsuit'], correct: 1 },

        // B1 — Pre-Intermediate
        { level: 'B1', category: 'Grammar', question: 'If I ___ rich, I would travel the world.', options: ['am', 'was', 'were', 'will be'], correct: 2 },
        { level: 'B1', category: 'Grammar', question: 'She asked me where I ___.', options: ['live', 'lived', 'living', 'am living'], correct: 1 },
        { level: 'B1', category: 'Vocabulary', question: '"To quit" means to ___ something.', options: ['start', 'continue', 'stop', 'enjoy'], correct: 2 },
        { level: 'B1', category: 'Grammar', question: 'The book ___ by millions of people.', options: ['has read', 'has been read', 'have read', 'is reading'], correct: 1 },
        { level: 'B1', category: 'Grammar', question: 'I wish I ___ more time to study.', options: ['have', 'had', 'has', 'having'], correct: 1 },
        { level: 'B1', category: 'Vocabulary', question: '"To postpone" means to ___.', options: ['cancel', 'delay', 'hurry', 'forget'], correct: 1 },
        { level: 'B1', category: 'Grammar', question: 'He told me that he ___ the next day.', options: ['will come', 'would come', 'comes', 'came'], correct: 1 },
        { level: 'B1', category: 'Vocabulary', question: 'A "colleague" is someone you work ___.', options: ['for', 'with', 'against', 'under'], correct: 1 },

        // B2 — Intermediate
        { level: 'B2', category: 'Grammar', question: 'Had I known about the meeting, I ___ there.', options: ['would be', 'would have been', 'will be', 'was'], correct: 1 },
        { level: 'B2', category: 'Grammar', question: 'The project needs ___ by Friday.', options: ['to complete', 'completing', 'to be completed', 'completed'], correct: 2 },
        { level: 'B2', category: 'Vocabulary', question: '"Resilient" most closely means ___.', options: ['flexible', 'quick to recover', 'resistant', 'strong'], correct: 1 },
        { level: 'B2', category: 'Grammar', question: 'Not until the exam started ___ how difficult it was.', options: ['I realized', 'did I realize', 'I did realize', 'realize I'], correct: 1 },
        { level: 'B2', category: 'Vocabulary', question: '"To undermine" means to ___ gradually.', options: ['support', 'build', 'weaken', 'strengthen'], correct: 2 },
        { level: 'B2', category: 'Grammar', question: 'She ___ the report when her boss called.', options: ['has been writing', 'had been writing', 'was been writing', 'has written'], correct: 1 },
        { level: 'B2', category: 'Grammar', question: 'The CEO, ___ company went bankrupt, resigned.', options: ['who', 'whose', 'which', 'that'], correct: 1 },
        { level: 'B2', category: 'Vocabulary', question: 'To "turn down" an offer means to ___ it.', options: ['accept', 'consider', 'reject', 'improve'], correct: 2 },

        // C1 — Upper-Intermediate
        { level: 'C1', category: 'Grammar', question: 'Scarcely had we arrived ___ it started raining.', options: ['than', 'when', 'before', 'until'], correct: 1 },
        { level: 'C1', category: 'Vocabulary', question: '"Ubiquitous" means ___.', options: ['rare', 'found everywhere', 'unique', 'controversial'], correct: 1 },
        { level: 'C1', category: 'Grammar', question: 'It is essential that she ___ the meeting.', options: ['attends', 'attend', 'attending', 'will attend'], correct: 1 },
        { level: 'C1', category: 'Vocabulary', question: '"To corroborate" means to ___.', options: ['deny', 'confirm with evidence', 'question', 'simplify'], correct: 1 },
        { level: 'C1', category: 'Grammar', question: 'Were it not for his help, we ___ the deadline.', options: ["wouldn't meet", "wouldn't have met", "didn't meet", "hadn't met"], correct: 1 },
        { level: 'C1', category: 'Vocabulary', question: '"Pragmatic" describes someone who is ___.', options: ['idealistic', 'practical and realistic', 'pessimistic', 'theoretical'], correct: 1 },
        { level: 'C1', category: 'Grammar', question: 'Under no circumstances ___ tolerated.', options: ['bullying will be', 'will bullying be', 'bullying be will', 'will be bullying'], correct: 1 },
        { level: 'C1', category: 'Vocabulary', question: 'An "anomaly" is something that is ___.', options: ['normal', 'typical', 'unusual or irregular', 'expected'], correct: 2 },

        // C2 — Advanced
        { level: 'C2', category: 'Grammar', question: 'He prides himself ___ his punctuality.', options: ['in', 'on', 'for', 'about'], correct: 1 },
        { level: 'C2', category: 'Vocabulary', question: '"Sycophant" describes a person who ___.', options: ['criticizes others', 'flatters to gain advantage', 'avoids society', 'seeks knowledge'], correct: 1 },
        { level: 'C2', category: 'Grammar', question: 'So ___ was the lecture that most students fell asleep.', options: ['tediously', 'tedious', 'tediousness', 'tedium'], correct: 1 },
        { level: 'C2', category: 'Vocabulary', question: '"Ephemeral" describes something that is ___.', options: ['lasting forever', 'very important', 'short-lived', 'extremely large'], correct: 2 },
        { level: 'C2', category: 'Grammar', question: 'Rarely ___ such an eloquent speech.', options: ['I have heard', 'have I heard', 'I heard', 'did I heard'], correct: 1 },
        { level: 'C2', category: 'Vocabulary', question: '"Perfunctory" means done with ___.', options: ['great care', 'enthusiasm', 'minimal effort', 'precision'], correct: 2 },
        { level: 'C2', category: 'Grammar', question: 'Little ___ that the company would go bankrupt.', options: ['they knew', 'did they know', 'they did know', 'knew they'], correct: 1 },
        { level: 'C2', category: 'Vocabulary', question: '"Sanguine" means ___.', options: ['pessimistic', 'optimistic', 'melancholic', 'apathetic'], correct: 1 },
    ];

    const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
    const LEVEL_NAMES = {
        'A1': 'Beginner',
        'A2': 'Elementary',
        'B1': 'Pre-Intermediate',
        'B2': 'Intermediate',
        'C1': 'Upper-Intermediate',
        'C2': 'Advanced'
    };
    const LEVEL_DESCRIPTIONS = {
        'A1': 'You are at the beginning of your English journey! You can understand basic words and simple phrases. With consistent practice, you will quickly build a foundation.',
        'A2': 'You can handle simple everyday situations and understand basic expressions. You are ready to start building more complex sentences and expanding your vocabulary.',
        'B1': 'You have a good grasp of English fundamentals. You can deal with most travel situations and describe experiences. Time to work on fluency and more complex grammar!',
        'B2': 'You can interact with native speakers comfortably. You understand complex texts and can express yourself clearly. Let\'s refine your skills with advanced vocabulary and nuanced grammar.',
        'C1': 'Excellent! You can use English fluently and flexibly. You understand demanding texts and can express yourself with precision. Let\'s polish your academic and professional English.',
        'C2': 'Outstanding! You have near-native proficiency. You can understand virtually everything and express yourself very fluently. Let\'s focus on mastering the finest nuances of the language.'
    };

    // ─── State ───────────────────────────────────────────────
    let currentQuestions = [];
    let currentIndex = 0;
    let score = 0;
    let levelScores = {};
    let answers = [];
    let currentLevel = 'A1';  // Adaptive: current test level
    let totalQuestions = 25;

    // ─── Public Methods ──────────────────────────────────────

    /**
     * Start a new level test
     * @param {Function} onComplete - Callback with results {level, score, total, accuracy}
     */
    function start(onComplete) {
        // Reset state
        currentIndex = 0;
        score = 0;
        answers = [];
        levelScores = {};
        currentLevel = 'B1'; // Start from middle

        LEVELS.forEach(l => { levelScores[l] = { correct: 0, total: 0 }; });

        // Build adaptive question set
        currentQuestions = _buildAdaptiveQuestions();

        return {
            getQuestion: () => _getCurrentQuestion(),
            answerQuestion: (optionIndex) => _answerQuestion(optionIndex, onComplete),
            getProgress: () => ({
                current: currentIndex + 1,
                total: currentQuestions.length,
                percentage: Math.round(((currentIndex + 1) / currentQuestions.length) * 100),
                estimatedLevel: currentLevel
            })
        };
    }

    /**
     * Build an adaptive set of questions starting from B1
     */
    function _buildAdaptiveQuestions() {
        const selected = [];
        const usedIndices = new Set();

        // Start with 3-4 questions from each level, prioritizing near currentLevel
        const levelOrder = ['B1', 'A2', 'B2', 'A1', 'C1', 'C2'];

        for (const level of levelOrder) {
            const levelQuestions = QUESTIONS
                .map((q, i) => ({ ...q, originalIndex: i }))
                .filter(q => q.level === level && !usedIndices.has(q.originalIndex));

            // Shuffle and pick 4-5
            const shuffled = _shuffle(levelQuestions);
            const pick = Math.min(shuffled.length, level === 'B1' ? 5 : 4);

            for (let i = 0; i < pick; i++) {
                selected.push(shuffled[i]);
                usedIndices.add(shuffled[i].originalIndex);
            }
        }

        return selected.slice(0, totalQuestions);
    }

    function _getCurrentQuestion() {
        if (currentIndex >= currentQuestions.length) return null;
        const q = currentQuestions[currentIndex];
        return {
            question: q.question,
            options: q.options,
            category: q.category,
            level: q.level,
            number: currentIndex + 1,
            total: currentQuestions.length
        };
    }

    function _answerQuestion(optionIndex, onComplete) {
        const q = currentQuestions[currentIndex];
        const isCorrect = optionIndex === q.correct;

        answers.push({
            question: q.question,
            selected: optionIndex,
            correct: q.correct,
            isCorrect,
            level: q.level
        });

        if (isCorrect) {
            score++;
            levelScores[q.level].correct++;
        }
        levelScores[q.level].total++;

        // Update estimated level
        currentLevel = _estimateLevel();

        currentIndex++;

        if (currentIndex >= currentQuestions.length) {
            // Test complete
            const results = _calculateResults();
            if (onComplete) onComplete(results);
            return { finished: true, isCorrect, correctAnswer: q.correct, results: _calculateResults() };
        }

        return {
            finished: false,
            isCorrect,
            correctAnswer: q.correct,
            nextQuestion: _getCurrentQuestion(),
            progress: {
                current: currentIndex + 1,
                total: currentQuestions.length,
                percentage: Math.round(((currentIndex + 1) / currentQuestions.length) * 100),
                estimatedLevel: currentLevel
            }
        };
    }

    function _estimateLevel() {
        // Calculate weighted score considering level difficulty
        let weightedScore = 0;
        let totalWeight = 0;

        const weights = { 'A1': 1, 'A2': 2, 'B1': 3, 'B2': 4, 'C1': 5, 'C2': 6 };

        for (const level of LEVELS) {
            if (levelScores[level].total > 0) {
                const accuracy = levelScores[level].correct / levelScores[level].total;
                weightedScore += accuracy * weights[level];
                totalWeight += weights[level] * (levelScores[level].total / 4);
            }
        }

        if (totalWeight === 0) return 'A1';

        const avgScore = weightedScore / totalWeight;

        if (avgScore >= 5.0) return 'C2';
        if (avgScore >= 4.0) return 'C1';
        if (avgScore >= 3.0) return 'B2';
        if (avgScore >= 2.0) return 'B1';
        if (avgScore >= 1.0) return 'A2';
        return 'A1';
    }

    function _calculateResults() {
        const level = _estimateLevel();
        const accuracy = Math.round((score / currentQuestions.length) * 100);

        return {
            level,
            levelName: LEVEL_NAMES[level],
            description: LEVEL_DESCRIPTIONS[level],
            score,
            total: currentQuestions.length,
            accuracy,
            levelBreakdown: { ...levelScores }
        };
    }

    function _shuffle(arr) {
        const a = [...arr];
        for (let i = a.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
    }

    /**
     * Get level name by code
     */
    function getLevelName(code) {
        return LEVEL_NAMES[code] || code;
    }

    /**
     * Get level description by code
     */
    function getLevelDescription(code) {
        return LEVEL_DESCRIPTIONS[code] || '';
    }

    /**
     * Get the ring fill percentage for results animation
     */
    function getLevelPercentage(level) {
        const map = { 'A1': 16, 'A2': 33, 'B1': 50, 'B2': 67, 'C1': 83, 'C2': 100 };
        return map[level] || 50;
    }

    return {
        start,
        getLevelName,
        getLevelDescription,
        getLevelPercentage,
        LEVELS,
        LEVEL_NAMES
    };
})();
