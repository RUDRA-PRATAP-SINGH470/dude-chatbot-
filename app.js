// Core application logic for Dude Support AI Chatbot

// State Management
const state = {
    theme: localStorage.getItem('theme') || 'dark',
    engineMode: localStorage.getItem('engineMode') || 'demo',
    apiKey: localStorage.getItem('apiKey') || '',
    apiModel: localStorage.getItem('apiModel') || 'llama3',
    apiEndpoint: localStorage.getItem('apiEndpoint') || 'http://localhost:11434/api/chat',
    studentName: localStorage.getItem('studentName') || '',
    studentMajor: localStorage.getItem('studentMajor') || '',
    messages: JSON.parse(localStorage.getItem('chatMessagesList')) || [],
    recentlyAsked: JSON.parse(localStorage.getItem('recentlyAsked')) || []
};

// DOM Elements
const sidebar = document.getElementById('sidebar');
const mobileMenuBtn = document.getElementById('mobileMenuBtn');
const closeSidebarBtn = document.getElementById('closeSidebarBtn');
const newChatBtn = document.getElementById('newChatBtn');
const themeToggleBtn = document.getElementById('themeToggleBtn');
const infoBtn = document.getElementById('infoBtn');
const openSettingsBtn = document.getElementById('openSettingsBtn');
const chatMessages = document.getElementById('chatMessages');
const welcomeScreen = document.getElementById('welcomeScreen');
const chatInput = document.getElementById('chatInput');
const sendBtn = document.getElementById('sendBtn');
const statusIndicator = document.getElementById('statusIndicator');
const statusText = document.getElementById('statusText');
const recentlyAskedList = document.getElementById('recentlyAskedList');

// Modals & Drawers
const settingsModal = document.getElementById('settingsModal');
const closeSettingsModal = document.getElementById('closeSettingsModal');
const cancelSettingsBtn = document.getElementById('cancelSettingsBtn');
const saveSettingsBtn = document.getElementById('saveSettingsBtn');
const engineModeSelect = document.getElementById('engineModeSelect');

const apiKeyGroup = document.getElementById('apiKeyGroup');
const apiKeyLabel = document.getElementById('apiKeyLabel');
const apiKeyInput = document.getElementById('apiKeyInput');
const apiKeyHelp = document.getElementById('apiKeyHelp');
const togglePasswordBtn = document.getElementById('togglePasswordBtn');

const apiModelGroup = document.getElementById('apiModelGroup');
const apiModelInput = document.getElementById('apiModelInput');
const apiEndpointGroup = document.getElementById('apiEndpointGroup');
const apiEndpointInput = document.getElementById('apiEndpointInput');

const studentNameInput = document.getElementById('studentNameInput');
const studentMajorInput = document.getElementById('studentMajorInput');

const infoModal = document.getElementById('infoModal');
const closeInfoModal = document.querySelectorAll('#infoModal .modal-close, #closeInfoModalBtn');



// Preset Response Database (Offline Mode)
const offlinePresets = {};

