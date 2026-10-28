import React, { useState } from "react";
import { Card } from "./components/ui";
import { smallBtn } from "./components/uiConfig";

type Entry = { week_start: string; total_requests: number; unique_students: number; food_pounds: number };
const DataEntry: React.FC = () => {
  const [week, setWeek] = useState("");
  const [requests, setRequests] = useState("");
  const [students, setStudents] = useState("");
  const [pounds, setPounds] = useState("");
  const [entries, setEntries] = useState<Entry[]>([]);
  const [error, setError] = useState("");

// API File Upload additions to work w backend
//additional frontend functions needed to call out to API endpoints
const [uploadFile, setUploadFile] = useState<File | null>(null);  // will hold the file that the user uploads, having only setUploadFile mutatioon uploadFile obj, either file or null (default)
const [uploadStatus, setUploadStatus] = useState<string>(""); // holds the feedback text for onscreen display regarding user file upload success or failure
const [isUploading, setIsUploading] = useState<boolean>(false); //  boolean flag that tracks whether or not the file was uploaded or not, default is false.

// Pre-upload file metrics state, reports back before actual upload to backend on the file name, size in Kbytes, and rowcount/entrycount
type FileMetrics = { name: string; sizeKb: string; rowCount: number };
const [fileMetrics, setFileMetrics] = useState<FileMetrics | null>(null);
const [lastUploadedName, setLastUploadedName] = useState<string>("");

const [uploadError, setUploadError] = useState<string>(""); // Separate error state for CSV Upload to avoid triggering other error forms display

const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => { // this is before the user clicks upload, we want to do file check + user checks of the file before hand
  const selected = e.target.files?.[0];
  setUploadError("");
  setUploadStatus("");
  setFileMetrics(null);

  if (!selected) {
    setUploadFile(null);
    return;
  }

  //  check file extension
  if (!selected.name.toLowerCase().endsWith(".csv")) {
    setUploadError("Invalid format: Please select a .csv file.");
    setUploadFile(null);
    return;
  }

  // check if file is empty (0 bytes), there is nothing in the file, essentially an error, would be a waste of network traffic to send a request with nothing
  if (selected.size === 0) {
    setUploadError("File is empty (0 bytes). Please select a valid CSV file.");
    setUploadFile(null);
    return;
  }

  // inspect row count client-side to report to user
  try {
    const rawText = await selected.text();
    // split by line breaks and ignore blank lines
    const lines = rawText.split(/\r\n|\n/).filter((line) => line.trim().length > 0);
    // subtract header row if present
    const dataRowCount = lines.length > 1 ? lines.length - 1 : lines.length;

    setFileMetrics({
      name: selected.name,
      sizeKb: (selected.size / 1024).toFixed(2),
      rowCount: dataRowCount,
    });
    setUploadFile(selected);
  } catch (err) {
    console.error("Failed to read file client-side:", err);
    setUploadError("Could not read file contents.");
    setUploadFile(null);
  }
};

const handleDatasetUpload = async (e: React.FormEvent) => { //  asynchronous function that is able to be put as await for network calls
  e.preventDefault(); //React will handle the call, prevents refresh of the whole page
  if(!uploadFile){  //  checks if uploadFile is null, ie user clicks the submit button without a file selected/"loaded", error case wil pop up an error and stop func
    setUploadError("Please select a CSV file first.");
    return;
  }

  // duplicate file check in same session
  if (uploadFile.name === lastUploadedName) {
    const confirmReupload = window.confirm(
      `File '${uploadFile.name}' was already uploaded in this session. Do you want to overwrite it on the backend?`
    );
    if (!confirmReupload) return;
  }
  
  //  if the call stack reaches this state,  that means a file is selected and is being "uploaded" process start
  setIsUploading(true); 
  setUploadStatus("Uploading CSV to Backend..."); //  uploads the text shown on screen saying that file is being processed
  setUploadError(""); // no error, or no more given that user did cause an error before.

  const formData = new FormData();  //  obj that will handle that HTTP transfer
  formData.append("file", uploadFile);  //  this will attach the file from user to the HTTP call that will be set to the API/Backend service

  //  we try to send the request "out", given that there may be a failure between front and backend services, we can plan for that with the try and catch block for any out of service failures
  try {
    const response = await fetch("http://127.0.0.1:8000/api/upload", { 
      method: "POST",
      body: formData,
    });
    // opens a "network" socket between the ports/endpoints of the two services,
    //    POST is a HTTP POST request
    //    we pass it formData obj which is the the file user selected to send over to backend
    //    as is with async, we can put this on await for backend service processing

    const data = await response.json();
    // once the response is recieved, we will contain the info in json obj 'data'

    if(response.ok){  //  HTTP status code should return 200 for good, 400/500 errors for bad
      setUploadStatus(`Success! File '${data.filename}' ingested by FastAPI.`); //if the file is loaded properly, we display so, otherwise...
      setLastUploadedName(uploadFile.name); //  store only the last file (assume that user doesn't know that they just uploaded it)
    }else{  //  let the user know that there was an issue and reset the UploadStatus string displayed [` backticks for format]
      setUploadError(`Upload failed: ${data.detail || "Server error"}`);
      setUploadStatus("");
    }
}catch (err){ //  this will catch network-level failures, ie the passing from front to backend (try/catch block duh)
  console.error("API connection error:", err);
  setUploadError("Could not connect to FastAPI server on http://127.0.0.1:8000");
  setUploadStatus("");
}finally{ //  runs no matter success or failure, we should set IsUploading back to false
  setIsUploading(false);
}

};

  const addEntry = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const req = Number(requests), stu = Number(students), lbs = Number(pounds);
    if (!week || !requests.trim() || !students.trim() || !pounds.trim() ||
        !Number.isInteger(req) || req < 0 || !Number.isInteger(stu) || stu < 0 ||
        !Number.isFinite(lbs) || lbs < 0) {
      setError("Enter a week and valid nonnegative values."); return;
    }
    if (stu > req) { setError("Unique students cannot exceed requests."); return; }
    if (entries.some((entry) => entry.week_start === week)) {
      setError("That week is already in this browser session."); return;
    }
    setEntries((before) => [{ week_start: week, total_requests: req, unique_students: stu, food_pounds: lbs }, ...before]
      .sort((a, b) => b.week_start.localeCompare(a.week_start)));
    setWeek(""); setRequests(""); setStudents(""); setPounds(""); setError("");
  };
  return <div>
    <h1 className="page-title">Weekly Data Entry</h1>

    {/* NEW CARD: FastAPI Backend Ingestion, Lewis was here*/}
    <Card title="Upload CSV Dataset to API Backend">
      <form onSubmit={handleDatasetUpload} className="entry-form">
        <label>
          Select CSV File (.csv)
          <input 
            type="file" 
            accept=".csv" 
            onChange={handleFileSelect} 
          />
        </label>

        {/* Pre-Upload Metrics Summary */}
        {fileMetrics && (
              <div style={{ background: "#1a1a1a", padding: "10px", borderRadius: "6px", margin: "10px 0" }}>
                <p style={{ margin: 0, fontSize: "0.9rem", color: "#ccc" }}>
                  📄 <strong>{fileMetrics.name}</strong> ({fileMetrics.sizeKb} KB) — <strong>{fileMetrics.rowCount}</strong> estimated data rows
                </p>
              </div>
          )}

          {/* Dedicated CSV upload error display */}
          {uploadError && <p className="error-message" role="alert">{uploadError}</p>}

          <button type="submit" style={smallBtn} disabled={isUploading || !uploadFile}>
            {isUploading ? "Uploading..." : "Upload to Backend"}
          </button>
        </form>
        {uploadStatus && <p style={{ color: "#4CAF50", marginTop: "10px", fontWeight: "bold" }}>{uploadStatus}</p>}
      </Card>

    <Card title="Add aggregate weekly metrics">
      <form onSubmit={addEntry} className="entry-form">
        <label>Week start<input type="date" value={week} onChange={(e) => setWeek(e.target.value)} required /></label>
        <label>Total requests<input type="number" min="0" step="1" value={requests} onChange={(e) => setRequests(e.target.value)} required /></label>
        <label>Unique students<input type="number" min="0" step="1" value={students} onChange={(e) => setStudents(e.target.value)} required /></label>
        <label>Food distributed (lb)<input type="number" min="0" step="0.01" value={pounds} onChange={(e) => setPounds(e.target.value)} required /></label>
        {error && <p className="error-message" role="alert">{error}</p>}
        <button type="submit" style={smallBtn}>Add to preview</button>
      </form>
    </Card>
    <Card title="Session preview">
      {entries.length === 0 ? <p>No entries yet.</p> :
        <div className="table-scroll"><table className="data-table">
          <thead><tr><th>Week</th><th>Requests</th><th>Students</th><th>Food (lb)</th></tr></thead>
          <tbody>{entries.map((entry) => <tr key={entry.week_start}>
            <td>{entry.week_start}</td><td>{entry.total_requests}</td><td>{entry.unique_students}</td>
            <td>{entry.food_pounds.toFixed(2)}</td>
          </tr>)}</tbody>
        </table></div>}
    </Card>
  </div>;
};
export default DataEntry;
