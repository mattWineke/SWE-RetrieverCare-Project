### Project Documentation

|[ Overview ](README.md)|[ Installation ](CLEAN-SLATE-SETUP.md)|[ API Docs ](API_GUIDE.md)|

---


Prereqs:
* Pyton 3.10+
* Node.js 18+
* Git

### Step 1: clone repo branch

\# Clone project repository

git clone <repository-url>
cd SWE-RetrieverCare-Project

\# Switch to the integration branch

git checkout feature/integration

### Step 2: backend setup, download and isolate venv and python dependencies
\# 1. Create Python virtual environment

python -m venv .venv

\# 2. Activate virtual environment

- Windows PowerShell:
.\\.venv\Scripts\Activate.ps1
- macOS / Linux:
source .venv/bin/activate

\# 3. Install required Python packages

pip install fastapi uvicorn pandas scikit-learn matplotlib

### Step 3: frontend sett up, getting react & vite
\# Install Node.js module dependencies

npm install

### Step 4: launch backend service

python -m uvicorn main:app --reload
(should output Uvicorn running on [http://127.0.0.1:8000](http://127.0.0.1:8000))

### Step 5: launch local site frontend
npm run dev

### Step 6: Smoke Test / Demo
http://localhost:5173 in a browser
Navigate to Data Entry
Upload a synthetic CSV file
Go to Demand Forecast
See numbers change
boom.
