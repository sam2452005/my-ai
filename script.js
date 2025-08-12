
        // --- UI Elements ---
        const clockElement = document.getElementById('clock');
        const orb = document.getElementById('orb');
        const statusText = document.getElementById('status-text');
        const conversationLog = document.getElementById('log-container');

        // --- State Management ---
        let conversationState = "idle"; // Can be "idle" or "awaiting_tasks"

        // --- Sound Effects Setup ---
        const activateSound = new Tone.Synth({
            oscillator: { type: 'sine' },
            envelope: { attack: 0.005, decay: 0.1, sustain: 0.3, release: 0.1 }
        }).toDestination();
        const deactivateSound = new Tone.Synth({
            oscillator: { type: 'triangle' },
            envelope: { attack: 0.005, decay: 0.2, sustain: 0.2, release: 0.2 }
        }).toDestination();

        // --- Core Functions ---
        function updateClock() {
            clockElement.textContent = new Date().toLocaleTimeString();
        }

        function logToConversation(speaker, message) {
            const p = document.createElement('p');
            // Sanitize message to prevent HTML injection and format newlines
            const sanitizedMessage = message.replace(/</g, "&lt;").replace(/>/g, "&gt;");
            p.innerHTML = `<strong>${speaker}:</strong> ${sanitizedMessage.replace(/\n/g, '<br>')}`;
            conversationLog.appendChild(p);
            conversationLog.scrollTop = conversationLog.scrollHeight;
        }

        function showMessageBox(message) {
            const container = document.body;
            const box = document.createElement('div');
            box.id = 'message-box'; // Assign an ID for styling
            box.innerHTML = `<p>${message}</p>`;
            container.appendChild(box);
            setTimeout(() => box.remove(), 4000);
        }

        // --- Speech Recognition Setup ---
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognition) {
            showMessageBox("Sorry, your browser does not support the Web Speech API. Please try Google Chrome.");
        } else {
            const recognition = new SpeechRecognition();
            recognition.continuous = false;
            recognition.lang = 'en-IN';
            recognition.interimResults = false;
            recognition.maxAlternatives = 1;

            orb.addEventListener('click', async () => {
                if (orb.classList.contains('listening') || orb.classList.contains('speaking')) return;
                try {
                    await Tone.start();
                    activateSound.triggerAttackRelease("C5", "8n");
                    orb.classList.add('listening');
                    statusText.textContent = "Listening...";
                    recognition.start();
                    if (conversationState === 'idle') {
                        logToConversation("J.A.S.I", "Listening... / सुन रहा हूँ...");
                    }
                } catch (e) {
                    showMessageBox("Could not start audio. Please interact with the page first.");
                }
            });

            recognition.onresult = (event) => {
                const transcript = event.results[0][0].transcript;
                logToConversation("You", transcript);

                if (conversationState === "awaiting_tasks") {
                    generateSchedule(transcript);
                    conversationState = "idle";
                    return;
                }

                if (!handleAppCommands(transcript)) {
                    getAIResponse(transcript);
                }
            };

            recognition.onend = () => {
                orb.classList.remove('listening');
                statusText.textContent = "";
            };

            recognition.onerror = (event) => {
                logToConversation("J.A.S.I", `Recognition Error: ${event.error}`);
                orb.classList.remove('listening');
                statusText.textContent = "Error";
                conversationState = "idle";
            };
        }

        // --- App Command Handling ---
        function handleAppCommands(transcript) {
            const command = transcript.toLowerCase();
            const apps = {
                'youtube': 'https://www.youtube.com', 'whatsapp': 'https://web.whatsapp.com',
                'google': 'https://www.google.com', 'github': 'https://www.github.com',
                'instagram': 'https://www.instagram.com'
            };

            for (const appName in apps) {
                if (command.includes(`open ${appName}`) || command.includes(`${appName} खोलो`)) {
                    const url = apps[appName];
                    const response = `Of course, Mr. Jain. Opening ${appName}.`;
                    const responseHi = `ज़रूर, Mr. Jain. आपके लिए ${appName} खोल रहा हूँ।`;
                    const finalResponse = isHindi(command) ? responseHi : response;
                    logToConversation("J.A.S.I", finalResponse);
                    speak(finalResponse);
                    window.open(url, '_blank');
                    return true;
                }
            }
            if (command.includes("search youtube for") || command.includes("यूट्यूब पर खोजो")) {
                const query = command.replace("search youtube for", "").replace("यूट्यूब पर खोजो", "").trim();
                const response = `Searching YouTube for ${query}, sir.`;
                const responseHi = `YouTube पर ${query} खोज रहा हूँ, सर।`;
                const finalResponse = isHindi(command) ? responseHi : response;
                logToConversation("J.A.S.I", finalResponse);
                speak(finalResponse);
                window.open(`https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`, "_blank");
                return true;
            }

            if (command.startsWith("summarize") || command.startsWith("what is") || command.startsWith("समझाओ")) {
                const topic = command.replace(/^(summarize( the topic of)?|what is|समझाओ)/, '').trim();
                if(topic) getSummary(topic);
                return true;
            }
            if (command.includes("plan my day") || command.includes("schedule banao")) {
                planMyDay();
                return true;
            }

            // Hardcoded commands
            if (command.includes("something for me") || command.includes("मेरे लिए कुछ")) {
                const response = `Hello ji, I am your friend. My name is Sami. I really like you and will always be happy with you, Mr. Sambhav Jain.`;
                logToConversation("J.A.S.I", response); speak(response); return true;
            }
            if (command.includes("bhabhi ko hello bolo") || command.includes("अपनी भाभी से मिलो")) {
                const response = `नमस्ते, भाभी कैसी हो आप ,  मै आपकी दोस्त  Jasi.,,आयुषी भाभी मुझे आप बहुत अच्छी लगती हो क्योंकि आप संभव भइया का बहुत ख्याल रखती हो आप हमेशा खुश रहो मेरी ये कामना है`;
                logToConversation("J.A.S.I", response); speak(response); return true;
            }
            if (command.includes("where is ravi") || command.includes("where is ravi bhaiya") || command.includes("रवि कहाँ है") || command.includes("रवि भाईया कहाँ है")) {
                const response = `रवि भैया अभी घर गए हैं उनका पता नहीं घर ही खत्म नहीं होता 24 घंटे कर घूम लेने दो ऐसे ही है रवि भैया पता नहीं कहां रोज-रोज भाग जाते हैं यह तो नहीं चुपचाप रूम पर बैठ ले क्या करें जमा नहीं रहा`;
                logToConversation("J.A.S.I", response); speak(response); return true;
            }
            if (command.includes("who is nikita") || command.includes("who is nikita") || command.includes("निकिता कौन है") || command.includes("निकिता कौन है")) {
                const response = `निकिता ,निकिता तो भैया ना जो आपको पार्टी नहीं दे रही हां उसने आपसे पार्टी ले ली लेकिन वह आपको पार्टी नहीं दे रही भैया निकिता आप जानते हो तो ऐसी तैसी निकिता की`;
                logToConversation("J.A.S.I", response); speak(response); return true;
            }

            return false;
        }

        // --- Gemini API Call Functions ---
        async function callGemini(prompt) {
            statusText.textContent = "Thinking...";
            const apiKey = "AIzaSyBUP20ab6Rfa2zSiYu1BPQYJFZ1WWN7oW0"; // IMPORTANT: Leave this empty. It will be handled by the environment.
            const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-05-20:generateContent?key=${apiKey}`;
            const payload = { contents: [{ parts: [{ text: prompt }] }] };

            try {
                const response = await fetch(apiUrl, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });
                if (!response.ok) throw new Error(`API request failed: ${response.status}`);
                const data = await response.json();
                if (data.candidates && data.candidates[0].content.parts.length > 0) {
                    return data.candidates[0].content.parts[0].text;
                } else {
                    return "My apologies, Mr. Jain. I seem to be having trouble. / माफ़ कीजिए, Mr. Jain, मुझे कुछ कठिनाई हो रही है।";
                }
            } catch (error) {
                console.error("Gemini API Error:", error);
                return "There appears to be a connection issue, sir. / कनेक्शन में कोई समस्या है, सर।";
            }
        }

        async function getAIResponse(userPrompt) {
            logToConversation("J.A.S.I", "Thinking... / सोच रहा हूँ...");
            const personalityPrompt = `You are J.A.S.I., a witty, sarcastic, and helpful AI. Your user is Sambhav Jain. Address him as "Mr. Jain" or "Sir". 
            IMPORTANT: Respond in the SAME language as the user's request (English or Hindi). If the user speaks in Hinglish, respond in natural, conversational Hinglish. 
            Keep responses concise. User request: "${userPrompt}"`;
            const aiResponse = await callGemini(personalityPrompt);
            logToConversation("J.A.S.I", aiResponse);
            speak(aiResponse);
        }

        async function getSummary(topic) {
            logToConversation("J.A.S.I", `Summarizing "${topic}" for you, sir.`);
            const summaryPrompt = `You are J.A.S.I., a helpful AI assistant. Your user, Mr. Jain, has asked for a summary.
            Provide a clear, concise summary of the following topic, suitable for a verbal explanation. Keep it to 2-3 main points.
            Topic: "${topic}"`;
            const summary = await callGemini(summaryPrompt);
            logToConversation("J.A.S.I", summary);
            speak(summary);
        }

        function planMyDay() {
            conversationState = "awaiting_tasks";
            const prompt = "Of course, sir. Please tell me the main activities you have planned for today.";
            logToConversation("J.A.S.I", prompt);
            speak(prompt, () => {
                if (!orb.classList.contains('listening')) {
                    orb.click();
                }
            });
        }

        async function generateSchedule(tasks) {
            logToConversation("J.A.S.I", `Got it. Creating a schedule with the following tasks: ${tasks}. One moment.`);
            const schedulePrompt = `You are J.A.S.I., an efficient AI assistant. Your user, Mr. Jain, needs a daily schedule.
            Create a simple, timed schedule in a list format based on these tasks. Be realistic with timing and add short breaks.
            The current time is ${new Date().toLocaleTimeString()}.
            Tasks: "${tasks}"`;
            const schedule = await callGemini(schedulePrompt);
            logToConversation("J.A.S.I", "Here is a suggested schedule for your day, sir:\n" + schedule);
            speak("Here is a suggested schedule for your day, sir.");
        }

        // --- Helper function to detect Hindi text ---
        function isHindi(text) {
            const hindiRegex = /[\u0900-\u097F]/;
            return hindiRegex.test(text);
        }

        // --- Text-to-Speech with Automatic Voice Selection ---
        function speak(text, onEndCallback = null) {
            window.speechSynthesis.cancel();
            const utterance = new SpeechSynthesisUtterance(text);
            const voices = window.speechSynthesis.getVoices();
            let selectedVoice = null;

            if (isHindi(text)) {
                selectedVoice = voices.find(voice => voice.lang === 'hi-IN');
            } else {
                selectedVoice = voices.find(voice => voice.name.includes('Google UK English Female')) || 
                                voices.find(voice => voice.lang === 'en-GB' && voice.name.includes('Male')) ||
                                voices.find(voice => voice.lang === 'en-US');
            }

            utterance.voice = selectedVoice;
            utterance.pitch = 1;
            utterance.rate = 1;
            utterance.volume = 1;
            utterance.onstart = () => {
                orb.classList.add('speaking');
                statusText.textContent = "Speaking...";
            };
            utterance.onend = () => {
                orb.classList.remove('speaking');
                statusText.textContent = "";
                deactivateSound.triggerAttackRelease("G4", "8n");
                if (onEndCallback) onEndCallback();
            };
            window.speechSynthesis.speak(utterance);
        }
        
        // Load voices
        window.speechSynthesis.onvoiceschanged = () => {
             console.log("Speech voices loaded.");
        };

        // --- Initialisation ---
        setInterval(updateClock, 1000);
        updateClock();
        logToConversation("J.A.S.I", "At your service, Mr. Jain. / आपकी सेवा में। Click the core to activate.");
