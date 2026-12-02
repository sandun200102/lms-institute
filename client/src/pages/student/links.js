import { LayoutDashboard, CalendarDays, NotebookText, FolderOpen, UserCog, PenLine, GraduationCap, Award } from 'lucide-react';

export const studentLinks = [
  { to: '/student', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/student/schedules', label: 'Class Schedule', icon: CalendarDays },
  { to: '/student/courses', label: 'My Courses', icon: GraduationCap },
  { to: '/student/write-papers', label: 'Write Papers', icon: PenLine },
  { to: '/student/marks', label: 'My Marks', icon: Award },
  { to: '/student/notes', label: 'Notes', icon: NotebookText },
  { to: '/student/materials', label: 'Materials', icon: FolderOpen },
  { to: '/student/profile', label: 'Profile & Settings', icon: UserCog },
];
