/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { User, UserRole } from '../types';
import { Scale, Lock, Mail, User as UserIcon, Phone, Briefcase, ChevronRight, Info, MapPin } from 'lucide-react';

interface LoginFormProps {
  onAuthSuccess: (user: User) => void;
}

export default function LoginForm({ onAuthSuccess }: LoginFormProps) {
  const [isLogin, setIsLogin] = useState(true);
  
  // Form States
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<UserRole>('client');
  const [phone, setPhone] = useState('');
  const [profession, setProfession] = useState('');
  const [address, setAddress] = useState('');
  const [firmName, setFirmName] = useState('');
  
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Preloaded Credentials Auto-fill Helpers
  const autofillCredentials = (userRole: 'attorney' | 'client') => {
    if (userRole === 'attorney') {
      setEmail('attorney@court.com');
      setPassword('password123');
      setIsLogin(true);
    } else {
      setEmail('client@gmail.com');
      setPassword('password123');
      setIsLogin(true);
    }
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    if (!isLogin) {
      // Client-side validation for email
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        setError("Please provide a valid, well-formed email address (e.g. user@domain.com).");
        setLoading(false);
        return;
      }
      
      if (!name || !phone || !profession || !address) {
        setError("Full Name, Mobile Number, Profession, and Address are all compulsory fields.");
        setLoading(false);
        return;
      }
    }

    const endpoint = isLogin ? '/api/auth/login' : '/api/auth/register';
    const payload = isLogin 
      ? { email, password }
      : { email, password, name, role, phone, profession, address, firmName };

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Authentication failed. Please check your credentials.");
      }

      onAuthSuccess(data.user);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-slate-50">
      <div className="max-w-md w-full space-y-8 bg-white p-8 rounded-2xl shadow-xl border border-slate-100 transition-all">
        
        {/* Branding Head */}
        <div className="text-center">
          <div className="inline-flex bg-slate-900 p-3 rounded-2xl text-amber-500 mb-4 shadow-md">
            <Scale className="h-8 w-8 stroke-[1.5]" id="login-scale-logo" />
          </div>
          <h2 className="text-3xl font-display font-extrabold text-slate-950 tracking-tight">
            LEXICIS
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            {isLogin 
              ? "Access your legal dashboard, case status tracker, and AI insights."
              : "Create an account to track court cases, schedule hearings, and view documents."
            }
          </p>
        </div>

        {/* Credentials Autocomplete Panel */}
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-2 text-xs text-amber-950">
          <div className="flex items-center space-x-2 font-semibold">
            <Info className="h-4 w-4 text-amber-600 flex-shrink-0" />
            <span>Interactive Demo Accounts Available:</span>
          </div>
          <div className="grid grid-cols-2 gap-2 mt-1">
            <button
              onClick={() => autofillCredentials('attorney')}
              className="bg-white hover:bg-slate-50 border border-amber-300 rounded-lg py-1.5 px-2.5 font-medium text-slate-800 flex items-center justify-between text-[11px] transition-colors cursor-pointer"
              id="autofill-attorney-btn"
            >
              <span>Attorney Account</span>
              <ChevronRight className="h-3.5 w-3.5 text-amber-600" />
            </button>
            <button
              onClick={() => autofillCredentials('client')}
              className="bg-white hover:bg-slate-50 border border-amber-300 rounded-lg py-1.5 px-2.5 font-medium text-slate-800 flex items-center justify-between text-[11px] transition-colors cursor-pointer"
              id="autofill-client-btn"
            >
              <span>Client Account</span>
              <ChevronRight className="h-3.5 w-3.5 text-amber-600" />
            </button>
          </div>
        </div>

        {/* Error notification */}
        {error && (
          <div className="bg-rose-50 border-l-4 border-rose-500 text-rose-800 p-3 rounded text-xs font-medium">
            {error}
          </div>
        )}

        {/* Authentication Form */}
        <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
          
          {!isLogin && (
            <>
              {/* Name field */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">Full Name (Compulsory)</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                    <UserIcon className="h-4 w-4" />
                  </span>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Adv. Rajesh Kumar / Anil Sharma"
                    className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                    id="input-name"
                  />
                </div>
              </div>

              {/* Role selection toggle */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">Account Role</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setRole('client')}
                    className={`py-2 px-3 border rounded-lg text-xs font-semibold text-center transition-all cursor-pointer ${
                      role === 'client'
                        ? 'bg-slate-900 border-slate-900 text-white shadow-sm'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                    id="btn-select-client-role"
                  >
                    Client (Case Owner)
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole('attorney')}
                    className={`py-2 px-3 border rounded-lg text-xs font-semibold text-center transition-all cursor-pointer ${
                      role === 'attorney'
                        ? 'bg-slate-900 border-slate-900 text-white shadow-sm'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                    id="btn-select-attorney-role"
                  >
                    Attorney / Counsel
                  </button>
                </div>
              </div>

              {/* Phone number */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">Mobile Number (Compulsory)</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                    <Phone className="h-4 w-4" />
                  </span>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 99999 88888"
                    className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                    id="input-phone"
                  />
                </div>
              </div>

              {/* Profession */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">Profession (Compulsory)</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                    <Briefcase className="h-4 w-4" />
                  </span>
                  <input
                    type="text"
                    required
                    value={profession}
                    onChange={(e) => setProfession(e.target.value)}
                    placeholder="e.g. Businessman, Doctor, Builder"
                    className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                    id="input-profession"
                  />
                </div>
              </div>

              {/* Address */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">Address (Compulsory)</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                    <MapPin className="h-4 w-4" />
                  </span>
                  <input
                    type="text"
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Full residential or commercial address"
                    className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                    id="input-address"
                  />
                </div>
              </div>

              {/* Firm Name (Conditional for attorney) */}
              {role === 'attorney' && (
                <div className="animate-fade-in">
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">Law Firm Name</label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                      <Briefcase className="h-4 w-4" />
                    </span>
                    <input
                      type="text"
                      required
                      value={firmName}
                      onChange={(e) => setFirmName(e.target.value)}
                      placeholder="Legacy Law Partners LLP"
                      className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                      id="input-firm"
                    />
                  </div>
                </div>
              )}
            </>
          )}

          {/* Email address */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">Email Address</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                <Mail className="h-4 w-4" />
              </span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="attorney@court.com / client@gmail.com"
                className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                id="input-email"
              />
            </div>
          </div>

          {/* Password */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">Password</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                <Lock className="h-4 w-4" />
              </span>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
                id="input-password"
              />
            </div>
          </div>

          {/* Submit Action */}
          <button
            type="submit"
            disabled={loading}
            className="w-full mt-4 flex justify-center py-2.5 px-4 border border-transparent rounded-lg text-sm font-semibold text-slate-950 bg-amber-500 hover:bg-amber-400 hover:shadow-lg transition-all cursor-pointer"
            id="btn-auth-submit"
          >
            {loading ? "Processing Securely..." : (isLogin ? "Sign In to Portal" : "Complete Registration")}
          </button>
        </form>

        {/* Toggle between register and login */}
        <div className="text-center pt-2">
          <button
            onClick={() => {
              setIsLogin(!isLogin);
              setError('');
            }}
            className="text-xs text-amber-600 hover:text-amber-700 font-medium cursor-pointer underline"
            id="btn-toggle-auth-mode"
          >
            {isLogin 
              ? "New here? Create a professional secure account" 
              : "Already registered? Login to your account"
            }
          </button>
        </div>

      </div>
    </div>
  );
}
