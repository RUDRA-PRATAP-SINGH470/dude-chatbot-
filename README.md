# 🎓 Dude Support AI - Academic Companion Chatbot

<div align="center">
  <img src="logo.png" alt="Dude Support AI Logo" width="120px" style="border-radius: 24px; box-shadow: 0 8px 30px rgba(0,0,0,0.15);" />
  
  <h3>Your Premium Academic & Career Prep Assistant</h3>

  <p align="center">
    <img src="https://img.shields.io/badge/Status-Active-brightgreen?style=for-the-badge&logo=github" alt="Status" />
    <img src="https://img.shields.io/badge/Frontend-HTML5%20%7C%20CSS3%20%7C%20JS-blue?style=for-the-badge&logo=javascript" alt="Frontend" />
    <img src="https://img.shields.io/badge/AI_Engine-Ollama%20%7C%20Custom_API-orange?style=for-the-badge&logo=openai" alt="AI Engine" />
  </p>
</div>

---

## 🌟 Introduction

**Dude Support AI** is a premium, highly responsive academic companion chatbot interface built for students. It assists with breaking down complex math problems, building study plans, formatting resumes, mock interview prep, locating campus resources, and more. 

Designed with modern glassmorphic aesthetics, smooth micro-animations, and a double-engine mode, Dude Support AI provides a seamless conversational experience for students on any device.

---

## ⚡ Features

### 🧠 Dual-Engine Intelligence
* **Offline Demo Mode:** Zero configuration needed. Instantly responds to typical questions using a local structured database (`preset_response.json`) showing step-by-step solutions, explanations, tips, and live examples.
* **API Mode:** Connects to local LLMs (like Ollama running `llama3` or `deepseek-r1`) or custom cloud endpoints, delivering dynamic, personalized student support.

### 📚 Specialized Student Categories
* 🧮 **Study & Academics:** Step-by-step math solver, custom CS weekly planner, active recall guides, and daily revision schedules.
* 💼 **Career & Interview Prep:** Junior web developer resume checklists, SWE mock interview preparation.
* 🏫 **College & Campus:** General guidelines and resources (e.g., Central Library locations, student support desks).

### 🎨 Premium UI & Interactive UX
* **Dynamic Themes:** Smooth transition between dark mode and light mode.
* **Responsive Sidebar:** Collapsible panel showing recently asked questions and external resources.
* **Student Personalization:** Saves student Name and Major in local storage settings to automatically contextualize API mode replies.
* **Interactive Suggestion Pills:** Grouped quick-access buttons to fire predefined prompts instantly.
* **Utility Actions:** Copy-to-clipboard buttons for markdown code blocks and equations.
* **Typography & Styling:** Beautiful fonts (*Inter* and *Outfit*) with polished glassmorphism effects, variables-based styling, and state indicators.

---

## 📁 Repository Structure

```text
chatbot/
├── index.html            # Main markup, layouts, settings & info modals
├── style.css             # Premium CSS styles (variables, animations, glassmorphism, themes)
├── app.js                # Core chatbot state, UI rendering, markdown parsing & API integration
├── preset_response.json  # Predefined Q&A local database for Offline Demo Mode
├── logo.png              # Logo asset for branding
└── README.md             # Documentation (this file)
```

---

## 🚀 Getting Started

### 1. Prerequisites
Since this is a client-side web application, you only need a modern web browser.

### 2. Launching Locally
Open [index.html](file:///c:/Users/RUDRA%20PRATAP%20SINGH/OneDrive/Desktop/chatbot/index.html) directly in your browser, or run a lightweight local development server:

**Using Python:**
```bash
python -m http.server 8000
```

**Using Node.js (npx):**
```bash
npx serve .
```

Access the app at `http://localhost:8000` or `http://localhost:3000`.

---

## ⚙️ Configuration & API Integration

Click the **Settings** gear icon in the bottom-left of the sidebar to customize the chatbot's engine:

### Mode 1: Offline Demo Mode
1. Set **Engine Mode** to `Demo Mode`.
2. Save Settings. You can click on any category pill or type preset questions to test the app.

### Mode 2: Custom LLM API (Ollama Example)
1. Set **Engine Mode** to `API Endpoint`.
2. **Endpoint:** Enter your LLM's endpoint (e.g., `http://localhost:11434/api/chat` for Ollama).
3. **Model:** Provide the model tag (e.g., `llama3` or `mistral`).
4. **Student Details:** Enter your Name and Major so the chatbot can personalize its prompts.
5. Click **Save Settings**.

> [!IMPORTANT]
> **Enabling CORS for local Ollama:**
> By default, web browsers block Cross-Origin Resource Sharing (CORS) requests to local servers. Before running Ollama with the browser client, launch Ollama with CORS allowed:
> * **Windows (Command Prompt):**
>   ```cmd
>   set OLLAMA_ORIGINS="*"
>   ollama serve
>   ```
> * **macOS / Linux (Terminal):**
>   ```bash
>   OLLAMA_ORIGINS="*" ollama serve
>   ```

---

## 📝 Customizing Preset Responses

You can edit or expand the predefined responses by editing [preset_response.json](file:///c:/Users/RUDRA%20PRATAP%20SINGH/OneDrive/Desktop/chatbot/preset_response.json). Add entries using this format:

```json
"your_custom_key": {
  "question": "The exact user question",
  "buttonText": "Button Display Title",
  "category": "Group Name (e.g., Study & Academics)",
  "summary": "Brief summary answer",
  "explanation": "Core theoretical context",
  "steps": [
    "Step 1 details",
    "Step 2 details"
  ],
  "example": "An example application of the concept",
  "tips": "Pro tips for learning"
}
```

The application automatically parses, groups, and maps these keys into suggestion pills and sidebar resource items on load!

---

## 🛡️ License

This project is open-source and available under the [MIT License](LICENSE).