// Markdown & Code block rendering utility
function parseMarkdown(text) {
    if (!text) return "";
    let html = text;

    // 1. Extract and protect code blocks
    const codeBlocks = [];
    html = html.replace(/```(\w*)\n([\s\S]*?)```/g, (match, lang, code) => {
        const cleanCode = code.trim();
        const displayLang = lang || 'code';
        const placeholder = `__CODEBLOCK_PLACEHOLDER_${codeBlocks.length}__`;

        // Escape code block content separately to prevent HTML injection, but keep it intact
        const escapedCode = cleanCode
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;");

        const codeBlockHtml = `
            <div class="code-header">
                <span>${displayLang.toUpperCase()}</span>
                <button class="copy-code-btn" onclick="copyCode(this)"><i class="fa-regular fa-copy"></i> Copy</button>
            </div>
            <pre><code class="language-${displayLang}">${escapedCode}</code></pre>
        `.trim();

        codeBlocks.push(codeBlockHtml);
        return placeholder;
    });

    // 2. Escape HTML for the rest of the text
    html = html.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

    // Replace Markdown headers
    html = html.replace(/^### (.*?)$/gm, '<h3>$1</h3>');
    html = html.replace(/^## (.*?)$/gm, '<h2>$1</h2>');
    html = html.replace(/^# (.*?)$/gm, '<h1>$1</h1>');

    // Bold
    html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');

    // Italic
    html = html.replace(/\*(.*?)\*/g, '<em>$1</em>');

    // Inline Code
    html = html.replace(/`([^`]+)`/g, '<code>$1</code>');

    // Paragraphs and Lists
    // Splitting lines to resolve bullet items
    const lines = html.split('\n');
    let insideList = false;
    let listType = ''; // 'ul' or 'ol'
    let processedLines = [];

    for (let line of lines) {
        let trimmed = line.trim();
        if (trimmed.startsWith('* ') || trimmed.startsWith('- ')) {
            if (!insideList || listType !== 'ul') {
                if (insideList) processedLines.push(`</${listType}>`);
                processedLines.push('<ul>');
                insideList = true;
                listType = 'ul';
            }
            processedLines.push(`<li>${trimmed.substring(2)}</li>`);
        } else if (/^\d+\.\s/.test(trimmed)) {
            const index = trimmed.indexOf(' ');
            if (!insideList || listType !== 'ol') {
                if (insideList) processedLines.push(`</${listType}>`);
                processedLines.push('<ol>');
                insideList = true;
                listType = 'ol';
            }
            processedLines.push(`<li>${trimmed.substring(index + 1)}</li>`);
        } else {
            if (insideList) {
                processedLines.push(`</${listType}>`);
                insideList = false;
                listType = '';
            }
            if (trimmed !== '') {
                // Ensure headers, placeholders or other tags are not wrapped in p
                if (trimmed.startsWith('__CODEBLOCK_PLACEHOLDER_') || trimmed.startsWith('<h') || trimmed.startsWith('<div') || trimmed.startsWith('<pre') || trimmed.startsWith('<ul') || trimmed.startsWith('<ol') || trimmed.startsWith('<li')) {
                    processedLines.push(line);
                } else {
                    processedLines.push(`<p>${line}</p>`);
                }
            }
        }
    }
    if (insideList) processedLines.push(`</${listType}>`);

    let finalHtml = processedLines.join('\n');

    // 3. Restore code blocks
    codeBlocks.forEach((codeBlockHtml, index) => {
        finalHtml = finalHtml.replace(`__CODEBLOCK_PLACEHOLDER_${index}__`, () => codeBlockHtml);
    });

    return finalHtml;
}

// Global Copy Code Helper
window.copyCode = function (button) {
    const pre = button.parentElement.nextElementSibling;
    const code = pre.querySelector('code');
    const textToCopy = code.innerText;

    const doSuccessFeedback = () => {
        const originalText = button.innerHTML;
        button.innerHTML = '<i class="fa-solid fa-check"></i> Copied!';
        button.style.color = '#34d399';
        setTimeout(() => {
            button.innerHTML = originalText;
            button.style.color = '';
        }, 2000);
    };

    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(textToCopy).then(doSuccessFeedback).catch(err => {
            console.error('Clipboard API failed, trying fallback:', err);
            fallbackCopy(textToCopy, doSuccessFeedback);
        });
    } else {
        fallbackCopy(textToCopy, doSuccessFeedback);
    }
};

function fallbackCopy(text, callback) {
    const textArea = document.createElement("textarea");
    textArea.value = text;
    textArea.style.top = "0";
    textArea.style.left = "0";
    textArea.style.position = "fixed";
    textArea.style.opacity = "0";
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    try {
        const successful = document.execCommand('copy');
        if (successful) {
            callback();
        } else {
            console.error('Fallback copy command was unsuccessful');
        }
    } catch (err) {
        console.error('Fallback copy error:', err);
    }
    document.body.removeChild(textArea);
}

// Initialize Application UI states
function initApp() {
    // Set Theme
    if (state.theme === 'light') {
        document.body.classList.add('light-theme');
        themeToggleBtn.innerHTML = '<i class="fa-solid fa-sun"></i>';
    } else {
        document.body.classList.remove('light-theme');
        themeToggleBtn.innerHTML = '<i class="fa-solid fa-moon"></i>';
    }

    // Set Engine Display Status
    updateEngineStatus();

    // Load Chat History
    if (state.messages.length > 0) {
        welcomeScreen.style.display = 'none';
        state.messages.forEach(msg => {
            appendMessage(msg.role, msg.content, false);
        });
    } else {
        welcomeScreen.style.display = 'block';
    }

    // Populate Settings Modal
    engineModeSelect.value = state.engineMode;
    apiKeyInput.value = state.apiKey;
    apiModelInput.value = state.apiModel;
    apiEndpointInput.value = state.apiEndpoint;
    studentNameInput.value = state.studentName;
    studentMajorInput.value = state.studentMajor;

    updateSettingsFieldsVisibility(state.engineMode);
    updateRecentlyAskedUI();
    renderSuggestionPills();
}

// Dynamically render suggestion pills grouped by category from presets database on homepage and sidebar
function renderSuggestionPills() {
    const container = document.getElementById('suggestionPillsContainer');
    const sidebarContainer = document.getElementById('sidebarPresetsContainer');
    if (!presetResponseData) return;

    const grouped = {};
    Object.keys(presetResponseData).forEach(key => {
        const entry = presetResponseData[key];
        const category = entry.category || 'General Help';
        if (!grouped[category]) {
            grouped[category] = [];
        }
        grouped[category].push(entry);
    });

    if (container) {
        let htmlContent = '';
        Object.keys(grouped).forEach(category => {
            htmlContent += `<p class="pill-label">${category}:</p>`;
            htmlContent += `<div class="pills-container" style="margin-bottom: 20px;">`;
            grouped[category].forEach(entry => {
                const displayTitle = entry.buttonText || entry.question;
                htmlContent += `<button class="suggestion-pill" data-prompt="${entry.question.replace(/"/g, '&quot;')}">${displayTitle}</button>`;
            });
            htmlContent += `</div>`;
        });
        container.innerHTML = htmlContent;
    }

    if (sidebarContainer) {
        let sidebarHtml = '';
        Object.keys(grouped).forEach(category => {
            sidebarHtml += `
                <div style="margin-top: 15px; margin-bottom: 8px;">
                    <h4 style="font-size: 11px; text-transform: uppercase; color: var(--text-muted); font-weight: 700; padding-left: 12px; margin-bottom: 6px;">${category}</h4>
                    <ul class="preset-list" style="list-style: none; padding: 0; margin: 0;">
            `;
            grouped[category].forEach(entry => {
                const displayTitle = entry.buttonText || entry.question;
                sidebarHtml += `
                    <li class="preset-item sidebar-preset-btn" data-prompt="${entry.question.replace(/"/g, '&quot;')}" style="display: flex; align-items: center; gap: 12px; padding: 8px 12px; border-radius: 8px; cursor: pointer; margin-bottom: 4px; font-size: 13px; color: var(--text-secondary); transition: all 0.2s;">
                        <span>${displayTitle}</span>
                    </li>
                `;
            });
            sidebarHtml += `
                    </ul>
                </div>
            `;
        });
        sidebarContainer.innerHTML = sidebarHtml;
    }
}

