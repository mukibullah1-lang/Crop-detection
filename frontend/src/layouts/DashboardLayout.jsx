import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  ScanLine,
  FileCheck2,
  MessageSquareText,
  Sparkles,
  BookOpen,
  History,
  FileBarChart2,
  User,
  Settings,
  Info,
  LogOut,
  Menu,
  X,
  ChevronRight,
} from 'lucide-react';
import Logo from '../components/Logo';
import { useAuth } from '../services/AuthContext';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/detect', label: 'Crop Disease Detection', icon: ScanLine },
  { to: '/results', label: 'Analysis Results', icon: FileCheck2 },
  { to: '/chatbot', label: 'TITANS AI Chatbot', icon: MessageSquareText },
  { to: '/assistant', label: 'AI Assistant', icon: Sparkles },
  { to: '/knowledge', label: 'Crop Knowledge Library', icon: BookOpen },
  { to: '/history', label: 'Detection History', icon: History },
  { to: '/reports', label: 'Reports', icon: FileBarChart2 },
  { to: '/profile', label: 'User Profile', icon: User },
  { to: '/settings', label: 'Settings', icon: Settings },
  { to: '/about', label: 'About TITANS', icon: Info },
];

export default function DashboardLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const SidebarContent = ({ onNavigate }) => (
    <div className="flex flex-col h-full bg-forest-900 text-white">
      <div className="p-5 border-b border-forest-700/60">
        <Logo light size="md" showTagline />
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={onNavigate}
            className={({ isActive }) =>
              `group flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${
                isActive
                  ? 'bg-emerald-600 text-white shadow-md shadow-emerald-950/30'
                  : 'text-emerald-100/80 hover:bg-forest-800 hover:text-white'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <span className="flex items-center gap-3 truncate">
                  <Icon className={`w-4.5 h-4.5 shrink-0 ${isActive ? 'text-sun-200' : 'text-emerald-300/80 group-hover:text-emerald-200'}`} />
                  <span className="truncate">{label}</span>
                </span>
                {isActive && <ChevronRight className="w-4 h-4 text-sun-200 shrink-0" />}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="p-4 border-t border-forest-700/60 bg-forest-950/40">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-9 h-9 rounded-full bg-emerald-600/30 border border-emerald-400/40 flex items-center justify-center text-sun-200 font-bold text-sm shrink-0">
            {(user?.full_name || 'U').charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-white truncate">{user?.full_name || 'Farmer'}</p>
            <p className="text-xs text-emerald-200/70 truncate">{user?.email}</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-forest-800 hover:bg-red-900/70 text-emerald-100 hover:text-white text-xs font-semibold transition-colors border border-forest-700"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-cream-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-72 shrink-0 sticky top-0 h-screen no-print">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden no-print">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-forest-950/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ x: -288 }}
              animate={{ x: 0 }}
              exit={{ x: -288 }}
              transition={{ type: 'spring', damping: 28, stiffness: 280 }}
              className="relative w-72 max-w-[85vw] h-full shadow-2xl"
            >
              <button
                onClick={() => setMobileOpen(false)}
                className="absolute top-4 right-4 z-10 p-1.5 rounded-lg bg-forest-800 text-white"
                aria-label="Close navigation"
              >
                <X className="w-5 h-5" />
              </button>
              <SidebarContent onNavigate={() => setMobileOpen(false)} />
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Mobile/Tablet Header */}
        <header className="sticky top-0 z-30 bg-white/85 backdrop-blur-md border-b border-emerald-100 px-4 sm:px-6 py-3 flex items-center justify-between no-print">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-xl bg-cream-100 text-forest-900 hover:bg-emerald-50 border border-emerald-100"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="lg:hidden">
              <Logo size="sm" />
            </div>
            <div className="hidden lg:flex items-center gap-2 text-xs font-medium text-forest-700">
              <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>TITANS Precision Agriculture Intelligence</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <NavLink
              to="/detect"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold shadow-sm transition-colors"
            >
              <ScanLine className="w-4 h-4 text-sun-200" />
              <span>Scan Crop</span>
            </NavLink>
            <NavLink
              to="/chatbot"
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sun-100 hover:bg-sun-200 text-forest-900 text-xs sm:text-sm font-semibold border border-sun-300/60 transition-colors"
            >
              <MessageSquareText className="w-4 h-4 text-forest-800" />
              <span>TITANS AI</span>
            </NavLink>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
