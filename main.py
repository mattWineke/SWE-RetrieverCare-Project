# for API structure
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware

# for file upload
import pandas as pd
import io

# FastAPI's data analysis 
from ml_service import process_ml_pipeline

"""
main.py
Description: this will be the bridge between Front-end and Back-end, the API.
Changes: most of this was done through 18-20, but implementation of dummy operations to later build upon once Frontend is put together, linking with Backend code.
Author: Lewis Huynh
Date: 20 September 2026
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
@app.get("/api/health")
def health_check():
    return {"status": "online", "sprint": 1}

# Python then returns a standard dictionary such like {"status": "online"}
#   FastAPI will then translate the dictionary into a JSON string '{"status": "online"}' 
#       and then sends it back to the browser 
#       (in the case that there is a remote server, it goes through the internet, to the server)


#   HTTP request at URL path /api/upload
#       POST is used for sending payload data or uploading files to the server
@app.post("/api/upload")
async def upload_dataset(file: UploadFile = File(...)):     # Tells FastAPI to expect a file transmission from the HTTP request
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
        # Load the CSV into pandas DataFrame
        df = pd.read_csv(io.BytesIO(contents))
        session_data["ML_Weekly"] = df

        # Execute Poisoon Regression Pipeline
        processed_results = process_ml_pipeline(df)
        session_data["processed_results"] = processed_results
    
    except Exception as e:
        if isinstance(e, HTTPException):
            raise e
        raise HTTPException(
            status_code = 400,
            detail = f"Failed to process CSV: {str(e)}"
        )

    return {
        "status": "success",
        "filename": file.filename,
        "sheets_loaded": ["ML_Weekly"]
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

@app.get("/api/forecast")
def get_forecast():
    if "processed_results" not in session_data:
        raise HTTPException(
            status_code = 404,
            detail = "No data found. Upload a CSV file first."
        )

    return {
        "status": "success",
        "predictions": session_data["processed_results"]["forecast"]
    }
    #if "ML_Weekly" not in session_data:
    #    raise HTTPException(
    #        status_code=404, 
    #       detail="No data found. Upload 'retriever_care_data.xlsx' first."
    #    )

    #   # Pass the stored ML_Weekly DataFrame to our ML function
    #   forecast_results = generate_poisson_forecast(session_data["ML_Weekly"])
    # return forecast_results

@app.get("/api/metrics")
def get_metrics():
    if "processed_results" not in session_data:
        raise HTTPException(
            status_code = 404,
            detail = "No data found. upload a CSV file first."
        )
    
    return {
        "status": "success",
        "metrics": session_data["processed_results"]["metrics"]
    }