// Update settings inputs visibility dynamically based on provider
function updateSettingsFieldsVisibility(mode) {
    // Reset defaults
    apiKeyGroup.style.display = 'none';
    apiModelGroup.style.display = 'none';
    apiEndpointGroup.style.display = 'none';

    if (mode === 'demo') {
        return;
    }

    if (mode === 'gemini') {
        apiKeyGroup.style.display = 'block';
        apiModelGroup.style.display = 'block';
        apiKeyLabel.textContent = 'Gemini API Key';
        apiKeyHelp.innerHTML = 'Obtain one in the <a href="https://aistudio.google.com/" target="_blank">Google AI Studio</a>.';
        if (!apiModelInput.value || !apiModelInput.value.startsWith('gemini')) {
            apiModelInput.value = 'gemini-1.5-flash';
        }
    } else if (mode === 'openai') {
        apiKeyGroup.style.display = 'block';
        apiModelGroup.style.display = 'block';
        apiEndpointGroup.style.display = 'block';
        apiKeyLabel.textContent = 'OpenAI API Key';
        apiKeyHelp.innerHTML = 'Obtain one in the <a href="https://platform.openai.com/" target="_blank">OpenAI Dashboard</a>.';
        if (!apiModelInput.value) apiModelInput.value = 'gpt-4o-mini';
        apiEndpointInput.placeholder = 'e.g., https://api.openai.com/v1/chat/completions';
    } else if (mode === 'anthropic') {
        apiKeyGroup.style.display = 'block';
        apiModelGroup.style.display = 'block';
        apiEndpointGroup.style.display = 'block';
        apiKeyLabel.textContent = 'Anthropic API Key';
        apiKeyHelp.innerHTML = 'Obtain one in the <a href="https://console.anthropic.com/" target="_blank">Anthropic Console</a>.';
        if (!apiModelInput.value) apiModelInput.value = 'claude-3-5-haiku-20241022';
        apiEndpointInput.placeholder = 'e.g., https://api.anthropic.com/v1/messages (Note: Requires CORS proxy if client-side)';
    } else if (mode === 'openrouter') {
        apiKeyGroup.style.display = 'block';
        apiModelGroup.style.display = 'block';
        apiEndpointGroup.style.display = 'block';
        apiKeyLabel.textContent = 'OpenRouter API Key';
        apiKeyHelp.innerHTML = 'Obtain one in the <a href="https://openrouter.ai/" target="_blank">OpenRouter Dashboard</a>.';
        if (!apiModelInput.value) apiModelInput.value = 'google/gemini-2.5-flash';
        apiEndpointInput.placeholder = 'e.g., https://openrouter.ai/api/v1/chat/completions';
    } else if (mode === 'ollama') {
        apiModelGroup.style.display = 'block';
        apiEndpointGroup.style.display = 'block';
        if (!apiModelInput.value) apiModelInput.value = 'llama3';
        if (!apiEndpointInput.value) apiEndpointInput.value = 'http://localhost:11434/api/chat';
    }
}

