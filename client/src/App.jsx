import TeacherAccounts from './pages/admin/TeacherAccounts';
import TeacherDashboard, { TeacherOverview, TeacherClassContent, TeacherProfileEditor } from './pages/teacher/Dashboard';
import Teachers from './pages/Teachers';
import { Suspense } from 'react';
import { Outlet, Route, Routes, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Protected from './components/Protected';
import { PageTransition, Spinner } from './components/Motion';
import DashLayout from './components/DashLayout';
import { SiteHead } from './components/Site';

import Home from './pages/Home';
import Papers from './pages/Papers';
import Courses from './pages/Courses';
import OLMaths from './pages/OLMaths';
import CourseDetail from './pages/CourseDetail';
import About from './pages/About';
import Contact from './pages/Contact';
import Signup from './pages/Signup';
import Verify from './pages/Verify';
import Login from './pages/Login';
import ForgotPassword from './pages/ForgotPassword';

import { studentLinks } from './pages/student/links';
import StudentOverview from './pages/student/Overview';
import StudentSchedules from './pages/student/Schedules';
import ScheduleDetail from './pages/student/ScheduleDetail';
import Resources from './pages/student/Resources';
import Profile from './pages/student/Profile';
import WritePapers from './pages/student/WritePapers';
import WritePaperExam from './pages/student/WritePaperExam';
import StudentCourses from './pages/student/Courses';
import CoursePlayer from './pages/student/CoursePlayer';
import StudentMarks from './pages/student/Marks';

import { adminLinks } from './pages/admin/links';
import AdminOverview from './pages/admin/Overview';
import AdminStudents from './pages/admin/Students';
import AdminSchedules from './pages/admin/Schedules';
import AdminAccess from './pages/admin/Access';
import { AdminTeachingAssignments, AdminPapers, AdminOLPapers, AdminCategories, AdminMaterials, AdminSlides, AdminMobileSlides, AdminMessages, AdminPromos, AdminSocials } from './pages/admin/Sections';
import AdminCourses from './pages/admin/Courses';
import AdminOptions from './pages/admin/Options';
import AdminReports from './pages/admin/Reports';
import AdminHistory from './pages/admin/History';
import AdminWritePapers from './pages/admin/WritePapers';
import AdminRanking from './pages/admin/Ranking';
import AdminTeacher from './pages/admin/Teacher';
import AdminSite from './pages/admin/Site';

function PublicLayout() {
  const { pathname } = useLocation();
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        <PageTransition key={pathname}><Outlet /></PageTransition>
      </main>
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <Suspense fallback={<Spinner full />}>
      <SiteHead />
      <Routes>
        <Route element={<PublicLayout />}>
          <Route index element={<Home />} />
          <Route path="papers" element={<Papers />} />
          <Route path="courses" element={<Courses />} />
          <Route path="courses/:id" element={<CourseDetail />} />
          <Route path="ol-maths" element={<OLMaths />} />
          <Route path="teachers" element={<Teachers />} />
          <Route path="about" element={<About />} />
          <Route path="contact" element={<Contact />} />
          <Route path="signup" element={<Signup />} />
          <Route path="verify" element={<Verify />} />
          <Route path="login" element={<Login />} />
          <Route path="forgot-password" element={<ForgotPassword />} />
        </Route>

        <Route path="/student" element={<Protected role="student"><DashLayout links={studentLinks} title="Student Dashboard" /></Protected>}>
          <Route index element={<StudentOverview />} />
          <Route path="schedules" element={<StudentSchedules />} />
          <Route path="schedules/:id" element={<ScheduleDetail />} />
          <Route path="courses" element={<StudentCourses />} />
          <Route path="courses/:id" element={<CoursePlayer />} />
          <Route path="marks" element={<StudentMarks />} />
          <Route path="write-papers" element={<WritePapers />} />
          <Route path="write-papers/:id/:part" element={<WritePaperExam />} />
          <Route path="notes" element={<Resources kind="note" title="Notes" />} />
          <Route path="materials" element={<Resources kind="material" title="Materials" />} />
          <Route path="profile" element={<Profile />} />
        </Route>

        <Route path="/teacher" element={<Protected role="teacher"><TeacherDashboard /></Protected>}>
          <Route index element={<TeacherOverview />} />
          <Route path="schedules" element={<TeacherClassContent module="schedules" />} />
          <Route path="notes" element={<TeacherClassContent module="notes" />} />
          <Route path="materials" element={<TeacherClassContent module="materials" />} />
          <Route path="profile" element={<TeacherProfileEditor />} />
        </Route>

        <Route path="/admin" element={<Protected role="admin"><DashLayout links={adminLinks} title="Admin Dashboard" admin /></Protected>}>
          <Route index element={<AdminOverview />} />
          <Route path="students" element={<AdminStudents />} />
          <Route path="schedules" element={<AdminSchedules />} />
          <Route path="access" element={<AdminAccess />} />
          <Route path="papers" element={<AdminPapers />} />
          <Route path="write-papers" element={<AdminWritePapers />} />
          <Route path="ranking" element={<AdminRanking />} />
          <Route path="teacher-accounts" element={<TeacherAccounts />} />
          <Route path="teaching-assignments" element={<AdminTeachingAssignments />} />
          <Route path="teacher" element={<AdminTeacher />} />
          <Route path="categories" element={<AdminCategories />} />
          <Route path="materials" element={<AdminMaterials />} />
          <Route path="courses" element={<AdminCourses />} />
          <Route path="ol-courses" element={<AdminCourses level="ol" />} />
          <Route path="ol-papers" element={<AdminOLPapers />} />
          <Route path="site" element={<AdminSite />} />
          <Route path="slides" element={<AdminSlides />} />
          <Route path="mobile-slides" element={<AdminMobileSlides />} />
          <Route path="promos" element={<AdminPromos />} />
          <Route path="socials" element={<AdminSocials />} />
          <Route path="options" element={<AdminOptions />} />
          <Route path="reports" element={<AdminReports />} />
          <Route path="history" element={<AdminHistory />} />
          <Route path="messages" element={<AdminMessages />} />
        </Route>

        <Route path="*" element={<PublicLayout />}>
          <Route path="*" element={<div className="py-32 text-center text-2xl font-bold text-brand-900">404 – Page not found</div>} />
        </Route>
      </Routes>
    </Suspense>
  );
}
