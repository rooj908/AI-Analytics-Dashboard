# 📊 AI Analytics Dashboard

An AI-powered full-stack analytics dashboard that transforms raw CSV and Excel datasets into interactive visualizations, automated data profiling, AI-generated insights, anomaly detection, and natural language conversations with your data.

---

## 🚀 Features

- 📂 Upload CSV and Excel datasets
- 📈 Automatic data profiling
  - Rows & columns count
  - Missing value analysis
  - Data type detection
  - Summary statistics
- 📊 Interactive charts and visualizations
- 🤖 AI-generated business insights using Groq (Llama 3.3 70B)
- ⚠️ Anomaly detection using Z-Score
- 💬 Chat with your data using natural language
- ⚡ Fast and responsive user interface

---

## 🛠 Tech Stack

### Frontend
- Next.js 15
- React
- Tailwind CSS
- Recharts

### Backend
- FastAPI
- Python
- Pandas
- NumPy

### AI
- Groq API
- Llama 3.3 70B

---

## 📂 Project Structure

```
AI-Analytics-Dashboard/
│
├── frontend/
│   ├── app/
│   ├── components/
│   ├── public/
│   └── package.json
│
├── backend/
│   ├── main.py
│   ├── requirements.txt
│   ├── utils.py
│   └── .env.example
│
└── README.md
```

---

## ⚙️ Installation

### Clone Repository

```bash
git clone https://github.com/rooj908/AI-Analytics-Dashboard.git
cd AI-Analytics-Dashboard
```

---

## Backend Setup

```bash
cd backend

python -m venv venv

venv\Scripts\activate

pip install -r requirements.txt
```

Create a `.env` file and add:

```env
GROQ_API_KEY=your_groq_api_key
```

Run the backend:

```bash
python main.py
```

Backend URL

```
http://localhost:8000
```

---

## Frontend Setup

```bash
cd frontend

npm install

npm run dev
```

Frontend URL

```
http://localhost:3000
```

---

## 📊 Dashboard Capabilities

✔ Upload CSV or Excel files

✔ Automatic dataset profiling

✔ Interactive visualizations

✔ AI-generated business summaries

✔ Statistical anomaly detection

✔ Natural language data exploration

---

## 🔌 API Endpoints

| Method | Endpoint | Description |
|---------|----------|-------------|
| POST | `/upload` | Upload dataset |
| GET | `/chart-data/{column}` | Generate chart data |
| GET | `/anomalies` | Detect outliers |
| POST | `/insights` | Generate AI insights |
| POST | `/chat` | Chat with uploaded dataset |

---

## 🌟 Future Improvements

- Multi-user support
- Session management
- Redis caching
- Database integration
- Authentication
- Export reports (PDF/Excel)
- Advanced machine learning analytics

---

## 💼 Portfolio Summary

This project demonstrates how modern AI can simplify data analysis by combining automated profiling, interactive visualizations, anomaly detection, and conversational analytics into a single dashboard. Users can upload their own datasets and receive actionable insights within seconds.

---

## 👩‍💻 Author

**Urooj Fatima**

AI & Data Science Developer

GitHub: https://github.com/rooj908

---

## ⭐ Support

If you found this project helpful, consider giving it a ⭐ on GitHub.