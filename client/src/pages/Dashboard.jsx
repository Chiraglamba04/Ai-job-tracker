import React, { useState } from 'react';
import { useApplications } from '../context/ApplicationContext';
import { useAuth } from '../context/AuthContext';
import KanbanBoard from '../components/KanbanBoard';
import ResumeScanner from '../components/ResumeScanner';
import ApplicationModal from '../components/ApplicationModal';
import { Plus, Sparkles, Search, Filter, Briefcase, Flame, CheckCircle, BarChart3, HelpCircle } from 'lucide-react';

export default function Dashboard() {
  const { user } = useAuth();
  const { applications, loading, deleteApplication, fetchApplications } = useApplications();
  
  // Conditionally rendered sub-elements
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedApp, setSelectedApp] = useState(null);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [scannerActiveApp, setScannerActiveApp] = useState(null);

  // Filters state
  const [searchTerm, setSearchTerm] = useState('');

  // Handle CRUD modal triggers
  const handleAddApp = () => {
    setSelectedApp(null);
    setIsModalOpen(true);
  };

  const handleEditApp = (app) => {
    setSelectedApp(app);
    setIsModalOpen(true);
  };

  const handleDeleteApp = async (id) => {
    if (window.confirm('Are you sure you want to delete this job application?')) {
      try {
        await deleteApplication(id);
      } catch (err) {
        alert('Failed to delete application: ' + err.message);
      }
    }
  };

  // Handle Scanner triggers
  const handleScanApp = (app) => {
    setScannerActiveApp(app);
    setIsScannerOpen(true);
  };

  const handleOpenScannerGeneral = () => {
    setScannerActiveApp(null);
    setIsScannerOpen(true);
  };

  // Compute stats counters
  const totalApps = applications.length;
  const interviewCount = applications.filter(a => a.status === 'Interview').length;
  const offerCount = applications.filter(a => a.status === 'Offer').length;
  
  const appsWithScores = applications.filter(a => a.resume_match_score !== null);
  const avgMatchScore = appsWithScores.length > 0
    ? Math.round(appsWithScores.reduce((sum, a) => sum + a.resume_match_score, 0) / appsWithScores.length)
    : 0;

  // Apply search filtering
  const filteredApps = applications.filter(app => {
    const matchesSearch = 
      app.company.toLowerCase().includes(searchTerm.toLowerCase()) ||
      app.role.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesSearch;
  });

  return (
    <div class="space-y-6 animate-fade-in-up relative">
      
      {/* HEADER SECTION */}
      <div class="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0">
        <div>
          <h2 class="font-display font-extrabold text-3xl text-white tracking-tight">
            Workspace Dashboard
          </h2>
          <p class="text-sm text-gray-400 font-sans mt-1">
            Welcome back, <strong class="text-indigo-400">{user?.name}</strong>. Manage your pipeline and optimize your applications.
          </p>
        </div>

        {/* Action button toggles */}
        <div class="flex items-center space-x-3">
          <button
            onClick={handleOpenScannerGeneral}
            class="flex items-center space-x-1.5 py-2.5 px-4 rounded-lg text-xs font-bold border border-indigo-500/20 bg-indigo-500/10 text-indigo-300 hover:bg-indigo-500/20 hover:text-white transition-all cursor-pointer font-sans"
          >
            <Sparkles size={14} class="animate-pulse" />
            <span>AI Resume Scanner</span>
          </button>
          
          <button
            onClick={handleAddApp}
            class="flex items-center space-x-1.5 py-2.5 px-4 rounded-lg text-xs font-bold text-white btn-gradient cursor-pointer font-sans"
          >
            <Plus size={14} />
            <span>Add Application</span>
          </button>
        </div>
      </div>

      {/* KPI METRIC CARDS GRID */}
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Active Apps */}
        <div class="glass-panel rounded-xl p-4 border border-white/5 shadow-md flex items-center space-x-3 relative">
          <div class="w-10 h-10 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
            <Briefcase size={20} />
          </div>
          <div>
            <span class="text-xs text-gray-500 block font-semibold uppercase tracking-wider font-display">Applications</span>
            <span class="text-2xl font-bold text-white tracking-tight">{totalApps}</span>
          </div>
        </div>

        {/* KPI 2: Active Interviews */}
        <div class="glass-panel rounded-xl p-4 border border-white/5 shadow-md flex items-center space-x-3">
          <div class="w-10 h-10 rounded-lg bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400">
            <Flame size={20} class="animate-pulse" />
          </div>
          <div>
            <span class="text-xs text-gray-500 block font-semibold uppercase tracking-wider font-display">Interviews</span>
            <span class="text-2xl font-bold text-white tracking-tight">{interviewCount}</span>
          </div>
        </div>

        {/* KPI 3: Offers Received */}
        <div class="glass-panel rounded-xl p-4 border border-white/5 shadow-md flex items-center space-x-3">
          <div class="w-10 h-10 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
            <CheckCircle size={20} />
          </div>
          <div>
            <span class="text-xs text-gray-500 block font-semibold uppercase tracking-wider font-display">Offers</span>
            <span class="text-2xl font-bold text-white tracking-tight">{offerCount}</span>
          </div>
        </div>

        {/* KPI 4: Avg Match Score */}
        <div class="glass-panel rounded-xl p-4 border border-white/5 shadow-md flex items-center space-x-3">
          <div class="w-10 h-10 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
            <Sparkles size={18} />
          </div>
          <div>
            <span class="text-xs text-gray-500 block font-semibold uppercase tracking-wider font-display">Avg Match</span>
            <span class="text-2xl font-bold text-white tracking-tight">
              {avgMatchScore > 0 ? `${avgMatchScore}%` : 'N/A'}
            </span>
          </div>
        </div>
      </div>

      {/* FILTER SEARCH ROW */}
      <div class="flex items-center space-x-3 bg-white/5 border border-white/5 rounded-xl p-3 shadow-md max-w-md">
        <Search size={16} class="text-gray-500 flex-shrink-0" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Filter by company name or role title..."
          class="block w-full bg-transparent text-sm text-white placeholder-gray-500 focus:outline-none font-sans"
        />
      </div>

      {/* DRAGGABLE KANBAN BOARD WRAPPER */}
      <div class="w-full relative">
        {loading && applications.length === 0 ? (
          <div class="py-24 flex flex-col items-center justify-center">
            <div class="w-10 h-10 rounded-full border-4 border-indigo-500/20 border-t-indigo-500 animate-spin"></div>
            <p class="mt-4 text-xs text-gray-400 tracking-wider">SYNCING KANBAN BOARD...</p>
          </div>
        ) : (
          // Renders custom Kanban board carrying active items
          <KanbanBoard
            onEditApp={handleEditApp}
            onDeleteApp={handleDeleteApp}
            onScanApp={handleScanApp}
          />
        )}
      </div>

      {/* ADD/EDIT MODAL OVERLAY */}
      {isModalOpen && (
        <ApplicationModal
          application={selectedApp}
          onClose={() => {
            setIsModalOpen(false);
            setSelectedApp(null);
          }}
        />
      )}

      {/* AI RESUME SCANNER DRAWER COLLAPSIBLE */}
      {isScannerOpen && (
        <div class="fixed inset-y-0 right-0 z-40 w-full sm:max-w-md lg:max-w-lg h-screen shadow-2xl transition-all duration-300">
          <ResumeScanner
            activeApplication={scannerActiveApp}
            onClose={() => {
              setIsScannerOpen(false);
              setScannerActiveApp(null);
            }}
            onSaveSuccess={() => {
              // Refresh database pool queries to display updated match indicators
              fetchApplications();
            }}
          />
        </div>
      )}

    </div>
  );
}