// Update status panel info
function updateEngineStatus() {
    if (state.engineMode === 'demo') {
        statusIndicator.className = 'status-indicator offline';
        statusText.textContent = 'Offline Demo Mode';
    } else {
        statusIndicator.className = 'status-indicator connected';
        let providerName = state.engineMode.toUpperCase();
        if (state.engineMode === 'gemini') providerName = 'Gemini';
        if (state.engineMode === 'openai') providerName = 'OpenAI';
        if (state.engineMode === 'anthropic') providerName = 'Anthropic';
        if (state.engineMode === 'openrouter') providerName = 'OpenRouter';
        if (state.engineMode === 'ollama') providerName = 'Ollama (Local)';
        statusText.textContent = `${providerName} Connected`;
    }
}

// Event Listeners for UI interaction
mobileMenuBtn.addEventListener('click', () => {
    sidebar.classList.add('active');
});

closeSidebarBtn.addEventListener('click', () => {
    sidebar.classList.remove('active');
});

newChatBtn.addEventListener('click', () => {
    if (confirm("Are you sure you want to clear this session?")) {
        state.messages = [];
        localStorage.removeItem('chatMessagesList');
        chatMessages.innerHTML = '';
        chatMessages.appendChild(welcomeScreen);
        welcomeScreen.style.display = 'block';
        if (window.innerWidth <= 768) {
            sidebar.classList.remove('active');
        }
    }
});

// Theme Toggling
themeToggleBtn.addEventListener('click', () => {
    if (document.body.classList.contains('light-theme')) {
        document.body.classList.remove('light-theme');
        state.theme = 'dark';
        themeToggleBtn.innerHTML = '<i class="fa-solid fa-moon"></i>';
    } else {
        document.body.classList.add('light-theme');
        state.theme = 'light';
        themeToggleBtn.innerHTML = '<i class="fa-solid fa-sun"></i>';
    }
    localStorage.setItem('theme', state.theme);
});

// Info Modal Event Listeners
infoBtn.addEventListener('click', () => {
    infoModal.style.display = 'flex';
});

closeInfoModal.forEach(btn => {
    btn.addEventListener('click', () => {
        infoModal.style.display = 'none';
    });
});

// Settings Modal Event Listeners
openSettingsBtn.addEventListener('click', () => {
    settingsModal.style.display = 'flex';
});

closeSettingsModal.addEventListener('click', () => {
    settingsModal.style.display = 'none';
});

cancelSettingsBtn.addEventListener('click', () => {
    settingsModal.style.display = 'none';
});

engineModeSelect.addEventListener('change', (e) => {
    updateSettingsFieldsVisibility(e.target.value);
});

togglePasswordBtn.addEventListener('click', () => {
    const type = apiKeyInput.getAttribute('type') === 'password' ? 'text' : 'password';
    apiKeyInput.setAttribute('type', type);
    const eyeIcon = togglePasswordBtn.querySelector('i');
    if (type === 'text') {
        eyeIcon.className = 'fa-solid fa-eye-slash';
    } else {
        eyeIcon.className = 'fa-solid fa-eye';
    }
});

saveSettingsBtn.addEventListener('click', () => {
    state.engineMode = engineModeSelect.value;
    state.apiKey = apiKeyInput.value.trim();
    state.apiModel = apiModelInput.value.trim();
    state.apiEndpoint = apiEndpointInput.value.trim();
    state.studentName = studentNameInput.value.trim();
    state.studentMajor = studentMajorInput.value.trim();

    localStorage.setItem('engineMode', state.engineMode);
    localStorage.setItem('apiKey', state.apiKey);
    localStorage.setItem('apiModel', state.apiModel);
    localStorage.setItem('apiEndpoint', state.apiEndpoint);
    localStorage.setItem('studentName', state.studentName);
    localStorage.setItem('studentMajor', state.studentMajor);

    updateEngineStatus();
    settingsModal.style.display = 'none';
});



