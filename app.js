/* ═══════════════════════════════════════════════════════ */
/* APP MODULE — Navigation, State, Events                 */
/* ═══════════════════════════════════════════════════════ */

(() => {
    'use strict';

    // ─── State ───────────────────────────────────────────────
    const state = {
        currentScreen: 'landing',
        userLevel: localStorage.getItem('englishmind_level') || '',
        testInstance: null,
        isLoading: false,
        isSending: false,
        voiceCall: {
            active: false,
            muted: false,
            recognition: null,
            lastTranscript: '',
            isListening: false
        }
    };

    // ─── DOM Elements ────────────────────────────────────────
    const $ = (sel) => document.querySelector(sel);
    const $$ = (sel) => document.querySelectorAll(sel);

    const screens = {
        landing: $('#screen-landing'),
        auth: $('#screen-auth'),
        test: $('#screen-test'),
        results: $('#screen-results'),
        levelSelect: $('#screen-level-select'),
        chat: $('#screen-chat'),
    };

    // ─── Initialize ──────────────────────────────────────────
    function init() {
        _setupThemeToggle();
        _initParticles();
        VoiceModule.init();
        _bindEvents();
    }

    // ─── Navigation ──────────────────────────────────────────
    function navigateTo(screenName) {
        const prevScreen = state.currentScreen;
        state.currentScreen = screenName;
        
        document.body.setAttribute('data-screen', screenName);

        // Hide all screens
        Object.values(screens).forEach(s => {
            if (s) s.classList.remove('active');
        });

        // Show target screen
        const target = screens[screenName];
        if (target) {
            target.classList.add('active');
        }
    }

    // ─── Event Bindings ──────────────────────────────────────
    function _bindEvents() {
        // Landing
        $('#btn-start').addEventListener('click', () => {
            if (!window.firebaseAuth || !window.firebaseAuth.currentUser) {
                state.postAuthAction = 'test';
                navigateTo('auth');
            } else {
                navigateTo('test');
                _startTest();
            }
        });

        $('#btn-skip-to-chat').addEventListener('click', () => {
            if (!window.firebaseAuth || !window.firebaseAuth.currentUser) {
                state.postAuthAction = 'chat';
                navigateTo('auth');
            } else {
                _proceedToChat();
            }
        });

        // Auth Screen
        _setupAuth();

        // Level Test
        $('#btn-quit-test').addEventListener('click', () => {
            navigateTo('landing');
        });

        // Results
        $('#btn-start-learning').addEventListener('click', () => {
            _proceedToChat();
        });
        $('#btn-retake-test').addEventListener('click', () => {
            navigateTo('test');
            _startTest();
        });

        // Level Select
        $$('.level-option').forEach(btn => {
            btn.addEventListener('click', () => {
                const level = btn.dataset.level;
                state.userLevel = level;
                localStorage.setItem('englishmind_level', level);
                _saveLevelToDb(level);
                _goToChat(level);
            });
        });

        // Chat sidebar
        $('#btn-toggle-sidebar').addEventListener('click', _toggleSidebar);
        $('#btn-open-sidebar').addEventListener('click', _openSidebar);

        // Close sidebar on outside click (mobile)
        document.addEventListener('click', (e) => {
            const sidebar = $('#chat-sidebar');
            const openBtn = $('#btn-open-sidebar');
            if (window.innerWidth <= 768 &&
                sidebar.classList.contains('open') &&
                !sidebar.contains(e.target) &&
                !openBtn.contains(e.target)) {
                sidebar.classList.remove('open');
            }
        });

        // Chat mode navigation
        $$('.sidebar-nav-item').forEach(item => {
            item.addEventListener('click', () => {
                const mode = item.dataset.mode;
                if (mode === 'speaking') {
                    _startVoiceCall();
                } else {
                    if (state.voiceCall && state.voiceCall.active) {
                        _endVoiceCall(false); // end call but don't reset sidebar
                    }
                    $$('.sidebar-nav-item').forEach(i => i.classList.remove('active'));
                    item.classList.add('active');
                    AITeacher.setMode(mode);
                    _addSystemMessage(`Switched to ${_getModeName(mode)} mode`);
                }
            });
        });

        // Settings (Voice & Theme handled in their own setups)
        $('#voice-enabled').addEventListener('change', (e) => {
            VoiceModule.setEnabled(e.target.checked);
        });
        $('#voice-speed').addEventListener('input', (e) => {
            VoiceModule.setRate(e.target.value);
        });

        // Chat input
        const chatInput = $('#chat-input');
        const sendBtn = $('#btn-send');

        chatInput.addEventListener('input', () => {
            // Auto-resize
            chatInput.style.height = 'auto';
            chatInput.style.height = Math.min(chatInput.scrollHeight, 120) + 'px';
            // Enable/disable send
            sendBtn.disabled = !chatInput.value.trim();
        });

        chatInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                if (chatInput.value.trim()) _handleSendMessage();
            }
        });

        sendBtn.addEventListener('click', () => {
            if (chatInput.value.trim()) _handleSendMessage();
        });

        // Setup Speech Recognition
        _setupSpeechRecognition();

        // Chat header actions
        $('#btn-clear-chat').addEventListener('click', () => {
            if (confirm('Clear all messages and start a new conversation?')) {
                AITeacher.clearHistory();
                $('#chat-messages').innerHTML = '';
                _startChatSession();
            }
        });

        $('#btn-retake-from-chat').addEventListener('click', () => {
            navigateTo('test');
            _startTest();
        });

        // Call button bindings
        const btnCallEmma = $('#btn-call-emma');
        if (btnCallEmma) {
            btnCallEmma.addEventListener('click', () => {
                _startVoiceCall();
            });
        }

        const btnCallMute = $('#btn-call-mute');
        if (btnCallMute) {
            btnCallMute.addEventListener('click', () => {
                _toggleCallMute();
            });
        }

        const btnCallEnd = $('#btn-call-end');
        if (btnCallEnd) {
            btnCallEnd.addEventListener('click', () => {
                _endVoiceCall(true);
            });
        }
    }

    // ─── Authentication Logic ────────────────────────────────
    function _setupAuth() {
        if (!window.firebaseAuth) return;
        
        const authTabs = $$('.auth-tab');
        let currentAuthMode = 'login';
        const form = $('#auth-form');
        const errDiv = $('#auth-error');
        const forgotBtn = $('#btn-forgot-password');

        authTabs.forEach(tab => {
            tab.addEventListener('click', () => {
                authTabs.forEach(t => t.classList.remove('active'));
                tab.classList.add('active');
                currentAuthMode = tab.dataset.tab;
                $('#btn-auth-submit').textContent = currentAuthMode === 'login' ? 'Log In' : 'Register';
                if (forgotBtn) {
                    forgotBtn.style.display = currentAuthMode === 'login' ? 'block' : 'none';
                }
                errDiv.textContent = '';
            });
        });

        if (forgotBtn) {
            forgotBtn.addEventListener('click', async (e) => {
                e.preventDefault();
                errDiv.textContent = '';
                const email = $('#auth-email').value;
                if (!email) {
                    errDiv.style.color = '#ef4444';
                    errDiv.textContent = 'Please enter your email first to reset the password.';
                    return;
                }
                try {
                    await window.firebaseAuth.sendPasswordResetEmail(email);
                    errDiv.style.color = '#10b981'; // Green
                    errDiv.textContent = 'Password reset email sent! Check your inbox.';
                } catch (error) {
                    errDiv.style.color = '#ef4444';
                    errDiv.textContent = error.message;
                }
            });
        }

        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            errDiv.textContent = '';
            const email = $('#auth-email').value;
            const password = $('#auth-password').value;
            
            try {
                if (currentAuthMode === 'login') {
                    const cred = await window.firebaseAuth.signInWithEmailAndPassword(email, password);
                    if (!cred.user.emailVerified) {
                        await window.firebaseAuth.signOut();
                        errDiv.style.color = '#ef4444';
                        errDiv.textContent = "Please verify your email before logging in. Check your inbox.";
                        return;
                    }
                } else {
                    const cred = await window.firebaseAuth.createUserWithEmailAndPassword(email, password);
                    await cred.user.sendEmailVerification();
                    await window.firebaseAuth.signOut();
                    
                    errDiv.style.color = '#10b981'; // Green success color
                    errDiv.textContent = "Registration successful! A verification link has been sent to your email. Please verify before logging in.";
                    
                    // Switch back to login mode
                    authTabs[0].click();
                    return;
                }
            } catch (error) {
                errDiv.style.color = '#ef4444';
                errDiv.textContent = error.message;
            }
        });

        $('#btn-auth-google').addEventListener('click', async () => {
            errDiv.textContent = '';
            const provider = new firebase.auth.GoogleAuthProvider();
            try {
                await window.firebaseAuth.signInWithPopup(provider);
            } catch (error) {
                errDiv.textContent = error.message;
            }
        });

        $('#btn-auth-back').addEventListener('click', () => {
            navigateTo('landing');
        });

        $('#btn-logout').addEventListener('click', () => {
            // End any active voice call
            if (state.voiceCall && state.voiceCall.active) {
                _endVoiceCall(false);
            }
            // Clear all user-specific data from UI and memory
            $('#chat-messages').innerHTML = '';
            AITeacher.resetAll();
            state.userLevel = '';
            localStorage.removeItem('englishmind_level');
            window.firebaseAuth.signOut().then(() => {
                navigateTo('landing');
            });
        });

        window.firebaseAuth.onAuthStateChanged(async (user) => {
            const greetingEl = $('#user-greeting');
            const loginBtn = $('#btn-landing-login');
            const logoutBtn = $('#btn-landing-logout');

            const isGoogleUser = user && user.providerData && user.providerData.some(p => p.providerId === 'google.com');
            if (user && (user.emailVerified || isGoogleUser)) {
                // Update landing page UI
                if (greetingEl) {
                    const displayName = user.displayName || user.email.split('@')[0];
                    greetingEl.textContent = `Hello, ${displayName}! 👋`;
                    loginBtn.style.display = 'none';
                    logoutBtn.style.display = 'block';
                }

                // Fetch level from DB if available
                if (window.firebaseDb) {
                    const doc = await window.firebaseDb.collection('users').doc(user.uid).get();
                    if (doc.exists && doc.data().level) {
                        state.userLevel = doc.data().level;
                        localStorage.setItem('englishmind_level', state.userLevel);
                    }
                }
                
                // If we were waiting for login to do something
                if (state.postAuthAction === 'test') {
                    state.postAuthAction = null;
                    navigateTo('test');
                    _startTest();
                } else if (state.postAuthAction === 'chat') {
                    state.postAuthAction = null;
                    _proceedToChat();
                } else if (state.currentScreen === 'auth') {
                    // Just logged in normally, go to main menu
                    navigateTo('landing');
                }
            } else {
                if (greetingEl) {
                    greetingEl.textContent = '';
                    loginBtn.style.display = 'block';
                    logoutBtn.style.display = 'none';
                }

                // Clear user-specific data from UI and AI memory
                $('#chat-messages').innerHTML = '';
                AITeacher.resetAll();
                state.userLevel = '';
                localStorage.removeItem('englishmind_level');

                // If signed out and on chat screen, force out
                if (state.currentScreen === 'chat') {
                    navigateTo('landing');
                }
            }
        });

        // Landing page Auth buttons
        $('#btn-landing-login').addEventListener('click', () => {
            state.postAuthAction = null;
            navigateTo('auth');
        });

        $('#btn-landing-logout').addEventListener('click', () => {
            window.firebaseAuth.signOut();
        });
    }

    function _proceedToChat() {
        if (state.userLevel) {
            _goToChat(state.userLevel);
        } else {
            navigateTo('levelSelect');
        }
    }

    async function _saveLevelToDb(level) {
        if (window.firebaseAuth && window.firebaseAuth.currentUser && window.firebaseDb) {
            try {
                await window.firebaseDb.collection('users').doc(window.firebaseAuth.currentUser.uid).set({
                    level: level
                }, { merge: true });
            } catch (e) {
                console.error("Error saving level:", e);
            }
        }
    }

    // ─── API Key Handling Removed ────────────────────────────────────

    // ─── Level Test ──────────────────────────────────────────
    function _startTest() {
        state.testInstance = LevelTest.start((results) => {
            _showResults(results);
        });

        const q = state.testInstance.getQuestion();
        if (q) _renderQuestion(q);
    }

    function _renderQuestion(q) {
        $('#test-question-num').textContent = `Question ${q.number}`;
        $('#test-question-total').textContent = `of ${q.total}`;
        $('#test-category').textContent = q.category;
        $('#test-question').textContent = q.question;
        $('#test-current-level').textContent = q.level;

        const progress = state.testInstance.getProgress();
        $('#test-progress-fill').style.width = progress.percentage + '%';

        const optionsContainer = $('#test-options');
        optionsContainer.innerHTML = '';

        q.options.forEach((option, index) => {
            const btn = document.createElement('button');
            btn.className = 'option-btn';
            btn.textContent = option;
            btn.addEventListener('click', () => _handleAnswer(index));
            optionsContainer.appendChild(btn);
        });
    }

    function _handleAnswer(optionIndex) {
        const result = state.testInstance.answerQuestion(optionIndex);
        const buttons = $$('.option-btn');

        // Disable all buttons
        buttons.forEach(b => b.classList.add('disabled'));

        // Show correct/wrong
        buttons[optionIndex].classList.add(result.isCorrect ? 'correct' : 'wrong');
        if (!result.isCorrect) {
            buttons[result.correctAnswer].classList.add('correct');
        }

        // Move to next question after delay
        setTimeout(() => {
            if (result.finished) {
                // Results are handled by the callback
                return;
            }
            _renderQuestion(result.nextQuestion);
            // Update estimated level
            $('#test-current-level').textContent = result.progress.estimatedLevel;
            $('#test-progress-fill').style.width = result.progress.percentage + '%';
        }, 1200);
    }

    function _showResults(results) {
        state.userLevel = results.level;
        localStorage.setItem('englishmind_level', results.level);

        navigateTo('results');

        // Animate results
        setTimeout(() => {
            $('#results-level').textContent = results.level;
            $('#results-title').textContent = results.levelName;
            $('#results-description').textContent = results.description;
            $('#results-correct').textContent = results.score;
            $('#results-total').textContent = results.total;
            $('#results-accuracy').textContent = results.accuracy + '%';

            // Animate ring
            const percentage = LevelTest.getLevelPercentage(results.level);
            const circumference = 339.292;
            const offset = circumference - (percentage / 100) * circumference;
            const ring = $('#results-ring-fill');

            // Add gradient definition if not exists
            const svg = ring.closest('svg');
            if (!svg.querySelector('defs')) {
                const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
                const gradient = document.createElementNS('http://www.w3.org/2000/svg', 'linearGradient');
                gradient.id = 'ring-gradient';
                gradient.setAttribute('x1', '0%');
                gradient.setAttribute('y1', '0%');
                gradient.setAttribute('x2', '100%');
                gradient.setAttribute('y2', '100%');

                const stop1 = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
                stop1.setAttribute('offset', '0%');
                stop1.setAttribute('stop-color', '#2563eb');
                const stop2 = document.createElementNS('http://www.w3.org/2000/svg', 'stop');
                stop2.setAttribute('offset', '100%');
                stop2.setAttribute('stop-color', '#3b82f6');

                gradient.appendChild(stop1);
                gradient.appendChild(stop2);
                defs.appendChild(gradient);
                svg.insertBefore(defs, svg.firstChild);
            }

            ring.style.stroke = 'url(#ring-gradient)';
            setTimeout(() => {
                ring.style.strokeDashoffset = offset;
            }, 300);

            // Confetti
            _spawnConfetti();
        }, 200);
    }

    function _spawnConfetti() {
        const container = $('#confetti-container');
        const colors = ['#2563eb', '#3b82f6', '#60a5fa', '#06b6d4', '#10b981', '#f59e0b'];

        for (let i = 0; i < 40; i++) {
            const piece = document.createElement('div');
            piece.className = 'confetti-piece';
            piece.style.left = Math.random() * 100 + '%';
            piece.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
            piece.style.animationDelay = Math.random() * 2 + 's';
            piece.style.animationDuration = (2 + Math.random() * 2) + 's';
            piece.style.width = (5 + Math.random() * 8) + 'px';
            piece.style.height = (5 + Math.random() * 8) + 'px';
            container.appendChild(piece);
        }

        // Clean up after animation
        setTimeout(() => {
            container.innerHTML = '';
        }, 5000);
    }

    // ─── Chat ────────────────────────────────────────────────
    async function _goToChat(level) {
        AITeacher.init(level);
        state.userLevel = level;
        localStorage.setItem('englishmind_level', level);

        // Update sidebar level display
        $('#sidebar-level').textContent = level;

        navigateTo('chat');
        $('#chat-messages').innerHTML = '';

        $('#loading-overlay').style.display = 'flex';
        $('#loading-text').textContent = 'Loading your progress...';
        
        const hasHistory = await AITeacher.loadHistory();
        
        $('#loading-overlay').style.display = 'none';

        if (hasHistory) {
            const history = AITeacher.getHistory();
            history.forEach(msg => {
                if (msg.role === 'user') {
                    if (!msg.parts[0].text.startsWith('[System:')) {
                        _addUserMessage(msg.parts[0].text);
                    }
                } else if (msg.role === 'model') {
                    _addAIMessage(msg.parts[0].text, true); // skip audio
                }
            });
            _setTeacherStatus('online', 'Online • Ready to teach');
        } else {
            _startChatSession();
        }
    }

    async function _startChatSession() {
        _showTypingIndicator();
        _setTeacherStatus('typing', 'Typing...');

        try {
            const welcome = await AITeacher.getWelcomeMessage();
            _hideTypingIndicator();
            _setTeacherStatus('online', 'Online • Ready to teach');
            _addAIMessage(welcome);
        } catch (error) {
            _hideTypingIndicator();
            _setTeacherStatus('online', 'Online');
            _addAIMessage("Hello! I'm Emma, your English teacher. 😊 I'm having a small technical issue, but I'm ready to help you learn English! What would you like to practice today?");
            console.error('Welcome message error:', error);
        }
    }

    async function _handleSendMessage() {
        if (state.isSending) return;

        const input = $('#chat-input');
        const message = input.value.trim();
        if (!message) return;

        state.isSending = true;
        input.value = '';
        input.style.height = 'auto';
        $('#btn-send').disabled = true;

        // Add user message
        _addUserMessage(message);

        // Show typing
        _showTypingIndicator();
        _setTeacherStatus('typing', 'Typing...');

        try {
            const response = await AITeacher.sendMessage(message);
            _hideTypingIndicator();
            _setTeacherStatus('online', 'Online • Ready to teach');
            _addAIMessage(response);
        } catch (error) {
            console.error('Gemini API Error:', error);
            _hideTypingIndicator();
            _setTeacherStatus('online', 'Online');
            
            const errMsg = error.message.toLowerCase();
            if (errMsg.includes('quota') || errMsg.includes('rate') || errMsg.includes('exceeded')) {
                _addAIMessage("Oh, it seems we are talking a bit too fast and I need to catch my breath! 😅 Could you please wait about 30 seconds and send your message again?");
            } else {
                _addAIMessage(`I'm sorry, I had a technical issue: "${error.message}". Please check your internet connection and try again.`);
            }
        }

        state.isSending = false;
    }

    // ─── Chat Message Rendering ──────────────────────────────
    function _addAIMessage(text, skipAudio = false) {
        const container = $('#chat-messages');
        const msgEl = document.createElement('div');
        msgEl.className = 'message message-ai';

        const formattedText = _formatMarkdown(text);

        msgEl.innerHTML = `
            <div class="message-avatar">
                <img src="assets/teacher.png" alt="Emma">
            </div>
            <div>
                <div class="message-content">${formattedText}</div>
                <div class="message-actions">
                    <button class="msg-action-btn btn-speak" title="Listen">🔊 Listen</button>
                    <button class="msg-action-btn btn-copy" title="Copy">📋 Copy</button>
                </div>
            </div>
        `;

        // Bind action buttons
        const speakBtn = msgEl.querySelector('.btn-speak');
        speakBtn.addEventListener('click', () => {
            if (VoiceModule.getIsSpeaking()) {
                VoiceModule.stop();
                speakBtn.textContent = '🔊 Listen';
                const avatar = $('.teacher-avatar-sm');
                if (avatar) avatar.classList.remove('speaking');
            } else {
                VoiceModule.speak(
                    text,
                    () => {
                        speakBtn.textContent = '⏹️ Stop';
                        const avatar = $('.teacher-avatar-sm');
                        if (avatar) avatar.classList.add('speaking');
                    },
                    () => {
                        speakBtn.textContent = '🔊 Listen';
                        const avatar = $('.teacher-avatar-sm');
                        if (avatar) avatar.classList.remove('speaking');
                    }
                );
            }
        });

        msgEl.querySelector('.btn-copy').addEventListener('click', () => {
            navigator.clipboard.writeText(text).then(() => {
                msgEl.querySelector('.btn-copy').textContent = '✅ Copied';
                setTimeout(() => {
                    msgEl.querySelector('.btn-copy').textContent = '📋 Copy';
                }, 2000);
            });
        });

        container.appendChild(msgEl);
        _scrollToBottom();

        // Auto-speak if voice is enabled
        if (!skipAudio && $('#voice-enabled').checked) {
            VoiceModule.speak(
                text,
                () => {
                    const avatar = $('.teacher-avatar-sm');
                    if (avatar) avatar.classList.add('speaking');
                },
                () => {
                    const avatar = $('.teacher-avatar-sm');
                    if (avatar) avatar.classList.remove('speaking');
                }
            );
        }
    }

    function _addUserMessage(text) {
        const container = $('#chat-messages');
        const msgEl = document.createElement('div');
        msgEl.className = 'message message-user';

        msgEl.innerHTML = `
            <div class="message-avatar user-avatar">👤</div>
            <div class="message-content">${_escapeHTML(text)}</div>
        `;

        container.appendChild(msgEl);
        _scrollToBottom();
    }

    function _addSystemMessage(text) {
        const container = $('#chat-messages');
        const msgEl = document.createElement('div');
        msgEl.style.cssText = 'text-align:center;padding:8px;font-size:0.8rem;color:var(--text-muted);';
        msgEl.textContent = `— ${text} —`;
        container.appendChild(msgEl);
        _scrollToBottom();
    }

    function _showTypingIndicator() {
        const container = $('#chat-messages');
        let typing = container.querySelector('.typing-message');
        if (typing) return;

        const msgEl = document.createElement('div');
        msgEl.className = 'message message-ai typing-message';
        msgEl.innerHTML = `
            <div class="message-avatar">
                <img src="assets/teacher.png" alt="Emma">
            </div>
            <div class="message-content">
                <div class="typing-indicator">
                    <div class="typing-dot"></div>
                    <div class="typing-dot"></div>
                    <div class="typing-dot"></div>
                </div>
            </div>
        `;
        container.appendChild(msgEl);
        _scrollToBottom();
    }

    function _hideTypingIndicator() {
        const typing = document.querySelector('.typing-message');
        if (typing) typing.remove();
    }

    // ─── Utilities ───────────────────────────────────────────
    function _formatMarkdown(text) {
        return text
            // Bold
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            // Italic
            .replace(/\*(.*?)\*/g, '<em>$1</em>')
            // Code
            .replace(/`(.*?)`/g, '<code>$1</code>')
            // Line breaks
            .replace(/\n/g, '<br>')
            // Numbered lists
            .replace(/^(\d+)\.\s(.+)/gm, '<li>$2</li>')
            // Bullet lists
            .replace(/^[-•]\s(.+)/gm, '<li>$1</li>');
    }

    function _escapeHTML(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    function _scrollToBottom() {
        const container = $('#chat-messages');
        requestAnimationFrame(() => {
            container.scrollTop = container.scrollHeight;
        });
    }

    function _setTeacherStatus(status, text) {
        const statusDot = $('#teacher-status');
        const statusText = $('#teacher-status-text');
        statusDot.className = `avatar-status ${status}`;
        statusText.textContent = text;
    }

    function _toggleSidebar() {
        const sidebar = $('#chat-sidebar');
        const openBtn = $('#btn-open-sidebar');
        if (window.innerWidth <= 768) {
            sidebar.classList.toggle('open');
        } else {
            sidebar.classList.toggle('collapsed');
            // Show/hide the open button on desktop
            if (sidebar.classList.contains('collapsed')) {
                openBtn.style.display = 'flex';
            } else {
                openBtn.style.display = 'none';
            }
        }
    }

    function _openSidebar() {
        const sidebar = $('#chat-sidebar');
        const openBtn = $('#btn-open-sidebar');
        if (window.innerWidth <= 768) {
            sidebar.classList.add('open');
        } else {
            sidebar.classList.remove('collapsed');
            openBtn.style.display = 'none';
        }
    }

    function _getModeName(mode) {
        const names = {
            lesson: 'Structured Lesson',
            practice: 'Free Practice',
            grammar: 'Grammar Focus',
            vocabulary: 'Vocabulary Builder',
            speaking: 'Speaking Club'
        };
        return names[mode] || mode;
    }

    function _showLoading(text) {
        const overlay = $('#loading-overlay');
        $('#loading-text').textContent = text || 'Loading...';
        overlay.style.display = 'flex';
    }

    function _hideLoading() {
        $('#loading-overlay').style.display = 'none';
    }

    // ─── Theme Management ────────────────────────────────────
    function _setupThemeToggle() {
        const savedTheme = localStorage.getItem('englishmind_theme') || 'light';
        const checkbox = $('#theme-enabled');
        
        if (savedTheme === 'dark') {
            document.documentElement.setAttribute('data-theme', 'dark');
            if (checkbox) checkbox.checked = true;
        } else {
            document.documentElement.removeAttribute('data-theme');
            if (checkbox) checkbox.checked = false;
        }

        const toggleTheme = () => {
            const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
            if (isDark) {
                document.documentElement.removeAttribute('data-theme');
                localStorage.setItem('englishmind_theme', 'light');
                if (checkbox) checkbox.checked = false;
            } else {
                document.documentElement.setAttribute('data-theme', 'dark');
                localStorage.setItem('englishmind_theme', 'dark');
                if (checkbox) checkbox.checked = true;
            }
        };

        const globalBtn = $('#btn-theme-toggle');
        if (globalBtn) globalBtn.addEventListener('click', toggleTheme);
        
        if (checkbox) {
            checkbox.addEventListener('change', (e) => {
                // Only trigger if state differs to avoid double firing
                const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
                if ((e.target.checked && !isDark) || (!e.target.checked && isDark)) {
                    toggleTheme();
                }
            });
        }
    }

    // ─── Speech Recognition ──────────────────────────────────
    function _setupSpeechRecognition() {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        const btnMic = $('#btn-mic');
        const chatInput = $('#chat-input');

        if (!SpeechRecognition || !btnMic) {
            if (btnMic) btnMic.style.display = 'none';
            return;
        }

        const recognition = new SpeechRecognition();
        recognition.lang = 'en-US';
        recognition.interimResults = true;
        recognition.continuous = false;
        let isRecording = false;

        btnMic.addEventListener('click', () => {
            if (isRecording) {
                recognition.stop();
            } else {
                try {
                    recognition.start();
                } catch (e) {
                    console.error('Recognition already started', e);
                }
            }
        });

        recognition.onstart = () => {
            isRecording = true;
            btnMic.classList.add('recording');
            chatInput.placeholder = '🎤 Listening... Speak now!';
        };

        recognition.onresult = (event) => {
            const transcript = Array.from(event.results)
                .map(result => result[0])
                .map(result => result.transcript)
                .join('');
            chatInput.value = transcript;
            $('#btn-send').disabled = !chatInput.value.trim();
        };

        recognition.onend = () => {
            isRecording = false;
            btnMic.classList.remove('recording');
            chatInput.placeholder = 'Type your message or click the mic to speak...';

            // Auto-send after a short delay if there is text
            if (chatInput.value.trim()) {
                setTimeout(() => {
                    if (!$('#btn-send').disabled && !isRecording) {
                        _handleSendMessage();
                    }
                }, 800);
            }
        };

        recognition.onerror = (e) => {
            console.error('Speech recognition error:', e.error);
            isRecording = false;
            btnMic.classList.remove('recording');
            chatInput.placeholder = 'Type your message or click the mic to speak...';
        };
    }

    // ─── Particle Background ─────────────────────────────────
    function _initParticles() {
        const canvas = $('#particles-canvas');
        const ctx = canvas.getContext('2d');
        let particles = [];
        let animationId;

        function resize() {
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
        }
        resize();
        window.addEventListener('resize', resize);

        class Particle {
            constructor() {
                this.reset();
            }
            reset() {
                this.x = Math.random() * canvas.width;
                this.y = Math.random() * canvas.height;
                this.size = Math.random() * 2 + 0.5;
                this.speedX = (Math.random() - 0.5) * 0.3;
                this.speedY = (Math.random() - 0.5) * 0.3;
                this.opacity = Math.random() * 0.3 + 0.05;
                this.hue = 210 + Math.random() * 20; // Blue range
            }
            update() {
                this.x += this.speedX;
                this.y += this.speedY;
                if (this.x < 0 || this.x > canvas.width) this.speedX *= -1;
                if (this.y < 0 || this.y > canvas.height) this.speedY *= -1;
            }
            draw() {
                ctx.beginPath();
                ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
                ctx.fillStyle = `hsla(${this.hue}, 70%, 60%, ${this.opacity})`;
                ctx.fill();
            }
        }

        // Create particles
        const count = Math.min(80, Math.floor((canvas.width * canvas.height) / 15000));
        for (let i = 0; i < count; i++) {
            particles.push(new Particle());
        }

        function animate() {
            ctx.clearRect(0, 0, canvas.width, canvas.height);

            // Draw connections
            for (let i = 0; i < particles.length; i++) {
                for (let j = i + 1; j < particles.length; j++) {
                    const dx = particles[i].x - particles[j].x;
                    const dy = particles[i].y - particles[j].y;
                    const distance = Math.sqrt(dx * dx + dy * dy);

                    if (distance < 150) {
                        const opacity = (1 - distance / 150) * 0.15;
                        ctx.beginPath();
                        ctx.moveTo(particles[i].x, particles[i].y);
                        ctx.lineTo(particles[j].x, particles[j].y);
                        ctx.strokeStyle = `hsla(215, 70%, 55%, ${opacity})`;
                        ctx.lineWidth = 0.5;
                        ctx.stroke();
                    }
                }
            }

            particles.forEach(p => {
                p.update();
                p.draw();
            });

            animationId = requestAnimationFrame(animate);
        }

        animate();

        // Respect reduced motion
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            cancelAnimationFrame(animationId);
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            // Draw static particles
            particles.forEach(p => p.draw());
        }
    }

    // ─── Voice Call Mode (Speaking Practice) ──────────────────

    function _startVoiceCall() {
        if (state.voiceCall.active) return;
        
        state.voiceCall.active = true;
        state.voiceCall.muted = false;
        state.voiceCall.lastTranscript = '';
        state.voiceCall.isListening = false;
        
        // Stop any currently running TTS
        VoiceModule.stop();
        
        // Force enable voice if it was disabled
        const voiceToggle = $('#voice-enabled');
        if (voiceToggle && !voiceToggle.checked) {
            voiceToggle.checked = true;
            VoiceModule.setEnabled(true);
        }
        
        // Visual Transition
        const overlay = $('#speaking-overlay');
        overlay.style.display = 'flex';
        overlay.className = 'speaking-overlay thinking'; // start with thinking state
        
        $('#call-status').textContent = 'Connecting...';
        $('#call-subtitle-ai').textContent = 'Connecting to Emma...';
        $('#call-subtitle-user').textContent = '';
        
        // Sync active state in sidebar
        $$('.sidebar-nav-item').forEach(i => i.classList.remove('active'));
        const navSpeaking = $('#nav-speaking');
        if (navSpeaking) navSpeaking.classList.add('active');
        
        // Set mode in teacher to 'speaking'
        AITeacher.setMode('speaking');
        
        // Setup speech recognition for the call
        _setupCallSpeechRecognition();
        
        // Trigger welcome message or introduction for speaking practice
        _triggerCallIntroduction();
    }

    async function _triggerCallIntroduction() {
        try {
            const prompt = `[System: User started a Voice Call. Greet the user naturally, keep your responses extremely concise (1-2 sentences), and ask an engaging, simple question to practice speaking. Do not use markdown format or complex lists in this mode, as your response will be read aloud immediately.]`;
            const response = await AITeacher.sendMessage(prompt);
            _handleCallAIResponse(response);
        } catch (error) {
            console.error('Call initialization error:', error);
            _handleCallAIResponse("Hello! Let's practice speaking. How are you today?");
        }
    }

    function _handleCallAIResponse(responseText) {
        if (!state.voiceCall.active) return;
        
        // Clean markdown for overlay display
        const cleanText = responseText.replace(/\*\*/g, '').replace(/\*/g, '').replace(/_/g, '');
        
        // Display in overlay
        $('#call-subtitle-ai').textContent = cleanText;
        $('#call-subtitle-user').textContent = '';
        $('#call-status').textContent = 'Emma is speaking...';
        
        // Update overlay class to speaking (pulses avatar + visualizer blue)
        const overlay = $('#speaking-overlay');
        overlay.className = 'speaking-overlay speaking';
        
        // Add to main chat container (with skipAudio = true, because we handle audio manually here)
        _addAIMessage(responseText, true);
        
        // Stop recognition before speaking
        if (state.voiceCall.recognition) {
            try {
                state.voiceCall.recognition.stop();
            } catch (e) {
                console.warn('Error stopping recognition', e);
            }
        }
        
        // Speak using VoiceModule
        VoiceModule.speak(
            responseText,
            () => {
                // Speech started
                if (state.voiceCall.active) {
                    overlay.className = 'speaking-overlay speaking';
                }
            },
            () => {
                // Speech ended. Start listening!
                if (state.voiceCall.active && !state.voiceCall.muted) {
                    _startCallListening();
                } else if (state.voiceCall.active && state.voiceCall.muted) {
                    $('#call-status').textContent = 'Microphone Muted';
                    overlay.className = 'speaking-overlay';
                }
            }
        );
    }

    function _startCallListening() {
        if (!state.voiceCall.active || state.voiceCall.muted) return;
        
        const overlay = $('#speaking-overlay');
        overlay.className = 'speaking-overlay listening'; // green pulse + visualizer
        $('#call-status').textContent = 'Listening...';
        $('#call-subtitle-user').textContent = 'Speak now...';
        state.voiceCall.lastTranscript = '';
        state.voiceCall.isListening = true;
        
        if (state.voiceCall.recognition) {
            try {
                state.voiceCall.recognition.start();
            } catch (e) {
                console.warn('Recognition start error/already running:', e);
            }
        }
    }

    function _setupCallSpeechRecognition() {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognition) {
            console.error('Speech recognition not supported in this browser.');
            return;
        }
        
        const rec = new SpeechRecognition();
        rec.lang = 'en-US';
        rec.interimResults = true;
        rec.continuous = false; // stops automatically when the user pauses
        
        rec.onstart = () => {
            state.voiceCall.isListening = true;
            console.log('[Call Mic] Started listening');
        };
        
        rec.onresult = (event) => {
            const transcript = Array.from(event.results)
                .map(result => result[0])
                .map(result => result.transcript)
                .join('');
            
            state.voiceCall.lastTranscript = transcript;
            $('#call-subtitle-user').textContent = `You: ${transcript}`;
        };
        
        rec.onerror = (e) => {
            if (e.error === 'no-speech') {
                console.log('[Call Mic] No speech detected.');
            } else {
                console.error('[Call Mic] Recognition error:', e.error);
            }
        };
        
        rec.onend = () => {
            state.voiceCall.isListening = false;
            console.log('[Call Mic] Stopped listening');
            
            // If call is still active
            if (state.voiceCall.active) {
                if (state.voiceCall.lastTranscript.trim()) {
                    _sendVoiceCallMessage(state.voiceCall.lastTranscript.trim());
                } else if (!state.voiceCall.muted) {
                    // Restart listening after a small delay if no speech was detected
                    console.log('[Call Mic] Restarting listening because no transcript was captured...');
                    setTimeout(() => {
                        if (state.voiceCall.active && !state.voiceCall.isListening && !VoiceModule.getIsSpeaking() && !state.voiceCall.muted) {
                            _startCallListening();
                        }
                    }, 1000);
                }
            }
        };
        
        state.voiceCall.recognition = rec;
    }

    async function _sendVoiceCallMessage(text) {
        if (!state.voiceCall.active) return;
        
        // Add to background chat log
        _addUserMessage(text);
        
        const overlay = $('#speaking-overlay');
        overlay.className = 'speaking-overlay thinking';
        $('#call-status').textContent = 'Emma is thinking...';
        
        try {
            const response = await AITeacher.sendMessage(text);
            _handleCallAIResponse(response);
        } catch (error) {
            console.error('Gemini error during call:', error);
            if (error.message && (error.message.toLowerCase().includes('quota') || error.message.toLowerCase().includes('429'))) {
                _handleCallAIResponse("We are talking a bit too fast and hit the API limit. Please wait about 30 seconds before speaking again.");
            } else {
                _handleCallAIResponse("I'm sorry, I had a connection issue. Can you please repeat that?");
            }
        }
    }

    function _toggleCallMute() {
        state.voiceCall.muted = !state.voiceCall.muted;
        const btnMute = $('#btn-call-mute');
        
        if (state.voiceCall.muted) {
            btnMute.classList.add('muted');
            btnMute.innerHTML = `
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="1" y1="1" x2="23" y2="23"/><path d="M9 9v3a3 3 0 0 0 5.12 2.12M15 9.34V5a3 3 0 0 0-5.94-.6"/><path d="M17 16.95A7 7 0 0 1 5 12v-2m14 0v2a7 7 0 0 1-.11 1.23"/><line x1="12" y1="19" x2="12" y2="22"/></svg>
            `;
            $('#call-status').textContent = 'Microphone Muted';
            $('#speaking-overlay').className = 'speaking-overlay';
            if (state.voiceCall.recognition) {
                try {
                    state.voiceCall.recognition.stop();
                } catch (e) {
                    console.warn(e);
                }
            }
        } else {
            btnMute.classList.remove('muted');
            btnMute.innerHTML = `
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="22"/></svg>
            `;
            const overlay = $('#speaking-overlay');
            if (overlay.classList.contains('thinking')) {
                $('#call-status').textContent = 'Emma is thinking...';
            } else if (!VoiceModule.getIsSpeaking()) {
                _startCallListening();
            } else {
                $('#call-status').textContent = 'Emma is speaking...';
                overlay.className = 'speaking-overlay speaking';
            }
        }
    }

    function _endVoiceCall(switchToLessonMode = true) {
        state.voiceCall.active = false;
        
        // Stop audio & mic
        VoiceModule.stop();
        if (state.voiceCall.recognition) {
            try {
                state.voiceCall.recognition.stop();
            } catch (e) {
                console.warn('Error stopping recognition on end call', e);
            }
        }
        
        // Hide overlay
        const overlay = $('#speaking-overlay');
        overlay.style.display = 'none';
        
        // Sync active state in sidebar
        if (switchToLessonMode) {
            $$('.sidebar-nav-item').forEach(i => i.classList.remove('active'));
            const navLesson = $('#nav-lesson');
            if (navLesson) navLesson.classList.add('active');
            AITeacher.setMode('lesson');
            _addSystemMessage("Speaking Club session ended. Switched to Structured Lesson.");
        }
    }

    // ─── Start ───────────────────────────────────────────────
    document.addEventListener('DOMContentLoaded', init);
})();
