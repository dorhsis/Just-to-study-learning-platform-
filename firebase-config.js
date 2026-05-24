// firebase-config.js
// ══════════════════════════════════════════════════════════════
// FIREBASE CONFIGURATION
// Вставьте сюда ваши ключи из Firebase Console
// ══════════════════════════════════════════════════════════════

const firebaseConfig = {
    apiKey: "AIzaSyDZ2jddnT8DFC6jEGTANJXM3ZFvHATPGjY",
    authDomain: "just-to-study.firebaseapp.com",
    projectId: "just-to-study",
    storageBucket: "just-to-study.firebasestorage.app",
    messagingSenderId: "921054091631",
    appId: "1:921054091631:web:502e68e0843dd522df709a",
    measurementId: "G-LW2NE3N4B1"
};

// Initialize Firebase only if the config is updated (not default)
let app, auth, db;

if (firebaseConfig.apiKey !== "YOUR_API_KEY") {
    app = firebase.initializeApp(firebaseConfig);
    auth = firebase.auth();
    db = firebase.firestore();
} else {
    console.warn("Firebase is not configured! Please update firebase-config.js with your keys.");
}

// Export for global access in vanilla JS
window.firebaseAuth = auth;
window.firebaseDb = db;