// Handle preset prompt click via event delegation on suggestion pills container
const suggestionPillsContainer = document.getElementById('suggestionPillsContainer');
if (suggestionPillsContainer) {
    suggestionPillsContainer.addEventListener('click', (e) => {
        const pill = e.target.closest('.suggestion-pill');
        if (pill) {
            const prompt = pill.getAttribute('data-prompt');
            if (prompt) {
                chatInput.value = prompt;
                handleSendMessage();
                if (window.innerWidth <= 768) {
                    sidebar.classList.remove('active');
                }
            }
        }
    });
}

// Handle preset prompt click via event delegation on quick-helpers chip container
const quickHelpers = document.querySelector('.quick-helpers');
if (quickHelpers) {
    quickHelpers.addEventListener('click', (e) => {
        const chip = e.target.closest('.helper-chip');
        if (chip) {
            const prompt = chip.getAttribute('data-prompt');
            if (prompt) {
                chatInput.value = prompt;
                handleSendMessage();
                if (window.innerWidth <= 768) {
                    sidebar.classList.remove('active');
                }
            }
        }
    });
}

// Dynamic listener for recently asked sidebar items
if (recentlyAskedList) {
    recentlyAskedList.addEventListener('click', (e) => {
        const el = e.target.closest('.preset-item');
        if (el) {
            const prompt = el.getAttribute('data-prompt');
            if (prompt) {
                chatInput.value = prompt;
                handleSendMessage();
                if (window.innerWidth <= 768) {
                    sidebar.classList.remove('active');
                }
            }
        }
    });
}

// Handle sidebar preset click via event delegation
const sidebarPresetsContainer = document.getElementById('sidebarPresetsContainer');
if (sidebarPresetsContainer) {
    sidebarPresetsContainer.addEventListener('click', (e) => {
        const item = e.target.closest('.sidebar-preset-btn');
        if (item) {
            const prompt = item.getAttribute('data-prompt');
            if (prompt) {
                chatInput.value = prompt;
                handleSendMessage();
                if (window.innerWidth <= 768) {
                    sidebar.classList.remove('active');
                }
            }
        }
    });
}

// Autoresize input textarea
chatInput.addEventListener('input', () => {
    chatInput.style.height = 'auto';
    chatInput.style.height = (chatInput.scrollHeight) + 'px';
});

chatInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleSendMessage();
    }
});

sendBtn.addEventListener('click', handleSendMessage);

// Send message logic
function handleSendMessage() {
    const text = chatInput.value.trim();
    if (!text) return;

    // Reset input size & value
    chatInput.value = '';
    chatInput.style.height = 'auto';

    // Hide onboarding welcome
    welcomeScreen.style.display = 'none';

    // Append user message
    appendMessage('user', text);
    state.messages.push({ role: 'user', content: text });
    saveMessagesToStorage();

    // Update recently asked questions
    if (!state.recentlyAsked.includes(text)) {
        state.recentlyAsked.unshift(text);
        if (state.recentlyAsked.length > 6) {
            state.recentlyAsked.pop();
        }
        localStorage.setItem('recentlyAsked', JSON.stringify(state.recentlyAsked));
        updateRecentlyAskedUI();
    }

    // Trigger AI response with loading animation
    const responseId = appendLoadingBubble();

    setTimeout(() => {
        generateResponse(text, responseId);
    }, 50);
}

// Save messages to LocalStorage
function saveMessagesToStorage() {
    localStorage.setItem('chatMessagesList', JSON.stringify(state.messages));
}

// Append Bubble helper
function appendMessage(role, content, shouldScroll = true) {
    const row = document.createElement('div');
    row.className = `message-row ${role}`;

    const avatar = document.createElement('div');
    avatar.className = `avatar ${role}`;
    avatar.innerHTML = role === 'user' ? '<i class="fa-solid fa-user"></i>' : '<img src="logo.png" alt="AI" class="avatar-img">';

    const bubble = document.createElement('div');
    bubble.className = 'message-bubble';

    // Parse formatting if it's from AI
    if (role === 'ai') {
        bubble.innerHTML = parseStructuredAIOutput(content);
    } else {
        bubble.textContent = content;
    }

    row.appendChild(avatar);
    row.appendChild(bubble);
    chatMessages.appendChild(row);

    if (shouldScroll) {
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }
}

// Append loading animation bubble
function appendLoadingBubble() {
    const id = 'loading-' + Date.now();
    const row = document.createElement('div');
    row.className = 'message-row ai';
    row.id = id;

    const avatar = document.createElement('div');
    avatar.className = 'avatar ai';
    avatar.innerHTML = '<img src="logo.png" alt="AI" class="avatar-img">';

    const bubble = document.createElement('div');
    bubble.className = 'message-bubble';
    bubble.innerHTML = `
        <div class="typing-dots">
            <span></span>
            <span></span>
            <span></span>
        </div>
    `;

    row.appendChild(avatar);
    row.appendChild(bubble);
    chatMessages.appendChild(row);
    chatMessages.scrollTop = chatMessages.scrollHeight;

    return id;
}

