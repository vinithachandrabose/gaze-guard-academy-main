import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Eye, GraduationCap, UserCheck, Users } from 'lucide-react';
import heroImage from '@/assets/hero-image.jpg';
import logoIcon from '@/assets/logo-icon.jpg';

interface AuthPageProps {
  onLogin: (role: 'student' | 'teacher', data: any) => void;
}

export default function AuthPage({ onLogin }: AuthPageProps) {
  const [studentRoll, setStudentRoll] = useState('');
  const [classCode, setClassCode] = useState('');
  const [teacherId, setTeacherId] = useState('');
  const [password, setPassword] = useState('');

  const handleStudentLogin = async () => {
    if (studentRoll.trim()) {
      // If class code is provided, try to join the class
      if (classCode.trim()) {
        try {
          const response = await fetch('http://localhost:5174/api/class/join', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              classCode: classCode.trim(),
              studentId: studentRoll.trim(),
              rollNumber: studentRoll.trim(),
              studentName: `Student ${studentRoll.trim()}`
            })
          });
          
          if (response.ok) {
            console.log('Successfully joined class');
          } else {
            console.warn('Could not join class, but continuing with login');
          }
        } catch (error) {
          console.warn('Error joining class:', error);
        }
      }
      
      onLogin('student', { 
        rollNumber: studentRoll.trim(),
        classCode: classCode.trim()
      });
    }
  };

  const handleTeacherLogin = () => {
    if (teacherId.trim() && password.trim()) {
      onLogin('teacher', { teacherId: teacherId.trim(), password });
    }
  };

  return (
    <div className="min-h-screen bg-gradient-background flex items-center justify-center p-4">
      <div className="w-full max-w-6xl grid lg:grid-cols-2 gap-8 items-center">
        {/* Hero Section */}
        <div className="space-y-6 text-center lg:text-left">
          <div className="flex items-center justify-center lg:justify-start gap-3">
            <img src={logoIcon} alt="Gaze Guard Academy" className="w-12 h-12 rounded-lg shadow-glow" />
            <h1 className="text-3xl font-bold gradient-text">Gaze Guard Academy</h1>
          </div>
          
          <div className="space-y-4">
            <h2 className="text-4xl lg:text-5xl font-bold text-foreground">
              AI-Powered <span className="gradient-text">Attention Monitoring</span>
            </h2>
            <p className="text-xl text-muted-foreground max-w-2xl">
              Real-time gaze tracking, engagement analytics, and smart educational tools 
              for the modern classroom experience.
            </p>
          </div>

          <div className="relative rounded-2xl overflow-hidden shadow-soft float">
            <img 
              src={heroImage} 
              alt="Futuristic Classroom" 
              className="w-full h-64 lg:h-80 object-cover"
            />
            <div className="absolute inset-0 bg-gradient-hero opacity-20"></div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-center">
            <div className="space-y-2">
              <Eye className="w-8 h-8 mx-auto text-primary" />
              <p className="text-sm font-medium">Gaze Tracking</p>
            </div>
            <div className="space-y-2">
              <UserCheck className="w-8 h-8 mx-auto text-secondary" />
              <p className="text-sm font-medium">Live Detection</p>
            </div>
            <div className="space-y-2">
              <GraduationCap className="w-8 h-8 mx-auto text-accent" />
              <p className="text-sm font-medium">AI Learning</p>
            </div>
            <div className="space-y-2">
              <Users className="w-8 h-8 mx-auto text-warning" />
              <p className="text-sm font-medium">Real-time Analytics</p>
            </div>
          </div>
        </div>

        {/* Auth Section */}
        <div className="w-full max-w-md mx-auto">
          <Card className="glass border-primary/20 shadow-glow">
            <CardHeader className="text-center space-y-2">
              <CardTitle className="text-2xl gradient-text">Welcome Back</CardTitle>
              <CardDescription>Choose your role to access the system</CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="student" className="space-y-4">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="student" className="flex items-center gap-2">
                    <GraduationCap className="w-4 h-4" />
                    Student
                  </TabsTrigger>
                  <TabsTrigger value="teacher" className="flex items-center gap-2">
                    <Users className="w-4 h-4" />
                    Teacher
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="student" className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="rollNumber">Roll Number</Label>
                    <Input
                      id="rollNumber"
                      placeholder="Enter your roll number"
                      value={studentRoll}
                      onChange={(e) => setStudentRoll(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && handleStudentLogin()}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="classCode">Class Code (Optional)</Label>
                    <Input
                      id="classCode"
                      placeholder="Enter class code to join"
                      value={classCode}
                      onChange={(e) => setClassCode(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && handleStudentLogin()}
                    />
                  </div>
                  <Button 
                    variant="hero" 
                    size="lg" 
                    className="w-full"
                    onClick={handleStudentLogin}
                    disabled={!studentRoll.trim()}
                  >
                    Start Learning Session
                  </Button>
                </TabsContent>

                <TabsContent value="teacher" className="space-y-4">
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="teacherId">Teacher ID</Label>
                      <Input
                        id="teacherId"
                        placeholder="Enter teacher ID"
                        value={teacherId}
                        onChange={(e) => setTeacherId(e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="password">Password</Label>
                      <Input
                        id="password"
                        type="password"
                        placeholder="Enter password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && handleTeacherLogin()}
                      />
                    </div>
                  </div>
                  <Button 
                    variant="success" 
                    size="lg" 
                    className="w-full"
                    onClick={handleTeacherLogin}
                    disabled={!teacherId.trim() || !password.trim()}
                  >
                    Access Dashboard
                  </Button>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}