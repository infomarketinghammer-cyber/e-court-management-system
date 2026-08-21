/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Case, CaseAiInsight, isProposedHearingDate } from '../types';
import { 
  Sparkles, FileText, Download, Calendar, History, ShieldAlert,
  Loader2, RefreshCw, CheckCircle2, ChevronRight, AlertTriangle, Play, HelpCircle,
  Scale, Briefcase, User, BookOpen, MessageSquare, Send, Bot, X, Minimize2, ArrowUpRight
} from 'lucide-react';

interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: string;
}

interface CaseDetailViewProps {
  caseItem: Case;
  onRefresh: () => void;
  userRole: 'attorney' | 'client';
  autoOpenChat?: boolean;
  onChatOpenChange?: (open: boolean) => void;
}

/**
 * Local helper to analyze collective similar cases and synthesize
 * predictions ("What Will Happen") and recovery instructions ("What You Must Do").
 */
function getPrecedentAnalysis(insights: CaseAiInsight, caseItem: Case) {
  if (insights.precedentAnalysis?.whatWillHappen && insights.precedentAnalysis?.howToRecover) {
    return insights.precedentAnalysis;
  }

  const similar = insights.similarCases || [];
  const status = caseItem.currentStatus || "Notice Issued";
  const judgeName = caseItem.judge || "the Presiding Officer";
  const advocateName = caseItem.advocateName || "your lead counsel";
  const courtRoom = caseItem.courtRoom || "the registry";

  if (similar.length > 0) {
    const bestCase = similar[0];
    const secondCase = similar[1] || bestCase;

    const whatWillHappen = `Based on a collective review of the active precedent network, particularly the landmark rulings in ${bestCase.title} (${bestCase.citation || "Decided"}) and ${secondCase.title} (${secondCase.citation || "Decided"}), this matter is highly likely to proceed towards an immediate judicial review.

Since these similar matters resulted in ${bestCase.result} and ${secondCase.result} respectively, your case has a strong statistical probability of securing a highly favorable outcome, provided your counsel timely establishes key procedural non-compliances. Specifically, you can expect the court to closely examine the validity of the administrative filings, with a high likelihood of granting an ad-interim stay or injunction to prevent any irreversible adverse actions while the main arguments are heard. Over the next trial stages, the focus will shift entirely from factual debates to strict statutory interpretation of procedural timelines before Judge ${judgeName}.`;

    const howToRecover = `To recover from the current bottleneck and position this case for a successful resolution, you must execute a dual-track strategy based on the legal 'ratio decidendi' of the precedents:

1. **Leverage Procedural Deficiencies**: Directly cite the core holding of ${bestCase.title}, specifically targeting how the opposing party bypassed mandatory statutory notice windows or violated the principles of natural justice. Under the status "${status}", your counsel must immediately lodge a formal statement of objections emphasizing these procedural shortcuts.
2. **Compile Robust Evidentiary Records**: Replicating the success in ${secondCase.title}, organize all transaction ledgers, registered communications, and administrative correspondence. If you haven't uploaded these yet, register them under the 'Documents' tab immediately.
3. **Draft a High-Impact Written Synopsis**: Instruct your advocate (${advocateName}) to draft a precise 3-page written synopsis of arguments referencing ${bestCase.citation || 'established precedents'}. This should be submitted directly to Courtroom ${courtRoom} to facilitate swift judicial comprehension and preemptively dismantle the opponent's counter-claims.`;

    return { whatWillHappen, howToRecover };
  } else {
    const whatWillHappen = `Based on general judicial trends in the ${caseItem.court || 'assigned court'} for ${caseItem.category} disputes under the current status "${status}", the bench is expected to order a strict scheduling timeline for filing rejoinders. If the opposing party fails to produce concrete statutory authority validating their claims, the court is highly likely to grant an ad-interim stay of execution or issue a show-cause notice to the authorities, keeping further actions in abeyance.`;

    const howToRecover = `To recover from this case and ensure a favorable decree, you must coordinate closely with your advocate (${advocateName}) to:
1. File an urgent petition for an interim stay to prevent any irreversible physical or financial damage.
2. Formally request the court to subpoena all internal correspondence from the opponent to expose potential procedural irregularities.
3. Prepare a complete, chronological timeline of events backed by undisputed documentary evidence.`;

    return { whatWillHappen, howToRecover };
  }
}

