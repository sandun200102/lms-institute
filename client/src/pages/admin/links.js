import {
  LayoutDashboard, Users, CalendarDays, KeyRound, FileText, Tags, FolderOpen, GraduationCap,
  Images, Smartphone, Type, SlidersHorizontal, BarChart3, History, Mail, PenLine, UserCog, Video, Library, Globe, Calculator, Settings, Trophy, GalleryVertical, Contact, Share2,
} from 'lucide-react';

// Sidebar is built from main categories; each category holds its own pages
export const adminLinks = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  {
    group: 'Students & Access', icon: UserCog,
    items: [
      { to: '/admin/students', label: 'Students', icon: Users },
      { to: '/admin/access', label: 'Class Access', icon: KeyRound },
    ],
  },
  {
    group: 'Classes & Exams', icon: Video,
    items: [
      { to: '/admin/teacher-accounts', label: 'Teacher Accounts', icon: Users },
      { to: '/admin/teaching-assignments', label: 'Teaching Assignments', icon: GraduationCap },
      { to: '/admin/schedules', label: 'Class Schedules', icon: CalendarDays },
      { to: '/admin/write-papers', label: 'Write Papers', icon: PenLine },
      { to: '/admin/ranking', label: 'Ranking', icon: Trophy },
    ],
  },
  {
    group: 'Learning Content', icon: Library,
    items: [
      { to: '/admin/courses', label: 'Courses', icon: GraduationCap },
      { to: '/admin/papers', label: 'Paper Uploads', icon: FileText },
      { to: '/admin/categories', label: 'Paper Categories', icon: Tags },
      { to: '/admin/materials', label: 'Notes & Materials', icon: FolderOpen },
    ],
  },
  {
    group: 'O/L Maths', icon: Calculator,
    items: [
      { to: '/admin/ol-courses', label: 'O/L Courses', icon: GraduationCap },
      { to: '/admin/ol-papers', label: 'O/L Papers', icon: FileText },
    ],
  },
  {
    group: 'Website', icon: Globe,
    items: [
      { to: '/admin/site', label: 'Website Name, Logo & Contact', icon: Type },
      { to: '/admin/slides', label: 'Hero Slides', icon: Images },
      { to: '/admin/mobile-slides', label: 'Mobile Hero Images', icon: Smartphone },
      { to: '/admin/promos', label: 'Ad', icon: GalleryVertical },
      { to: '/admin/socials', label: 'Social Links', icon: Share2 },
      { to: '/admin/teacher', label: 'Legacy Teacher Profile', icon: Contact },
      { to: '/admin/messages', label: 'Messages', icon: Mail },
    ],
  },
  {
    group: 'Reports & Settings', icon: Settings,
    items: [
      { to: '/admin/reports', label: 'Reports', icon: BarChart3 },
      { to: '/admin/history', label: 'History', icon: History },
      { to: '/admin/options', label: 'Options', icon: SlidersHorizontal },
    ],
  },
];
