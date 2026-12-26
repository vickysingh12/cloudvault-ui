import { useState } from "react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:4000";

export default function App() {
  const [file, setFile] = useState(null);
  const [status, setStatus] = useState("");
  const [uploadedFiles, setUploadedFiles] = useState([]);

  async function handleUpload() {
    if (!file) return;
    setStatus("Requesting signed URL...");

    try {
      const contentType = file.type || "application/octet-stream";

      // 1. Ask Node API for a 60-second pre-signed PUT URL
      const res = await fetch(`${API_URL}/api/upload-url`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fileName: file.name, contentType }),
      });

      if (!res.ok) throw new Error("Failed to get upload URL");
      const { uploadUrl, key } = await res.json();

      // 2. Upload file bytes directly from the browser to private S3
      setStatus("Uploading directly to S3...");
      const putRes = await fetch(uploadUrl, {
        method: "PUT",
        headers: { "Content-Type": contentType },
        body: file,
      });

      if (!putRes.ok) throw new Error(`S3 upload failed (${putRes.status})`);

      setUploadedFiles((prev) => [{ name: file.name, key }, ...prev]);
      setFile(null);
      setStatus("Upload complete.");
    } catch (err) {
      console.error(err);
      setStatus(`Error: ${err.message}`);
    }
  }

  async function handleOpen(key) {
    const res = await fetch(
      `${API_URL}/api/download-url?key=${encodeURIComponent(key)}`
    );
    const { downloadUrl } = await res.json();
    window.open(downloadUrl, "_blank", "noopener,noreferrer");
  }

  return (
    <div style={{ maxWidth: 520, margin: "40px auto", fontFamily: "sans-serif" }}>
      <h1>CloudVault</h1>
      <input type="file" onChange={(e) => setFile(e.target.files?.[0] || null)} />
      <button onClick={handleUpload} disabled={!file} style={{ marginLeft: 12 }}>
        Upload to S3
      </button>

      {status && <p>{status}</p>}

      <ul>
        {uploadedFiles.map((item) => (
          <li key={item.key} style={{ marginBottom: 8 }}>
            {item.name}{" "}
            <button onClick={() => handleOpen(item.key)}>Open private file</button>
          </li>
        ))}
      </ul>
    </div>
  );
}