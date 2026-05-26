import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Lock, Mail, ArrowRight, Eye, EyeOff } from 'lucide-react';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState('');
  const [localLoading, setLocalLoading] = useState(false);
  
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  // Redirect if already logged in
  useEffect(() => {
    if (isAuthenticated) {
      navigate('/dashboard');
    }
  }, [isAuthenticated, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      setFormError('Please enter both email and password.');
      return;
    }

    setFormError('');
    setLocalLoading(true);
    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err) {
      setFormError(err.message || 'Incorrect email address or password.');
    } finally {
      setLocalLoading(false);
    }
  };

  const handleDemoLogin = async () => {
    setEmail('demo@example.com');
    setPassword('password123');
    setFormError('');
    setLocalLoading(true);
    try {
      await login('demo@example.com', 'password123');
      navigate('/dashboard');
    } catch (err) {
      setFormError('Demo login failed. Make sure database seeds are initialized.');
    } finally {
      setLocalLoading(false);
    }
  };

  return (
    <div class="min-h-[calc(100vh-140px)] flex items-center justify-center py-6 px-4 animate-fade-in-up">
      <div class="max-w-md w-full space-y-8 glass-panel rounded-2xl p-8 border border-white/5 relative glow-border shadow-[0_20px_50px_rgba(0,0,0,0.4)]">
        
        {/* Glow backdrop inside card */}
        <div class="absolute -top-12 -left-12 w-24 h-24 bg-indigo-500/10 blur-2xl rounded-full pointer-events-none"></div>
        <div class="absolute -bottom-12 -right-12 w-24 h-24 bg-purple-500/10 blur-2xl rounded-full pointer-events-none"></div>

        {/* Title */}
        <div class="text-center">
          <div class="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white font-bold text-2xl shadow-[0_4px_12px_rgba(99,102,241,0.3)] mb-4">
            ✦
          </div>
          <h2 class="font-display text-3xl font-extrabold text-white tracking-tight">Welcome Back</h2>
          <p class="mt-2 text-sm text-gray-400 font-sans">
            Track applications and accelerate your career search.
          </p>
        </div>

        {/* Error Notification */}
        {formError && (
          <div class="bg-red-500/10 border border-red-500/20 text-red-400 px-4 py-3 rounded-lg text-sm text-center animate-pulse">
            {formError}
          </div>
        )}

        <form class="mt-8 space-y-6" onSubmit={handleSubmit}>
          
          <div class="space-y-4">
            {/* Email Field */}
            <div>
              <label for="email" class="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 font-display">
                Email Address
              </label>
              <div class="relative">
                <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-500">
                  <Mail size={16} />
                </div>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  class="block w-full pl-10 pr-3 py-2.5 bg-white/5 border border-white/10 rounded-lg text-sm text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500/80 focus:ring-1 focus:ring-indigo-500/40 transition-all font-sans"
                  placeholder="name@example.com"
                />
              </div>
            </div>

            {/* Password Field */}
            <div>
              <label for="password" class="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 font-display">
                Password
              </label>
              <div class="relative">
                <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-500">
                  <Lock size={16} />
                </div>
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  class="block w-full pl-10 pr-10 py-2.5 bg-white/5 border border-white/10 rounded-lg text-sm text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500/80 focus:ring-1 focus:ring-indigo-500/40 transition-all font-sans"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  class="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-500 hover:text-gray-300 focus:outline-none cursor-pointer"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
          </div>

          <div>
            <button
              type="submit"
              disabled={localLoading}
              class="relative w-full flex justify-center items-center space-x-2 py-3 px-4 border border-transparent rounded-lg text-sm font-semibold text-white btn-gradient cursor-pointer"
            >
              {localLoading ? (
                <div class="w-5 h-5 rounded-full border-2 border-white/20 border-t-white animate-spin"></div>
              ) : (
                <>
                  <span>Sign In</span>
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </div>
        </form>

        <div class="relative flex py-2 items-center">
          <div class="flex-grow border-t border-white/10"></div>
          <span class="flex-shrink mx-4 text-gray-500 text-xs font-semibold uppercase tracking-wider font-display">OR CONTINUE WITH</span>
          <div class="flex-grow border-t border-white/10"></div>
        </div>

        {/* Demo Account Access Button */}
        <div>
          <button
            onClick={handleDemoLogin}
            disabled={localLoading}
            class="w-full flex justify-center items-center py-2.5 px-4 border border-indigo-500/30 rounded-lg text-xs font-bold text-indigo-400 bg-indigo-500/5 hover:bg-indigo-500/10 hover:border-indigo-500/50 hover:text-indigo-300 transition-all cursor-pointer font-sans"
          >
            ✦ Quick Access Demo Account
          </button>
          <p class="text-center text-[10px] text-gray-500 mt-2">
            No registration required. Pre-seeded with job profiles and AI match scores.
          </p>
        </div>

        {/* Footer */}
        <div class="text-center text-sm mt-6">
          <span class="text-gray-400">New to Career Tracker AI? </span>
          <Link to="/register" class="text-indigo-400 hover:text-indigo-300 font-semibold font-display transition-colors">
            Register Workspace
          </Link>
        </div>

      </div>
    </div>
  );
}
