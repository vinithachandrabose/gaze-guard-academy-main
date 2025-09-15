import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import dotenv from 'dotenv';
import { getDb } from './db.mjs';
import { ObjectId } from 'mongodb';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

// Health check with MongoDB connection test
app.get('/api/health', async (_req, res) => {
  try {
    const db = await getDb();
    // ping by listing collections (lightweight)
    const collections = await db.listCollections().toArray();
    res.json({ 
      ok: true, 
      message: 'MongoDB connected successfully',
      collections: collections.length,
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    console.error('MongoDB health check failed:', err);
    res.status(500).json({ 
      ok: false, 
      error: String(err),
      message: 'MongoDB connection failed'
    });
  }
});

// Example: students list (placeholder schema to match current UI expectations)
app.get('/api/students', async (_req, res) => {
  try {
    const db = await getDb();
    const students = await db.collection('students').find({}).limit(100).toArray();
    res.json(students);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

// Save attention data from student dashboard
app.post('/api/attention', async (req, res) => {
  try {
    const payload = req.body || {};
    const db = await getDb();
    
    const attentionRecord = {
      roll_number: payload.studentId, // Using studentId as roll_number for now
      session_id: payload.sessionId || `session_${Date.now()}`,
      attention_score: payload.attentionScore,
      gaze_status: payload.gazeStatus,
      eye_openness: payload.eyeOpenness,
      head_pose: payload.headPose,
      confidence: payload.confidence,
      timestamp: new Date(),
      created_at: new Date()
    };
    
    const result = await db.collection('attention_data').insertOne(attentionRecord);
    res.json({ 
      success: true, 
      insertedId: result.insertedId,
      message: 'Attention data saved successfully'
    });
  } catch (err) {
    console.error('Error saving attention data:', err);
    res.status(500).json({ error: String(err) });
  }
});

// Get attention data for a student
app.get('/api/attention/:rollNumber', async (req, res) => {
  try {
    const { rollNumber } = req.params;
    const db = await getDb();
    
    const attentionData = await db.collection('attention_data')
      .find({ roll_number: rollNumber })
      .sort({ timestamp: -1 })
      .limit(100)
      .toArray();
    
    res.json(attentionData);
  } catch (err) {
    console.error('Error fetching attention data:', err);
    res.status(500).json({ error: String(err) });
  }
});

// Create a new class with unique code
app.post('/api/class', async (req, res) => {
  try {
    const { teacherId, className, subject } = req.body;
    const db = await getDb();
    
    // Generate unique 6-character class code
    const classCode = Math.random().toString(36).substring(2, 8).toUpperCase();
    
    const newClass = {
      teacher_id: teacherId,
      class_name: className,
      subject: subject,
      class_code: classCode,
      status: 'active',
      created_at: new Date()
    };
    
    const result = await db.collection('classes').insertOne(newClass);
    res.json({ 
      success: true, 
      classId: result.insertedId,
      classCode: classCode,
      message: 'Class created successfully'
    });
  } catch (err) {
    console.error('Error creating class:', err);
    res.status(500).json({ error: String(err) });
  }
});

// Get classes for a specific teacher
app.get('/api/classes', async (req, res) => {
  try {
    const { teacherId } = req.query;
    const db = await getDb();
    
    const classes = await db.collection('classes')
      .find({ teacher_id: teacherId, status: 'active' })
      .sort({ created_at: -1 })
      .toArray();
    
    res.json(classes);
  } catch (err) {
    console.error('Error fetching teacher classes:', err);
    res.status(500).json({ error: String(err) });
  }
});

// Join class with class code
app.post('/api/class/join', async (req, res) => {
  try {
    const { classCode, studentId, rollNumber, studentName } = req.body;
    const db = await getDb();
    
    if (!classCode || !studentId || !rollNumber || !studentName) {
      console.log('Missing required fields:', { classCode, studentId, rollNumber, studentName });
      return res.status(400).json({ error: 'Missing required fields' });
    }

    console.log('Student joining class:', { classCode, studentId, rollNumber, studentName });
    
    // Find class by code
    const classDoc = await db.collection('classes').findOne({ class_code: classCode, status: 'active' });
    if (!classDoc) {
      console.log('Class not found for code:', classCode);
      return res.status(404).json({ error: 'Invalid class code' });
    }
    
    console.log('Found class:', classDoc);
    
    // Check if student already enrolled
    const existingEnrollment = await db.collection('class_enrollments').findOne({
      class_id: classDoc._id,
      roll_number: rollNumber // Changed from student_id to roll_number for consistency
    });
    
    if (existingEnrollment) {
      console.log('Student already enrolled:', existingEnrollment);
      return res.status(400).json({ error: 'Student already enrolled in this class' });
    }
    
    // Enroll student
    const enrollment = {
      class_id: classDoc._id,
      roll_number: rollNumber,
      student_name: studentName,
      enrolled_at: new Date(),
      status: 'active'
    };
    
    console.log('Creating enrollment:', enrollment); // Debug log
    
    const result = await db.collection('class_enrollments').insertOne(enrollment);
    console.log('Enrollment created:', result.insertedId); // Debug log
    
    res.json({ 
      success: true, 
      enrollmentId: result.insertedId,
      message: 'Successfully joined class'
    });
  } catch (err) {
    console.error('Error joining class:', err);
    res.status(500).json({ error: String(err) });
  }
});

// Get students for a specific class
app.get('/api/class/:classId/students', async (req, res) => {
  try {
    const { classId } = req.params;
    const db = await getDb();
    
    console.log('Fetching students for class ID:', classId); // Debug log
    
    const students = await db.collection('class_enrollments')
      .aggregate([
        // Convert string classId to ObjectId and match active enrollments
        { $match: { 
          class_id: new ObjectId(classId), 
          status: 'active' 
        }},
        // Sort attention data by timestamp to get latest
        { $lookup: {
          from: 'attention_data',
          let: { rollNumber: '$roll_number' },
          pipeline: [
            { $match: { $expr: { $eq: ['$roll_number', '$$rollNumber'] }}},
            { $sort: { timestamp: -1 }},
            { $limit: 1 }
          ],
          as: 'attention'
        }},
        { $project: {
          _id: { $toString: '$_id' },
          roll_number: 1,
          student_name: 1,
          enrolled_at: 1,
          latest_attention: { $arrayElemAt: ['$attention', 0] }
        }}
      ]).toArray();
    
    console.log('Found students:', students.length, students); // Debug log
    res.json(students);
  } catch (err) {
    console.error('Error fetching class students:', err);
    res.status(500).json({ error: String(err) });
  }
});

// Create or update student session
app.post('/api/session', async (req, res) => {
  try {
    const { studentId, rollNumber, classCode } = req.body;
    const db = await getDb();
    
    // Find class by code
    let classId = null;
    if (classCode) {
      const classDoc = await db.collection('classes').findOne({ class_code: classCode, status: 'active' });
      if (classDoc) {
        classId = classDoc._id;
      }
    }
    
    const session = {
      student_id: studentId,
      roll_number: rollNumber,
      class_id: classId,
      started_at: new Date(),
      status: 'active',
      created_at: new Date()
    };
    
    const result = await db.collection('student_sessions').insertOne(session);
    res.json({ 
      success: true, 
      sessionId: result.insertedId,
      message: 'Session created successfully'
    });
  } catch (err) {
    console.error('Error creating session:', err);
    res.status(500).json({ error: String(err) });
  }
});

const port = process.env.PORT || 5174;
app.listen(port, () => {
  console.log(`API server listening on http://localhost:${port}`);
});


