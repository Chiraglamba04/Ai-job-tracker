import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Lock, Mail, User, ArrowRight, Eye, EyeOff } from 'lucide-react';

export default function Register() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState('');
  const [localLoading, setLocalLoading] = useState(false);

  const { register, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  // Redirect if already logged in
  useEffect(() => {
    if (isAuthenticated) {
      navigate('/dashboard');
    }
  }, [isAuthenticated, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name || !email || !password) {
      setFormError('Please fill out all registration fields.');
      return;
    }

    if (password.length < 6) {
      setFormError('Password must be at least 6 characters long.');
      return;
    }

    setFormError('');
    setLocalLoading(true);
    try {
      await register(name, email, password);
      navigate('/dashboard');
    } catch (err) {
      setFormError(err.message || 'An error occurred during account registration.');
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
          <h2 class="font-display text-3xl font-extrabold text-white tracking-tight">Create Workspace</h2>
          <p class="mt-2 text-sm text-gray-400 font-sans">
            Start tracking, optimizing, and organizing your job search.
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
            {/* Full Name */}
            <div>
              <label for="name" class="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 font-display">
                Full Name
              </label>
              <div class="relative">
                <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-500">
                  <User size={16} />
                </div>
                <input
                  id="name"
                  name="name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  class="block w-full pl-10 pr-3 py-2.5 bg-white/5 border border-white/10 rounded-lg text-sm text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500/80 focus:ring-1 focus:ring-indigo-500/40 transition-all font-sans"
                  placeholder="John Doe"
                />
              </div>
            </div>

            {/* Email Address */}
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

            {/* Password */}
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
              <p class="text-[10px] text-gray-500 mt-1 pl-1">
                Must be at least 6 characters.
              </p>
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
                  <span>Create Account</span>
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </div>
        </form>

        {/* Footer */}
        <div class="text-center text-sm mt-6">
          <span class="text-gray-400">Already have an account? </span>
          <Link to="/login" class="text-indigo-400 hover:text-indigo-300 font-semibold font-display transition-colors">
            Sign In
          </Link>
        </div>

      </div>
    </div>
  );
}
