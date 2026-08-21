/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { User } from '../types';
import { Scale, LogOut, Clock, Shield, Bell, Zap, Database, AlertTriangle, Check, RefreshCw, X, ExternalLink, Copy } from 'lucide-react';

interface DashboardHeaderProps {
  user: User;
  onLogout: () => void;
  onTriggerScheduler: () => Promise<void>;
  schedulerLoading: boolean;
  emailCount: number;
  supabaseStatus: {
    configured: boolean;
    mode?: 'direct_postgres' | 'rest_api' | 'none';
    url: string;
    status: {
      status: 'connected' | 'disconnected' | 'error';
      error: string | null;
      url: string;
      mode?: string;
    };
    sql: string;
  } | null;
  onRetrySupabase: () => Promise<void>;
  showSupabaseModal?: boolean;
  setShowSupabaseModal?: (show: boolean) => void;
}

export default function DashboardHeader({
  user,
  onLogout,
  onTriggerScheduler,
  schedulerLoading,
  emailCount,
  supabaseStatus,
  onRetrySupabase,
  showSupabaseModal: controlledShowModal,
  setShowSupabaseModal: controlledSetShowModal
}: DashboardHeaderProps) {
  const [schedulerSuccess, setSchedulerSuccess] = useState(false);
  const [schedulerMessage, setSchedulerMessage] = useState('');
  
  const [internalShowModal, setInternalShowModal] = useState(false);
  const showSupabaseModal = controlledShowModal !== undefined ? controlledShowModal : internalShowModal;
  const setShowSupabaseModal = controlledSetShowModal !== undefined ? controlledSetShowModal : setInternalShowModal;

  const [retrying, setRetrying] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleRetry = async () => {
    setRetrying(true);
    try {
      await onRetrySupabase();
    } catch (err) {
      console.error(err);
    } finally {
      setRetrying(false);
    }
  };

  const handleCopySql = () => {
    if (supabaseStatus?.sql) {
      navigator.clipboard.writeText(supabaseStatus.sql);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleRunScheduler = async () => {
    try {
      await onTriggerScheduler();
      setSchedulerSuccess(true);
      setSchedulerMessage("Deadlines checked! Emails dispatched successfully.");
      setTimeout(() => setSchedulerSuccess(false), 4000);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <header className="bg-slate-900 border-b border-slate-800 text-white sticky top-0 z-50 shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          
          {/* Logo & Branding */}
          <div className="flex items-center space-x-3">
            <div className="bg-amber-600 p-2 rounded-lg text-slate-900">
              <Scale className="h-6 w-6 stroke-[2]" id="header-logo-icon" />
            </div>
            <div>
              <h1 className="text-lg font-display font-bold tracking-tight text-amber-500">
                LEXICIS
              </h1>
              <p className="text-[10px] text-slate-400 font-mono tracking-widest uppercase">
                Case Tracker & AI Insights
              </p>
            </div>
          </div>

          {/* Right Navigation Controls */}
          <div className="flex items-center space-x-3">
            
            {/* Notification logs badge */}
            <div className="relative p-1.5 text-slate-400 hover:text-white transition-colors">
              <Bell className="h-5 w-5" />
              {emailCount > 0 && (
                <span className="absolute top-0 right-0 inline-flex items-center justify-center px-1.5 py-0.5 text-[9px] font-bold leading-none text-slate-900 bg-amber-500 rounded-full">
                  {emailCount}
                </span>
              )}
            </div>

            {/* User credentials & profile */}
            <div className="flex items-center space-x-3 pl-2 border-l border-slate-800">
              <div className="text-right hidden sm:block">
                <div className="text-xs font-semibold text-slate-200">{user.name}</div>
                <div className="flex items-center justify-end space-x-1 mt-0.5">
                  <Shield className="h-2.5 w-2.5 text-amber-500" />
                  <span className="text-[10px] uppercase tracking-wider font-mono text-amber-500">
                    {user.role}
                  </span>
                </div>
              </div>
              
              <button
                onClick={onLogout}
                className="p-1.5 rounded-md hover:bg-slate-800 text-slate-400 hover:text-rose-400 transition-all cursor-pointer"
                title="Logout of session"
                id="btn-logout"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>

          </div>
        </div>
      </div>

      {/* Instant Notification Toast for manual scheduler click */}
      {schedulerSuccess && (
        <div className="bg-amber-600 text-slate-950 px-4 py-2 text-center text-xs font-semibold flex items-center justify-center space-x-2 animate-fade-in">
          <Zap className="h-3.5 w-3.5 fill-current" />
          <span>{schedulerMessage} Email notices dispatched in real-time to registered tracking emails.</span>
        </div>
      )}

      {/* Supabase Connection Details & Setup Guidance Modal */}
      {showSupabaseModal && supabaseStatus && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-850 rounded-2xl max-w-lg w-full p-6 text-left shadow-2xl relative space-y-5">
            <button 
              onClick={() => setShowSupabaseModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-center space-x-3 text-amber-500">
              <Database className="h-6 w-6" />
              <h3 className="text-lg font-display font-bold text-white">Supabase Cloud Sync Status</h3>
            </div>

            <div className="space-y-4 text-slate-300 text-sm">
              <div className="p-4 rounded-xl bg-slate-850 border border-slate-800 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-mono text-slate-400 uppercase tracking-wider">Project URL</span>
                  <span className="text-xs text-slate-300 font-mono flex items-center space-x-1 bg-slate-900 px-2.5 py-1 rounded border border-slate-800">
                    <span>{supabaseStatus.url}</span>
                    <ExternalLink className="h-3 w-3 text-slate-500" />
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-xs font-mono text-slate-400 uppercase tracking-wider">Sync State</span>
                  <span className={`text-xs font-bold font-mono px-2.5 py-1 rounded flex items-center space-x-1.5 ${
                    !supabaseStatus.configured
                      ? 'bg-slate-950 text-slate-400 border border-slate-800'
                      : supabaseStatus.status.status === 'connected'
                      ? 'bg-emerald-950/60 text-emerald-400 border border-emerald-900/50'
                      : 'bg-rose-950/60 text-rose-400 border border-rose-900/50'
                  }`}>
                    <span className={`h-1.5 w-1.5 rounded-full ${
                      !supabaseStatus.configured
                        ? 'bg-slate-500'
                        : supabaseStatus.status.status === 'connected'
                        ? 'bg-emerald-400'
                        : 'bg-rose-400'
                    }`}></span>
                    <span>
                      {!supabaseStatus.configured
                        ? 'Local File Storage Fallback'
                        : supabaseStatus.status.status === 'connected'
                        ? 'Connected & Syncing Live'
                        : 'Cloud Connection Error'}
                    </span>
                  </span>
                </div>
              </div>

              {!supabaseStatus.configured ? (
                <div className="space-y-3">
                  <div className="bg-amber-950/30 border border-amber-900/40 p-4 rounded-xl text-xs leading-relaxed text-amber-200">
                    <p className="font-semibold mb-1">💡 Connect Supabase Cloud Storage</p>
                    <p>You can connect using either your <strong>Direct Connection String</strong> (Recommended - Auto-creates tables!) or your <strong>Publishable / Anon API Key</strong>.</p>
                  </div>
                  <div className="space-y-2.5 bg-slate-950 p-4 rounded-xl border border-slate-800 text-xs text-slate-400">
                    <p className="font-bold text-slate-200">Method 1: Direct Connection String (Auto-creates tables)</p>
                    <ol className="list-decimal pl-4 space-y-1">
                      <li>In AI Studio, open <strong>Settings &gt; Secrets</strong>.</li>
                      <li>Add secret <code className="text-amber-400 font-mono">DATABASE_URL</code> with your Supabase direct string (e.g. <code className="text-slate-300 font-mono">postgresql://postgres:[PASSWORD]@db.yjutgidukcaknqmsoccg.supabase.co:5432/postgres</code>).</li>
                      <li>Restart dev server — tables and sync are initialized automatically!</li>
                    </ol>

                    <p className="font-bold text-slate-200 pt-2 border-t border-slate-800">Method 2: Publishable / Anon Key</p>
                    <ol className="list-decimal pl-4 space-y-1">
                      <li>Add secret <code className="text-amber-400 font-mono">SUPABASE_KEY</code> with your Supabase Key.</li>
                      <li>Run the SQL snippet in Supabase SQL Editor to create the state table.</li>
                    </ol>
                  </div>
                </div>
              ) : supabaseStatus.status.status === 'connected' ? (
                <div className="space-y-3">
                  <div className="bg-emerald-950/30 border border-emerald-900/40 p-4 rounded-xl text-xs leading-relaxed text-emerald-200 flex items-start space-x-2.5">
                    <Check className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold mb-0.5">Live Database Connected ({supabaseStatus.mode === 'direct_postgres' ? 'Direct PostgreSQL' : 'REST API'})!</p>
                      <p>All application state is securely written to your Supabase project in real-time. In case your browser cache is cleared or other devices access the app, the case tracker stays perfectly in sync.</p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="bg-rose-950/30 border border-rose-900/40 p-4 rounded-xl text-xs leading-relaxed text-rose-200 flex items-start space-x-2.5">
                    <AlertTriangle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold mb-0.5">Supabase Connection Notice</p>
                      <p className="mb-2">
                        {supabaseStatus.mode === 'direct_postgres' 
                          ? 'Could not connect via direct PostgreSQL string. Please verify your password and port in DATABASE_URL.'
                          : 'Connected via REST API, but the state table is missing or RLS policy blocked access.'}
                      </p>
                      <p className="text-[11px] font-mono text-rose-300 bg-slate-950/80 p-2 rounded border border-rose-900/30">
                        Error details: {supabaseStatus.status.error || "Connection error"}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-semibold text-slate-300">Option 1: Paste Direct Connection String into DATABASE_URL secret (Auto-creates tables)</span>
                    </div>
                    <div className="flex justify-between items-center pt-2">
                      <span className="text-xs font-semibold text-slate-300">Option 2: Run this SQL on Supabase Editor:</span>
                      <button
                        onClick={handleCopySql}
                        className="text-xs text-amber-500 hover:text-amber-400 font-medium flex items-center space-x-1 cursor-pointer bg-slate-850 hover:bg-slate-800 px-2 py-1 rounded transition-all"
                      >
                        {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                        <span>{copied ? 'Copied' : 'Copy SQL'}</span>
                      </button>
                    </div>
                    <pre className="text-[10px] font-mono p-3 rounded-lg bg-slate-950 text-emerald-400 overflow-x-auto border border-slate-850 leading-relaxed max-h-40 overflow-y-auto">
                      {supabaseStatus.sql}
                    </pre>
                  </div>

                  <button
                    onClick={handleRetry}
                    disabled={retrying}
                    className="w-full bg-amber-600 hover:bg-amber-700 text-slate-950 font-bold text-xs py-2.5 px-4 rounded-xl flex items-center justify-center space-x-2 transition-all cursor-pointer shadow-sm hover:shadow"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${retrying ? 'animate-spin' : ''}`} />
                    <span>{retrying ? 'Testing Sync...' : 'Test Sync Connection Now'}</span>
                  </button>
                </div>
              )}
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setShowSupabaseModal(false)}
                className="bg-slate-800 hover:bg-slate-750 text-white font-semibold text-xs py-2 px-4 rounded-lg cursor-pointer transition-all"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
