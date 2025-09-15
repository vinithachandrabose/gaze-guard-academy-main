# 🎓 Gaze Guard Academy - Project Index

## 📋 Project Overview

**Gaze Guard Academy** is a real-time student engagement monitoring system that uses computer vision and AI to track student attention during online learning sessions. The system provides teachers with live insights into student engagement levels and helps students maintain focus through real-time feedback.

## 🚀 Current Status

- **Frontend**: ✅ React + TypeScript + Vite running on port 8081
- **Backend**: ✅ Express.js + MongoDB running on port 5174
- **Database**: ✅ MongoDB connected and operational
- **Face Detection**: ✅ MediaPipe FaceMesh integration complete
- **Real-time Monitoring**: ✅ Live attention tracking with MongoDB storage
- **Class Management**: ✅ Class code system with student enrollment

## 🏗️ Architecture

### Frontend Stack
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite 5.4.19
- **UI Components**: shadcn/ui + Radix UI + Tailwind CSS
- **State Management**: React Hooks + Context
- **Real-time**: MediaPipe FaceMesh for face detection
- **Styling**: Tailwind CSS with custom design system

### Backend Stack
- **Runtime**: Node.js with ES modules
- **Framework**: Express.js 4.19.2
- **Database**: MongoDB 6.8.0 with native driver
- **Middleware**: CORS, JSON parsing, Morgan logging
- **Environment**: dotenv for configuration

### Database Schema
```javascript
// Collections in MongoDB
attention_data: {
  student_id: String,
  session_id: String,
  attention_score: Number,
  gaze_status: String,
  eye_openness: Number,
  head_pose: Object,
  confidence: Number,
  timestamp: Date
}

classes: {
  teacher_id: String,
  class_name: String,
  subject: String,
  class_code: String,
  status: String,
  created_at: Date
}

class_enrollments: {
  class_id: ObjectId,
  student_id: String,
  roll_number: String,
  student_name: String,
  enrolled_at: Date,
  status: String
}

student_sessions: {
  student_id: String,
  roll_number: String,
  class_id: ObjectId,
  started_at: Date,
  status: String,
  created_at: Date
}
```

## 🔧 Core Features

### 1. Real-Time Face Detection & Attention Tracking
- **Technology**: MediaPipe FaceMesh
- **Metrics Tracked**:
  - Eye openness (blink detection)
  - Head pose (yaw, pitch, roll)
  - Gaze direction
  - Attention score (0-100%)
- **Update Frequency**: Every 3 seconds
- **Storage**: MongoDB with timestamps

### 2. Class Management System
- **Class Creation**: Teachers generate unique 6-character codes
- **Student Enrollment**: Students join via class codes
- **Real-time Updates**: Live student monitoring
- **Session Tracking**: Individual learning sessions

### 3. Teacher Dashboard
- **Live Student Monitoring**: Real-time engagement data
- **Class Management**: Create, view, and manage classes
- **Engagement Analytics**: 
  - Individual student scores
  - Class-wide statistics
  - Alert tracking
  - Focus streaks
- **Auto-refresh**: Every 10 seconds
- **Export Reports**: JSON format with engagement data

### 4. Student Dashboard
- **Camera Integration**: Webcam with MediaPipe overlay
- **Real-time Feedback**: Live attention score display
- **Session Tracking**: Time active, focus streaks, alerts
- **MongoDB Integration**: Automatic data storage

## 📁 File Structure

```
gaze-guard-academy-main/
├── src/
│   ├── components/
│   │   ├── AuthPage.tsx          # Login/authentication
│   │   ├── StudentDashboard.tsx  # Student monitoring interface
│   │   ├── TeacherDashboard.tsx  # Teacher monitoring interface
│   │   └── ui/                   # shadcn/ui components
│   ├── hooks/
│   │   └── useFaceDetection.ts   # MediaPipe integration hook
│   ├── integrations/
│   │   └── supabase/             # Legacy Supabase (unused)
│   ├── lib/
│   │   └── utils.ts              # Utility functions
│   ├── App.tsx                   # Main application component
│   └── main.tsx                  # Application entry point
├── server/
│   ├── index.mjs                 # Express.js backend server
│   └── db.mjs                    # MongoDB connection module
├── public/                        # Static assets
├── package.json                   # Dependencies and scripts
├── vite.config.ts                 # Vite configuration with proxy
└── tailwind.config.ts            # Tailwind CSS configuration
```

## 🔌 API Endpoints

### Backend API (Port 5174)
```javascript
// Health Check
GET /api/health                    # MongoDB connection status

// Class Management
POST /api/class                    # Create new class
POST /api/class/join              # Student join class
GET /api/class/:classId/students  # Get enrolled students

// Student Sessions
POST /api/session                  # Create student session

// Attention Data
POST /api/attention                # Save attention data
GET /api/attention/:studentId     # Get student attention history
```

### Frontend Proxy Configuration
```typescript
// vite.config.ts
proxy: {
  '/api': {
    target: 'http://localhost:5174',
    changeOrigin: true,
    rewrite: (path) => path.replace(/^\/api/, '')
  }
}
```

## 🎯 Key Algorithms

### Attention Score Calculation
```typescript
// Base score: 100
let attentionScore = 100;

// Eye closure penalties
if (avgEyeOpenness < 0.015) attentionScore -= 20;
else if (avgEyeOpenness < 0.025) attentionScore -= 10;

// Head pose penalties
const yawPenalty = Math.abs(headYaw) * 25;
const pitchPenalty = Math.abs(headPitch) * 20;
const rollPenalty = Math.abs(headRoll) * 15;

attentionScore -= Math.min(yawPenalty + pitchPenalty + rollPenalty, 25);

// Gaze status thresholds
if (attentionScore < 20) gazeStatus = 'away';
else if (attentionScore < 50) gazeStatus = 'distracted';
else gazeStatus = 'focused';
```

