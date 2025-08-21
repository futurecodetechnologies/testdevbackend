const express = require("express");
const mysql = require("mysql2");
const multer = require("multer");
const cors = require("cors");
const path = require("path");

const app = express();
app.use(cors());
app.use(express.json());
app.use("/uploads", express.static("uploads")); // serve uploaded files

// Database connection
const db = mysql.createConnection({
  host: "localhost",
  user: "root",     
  password: "",     
  database: "file_app"
});

// Multer setup for file storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "uploads/"),
  filename: (req, file, cb) =>
    cb(null, Date.now() + "-" + file.originalname)
});
const upload = multer({ storage });


// Register
app.post("/register", (req, res) => {
  const { username, password } = req.body;
  db.query(
    "INSERT INTO users (username, password) VALUES (?, ?)",
    [username, password],
    (err, result) => {
      if (err) return res.status(500).json({ error: err });
      res.json({ message: "User registered successfully!" });
    }
  );
});

// Login
app.post("/login", (req, res) => {
  const { username, password } = req.body;
  db.query(
    "SELECT * FROM users WHERE username = ? AND password = ?",
    [username, password],
    (err, results) => {
      if (err) return res.status(500).json({ error: err });
      if (results.length === 0)
        return res.status(401).json({ message: "Invalid credentials" });

      res.json({ message: "Login successful", user: results[0] });
    }
  );
});

// Upload File
app.post("/upload/:user_id", upload.single("file"), (req, res) => {
  const userId = req.params.user_id;
  const file = req.file;

  if (!file) return res.status(400).json({ message: "No file uploaded" });

  db.query(
    "INSERT INTO files (user_id, file_name, original_name, file_type, file_size, file_path) VALUES (?, ?, ?, ?, ?, ?)",
    [
      userId,
      file.filename,
      file.originalname,
      file.mimetype.includes("pdf") ? "pdf" : "png",
      file.size,
      file.path
    ],
    (err, result) => {
      if (err) return res.status(500).json({ error: err });
      res.json({ message: "File uploaded successfully!" });
    }
  );
});

// List User's Files
app.get("/files/:user_id", (req, res) => {
  const { user_id } = req.params;
  db.query(
    "SELECT * FROM files WHERE user_id = ?",
    [user_id],
    (err, results) => {
      if (err) return res.status(500).json({ error: err });
      res.json(results);
    }
  );
});

// Download File 
app.get("/download/:user_id/:file_id", (req, res) => {
  const { user_id, file_id } = req.params;
  db.query(
    "SELECT * FROM files WHERE file_id = ? AND user_id = ?",
    [file_id, user_id],
    (err, results) => {
      if (err) return res.status(500).json({ error: err });
      if (results.length === 0)
        return res.status(403).json({ message: "Unauthorized or file not found" });

      const file = results[0];
      // Log the download
      db.query(
        "INSERT INTO downloads (user_id, file_id) VALUES (?, ?)",
        [user_id, file_id]
      );
      res.download(path.resolve(file.file_path), file.original_name);
    }
  );
});

// Start server
app.listen(5000, () => console.log("Server running on http://localhost:5000"));
