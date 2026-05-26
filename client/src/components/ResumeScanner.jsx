import React, { useState, useEffect } from 'react';
import { aiAPI } from '../utils/api';
import { useApplications } from '../context/ApplicationContext';
import { Sparkles, FileText, CheckCircle, AlertTriangle, Lightbulb, Save, RefreshCw, X } from 'lucide-react';

export default function ResumeScanner({ activeApplication, onClose, onSaveSuccess }) {
  const { applications, updateApplication } = useApplications();
  const [resumeText, setResumeText] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [selectedAppId, setSelectedAppId] = useState('');
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState(null);
  const [error, setError] = useState('');

  // Auto-populate job description/company details if scanning a specific application from a card
  useEffect(() => {
    if (activeApplication) {
      setSelectedAppId(activeApplication.id.toString());
      if (activeApplication.notes) {
        setJobDescription(activeApplication.notes); // Or let them paste it
      }
      if (activeApplication.resume_feedback) {
        // If already scanned previously, load the old feedback immediately so they don't have to scan again
        const parsed = typeof activeApplication.resume_feedback === 'string'
          ? JSON.parse(activeApplication.resume_feedback)
          : activeApplication.resume_feedback;
        setScanResult(parsed);
      } else {
        setScanResult(null);
      }
    } else {
      setSelectedAppId('');
      setScanResult(null);
    }
    setError('');
  }, [activeApplication]);

  const handleScan = async () => {
    if (!resumeText.trim()) {
      setError('Please paste your Resume Text before scanning.');
      return;
    }
    if (!jobDescription.trim()) {
      setError('Please paste the Job Description before scanning.');
      return;
    }

    setError('');
    setScanning(true);
    setScanResult(null);

    try {
      // Connect to server scanner API (will automatically handle fallback if API keys are not supplied)
      const data = await aiAPI.scan(
        resumeText.trim(),
        jobDescription.trim(),
        selectedAppId ? parseInt(selectedAppId) : null
      );
      
      setScanResult(data.analysis);

      // If we linked an existing application, we trigger the callback to notify the parent board to sync state
      if (selectedAppId && onSaveSuccess) {
        onSaveSuccess();
      }
    } catch (err) {
      setError(err.message || 'AI Scanner request failed. Verify server connection.');
    } finally {
      setScanning(false);
    }
  };

  const handleSaveToApplication = async () => {
    if (!scanResult || !selectedAppId) return;

    try {
      await updateApplication(selectedAppId, {
        resume_match_score: scanResult.matchScore,
        resume_feedback: scanResult
      });
      
      if (onSaveSuccess) {
        onSaveSuccess();
      }
      onClose();
    } catch (err) {
      setError('Failed to associate scanner results with application: ' + err.message);
    }
  };

  // Determine stroke dash for SVG circle match score
  const scorePercent = scanResult ? scanResult.matchScore : 0;
  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (scorePercent / 100) * circumference;

  const getScoreColor = (score) => {
    if (score >= 85) return 'stroke-emerald-400';
    if (score >= 70) return 'stroke-indigo-400';
    return 'stroke-amber-400';
  };

  return (
    <div class="flex flex-col h-full bg-[#0b0f19] border-l border-white/5 shadow-2xl overflow-y-auto kanban-scrollbar animate-fade-in-up">
      
      {/* Header */}
      <div class="sticky top-0 z-10 glass-panel border-b border-white/5 px-6 py-4 flex items-center justify-between">
        <div class="flex items-center space-x-2 text-indigo-400">
          <Sparkles size={18} class="animate-pulse" />
          <h3 class="font-display font-bold text-lg text-white">AI Resume Scanner</h3>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            class="text-gray-400 hover:text-white p-1 hover:bg-white/5 rounded-lg transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        )}
      </div>

      <div class="p-6 space-y-6 flex-grow">
        {error && (
          <div class="bg-red-500/10 border border-red-500/20 text-red-400 p-3.5 rounded-lg text-xs flex items-start space-x-2">
            <AlertTriangle size={14} class="mt-0.5 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* INPUT PANEL */}
        {!scanResult && !scanning && (
          <div class="space-y-5">
            {/* Link to Application Select */}
            {!activeApplication && (
              <div>
                <label class="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 font-display">
                  Associate with Application (Optional)
                </label>
                <select
                  value={selectedAppId}
                  onChange={(e) => setSelectedAppId(e.target.value)}
                  class="block w-full px-3 py-2.5 bg-white/5 border border-white/10 rounded-lg text-sm text-gray-200 focus:outline-none focus:border-indigo-500/80 focus:ring-1 focus:ring-indigo-500/40 transition-all font-sans cursor-pointer"
                >
                  <option value="" class="bg-[#0b0f19]">--- Select Application ---</option>
                  {applications.map(app => (
                    <option key={app.id} value={app.id} class="bg-[#0b0f19]">
                      {app.role} at {app.company}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Paste JD */}
            <div>
              <label class="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 font-display">
                Job Description
              </label>
              <textarea
                value={jobDescription}
                onChange={(e) => setJobDescription(e.target.value)}
                placeholder="Paste the target job role summary, requirements, and responsibilities here..."
                class="block w-full h-[140px] px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-sm text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500/80 focus:ring-1 focus:ring-indigo-500/40 transition-all font-sans resize-none"
              />
            </div>

            {/* Paste Resume */}
            <div>
              <label class="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 font-display">
                Your Resume Text
              </label>
              <textarea
                value={resumeText}
                onChange={(e) => setResumeText(e.target.value)}
                placeholder="Paste your resume summary, accomplishments, and tech skills list text..."
                class="block w-full h-[180px] px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-sm text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500/80 focus:ring-1 focus:ring-indigo-500/40 transition-all font-sans resize-none"
              />
            </div>

            <button
              onClick={handleScan}
              class="w-full flex items-center justify-center space-x-2 py-3 px-4 rounded-lg text-sm font-semibold text-white btn-gradient cursor-pointer"
            >
              <Sparkles size={16} />
              <span>Analyze Alignment with GPT</span>
            </button>
          </div>
        )}

        {/* LOADING STATE ANIMATION */}
        {scanning && (
          <div class="flex flex-col items-center justify-center py-20 space-y-6">
            <div class="relative flex items-center justify-center">
              {/* Outer pulsing ring */}
              <div class="absolute w-24 h-24 rounded-full border-4 border-indigo-500/10 border-t-indigo-500 animate-spin"></div>
              {/* Inner reversing spin */}
              <div class="absolute w-16 h-16 rounded-full border-4 border-purple-500/5 border-b-purple-500 animate-spin [animation-direction:reverse]"></div>
              <Sparkles size={28} class="text-indigo-400 animate-pulse" />
            </div>
            <div class="text-center space-y-2">
              <h4 class="font-display font-semibold text-white tracking-tight">AI Analyzer Scanning</h4>
              <p class="text-xs text-gray-400 max-w-xs font-sans">
                GPT is examining skills, verifying resume match factors, and parsing tailored optimizations.
              </p>
            </div>
          </div>
        )}

        {/* SCAN RESULTS PANEL */}
        {scanResult && !scanning && (
          <div class="space-y-6 animate-fade-in-up pb-8">
            
            {/* visual score radial circle */}
            <div class="flex flex-col items-center justify-center py-4 bg-white/5 border border-white/5 rounded-2xl p-6 shadow-inner relative">
              <div class="absolute top-2 left-2 flex items-center space-x-1">
                <span class="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-ping"></span>
                <span class="text-[9px] uppercase font-bold tracking-widest text-indigo-400 font-display">Scan Summary</span>
              </div>

              {/* Radial Circle */}
              <div class="relative w-32 h-32 flex items-center justify-center mt-2">
                <svg class="w-full h-full transform -rotate-90">
                  {/* Gray background track */}
                  <circle
                    cx="64"
                    cy="64"
                    r={radius}
                    fill="transparent"
                    stroke="rgba(255,255,255,0.05)"
                    strokeWidth="8"
                  />
                  {/* Glowing progress stroke */}
                  <circle
                    cx="64"
                    cy="64"
                    r={radius}
                    fill="transparent"
                    className={`${getScoreColor(scorePercent)} transition-all duration-1000`}
                    strokeWidth="8"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    strokeLinecap="round"
                  />
                </svg>
                <div class="absolute text-center">
                  <span class="font-display font-extrabold text-3xl text-white tracking-tight">
                    {scorePercent}
                  </span>
                  <span class="text-xs text-gray-500 block -mt-1 font-semibold uppercase tracking-widest font-display">% MATCH</span>
                </div>
              </div>

              {/* Alignment Category Badging */}
              <p class="text-xs text-gray-400 font-medium text-center max-w-xs mt-4">
                {scorePercent >= 85
                  ? "Outstanding candidate alignment! Very minor tweaks required before submission."
                  : scorePercent >= 70
                  ? "Strong skills foundation. Incorporate missing keywords to boost pipeline matches."
                  : "Moderate compatibility. Substantial additions recommended to stand out."}
              </p>
            </div>

            {/* MATCHED KEYWORDS PANEL */}
            {scanResult.matchedKeywords && scanResult.matchedKeywords.length > 0 && (
              <div class="space-y-2">
                <h5 class="text-xs font-semibold text-gray-400 uppercase tracking-wider font-display flex items-center space-x-1.5">
                  <CheckCircle size={13} class="text-emerald-400" />
                  <span>Skills Matched ({scanResult.matchedKeywords.length})</span>
                </h5>
                <div class="flex flex-wrap gap-1.5">
                  {scanResult.matchedKeywords.map((tag, idx) => (
                    <span key={idx} class="text-[10px] px-2 py-0.5 rounded-full font-semibold border border-emerald-500/20 bg-emerald-500/5 text-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.05)]">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* MISSING KEYWORDS PANEL */}
            {scanResult.missingKeywords && scanResult.missingKeywords.length > 0 && (
              <div class="space-y-2">
                <h5 class="text-xs font-semibold text-gray-400 uppercase tracking-wider font-display flex items-center space-x-1.5">
                  <AlertTriangle size={13} class="text-amber-400" />
                  <span>Missing Keywords ({scanResult.missingKeywords.length})</span>
                </h5>
                <div class="flex flex-wrap gap-1.5">
                  {scanResult.missingKeywords.map((tag, idx) => (
                    <span key={idx} class="text-[10px] px-2 py-0.5 rounded-full font-semibold border border-amber-500/20 bg-amber-500/5 text-amber-400">
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* SUGGESTIONS LIST PANEL */}
            {scanResult.suggestions && scanResult.suggestions.length > 0 && (
              <div class="space-y-3">
                <h5 class="text-xs font-semibold text-gray-400 uppercase tracking-wider font-display flex items-center space-x-1.5">
                  <Lightbulb size={13} class="text-indigo-400" />
                  <span>Tailored Optimizations</span>
                </h5>
                <div class="space-y-2">
                  {scanResult.suggestions.map((suggestion, idx) => (
                    <div key={idx} class="bg-white/5 border border-white/5 rounded-xl p-3 flex items-start space-x-2 text-[11px] leading-relaxed text-gray-300">
                      <span class="text-indigo-400 font-bold font-display mt-0.5">0{idx + 1}.</span>
                      <p>{suggestion}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ACTIONS PANEL */}
            <div class="flex items-center space-x-2 pt-4">
              {/* Reset analyzer */}
              <button
                onClick={() => {
                  setScanResult(null);
                  setResumeText('');
                  setJobDescription('');
                }}
                class="flex-grow flex items-center justify-center space-x-1.5 py-2.5 px-3 border border-white/10 rounded-lg text-xs font-bold text-gray-300 bg-white/5 hover:bg-white/10 transition-all cursor-pointer font-sans"
              >
                <RefreshCw size={13} />
                <span>Scan New Resume</span>
              </button>

              {/* Save result */}
              {selectedAppId && (
                <button
                  onClick={handleSaveToApplication}
                  class="flex-grow flex items-center justify-center space-x-1.5 py-2.5 px-3 rounded-lg text-xs font-bold text-white btn-gradient cursor-pointer"
                >
                  <Save size={13} />
                  <span>Link to Application</span>
                </button>
              )}
            </div>

          </div>
        )}

      </div>
    </div>
  );
}
