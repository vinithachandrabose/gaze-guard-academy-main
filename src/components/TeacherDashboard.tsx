import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Users, 
  Eye, 
  EyeOff, 
  AlertTriangle, 
  Download, 
  RefreshCw, 
  LogOut,
  TrendingUp,
  Clock,
  Target,
  Brain,
  Award
} from 'lucide-react';

interface Student {
  id: string;
  rollNumber: string;
  engagementScore: number;
  status: 'focused' | 'distracted' | 'away' | 'offline';
  sessionTime: number;
  alertsCount: number;
  streak: number;
}

interface TeacherDashboardProps {
  teacherData: { teacherId: string };
  onLogout: () => void;
}

export default function TeacherDashboard({ teacherData, onLogout }: TeacherDashboardProps) {
  const [students, setStudents] = useState<Student[]>([]);
  const [classes, setClasses] = useState<Array<{_id: string, class_code: string, class_name: string, subject: string}>>([]);
  const [classCode, setClassCode] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [currentClassId, setCurrentClassId] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  // Load existing classes for this teacher
  const loadExistingClasses = async () => {
    try {
      const response = await fetch(`http://localhost:5174/api/classes?teacherId=${teacherData.teacherId || 'teacher_001'}`);
      if (response.ok) {
        const data = await response.json();
        setClasses(data);
        // If there are existing classes, show the first one
        if (data.length > 0) {
          const firstClass = data[0];
          setClassCode(firstClass.class_code);
          setCurrentClassId(firstClass._id);
          await fetchStudentsFromClass(firstClass._id);
        }
      }
    } catch (error) {
      console.error('Error loading existing classes:', error);
    }
  };

  // Load existing classes on component mount
  useEffect(() => {
    loadExistingClasses();
  }, []);

  // Create new class
  const createClass = async () => {
    try {
      const response = await fetch('http://localhost:5174/api/class', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          teacherId: teacherData.teacherId || 'teacher_001',
          className: 'My Class',
          subject: 'General'
        })
      });
      
      if (response.ok) {
        const data = await response.json();
        setClassCode(data.classCode);
        setCurrentClassId(data.classId);
        
        // Reload classes list and fetch students
        await loadExistingClasses();
        await fetchStudentsFromClass(data.classId);
      }
    } catch (error) {
      console.error('Error creating class:', error);
    }
  };

  // Switch to a different class
  const switchToClass = async (classId: string, classCode: string) => {
    setCurrentClassId(classId);
    setClassCode(classCode);
    await fetchStudentsFromClass(classId);
  };

  // Fetch students from a specific class
  const fetchStudentsFromClass = async (classId: string) => {
    try {
      setIsLoading(true);
      console.log('Fetching students for class ID:', classId);
      
      const response = await fetch(`http://localhost:5174/api/class/${classId}/students`);
      console.log('Response status:', response.status);
      
      if (response.ok) {
        const data = await response.json();
        console.log('Raw student data from MongoDB:', data);
        
        if (!Array.isArray(data)) {
          console.error('Expected array of students, got:', typeof data);
          setStudents([]);
          return;
        }
        
        const transformedStudents = data.map((student: any) => {
          console.log('Processing student:', student);
          // Handle case where student has no attention data yet
          const hasAttentionData = student.latest_attention && student.latest_attention.attention_score !== undefined;
          
          const transformedStudent = {
            id: student._id,
            rollNumber: student.roll_number,
            engagementScore: hasAttentionData ? Math.round(student.latest_attention.attention_score * 100) : 0,
            status: hasAttentionData ? student.latest_attention.gaze_status : 'offline',
            sessionTime: 0,
            alertsCount: 0,
            streak: 0
          };
          console.log('Transformed student:', transformedStudent);
          return transformedStudent;
        });
        
        console.log('All transformed students:', transformedStudents);
        setStudents(transformedStudents);
        setLastUpdated(new Date());
      } else {
        const errorText = await response.text();
        console.error('Error response:', errorText);
        setStudents([]);
      }
    } catch (error) {
      console.error('Error fetching students from class:', error);
      setStudents([]);
    } finally {
      setIsLoading(false);
    }
  };




      







  const getStatusInfo = (status: Student['status']) => {
    switch (status) {
      case 'focused':
        return { icon: Eye, color: 'text-secondary bg-secondary/10', label: 'Focused' };
      case 'distracted':
        return { icon: EyeOff, color: 'text-warning bg-warning/10', label: 'Distracted' };
      case 'away':
        return { icon: AlertTriangle, color: 'text-destructive bg-destructive/10', label: 'Away' };
      case 'offline':
        return { icon: Users, color: 'text-muted-foreground bg-muted', label: 'Offline' };
    }
  };

  const activeStudents = students.filter(s => s.status !== 'offline');
  const averageEngagement = activeStudents.length > 0 
    ? Math.round(activeStudents.reduce((sum, s) => sum + s.engagementScore, 0) / activeStudents.length)
    : 0;
  const totalAlerts = students.reduce((sum, s) => sum + s.alertsCount, 0);
  const topPerformer = students.length > 0 ? students.reduce((best, current) => 
    current.engagementScore > best.engagementScore ? current : best
  ) : { rollNumber: 'N/A', engagementScore: 0 };

  const downloadReport = () => {
    const reportData = {
      timestamp: new Date().toISOString(),
      teacher: teacherData.teacherId,
      students: students.map(s => ({
        rollNumber: s.rollNumber,
        engagementScore: s.engagementScore,
        sessionTimeMinutes: Math.floor(s.sessionTime / 60),
        alertsCount: s.alertsCount,
        status: s.status
      }))
    };

    const blob = new Blob([JSON.stringify(reportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `engagement-report-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-gradient-background p-4">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold gradient-text">Teacher Dashboard</h1>
          <p className="text-muted-foreground">Classroom monitoring • {teacherData.teacherId}</p>
        </div>
        
        <div className="flex items-center gap-2">
          {classes.length === 0 ? (
            <Button variant="hero" size="sm" onClick={createClass}>
              <Users className="w-4 h-4 mr-2" />
              Create First Class
            </Button>
          ) : (
            <div className="flex items-center gap-2">
              {/* Class Selector */}
              <select 
                className="px-3 py-2 border border-border rounded-lg bg-background text-sm"
                value={currentClassId || ''}
                onChange={(e) => {
                  const selectedClass = classes.find(c => c._id === e.target.value);
                  if (selectedClass) {
                    switchToClass(selectedClass._id, selectedClass.class_code);
                  }
                }}
              >
                <option value="">Select a class...</option>
                {classes.map((cls) => (
                  <option key={cls._id} value={cls._id}>
                    {cls.class_name} ({cls.class_code})
                  </option>
                ))}
              </select>
              
              {/* Current Class Display */}
              {currentClassId && (
                <div className="bg-primary/10 px-3 py-2 rounded-lg">
                  <p className="text-xs text-muted-foreground">Active Class</p>
                  <p className="font-mono font-bold text-primary">{classCode}</p>
                </div>
              )}
              
              {/* Action Buttons */}
              <Button 
                variant="hero" 
                size="sm" 
                onClick={() => currentClassId && fetchStudentsFromClass(currentClassId)}
                disabled={!currentClassId}
              >
                <RefreshCw className="w-4 h-4 mr-2" />
                Refresh
              </Button>
              
              <Button variant="outline" size="sm" onClick={createClass}>
                <Users className="w-4 h-4 mr-2" />
                New Class
              </Button>
            </div>
          )}

          <Button variant="hero" size="sm" onClick={downloadReport}>
            <Download className="w-4 h-4 mr-2" />
            Export Report
          </Button>
          <Button variant="outline" onClick={onLogout}>
            <LogOut className="w-4 h-4 mr-2" />
            Logout
          </Button>
        </div>
      </div>

      {/* Class Card - Shows when a class is selected */}
      {currentClassId ? (
        <Card className="glass mb-6 border-2 border-primary/20">
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2 text-primary">
                  <Users className="w-5 h-5" />
                  {classes.find(c => c._id === currentClassId)?.class_name || 'Active Class'}
                </CardTitle>
                <CardDescription className="text-primary/80">
                  Class Code: <span className="font-mono font-bold">{classCode}</span>
                  {classes.find(c => c._id === currentClassId)?.subject && (
                    <span className="ml-2">• {classes.find(c => c._id === currentClassId)?.subject}</span>
                  )}
                </CardDescription>
              </div>
              <div className="flex items-center gap-2">
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => fetchStudentsFromClass(currentClassId)}
                  disabled={isLoading}
                >
                  <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
                  Refresh
                </Button>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => {
                    console.log('Current students state:', students);
                    console.log('Current class ID:', currentClassId);
                  }}
                >
                  Debug
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-6">
                <div className="text-center space-y-2">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary mx-auto"></div>
                  <p className="text-muted-foreground text-sm">Loading students...</p>
                </div>
              </div>
            ) : students.length === 0 ? (
              <div className="text-center py-6">
                <Users className="w-10 h-10 mx-auto text-muted-foreground mb-3" />
                <p className="text-muted-foreground mb-2">No students have joined yet</p>
                <p className="text-sm text-muted-foreground">
                  Share the class code <span className="font-mono font-bold">{classCode}</span> with students
                </p>
                <div className="mt-4 p-3 bg-muted/30 rounded-lg border border-dashed border-muted-foreground/30">
                  <p className="text-xs text-muted-foreground mb-2">
                    Students will appear here when they join using the class code
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Data is retrieved from MongoDB in real-time
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-sm text-muted-foreground mb-3">
                  <span>{students.length} student(s) enrolled</span>
                  {lastUpdated && (
                    <span>Last updated: {lastUpdated.toLocaleTimeString()}</span>
                  )}
                </div>
                {students.map((student) => {
                  const statusInfo = getStatusInfo(student.status);
                  const StatusIcon = statusInfo.icon;
                  
                  return (
                    <div key={student.id} className="flex items-center justify-between p-3 rounded-lg border border-border/50 hover:bg-muted/20 transition-colors">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-gradient-primary flex items-center justify-center">
                          <span className="text-white font-bold text-xs">
                            {student.rollNumber.slice(-2)}
                          </span>
                        </div>
                        
                        <div>
                          <p className="font-medium text-sm">{student.rollNumber}</p>
                          <div className="flex items-center gap-2 mt-1">
                            <Badge variant="secondary" className={`${statusInfo.color} border-0 text-xs`}>
                              <StatusIcon className="w-3 h-3 mr-1" />
                              {statusInfo.label}
                            </Badge>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-4">
                        <div className="text-center">
                          <p className="text-xs text-muted-foreground">Engagement</p>
                          <div className="flex items-center gap-2">
                            <Progress 
                              value={student.engagementScore} 
                              className="w-16 h-2" 
                            />
                            <span className={`text-xs font-medium ${
                              student.engagementScore >= 80 ? 'text-secondary' :
                              student.engagementScore >= 60 ? 'text-warning' : 'text-destructive'
                            }`}>
                              {student.engagementScore}%
                            </span>
                          </div>
                        </div>

                        <div className="text-center">
                          <p className="text-xs text-muted-foreground">Streak</p>
                          <div className="flex items-center gap-1">
                            <Target className="w-3 h-3 text-accent" />
                            <span className="text-xs font-medium">{student.streak}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      ) : (
        <Card className="glass mb-6 border-2 border-dashed border-muted-foreground/30">
          <CardContent className="py-8">
            <div className="text-center">
              <Users className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground mb-2">No class selected</p>
              <p className="text-sm text-muted-foreground mb-4">
                Select a class from the dropdown above to view student data
              </p>
              <div className="p-3 bg-muted/30 rounded-lg border border-dashed border-muted-foreground/30">
                <p className="text-xs text-muted-foreground">
                  Classes are permanently saved in MongoDB and persist between sessions
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Quick Start Instructions */}
      <Card className="glass mb-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="w-5 h-5" />
            Quick Start Guide
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-3 gap-4 text-sm">
            <div className="text-center p-3 bg-primary/10 rounded-lg">
              <div className="w-8 h-8 bg-primary text-white rounded-full flex items-center justify-center mx-auto mb-2 text-lg font-bold">1</div>
              <p className="font-medium">Create Class</p>
              <p className="text-muted-foreground">Click "New Class" to generate a unique class code</p>
            </div>
            <div className="text-center p-3 bg-primary/10 rounded-lg">
              <div className="w-8 h-8 bg-primary text-white rounded-full flex items-center justify-center mx-auto mb-2 text-lg font-bold">2</div>
              <p className="font-medium">Share Code</p>
              <p className="text-muted-foreground">Share the class code with students</p>
            </div>
            <div className="text-center p-3 bg-primary/10 rounded-lg">
              <div className="w-8 h-8 bg-primary text-white rounded-full flex items-center justify-center mx-auto mb-2 text-lg font-bold">3</div>
              <p className="font-medium">Monitor</p>
              <p className="text-muted-foreground">Select class from dropdown to see enrolled students</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Card className="glass">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-primary/10">
                <Users className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Active Students</p>
                <p className="text-2xl font-bold">{activeStudents.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-secondary/10">
                <TrendingUp className="w-5 h-5 text-secondary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Avg Engagement</p>
                <p className="text-2xl font-bold text-secondary">{averageEngagement}%</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-warning/10">
                <AlertTriangle className="w-5 h-5 text-warning" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Alerts</p>
                <p className="text-2xl font-bold text-warning">{totalAlerts}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-accent/10">
                <Award className="w-5 h-5 text-accent" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Top Performer</p>
                <p className="text-lg font-bold text-accent">{topPerformer.rollNumber}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Alerts */}
      {students.some(s => s.status === 'away') && (
        <Alert className="mb-6 border-destructive/50 pulse-warning">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            <strong>{students.filter(s => s.status === 'away').length} student(s)</strong> need attention! 
            They are currently looking away from the screen.
          </AlertDescription>
        </Alert>
      )}

      {/* Class Summary - Shows when students are enrolled */}
      {students.length > 0 && (
        <Card className="glass mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Brain className="w-5 h-5" />
              Class Summary
            </CardTitle>
            <CardDescription>
              Overview of {students.length} enrolled student(s) in your active class
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="text-center p-4 bg-muted/30 rounded-lg">
                <div className="text-2xl font-bold text-secondary mb-1">
                  {Math.round(students.reduce((sum, s) => sum + s.engagementScore, 0) / students.length)}%
                </div>
                <div className="text-sm text-muted-foreground">Average Engagement</div>
              </div>
              <div className="text-center p-4 bg-muted/30 rounded-lg">
                <div className="text-2xl font-bold text-primary mb-1">
                  {students.filter(s => s.status === 'focused').length}
                </div>
                <div className="text-sm text-muted-foreground">Focused Students</div>
              </div>
              <div className="text-center p-4 bg-muted/30 rounded-lg">
                <div className="text-2xl font-bold text-warning mb-1">
                  {students.filter(s => s.status === 'distracted' || s.status === 'away').length}
                </div>
                <div className="text-sm text-muted-foreground">Need Attention</div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}