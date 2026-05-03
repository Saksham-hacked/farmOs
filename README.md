# FarmEnergyOS 🌾⚡

FarmEnergyOS is an AI-powered smart farm energy management dashboard built for Indian farmers. It gives you real-time visibility into your pump operations, transformer load, soil conditions, and electricity costs — then uses Google Gemini AI to help you make smarter decisions about when to irrigate, which pumps to run, and how to avoid expensive peak-tariff electricity hours. Whether you manage a small holding or a large multi-zone farm, FarmEnergyOS puts an intelligent energy advisor right on your screen.

---

## Features

- 📊 **Live Sensor Dashboard** — Grid voltage, soil moisture, temperature, humidity, transformer load, and daily cost savings refresh every 5 seconds
- 🔧 **Pump Status Monitor** — Real-time load bars and status (Running / Standby / Delayed) for all 4 pumps across Wheat, Potato, Cotton, and Sugarcane zones
- ⚡ **AI Transformer Load Balancer** — Drag a slider to simulate transformer load; Gemini AI instantly recommends which pumps to delay or stop
- 🧠 **AI Chat Assistant** — Ask anything in plain language: "Should I irrigate now?", "What's the cheapest pump window today?"
- 📅 **24-Hour AI Irrigation Scheduler** — One click generates a full-day pump schedule that avoids peak tariff hours (6–10 AM and 6–10 PM) and respects transformer capacity
- 🎨 **Dark industrial UI** — Designed for use in bright farm environments, with color-coded alerts (green / amber / red)

---

## Tech Stack

| Layer      | Technology                     |
|------------|-------------------------------|
| Backend    | Python 3, Flask, Flask-CORS   |
| AI         | Google Gemini API (gemini-1.5-flash) |
| Frontend   | HTML5, CSS3, Vanilla JavaScript |
| Config     | python-dotenv                 |

---

## Prerequisites

- Python 3.9 or higher
- A Google account to get a free Gemini API key
- An internet connection
- A terminal / command prompt

---

## Setup Guide

### Step 1: Get your free Gemini API key
- Go to https://aistudio.google.com/app/apikey in your browser
- Sign in with your Google account
- Click "Create API Key"
- Copy the key — it looks like a long string of letters and numbers

### Step 2: Download or clone this project
- If you have git installed, open your terminal and run:
  ```
  git clone <repo-url>
  ```
- If you do not have git, download the ZIP from GitHub and unzip it
- Open your terminal and navigate into the project folder:
  ```
  cd FarmEnergyOS
  ```

### Step 3: Create a virtual environment
- On Windows, run:
  ```
  python -m venv venv
  ```
- On Mac/Linux, run:
  ```
  python3 -m venv venv
  ```
- What this does: it creates an isolated Python environment so the packages only install for this project

### Step 4: Activate the virtual environment
- On Windows, run:
  ```
  venv\Scripts\activate
  ```
- On Mac/Linux, run:
  ```
  source venv/bin/activate
  ```
- You will know it worked when you see `(venv)` at the start of your terminal prompt

### Step 5: Install required packages
- Run:
  ```
  pip install -r backend/requirements.txt
  ```
- Wait for it to finish — this installs Flask, Gemini SDK, and other tools

### Step 6: Add your API key
- Open the file called `.env` in the project root folder using any text editor (Notepad, VS Code, etc.)
- Replace the blank value with your key so the line looks like:
  ```
  GEMINI_API_KEY=AIzaSyABCDEF1234567890
  ```
  (use your actual key)
- Save the file

### Step 7: Start the backend server
- Make sure you are still in the project root folder
- Run:
  ```
  python backend/app.py
  ```
- You should see: `Running on http://127.0.0.1:5000`
- Do not close this terminal window

### Step 8: Open the frontend
- Open a file explorer and go into the `frontend` folder
- Double-click `index.html` to open it in your browser
- Or open your browser and go to:
  ```
  file:///path/to/FarmEnergyOS/frontend/index.html
  ```

### Step 9: Use the app
- You should see the live dashboard with ticking numbers
- Type a question in the chat box and press Send
- Click "Generate Today's AI Schedule" to see the AI irrigation plan
- Drag the transformer load slider above 85% to see the AI protect the grid

---

## Common Errors

| Error | Fix |
|-------|-----|
| `ModuleNotFoundError` | Packages are not installed — run `pip install -r backend/requirements.txt` again |
| `GEMINI_API_KEY not set` | The `.env` file is missing the key — go back to Step 6 |
| CORS error in browser | The Flask server is not running — go back to Step 7 |
| Page loads but numbers do not update | Refresh the page and make sure the terminal from Step 7 is still open |

---

## How It Works

| Component | Description |
|-----------|-------------|
| `backend/simulator.py` | Maintains a live state object with base sensor values that drift slightly on every call, simulating real IoT sensor noise |
| `backend/gemini_client.py` | Thin wrapper around the `google-generativeai` SDK; initializes the Gemini model and exposes a single `ask_gemini(prompt)` function |
| `backend/app.py` | Flask server exposing 4 REST endpoints; each endpoint builds a context-rich prompt, calls Gemini, parses the response, and returns clean JSON |
| `frontend/index.html` | Single-page dashboard structure with semantic sections for stats, pumps, transformer, chat, and schedule |
| `frontend/style.css` | Dark industrial theme using CSS custom properties; all color changes and bar transitions animate smoothly |
| `frontend/app.js` | Handles all API polling, DOM updates, chat message rendering, schedule grid drawing, and tooltip interactions — zero dependencies |

---

## License

MIT
