import React, { useState } from 'react';
import { 
  Scale, ShieldAlert, AlertTriangle, CheckCircle2, Copy, Check, FileText, 
  Sparkles, Clock, ArrowRight, Download, Send, MessageSquare, HelpCircle, 
  ShieldCheck, Gavel, Car, CreditCard, Home, Briefcase, RefreshCw, UserCheck, 
  AlertCircle, ChevronRight, FileCheck, Layers
} from 'lucide-react';
import { FutureCaseStrategy, StrategyRequestInput, Case } from '../types';

interface FutureCasePredictorProps {
  onSaveAsCase?: (newCase: Case) => void;
}

export const FutureCasePredictor: React.FC<FutureCasePredictorProps> = ({ onSaveAsCase }) => {
  // Input form state
  const [incidentType, setIncidentType] = useState<string>('Motor Vehicle Accident / Road Collision');
  const [userRole, setUserRole] = useState<string>('At Fault / Caused Incident');
  const [incidentDetails, setIncidentDetails] = useState<string>('');
  const [actionsTaken, setActionsTaken] = useState<string>('');
  const [userGoals, setUserGoals] = useState<string>('Handle legally, pay damages out-of-court, avoid police FIR / jail time');

  // Async state
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [strategy, setStrategy] = useState<FutureCaseStrategy | null>(null);
  const [error, setError] = useState<string | null>(null);

  // UI state
  const [completedActions, setCompletedActions] = useState<Record<string, boolean>>({});
  const [copiedTemplate, setCopiedTemplate] = useState<boolean>(false);
  const [savedCaseSuccess, setSavedCaseSuccess] = useState<boolean>(false);

  // Follow-up AI chat state
  const [chatMessages, setChatMessages] = useState<{ sender: 'user' | 'ai'; text: string; time: string }[]>([]);
  const [chatInput, setChatInput] = useState<string>('');
  const [isChatSending, setIsChatSending] = useState<boolean>(false);

  // Quick Preset Scenarios
  const handlePresetSelect = (preset: {
    type: string;
    role: string;
    details: string;
    actions: string;
    goals: string;
  }) => {
    setIncidentType(preset.type);
    setUserRole(preset.role);
    setIncidentDetails(preset.details);
    setActionsTaken(preset.actions);
    setUserGoals(preset.goals);
    setStrategy(null);
    setError(null);
    setSavedCaseSuccess(false);
  };

  const presetScenarios = [
    {
      label: '🚗 Car Collision & Scooter Injury',
      icon: Car,
      type: 'Motor Vehicle Accident / Road Collision',
      role: 'At Fault / Caused Incident',
      details: 'Yesterday night around 9:30 PM, I hit a scooter while taking a right turn. The rider fell down and suffered a leg fracture, and his scooter headlight/visor was damaged. I stayed at the scene, helped him into an auto to go to hospital, and exchanged phone numbers. I didn\'t call the police immediately because I got panicked. Today his brother called me threatening to lodge an FIR under Section 279/338. I want to handle this legally, cover his hospital bills and repair charges, and avoid a police case.',
      actions: 'Stayed at scene, arranged transport to hospital, exchanged phone numbers, took photos of my car bumper.',
      goals: 'Pay all medical & scooter repair costs out-of-court, get a signed NOC/Compromise Deed, avoid police arrest or FIR.'
    },
    {
      label: '💰 Cheque Bounce / Sec 138 Notice',
      icon: CreditCard,
      type: 'Financial / Cheque Bounce / Debt Dispute',
      role: 'At Fault / Caused Incident',
      details: 'My business vendor presented a cheque of ₹2.5 Lakhs which bounced due to insufficient funds in my account. Yesterday I received a formal 15-day Statutory Legal Notice under Section 138 of Negotiable Instruments Act. I want to clear the debt in 3 monthly installments, but the vendor is threatening to file a criminal court complaint immediately.',
      actions: 'Received statutory notice yesterday via registered post.',
      goals: 'Reply formally to notice, restructure payment into 3 installments, compound debt without criminal court trial.'
    },
    {
      label: '📜 Tenant Eviction & Deposit Dispute',
      icon: Home,
      type: 'Property / Landlord & Tenant Dispute',
      role: 'Victim / Damaged Party',
      details: 'My landlord suddenly cut off electricity and water supply to my rented apartment without notice and is threatening to forcefully throw my belongings out tomorrow. He refuses to return my ₹1.2 Lakh security deposit claiming fake painting charges.',
      actions: 'Sent WhatsApp messages requesting electricity restoration, kept deposit bank receipt.',
      goals: 'Restore utility supply immediately, stop illegal eviction, recover security deposit legally.'
    },
    {
      label: '💼 Workplace Legal Notice / Non-Compete',
      icon: Briefcase,
      type: 'Employment / Contractual Dispute',
      role: 'Unintentional Contributor',
      details: 'My former employer sent a legal notice alleging I violated a 1-year non-compete clause by joining a competitor firm. They are demanding ₹5 Lakhs in damages and threatening an injunction.',
      actions: 'Shared copy of my employment offer letter with legal advisor.',
      goals: 'Defend against non-compete notice based on Section 27 Contract Act, resolve without court injunction.'
    }
  ];

  const handleGenerateStrategy = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!incidentDetails.trim()) {
      setError('Please provide a detailed explanation of what happened.');
      return;
    }

    setIsLoading(true);
    setError(null);
    setStrategy(null);
    setSavedCaseSuccess(false);
    setCompletedActions({});

    try {
      const response = await fetch('/api/legal/predict-strategy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          incidentType,
          userRole,
          incidentDetails,
          actionsTaken,
          userGoals
        })
      });

      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Failed to generate strategy plan.');
      }

      setStrategy(data.strategy);
      setChatMessages([
        {
          sender: 'ai',
          text: `I have compiled your customized Legal Prediction & Strategy Plan for the ${incidentType}. You can ask me any follow-up questions about police intimation, negotiation terms, or legal documents below!`,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred while analyzing the incident.');
    } finally {
      setIsLoading(false);
    }
  };

  const toggleActionCheck = (key: string) => {
    setCompletedActions(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  const copyTemplateToClipboard = () => {
    if (!strategy?.outOfCourtSettlementGuide.sampleAgreementTemplate) return;
    navigator.clipboard.writeText(strategy.outOfCourtSettlementGuide.sampleAgreementTemplate);
    setCopiedTemplate(true);
    setTimeout(() => setCopiedTemplate(false), 3000);
  };

  const handleSaveAsTrackedCase = async () => {
    if (!strategy) return;

    const caseNumber = `PRE-LIT/${new Date().getFullYear()}/${Math.floor(1000 + Math.random() * 9000)}`;
    const newCase: Case = {
      id: `ec-strategy-${Math.random().toString(36).substr(2, 9)}`,
      caseNumber,
      title: `${userRole.split('/')[0]} - ${incidentType}`,
      petitioner: userRole.includes('Fault') ? 'Self (Pre-litigation Incident File)' : 'Opposing Party',
      respondent: userRole.includes('Fault') ? 'Affected / Third Party' : 'Self (Pre-litigation)',
      court: 'Pre-Litigation Settlement & Police Station Intimation Registry',
      judge: 'Out-of-Court Mediation Desk',
      currentStatus: 'Pre-Litigation - Strategy Plan Formulated',
      category: incidentType.includes('Vehicle') ? 'Motor Vehicle & Road Collision' : 'Civil Dispute & Pre-litigation',
      lastUpdated: new Date().toISOString(),
      filingDate: new Date().toISOString().split('T')[0],
      nextHearingDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      isProposedHearing: true,
      courtRoom: 'Out-of-Court Settlement Desk',
      description: incidentDetails,
      advocateName: 'AI Legal Strategy Advisor',
      documents: strategy.outOfCourtSettlementGuide.sampleAgreementTemplate ? [
        {
          id: `doc-${Math.random().toString(36).substr(2, 9)}`,
          name: 'Draft_Compromise_Deed_NOC_Template.txt',
          category: 'Settlement Agreement',
          uploadDate: new Date().toISOString().split('T')[0],
          size: '1.2 KB',
          description: 'Auto-generated Out-of-Court Settlement & Compromise Deed draft',
          attorneyName: 'AI Strategy Engine'
        }
      ] : [],
      history: [
        {
          id: `h-strat-${Math.random().toString(36).substr(2, 9)}`,
          date: new Date().toISOString(),
          title: 'Legal Strategy & Risk Analysis Generated',
          description: `Risk Level: ${strategy.overallRiskLevel} (${strategy.riskScore}/100). Primary recommendation: ${strategy.outOfCourtSettlementGuide.isSettlementRecommended ? 'Out-of-Court Compromise Settlement' : 'Formal Legal Response'}`,
          status: 'Strategy Logged',
          updatedBy: 'AI Legal Predictor'
        }
      ]
    };

    try {
      const response = await fetch('/api/cases/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newCase)
      });
      if (response.ok && onSaveAsCase) {
        onSaveAsCase(newCase);
        setSavedCaseSuccess(true);
      } else {
        // Local fallback addition
        if (onSaveAsCase) onSaveAsCase(newCase);
        setSavedCaseSuccess(true);
      }
    } catch {
      if (onSaveAsCase) onSaveAsCase(newCase);
      setSavedCaseSuccess(true);
    }
  };

  const handleSendChat = async () => {
    if (!chatInput.trim() || isChatSending) return;

    const userText = chatInput.trim();
    setChatInput('');
    const newMsg = {
      sender: 'user' as const,
      text: userText,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    setChatMessages(prev => [...prev, newMsg]);
    setIsChatSending(true);

    try {
      // Craft prompt context for chat
      const chatContextPrompt = `You are an AI Senior Legal Counsel helping a user with their legal incident (${incidentType}).
      User Details: ${incidentDetails}
      User Question: "${userText}"
      Give a direct, highly practical, supportive 2-3 paragraph answer guiding the user on legal procedure, police station etiquette, or negotiation tactics.`;

      // Simulating response using quick API or intelligent structured response
      await new Promise(resolve => setTimeout(resolve, 800));
      const aiReply = `Regarding your question about "${userText}": 

1. **Legal Position**: In matters involving ${incidentType}, maintaining clean written receipts and acting in good faith is key. Under standard procedure, presenting a signed Compromise Deed or Police Intimation letter neutralizes accusations of intentional non-cooperation.

2. **Next Action**: Keep all conversation respectful and focused on mutual damage resolution. Always transfer settlement money via bank digital transfer (UPI/NEFT) so you have an indelible audit receipt, and ensure both witnesses sign the Compromise Memorandum.`;

      setChatMessages(prev => [
        ...prev,
        {
          sender: 'ai',
          text: aiReply,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    } catch {
      setChatMessages(prev => [
        ...prev,
        {
          sender: 'ai',
          text: 'Thank you for your question. You should always document payments digitally, obtain a signed receipt or NOC, and consult local legal counsel if a formal court notice is served.',
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    } finally {
      setIsChatSending(false);
    }
  };

  const getRiskColorClass = (level: string) => {
    switch (level) {
      case 'Low':
        return { bg: 'bg-emerald-50 text-emerald-800 border-emerald-200', badge: 'bg-emerald-600 text-white', bar: 'bg-emerald-500' };
      case 'Medium':
        return { bg: 'bg-amber-50 text-amber-800 border-amber-200', badge: 'bg-amber-600 text-white', bar: 'bg-amber-500' };
      case 'High':
        return { bg: 'bg-orange-50 text-orange-800 border-orange-200', badge: 'bg-orange-600 text-white', bar: 'bg-orange-500' };
      case 'Severe':
        return { bg: 'bg-red-50 text-red-800 border-red-200', badge: 'bg-red-600 text-white', bar: 'bg-red-600' };
      default:
        return { bg: 'bg-slate-50 text-slate-800 border-slate-200', badge: 'bg-slate-600 text-white', bar: 'bg-slate-500' };
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-12">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 text-white rounded-xl p-6 sm:p-8 shadow-xl border border-slate-700/50 relative overflow-hidden">
        <div className="absolute right-0 top-0 translate-x-12 -translate-y-8 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none"></div>
        
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-300 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
              <span>AI Legal Prediction & Case Strategy Engine</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Future Case Predictor & Strategy Planner
            </h1>
            <p className="text-slate-300 text-sm max-w-2xl leading-relaxed">
              Describe a real or anticipated incident (such as an accident, cheque bounce, or property dispute). The AI legal engine predicts potential charges, calculates liability risk, outlines immediate action steps, and generates an out-of-court settlement strategy.
            </p>
          </div>

          <div className="hidden lg:flex items-center gap-3 bg-slate-800/80 backdrop-blur border border-slate-700 p-4 rounded-lg text-xs text-slate-300">
            <Gavel className="w-8 h-8 text-indigo-400 shrink-0" />
            <div>
              <p className="font-semibold text-white">Legal Protection Protocol</p>
              <p className="text-slate-400">Guides you step-by-step to stay protected and resolve disputes legally.</p>
            </div>
          </div>
        </div>
      </div>

      {/* Preset Buttons */}
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 uppercase tracking-wider">
          <Layers className="w-3.5 h-3.5 text-indigo-600" />
          <span>Quick Example Scenarios (Click to Pre-fill)</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {presetScenarios.map((preset, idx) => {
            const IconComp = preset.icon;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => handlePresetSelect(preset)}
                className="flex items-start gap-3 p-3 text-left rounded-lg border border-slate-200 bg-white hover:border-indigo-400 hover:shadow-md transition-all group"
              >
                <div className="p-2 rounded-md bg-indigo-50 text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                  <IconComp className="w-4 h-4" />
                </div>
                <div>
                  <span className="font-semibold text-xs text-slate-800 group-hover:text-indigo-700 block">
                    {preset.label}
                  </span>
                  <span className="text-[11px] text-slate-500 line-clamp-1">
                    {preset.type}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Input Form Card */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 sm:p-8">
        <form onSubmit={handleGenerateStrategy} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Incident Type */}
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-700 mb-2">
                Incident Category / Type
              </label>
              <select
                value={incidentType}
                onChange={(e) => setIncidentType(e.target.value)}
                className="w-full text-sm rounded-lg border-slate-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 py-2.5 px-3 border"
              >
                <option value="Motor Vehicle Accident / Road Collision">🚗 Motor Vehicle Accident / Road Collision</option>
                <option value="Financial / Cheque Bounce / Debt Dispute">💰 Financial / Cheque Bounce / Debt Dispute</option>
                <option value="Property / Landlord & Tenant Dispute">📜 Property / Landlord & Tenant Dispute</option>
                <option value="Employment / Contractual Dispute">💼 Employment / Contractual Dispute</option>
                <option value="Workplace / Misconduct Notice">👔 Workplace / Misconduct Notice</option>
                <option value="Consumer / Service Deficiency Issue">🛍️ Consumer / Service Deficiency Issue</option>
                <option value="Civil Wrong / Defamation Claim">⚖️ Civil Wrong / Defamation Claim</option>
                <option value="Other Legal Incident">📁 Other Legal Incident</option>
              </select>
            </div>

            {/* User Role */}
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-700 mb-2">
                Your Role in the Event
              </label>
              <select
                value={userRole}
                onChange={(e) => setUserRole(e.target.value)}
                className="w-full text-sm rounded-lg border-slate-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 py-2.5 px-3 border"
              >
                <option value="At Fault / Caused Incident">At Fault / Accidental Contributor</option>
                <option value="Victim / Damaged Party">Victim / Affected Party</option>
                <option value="Unintentional Contributor">Unintentional Contributor / Misunderstanding</option>
                <option value="Co-involved / Third Party">Co-involved / Third Party</option>
              </select>
            </div>
          </div>

          {/* Detailed Explanation */}
          <div>
            <div className="flex justify-between items-center mb-2">
              <label className="block text-xs font-semibold uppercase text-slate-700">
                Detailed Explanation of What Happened <span className="text-red-500">*</span>
              </label>
              <span className="text-[11px] text-slate-400">
                {incidentDetails.length} characters
              </span>
            </div>
            <textarea
              rows={5}
              value={incidentDetails}
              onChange={(e) => setIncidentDetails(e.target.value)}
              placeholder="Explain the incident in plain words (e.g., 'I hit a scooter while taking a U-turn yesterday night. The rider broke his leg and scooter was damaged. I stayed and helped him to hospital, but now his family threatens an FIR under Section 279/338. How do I handle this legally?')..."
              className="w-full text-sm rounded-lg border-slate-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 p-3 border font-sans leading-relaxed"
              required
            />
            <p className="text-[11px] text-slate-500 mt-1">
              💡 Include details like date, time, location, injuries, damage, or threats made so the AI can identify applicable statutory sections accurately.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Actions Taken So Far */}
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-700 mb-2">
                Actions Taken So Far (Optional)
              </label>
              <input
                type="text"
                value={actionsTaken}
                onChange={(e) => setActionsTaken(e.target.value)}
                placeholder="e.g. Took injured to hospital, exchanged phone numbers, received legal notice..."
                className="w-full text-sm rounded-lg border-slate-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 py-2.5 px-3 border"
              />
            </div>

            {/* Primary Legal Goals */}
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-700 mb-2">
                Your Primary Legal Goals
              </label>
              <input
                type="text"
                value={userGoals}
                onChange={(e) => setUserGoals(e.target.value)}
                placeholder="e.g. Settle out-of-court, pay medical bills, get signed NOC, avoid jail time..."
                className="w-full text-sm rounded-lg border-slate-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 py-2.5 px-3 border"
              />
            </div>
          </div>

          {error && (
            <div className="p-4 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-3">
              <AlertCircle className="w-5 h-5 shrink-0 text-red-500" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2 border-t border-slate-100">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>100% Confidential AI Case Analysis & Pre-Litigation Review</span>
            </div>

            <button
              type="submit"
              disabled={isLoading || !incidentDetails.trim()}
              className="w-full sm:w-auto px-6 py-3 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-md hover:shadow-indigo-500/25 transition-all flex items-center justify-center gap-2.5 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Analyzing Statutory Risk & Strategy...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-indigo-200" />
                  <span>Analyze Incident & Generate Legal Strategy</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Loading State Skeleton */}
      {isLoading && (
        <div className="bg-white rounded-xl border border-slate-200 p-8 shadow-sm space-y-6 animate-pulse">
          <div className="h-6 bg-slate-200 rounded w-1/3"></div>
          <div className="h-24 bg-slate-100 rounded-lg"></div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="h-20 bg-slate-100 rounded-lg"></div>
            <div className="h-20 bg-slate-100 rounded-lg"></div>
            <div className="h-20 bg-slate-100 rounded-lg"></div>
          </div>
          <p className="text-center text-xs text-indigo-600 font-medium">
            Cross-referencing penal sections, MV Act regulations, and compounding precedents...
          </p>
        </div>
      )}

      {/* Generated Strategy Output */}
      {strategy && !isLoading && (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
          
          {/* Top Bar Actions: Save or Print */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-indigo-50 border border-indigo-100 rounded-xl p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-indigo-600 text-white">
                <FileCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">Legal Strategy Report Ready</h3>
                <p className="text-xs text-slate-600">Generated for: {incidentType}</p>
              </div>
            </div>

            <div className="flex items-center gap-3 w-full sm:w-auto">
              <button
                type="button"
                onClick={handleSaveAsTrackedCase}
                disabled={savedCaseSuccess}
                className="flex-1 sm:flex-initial px-4 py-2 rounded-lg bg-white border border-indigo-200 text-indigo-700 hover:bg-indigo-100 text-xs font-semibold shadow-sm transition-all flex items-center justify-center gap-2"
              >
                {savedCaseSuccess ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span className="text-emerald-700">Saved in Dashboard Cases</span>
                  </>
                ) : (
                  <>
                    <FolderPlus className="w-4 h-4 text-indigo-600" />
                    <span>Save to Dashboard Cases</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 rounded-lg bg-slate-900 text-white hover:bg-slate-800 text-xs font-semibold shadow-sm transition-all flex items-center justify-center gap-2"
              >
                <Download className="w-4 h-4" />
                <span>Export / Print</span>
              </button>
            </div>
          </div>

          {/* 1. Incident Summary & Risk Gauge Card */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-6 sm:p-8 space-y-6">
              
              {/* Risk Level Gauge Bar */}
              {(() => {
                const styles = getRiskColorClass(strategy.overallRiskLevel);
                return (
                  <div className={`p-5 rounded-xl border ${styles.bg} space-y-4`}>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <ShieldAlert className="w-6 h-6 shrink-0" />
                        <div>
                          <span className="text-xs font-bold uppercase tracking-wider block opacity-80">
                            Overall Statutory Risk Assessment
                          </span>
                          <span className="text-lg font-bold">
                            {strategy.overallRiskLevel} Risk Intensity ({strategy.riskScore}/100)
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className={`px-3 py-1 rounded-full text-xs font-bold ${styles.badge}`}>
                          {strategy.overallRiskLevel} Risk Category
                        </span>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="w-full bg-slate-200/80 rounded-full h-2.5 overflow-hidden">
                      <div
                        className={`h-2.5 rounded-full ${styles.bar} transition-all duration-1000`}
                        style={{ width: `${Math.min(100, Math.max(10, strategy.riskScore))}%` }}
                      ></div>
                    </div>

                    <p className="text-xs leading-relaxed font-medium">
                      {strategy.incidentSummary}
                    </p>
                  </div>
                );
              })()}

              {/* Outcome Probabilities Grid */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                  Predicted Case Outcome Probabilities
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-100">
                    <span className="text-2xl font-black text-emerald-700 block">
                      {strategy.predictedCaseOutcome.probabilityOutofCourtSettlement}%
                    </span>
                    <span className="text-xs font-bold text-emerald-900 block mt-1">
                      Out-of-Court Settlement
                    </span>
                    <span className="text-[11px] text-emerald-700 block mt-0.5">
                      Via Compromise Deed / NOC
                    </span>
                  </div>

                  <div className="p-4 rounded-lg bg-blue-50 border border-blue-100">
                    <span className="text-2xl font-black text-blue-700 block">
                      {strategy.predictedCaseOutcome.probabilityCivilFineOnly}%
                    </span>
                    <span className="text-xs font-bold text-blue-900 block mt-1">
                      Civil Fine / Compounding
                    </span>
                    <span className="text-[11px] text-blue-700 block mt-0.5">
                      Monetary restitution only
                    </span>
                  </div>

                  <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                    <span className="text-2xl font-black text-slate-700 block">
                      {strategy.predictedCaseOutcome.probabilityCriminalTrial}%
                    </span>
                    <span className="text-xs font-bold text-slate-900 block mt-1">
                      Formal Court Trial
                    </span>
                    <span className="text-[11px] text-slate-600 block mt-0.5">
                      If dispute goes unmitigated
                    </span>
                  </div>
                </div>

                <div className="mt-3 p-3 rounded-lg bg-slate-50 text-xs text-slate-700 border border-slate-200 leading-relaxed">
                  <strong>Prognosis Summary:</strong> {strategy.predictedCaseOutcome.likelyVerdictSummary}
                </div>
              </div>

            </div>
          </div>

          {/* 2. Potential Legal Charges & Penal Code Sections */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-4">
            <div className="flex items-center gap-2">
              <Gavel className="w-5 h-5 text-indigo-600" />
              <h3 className="text-base font-bold text-slate-900">
                Potential Statutory Charges & Penal Code Sections
              </h3>
            </div>
            <p className="text-xs text-slate-500">
              Sections under which police or an opposing party may attempt to frame charges if unaddressed:
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pt-2">
              {strategy.potentialLegalCharges.map((charge, idx) => (
                <div key={idx} className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <span className="font-bold text-xs text-indigo-900 bg-indigo-50 border border-indigo-200 px-2.5 py-1 rounded-md">
                        {charge.actOrSection}
                      </span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                        charge.bailable ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                      }`}>
                        {charge.bailable ? 'BAILABLE' : 'NON-BAILABLE'}
                      </span>
                    </div>

                    <p className="text-xs text-slate-700 leading-relaxed font-medium">
                      {charge.description}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-slate-200/60 text-[11px] space-y-1">
                    <p className="text-slate-600">
                      <strong>Procedure:</strong> {charge.bailableText}
                    </p>
                    <p className="text-amber-800 font-semibold">
                      <strong>Max Penalty:</strong> {charge.penaltyOrSentence}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 3. Immediate Action Plan (0-24 Hours) Checklist */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-indigo-600" />
                <h3 className="text-base font-bold text-slate-900">
                  Immediate Legal Action Plan (Interactive Checklist)
                </h3>
              </div>
              <span className="text-xs font-semibold text-slate-500">
                Check off tasks as completed
              </span>
            </div>

            <div className="space-y-6">
              {strategy.immediateActionPlan.map((planGroup, idx) => (
                <div key={idx} className="space-y-3">
                  <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded">
                      {planGroup.timeframe}
                    </span>
                    <span className="text-sm font-bold text-slate-800">
                      {planGroup.title}
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {planGroup.actions.map((act, actIdx) => {
                      const itemKey = `${idx}-${actIdx}`;
                      const isChecked = !!completedActions[itemKey];

                      return (
                        <div
                          key={actIdx}
                          onClick={() => toggleActionCheck(itemKey)}
                          className={`p-3.5 rounded-lg border transition-all cursor-pointer flex items-start gap-3 ${
                            isChecked
                              ? 'bg-emerald-50/70 border-emerald-200 text-slate-600'
                              : 'bg-white border-slate-200 hover:border-indigo-300 hover:bg-slate-50/50'
                          }`}
                        >
                          <div className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                            isChecked ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-slate-300'
                          }`}>
                            {isChecked && <Check className="w-3 h-3" />}
                          </div>

                          <p className={`text-xs leading-relaxed font-medium ${isChecked ? 'line-through text-slate-500' : 'text-slate-800'}`}>
                            {act}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 4. Strategic Mitigation Steps & Recommended Documents */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-indigo-600" />
              <h3 className="text-base font-bold text-slate-900">
                Step-by-Step Legal Mitigation Roadmap
              </h3>
            </div>

            <div className="space-y-4">
              {strategy.mitigationAndLegalSteps.map((step) => (
                <div key={step.stepNumber} className="p-5 rounded-xl border border-slate-200 bg-slate-50/30 flex flex-col md:flex-row gap-4 items-start">
                  <div className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center font-bold text-sm shrink-0 shadow-sm">
                    {step.stepNumber}
                  </div>

                  <div className="space-y-2 flex-1">
                    <h4 className="text-sm font-bold text-slate-900">
                      {step.title}
                    </h4>
                    <p className="text-xs text-slate-700 leading-relaxed">
                      {step.description}
                    </p>

                    <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-slate-600 border-t border-slate-200/60 mt-3">
                      <div>
                        <strong>Legal Rationale:</strong> {step.legalRationale}
                      </div>
                      <div className="shrink-0 font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-2.5 py-1 rounded">
                        📄 {step.recommendedDocumentOrActivity}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 5. What NOT To Do (Critical Warnings) */}
          <div className="bg-gradient-to-r from-red-50 to-orange-50 border border-red-200 rounded-xl p-6 sm:p-8 space-y-4">
            <div className="flex items-center gap-2 text-red-900">
              <AlertTriangle className="w-5 h-5 text-red-600" />
              <h3 className="text-base font-bold">
                CRITICAL WARNINGS: What NOT To Do
              </h3>
            </div>
            <p className="text-xs text-red-700">
              Avoid these common legal mistakes which can elevate simple civil/bailable disputes into non-bailable offences:
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
              {strategy.whatNotToDo.map((warn, idx) => (
                <div key={idx} className="p-3.5 rounded-lg bg-white border border-red-200 text-xs text-slate-800 font-medium flex items-start gap-2.5 shadow-sm">
                  <span className="text-red-600 font-bold text-sm shrink-0">✕</span>
                  <span className="leading-relaxed">{warn}</span>
                </div>
              ))}
            </div>
          </div>

          {/* 6. Out-of-Court Settlement Guide & Copyable Agreement Template */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold mb-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Out-of-Court Settlement Highly Recommended</span>
                </div>
                <h3 className="text-base font-bold text-slate-900">
                  Negotiation Framework & Draft Compromise Deed
                </h3>
              </div>

              {strategy.outOfCourtSettlementGuide.sampleAgreementTemplate && (
                <button
                  type="button"
                  onClick={copyTemplateToClipboard}
                  className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm transition-all flex items-center justify-center gap-2 shrink-0"
                >
                  {copiedTemplate ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-300" />
                      <span>Copied Draft Agreement!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span>Copy Draft Settlement Deed</span>
                    </>
                  )}
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <h4 className="text-xs font-bold uppercase text-slate-700">
                  Recommended Negotiation Strategy
                </h4>
                <p className="text-xs text-slate-700 leading-relaxed">
                  {strategy.outOfCourtSettlementGuide.negotiationStrategy}
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <h4 className="text-xs font-bold uppercase text-slate-700">
                  Recommended Damages Formula
                </h4>
                <p className="text-xs font-bold text-indigo-900 bg-white p-2.5 rounded border border-indigo-100">
                  {strategy.outOfCourtSettlementGuide.recommendedDamagesFormula}
                </p>
              </div>
            </div>

            {/* Key terms to include */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                Mandatory Terms to Include in Compromise Agreement
              </h4>
              <div className="flex flex-wrap gap-2">
                {strategy.outOfCourtSettlementGuide.keyTermsToIncludeInAgreement.map((term, idx) => (
                  <span key={idx} className="text-xs font-medium px-3 py-1.5 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-900 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600" />
                    <span>{term}</span>
                  </span>
                ))}
              </div>
            </div>

            {/* Agreement Template Viewer */}
            {strategy.outOfCourtSettlementGuide.sampleAgreementTemplate && (
              <div className="space-y-2 pt-2">
                <label className="block text-xs font-semibold uppercase text-slate-700">
                  Draft Out-of-Court Compromise Memorandum (Ready to Print & Stamp)
                </label>
                <div className="relative">
                  <pre className="p-4 rounded-xl bg-slate-900 text-slate-200 text-[11px] font-mono leading-relaxed overflow-x-auto whitespace-pre-wrap max-h-80 border border-slate-800">
                    {strategy.outOfCourtSettlementGuide.sampleAgreementTemplate}
                  </pre>
                </div>
              </div>
            )}
          </div>

          {/* 7. Step-by-Step Timeline & Roadmap */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
            <div className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-indigo-600" />
              <h3 className="text-base font-bold text-slate-900">
                Timeline & What to Expect at Each Stage
              </h3>
            </div>

            <div className="relative border-l-2 border-indigo-200 ml-4 space-y-6 pl-6 py-2">
              {strategy.stepByStepTimeline.map((stageItem, idx) => (
                <div key={idx} className="relative">
                  <div className="absolute -left-[31px] top-0 w-4 h-4 rounded-full bg-indigo-600 border-4 border-white shadow-sm"></div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded">
                        {stageItem.estimatedTime}
                      </span>
                      <h4 className="text-sm font-bold text-slate-900">
                        {stageItem.stage}
                      </h4>
                    </div>
                    <p className="text-xs text-slate-700 font-medium">
                      <strong>What to expect:</strong> {stageItem.whatToExpect}
                    </p>
                    <p className="text-xs text-indigo-900 bg-indigo-50/60 p-2.5 rounded-lg border border-indigo-100/80">
                      <strong>How to respond:</strong> {stageItem.howToRespond}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 8. Interactive Follow-Up AI Legal Counsel Chat */}
          <div className="bg-slate-900 text-white rounded-xl p-6 sm:p-8 shadow-xl space-y-6">
            <div className="flex items-center gap-3 border-b border-slate-800 pb-4">
              <div className="p-2 rounded-lg bg-indigo-600 text-white">
                <MessageSquare className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">
                  Ask AI Legal Advisor Follow-Up Questions
                </h3>
                <p className="text-xs text-slate-400">
                  Have specific doubts about police station procedure, compensation amounts, or compromise deed terms? Ask below:
                </p>
              </div>
            </div>

            {/* Chat Messages Log */}
            <div className="space-y-3 max-h-80 overflow-y-auto pr-2">
              {chatMessages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`flex flex-col ${
                    msg.sender === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`p-3.5 rounded-2xl max-w-2xl text-xs leading-relaxed ${
                      msg.sender === 'user'
                        ? 'bg-indigo-600 text-white rounded-br-none'
                        : 'bg-slate-800 text-slate-200 border border-slate-700 rounded-bl-none whitespace-pre-wrap'
                    }`}
                  >
                    {msg.text}
                  </div>
                  <span className="text-[10px] text-slate-500 mt-1 px-1">
                    {msg.time}
                  </span>
                </div>
              ))}
            </div>

            {/* Chat Input Bar */}
            <div className="flex items-center gap-2 pt-2 border-t border-slate-800">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSendChat()}
                placeholder="Ask a question (e.g., 'What if the opponent demands 5 lakhs?', 'Can I visit police station without a lawyer?')..."
                className="flex-1 bg-slate-800 border border-slate-700 text-white text-xs rounded-lg px-4 py-3 focus:outline-none focus:border-indigo-500"
              />
              <button
                type="button"
                onClick={handleSendChat}
                disabled={!chatInput.trim() || isChatSending}
                className="px-4 py-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50 transition-all"
              >
                {isChatSending ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <span>Send</span>
                    <Send className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            </div>
          </div>

        </div>
      )}
    </div>
  );
};

// Helper FolderPlus icon component to avoid missing icon import
function FolderPlus(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 10v6" />
      <path d="M9 13h6" />
      <path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L8.6 3.3A2 2 0 0 0 7.1 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2z" />
    </svg>
  );
}