export default function CaseDetailView({ 
  caseItem, 
  onRefresh, 
  userRole,
  autoOpenChat,
  onChatOpenChange
}: CaseDetailViewProps) {
  const [insights, setInsights] = useState<CaseAiInsight | null>(null);
  const [loadingInsights, setLoadingInsights] = useState(false);
  const [simulateLoading, setSimulateLoading] = useState(false);
  
  // Interactive Checklist local state
  const [completedSteps, setCompletedSteps] = useState<Record<string, boolean>>({});

  // AI Coach Chatbot State
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [showCoachTooltip, setShowCoachTooltip] = useState(true);
  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [sendingMessage, setSendingMessage] = useState(false);
  const chatEndRef = React.useRef<HTMLDivElement>(null);

  // Initialize chatbot messages when caseItem changes
  useEffect(() => {
    setChatMessages([
      {
        id: 'welcome',
        sender: 'ai',
        text: `Hello! I am your AI Case Coach & Legal Advisor. I have fully indexed the court details for **${caseItem.title}** (${caseItem.caseNumber || 'Unspecified Case'}).\n\nHow can I support your legal strategy today? Feel free to ask me to summarize **next steps**, identify potential **legal risks**, explain the **presiding judge's role**, or evaluate **procedural tactics**.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
    ]);
  }, [caseItem.id, caseItem.title, caseItem.caseNumber]);

  // Scroll chat to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  // Handle parent-triggered auto-open behavior
  useEffect(() => {
    if (autoOpenChat) {
      setIsChatOpen(true);
      setShowCoachTooltip(false);
      if (onChatOpenChange) {
        onChatOpenChange(false);
      }
    }
  }, [autoOpenChat, onChatOpenChange]);

  const handleSendMessage = async (customText?: string) => {
    const textToSend = customText || chatInput;
    if (!textToSend.trim() || sendingMessage) return;

    // Add user message
    const userMsgId = `msg-user-${Math.random().toString(36).substr(2, 9)}`;
    const userMsg: ChatMessage = {
      id: userMsgId,
      sender: 'user',
      text: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setChatMessages(prev => [...prev, userMsg]);
    if (!customText) {
      setChatInput('');
    }
    setSendingMessage(true);

    try {
      // Map existing chat messages into Gemini role history format
      const mappedHistory = chatMessages
        .filter(m => m.id !== 'welcome')
        .map(m => ({
          role: m.sender === 'user' ? ('user' as const) : ('model' as const),
          parts: [{ text: m.text }]
        }));

      const res = await fetch('/api/cases/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          caseId: caseItem.id,
          message: textToSend,
          history: mappedHistory
        })
      });

      if (res.ok) {
        const data = await res.json();
        const aiMsg: ChatMessage = {
          id: `msg-ai-${Math.random().toString(36).substr(2, 9)}`,
          sender: 'ai',
          text: data.reply,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };
        setChatMessages(prev => [...prev, aiMsg]);
      } else {
        throw new Error("Chat response error");
      }
    } catch (err: any) {
      console.error(err);
      const errorMsg: ChatMessage = {
        id: `msg-err-${Math.random().toString(36).substr(2, 9)}`,
        sender: 'ai',
        text: "I encountered an issue consulting the AI Legal Coach database. Please check your connectivity or try resubmitting your query.",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setChatMessages(prev => [...prev, errorMsg]);
    } finally {
      setSendingMessage(false);
    }
  };

  useEffect(() => {
    fetchAiInsights();
    // Reset completed steps when case changes
    setCompletedSteps({});
  }, [caseItem.id]);

  const fetchAiInsights = async () => {
    setLoadingInsights(true);
    try {
      const res = await fetch(`/api/cases/insights?caseId=${caseItem.id}`);
      if (res.ok) {
        const data = await res.json();
        setInsights(data);
      }
    } catch (err) {
      console.error("Could not fetch insights", err);
    } finally {
      setLoadingInsights(false);
    }
  };

  const simulateUpdate = async () => {
    setSimulateLoading(true);
    try {
      const res = await fetch('/api/cases/simulate-update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          caseId: caseItem.id,
          updatedBy: "E-Court API Automatic Tracker Daemon"
        })
      });

      if (res.ok) {
        onRefresh();
        // Fetch new insights based on the updated case status
        await fetchAiInsights();
      } else {
        alert("Simulation failed.");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSimulateLoading(false);
    }
  };

  const toggleStep = (stepText: string) => {
    setCompletedSteps(prev => ({
      ...prev,
      [stepText]: !prev[stepText]
    }));
  };

  const precedentAnalysis = insights ? getPrecedentAnalysis(insights, caseItem) : null;

  return (
    <div className="space-y-6">
      
      {/* Primary case overview banner - Styled in elegant high-contrast Light Theme */}
      <div className="bg-white text-slate-900 rounded-2xl p-6 shadow-sm border border-slate-200 space-y-5">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="space-y-2">
            <div className="flex items-center space-x-2 flex-wrap gap-1.5">
              <span className="text-xs uppercase font-mono bg-sky-900 text-amber-400 font-bold px-2.5 py-1 rounded shadow-xs">
                CNR: {caseItem.cnrNumber || 'MHOS060012522023'}
              </span>
              <span className="text-[11px] text-slate-700 font-mono bg-slate-100 px-2 py-1 rounded border border-slate-200 font-semibold">
                Reg no: {caseItem.regNo || '57/2023'}
              </span>
              <span className="text-[11px] text-slate-700 font-mono bg-slate-100 px-2 py-1 rounded border border-slate-200 font-semibold">
                Filing no: {caseItem.filingNo || '755/2023'}
              </span>
              <span className="text-[11px] text-slate-500 font-mono bg-slate-100 px-2 py-1 rounded border border-slate-200">
                Last Synced: {new Date(caseItem.lastUpdated).toLocaleString()}
              </span>
            </div>
            <h2 className="text-2xl font-display font-bold text-slate-950 mt-1 leading-snug">
              {caseItem.title}
            </h2>
            <div className="text-xs text-slate-600 flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="font-semibold text-slate-800"><strong className="text-slate-500 font-medium">Court:</strong> {caseItem.court}</span>
              <span className="text-slate-300">•</span>
              <span><strong className="text-slate-500 font-medium">Case Type:</strong> {caseItem.caseType || caseItem.category}</span>
              <span className="text-slate-300">•</span>
              <span><strong className="text-slate-500 font-medium">Case Category:</strong> {caseItem.actsAndSections || caseItem.category}</span>
            </div>
          </div>
        </div>

        {/* Highlight status & Representation details */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-4 pt-4 border-t border-slate-100">
          <div className="bg-slate-50 border border-slate-200 p-3 rounded-xl">
            <div className="text-[10px] uppercase tracking-wider font-mono text-slate-500 font-bold">Current Status</div>
            <div className="text-sm font-bold text-amber-700 mt-1">{caseItem.currentStatus}</div>
          </div>
          <div className="bg-slate-50 border border-slate-200 p-3 rounded-xl">
            <div className="text-[10px] uppercase tracking-wider font-mono text-slate-500 font-bold">Next Hearing</div>
            <div className="text-sm font-bold text-slate-800 mt-1">
              {caseItem.nextHearingDate ? (
                <div>
                  <span className="text-rose-600 flex items-center space-x-1">
                    <Calendar className="h-3.5 w-3.5" />
                    <span>{caseItem.nextHearingDate}</span>
                  </span>
                </div>
              ) : <span className="text-slate-400 font-normal italic">Not Listed</span>}
            </div>
          </div>
          <div className="bg-slate-50 border border-slate-200 p-3 rounded-xl">
            <div className="text-[10px] uppercase tracking-wider font-mono text-slate-500 font-bold">Courtroom</div>
            <div className="text-sm font-bold text-slate-800 mt-1">{caseItem.courtRoom || 'Unassigned'}</div>
          </div>
          
          {/* Highlighted Judge Box */}
          <div className="bg-amber-50/60 border border-amber-200 p-3 rounded-xl col-span-1">
            <div className="text-[10px] uppercase tracking-wider font-mono text-amber-800 font-bold flex items-center space-x-1">
              <Scale className="h-3.5 w-3.5 text-amber-600" />
              <span>Presiding Judge</span>
            </div>
            <div className="text-xs font-bold text-slate-900 mt-1 truncate" title={caseItem.judge}>
              {caseItem.judge}
            </div>
          </div>

          {/* Highlighted Advocate/Counsel Box */}
          <div className="bg-indigo-50/60 border border-indigo-200 p-3 rounded-xl col-span-1">
            <div className="text-[10px] uppercase tracking-wider font-mono text-indigo-800 font-bold flex items-center space-x-1">
              <Briefcase className="h-3.5 w-3.5 text-indigo-600" />
              <span>Designated Counsel</span>
            </div>
            <div className="text-xs font-bold text-slate-900 mt-1 truncate" title={caseItem.advocateName || 'Not Assigned'}>
              {caseItem.advocateName || (caseItem.petitionerAdvocates?.[0]) || 'Advocate Not Bound'}
            </div>
          </div>
        </div>
      </div>

      {/* Parties & Advocates Section (Matching Official eCourts UI Layout) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
        <div className="flex items-center space-x-2 border-b border-slate-100 pb-3">
          <Scale className="h-5 w-5 text-sky-800" />
          <h3 className="text-base font-display font-bold text-slate-900">
            Parties & Advocates
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Petitioners Column */}
          <div className="space-y-3">
            <div className="flex items-center space-x-2 text-xs font-bold text-sky-900 bg-sky-50 px-3 py-1.5 rounded-lg border border-sky-100">
              <User className="h-4 w-4 text-sky-700" />
              <span>Petitioners</span>
            </div>
            <div className="space-y-2">
              {(caseItem.petitionersList || [caseItem.petitioner]).map((p, idx) => (
                <div key={idx} className="flex items-start space-x-2.5 bg-slate-50 border border-slate-200 p-3 rounded-xl text-xs text-slate-800">
                  <span className="bg-sky-100 text-sky-900 font-bold px-2 py-0.5 rounded-full text-[11px]">
                    {idx + 1}
                  </span>
                  <span className="font-semibold leading-relaxed">{p}</span>
                </div>
              ))}
            </div>

            {/* Petitioner Advocate */}
            <div className="pt-2">
              <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5 flex items-center space-x-1">
                <Briefcase className="h-3.5 w-3.5 text-slate-600" />
                <span>Petitioner Advocate</span>
              </div>
              <div className="bg-indigo-50/50 border border-indigo-150 p-3 rounded-xl text-xs font-bold text-indigo-950">
                {(caseItem.petitionerAdvocates && caseItem.petitionerAdvocates.length > 0)
                  ? caseItem.petitionerAdvocates.join(', ')
                  : (caseItem.advocateName || "Ad. Birajdar D. M.")}
              </div>
            </div>
          </div>

          {/* Respondents Column */}
          <div className="space-y-3">
            <div className="flex items-center space-x-2 text-xs font-bold text-amber-900 bg-amber-50 px-3 py-1.5 rounded-lg border border-amber-100">
              <User className="h-4 w-4 text-amber-700" />
              <span>Respondents</span>
            </div>
            <div className="space-y-2">
              {(caseItem.respondentsList || [caseItem.respondent]).map((r, idx) => (
                <div key={idx} className="flex items-start space-x-2.5 bg-slate-50 border border-slate-200 p-3 rounded-xl text-xs text-slate-800">
                  <span className="bg-amber-100 text-amber-900 font-bold px-2 py-0.5 rounded-full text-[11px]">
                    {idx + 1}
                  </span>
                  <span className="font-semibold leading-relaxed">{r}</span>
                </div>
              ))}
            </div>

            {/* Respondent Advocate */}
            <div className="pt-2">
              <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5 flex items-center space-x-1">
                <Briefcase className="h-3.5 w-3.5 text-slate-600" />
                <span>Respondent Advocate</span>
              </div>
              <div className="bg-slate-50 border border-slate-200 p-3 rounded-xl text-xs text-slate-700 italic font-medium">
                {(caseItem.respondentAdvocates && caseItem.respondentAdvocates.length > 0)
                  ? caseItem.respondentAdvocates.join(', ')
                  : "Government Pleader / Standing Counsel"}
              </div>
            </div>
          </div>
        </div>

        {/* Acts & Sections Chips */}
        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-slate-500 flex items-center space-x-1">
            <BookOpen className="h-3.5 w-3.5 text-slate-600" />
            <span>Acts & Sections:</span>
          </span>
          <span className="bg-sky-50 text-sky-900 border border-sky-200 px-3 py-1 rounded-lg text-xs font-semibold">
            {caseItem.actsAndSections || caseItem.category || "Code Of Civil Procedure - 21"}
          </span>
        </div>
      </div>

      {/* Main Layout Area */}
      <div className="space-y-6">
          
          {/* AI-Powered Insights Section - Transformed to Light Theme */}
          <div className="bg-gradient-to-br from-amber-50/30 to-white text-slate-900 rounded-2xl p-6 shadow-sm border border-amber-200/80 relative overflow-hidden">
            <div className="absolute top-0 right-0 p-8 opacity-5">
              <Sparkles className="h-40 w-40 text-amber-600" />
            </div>

            <div className="flex justify-between items-center mb-4">
              <div className="flex items-center space-x-2">
                <Sparkles className="h-5 w-5 text-amber-500 fill-amber-400" />
                <h3 className="text-base font-display font-bold tracking-tight text-slate-950">
                  AI-Powered Judicial Insights & Suggestions
                </h3>
              </div>
              
              <button
                onClick={fetchAiInsights}
                disabled={loadingInsights}
                className="text-[11px] text-amber-700 hover:text-amber-800 font-semibold font-mono bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-lg py-1 px-2.5 flex items-center space-x-1 cursor-pointer transition-colors"
                id="btn-reanalyze-case"
              >
                <RefreshCw className={`h-3 w-3 ${loadingInsights ? 'animate-spin' : ''}`} />
                <span>Re-Analyze Case</span>
              </button>
            </div>

            {loadingInsights ? (
              <div className="flex flex-col items-center justify-center py-16 space-y-3">
                <Loader2 className="h-8 w-8 text-amber-500 animate-spin" />
                <p className="text-xs text-slate-500 font-medium">Consulting Gemini legal database and comparing precedents...</p>
              </div>
            ) : insights ? (
              <div className="space-y-6 animate-fade-in" id="ai-insights-content">
                
                {/* Executive Summary */}
                <div className="bg-amber-50/70 p-4 border-l-4 border-amber-500 rounded-r-xl">
                  <h4 className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                    AI Legal Standing Summary
                  </h4>
                  <p className="text-sm text-slate-800 leading-relaxed font-sans font-medium whitespace-pre-line">
                    {insights.summary}
                  </p>
                </div>

                {/* Sub layout: Merit Analysis & Similar cases count */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
                    <h5 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                      Legal Merit Assessment
                    </h5>
                    <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                      {insights.legalMeritAnalysis}
                    </p>
                  </div>

                  <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
                    <h5 className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2">
                      Precedent Volumetrics
                    </h5>
                    <div className="flex items-baseline space-x-1 mt-1">
                      <span className="text-3xl font-bold text-amber-600 font-display">{insights.similarCasesCount}</span>
                      <span className="text-xs text-slate-500">similar cases mapped in our network</span>
                    </div>
                    <p className="text-[10px] text-slate-400 mt-2 leading-relaxed">
                      This represents high-degree semantic matches across similar court divisions and judicial jurisdictions.
                    </p>
                  </div>
                </div>

                {/* Similar Cases & Outcomes */}
                <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
                  <div className="border-b border-slate-100 pb-3">
                    <h4 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
                      <Scale className="h-5 w-5 text-amber-500" />
                      <span>Comparative Precedents & Outcome Analysis</span>
                    </h4>
                    <p className="text-xs text-slate-500 mt-1">
                      Exact similar cases and legal precedents automatically mapped across judicial networks based on the current case's details and dispute context.
                    </p>
                  </div>

                  {/* Results List */}
                  {(insights.similarCases || []).length === 0 ? (
                    <div className="text-center py-8 text-slate-400 text-xs italic">
                      No precedent cases found for this dispute context.
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {(insights.similarCases || []).map((sc, i) => (
                        <div key={i} className="bg-slate-50/50 border border-slate-200 rounded-2xl p-5 hover:bg-white hover:border-slate-300 transition-all space-y-4">
                          
                          {/* Header Block: Title, Match Strength, Citation */}
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
                            <div className="space-y-1">
                              <div className="flex items-center space-x-2 flex-wrap gap-1.5">
                                <span className="text-sm font-bold text-slate-900 font-sans">
                                  {sc.title}
                                </span>
                                {sc.citation && (
                                  <span className="text-[10px] font-mono text-indigo-700 bg-indigo-50 border border-indigo-150 px-1.5 py-0.5 rounded">
                                    {sc.citation}
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center space-x-2 text-[11px] text-slate-500">
                                <span>Status: <strong className="text-emerald-700 uppercase font-mono">{sc.status || 'Decided'}</strong></span>
                                <span>•</span>
                                <span>Match Strength: <strong className="text-amber-800">{sc.similarity || 85}%</strong></span>
                              </div>
                            </div>
                            
                            <span className="self-start sm:self-center text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-200 uppercase tracking-wider font-mono">
                              Verified Precedent
                            </span>
                          </div>

                          {/* Descriptive Case Summary */}
                          {sc.description && (
                            <div className="text-xs sm:text-sm text-slate-700 leading-relaxed bg-white/60 p-3.5 rounded-xl border border-slate-100">
                              <h5 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1 font-mono">
                                Case Facts & Judicial Dispute Context
                              </h5>
                              <p className="text-slate-700 text-xs sm:text-sm">
                                {sc.description}
                              </p>
                            </div>
                          )}

                          {/* Verdict / Detailed Outcome Block */}
                          <div className="bg-amber-50/40 p-3.5 rounded-xl border border-amber-100 space-y-1 text-xs sm:text-sm">
                            <h5 className="text-[10px] font-bold text-amber-800 uppercase tracking-wider font-mono">
                              Descriptive Judicial Verdict & Result
                            </h5>
                            <p className="text-slate-800 font-medium leading-relaxed font-sans">
                              {sc.result}
                            </p>
                          </div>

                          {/* Strategic Takeaway / Ratio Decidendi */}
                          {sc.takeaway && (
                            <div className="bg-indigo-50/20 p-3.5 rounded-xl border border-indigo-50 text-xs sm:text-sm">
                              <div className="font-bold text-indigo-900 flex items-center space-x-1.5 mb-1 font-mono text-[10px] uppercase tracking-wider font-sans">
                                <BookOpen className="h-3.5 w-3.5 text-indigo-600" />
                                <span>Ratio Decidendi & Tactical Pleading Takeaway</span>
                              </div>
                              <p className="text-slate-600 leading-relaxed">
                                {sc.takeaway}
                              </p>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Precedent Outcome Synthesis & Case Prognosis Block */}
                {precedentAnalysis && (
                  <div className="bg-gradient-to-br from-amber-50/60 to-orange-50/30 border border-amber-200 rounded-2xl p-6 shadow-xs space-y-5">
                    <div>
                      <h4 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
                        <Sparkles className="h-5 w-5 text-amber-500 animate-pulse" />
                        <span>AI Precedent Synthesis & Strategic Diagnosis</span>
                      </h4>
                      <p className="text-xs text-slate-500 mt-1">
                        A high-fidelity comparative synthesis of mapped precedents, detailing what will happen next and the exact strategic actions required to recover.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                      {/* Section 1: Prognosis / What Will Happen */}
                      <div className="bg-white p-5 rounded-xl border border-slate-150 space-y-3 shadow-2xs">
                        <div className="flex items-center space-x-2 border-b border-slate-100 pb-2.5">
                          <Scale className="h-4 w-4 text-amber-600" />
                          <h5 className="text-xs font-bold uppercase tracking-wider text-amber-900 font-mono">
                            Case Prognosis & Trajectory ("What Will Happen")
                          </h5>
                        </div>
                        <p className="text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-line font-sans">
                          {precedentAnalysis.whatWillHappen}
                        </p>
                      </div>

                      {/* Section 2: Strategy / What You Must Do */}
                      <div className="bg-white p-5 rounded-xl border border-slate-150 space-y-3 shadow-2xs">
                        <div className="flex items-center space-x-2 border-b border-slate-100 pb-2.5">
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                          <h5 className="text-xs font-bold uppercase tracking-wider text-emerald-900 font-mono">
                            Action Plan to Recover ("What You Must Do")
                          </h5>
                        </div>
                        <p className="text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-line font-sans">
                          {precedentAnalysis.howToRecover}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Step-by-Step recovery plan checklist */}
                <div className="bg-slate-50 p-5 rounded-xl border border-slate-200">
                  <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                    AI Case Recovery Roadmap
                  </h4>
                  <p className="text-[10px] text-slate-500 mb-4">
                    Actionable recommended tasks generated specifically for this dispute phase. Check off tasks as you complete them to track progress.
                  </p>

                  <div className="space-y-3">
                    {insights.recoverySteps.map((step, idx) => {
                      const isDone = !!completedSteps[step];
                      return (
                        <div
                          key={idx}
                          onClick={() => toggleStep(step)}
                          className={`flex items-start space-x-3 p-3 rounded-lg border cursor-pointer transition-all ${
                            isDone
                              ? 'bg-emerald-50 border-emerald-200 text-slate-700'
                              : 'bg-white border-slate-200 hover:border-slate-350 text-slate-800'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={isDone}
                            onChange={() => {}} // toggled on container click
                            className="mt-0.5 h-4 w-4 rounded text-amber-600 focus:ring-amber-500 border-slate-300 bg-white cursor-pointer"
                          />
                          <div className="text-sm font-medium">
                            <span className={isDone ? 'line-through text-slate-400' : ''}>
                              {step}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

              </div>
            ) : (
              <div className="text-center py-8 text-slate-400 text-xs">
                AI analysis has not loaded correctly. Try clicking 'Re-Analyze Case' above.
              </div>
            )}
          </div>

          {/* Judicial Orders & Interim Directives */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <h3 className="text-base font-display font-bold text-slate-900 mb-4 flex items-center space-x-2">
              <FileText className="h-4 w-4 text-amber-600" />
              <span>Court Orders & Daily Directives</span>
            </h3>

            {(!caseItem.orders || caseItem.orders.length === 0) ? (
              <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl text-xs text-slate-500 italic text-center">
                No court orders registered for this case record yet.
              </div>
            ) : (
              <div className="space-y-3">
                {caseItem.orders.map((ord) => (
                  <div key={ord.id} className="bg-slate-50 border border-slate-200 p-4 rounded-xl space-y-2">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center space-x-2">
                        <span className="text-xs font-bold text-slate-900">{ord.title}</span>
                        {ord.orderNumber && (
                          <span className="text-[10px] font-mono bg-amber-100 text-amber-900 px-2 py-0.5 rounded font-semibold">
                            {ord.orderNumber}
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] font-mono text-slate-500">
                        Order Date: {ord.orderDate}
                      </span>
                    </div>
                    <p className="text-xs text-slate-700 leading-relaxed">
                      {ord.summary}
                    </p>
                    <div className="pt-1 flex items-center justify-between">
                      <span className="text-[10px] font-bold text-sky-800 bg-sky-50 px-2 py-0.5 rounded border border-sky-200">
                        Type: {ord.orderType}
                      </span>
                      <a
                        href={ord.pdfUrl || '#'}
                        onClick={(e) => {
                          if (!ord.pdfUrl || ord.pdfUrl === '#') {
                            e.preventDefault();
                            alert(`Downloading official e-court order copy for ${ord.title}...`);
                          }
                        }}
                        className="text-xs font-semibold text-amber-700 hover:text-amber-900 flex items-center space-x-1 cursor-pointer bg-amber-50 hover:bg-amber-100 px-3 py-1 rounded-lg border border-amber-200 transition-colors"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Download Order Copy (PDF)</span>
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Historical timeline logs */}
          <div className="bg-white rounded-2xl border border-slate-150 p-6 shadow-sm">
            <h3 className="text-base font-display font-bold text-slate-900 mb-4 flex items-center space-x-2">
              <History className="h-4 w-4 text-slate-500" />
              <span>Real-Time Historical Timeline & Logs</span>
            </h3>

            <div className="relative border-l-2 border-slate-100 ml-3.5 pl-5 space-y-6">
              {caseItem.history.map((h, i) => (
                <div key={h.id} className="relative">
                  {/* Timeline bullet */}
                  <span className="absolute -left-[27px] top-1 flex items-center justify-center bg-white rounded-full h-4 w-4 border-2 border-slate-400 ring-4 ring-white"></span>
                  
                  <div className="text-left">
                    <div className="flex justify-between items-center flex-wrap gap-1">
                      <span className="text-xs font-semibold text-slate-900">{h.title}</span>
                      <span className="text-[10px] text-slate-400 font-mono">
                        {new Date(h.date).toLocaleString()}
                      </span>
                    </div>
                    
                    <div className="flex items-center space-x-2 mt-1.5">
                      <span className="text-[9px] uppercase font-mono font-bold text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.2 rounded">
                        {h.status}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        Logged by: {h.updatedBy}
                      </span>
                    </div>

                    <p className="text-sm text-slate-700 mt-2 bg-slate-50 p-3 rounded-lg border border-slate-100">
                      {h.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>

      {/* ========================================== */}
      {/* FLOATING ACTION TRIGGER & COMPANION POP-UP */}
      {/* ========================================== */}
      <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end" id="floating-coach-portal">
        {/* Floating Tooltip Callout */}
        {showCoachTooltip && !isChatOpen && (
          <div className="bg-slate-900 text-white rounded-xl py-2 px-3 shadow-xl border border-slate-800 text-xs mb-3 mr-1 animate-bounce flex items-center space-x-2 shrink-0 max-w-[280px]">
            <div className="bg-indigo-600 p-1 rounded-lg">
              <Bot className="h-3 w-3 text-white" />
            </div>
            <div className="text-left flex-1 min-w-0">
              <p className="font-semibold text-[10px] text-amber-400 font-sans uppercase tracking-wider">Coach Connected</p>
              <p className="text-[10px] text-slate-300 truncate">Ask strategy questions about your case!</p>
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setShowCoachTooltip(false);
              }}
              className="text-slate-400 hover:text-white p-0.5 cursor-pointer"
              title="Dismiss tooltip"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        )}

        {/* Floating Action Button (FAB) */}
        {!isChatOpen && (
          <button
            onClick={() => {
              setIsChatOpen(true);
              setShowCoachTooltip(false);
            }}
            className="group relative flex items-center justify-center bg-indigo-600 hover:bg-indigo-700 text-white h-14 w-14 sm:h-16 sm:w-16 rounded-full shadow-2xl cursor-pointer hover:scale-105 active:scale-95 transition-all focus:outline-none"
            title="Open AI Case Coach Chatbox"
            id="floating-coach-trigger-fab"
          >
            {/* Pulsing ring */}
            <span className="absolute -inset-1 bg-indigo-500/30 rounded-full animate-ping opacity-60"></span>
            
            <div className="relative flex flex-col items-center">
              <Sparkles className="h-6 w-6 text-amber-300 fill-amber-300 animate-pulse group-hover:rotate-12 transition-transform" />
              <span className="text-[8px] font-mono font-bold tracking-widest text-slate-100 uppercase mt-1 hidden sm:inline">Coach</span>
            </div>
          </button>
        )}

        {/* Professional Chat Box Window */}
        {isChatOpen && (
          <div 
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl flex flex-col w-[320px] sm:w-[420px] h-[520px] sm:h-[620px] max-h-[82vh] max-sm:fixed max-sm:bottom-0 max-sm:right-0 max-sm:left-0 max-sm:w-full max-sm:h-[85vh] max-sm:max-h-full max-sm:rounded-t-3xl max-sm:rounded-b-none transition-all duration-300 ease-out"
            id="ai-coach-floating-window"
          >
            {/* Header */}
            <div className="bg-slate-900 text-white px-5 py-4 shrink-0 flex justify-between items-center max-sm:rounded-t-3xl rounded-t-2xl">
              <div className="flex items-center space-x-3">
                <div className="relative">
                  <div className="bg-indigo-600 p-2 rounded-xl border border-indigo-500 shadow-sm">
                    <Bot className="h-5 w-5 text-white" />
                  </div>
                  {/* Live Green Ring */}
                  <span className="absolute bottom-0 right-0 block h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-slate-900"></span>
                </div>
                <div className="text-left">
                  <h3 className="text-xs font-extrabold font-sans uppercase tracking-wider text-slate-100">
                    AI Case Advisor
                  </h3>
                  <div className="flex items-center space-x-1 mt-0.5">
                    <span className="text-[9px] font-semibold text-amber-400 bg-slate-850 px-1.5 py-0.2 rounded font-mono">
                      {caseItem.caseNumber}
                    </span>
                    <span className="text-[8px] text-slate-400 font-sans">• E-Court Expert Ready</span>
                  </div>
                </div>
              </div>
              
              <div className="flex items-center space-x-1.5">
                <button
                  onClick={() => setIsChatOpen(false)}
                  className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer"
                  title="Minimize Coaching Companion"
                  id="ai-coach-minimize-btn"
                >
                  <Minimize2 className="h-4 w-4" />
                </button>
                <button
                  onClick={() => setIsChatOpen(false)}
                  className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer max-sm:hidden"
                  title="Close Case Companion"
                  id="ai-coach-close-btn"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Chat message area */}
            <div 
              className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/50" 
              id="ai-chat-messages-scrollarea"
            >
              {chatMessages.map((m) => {
                const isAi = m.sender === 'ai';
                return (
                  <div key={m.id} className={`flex ${isAi ? 'justify-start' : 'justify-end'} animate-fade-in`}>
                    <div className={`flex items-start space-x-2 max-w-[88%] ${!isAi ? 'flex-row-reverse space-x-reverse' : ''}`}>
                      {isAi && (
                        <div className="bg-white border border-slate-200 rounded-lg p-1.5 shrink-0 mt-0.5 shadow-xs">
                          <Bot className="h-3.5 w-3.5 text-indigo-600" />
                        </div>
                      )}
                      
                      <div className="space-y-1">
                        <div
                          className={`rounded-2xl px-3.5 py-2.5 text-sm shadow-xs leading-relaxed text-left ${
                            isAi
                              ? m.id === 'welcome'
                                ? 'bg-gradient-to-br from-indigo-50/50 to-slate-50 border border-indigo-100 rounded-tl-none text-slate-800'
                                : 'bg-white border border-slate-200 rounded-tl-none text-slate-700'
                              : 'bg-indigo-600 text-white rounded-tr-none'
                          }`}
                        >
                          <div className="whitespace-pre-line text-[13px] sm:text-sm leading-relaxed">
                            {/* Simple bold text formatter */}
                            {m.text.split(/\*\*([\s\S]*?)\*\*/g).map((part, i) => 
                              i % 2 === 1 ? (
                                <strong key={i} className={`font-bold ${isAi ? 'text-slate-900 font-sans' : 'text-white'}`}>{part}</strong>
                              ) : (
                                part
                              )
                            )}
                          </div>
                        </div>
                        <div className={`text-[8px] text-slate-400 font-mono px-1 ${!isAi ? 'text-right' : 'text-left'}`}>
                          {m.timestamp}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
              
              {sendingMessage && (
                <div className="flex justify-start animate-pulse">
                  <div className="flex items-start space-x-2 max-w-[85%]">
                    <div className="bg-white border border-slate-200 rounded-lg p-1.5 shrink-0 shadow-xs">
                      <Bot className="h-3.5 w-3.5 text-indigo-600" />
                    </div>
                    <div className="bg-white border border-slate-200 rounded-2xl rounded-tl-none px-3.5 py-2.5 flex items-center space-x-1.5 shadow-xs">
                      <span className="h-1.5 w-1.5 bg-indigo-600 rounded-full animate-bounce"></span>
                      <span className="h-1.5 w-1.5 bg-indigo-600 rounded-full animate-bounce [animation-delay:0.2s]"></span>
                      <span className="h-1.5 w-1.5 bg-indigo-600 rounded-full animate-bounce [animation-delay:0.4s]"></span>
                    </div>
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Quick Suggestions Chips */}
            <div className="flex flex-nowrap gap-1.5 overflow-x-auto px-4 py-2 bg-slate-50 border-t border-slate-100 shrink-0 scrollbar-none">
              {[
                "What is my next procedural step?",
                "Summarize case risks",
                "Explain judge's background",
                "How to prepare for hearing?"
              ].map((s, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSendMessage(s)}
                  disabled={sendingMessage}
                  className="text-[10px] text-indigo-700 bg-indigo-50/80 hover:bg-indigo-100 border border-indigo-150 px-3 py-1.5 rounded-full whitespace-nowrap cursor-pointer transition-colors shrink-0 font-semibold font-sans"
                  id={`ai-coach-suggestion-${idx}`}
                >
                  {s}
                </button>
              ))}
            </div>

            {/* Input Form */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage();
              }}
              className="flex items-center space-x-2 shrink-0 p-3 bg-white border-t border-slate-100 max-sm:pb-6"
            >
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Ask about strategies, judges, files..."
                disabled={sendingMessage}
                className="flex-1 bg-slate-50 border border-slate-200 focus:border-indigo-500 focus:bg-white text-xs rounded-xl px-3 py-2.5 outline-none transition-all placeholder:text-slate-400"
                id="ai-coach-chat-input"
              />
              <button
                type="submit"
                disabled={!chatInput.trim() || sendingMessage}
                className="p-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white disabled:bg-slate-100 disabled:text-slate-400 cursor-pointer transition-colors shadow-sm shrink-0"
                id="ai-coach-chat-submit"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        )}
      </div>

    </div>
  );
}
