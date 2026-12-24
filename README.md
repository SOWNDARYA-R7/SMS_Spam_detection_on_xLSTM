# SMS Spam Detection Using xLSTM

An end-to-end SMS spam detection system powered by a trained **Extended Long Short-Term Memory (xLSTM)** deep learning model, served via a **FastAPI** backend and a **React** web dashboard.

<p align="center">
  <img src="https://img.shields.io/badge/Python-3.12-blue?logo=python" />
  <img src="https://img.shields.io/badge/PyTorch-Deep%20Learning-red?logo=pytorch" />
  <img src="https://img.shields.io/badge/Model-xLSTM-purple" />
  <img src="https://img.shields.io/badge/FastAPI-Backend-009688?logo=fastapi" />
  <img src="https://img.shields.io/badge/React-19-61DAFB?logo=react" />
  <img src="https://img.shields.io/badge/Vite-PWA-646CFF?logo=vite" />
</p>

**Live Frontend:** [sms-spam-detection-on-x-lstm-five.vercel.app](https://sms-spam-detection-on-x-lstm-five.vercel.app)

---

## Features

### Web Dashboard (`xLSTM Sentinel`)
- **Live Inspector:** Classify a single SMS as **Spam** or **Ham** with confidence score, probability split, quick signal hints (spam keywords, URLs, shortcodes, caps ratio), copyable report, and built-in sample messages.
- **Batch Scanner:** Scan multiple SMS messages at once (one per line), view summary stats (Total, Spam, Ham, Spam Rate), filter/search results, and export properly escaped UTF-8 CSV files.
- **History:** Persistent session scan history (`localStorage`) with filtering, search, one-click re-inspection in Live Inspector, and full CSV export.
- **Responsive & Themeable:** Works on desktop and mobile with dark/light mode toggle, API latency display, and PWA support.

### ML & NLP Pipeline
- Stratified 80:20 train-test split (`random_state=42`) with training-only vocabulary construction.
- Hybrid xLSTM classifier (`3 × mLSTM` + `1 × sLSTM` blocks).
- Model training, evaluation, CLI prediction, and baseline comparison against LSTM, Bi-LSTM, GRU, TF-IDF + SVM, and XGBoost.
- Confusion matrix and training curve plots exported to `results/`.

---

## Tech Stack

| Layer | Technologies |
|---|---|
| Deep Learning & ML | PyTorch, xLSTM, Scikit-learn, XGBoost |
| Data Processing | Pandas, NumPy, Matplotlib |
| Backend API | FastAPI, Uvicorn, Pydantic |
| Frontend | React 19, Vite 8, vite-plugin-pwa |

---

## Project Structure

```text
SMS_Spam_xLSTM_Complete_Project/
├── dataset/
│   └── spam.csv
├── processed/
│   ├── cleaned_sms.csv
│   └── train_test_split.csv
├── saved_model/
│   ├── xlstm_model.pth
│   └── vocab.pkl
├── results/
│   ├── comparison_run/
│   │   ├── model_metrics.csv
│   │   └── all_confusion_matrices.png
│   ├── xlstm_metrics.csv
│   ├── xlstm_confusion_matrix.png
│   ├── xlstm_training_accuracy.png
│   └── xlstm_training_loss.png
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   │   ├── AuditHistory.jsx
│   │   │   ├── BatchScanner.jsx
│   │   │   ├── Header.jsx
│   │   │   ├── Icons.jsx
│   │   │   └── LiveInspector.jsx
│   │   ├── App.css
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── api.py                  # FastAPI inference server
├── model.py                # Hybrid xLSTM classifier definition
├── text_utils.py           # Shared text cleaning & MAX_LEN
├── process.py              # Dataset cleaning & stratified split
├── dataset.py              # Vocabulary & PyTorch Dataset
├── train.py                # xLSTM training script
├── test.py                 # Model evaluation script
├── predict.py              # CLI prediction script
├── compare_models.py       # Baseline comparison script
├── main.py                 # Pipeline menu runner
├── requirements.txt
├── run_project.bat
└── README.md
```

---

## Model Configuration

| Parameter | Value |
|---|---|
| Embedding Dimension | 128 |
| xLSTM Blocks | 4 (`mLSTM`, `sLSTM`, `mLSTM`, `mLSTM`) |
| Number of Heads | 4 |
| sLSTM Backend | `vanilla` (at block index `1`) |
| Context / Max Sequence Length | 50 |
| Pooling | Mean pooling over sequence |
| Classifier Head | `Linear(128, 2)` |
| Inference Device | CPU |

---

## Comparison Results

From `results/comparison_run/model_metrics.csv` (same stratified 80:20 split, spam as positive class):

| Model | Accuracy (%) | Precision (Spam) | Recall (Spam) | F1-Score (Spam) |
|---|---:|---:|---:|---:|
| **xLSTM (proposed)** | **94.70** | **0.7419** | **0.9262** | **0.8239** |
| LSTM | 97.49 | 0.9690 | 0.8389 | 0.8993 |
| Bi-LSTM | 97.31 | 0.9542 | 0.8389 | 0.8929 |
| GRU | 97.67 | 0.9767 | 0.8456 | 0.9065 |
| TF-IDF + SVM | 98.38 | 0.9712 | 0.9060 | 0.9375 |
| XGBoost | 96.32 | 1.0000 | 0.7248 | 0.8405 |

---

## Setup & Installation

### 1. Clone the repository

```bash
git clone https://github.com/SOWNDARYA-R7/SMS_Spam_detection_on_xLSTM.git
cd SMS_Spam_xLSTM_Complete_Project
```

### 2. Backend setup (Python)

```bash
python -m venv venv
venv\Scripts\activate          # Windows
# source venv/bin/activate     # macOS / Linux

python -m pip install -r requirements.txt
```

Verify PyTorch and xLSTM imports:

```bash
python -c "import torch, xlstm; print('OK')"
```

### 3. Frontend setup (React / Vite)

```bash
cd frontend
npm install
```

Optional environment variable (`frontend/.env`) when pointing to a deployed backend:

```env
VITE_API_URL=http://127.0.0.1:8000
```

If omitted, the frontend defaults to `http://127.0.0.1:8000`.

---

## Running the App

### Start the FastAPI backend

```bash
uvicorn api:app --reload --port 8000
```

### Start the React frontend

```bash
cd frontend
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/` | Service running check |
| `GET` | `/api/health` | Health status, model loaded flag, vocabulary size, device |
| `POST` | `/predict` | Classify a single SMS message |
| `POST` | `/api/predict/batch` | Classify multiple SMS messages in one request |

### Example Request (`POST /predict`)

```json
{
  "message": "Congratulations! You won a free prize. Claim now!"
}
```

### Example Response

```json
{
  "prediction": "SPAM",
  "confidence": 98.42,
  "ham_probability": 1.58,
  "spam_probability": 98.42
}
```

### Example Request (`POST /api/predict/batch`)

```json
{
  "messages": [
    "Congratulations! You won a free prize!",
    "Hey, are we meeting tomorrow at 10 AM?"
  ]
}
```

---

## Running the ML Pipeline

Use the interactive menu or run individual stages:

```bash
python main.py           # Interactive menu
python main.py process   # Clean dataset & create 80:20 split
python main.py train     # Train xLSTM model
python main.py test      # Evaluate xLSTM model
python main.py predict   # CLI prediction
python main.py compare   # Compare all 6 models
```

On Windows, you can also double-click `run_project.bat` to launch `main.py`.

---

## Author

**Sowndarya R** — Full Stack Developer | Data Analytics Enthusiast

- GitHub: [SOWNDARYA-R7](https://github.com/SOWNDARYA-R7)
- LinkedIn: [sowndaryar](https://www.linkedin.com/in/sowndaryar/)
