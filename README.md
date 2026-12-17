# TITANS – Universal AI Crop Disease Detection & Smart Agriculture Assistant

**Tagline:** *One Intelligence. Every Crop. Smarter Farming.*

TITANS is a full-stack smart agriculture web application built with **React + Vite + Tailwind CSS + Framer Motion + Recharts** on the frontend, **Python Flask REST API** on the backend, **MySQL** for persistent relational storage, and **Grok / Vision AI integration** for real crop image disease diagnosis and general-purpose intelligent chat.

---

## Project Structure

```text
TITANS/
├── frontend/
│   ├── src/
│   │   ├── assets/          # Generated agriculture visuals & branding assets
│   │   ├── components/      # Reusable UI cards, charts, skeletons, upload dropzone
│   │   ├── layouts/         # Protected dashboard shell & responsive navigation
│   │   ├── pages/           # All 13 application pages
│   │   ├── services/        # Axios/Fetch API client & auth context
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── backend/
│   ├── models/              # Database connection & query helpers
│   ├── routes/              # Auth, detection, chat, assistant, dashboard, knowledge, profile
│   ├── services/            # Grok / Vision AI client & image preprocessing
│   ├── utils/               # JWT auth decorators, validators, error handlers
│   ├── app.py               # Flask entrypoint
│   ├── requirements.txt
│   └── .env.example
├── database/
│   └── schema.sql           # titans_agriculture MySQL schema + seed knowledge
├── .gitignore
└── README.md
```

---

## Quick Setup

### 1. MySQL Database
1. Ensure MySQL Server (5.7+ or 8.0+) is running on `localhost:3306`.
2. Import the schema:
   ```powershell
   mysql -u root -p < database\schema.sql
   ```

### 2. Backend (Flask)
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
# Edit backend\.env with your MySQL password and valid AI API key
python app.py
```

### 3. Frontend (React + Vite)
```powershell
cd frontend
npm.cmd install
npm.cmd run dev
```

Open `http://localhost:5173` in your browser.
"# Crop-detection" 
