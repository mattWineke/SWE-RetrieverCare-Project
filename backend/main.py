# for API structure
from fastapi import FastAPI, UploadFile, File, HTTPException, Depends, Header
from fastapi.middleware.cors import CORSMiddleware

# to handle JSON requests
from pydantic import BaseModel

# for file upload
import pandas as pd
import io

# safety db for login in the event mysql service is down
import sqlite3

# handle user file upload
import os

# to hash passwords & generate tokens
import hashlib

from datetime import datetime
from typing import Optional

# FastAPI's data analysis 
from ml_service import process_ml_pipeline

#   Checking if the MySQL module is configured and available/running
#       Defaults to a built in sqlite3 DB if MySQL is not reachable 
try:
    from database import connect as connect_mysql
    MYSQL_AVAILABLE = True
except Exception:
    MYSQL_AVAILABLE = False


"""
main.py
Description: this will be the bridge between Front-end and Back-end, the API.
Changes: User CSV File Uploads/Imports w Auto-Aggregation, Login & Authentication (Security)  + DB Setup/Connection 
Author: Lewis Huynh
Date: November 24, 2026
"""

# React(Frontend) -> FastAPI(The Gate to the Backend)
# React/Frontend (Y's): is the UI, all it does is sends HTTP requests to API
# HTTP Requests: commands React understands from UI interaction that the API understands and communicates to the back end
# FastAPI: listens as a network port for orders(HTTP requests), validates and sends the actual "order"/work to the Python functions
# Python (M's): Takes the "order" from FastAPI & runs the functions
# HTTP Reponse: FastAPI packages Python's output into JSON and sends it back to React

# FastAPI is a web framework, uvicorn main::app will infinitely loop the Python process to an IP address and Port
# - stays alive, waiting for incoming connections from the port (web browser/react connection to the site/program)

app = FastAPI(title="Retriever CARE API")

# FastAPI is the core class that will initialize the web application server
# app is our main application instance/object of which all of our API will attach to the 'app' object
# HTTPException is a helper class used to send HTTP error status codes back to browser in the case that something goes wrong.

# Uvicorn acts as the middleman between the web browser and the Python code. 
# It is a web server that listens for incoming HTTP requests from the browser, translates them into a 
# format your Python app understands, waits for your app's response, and then sends that response back to the browser.

# Pipeline: [ Browser ]  <--- HTTP --->  [ Uvicorn (Server) ]  <--- ASGI --->  [ Python App (e.g., FastAPI) ]

# 1. The Browser: You type http://127.0.0.1:8000 into your browser. 
#   The browser sends an HTTP request asking for the webpage.
# 2. Uvicorn: It sits on your machine listening to that specific port (8000). 
#   It "intercepts" the raw network traffic and parses the HTTP request.
# 3. Your App: Uvicorn hands the request over to your Python framework (like FastAPI or Starlette). 
#   Your code runs its logic (e.g., fetches data from a database).
# 4. The Return: Your app hands a response back to Uvicorn, 
#   which packages it up as an HTTP response and sends it back to the browser to be displayed on your screen.

#   HTTP Anatomy
#       URL paths are literal strings 
#       -  [http://umbccare-project.com](http://umbccare-project.com)
#       endpoint /api/forcast maps to 
#       -  [http://umbccare-project.com/api/forecast](http://umbccare-project.com/api/forecast)

#   * note [Text to display](Actual URL address)

#   HTTP Request from React -> API
#   say React/Frontend sends...
#   - fetch("[http://127.0.0.1:8000/api/forecast](http://127.0.0.1:8000/api/forecast)")
#   browser will send raw plain text example
#       GET /api/forecast HTTP/1.1
#       Host: 127.0.0.1:8000
#       User-Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64)
#       Accept: application/json
#       Origin: http://localhost:3000

#   HTTP Response API -> React
#   after FastAPI processes the request, a JSON string will be returned
#       HTTP/1.1 200 OK
#       Content-Type: application/json
#       Content-Length: 184
#       Access-Control-Allow-Origin: http://localhost:3000
#
#       {
 #       "usable_historical_weeks": 48,
 #       "forecast_horizon_weeks": 8,
 #       "predictions": [
#           {"week_horizon": 1, "date": "2026-10-01", "predicted_requests": 14.2},
#           {"week_horizon": 2, "date": "2026-10-08", "predicted_requests": 16.8}
#         ]
#       }

