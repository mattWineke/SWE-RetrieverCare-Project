### Project Documentation

|[ Overview ](README.md)|[ Installation ](CLEAN-SLATE-SETUP.md)|[ API Docs ](API_GUIDE.md)|

---

Backend API Setup & Developer Guide
This document covers how to install, run, test, and understand the server logs for the Retriever CARE FastAPI Backend.

1.  Installation & Environment Setup
    - Virtual environment (.venv) created in the project root folder.

    Setup Commands (Windows PowerShell)

    # 1. Open PowerShell and navigate to the project directory

    cd "...\SWE-RetrieverCare-Project"

    # 2. Activate the virtual environment (run in terminal)

    .\.venv\Scripts\Activate.ps1

    # 3. Install required dependencies (run in .venv terminal)

    python -m pip install -r requirements.txt
      or
    pip install fastapi uvicorn pandas pydantic scikit-learn mysql-connector-python

2.  Running the API Server
    Start the Uvicorn web server using the local Python executable inside .venv:
    python -m uvicorn main:app --reload

        * main:app: Tells Uvicorn to look inside main.py for the app = FastAPI() instance.
        * --reload: Automatically restarts the server whenever code changes are saved.

3.  API Endpoints & URL Paths
    Method - Endpoint Paths - Description - Expected Output / Response
    Get | /api/health | Service health check | {"status": "online", "sprint": 1}
    Post | /api/upload | Ingests .xlsx or .csv files into memory | {"status": "success", "sheets_loaded": [...]}
    Get | /api/forecast | Generates Poisson regression forecasts | Structured JSON with predictions
    Get | /docs | Interactive Swagger UI client | Interactive web interface to test all endpoints

# 🚀 Backend API Setup & Developer Guide

This document covers how to install, run, test, and interpret server logs for the **Retriever CARE FastAPI Backend**.

---

## 1. Installation & Environment Setup

### Prerequisites

- **Python 3.12+** installed on your system.
- Virtual environment (`.venv`) created in the project root folder.

### Setup Commands (Windows PowerShell)

```powershell
# 1. Open PowerShell and navigate to the project directory
cd "...\RetrieverCare-Project"

# 2. Activate the virtual environment
.\.venv\Scripts\Activate.ps1

# 3. Install required dependencies
python -m pip install -r requirements.txt
```

---

## 2. Running the API Server

Start the Uvicorn web server using the local Python executable inside `.venv`:

```powershell
python -m uvicorn main:app --reload
```

> [!TIP]
>
> - **`main:app`**: Instructs Uvicorn to look inside `main.py` for the `app = FastAPI()` instance.
> - **`--reload`**: Automatically restarts the server whenever code changes are saved.

---

## 3. API Endpoints & URL Paths

| Method | Endpoint Path   | Description                                 |    Expected Response Code    |
| :----: | :-------------- | :------------------------------------------ | :--------------------------: |
| `GET`  | `/api/health`   | Service health check                        |           `200 OK`           |
| `POST` | `/api/upload`   | Ingests `.xlsx` or `.csv` files into memory | `200 OK` / `400 Bad Request` |
| `GET`  | `/api/forecast` | Generates Poisson regression forecasts      |  `200 OK` / `404 Not Found`  |
| `GET`  | `/docs`         | Interactive Swagger UI client               |           `200 OK`           |

### Endpoint Breakdown

#### 1. Health Check

- **Path:** `GET /api/health`
- **Purpose:** Verifies that the server is alive and reachable over the network.
- **Response Body (`200 OK`):**
  ```json
  {
    "status": "online",
    "sprint": 1
  }
  ```

#### 2. Dataset Upload

- **Path:** `POST /api/upload`
- **Purpose:** Accepts multipart form uploads (`retriever_care_data.xlsx`), parses worksheet tabs into Pandas DataFrames, and stores them in volatile server RAM (`session_data`).
- **Response Body (`200 OK`):**
  ```json
  {
    "status": "success",
    "sheets_loaded": ["Raw Data", "ML_Weekly"]
  }
  ```
- **Error Response (`400 Bad Request`):** Returned if an unsupported file extension is sent.

#### 3. Forecast Generation

- **Path:** `GET /api/forecast`
- **Purpose:** Hands stored `ML_Weekly` dataset off to `ml_service.py` to run Poisson regression predictions.
- **Response Body (`200 OK`):**
  ```json
  {
    "status": "success",
    "rows_processed": 48,
    "predictions": [
      { "week_horizon": 1, "predicted_requests": 14.5 },
      { "week_horizon": 2, "predicted_requests": 16.8 },
      { "week_horizon": 3, "predicted_requests": 15.2 }
    ]
  }
  ```

> [!NOTE]
> Calling `/api/forecast` before uploading a dataset via `/api/upload` will return an **`HTTP 404 Not Found`** status.

---

## 4. Understanding Server Terminal Output

When running `python -m uvicorn main:app --reload`, the terminal displays live ASGI event logs as network traffic hits the server:

```text
INFO:     Will watch for changes in these directories: ['G:\...\SWE-RetrieverCare-Project']
INFO:     Uvicorn running on [http://127.0.0.1:8000](http://127.0.0.1:8000) (Press CTRL+C to quit)
INFO:     Started reloader process [27116] using StatReload
INFO:     Started server process [32672]
INFO:     Waiting for application startup.
INFO:     Application startup complete.
INFO:     127.0.0.1:53872 - "GET /api/health HTTP/1.1" 200 OK
INFO:     127.0.0.1:53872 - "GET /favicon.ico HTTP/1.1" 404 Not Found
INFO:     127.0.0.1:64879 - "GET /docs HTTP/1.1" 200 OK
INFO:     127.0.0.1:64879 - "GET /openapi.json HTTP/1.1" 200 OK
```

### Server Log Structure

```text
INFO:     127.0.0.1 : 53872  -  "GET /api/health HTTP/1.1"  200 OK
          └───────┘   └───┘     └───┬────────────┴───────┘  └──┬─┘
              │         │           │                          │
        Client IP   Client Port  HTTP Method, Path & Protocol  Status Code
```

- **`127.0.0.1`**: Loopback IP address of the client (`localhost`).
- **`:53872` / `:64879`**: Ephemeral ports assigned dynamically by the operating system for each socket connection.
- **`"GET /api/health HTTP/1.1"`**: HTTP request verb, target endpoint path, and transfer protocol version.
- **`200 OK`**: HTTP status code confirming successful execution.
- **`404 Not Found` (on `/favicon.ico`)**: Automatic browser request for a website tab icon; safe to ignore.
- **`openapi.json`**: Schema metadata retrieved automatically by Swagger UI when opening `/docs`.

---

## 5. Quick Verification Workflow

1. Start server: `python -m uvicorn main:app --reload`
2. Open browser to `http://127.0.0.1:8000/docs`
3. Execute `POST /api/upload` using `retriever_care_data.xlsx`
4. Execute `GET /api/forecast` to verify Poisson predictions
