import { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { 
  Eye, 
  EyeOff, 
  Camera, 
  CameraOff, 
  Award, 
  AlertTriangle, 
  Volume2, 
  VolumeX,
  LogOut,
  Brain,
  Target,
  Zap
} from 'lucide-react';
import { useFaceDetection } from '@/hooks/useFaceDetection';

interface StudentDashboardProps {
  studentData: { rollNumber: string; classCode?: string };
  onLogout: () => void;
}

export default function StudentDashboard({ studentData, onLogout }: StudentDashboardProps) {
  const [alertsCount, setAlertsCount] = useState(0);
  const [sessionTime, setSessionTime] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [streak, setStreak] = useState(12);
  
  const alertAudioRef = useRef<HTMLAudioElement>(null);
  
  // Real face detection hook
  const {
    isInitialized,
    detectionResult,
    startDetection,
    stopDetection,
    videoRef,
    canvasRef
  } = useFaceDetection();
  
  // Use real detection results
  const { isDetected, attentionScore, gazeStatus } = detectionResult;
  const isWebcamActive = isDetected;

  // Create student session when component mounts
  useEffect(() => {
    const createSession = async () => {
      try {
        const response = await fetch('/api/session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            studentId: studentData.rollNumber,
            rollNumber: studentData.rollNumber,
            classCode: studentData.classCode
          })
        });
        
        if (response.ok) {
          const data = await response.json();
          console.log('Session created:', data.message);
        }
      } catch (error) {
        console.error('Error creating session:', error);
      }
    };
    
    createSession();
  }, [studentData.rollNumber]);

  // Real-time attention tracking with MediaPipe and MongoDB
  useEffect(() => {
    if (!isInitialized) return;
    
    const interval = setInterval(async () => {
      // Update session time
      setSessionTime(prev => prev + 1);
      
      // Save attention data to MongoDB every 3 seconds
      if (detectionResult.isDetected) {
        try {
          await fetch('/api/attention', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              studentId: studentData.rollNumber,
              sessionId: `session_${Date.now()}`,
              attentionScore: detectionResult.attentionScore,
              gazeStatus: detectionResult.gazeStatus,
              eyeOpenness: detectionResult.eyeOpenness,
              headPose: detectionResult.headPose,
              confidence: detectionResult.confidence
            })
          });
        } catch (error) {
          console.error('Error saving attention data:', error);
        }
      }
      
      // Handle alerts based on real detection
      if (gazeStatus === 'away' && soundEnabled) {
        playAlert();
        setAlertsCount(prev => prev + 1);
      }
      
      // Update streak based on real attention
      if (gazeStatus === 'focused') {
        setStreak(prev => prev + 1);
      } else {
        setStreak(prev => Math.max(0, prev - 1));
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [isInitialized, gazeStatus, soundEnabled, detectionResult, studentData.rollNumber]);

  // Start webcam with face detection
  const startWebcam = async () => {
    try {
      await startDetection();
    } catch (error) {
      console.error('Error starting face detection:', error);
    }
  };

  // Stop webcam and face detection
  const stopWebcam = () => {
    stopDetection();
  };

  const playAlert = () => {
    if (alertAudioRef.current) {
      alertAudioRef.current.play().catch(console.error);
    }
  };

  const getEngagementColor = () => {
    if (attentionScore >= 80) return 'text-secondary';
    if (attentionScore >= 60) return 'text-warning';
    return 'text-destructive';
  };

  const getGazeStatusInfo = () => {
    switch (gazeStatus) {
      case 'focused':
        return { icon: Eye, color: 'text-secondary', label: 'Focused', bgColor: 'bg-secondary/10' };
      case 'distracted':
        return { icon: EyeOff, color: 'text-warning', label: 'Distracted', bgColor: 'bg-warning/10' };
      case 'away':
        return { icon: AlertTriangle, color: 'text-destructive', label: 'Looking Away', bgColor: 'bg-destructive/10' };
    }
  };

  const statusInfo = getGazeStatusInfo();
  const StatusIcon = statusInfo.icon;

  // Show loading state while MediaPipe initializes
  if (!isInitialized) {
    return (
      <div className="min-h-screen bg-gradient-background flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="text-muted-foreground">Initializing face detection...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-background p-4">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gradient-primary flex items-center justify-center">
            <span className="text-white font-bold">{studentData.rollNumber.charAt(0)}</span>
          </div>
          <div>
            <h1 className="text-2xl font-bold">Learning Session</h1>
            <p className="text-muted-foreground">Roll: {studentData.rollNumber}</p>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setSoundEnabled(!soundEnabled)}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </Button>
          <Button variant="outline" onClick={onLogout}>
            <LogOut className="w-4 h-4 mr-2" />
            Exit
          </Button>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Webcam Feed */}
        <div className="lg:col-span-2 space-y-4">
          <Card className="glass">
            <CardHeader>
              <div className="flex justify-between items-center">
                <CardTitle className="flex items-center gap-2">
                  <Camera className="w-5 h-5" />
                  Live Monitoring
                </CardTitle>
                <div className="flex gap-2">
                  {!isWebcamActive ? (
                    <Button variant="hero" onClick={startWebcam}>
                      <Camera className="w-4 h-4 mr-2" />
                      Start Camera
                    </Button>
                  ) : (
                    <Button variant="outline" onClick={stopWebcam}>
                      <CameraOff className="w-4 h-4 mr-2" />
                      Stop Camera
                    </Button>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="relative aspect-video bg-muted rounded-lg overflow-hidden">
                <video
                  ref={videoRef}
                  autoPlay
                  muted
                  playsInline
                  className="w-full h-full object-cover"
                />
                <canvas
                  ref={canvasRef}
                  className="absolute inset-0 w-full h-full pointer-events-none"
                />
                {!isWebcamActive && (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="text-center space-y-2">
                      <CameraOff className="w-12 h-12 mx-auto text-muted-foreground" />
                      <p className="text-muted-foreground">Camera is off</p>
                    </div>
                  </div>
                )}
                
                {/* Gaze tracking overlay */}
                {isWebcamActive && (
                  <div className="absolute top-4 left-4">
                    <Badge variant="secondary" className={`${statusInfo.bgColor} ${statusInfo.color} border-0`}>
                      <StatusIcon className="w-3 h-3 mr-1" />
                      {statusInfo.label}
                    </Badge>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Alerts */}
          {gazeStatus === 'away' && (
            <Alert className="border-destructive/50 pulse-warning">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription className="text-destructive font-medium">
                Please look at the screen! Your attention is needed to continue learning.
              </AlertDescription>
            </Alert>
          )}
        </div>

        {/* Stats Sidebar */}
        <div className="space-y-4">
          {/* Engagement Score */}
          <Card className="glass">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                <Brain className="w-5 h-5 text-primary" />
                Engagement Score
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                        <div className="text-center">
            <div className={`text-4xl font-bold ${getEngagementColor()}`}>
              {attentionScore}%
            </div>
            <Progress value={attentionScore} className="mt-2" />
            <div className="flex items-center justify-center gap-2 mt-2 text-xs text-muted-foreground">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
              <span>Live to MongoDB</span>
            </div>
          </div>
            </CardContent>
          </Card>

          {/* Session Stats */}
          <Card className="glass">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg">Session Stats</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Time Active</span>
                <span className="font-medium">{Math.floor(sessionTime / 60)}m {sessionTime % 60}s</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Focus Streak</span>
                <div className="flex items-center gap-1">
                  <Zap className="w-4 h-4 text-warning" />
                  <span className="font-medium">{streak}</span>
                </div>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-muted-foreground">Alerts</span>
                <Badge variant={alertsCount > 5 ? "destructive" : "secondary"}>
                  {alertsCount}
                </Badge>
              </div>
            </CardContent>
          </Card>

          {/* Achievement */}
          <Card className="glass bg-gradient-success">
            <CardContent className="pt-6">
              <div className="text-center text-white">
                <Award className="w-8 h-8 mx-auto mb-2" />
                <h3 className="font-semibold">Focus Master</h3>
                <p className="text-sm opacity-90">Maintain 80%+ engagement</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Hidden audio element for alerts */}
      <audio ref={alertAudioRef} preload="auto">
        <source src="data:audio/wav;base64,UklGRnoGAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQoGAACBhYqFbF1fdJivrJBhNjVgodDbq2EcBj+a2/LDciUFLIHO8tiJNwgZaLvt559NEAxQp+PwtmMcBjiR1/LMeSwFJHfH8N2QQAoUXrTp66hVFApGn+DyvmkeBjaGz/CnWxwJQnfA7t2QQAoUXrTp66hVFApGn+DyvmkeBjaGz/CnWxwJQnfA7t2QQAoUXrTp66hVFApGn+DyvmkeBjaGz/CnWxwJQnfA7t2QQAoUXrTp66hVFApGn+DyvmkeBjaGz/CnWxwJQnfA7t2QQAoUXrTp66hVFApGn+DyvmkeBjaGz/CnWxwJQnfA7t2QQAoUXrTp66hVFApGn+DyvmkeBjaGz/CnWxwJQnfA7t2QQAoUXrTp66hVFApGn+DyvmkeBjaGz/CnWxwJQnfA7t2QQAoUXrTp66hVFApGn+DyvmkeBjaGz/CnWxwJQnfA7t2QQAoUXrTp66hVFApGn+DyvmkeBjaGz/CnWxwJQnfA7t2QQAoUXrTp66hVFApGn+DyvmkeBjaGz/CnWxwJQnfA7t2QQAoUXrTp66hVFApGn+DyvmkeBjaGz/CnWxwJQnfA7t2QQAoUXrTp66hVFApGn+DyvmkeBk=" type="audio/wav" />
      </audio>
    </div>
  );
}