#  React & Vue, UI Libraries taht allow for reusable components that automatically update screens whenever underlying data changes
#   Vite translates JSX/Typescript into standard JS on the fly and runs a temp local web server for devs to see edits without refreshing


# --------

#   CORS Cross-Origin Reasource Sharing
#       explicitly restricts access to the API to only come from the site/IP [NOT USER IP] for instance, only coming from http://umbccare.umbc.edu
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        #   Origin =  Protocol + Domain/IP + Port, it is the website
        "http://umbccare.umbc.edu", #   say that we do deploy it, example name of the site IP
        "http://localhost:3000",   # Default React (Create React App)
        "http://127.0.0.1:3000",
        "http://localhost:5173",   # Default React (Vite)
        "http://127.0.0.1:5173",
        "http://localhost:8080",   # Vue / Alternative Dev Tools
        #   http:// == the protocol/set of rules used to send data over the network
        #   localhost == 127.0.0.1, it is literally this local computer
        #   :3000 == port number, the service process open on the computer
        ],
    # list of trusted frontend URLs: scheme, domain, and port
    allow_credentials=True,
    #   cookies and authorization headers
    allow_methods=["*"],
    #   Allows all HTTP methods
    allow_headers=["*"],
    #   Allows all custom HTTP headers 
)

SQLITE_DB = "retriever_care.db" # string var of filepath name if DB is avail
session_data = {}