// Render formatted AI response structure
function parseStructuredAIOutput(text) {
    let html = parseMarkdown(text);

    const sections = ["Summary", "Explanation", "Steps", "Example", "Tips"];
    let openDivsCount = 0;

    sections.forEach(sec => {
        // Match <h3>Summary</h3> or <h2>Summary</h2> or <h1>Summary</h1>
        const regex = new RegExp(`<h3>(${sec})</h3>`, 'gi');
        html = html.replace(regex, (match, secName) => {
            let prefix = "";
            if (openDivsCount > 0) {
                prefix = "</div></div>"; // Close previous content and section divs
                openDivsCount = 0;
            }
            openDivsCount = 2; // We are opening 2 divs
            return `${prefix}<div class="ai-section"><div class="ai-heading ${sec.toLowerCase()}"><i class="fa-solid ${getSectionIcon(sec)}"></i> ${sec}</div><div class="ai-content">`;
        });
    });

    // Close any remaining open divs at the end of the text
    if (openDivsCount > 0) {
        html += "</div></div>";
    }

    return html;
}

function getSectionIcon(section) {
    switch (section) {
        case "Summary": return "fa-compress";
        case "Explanation": return "fa-book-open-reader";
        case "Steps": return "fa-list-ol";
        case "Example": return "fa-code-branch";
        case "Tips": return "fa-lightbulb";
        default: return "fa-circle-question";
    }
}

