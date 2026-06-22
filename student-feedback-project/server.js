require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const multer = require('multer');
const path = require('path');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/student_feedback_db";

mongoose.connect(MONGO_URI)
    .then(() => console.log("🎉 Advanced Database Engine Connected Successfully!"))
    .catch((err) => console.error("❌ Database connection error:", err));

// --- MULTER DISK STORAGE ENGINE TRACKER ---
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/');
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + path.extname(file.originalname));
    }
});
const upload = multer({ storage: storage });


// --- 1. STUDENT PROFILE DATA SCHEMA ---
const studentSchema = new mongoose.Schema({
    admissionNo: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    password: { type: String, required: true },
    department: { type: String, required: true },
    semester: { type: String, required: true },
    profilePic: { type: String, default: '' }
});
const Student = mongoose.model('Student', studentSchema);


// --- 2. EVALUATIVE FEEDBACK TRACKING SCHEMA ---
const feedbackSchema = new mongoose.Schema({
    studentId: { type: String, required: true },
    studentName: { type: String }, 
    isAnonymous: { type: Boolean, default: false },
    department: { type: String, required: true }, 
    semester: { type: String, required: true },
    teacherRating: { type: Number, min: 1, max: 5, required: true },
    infrastructureRating: { type: Number, min: 1, max: 5, required: true },
    comments: { type: String, required: true },
    status: { type: String, default: 'Pending Review' },
    createdAt: { type: Date, default: Date.now }
});
const Feedback = mongoose.model('Feedback', feedbackSchema);


// --- ROUTING ENGINE ---

// Account Registration Endpoint
app.post('/api/student/register', async (req, res) => {
    try {
        const { admissionNo, name, password, department, semester } = req.body;
        
        if (!admissionNo || !name || !password) {
            return res.status(400).json({ error: "Missing required registration inputs!" });
        }

        const exists = await Student.findOne({ admissionNo });
        if (exists) return res.status(400).json({ error: "Admission Number already registered!" });

        const hashedPassword = await bcrypt.hash(password, 10);

        const newStudent = new Student({ admissionNo, name, password: hashedPassword, department, semester });
        await newStudent.save();
        res.status(201).json({ message: "Registration successful!" });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Student Session Authentication Login Endpoint
app.post('/api/student/login', async (req, res) => {
    try {
        const { admissionNo, password } = req.body;
        const student = await Student.findOne({ admissionNo });
        if (!student) return res.status(404).json({ error: "Student account not found!" });

        const match = await bcrypt.compare(password, student.password);
        if (!match) return res.status(400).json({ error: "Incorrect password entry!" });

        res.status(200).json({ message: "Login successful!", student });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Update Profile & Process Image File Upload
app.put('/api/student/profile/:admissionNo', upload.single('profilePic'), async (req, res) => {
    try {
        const { name, department, semester } = req.body;
        let updateData = { name, department, semester };

        if (req.file) {
            updateData.profilePic = `/uploads/${req.file.filename}`;
        }

        const updatedStudent = await Student.findOneAndUpdate(
            { admissionNo: req.params.admissionNo }, 
            updateData, 
            { new: true }
        );
        res.status(200).json({ message: "Profile synchronized!", student: updatedStudent });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Submit New Feedback Form
app.post('/api/feedback', async (req, res) => {
    try {
        const newFeedback = new Feedback(req.body);
        await newFeedback.save();
        res.status(201).json({ message: "Feedback saved!" });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// UPGRADED: Extract All System Submissions + Relational Student Profile Photo Lookup
app.get('/api/feedback/admin', async (req, res) => {
    try {
        const data = await Feedback.aggregate([
            {
                $lookup: {
                    from: "students",
                    localField: "studentId",
                    foreignField: "admissionNo",
                    as: "studentProfile"
                }
            },
            {
                $addFields: {
                    profilePic: { $arrayElemAt: ["$studentProfile.profilePic", 0] }
                }
            },
            { $sort: { createdAt: -1 } }
        ]);

        const sanitizedData = data.map(item => {
            if (item.isAnonymous) {
                return { ...item, studentId: "ANONYMOUS", studentName: "Anonymous Student", profilePic: "" };
            }
            return item;
        });
        res.status(200).json(sanitizedData);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Update Complaint Lifecycle Tracking Status
app.put('/api/feedback/status/:id', async (req, res) => {
    try {
        const { status } = req.body;
        await Feedback.findByIdAndUpdate(req.params.id, { status });
        res.status(200).json({ message: "Status tracked successfully!" });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Delete Feedback Log entry
app.delete('/api/feedback/:id', async (req, res) => {
    try {
        await Feedback.findByIdAndDelete(req.params.id);
        res.status(200).json({ message: "Record removed." });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.get('/', (req, res) => {
    res.send("Polytechnic Infrastructure Engine Node Core is Live.");
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`🚀 Server running smoothly on port ${PORT}`);
});