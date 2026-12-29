# SignBridge — Breaking Barriers Through Communication

An AI-powered **Indian Sign Language (ISL)** translation platform built with **React + TypeScript**, **Tailwind CSS**, **Framer Motion**, **FastAPI**, **SQLAlchemy (SQLite)**, **OpenCV**, **MediaPipe**, and the **Web Speech API**.

> **Honesty & Accuracy Commitment:** SignBridge never generates random or fabricated AI predictions. When no trained `.keras` / `.joblib` model is present, live webcam recognition transparently runs the documented **Geometric Landmark Classifier**. When the webcam or backend vision stack is unavailable, users may explicitly enable **Demo Mode**, which displays a prominent simulated-output banner.

---

## Key Features

- **Landing Page** — Modern SaaS design featuring the animated ISL landmark bridge illustration, `"Every Gesture Has a Voice."` headline, How It Works pipeline, Features grid, and Accessibility highlights.
- **Authentication** — Secure registration, login, forgot/reset password flow, bcrypt password hashing, JWT sessions, validation, and password visibility toggles.
- **Dashboard** — Personalized welcome, KPI summary, 7-day activity chart, quick-launch cards, recent activity, frequently used signs, and preferred language switcher.
- **Live Sign Language Translator** — Real-time webcam preview with 21-point hand landmark skeleton overlay, OpenCV + MediaPipe frame processing, confidence & stability meters, sentence builder, text-to-speech playback, history saving, and a **Collect Sample** dataset tool.
- **Text to Sign Language** — Phrase-aware conversion from text to verified ISL instructional diagrams, sequence playback controls (play/pause/step/pace), and explicit amber warnings for unsupported vocabulary.
- **Voice to Text** — Browser-based Web Speech API live transcription with interim results, editable output, TTS playback, and one-click conversion to ISL signs.
- **ISL Sign Dictionary** — Searchable reference with category filtering (Greetings, Everyday, Emergency, Phrases, Numbers, Alphabet), handshape/location/movement/non-manual signal notes, usage examples, and links to ISLRTC.
- **Translation History** — Search, type filtering, detail view modal, speech playback, delete single record, and clear all history with confirmation.
- **Profile & Settings** — Profile updates, preferred language, speech rate/pitch & auto-speak, accessibility toggles (larger text, high contrast, reduce motion), theme selection (Light / Dark / System), and AI pipeline diagnostics.

---

## Project Structure

```text
sign_bridge/
├── backend/
│   ├── ai/                  # OpenCV + MediaPipe detector, normalizer, classifier, trainer
│   ├── routers/             # auth, dashboard, translate, dictionary, history API routes
│   ├── tests/               # pytest suite for API & AI pipeline
│   ├── config.py            # Environment-based configuration (.env)
│   ├── database.py          # SQLAlchemy SQLite engine & session
│   ├── models.py            # ORM models (Users, History, Dictionary, Samples, ResetTokens)
│   ├── schemas.py           # Pydantic v2 validation schemas
│   ├── security.py          # bcrypt hashing & JWT helpers
│   ├── seed.py              # Verified ISLRTC-aligned starter dictionary
│   ├── main.py              # FastAPI entrypoint
│   └── requirements.txt
└── frontend/
    ├── src/
    │   ├── components/      # Brand logo, UI primitives, AppShell, LandmarkCanvas, SignIllustration
    │   ├── context/         # Auth, Preferences, Toast providers
    │   ├── lib/             # API client & Web Speech utilities
    │   ├── pages/           # Landing, Auth, Dashboard, Live, TextToSign, VoiceToText, Dictionary, History, Settings
    │   └── types/           # TypeScript interfaces
    └── package.json
```

---

## Running Locally

### 1. Backend (FastAPI)

```powershell
cd backend
cp .env.example .env
.\.venv\Scripts\activate
python -m pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

API docs will be available at `http://127.0.0.1:8000/docs`.

### 2. Frontend (React + Vite)

```powershell
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api` requests automatically to `http://127.0.0.1:8000`.

---

## Expanding the Real AI Model

1. Open **Live Translator** and start your webcam.
2. Click **Collect Sample**, enter a gesture class label (e.g., `NAMASTE`, `WATER`, `THANK_YOU`), and capture 15–30 real hand-landmark samples from varied angles.
3. Train your custom model from `backend/`:

```powershell
python -m ai.train_model
```

This exports `ai/models/isl_classifier.joblib` (and `isl_classifier.keras` when TensorFlow is installed) plus `labels.json`. Restart the API and SignBridge will automatically switch to **Trained ML Model** mode.

---

## Running Tests

```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest -v
```

```powershell
cd frontend
npm run build
```

---

## References & Attribution

- Indian Sign Language descriptions align with public educational resources from the **Indian Sign Language Research and Training Centre (ISLRTC)** — https://islrtc.nic.in/.
- Because ISL includes regional variations and essential non-manual facial grammar, always confirm signs with Deaf ISL educators.