// Generate Response (Offline simulated OR Online API)
async function generateResponse(prompt, loadingId) {
    const loadingBubble = document.getElementById(loadingId);
    if (!loadingBubble) return;

    let responseText = "";
    const isOnlineMode = state.engineMode !== 'demo';
    const isOllama = state.engineMode === 'ollama';
    const hasApiKey = state.apiKey && state.apiKey.trim() !== "";

    if (!isOnlineMode || (!isOllama && !hasApiKey)) {
        // Offline / Preset matching
        const cleanPrompt = prompt.toLowerCase().trim();
        const matched = offlinePresets[cleanPrompt];

        if (matched) {
            responseText = formatOfflineOutput(matched);
        } else {
            responseText = `### Summary\nI am currently in Offline Demo Mode. I only have pre-programmed detailed responses for specific academic topics.\n\n### Explanation\nTo unlock real-time academic answers on any topic, you can configure your own Google Gemini, OpenAI, Claude, OpenRouter, or local Ollama credentials inside the settings.\n\n### Steps\n1. Click the **Settings** gear icon at the bottom of the left sidebar.\n2. Choose your preferred **AI Interaction Mode / Provider**.\n3. Input your API key (or configuration defaults for local models).\n4. Click **Save Settings** and try any prompt!\n\n### Example\nYou can test my offline capabilities by clicking on the preset prompts in the sidebar, such as **Explain Recursion** or **Math Step-by-Step**.\n\n### Tips\nVerify your API status at the status bar at the bottom. If you want a free API key, Google Gemini API offers free tiers via Google AI Studio.`;
        }
    } else {
        // Connect to the selected API backend
        try {
            responseText = await callUniversalLLMAPI(prompt);
        } catch (error) {
            console.error("API Connection Error:", error);
            const isCorsOrNetworkError = error.message === "Failed to fetch" || error.name === "TypeError";
            
            if (state.engineMode === 'ollama') {
                responseText = `### Summary\nFailed to connect to local Ollama server.\n\n### Explanation\nThis occurs when Ollama is either not running on your computer, the model *${state.apiModel || "llama3"}* is not loaded, or CORS requests are blocked by Ollama's default configuration.\n\n### Steps\n1. **Open a terminal** on your machine.\n2. **Pull the model** to ensure it is downloaded locally:\n   \`\`\`bash\n   ollama pull ${state.apiModel || "llama3"}\n   \`\`\`\n3. **Launch Ollama with CORS origins enabled** (critical for browser chats):\n   - **Windows Powershell**:\n     \`\`\`powershell\n     $env:OLLAMA_ORIGINS="*"\n     ollama serve\n     \`\`\`\n   - **macOS / Linux**:\n     \`\`\`bash\n     OLLAMA_ORIGINS="*" ollama serve\n     \`\`\`\n4. Refresh this webpage and submit your question again!`;
            } else {
                let diagnosticAdvice = "";
                if (isCorsOrNetworkError) {
                    diagnosticAdvice = `
#### ⚠️ Browser CORS / Security Block Detected
Most AI providers (especially **Anthropic Claude** and sometimes **Gemini**) block direct API requests originating directly from browser frontends due to Cross-Origin Resource Sharing (CORS) security policies.

**Recommended Solution:**
Use **OpenRouter** as your provider mode. OpenRouter is a free/paid gateway that supports both Gemini and Claude, is fully CORS-friendly, and allows direct browser connections safely.
1. Sign up/generate a key at [openrouter.ai](https://openrouter.ai/).
2. Select **OpenRouter API** in settings and enter your key.
3. Use model tags like \`google/gemini-2.5-flash\` or \`anthropic/claude-3.5-sonnet\`.
`;
                }

                responseText = `### Summary\nFailed to connect to the ${state.engineMode.toUpperCase()} API.\n\n### Explanation\nThe browser was unable to complete the request to the AI server. \n\n*Error details: ${error.message}*\n\n${diagnosticAdvice}\n\n### Steps\n1. Open your browser Console (Press **F12** or **Ctrl+Shift+I** and click **Console**) to view the exact network error logs.\n2. Double-check that your API key is correct and active.\n3. If using Gemini, verify that your key has permissions for the model \`${state.apiModel || "gemini-1.5-flash"}\`.\n4. If using Claude directly, note that Anthropic requires a server-side backend; use **OpenRouter** mode instead to connect to Claude from a static webpage.`;
            }
        }
    }

    // Replace loading bubble content
    const bubble = loadingBubble.querySelector('.message-bubble');
    bubble.innerHTML = parseStructuredAIOutput(responseText);

    // Update State
    state.messages.push({ role: 'ai', content: responseText });
    saveMessagesToStorage();
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

// Format Offline DB responses to match guidelines markdown format
function formatOfflineOutput(data) {
    let stepsStr = data.steps.map((step, idx) => `${idx + 1}. ${step}`).join("\n");
    return `### Summary\n${data.summary}\n\n### Explanation\n${data.explanation}\n\n### Steps\n${stepsStr}\n\n### Example\n${data.example}\n\n### Tips\n${data.tips}`;
}

let presetResponseData = null;

async function loadPresetResponses() {
    try {
        const response = await fetch('preset_response.json');
        if (response.ok) {
            presetResponseData = await response.json();
            // Merge into offline presets dynamically
            Object.keys(presetResponseData).forEach(key => {
                const entry = presetResponseData[key];
                const lowerQuestion = entry.question.toLowerCase().trim();
                offlinePresets[lowerQuestion] = entry;
                // Also support punctuation variants
                offlinePresets[lowerQuestion + "?"] = entry;
                offlinePresets[lowerQuestion + "."] = entry;
            });
        }
    } catch (err) {
        console.error("Failed to load preset_response.json:", err);
    }
}

// Generate the unified system instructions
function getSystemPrompt() {
    let collegeContext = "";
    if (presetResponseData) {
        collegeContext = `
Here is official College Information and academic helper data you must use to answer campus/study-related questions:
${JSON.stringify(presetResponseData, null, 2)}
`;
    }

    return `You are Dude Support AI, an intelligent, friendly, and professional virtual assistant for students.
Your mission is to provide accurate, supportive, and easy-to-understand assistance for academic, administrative, technical, and career-related questions.
${collegeContext}
You must always structure your response strictly using these sections (written as markdown headings):

### Summary
[A short, concise answer]

### Explanation
[A detailed educational explanation of the concepts]

### Steps
[A numbered list of action items, formulas, or process details]

### Example
[A practical code, formula, or writing example]

### Tips
[Additional helpful advice or best practices]

Personalization context:
${state.studentName ? `- Student Name: ${state.studentName}` : ""}
${state.studentMajor ? `- Department/Major: ${state.studentMajor}` : ""}

Rules:
1. Help the student understand the logic and build confidence.
2. Never write graded assignments or complete assignments directly for students.
3. Be respectful, encouraging, and clear. Use simple terms.
4. If you don't know the answer, say "I don't have verified information about that. Please check your institution's official website or contact the appropriate office."`;
}

// Unified API caller supporting Gemini, OpenAI, Anthropic, OpenRouter, and Ollama
async function callUniversalLLMAPI(userPrompt) {
    const systemPrompt = getSystemPrompt();
    const mode = state.engineMode;
    
    // Dynamically enforce correct default model identifiers if global model doesn't match selected provider
    let model = state.apiModel || getDefaultModelForMode(mode);
    if (mode === 'gemini') {
        if (!model || !model.startsWith('gemini')) {
            model = 'gemini-2.0-flash';
        }
    } else if (mode === 'anthropic' && !model.startsWith('claude')) {
        model = getDefaultModelForMode('anthropic');
    } else if (mode === 'openai' && !model.startsWith('gpt') && !model.startsWith('o1')) {
        model = getDefaultModelForMode('openai');
    } else if (mode === 'openrouter' && !model.includes('/')) {
        model = getDefaultModelForMode('openrouter');
    }

    if (mode === 'gemini') {
        const url = `https://generativelanguage.googleapis.com/v1/models/${model}:generateContent?key=${state.apiKey}`;
        const response = await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                contents: [{
                    role: "user",
                    parts: [
                        { text: `User request: ${userPrompt}` }
                    ]
                }],
                systemInstruction: {
                    parts: [
                        { text: systemPrompt }
                    ]
                },
                generationConfig: { temperature: 0.3, maxOutputTokens: 1500 }
            })
        });
        if (!response.ok) {
            const err = await response.json();
            throw new Error(err.error?.message || `HTTP ${response.status}`);
        }
        const data = await response.json();
        return data.candidates[0].content.parts[0].text;
    }

    if (mode === 'openai' || mode === 'openrouter' || mode === 'ollama') {
        let url = "";
        let headers = { "Content-Type": "application/json" };

        if (mode === 'openai') {
            url = state.apiEndpoint || "https://api.openai.com/v1/chat/completions";
            headers["Authorization"] = `Bearer ${state.apiKey}`;
        } else if (mode === 'openrouter') {
            url = state.apiEndpoint || "https://openrouter.ai/api/v1/chat/completions";
            headers["Authorization"] = `Bearer ${state.apiKey}`;
            headers["HTTP-Referer"] = window.location.origin;
            headers["X-Title"] = "Dude Support AI";
        } else if (mode === 'ollama') {
            url = state.apiEndpoint || "http://localhost:11434/api/chat";
        }

        const body = {
            model: model,
            messages: [
                { role: "system", content: systemPrompt },
                { role: "user", content: userPrompt }
            ],
            temperature: 0.3
        };

        // Ollama native API might use stream: false
        if (mode === 'ollama') {
            body.stream = false;
        }

        const response = await fetch(url, {
            method: "POST",
            headers: headers,
            body: JSON.stringify(body)
        });

        if (!response.ok) {
            const errText = await response.text();
            throw new Error(errText || `HTTP ${response.status}`);
        }

        const data = await response.json();
        // Ollama returns { message: { content } } while OpenAI/OpenRouter return { choices: [{ message: { content } }] }
        if (mode === 'ollama' && data.message) {
            return data.message.content;
        }
        return data.choices[0].message.content;
    }

    if (mode === 'anthropic') {
        const url = state.apiEndpoint || "https://api.anthropic.com/v1/messages";
        const response = await fetch(url, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "x-api-key": state.apiKey,
                "anthropic-version": "2023-06-01",
                "anthropic-dangerous-direct-browser-access": "true"
            },
            body: JSON.stringify({
                model: model,
                system: systemPrompt,
                messages: [
                    { role: "user", content: userPrompt }
                ],
                max_tokens: 1500,
                temperature: 0.3
            })
        });

        if (!response.ok) {
            const errText = await response.text();
            throw new Error(errText || `HTTP ${response.status}`);
        }

        const data = await response.json();
        return data.content[0].text;
    }

    throw new Error("Unsupported model provider engine");
}

