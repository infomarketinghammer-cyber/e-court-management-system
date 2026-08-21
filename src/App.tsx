/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { User, Case, Hearing, EmailLog } from './types';
import LoginForm from './components/LoginForm';
import DashboardHeader from './components/DashboardHeader';
import CaseSearch from './components/CaseSearch';
import CaseDetailView from './components/CaseDetailView';
import AttorneyWorkspace from './components/AttorneyWorkspace';
import ClientWorkspace from './components/ClientWorkspace';
import EmailOutbox from './components/EmailOutbox';
import { FutureCasePredictor } from './components/FutureCasePredictor';
import { Landmark, Scale, LayoutDashboard, Search, Mail, Sparkles, AlertCircle, Building, Bot, X, MessageSquare, ArrowRight, ShieldAlert } from 'lucide-react';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  
  // Dashboard Navigation Tabs
  const [activeTab, setActiveTab] = useState<'dashboard' | 'search' | 'insights' | 'outbox' | 'strategy'>('dashboard');

  // Core full-stack state
  const [trackedCases, setTrackedCases] = useState<Case[]>([]);
  const [allHearings, setAllHearings] = useState<Hearing[]>([]);
  const [emailLogs, setEmailLogs] = useState<EmailLog[]>([]);
  const [selectedCase, setSelectedCase] = useState<Case | null>(null);
  
  const [loading, setLoading] = useState(false);
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const [schedulerLoading, setSchedulerLoading] = useState(false);

  // AI Coach welcome pop-up state
  const [showAiCoachWelcome, setShowAiCoachWelcome] = useState(false);
  const [autoOpenChat, setAutoOpenChat] = useState(false);

  // Supabase Cloud database status
  const [supabaseStatus, setSupabaseStatus] = useState<any>(null);
  const [showSupabaseModal, setShowSupabaseModal] = useState(false);
  const [dismissedSyncWarning, setDismissedSyncWarning] = useState(false);

  const fetchSupabaseStatus = async () => {
    try {
      const res = await fetch('/api/supabase/status');
      if (res.ok) {
        const data = await res.json();
        setSupabaseStatus(data);
      }
    } catch (e) {
      console.error("Error fetching Supabase configuration status", e);
    }
  };

  const handleRetrySupabase = async () => {
    try {
      const res = await fetch('/api/supabase/retry', { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        if (data.success) {
          setSupabaseStatus((prev: any) => prev ? { ...prev, status: data.status } : null);
          // Refresh cases and other database items after successful cloud connection sync!
          fetchDashboardData();
        }
      }
    } catch (e) {
      console.error("Error triggering Supabase retry sync", e);
    }
  };

  // Poll/fetch on mount and periodically to keep the badge perfectly updated
  useEffect(() => {
    fetchSupabaseStatus();
    const interval = setInterval(fetchSupabaseStatus, 30000); // refresh every 30s
    return () => clearInterval(interval);
  }, []);

  // Load user session on startup
  useEffect(() => {
    const cachedUser = localStorage.getItem('lexicis_session_user');
    if (cachedUser) {
      try {
        const parsed = JSON.parse(cachedUser);
        setUser(parsed);
      } catch (e) {
        console.error("Session restoration error", e);
      }
    }
  }, []);

  // Trigger AI Coach popup on session login or mount
  useEffect(() => {
    if (user) {
      const dismissed = sessionStorage.getItem('lexicis_dismissed_welcome_coach');
      if (!dismissed) {
        const timer = setTimeout(() => {
          setShowAiCoachWelcome(true);
        }, 1200);
        return () => clearTimeout(timer);
      }
    } else {
      setShowAiCoachWelcome(false);
    }
  }, [user]);

  // Fetch dashboard collections whenever user state changes
  useEffect(() => {
    if (user) {
      fetchDashboardData();
    } else {
      // Clear data on logout
      setTrackedCases([]);
      setAllHearings([]);
      setEmailLogs([]);
      setSelectedCase(null);
    }
  }, [user]);

  const fetchDashboardData = async () => {
    if (!user) return;
    setLoading(true);
    try {
      // 1. Fetch cases tracked by this user
      const casesRes = await fetch(`/api/cases/tracked?userId=${user.id}`);
      let currentTracked: Case[] = [];
      if (casesRes.ok) {
        currentTracked = await casesRes.json();
        setTrackedCases(currentTracked);
        
        // Auto-select first case if nothing is selected yet
        if (currentTracked.length > 0 && !selectedCase) {
          setSelectedCase(currentTracked[0]);
        } else if (selectedCase) {
          // Keep current selected case reference updated
          const updatedSelected = currentTracked.find(c => c.id === selectedCase.id);
          if (updatedSelected) {
            setSelectedCase(updatedSelected);
          }
        }
      }

      // 2. Fetch all list hearings
      const hearingsRes = await fetch('/api/hearings');
      if (hearingsRes.ok) {
        const hearingsData = await hearingsRes.json();
        setAllHearings(hearingsData);
      }

      // 3. Fetch all dispatched email notification logs
      const emailsRes = await fetch('/api/email-logs');
      if (emailsRes.ok) {
        const logsData = await emailsRes.json();
        setEmailLogs(logsData);
      }

    } catch (e) {
      console.error("Error loading full stack dashboard state", e);
    } finally {
      setLoading(false);
      setIsInitialLoad(false);
    }
  };

  const handleLogin = (loggedInUser: User) => {
    localStorage.setItem('lexicis_session_user', JSON.stringify(loggedInUser));
    setUser(loggedInUser);
    setActiveTab('dashboard');
  };

  const handleLogout = () => {
    localStorage.removeItem('lexicis_session_user');
    setUser(null);
    setIsInitialLoad(true);
  };

  const triggerSchedulerManual = async () => {
    setSchedulerLoading(true);
    try {
      const res = await fetch('/api/scheduler/run', { method: 'POST' });
      if (res.ok) {
        // Refresh email logs and hearings
        await fetchDashboardData();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSchedulerLoading(false);
    }
  };

  const selectCaseFromWorkspace = (c: Case) => {
    setSelectedCase(c);
    // Switch client to active insights view to review files
    setActiveTab('insights');
  };

  // Get case ids list for search tracking verification
  const trackedCaseIds = trackedCases.map(c => c.id);

  if (!user) {
    return <LoginForm onAuthSuccess={handleLogin} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans selection:bg-amber-100 selection:text-amber-900">
      
      {/* Universal Dashboard Header Controls */}
      <DashboardHeader
        user={user}
        onLogout={handleLogout}
        onTriggerScheduler={triggerSchedulerManual}
        schedulerLoading={schedulerLoading}
        emailCount={emailLogs.length}
        supabaseStatus={supabaseStatus}
        onRetrySupabase={handleRetrySupabase}
        showSupabaseModal={showSupabaseModal}
        setShowSupabaseModal={setShowSupabaseModal}
      />

      {/* Main Dashboard Panel body */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Navigation Tabs Bar */}
        <div className="flex border-b border-slate-250 pb-px mb-8 justify-between items-center flex-nowrap gap-4 overflow-x-auto scrollbar-none">
          <div className="flex space-x-1 overflow-x-auto scrollbar-none flex-nowrap pb-1">
            
            {/* Tab: Dashboard / Portfolio */}
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`flex items-center space-x-1.5 py-2 px-3 sm:px-4 text-xs sm:text-sm font-semibold border-b-2 transition-all cursor-pointer whitespace-nowrap flex-shrink-0 ${
                activeTab === 'dashboard'
                  ? 'border-slate-900 text-slate-950 font-bold'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
              id="tab-btn-dashboard"
            >
              <LayoutDashboard className="h-4 w-4 flex-shrink-0" />
              <span>{user.role === 'attorney' ? 'Counsel Workspace' : 'My Portfolio'}</span>
            </button>

            {/* Tab: Search Registry */}
            <button
              onClick={() => setActiveTab('search')}
              className={`flex items-center space-x-1.5 py-2 px-3 sm:px-4 text-xs sm:text-sm font-semibold border-b-2 transition-all cursor-pointer whitespace-nowrap flex-shrink-0 ${
                activeTab === 'search'
                  ? 'border-slate-900 text-slate-950 font-bold'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
              id="tab-btn-search"
            >
              <Search className="h-4 w-4 flex-shrink-0" />
              <span>Search Registry</span>
            </button>

            {/* Tab: Case Strategy & Predictor */}
            <button
              onClick={() => setActiveTab('strategy')}
              className={`flex items-center space-x-1.5 py-2 px-3 sm:px-4 text-xs sm:text-sm font-semibold border-b-2 transition-all cursor-pointer whitespace-nowrap flex-shrink-0 ${
                activeTab === 'strategy'
                  ? 'border-indigo-600 text-indigo-950 font-bold'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
              id="tab-btn-strategy"
            >
              <ShieldAlert className="h-4 w-4 text-indigo-600 flex-shrink-0" />
              <span className="flex items-center gap-1.5">
                <span>Legal Strategy & Predictor</span>
                <span className="bg-indigo-600 text-white text-[10px] font-extrabold px-1.5 py-0.5 rounded-full">NEW</span>
              </span>
            </button>

            {/* Tab: AI Insights */}
            <button
              onClick={() => setActiveTab('insights')}
              disabled={!selectedCase}
              className={`flex items-center space-x-1.5 py-2 px-3 sm:px-4 text-xs sm:text-sm font-semibold border-b-2 transition-all cursor-pointer whitespace-nowrap flex-shrink-0 ${
                !selectedCase ? 'opacity-40 cursor-not-allowed' : ''
              } ${
                activeTab === 'insights'
                  ? 'border-slate-900 text-slate-950 font-bold'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
              title={!selectedCase ? "Please link and select a case file first." : "View complete timeline and AI recovery suggestions"}
              id="tab-btn-insights"
            >
              <Sparkles className="h-4 w-4 text-amber-500 fill-current flex-shrink-0" />
              <span>Active Case & AI Coach</span>
            </button>

            {/* Tab: Email Outbox logs */}
            <button
              onClick={() => setActiveTab('outbox')}
              className={`flex items-center space-x-1.5 py-2 px-3 sm:px-4 text-xs sm:text-sm font-semibold border-b-2 transition-all cursor-pointer whitespace-nowrap flex-shrink-0 ${
                activeTab === 'outbox'
                  ? 'border-slate-900 text-slate-950 font-bold'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
              id="tab-btn-outbox"
            >
              <Mail className="h-4 w-4 flex-shrink-0" />
              <span>Email Logs</span>
            </button>

          </div>
        </div>

        {/* Dynamic Loading Overlay spinner */}
        {isInitialLoad ? (
          <div className="flex flex-col items-center justify-center py-24 space-y-3">
            <Scale className="h-10 w-10 text-amber-500 animate-pulse" />
            <p className="text-sm text-slate-500 font-medium">Synchronizing with E-Court registries...</p>
          </div>
        ) : (
          <div className="animate-fade-in">
            
            {/* VIEW: Main Workspace (Dashboard) */}
            {activeTab === 'dashboard' && (
              <div className="space-y-6">

                {user.role === 'attorney' ? (
                  <AttorneyWorkspace
                    attorneyName={user.name}
                    trackedCases={trackedCases}
                    globalCases={[]}
                    onRefresh={fetchDashboardData}
                    onSelectCase={selectCaseFromWorkspace}
                    selectedCaseId={selectedCase?.id}
                  />
                ) : (
                  <ClientWorkspace
                    trackedCases={trackedCases}
                    allHearings={allHearings}
                    onSelectCase={selectCaseFromWorkspace}
                    selectedCaseId={selectedCase?.id}
                  />
                )}
              </div>
            )}

            {/* VIEW: Search Registry */}
            {activeTab === 'search' && (
              <CaseSearch
                userId={user.id}
                onCaseAdded={fetchDashboardData}
                trackedCaseIds={trackedCaseIds}
              />
            )}

            {/* VIEW: Active Case Details & AI Coach insights */}
            {activeTab === 'insights' && selectedCase && (
              <CaseDetailView
                caseItem={selectedCase}
                onRefresh={fetchDashboardData}
                userRole={user.role}
                autoOpenChat={autoOpenChat}
                onChatOpenChange={setAutoOpenChat}
              />
            )}

            {/* VIEW: Outbox Logs */}
            {activeTab === 'outbox' && (
              <EmailOutbox
                emailLogs={emailLogs}
                onRefresh={fetchDashboardData}
              />
            )}

            {/* VIEW: Legal Strategy & Predictor */}
            {activeTab === 'strategy' && (
              <FutureCasePredictor
                onSaveAsCase={(newCase) => {
                  fetchDashboardData();
                  setSelectedCase(newCase);
                  setActiveTab('insights');
                }}
              />
            )}

          </div>
        )}

      </main>

      {/* Corporate Legal Footer */}
      <footer className="bg-slate-900 border-t border-slate-850 py-8 text-xs text-slate-400 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-3">
          <div className="flex justify-center space-x-2 items-center text-slate-300">
            <Scale className="h-4 w-4 text-amber-500" />
            <span className="font-display font-bold tracking-wider">LEXICIS LEGAL LABS</span>
          </div>
          <p className="text-[10px] text-slate-500">
            © 2026 Lexicis legal Solutions Inc. All rights reserved. Confidential and Proprietary Client Portal.
          </p>
        </div>
      </footer>

      {/* ========================================== */}
      {/* PROFESSIONAL AI COACH PROMPT POP-UP MODAL */}
      {/* ========================================== */}
      {showAiCoachWelcome && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-fade-in" id="ai-coach-welcome-backdrop">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-2xl max-w-md w-full overflow-hidden animate-fade-in relative flex flex-col max-h-[92vh] overflow-y-auto scrollbar-none" id="ai-coach-welcome-modal">
            
            {/* Header / Graphic */}
            <div className="bg-slate-900 text-white p-6 relative overflow-hidden">
              <div className="absolute top-0 right-0 -mr-6 -mt-6 p-12 bg-indigo-600 rounded-full opacity-20"></div>
              
              <button
                onClick={() => {
                  setShowAiCoachWelcome(false);
                  sessionStorage.setItem('lexicis_dismissed_welcome_coach', 'true');
                }}
                className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 rounded-full hover:bg-slate-800 cursor-pointer transition-colors"
                title="Dismiss Welcome Coach"
                id="ai-coach-welcome-close"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="flex items-center space-x-3 mb-3">
                <div className="bg-indigo-600 p-2.5 rounded-xl border border-indigo-500 shadow-sm">
                  <Bot className="h-6 w-6 text-white" />
                </div>
                <div className="text-left">
                  <h3 className="text-sm font-extrabold font-sans uppercase tracking-wider text-slate-100">
                    AI Case Coach Engaged
                  </h3>
                  <div className="flex items-center space-x-1.5 mt-0.5">
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full status-dot bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full status-dot h-2 w-2 bg-emerald-500"></span>
                    </span>
                    <span className="text-[9px] text-slate-400 font-sans tracking-wide uppercase font-semibold">Active Advisory Module</span>
                  </div>
                </div>
              </div>

              <h4 className="text-lg font-bold font-sans tracking-tight text-amber-500 mt-2">
                Accelerate Your Litigation Strategy
              </h4>
            </div>

            {/* Content / Info list */}
            <div className="p-6 text-left space-y-4">
              <p className="text-xs text-slate-600 leading-relaxed">
                Welcome to your interactive legal advisory portal. Your AI legal companion has indexed the E-Court registries and is ready to formulate personalized trial strategies.
              </p>

              <div className="space-y-3 pt-1">
                <div className="flex items-start space-x-3">
                  <div className="bg-indigo-50 p-1 rounded-lg border border-indigo-100 shrink-0 mt-0.5">
                    <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
                  </div>
                  <div>
                    <h5 className="text-xs font-bold text-slate-900 font-sans">Strategic Next Steps</h5>
                    <p className="text-[10px] text-slate-500 leading-relaxed">Instantly mapping statutory timelines, motion filings, and trial milestones.</p>
                  </div>
                </div>

                <div className="flex items-start space-x-3">
                  <div className="bg-amber-50 p-1 rounded-lg border border-amber-100 shrink-0 mt-0.5">
                    <AlertCircle className="h-3.5 w-3.5 text-amber-600" />
                  </div>
                  <div>
                    <h5 className="text-xs font-bold text-slate-900 font-sans">Risk & Merit Evaluation</h5>
                    <p className="text-[10px] text-slate-500 leading-relaxed">Objective evaluation of case strengths based on national legal precedents.</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer Actions */}
            <div className="p-6 border-t border-slate-100 bg-slate-50/50 flex flex-col space-y-2">
              <button
                onClick={() => {
                  setShowAiCoachWelcome(false);
                  sessionStorage.setItem('lexicis_dismissed_welcome_coach', 'true');
                  
                  // Check if we have tracked cases
                  if (trackedCases.length > 0) {
                    // Make sure a case is selected
                    if (!selectedCase) {
                      setSelectedCase(trackedCases[0]);
                    }
                    setActiveTab('insights');
                    setAutoOpenChat(true);
                  } else {
                    // Switch to search and warn them
                    setActiveTab('search');
                    alert("Please search and track any case in the E-Court registry first to begin AI Strategic Coaching!");
                  }
                }}
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs py-3 px-4 rounded-xl shadow-md hover:shadow-lg transition-all cursor-pointer flex items-center justify-center space-x-2 animate-pulse"
                id="btn-ai-coach-welcome-primary"
              >
                <MessageSquare className="h-4 w-4" />
                <span>Consult AI Case Coach</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>

              <button
                onClick={() => {
                  setShowAiCoachWelcome(false);
                  sessionStorage.setItem('lexicis_dismissed_welcome_coach', 'true');
                }}
                className="w-full text-slate-500 hover:text-slate-800 font-semibold text-xs py-2 px-4 rounded-xl cursor-pointer transition-colors text-center"
                id="btn-ai-coach-welcome-secondary"
              >
                Maybe Later
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