def init_local_db():
    #Initializes local tables and seed default accounts matching MySQL schema
    conn = sqlite3.connect(SQLITE_DB) # pipe to the DB for program to talk to
    cursor = conn.cursor() # query worker for the DB

    # these follow the MySQL schema and are only as a fallback/demo purpose that with preloaded accounts, service still runs without DB connection

    #User Accounts Table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS users (
            user_id INTEGER PRIMARY KEY AUTOINCREMENT,
            full_name TEXT NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            role TEXT CHECK(role IN ('staff', 'leader', 'admin')) DEFAULT 'staff',
            status TEXT CHECK(status IN ('pending', 'active', 'disabled')) DEFAULT 'active',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            last_login_at TIMESTAMP
        )
    """)

    # Weekly Service Metrics Table
    cursor.execute(""" 
        CREATE TABLE IF NOT EXISTS weekly_metrics ( 
            week_start TEXT PRIMARY KEY,
            total_requests INTEGER NOT NULL, 
            unique_students INTEGER, 
            food_pounds REAL, 
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP 
        ) 
    """)

    # Seed Default Accounts if table is empty 
    cursor.execute("SELECT COUNT(*) FROM users") 
    if cursor.fetchone()[0] == 0: 
        # weak, but a hash of default string password to be stored, everything else is plaintext
        default_pw = hashlib.sha256("password123".encode()).hexdigest()
        cursor.executemany("""
            INSERT INTO users (full_name, email, password_hash, role, status) 
            VALUES (?, ?, ?, ?, ?) 
        """, [ 
            ("System Admin", "admin@umbc.edu", default_pw, "admin", "active"), 
            ("Care Staff", "staff@umbc.edu", default_pw, "staff", "active"), 
            ("Campus Leader", "leader@umbc.edu", default_pw, "leader", "active") 
        ]) 
    
    conn.commit() 
    conn.close()


# on startup, we attempt to connect to MySQL db, if it fails, it create a local SQLite db with default test accounts:
    # admin@umbc.edu
    # staff@umbc.edu
    # leader@umbc.edu
# all with default password password123
# this is purely as a demo safety net, in the case that MySQL service is not running, but not set up for replication/syncing between
# Guarantees that  tables exist and demo users are seeded before browser communicates. otherwise, in the event that MySQL is down, there are no users at all.
@app.on_event("startup")
def startup_event():
    init_local_db()

# Vite/Webpack will compile React code into the js file
#   Built in JS engine of user browser will execute it, doesn't care or know about the use of React once compiled

#   local dev server programs-
#       1. React Dev Server (Node.js): Running on port 3000. Its only job is to serve HTML, CSS, and compiled JavaScript files to your browser.
#       2. FastAPI Server (Uvicorn): Running on port 8000. Its only job is to calculate machine learning forecasts and send/receive raw data.

#   web browser goes to react server (hosting the website)
#       say its on port 3000
#       http request and response back to browser with the site's JS
#
#   web browser goes to FastAPI + Backend (hosting the service)
#       say its on port 8000
#       http request and response back to browser with JSONs

#   Step-by-Step Execution Sequence
#   1. User loads the page: You open Chrome and navigate to http://localhost:3000.
#   2. Browser downloads UI code: Chrome contacts the Node dev server on port 3000, which sends back HTML and JavaScript files.
#   3. Browser runs the UI: Chrome executes the JavaScript files natively in RAM to draw buttons, charts, and file upload forms on your screen.
#   4. User uploads an Excel sheet: The user clicks "Upload" in the UI.
#   5. Browser makes an API call: The JavaScript code running inside Chrome executes a fetch command:
#       fetch("http://127.0.0.1:8000/api/upload", { method: "POST", body: formData });
#   6. FastAPI processes request: Chrome opens a network connection to port 8000. FastAPI intercepts the file, parses the data, updates session_data, and returns a JSON response string back to Chrome.
#   7. UI updates: JavaScript receives the JSON response from port 8000 and updates the React dashboard with prediction charts.

# --------

# Temporary in-memory dictionary to store uploaded dataset sheets
#  For now, we will not be storing any files ie written into a server, we will only hold the file as long as the user is loaded.
session_data = {}

# @ is a decorator that registers the funtion directly below it with FastAPI 

#    the API intercepts the HTTP request at URL path /api/health
#    and tells the server that the to run the 'GET method' run health_check() function

# Helper function: Guarantees that the ML pipeline is retrained whenever data changes or server restarts
def ensure_ml_processed():
    # If processed_results is already in memory RAM, we are good to go
    if "processed_results" in session_data and session_data["processed_results"]:
        return session_data["processed_results"]

    # Otherwise, attempt to load stored records from DB (SQLite/MySQL) and run the ML pipeline
    conn = sqlite3.connect(SQLITE_DB)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    cursor.execute("SELECT week_start, total_requests, unique_students, food_pounds FROM weekly_metrics ORDER BY week_start ASC")
    rows = cursor.fetchall()
    conn.close()

    if not rows or len(rows) < 10:
        return None

    # Convert database rows into DataFrame
    df = pd.DataFrame([dict(r) for r in rows])
    df.rename(columns={
        "week_start": "Week_Start",
        "total_requests": "Total_Requests",
        "unique_students": "Unique_Students",
        "food_pounds": "Food_Pounds"
    }, inplace=True)

    # Auto Feature Engineering for missing ML columns
    if "Week_of_Period" not in df.columns:
        df["Week_of_Period"] = range(1, len(df) + 1)
    if "In_Session" not in df.columns:
        df["In_Session"] = 1
    if "Midterm_Flag" not in df.columns:
        df["Midterm_Flag"] = 0
    if "Finals_Flag" not in df.columns:
        df["Finals_Flag"] = 0
    if "Break_Flag" not in df.columns:
        df["Break_Flag"] = 0
    if "Prior_Week_Requests" not in df.columns:
        df["Prior_Week_Requests"] = df["Total_Requests"].shift(1).bfill().fillna(df["Total_Requests"])
    if "Prior_4W_Avg" not in df.columns:
        df["Prior_4W_Avg"] = df["Total_Requests"].shift(1).rolling(4, min_periods=1).mean().bfill().fillna(df["Total_Requests"])

    # Run ML pipeline & update session RAM cache
    processed = process_ml_pipeline(df)
    session_data["processed_results"] = processed
    return processed

@app.get("/api/health")
def health_check():
    # Dynamically checks API status and verifies active DB connectivity
    db_status = "offline"

    #   Check for MySQL connectivity
    if MYSQL_AVAILABLE:
        try:
            conn = connect_mysql()
            cursor = conn.cursor()
            cursor.execute("SELECT 1")
            conn.close()
            db_status = "mysql_active"
        except Exception:
            db_status = "mysql_failed"
    
    #   Check SQLite fallback if MySQL isn't active
    if db_status != "mysql_active":
        try:
            conn = sqlite3.connect(SQLITE_DB)
            cursor = conn.cursor()
            cursor.execute("SELECT 1")
            conn.close()
            db_status = "sqlite_active"
        except Exception:
            db_status = "sqlite_failed"

    return {
        "status": "online", 
        "sprint": 3,
        "database_engine": db_status}

#--- Login & Auth Endpoint
# Define the JSON payload that will be expected for login screen (React)
class LoginRequest(BaseModel):
    email: str
    password: str

@app.post("/api/login")
def login(credentials: LoginRequest): # takes input of LoginRequest type named credentials
    # Authenticates user credentials against the DB (MySQL or SQLite fallback)

    #Clean input & has password with (YES ITS WEAK) SHA-256
    email_clean =  credentials.email.lower().strip() #lowercase + remove whitespaces
    pw_hash = hashlib.sha256(credentials.password.encode()).hexdigest()
    # takes userinput password and hashes it

    #   if MySQL is active, we check MySQL's users table first
    #   if MySQL is offline or doesn't find the account, it falls back to the SQLite's users table
    #   only if both DBs come up empty does 401 Unauthorized raise

    user_record = None

    #   the good case, MySQL is running
    if MYSQL_AVAILABLE:
        try:
            conn = connect_mysql()
            cursor = conn.cursor(dictionary = True) #returns rows as dictionary {"user_id": 1, "role": "admin"}
            cursor.execute("SELECT * FROM users WHERE email = %s", (email_clean,)) #finds row with email
            row = cursor.fetchone()

            if row and row.get("password_hash") == pw_hash: # checks row password with input
                user_record = row # if correct, we store the user to later create token
                # update last login timestamp into db (MySQL)
                cursor.execute("UPDATE users SET last_login_at = NOW() WHERE user_id = %s", (row["user_id"],))
                conn.commit()
            conn.close()
        except Exception:
            user_record = None # fallback to SQLite if MySQL fails [or if user is not existent in the MySQL DB]

    if not user_record: # only runs if MySQL fails on finding user, if service is down or user is not real/invalid input
        conn = sqlite3.connect(SQLITE_DB)
        conn.row_factory = sqlite3.Row # returns rows as dict-like objects
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM users WHERE email = ?", (email_clean,))
        row = cursor.fetchone()

        if row: 
            row_dict = dict(row)
            if row_dict["password_hash"] == pw_hash:
                user_record = row_dict
                # update last login timestamp to db (SQLite)
                cursor.execute(
                    "UPDATE users SET last_login_at = ? WHERE user_id = ?",
                    (datetime.now().isoformat(), row_dict["user_id"])
                )
                conn.commit()
        conn.close()

    # Reject invalid credentials
    if not user_record:
        raise HTTPException(status_code=401, detail = "Invalid email or password.")

    # Account is disabled 
    if user_record.get("status") == "disabled":
        raise HTTPException(status_code=403, detail = "Account is disabled. Contact system admin.")

    # Create user token for valid login, to be tracked with user as long as they are logged in for Auth purposes
    token_str = f"{user_record['user_id']}:{user_record['role']}:{datetime.now().timestamp()}"
    auth_token = f"Bearer_{hashlib.md5(token_str.encode()).hexdigest()}"

    return{ # to front, good sign in with user + token info for browser to store and use to communicate with backend
        "status": "success",
        "token": auth_token,
        "user":{
            "id": user_record["user_id"],
            "full_name": user_record["full_name"],
            "email": user_record["email"],
            "role": user_record["role"]
        }
    }

#--- CSV uploads & Auto-Aggregation updates

#   HTTP request at URL path /api/upload
#       POST is used for sending payload data or uploading files to the server
@app.post("/api/upload")
async def upload_dataset(file: UploadFile = File(...)):     # Tells FastAPI to expect a file transmission from the HTTP request
    # Ingests CSV files. Automatically converts raw daily log entries into weekly aggregates, runs the Poisson ML forecast model, and persists metrics to DB

    if not file.filename.lower().endswith('.csv'):   # we are only accepting CSVs, sorry...
        raise HTTPException(
            status_code = 400,
             detail = "Unsupported format. File must be a CSV file, please upload a CSV file (.csv)"
        )

    contents = await file.read() # Asynchronously [non-blocking] reads the contents beamed from HTTP to be proccessed, will not busy the thread while bytes are being transfered

    if len(contents) == 0:
        raise HTTPException(
            status_code = 400,
            detail = "Uploaded CSV file is empty."
        )
    
    try:
        # load raw bytes into pandas DataFrame
        raw_df = pd.read_csv(io.BytesIO(contents))

        # check if raw daily transaction logs were uploaded (if it contains request_data & student_id)
        date_col = next((c for c in raw_df.columns if "date" in c.lower()), None)
        id_col = next((c for c in raw_df.columns if "student" in c.lower() or "id" in c.lower()),  None)

        if date_col and id_col and "Total_Requests" not in raw_df.columns:
            # auto-aggregates raw daiily logs into weekly metrics 
            raw_df["Week_Start"] = pd.to_datetime(raw_df[date_col]).dt.to_period("W").dt.start_time.astype(str)

            grouped =  raw_df.groupby("Week_Start").agg(
                Total_Requests=(id_col, "count"),
                Unique_Students=(id_col, "nunique")
            ).reset_index()

            if "Food_Pounds" in raw_df.columns:
                pounds = raw_df.groupby("Week_Start")["Food_Pounds"].sum().reset_index()
                grouped = grouped.merge(pounds, on="Week_Start", how="left")
            else:
                grouped["Food_Pounds"] = 0.0
            
            df = grouped.sort_values("Week_Start")
            is_raw = True
        else:
            # pre-aggregated weekly summary file
            df = raw_df
            is_raw = False
        

        # --- AUTO FEATURE ENGINEERING ---
        # Ensure all required ML feature columns exist so process_ml_pipeline succeeds for raw files
        if "Week_of_Period" not in df.columns:
            df["Week_of_Period"] = range(1, len(df) + 1)
        if "In_Session" not in df.columns:
            df["In_Session"] = 1
        if "Midterm_Flag" not in df.columns:
            df["Midterm_Flag"] = 0
        if "Finals_Flag" not in df.columns:
            df["Finals_Flag"] = 0
        if "Break_Flag" not in df.columns:
            df["Break_Flag"] = 0
        if "Prior_Week_Requests" not in df.columns:
            df["Prior_Week_Requests"] = df["Total_Requests"].shift(1).bfill().fillna(df["Total_Requests"])
        if "Prior_4W_Avg" not in df.columns:
            df["Prior_4W_Avg"] = df["Total_Requests"].shift(1).rolling(4, min_periods=1).mean().bfill().fillna(df["Total_Requests"])

        # Store in session RAM & execute ML prediction pipeline
        session_data["ML_Weekly"] = df
        processed_results = process_ml_pipeline(df)
        session_data["processed_results"] = processed_results

        #-store weekly records to database
        #   Save to MySQL if avail
        if MYSQL_AVAILABLE:
            try:
                conn = connect_mysql()
                cursor = conn.cursor()
                for _, r in df.iterrows():
                    cursor.execute("""
                        INSERT INTO weekly_metrics (week_start, total_requests, unique_students, food_pounds)
                        VALUES (%s, %s, %s, %s)
                        ON DUPLICATE KEY UPDATE total_requests=%s, unique_students=%s, food_pounds=%s
                    """, (str(r.get("Week_Start", "")), int(r.get("Total_Requests", 0)), int (r.get("Unique_Students", 0)), float(r.get("Food_Pounds", 0.0)), int(r.get("Total_Requests", 0)), int(r.get("Unique_Students", 0)), float(r.get("Food_Pounds", 0.0))))
                conn.commit()
                conn.close()
            except Exception:
                pass

        # save to SQLite fallback as well
        conn = sqlite3.connect(SQLITE_DB) 
        cursor = conn.cursor() 
        for _, r in df.iterrows(): cursor.execute(""" 
            INSERT OR REPLACE INTO weekly_metrics (week_start, total_requests, unique_students, food_pounds) VALUES (?, ?, ?, ?) """, (str(r.get("Week_Start", "")), int(r.get("Total_Requests", 0)), int(r.get("Unique_Students", 0)), float(r.get("Food_Pounds", 0.0)))) 
        conn.commit() 
        conn.close()

    except Exception as e:
        if isinstance(e, HTTPException):
            raise e
        raise HTTPException(
            status_code=400,
            detail=f"Failed to process CSV: {str(e)}"
        )

    return{
        "status": "success",
        "filename": file.filename,
        "records_processed": len(df),
        "aggregated_from_raw_logs": is_raw
    }
    
    #excel_file = pd.ExcelFile(io.BytesIO(contents)) #   turns the literaly bytes into an in-memory stream so that Pandas can read it as if it was a file on disk without needing to save it as a file
    #
    #if file.filename.endswith('.csv'):
    #    session_data["ML_Weekly"] = pd.read_csv(io.BytesIO(contents))
    #else:
    #    excel_file = pd.ExcelFile(io.BytesIO(contents))
    #    for sheet_name in excel_file.sheet_names:
    #    #   the case that the excel has multiple tabs/worksheets, read them as well
    #        session_data[sheet_name] = pd.read_excel(excel_file, sheet_name=sheet_name)
    #        #store all sheets of excel into session_data dictionary

    #return {"status": "success", "sheets_loaded": list(session_data.keys())}
    #   returns whether or not the file was successfully injested into Backend.

#   HTTP request at URL path /api/forecast
#       this call will use the ML service function that will create a structured result of historical data and 8 weeks of predictions

# --- FORECAST ENDPOINT  
@app.get("/api/forecast") 
def get_forecast(): 
    # Returns 8-week Poisson model predictions. Checks active session RAM first, then falls back to re-training from SQLite/MySQL.
    processed = ensure_ml_processed()
    if processed and "forecast" in processed:
        return {
            "status": "success",
            "predictions": processed["forecast"]
        }
    
    raise HTTPException(status_code=404, detail="No forecast or metric data found. Upload a CSV file first.")

@app.get("/api/metrics")
def get_metrics():
    # returns model validation metrics from session or re-calculated from DB
    processed = ensure_ml_processed()
    if processed and "metrics" in processed:
        return {
            "status": "success",
            "metrics": processed["metrics"]
        }
    
    raise HTTPException(status_code=404, detail="No model metrics found. Upload a CSV file first.")

# --- Sys Admin Data Quality Control Endpoints ---

@app.get("/api/data-entries")
def get_data_entries():
    # Returns all weekly metric records stored in the database for Quality Control review
    conn = sqlite3.connect(SQLITE_DB)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM weekly_metrics ORDER BY week_start ASC")
    rows = cursor.fetchall()
    conn.close()
    return {
        "status": "success",
        "entries": [dict(r) for r in rows]
    }

@app.delete("/api/data-entries/{week_start}")
def delete_data_entry(week_start: str):
    # Deletes an erroneous data entry from the DB and forces the ML model to re-train on remaining data
    if MYSQL_AVAILABLE:
        try:
            conn = connect_mysql()
            cursor = conn.cursor()
            cursor.execute("DELETE FROM weekly_metrics WHERE week_start = %s", (week_start,))
            conn.commit()
            conn.close()
        except Exception:
            pass

    conn = sqlite3.connect(SQLITE_DB)
    cursor = conn.cursor()
    cursor.execute("DELETE FROM weekly_metrics WHERE week_start = ?", (week_start,))
    conn.commit()
    conn.close()

    # Clear cached predictions in RAM so next request forces fresh re-training on remaining DB rows
    session_data.pop("processed_results", None)
    ensure_ml_processed()

    return {
        "status": "success",
        "message": f"Successfully deleted entry for week {week_start} and recalculated forecast."
    }

# ---Sys Admin User Account Creation
class CreateUserRequest(BaseModel):
    full_name: str
    email: str
    password: str
    role: str # Must be 'staff', 'leader', or 'admin'

@app.post("/api/users")
def create_user(user_data: CreateUserRequest):
    #   Admin-only endpoint to create new accounts, hashes the password and inserts account info to DB

    email_clean = user_data.email.lower().strip()
    if user_data.role not in ['staff', 'leader', 'admin']:
        raise HTTPException(status_code=400, detail = "Invalid role. Must be 'staff', 'leader' or admin'.")

    pw_hash = hashlib.sha256(user_data.password.encode()).hexdigest()
    inserted = False

    # Insert into MySQL if active
    if MYSQL_AVAILABLE:
        try:
            conn = connect_mysql()
            cursor = conn.cursor()
            cursor.execute("""
                INSERT INTO users (full_name, email, password_hash, role, status)
                VALUES (%s, %s, %s, %s, 'active')
            """, (user_data.full_name, email_clean, pw_hash, user_data.role))
            conn.commit()
            conn.close()
            inserted = True
        except Exception as e:
            if "duplicate" in str(e).lower() or "1062" in str(e): # duplicate in SQL
                raise HTTPException(status_code=400, detail= "A user with that email already exists.")

    if not inserted: # Insertion to MySQL fails, so put into fallback SQLite DB
        try:
            conn = sqlite3.connect(SQLITE_DB)
            cursor = conn.cursor()
            cursor.execute("""
                INSERT INTO users (full_name, email, password_hash, role, status)
                VALUES (?,?,?,?, 'active')
            """, (user_data.full_name, email_clean, pw_hash, user_data.role))
            conn.commit()
            conn.close()
            inserted = True
        except sqlite3.IntegrityError:
            raise HTTPException(status_code=400, detail=" A user with that email already exists.")

    return {
        "status": "success",
        "message": f"Account created successfully for {user_data.full_name} ({user_data.role})."
    }