function getDefaultModelForMode(mode) {
    if (mode === 'gemini') return 'gemini-2.0-flash';
    if (mode === 'openai') return 'gpt-4o-mini';
    if (mode === 'anthropic') return 'claude-3-5-haiku-20241022';
    if (mode === 'openrouter') return 'google/gemini-2.5-flash';
    if (mode === 'ollama') return 'llama3';
    return '';
}

// Render Recently Asked list in sidebar
function updateRecentlyAskedUI() {
    if (!recentlyAskedList) return;

    if (state.recentlyAsked.length === 0) {
        recentlyAskedList.innerHTML = `
            <li style="padding: 10px 12px; font-size: 13px; color: var(--text-muted); list-style: none;">No recent questions</li>
        `;
        return;
    }

    recentlyAskedList.innerHTML = state.recentlyAsked.map(prompt => {
        const displayPrompt = prompt.length > 25 ? prompt.substring(0, 22) + '...' : prompt;
        return `
            <li class="preset-item" data-prompt="${prompt.replace(/"/g, '&quot;')}">
                <i class="fa-regular fa-comment text-indigo"></i>
                <span>${displayPrompt}</span>
            </li>
        `;
    }).join('');
}

// Start app
document.addEventListener('DOMContentLoaded', () => {
    loadPresetResponses().then(initApp);
});
