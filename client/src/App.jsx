import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Link, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ApplicationProvider } from './context/ApplicationContext';

// Pages
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Analytics from './pages/Analytics';

// Icons
import { LayoutDashboard, BarChart3, LogOut, Briefcase, User, Sparkles } from 'lucide-react';

// SECURE ROUTE ROUTER GUARD
const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();
  
  if (loading) {
    return (
      <div class="min-h-screen flex items-center justify-center bg-[#070a13]">
        <div class="relative flex flex-col items-center">
          <div class="w-12 h-12 rounded-full border-4 border-indigo-500/20 border-t-indigo-500 animate-spin"></div>
          <p class="mt-4 font-display text-indigo-400 text-sm tracking-widest animate-pulse">LOADING WORKSPACE...</p>
        </div>
      </div>
    );
  }
  
  return isAuthenticated ? children : <Navigate to="/login" replace />;
};

// GLOBAL NAVIGATION PANEL
const NavigationBar = () => {
  const { user, logout } = useAuth();
  const location = useLocation();

  if (!user) return null;

  const isActive = (path) => location.pathname === path;

  return (
    <nav class="sticky top-0 z-50 glass-panel border-b border-white/5 px-6 py-4 mb-6">
      <div class="max-w-7xl mx-auto flex items-center justify-between">
        
        {/* LOGO */}
        <Link to="/dashboard" class="flex items-center space-x-2 group">
          <div class="w-8 h-8 rounded-lg bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center text-white shadow-lg group-hover:scale-105 transition-transform">
            <span class="font-display font-bold text-lg">✦</span>
          </div>
          <span class="font-display font-bold text-xl tracking-tight text-white group-hover:text-indigo-400 transition-colors">
            Career<span class="bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">Tracker</span> <span class="text-xs px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-400 font-normal border border-indigo-500/20">AI</span>
          </span>
        </Link>

        {/* NAV ROUTE LINKS */}
        <div class="flex items-center space-x-1 sm:space-x-2">
          <Link
            to="/dashboard"
            class={`flex items-center space-x-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              isActive('/dashboard')
                ? 'bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 shadow-[0_0_15px_rgba(99,102,241,0.05)]'
                : 'text-gray-400 hover:text-gray-200 hover:bg-white/5 border border-transparent'
            }`}
          >
            <LayoutDashboard size={16} />
            <span class="hidden sm:inline">Kanban Board</span>
          </Link>

          <Link
            to="/analytics"
            class={`flex items-center space-x-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              isActive('/analytics')
                ? 'bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 shadow-[0_0_15px_rgba(99,102,241,0.05)]'
                : 'text-gray-400 hover:text-gray-200 hover:bg-white/5 border border-transparent'
            }`}
          >
            <BarChart3 size={16} />
            <span class="hidden sm:inline">Analytics</span>
          </Link>
        </div>

        {/* PROFILE ACTIONS */}
        <div class="flex items-center space-x-4">
          <div class="hidden md:flex items-center space-x-2 text-right">
            <span class="text-xs text-gray-400 block font-sans">Signed in as</span>
            <span class="text-sm font-medium text-gray-200 block font-display">{user.name}</span>
          </div>

          <div class="w-px h-6 bg-white/10 hidden md:block"></div>

          <button
            onClick={logout}
            class="flex items-center space-x-1.5 px-3 py-2 sm:px-4 sm:py-2 rounded-lg text-sm font-medium border border-red-500/20 text-red-400 hover:bg-red-500/10 hover:text-red-300 hover:border-red-500/30 transition-all cursor-pointer"
          >
            <LogOut size={15} />
            <span class="hidden sm:inline">Sign Out</span>
          </button>
        </div>

      </div>
    </nav>
  );
};

const AppContent = () => {
  return (
    <Router>
      <div class="min-h-screen bg-[#070a13] text-gray-100 flex flex-col font-sans">
        {/* Glow grid background */}
        <div class="absolute inset-0 bg-[linear-gradient(to_right,#8080800a_1px,transparent_1px),linear-gradient(to_bottom,#8080800a_1px,transparent_1px)] bg-[size:14px_24px] pointer-events-none [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)]"></div>
        <div class="absolute top-0 right-0 w-[400px] h-[300px] bg-indigo-500/5 blur-[120px] rounded-full pointer-events-none animate-pulse-glow"></div>
        
        <NavigationBar />
        
        <main class="flex-grow max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pb-12 relative z-10">
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <Dashboard />
                </ProtectedRoute>
              }
            />
            
            <Route
              path="/analytics"
              element={
                <ProtectedRoute>
                  <Analytics />
                </ProtectedRoute>
              }
            />
            
            {/* Fallback routes */}
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <ApplicationProvider>
        <AppContent />
      </ApplicationProvider>
    </AuthProvider>
  );
}
