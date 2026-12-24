<div align="center">

<br/>

# 🎯 CandiiQ AI
### *AI-Powered Smart Interview Platform*

<br/>

[![Live Demo](https://img.shields.io/badge/🌐%20Live%20Demo-Visit%20CandiiQ%20AI-6366f1?style=for-the-badge&logoColor=white)]( https://intellix-ai-aditya.onrender.com)
[![License](https://img.shields.io/badge/License-MIT-22c55e?style=for-the-badge)](LICENSE)
[![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://reactjs.org)
[![Node.js](https://img.shields.io/badge/Node.js-Express-339933?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org)
[![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?style=for-the-badge&logo=mongodb&logoColor=white)](https://mongodb.com)
[![PRs Welcome](https://img.shields.io/badge/PRs-Welcome-ff6b6b?style=for-the-badge)](CONTRIBUTING.md)

<br/>

> **CandiiQ AI** is a next-generation, AI-powered mock interview platform that transforms the way professionals prepare for career-defining moments. Upload your resume, let the AI dissect your profile, and step into a fully dynamic, voice-interactive interview experience — complete with real-time feedback, personalized reports, and a clear roadmap to your dream job.

<br/>

---

</div>

## 📸 Preview

<div align="center">

| 🏠 Dashboard | 🎙️ Live Interview | 📊 Performance Report |
|:---:|:---:|:---:|
| *AI-driven home hub* | *Voice-interactive session* | *Detailed analytics* |

</div>

---

## ✨ Why CandiiQ AI?

Most mock interview tools give you a generic question bank. **CandiiQ AI gives you a personalized AI interviewer** that actually reads your resume, understands your background, and challenges you at precisely the right level.

```
📄 Upload Resume  →  🤖 AI Analyzes Profile  →  🎙️ Dynamic Interview  →  📊 Deep Feedback  →  🚀 Get Hired
```

---

## 🚀 Core Features

<table>
<tr>
<td width="50%">

### 🧠 AI Resume Analysis
Upload a PDF or DOCX and our AI instantly extracts:
- 🎯 **Role & Seniority Level**
- 💡 **Top Technical Skills**
- 🏗️ **Key Projects & Achievements**
- 📈 **Experience Mapping**

</td>
<td width="50%">

### 🎯 Dynamic Question Generation
No two interviews are the same:
- 10 hyper-personalized questions
- **Progressive difficulty**: Easy → Medium → Hard
- Powered by **OpenRouter LLMs**
- Context-aware follow-ups

</td>
</tr>
<tr>
<td width="50%">

### 🎙️ Voice-Interactive Sessions
A truly immersive experience:
- **Real-time Speech-to-Text** (System & Bluetooth mic)
- **Text-to-Speech** AI feedback delivery
- Natural conversational flow
- Zero typing required

</td>
<td width="50%">

### ⚡ Instant AI Feedback
Get smarter after every answer:
- Actionable, specific feedback
- Ideal answer benchmarking
- Tone & confidence analysis
- Timestamped session logs

</td>
</tr>
<tr>
<td width="50%">

### 📊 Comprehensive Performance Reports
Know exactly where you stand:
- Strengths & improvement areas
- Per-question breakdown
- Overall performance score
- Downloadable PDF reports

</td>
<td width="50%">

### 💳 Credit-Based Economy
Fair, transparent pricing:
- **Razorpay** payment integration
- Auto credit deduction per session
- Purchase credits seamlessly
- Full transaction history

</td>
</tr>
</table>

---

## 💻 Tech Stack

### Frontend
| Technology | Purpose |
|---|---|
| ⚡ **React.js + Vite** | Fast, modern SPA framework |
| 🎨 **TailwindCSS** | Utility-first styling |
| 🎭 **Framer Motion** | Smooth, professional animations |
| 🗃️ **Redux Toolkit** | Predictable state management |
| 🔗 **React Router DOM** | Client-side navigation |
| 🎯 **React Icons** | Lucide & Bootstrap icon sets |

### Backend
| Technology | Purpose |
|---|---|
| 🟢 **Node.js + Express.js** | High-performance REST API |
| 🍃 **MongoDB + Mongoose** | Flexible NoSQL data layer |
| 🤖 **OpenRouter API** | LLM integration for AI features |
| 💰 **Razorpay** | Secure payment gateway |
| 🔐 **JWT + Cookie-Parser** | Stateless, secure authentication |
| 📁 **Multer** | Resume file handling & uploads |

---

## 🏗️ Project Architecture

```
CandiiQ-AI/
├── 📁 client/                    # ⚛️  React Frontend (Vite)
│   ├── src/
│   │   ├── 🧩 components/        # Reusable UI (Navbar, Footer, Steps)
│   │   ├── 📄 pages/             # Route-level views
│   │   ├── 🗃️  store/            # Redux Toolkit slices & store
│   │   ├── 🔗 hooks/             # Custom React hooks
│   │   ├── 🌐 services/          # API call abstractions
│   │   └── 🎨 assets/            # Static files & images
│   ├── index.html
│   └── vite.config.js
│
├── 📁 server/                    # 🟢 Node.js + Express Backend
│   ├── 🔌 routes/                # API route definitions
│   ├── 🎮 controllers/           # Business logic handlers
│   ├── 🗄️  models/               # Mongoose schemas
│   ├── 🛡️  middleware/           # Auth, error handling, file upload
│   ├── 🤖 services/              # OpenRouter & Razorpay integrations
│   ├── ⚙️  config/               # DB connection, env config
│   └── server.js                 # Entry point
│
├── .env.example                  # Environment variable template
├── README.md
└── package.json
```

---

## ⚙️ Getting Started

### Prerequisites

Make sure you have these installed:

```bash
node  >= 18.0.0
npm   >= 9.0.0
# MongoDB instance (local or Atlas)
```

### 🔧 Installation

**1. Clone the repository**
```bash
git clone https://github.com/your-username/candiiq-ai.git
cd candiiq-ai
```

**2. Setup the Backend**
```bash
cd server
npm install
cp .env.example .env   # Fill in your credentials
npm run dev
```

**3. Setup the Frontend**
```bash
cd client
npm install
npm run dev
```

**4. Open in browser**
```
Frontend → http://localhost:5173
Backend  → http://localhost:8000
```

---

## 🔐 Environment Variables

Create a `.env` file in the `/server` directory:

```env
# ── Application ────────────────────────────────
PORT=8000
NODE_ENV=development

# ── Database ────────────────────────────────────
MONGODB_URI=mongodb+srv://<user>:<pass>@cluster.mongodb.net/candiiq

# ── Authentication ───────────────────────────────
JWT_SECRET=your_super_secret_jwt_key
JWT_EXPIRES_IN=7d

# ── AI Engine ────────────────────────────────────
OPENROUTER_API_KEY=your_openrouter_api_key
OPENROUTER_MODEL=openai/gpt-4o

# ── Payment Gateway ──────────────────────────────
RAZORPAY_KEY_ID=your_razorpay_key_id
RAZORPAY_KEY_SECRET=your_razorpay_key_secret

# ── File Upload ──────────────────────────────────
MAX_FILE_SIZE=5mb
UPLOAD_DIR=./uploads
```

---

## 🔌 API Endpoints

<details>
<summary><b>🔐 Authentication</b></summary>

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/auth/register` | Register new user |
| `POST` | `/api/auth/login` | Login & get JWT cookie |
| `POST` | `/api/auth/logout` | Clear session |
| `GET`  | `/api/auth/me` | Get current user profile |

</details>

<details>
<summary><b>🤖 Interview Engine</b></summary>

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/interview/analyze` | Upload resume & analyze |
| `POST` | `/api/interview/generate` | Generate tailored questions |
| `POST` | `/api/interview/feedback` | Submit answer & get feedback |
| `GET`  | `/api/interview/report/:id` | Fetch full session report |

</details>

<details>
<summary><b>💳 Credits & Payments</b></summary>

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET`  | `/api/credits/balance` | Get credit balance |
| `POST` | `/api/payments/order` | Create Razorpay order |
| `POST` | `/api/payments/verify` | Verify & credit account |

</details>

---

## 🛣️ Roadmap

- [x] 🎙️ Voice-interactive interview sessions
- [x] 🤖 Resume-based question generation
- [x] 💳 Razorpay credit integration
- [x] 📊 Detailed performance reporting
- [ ] 🌍 Multi-language support
- [ ] 📱 Mobile app (React Native)
- [ ] 👥 Peer mock interview mode
- [ ] 🧑‍💼 Company-specific interview tracks
- [ ] 📹 Video session recording & playback
- [ ] 🏆 Leaderboard & community benchmarking



## 👨‍💻 Author

<div align="center">

**Built with ❤️ by the Aditya Sharma**

[![GitHub](https://img.shields.io/badge/GitHub-Follow-181717?style=for-the-badge&logo=github)](https://github.com/Aditya-Sharma-Aiml/Intellix)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-Connect-0A66C2?style=for-the-badge&logo=linkedin)](https://www.linkedin.com/in/aditya-sharma-aiml/)

</div>

---

<div align="center">

### ⭐ Star this repo if CandiiQ AI helped you land that job!

*"The secret of getting ahead is getting started."* — Mark Twain

<br/>

[![Live Demo](https://img.shields.io/badge/🚀%20Try%20CandiiQ%20AI%20Now-6366f1?style=for-the-badge&logoColor=white)]( https://intellix-ai-aditya.onrender.com)

</div>