### Face Landmark Analysis
- **Eye Detection**: Points 33, 263 (centers), 159, 145, 386, 374 (borders)
- **Head Pose**: Nose (point 1) + eye positions for yaw/pitch/roll
- **Confidence**: MediaPipe tracking confidence (0.5+ threshold)

## 🚀 Development Workflow

### Available Scripts
```json
{
  "dev": "vite",                    # Frontend only
  "dev:server": "node server/index.mjs",  # Backend only
  "dev:all": "concurrently -n api,web -c magenta,cyan \"npm:dev:server\" \"npm:dev\"",
  "build": "vite build",
  "preview": "vite preview"
}
```

### Environment Variables
```bash
# .env file (create manually)
MONGODB_URI=mongodb://127.0.0.1:27017
MONGODB_DB=gaze_guard
PORT=5174
```

### Dependencies
```json
{
  "dependencies": {
    "@mediapipe/face_mesh": "^0.4.1633559619",
    "@mediapipe/camera_utils": "^0.3.1675466862",
    "express": "^4.19.2",
    "mongodb": "^6.8.0",
    "react": "^18.2.0",
    "typescript": "^5.0.2"
  },
  "devDependencies": {
    "concurrently": "^8.2.2",
    "vite": "^5.4.19",
    "@vitejs/plugin-react-swc": "^3.6.0"
  }
}
```

## 📊 Data Flow

### Student Login Flow
1. Student enters roll number + class code
2. System validates class code
3. Student enrolled in class
4. Session created in MongoDB
5. Camera activated with MediaPipe
6. Attention data sent to MongoDB every 3 seconds

### Teacher Monitoring Flow
1. Teacher creates class → Gets unique code
2. Teacher shares code with students
3. Students join automatically
4. Real-time data appears in dashboard
5. Auto-refresh every 10 seconds
6. Manual refresh with "View Class" button

## 🔒 Security Features

- **CORS Protection**: Backend configured with CORS middleware
- **Input Validation**: Server-side validation of all requests
- **Database Isolation**: Separate collections for different data types
- **Session Management**: Unique session IDs for each student session

## 📈 Performance Optimizations

- **MediaPipe CDN**: External CDN for face detection models
- **MongoDB Indexing**: Efficient queries with proper indexing
- **Real-time Updates**: Optimized refresh intervals (3s for students, 10s for teachers)
- **Lazy Loading**: MediaPipe models loaded on demand

## 🐛 Known Issues & Solutions

### 1. PowerShell cat Command Issue
- **Problem**: `npm run dev | cat` fails on Windows PowerShell
- **Solution**: Use `npm run dev:all` instead

### 2. Port Conflicts
- **Problem**: Port 8080 already in use
- **Solution**: Vite automatically finds next available port (8081, 8082, etc.)

### 3. MongoDB Connection
- **Problem**: Database connection failures
- **Solution**: Ensure MongoDB is running and `.env` file is configured

## 🚧 Future Enhancements

### Planned Features
- [ ] **Advanced Analytics**: Engagement trends, performance reports
- [ ] **Multi-class Support**: Teachers managing multiple classes
- [ ] **Notification System**: Real-time alerts for low engagement
- [ ] **Data Export**: CSV/Excel reports with charts
- [ ] **Mobile Responsiveness**: Better mobile experience
- [ ] **Offline Support**: Local storage when connection lost

### Technical Improvements
- [ ] **WebSocket Integration**: Real-time bidirectional communication
- [ ] **Redis Caching**: Improved performance for frequent queries
- [ ] **Authentication**: JWT-based user authentication
- [ ] **Rate Limiting**: API request throttling
- [ ] **Error Monitoring**: Comprehensive error tracking

## 📚 Usage Instructions

### For Teachers
1. Login with teacher credentials
2. Click "Create Class" to generate class code
3. Share the 6-character code with students
4. Monitor real-time student engagement
5. Use "View Class" button to refresh data
6. Export reports as needed

### For Students
1. Login with roll number + class code
2. Allow camera access when prompted
3. Position face in camera view
4. Maintain focus to improve engagement score
5. Monitor real-time feedback

### For Developers
1. Clone repository
2. Install dependencies: `npm install`
3. Create `.env` file with MongoDB details
4. Start development: `npm run dev:all`
5. Access frontend: http://localhost:8081
6. Backend API: http://localhost:5174

## 🔍 Troubleshooting

### Common Issues
1. **Camera Not Working**: Check browser permissions and HTTPS requirement
2. **Face Detection Failing**: Ensure good lighting and face visibility
3. **MongoDB Connection Error**: Verify MongoDB service is running
4. **Port Already in Use**: Kill existing processes or use different ports

### Debug Commands
```bash
# Check MongoDB connection
curl http://localhost:5174/api/health

# View server logs
npm run dev:server

# Check frontend
npm run dev
```

## 📞 Support & Documentation

- **MediaPipe Documentation**: https://mediapipe.dev/
- **MongoDB Driver**: https://mongodb.github.io/node-mongodb-native/
- **Express.js**: https://expressjs.com/
- **React + TypeScript**: https://react.dev/learn/typescript

---

**Last Updated**: December 2024  
**Version**: 1.0.0  
**Status**: Production Ready with Real-time Monitoring  
**Maintainer**: Development Team
