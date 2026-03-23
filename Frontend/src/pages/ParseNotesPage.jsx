import React, { useEffect, useState, useRef } from 'react';
import { parseNotes, getPatients, createVisit, saveAnalysis, getMasterDrugs, getMasterTests, transcribeAudio, autocompleteMaster, getClinicalSuggestions } from '../services/api';
import { Link, useNavigate } from 'react-router-dom';
import { Activity, Beaker, FileText, Loader2, Pill, Save, User, PlusCircle, CheckCircle2, Search, Edit3, Trash2, AlertTriangle, ChevronDown, Check, X, FlaskConical, Mic, MicOff, Waves, Sparkles, BrainCircuit, Info, Lightbulb, HeartPulse, Stethoscope, Plus } from 'lucide-react';

const ParseNotesPage = () => {
  const navigate = useNavigate();
  const [patients, setPatients] = useState([]);
  
  const [selectedPatientId, setSelectedPatientId] = useState('');
  const [notes, setNotes] = useState('');
  const [consultationFee, setConsultationFee] = useState('50.00');
  const [validationErrors, setValidationErrors] = useState([]);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savingTimedOut, setSavingTimedOut] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState('');
  const saveTimeoutRef = useRef(null);

  // AI Voice Interaction State
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);

  // Autocomplete & Suggestions State
  const [drugSearchQuery, setDrugSearchQuery] = useState('');
  const [searchingDrugIndex, setSearchingDrugIndex] = useState(null);
  const [testSearchQuery, setTestSearchQuery] = useState('');
  const [searchingTestIndex, setSearchingTestIndex] = useState(null);
  const [autocompleteResults, setAutocompleteResults] = useState({ drugs: [], tests: [] });
  const [isSearching, setIsSearching] = useState(false);
  
  const [suggestions, setSuggestions] = useState(null);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);

  // Notes Inline Autocomplete State
  const [notesSuggestions, setNotesSuggestions] = useState([]);
  const [notesSuggestionsVisible, setNotesSuggestionsVisible] = useState(false);
  const notesTimerRef = useRef(null);
  const notesTextareaRef = useRef(null);

  useEffect(() => {
    const fetchInitData = async () => {
      try {
        const patientsRes = await getPatients();
        setPatients(patientsRes.data || []);
      } catch (err) {
        setError('Failed to synchronize with clinical database');
      }
    };
    fetchInitData();
  }, []);

  // Debounced Autocomplete Logic
  useEffect(() => {
    if (drugSearchQuery.length < 2) {
      setAutocompleteResults({ drugs: [], tests: [] });
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await autocompleteMaster(drugSearchQuery);
        setAutocompleteResults(res.data);
      } catch (err) {
        console.error("Autocomplete failed", err);
      } finally {
        setIsSearching(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [drugSearchQuery]);

  useEffect(() => {
    if (testSearchQuery.length < 2) {
      setAutocompleteResults({ drugs: [], tests: [] });
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await autocompleteMaster(testSearchQuery);
        setAutocompleteResults(res.data);
      } catch (err) {
        console.error("Autocomplete failed", err);
      } finally {
        setIsSearching(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [testSearchQuery]);

  const toggleRecording = async () => {
    if (isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    } else {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const mediaRecorder = new MediaRecorder(stream);
        mediaRecorderRef.current = mediaRecorder;
        audioChunksRef.current = [];

        mediaRecorder.ondataavailable = (e) => {
          if (e.data.size > 0) {
            audioChunksRef.current.push(e.data);
          }
        };

        mediaRecorder.onstop = async () => {
          const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
          const formData = new FormData();
          formData.append('file', audioBlob, 'recording.webm');

          setIsTranscribing(true);
          try {
            const res = await transcribeAudio(formData);
            if (res.data.text) {
              setNotes(prev => (prev + ' ' + res.data.text).trim());
            }
          } catch (err) {
            setError("Medical transcription failed. Please check your AI credentials.");
          } finally {
            setIsTranscribing(false);
            stream.getTracks().forEach(track => track.stop());
          }
        };

        mediaRecorder.start();
        setIsRecording(true);
      } catch (err) {
        setError("Microphone access denied or not available.");
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!notes) {
      setError('Clinical notes are required for AI extraction');
      return;
    }

    setLoading(true);
    setError(null);
    setSuggestions(null);
    
    try {
      const response = await parseNotes(notes);
      const extracted = response.data;
      const cleanResult = {
        ...extracted,
        drugs: extracted.drugs || [],
        lab_tests: extracted.lab_tests || [],
        meaningful_data: extracted.meaningful_data ?? true
      };
      setResult(cleanResult);
      setSuccessMsg(cleanResult.meaningful_data ? "AI extraction complete. Verification required." : "AI couldn't detect medical data. Switching to manual mode.");
      setTimeout(() => setSuccessMsg(''), 4000);

      if (cleanResult.meaningful_data) {
        fetchClinicalSuggestions(cleanResult);
      }

    } catch (err) {
      setError(err.response?.data?.error || 'AI parsing system reported an error');
    } finally {
      setLoading(false);
    }
  };

  const fetchClinicalSuggestions = async (currentResult) => {
    setLoadingSuggestions(true);
    try {
      const res = await getClinicalSuggestions(currentResult);
      setSuggestions(res.data);
    } catch (err) {
      console.error("AI Insights failed", err);
    } finally {
      setLoadingSuggestions(false);
    }
  };

  // --- Notes Inline Autocomplete Handlers ---
  const handleNotesChange = (e) => {
    const value = e.target.value;
    setNotes(value);

    // Extract the word currently being typed at cursor position
    const cursorPos = e.target.selectionStart;
    const textUpToCursor = value.slice(0, cursorPos);
    const lastWord = textUpToCursor.split(/[\s,.()?!\n]/).pop();

    if (!lastWord || lastWord.length < 2) {
      setNotesSuggestionsVisible(false);
      setNotesSuggestions([]);
      return;
    }

    clearTimeout(notesTimerRef.current);
    notesTimerRef.current = setTimeout(async () => {
      try {
        const res = await autocompleteMaster(lastWord);
        const drugs = (res.data.drugs || []).map(d => ({ label: d.drug_name, type: 'drug' }));
        const tests = (res.data.tests || []).map(t => ({ label: t.test_name, type: 'test' }));
        const all = [...drugs, ...tests].slice(0, 8);
        if (all.length > 0) {
          setNotesSuggestions(all);
          setNotesSuggestionsVisible(true);
        } else {
          setNotesSuggestionsVisible(false);
        }
      } catch {
        setNotesSuggestionsVisible(false);
      }
    }, 300);
  };

  const selectNotesSuggestion = (suggestion) => {
    const textarea = notesTextareaRef.current;
    if (!textarea) return;

    const cursorPos = textarea.selectionStart;
    const textUpToCursor = notes.slice(0, cursorPos);
    const lastWordMatch = textUpToCursor.match(/[\w-]+$/);
    const lastWordLength = lastWordMatch ? lastWordMatch[0].length : 0;

    const before = notes.slice(0, cursorPos - lastWordLength);
    const after = notes.slice(cursorPos);
    const newNotes = before + suggestion.label + after;

    setNotes(newNotes);
    setNotesSuggestionsVisible(false);
    setNotesSuggestions([]);

    // Restore focus with cursor placed after the inserted text
    setTimeout(() => {
      textarea.focus();
      const newPos = before.length + suggestion.label.length;
      textarea.setSelectionRange(newPos, newPos);
    }, 0);
  };

  // --- Client-Side Schema Validation ---
  const validateForm = () => {
    const errs = [];
    const fee = parseFloat(consultationFee);

    if (!selectedPatientId) errs.push('A patient must be selected.');
    if (isNaN(fee) || fee < 0) errs.push('Consultation fee cannot be negative.');
    if (fee > 10000) errs.push('Consultation fee cannot exceed $10,000.');

    if (result) {
      (result.drugs || []).forEach((d, i) => {
        const days = parseInt(d.duration_days);
        if (isNaN(days) || days < 1 || days > 365)
          errs.push(`Drug "${d.name || `#${i+1}`}": Duration must be between 1 and 365 days.`);
      });
    }

    setValidationErrors(errs);
    return errs.length === 0;
  };

  const handleFinalize = async () => {
    if (!validateForm()) return;

    setSaving(true);
    setSavingTimedOut(false);
    setError(null);

    // --- Network Resilience: 15-second timeout guard ---
    const controller = new AbortController();
    saveTimeoutRef.current = setTimeout(() => {
      controller.abort();
      setSaving(false);
      setSavingTimedOut(true);
      setError('⏱ Request timed out. The server may be unreachable. Please check your connection and try again.');
    }, 15000);

    try {
      const visitRes = await createVisit(parseInt(selectedPatientId), parseFloat(consultationFee), "Processed Medical Data");
      const finalVisitId = visitRes.data.id;
      await saveAnalysis(finalVisitId, result);
      clearTimeout(saveTimeoutRef.current);
      setSuccessMsg("Clinical record successfully safe-guarded.");
      setTimeout(() => navigate(`/visit/${finalVisitId}`), 1000);
    } catch (err) {
      clearTimeout(saveTimeoutRef.current);
      if (err.name === 'AbortError' || err.code === 'ECONNABORTED') {
        // Already handled by the timeout
        return;
      }
      const serverMsg = err.response?.data?.error;
      setError(serverMsg || 'Synchronization failed. Please verify connection.');
    } finally {
      setSaving(false);
    }
  };

  const addManualDrug = () => {
    const newDrug = {
        name: '',
        strength: '',
        dosage: '',
        frequency: '',
        duration_days: 1,
        in_master: false,
        drug_found: false
    };
    setResult({ ...result, drugs: [...result.drugs, newDrug] });
    setSearchingDrugIndex(result.drugs.length);
  };

  const addManualTest = () => {
    const newTest = {
        name: '',
        price: 0,
        in_master: false
    };
    setResult({ ...result, lab_tests: [...result.lab_tests, newTest] });
  };

  const addSuggestedDrug = (suggested) => {
    const newDrug = {
        name: suggested.name,
        strength: 'As per lib',
        dosage: '10mg',
        frequency: 'Daily',
        duration_days: 5,
        in_master: false,
        drug_found: false
    };
    setResult({
        ...result,
        drugs: [...result.drugs, newDrug]
    });
    setSuggestions({
        ...suggestions,
        suggested_drugs: suggestions.suggested_drugs.filter(d => d.name !== suggested.name)
    });
  };

  const addSuggestedTest = (suggested) => {
    const newTest = {
        name: suggested.name,
        price: 0,
        in_master: false
    };
    setResult({
        ...result,
        lab_tests: [...result.lab_tests, newTest]
    });
    setSuggestions({
        ...suggestions,
        suggested_tests: suggestions.suggested_tests.filter(t => t.name !== suggested.name)
    });
  };

  const addAdviceToNotes = (adviceText) => {
    const currentNotes = result.notes || "";
    setResult({
        ...result,
        notes: currentNotes + (currentNotes ? "\n- " : "- ") + adviceText
    });
    setSuggestions({
        ...suggestions,
        advice: suggestions.advice.filter(a => a !== adviceText)
    });
  };

  const updateResultNotes = (val) => setResult({...result, notes: val});
  const removeDrug = (i) => {
    const drugs = [...result.drugs];
    drugs.splice(i, 1);
    setResult({...result, drugs});
  };
  const updateDrug = (i, field, val) => {
    const drugs = [...result.drugs];
    drugs[i] = { ...drugs[i], [field]: val };
    setResult({...result, drugs});
  };

  const updateTestName = (i, val) => {
    const lab_tests = [...result.lab_tests];
    lab_tests[i] = { ...lab_tests[i], name: val };
    setResult({...result, lab_tests});
  };

  const replaceWithMasterDrug = (index, masterDrug) => {
    const drugs = [...result.drugs];
    drugs[index] = {
      ...drugs[index],
      name: masterDrug.drug_name,
      drug_found: true,
      in_master: false, 
      available_variants: masterDrug.variants || []
    };
    setResult({...result, drugs});
    setSearchingDrugIndex(null);
    setDrugSearchQuery('');
  };

  const selectVariant = (drugIndex, variant) => {
    const drugs = [...result.drugs];
    drugs[drugIndex] = {
      ...drugs[drugIndex],
      variant_id: variant.id,
      strength: variant.strength,
      price: variant.unit_price,
      in_master: true
    };
    setResult({...result, drugs});
  };

  const replaceWithMasterTest = (index, masterTest) => {
    const lab_tests = [...result.lab_tests];
    lab_tests[index] = {
      ...lab_tests[index],
      name: masterTest.test_name,
      price: masterTest.price,
      in_master: true
    };
    setResult({...result, lab_tests});
    setSearchingTestIndex(null);
    setTestSearchQuery('');
  };

  const removeTest = (i) => {
    const lab_tests = [...result.lab_tests];
    lab_tests.splice(i, 1);
    setResult({...result, lab_tests});
  };

  const handleReset = () => {
    if (window.confirm("Discard all clinical data?")) {
        setResult(null);
        setNotes('');
        setSelectedPatientId('');
        setError(null);
        setSuggestions(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto p-4 md:p-10 space-y-10 animate-in fade-in duration-700 pb-40">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
              <div className="p-3 bg-indigo-600 rounded-2xl shadow-lg ring-4 ring-indigo-50">
                <Activity className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-4xl font-extrabold text-gray-900 tracking-tight leading-none">Clinical Console</h1>
                <p className="text-gray-400 font-bold tracking-widest uppercase text-xs mt-2 italic">Intelligent Extraction & Verification</p>
              </div>
          </div>
      </header>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-10">
        <div className="xl:col-span-12 lg:col-span-12 xl:grid xl:grid-cols-12 gap-10">
          <div className="xl:col-span-5 space-y-8">
            <section className="bg-white p-8 rounded-[2.5rem] border border-gray-100 shadow-sm space-y-8 relative overflow-hidden">
               <div className="absolute top-0 left-0 w-2 h-full bg-indigo-600" />
               <div className="flex items-center gap-3 font-black text-gray-400 uppercase text-xs tracking-widest pl-2">
                 <span className="w-5 h-5 bg-indigo-600 text-white rounded-full flex items-center justify-center text-[10px]">1</span>
                 Patient Identity & Fees
               </div>

               <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <div className="flex justify-between items-center pr-2">
                      <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Select Patient</label>
                      <Link to="/register" className="text-[10px] font-black text-indigo-600 hover:underline flex items-center gap-1">
                        <PlusCircle className="w-3 h-3" /> New
                      </Link>
                    </div>
                    <div className="relative">
                      <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-300" />
                      <select
                          value={selectedPatientId}
                          onChange={(e) => setSelectedPatientId(e.target.value)}
                          className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-100 rounded-2xl focus:outline-none focus:ring-4 focus:ring-indigo-100 transition-all font-bold text-gray-700 appearance-none shadow-sm"
                      >
                          <option value="">Select Identity...</option>
                          {patients.map(p => (
                              <option key={p.id} value={p.id}>{p.name} (#{p.id})</option>
                          ))}
                      </select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Consultation Fee</label>
                    <div className="relative">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 font-extrabold text-indigo-600 text-sm">$</span>
                      <input
                          type="number"
                          value={consultationFee}
                          onChange={(e) => setConsultationFee(e.target.value)}
                          className="w-full pl-8 pr-4 py-3 bg-gray-50 border border-gray-100 rounded-2xl font-bold text-gray-700 focus:outline-none focus:ring-4 focus:ring-indigo-50 shadow-sm"
                      />
                    </div>
                  </div>
               </div>
            </section>

            <section className="bg-white p-8 rounded-[2.5rem] border border-gray-100 shadow-sm space-y-6 relative overflow-hidden">
               <div className="absolute top-0 left-0 w-2 h-full bg-emerald-500" />
               <div className="flex items-center justify-between gap-3 font-black text-gray-400 uppercase text-xs tracking-widest pl-2">
                 <div className="flex items-center gap-3">
                   <span className="w-5 h-5 bg-emerald-500 text-white rounded-full flex items-center justify-center text-[10px]">2</span>
                   Consultation Notes
                 </div>
                 
                 <button 
                    type="button"
                    onClick={toggleRecording}
                    disabled={isTranscribing}
                    className={`flex items-center gap-2 px-6 py-2.5 rounded-full font-black text-[10px] uppercase tracking-widest transition-all ${isRecording ? 'bg-red-500 text-white animate-pulse shadow-lg shadow-red-200' : isTranscribing ? 'bg-indigo-100 text-indigo-600 cursor-not-allowed' : 'bg-gray-100 text-gray-400 hover:bg-gray-200'}`}
                 >
                    {isTranscribing ? <Loader2 className="w-3 h-3 animate-spin" /> : isRecording ? <MicOff className="w-3 h-3" /> : <Mic className="w-3 h-3" />}
                    {isTranscribing ? 'Digitizing...' : isRecording ? 'Recording' : 'Voice-to-Note'}
                 </button>
               </div>
               <form onSubmit={handleSubmit} className="space-y-6">
                  <div className="relative group">
                    <textarea
                        ref={notesTextareaRef}
                        value={notes}
                        onChange={handleNotesChange}
                        onBlur={() => setTimeout(() => setNotesSuggestionsVisible(false), 150)}
                        onFocus={() => { if (notesSuggestions.length > 0) setNotesSuggestionsVisible(true); }}
                        placeholder="Describe symptoms, findings, and prescriptions..."
                        className={`w-full h-[500px] px-8 py-8 bg-gray-50 border rounded-[2rem] focus:outline-none focus:ring-4 focus:ring-indigo-50 transition-all resize-none font-medium text-gray-700 leading-relaxed shadow-sm ${isRecording ? 'border-red-200 ring-4 ring-red-50' : 'border-gray-100'}`}
                        required
                    />
                    {isRecording && (
                      <div className="absolute top-8 right-8 flex items-center gap-2 px-4 py-2 bg-white rounded-2xl border border-red-100 shadow-sm animate-in fade-in zoom-in font-bold text-red-500 text-xs">
                         <Waves className="w-4 h-4 animate-pulse" /> MIC LIVE
                      </div>
                    )}
                    {isTranscribing && (
                      <div className="absolute inset-0 bg-white/60 backdrop-blur-sm rounded-[2rem] flex flex-col items-center justify-center gap-4">
                         <Loader2 className="w-10 h-10 text-indigo-600 animate-spin" />
                         <p className="text-indigo-900 font-black uppercase text-xs tracking-widest">Medical Transcription...</p>
                       </div>
                     )}
                     {/* Inline Notes Autocomplete Dropdown */}
                     {notesSuggestionsVisible && notesSuggestions.length > 0 && (
                       <div className="absolute bottom-4 left-4 right-4 z-50 bg-white border border-indigo-100 rounded-2xl shadow-2xl overflow-hidden animate-in fade-in slide-in-from-bottom-2">
                         <div className="px-4 py-2 border-b border-gray-50 flex items-center gap-2">
                           <Search className="w-3 h-3 text-indigo-400" />
                           <span className="text-[9px] font-black text-indigo-400 uppercase tracking-widest">Medical Catalog Suggestions</span>
                         </div>
                         <div className="max-h-52 overflow-y-auto">
                           {notesSuggestions.map((s, idx) => (
                             <button
                               key={idx}
                               type="button"
                               onMouseDown={(e) => { e.preventDefault(); selectNotesSuggestion(s); }}
                               className="w-full flex items-center gap-3 px-4 py-3 hover:bg-indigo-50 transition-colors text-left group/sug"
                             >
                               {s.type === 'drug'
                                 ? <Pill className="w-4 h-4 text-emerald-400 shrink-0" />
                                 : <FlaskConical className="w-4 h-4 text-amber-400 shrink-0" />}
                               <span className="font-bold text-gray-800 text-sm group-hover/sug:text-indigo-700">{s.label}</span>
                               <span className={`ml-auto text-[9px] font-black uppercase px-2 py-0.5 rounded-full ${
                                 s.type === 'drug' ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'
                               }`}>{s.type === 'drug' ? 'Drug' : 'Test'}</span>
                             </button>
                           ))}
                         </div>
                       </div>
                     )}
                   </div>
                  <button
                      type="submit"
                      disabled={loading || isRecording || isTranscribing}
                      className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-black py-5 rounded-[2rem] transition-all flex items-center justify-center gap-4 disabled:opacity-30 shadow-xl shadow-indigo-100 text-lg"
                  >
                      {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : <BrainCircuit />}
                      Extract Intelligence
                  </button>
               </form>

               {error && <div className="p-4 bg-red-50 text-red-600 font-bold rounded-2xl border border-red-100 text-sm">{error}</div>}
               {successMsg && <div className="p-4 bg-emerald-50 text-emerald-700 font-bold rounded-2xl border border-emerald-100 flex items-center gap-2 text-sm"><CheckCircle2 className="w-5 h-5" /> {successMsg}</div>}
            </section>
          </div>

          <div className="xl:col-span-7 space-y-10">
             <section className="bg-white p-8 rounded-[2.5rem] border border-gray-100 shadow-2xl space-y-8 min-h-[600px] relative">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-black text-gray-900 flex items-center gap-4">
                  <div className="p-2 bg-indigo-50 rounded-lg text-indigo-600"><Beaker className="w-6 h-6" /></div>
                  Precision verification
                </h2>
                {result && result.meaningful_data === false && (
                    <div className="flex items-center gap-2 px-4 py-2 bg-amber-50 text-amber-600 rounded-xl border border-amber-100 animate-pulse">
                        <AlertTriangle className="w-4 h-4" />
                        <span className="text-[10px] font-black uppercase tracking-widest">No Medical Intel Detected</span>
                    </div>
                )}
              </div>

              {!result ? (
                <div className="flex flex-col items-center justify-center h-[500px] gap-6 text-gray-200">
                   <FileText className="w-20 h-20 opacity-20" />
                   <div className="text-center">
                     <p className="text-xl font-bold uppercase tracking-widest text-gray-300">Extraction Queue Empty</p>
                     <button onClick={() => setResult({ drugs: [], lab_tests: [], notes: '', meaningful_data: false })} className="mt-4 px-6 py-2 bg-indigo-50 text-indigo-600 rounded-xl font-black text-[10px] uppercase hover:bg-indigo-100 transition-all">Manual Entry Mode</button>
                   </div>
                </div>
              ) : (
                <div className="space-y-10 animate-in zoom-in-95 duration-500">
                    {result.meaningful_data === false && (
                        <div className="p-6 bg-amber-50 rounded-3xl border border-amber-100 flex gap-4">
                             <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-amber-500 shadow-sm shrink-0"><Info className="w-5 h-5" /></div>
                             <div>
                                 <h4 className="font-extrabold text-amber-900 uppercase text-[10px] tracking-widest">Partial AI Validation</h4>
                                 <p className="text-amber-800/70 text-xs font-bold leading-relaxed mt-1">AI couldn't find structured data in your note. Please manually add items using the buttons below or review your transcription.</p>
                             </div>
                        </div>
                    )}

                    <div className="grid grid-cols-1 gap-10">
                        <div className="space-y-4">
                            <label className="text-[10px] font-black uppercase tracking-widest text-indigo-400 pl-4 flex items-center gap-2">
                                <Info className="w-3 h-3" /> Clinical Findings
                            </label>
                            <textarea 
                              value={result.notes}
                              onChange={(e) => updateResultNotes(e.target.value)}
                              placeholder="Clinical summary..."
                              className="w-full p-6 bg-indigo-50/30 border border-indigo-100 rounded-3xl text-gray-700 font-medium h-32 outline-none focus:bg-white transition-all shadow-inner"
                            />
                        </div>

                        <div className="space-y-4">
                            <div className="flex items-center justify-between pr-4">
                                <label className="text-[10px] font-black uppercase tracking-widest text-emerald-400 pl-4 flex items-center gap-2">
                                    <Pill className="w-3 h-3" /> Digital Prescriptions
                                </label>
                                <button onClick={addManualDrug} className="p-2 bg-emerald-50 text-emerald-600 rounded-xl hover:bg-emerald-100 transition-all flex items-center gap-1 text-[10px] font-black uppercase"><Plus className="w-4 h-4" /> Add Item</button>
                            </div>
                            <div className="grid grid-cols-1 gap-4">
                                {(result.drugs || []).map((d, i) => (
                                    <div key={i} className={`p-6 rounded-3xl border transition-all ${d.in_master ? 'bg-white border-gray-100 border-l-8 border-l-emerald-500' : 'bg-red-50/30 border-red-100 border-l-8 border-l-red-500'} group relative`}>
                                        <div className="flex justify-between items-start">
                                            <div className="flex-1">
                                                <div className="flex items-center gap-3">
                                                    <Pill className={`w-5 h-5 ${d.in_master ? 'text-emerald-500' : 'text-red-400'}`} />
                                                    <input 
                                                        value={d.name}
                                                        placeholder="Drug name..."
                                                        onChange={(e) => updateDrug(i, 'name', e.target.value)}
                                                        className="bg-transparent border-none p-0 text-xl font-black text-gray-900 focus:ring-0 w-full"
                                                    />
                                                </div>
                                            </div>
                                            <button onClick={() => removeDrug(i)} className="p-2 text-gray-300 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100"><Trash2 className="w-4 h-4" /></button>
                                        </div>

                                        <div className="mt-4 p-4 rounded-2xl bg-white/50 border border-white/50 space-y-3">
                                            {!d.in_master ? (
                                               <div className="space-y-4">
                                                  <div className="flex items-center justify-between gap-3 text-amber-600 bg-amber-50/50 p-3 rounded-xl border border-amber-50">
                                                       <div className="flex items-center gap-2">
                                                            <AlertTriangle className="w-4 h-4 shrink-0" />
                                                            <span className="text-[10px] font-black uppercase tracking-widest">Inventory Match Required</span>
                                                       </div>
                                                       <button onClick={() => { setSearchingDrugIndex(searchingDrugIndex === i ? null : i); setDrugSearchQuery(d.name); }} className="px-3 py-1 bg-white border border-amber-100 text-amber-600 rounded-lg text-[9px] font-black uppercase hover:bg-amber-50 transition-all flex items-center gap-1"><Search className="w-3 h-3" /> Reconcile</button>
                                                   </div>

                                                   {searchingDrugIndex === i && (
                                                        <div className="mt-4 space-y-3 animate-in fade-in slide-in-from-top-2 relative">
                                                            <div className="relative">
                                                                <input autoFocus placeholder="Medication Search..." value={drugSearchQuery} onChange={(e) => setDrugSearchQuery(e.target.value)} className="w-full px-4 py-3 bg-white border border-indigo-100 rounded-xl font-bold text-sm outline-none shadow-inner" />
                                                                {isSearching && <Loader2 className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-indigo-400 animate-spin" />}
                                                            </div>
                                                            <div className="max-h-60 overflow-y-auto space-y-1 bg-white border border-gray-100 rounded-xl shadow-xl z-50 p-2 custom-scrollbar">
                                                                {autocompleteResults.drugs?.map(md => (
                                                                    <button key={md.id} onClick={() => replaceWithMasterDrug(i, md)} className="w-full text-left px-4 py-3 hover:bg-indigo-50 rounded-xl transition-all flex items-center justify-between group/item">
                                                                        <div className="flex flex-col">
                                                                            <span className="font-black text-slate-700">{md.drug_name}</span>
                                                                            <div className="flex gap-1 mt-1">
                                                                                {md.variants?.map(v => <span key={v.id} className="text-[8px] px-1.5 py-0.5 bg-gray-100 text-gray-500 rounded uppercase font-bold">{v.strength}</span>)}
                                                                            </div>
                                                                        </div>
                                                                        <ChevronDown className="w-4 h-4 text-slate-300 group-hover/item:text-indigo-600" />
                                                                    </button>
                                                                ))}
                                                                {!isSearching && autocompleteResults.drugs?.length === 0 && <p className="p-4 text-center text-gray-400 text-xs font-bold italic">No catalog results found.</p>}
                                                            </div>
                                                        </div>
                                                   )}

                                                   {d.drug_found && !d.in_master && (
                                                        <div className="flex flex-wrap gap-2 pt-2">
                                                            {d.available_variants?.map(v => (
                                                                <button key={v.id} onClick={() => selectVariant(i, v)} className="px-4 py-2 bg-white border border-gray-200 rounded-xl font-bold text-xs hover:border-indigo-600 hover:text-indigo-600 transition-all shadow-sm">
                                                                    {v.strength} — ${v.unit_price}
                                                                </button>
                                                            ))}
                                                        </div>
                                                   )}
                                               </div>
                                            ) : (
                                               <div className="flex items-center justify-between">
                                                   <div className="flex items-center gap-2">
                                                        <span className="px-3 py-1 bg-emerald-50 text-emerald-700 font-black text-[10px] uppercase rounded-lg border border-emerald-100">{d.strength}</span>
                                                        <div className="flex items-center gap-1 text-emerald-600 font-black text-sm"><Check className="w-4 h-4" /> Finalized</div>
                                                   </div>
                                                   <div className="text-slate-900 font-black text-lg">${d.price?.toFixed(2)}</div>
                                               </div>
                                            )}
                                        </div>

                                        <div className="grid grid-cols-3 gap-3 mt-6">
                                            <div className="space-y-1 text-center border-r border-gray-100">
                                                <span className="text-[8px] font-black text-gray-400 uppercase tracking-widest">Dosage</span>
                                                <input value={d.dosage} placeholder="e.g. 500mg" onChange={(e) => updateDrug(i, 'dosage', e.target.value)} className="w-full text-center border-none p-1 font-bold text-gray-700 text-xs focus:ring-0 bg-transparent" />
                                            </div>
                                            <div className="space-y-1 text-center border-r border-gray-100">
                                                <span className="text-[8px] font-black text-gray-400 uppercase tracking-widest">Freq</span>
                                                <input value={d.frequency} placeholder="e.g. BD" onChange={(e) => updateDrug(i, 'frequency', e.target.value)} className="w-full text-center border-none p-1 font-bold text-gray-700 text-xs focus:ring-0 bg-transparent" />
                                            </div>
                                            <div className="space-y-1 text-center">
                                                <span className="text-[8px] font-black text-gray-400 uppercase tracking-widest">Days</span>
                                                <input type="number" value={d.duration_days} onChange={(e) => updateDrug(i, 'duration_days', parseInt(e.target.value))} className="w-full text-center border-none p-1 font-bold text-gray-700 text-xs focus:ring-0 bg-transparent" />
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="space-y-4">
                            <div className="flex items-center justify-between pr-4">
                                <label className="text-[10px] font-black uppercase tracking-widest text-amber-500 pl-4 flex items-center gap-2">
                                    <FlaskConical className="w-3 h-3" /> Critical Diagnostics
                                </label>
                                <button onClick={addManualTest} className="p-2 bg-amber-50 text-amber-600 rounded-xl hover:bg-amber-100 transition-all flex items-center gap-1 text-[10px] font-black uppercase"><Plus className="w-4 h-4" /> Add Item</button>
                            </div>
                            <div className="grid grid-cols-1 gap-3">
                                {(result.lab_tests || []).map((t, i) => (
                                    <div key={i} className={`p-4 rounded-[1.5rem] border transition-all ${t.in_master ? 'bg-white border-gray-100 border-l-4 border-l-amber-400' : 'bg-red-50/30 border-red-100 border-l-4 border-l-red-500'} group`}>
                                        <div className="flex items-center justify-between gap-4">
                                            <div className="flex items-center gap-3 flex-1">
                                                <FlaskConical className={`w-4 h-4 ${t.in_master ? 'text-amber-400' : 'text-red-400'}`} />
                                                <input 
                                                    value={t.name}
                                                    placeholder="Test name..."
                                                    onChange={(e) => updateTestName(i, e.target.value)}
                                                    className="bg-transparent border-none p-0 focus:ring-0 font-black text-gray-900 w-full"
                                                />
                                            </div>

                                            <div className="flex items-center gap-3">
                                                {!t.in_master ? (
                                                    <button onClick={() => { setSearchingTestIndex(searchingTestIndex === i ? null : i); setTestSearchQuery(t.name); }} className="px-3 py-1 bg-white border border-red-100 text-red-600 rounded-lg text-[9px] font-black uppercase hover:bg-red-50 transition-all flex items-center gap-1"><Search className="w-3 h-3" /> Reconcile</button>
                                                ) : (
                                                    <div className="flex items-center gap-2">
                                                        <span className="text-[10px] font-black text-amber-600">${t.price?.toFixed(2)}</span>
                                                        <Check className="w-4 h-4 text-amber-500" />
                                                    </div>
                                                )}
                                                <button onClick={() => removeTest(i)} className="p-1.5 text-gray-300 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100"><Trash2 className="w-4 h-4" /></button>
                                            </div>
                                        </div>

                                        {searchingTestIndex === i && (
                                            <div className="mt-4 space-y-3 animate-in fade-in slide-in-from-top-2 relative">
                                                <div className="relative">
                                                    <input autoFocus placeholder="Laboratory Search..." value={testSearchQuery} onChange={(e) => setTestSearchQuery(e.target.value)} className="w-full px-4 py-3 bg-white border border-indigo-100 rounded-xl font-bold text-sm outline-none shadow-inner" />
                                                    {isSearching && <Loader2 className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-indigo-400 animate-spin" />}
                                                </div>
                                                <div className="max-h-60 overflow-y-auto space-y-1 bg-white border border-gray-100 rounded-xl shadow-xl z-50 p-2 custom-scrollbar">
                                                    {autocompleteResults.tests?.map(mt => (
                                                        <button key={mt.id} onClick={() => replaceWithMasterTest(i, mt)} className="w-full text-left px-4 py-3 hover:bg-indigo-50 rounded-xl transition-all flex items-center justify-between group/item">
                                                            <div className="flex flex-col">
                                                                <span className="font-black text-slate-700">{mt.test_name}</span>
                                                                <span className="text-[10px] text-gray-400 font-bold mt-0.5">${mt.price.toFixed(2)} — Professional Catalog</span>
                                                            </div>
                                                            <PlusCircle className="w-4 h-4 text-slate-300 group-hover/item:text-indigo-600" />
                                                        </button>
                                                    ))}
                                                    {!isSearching && autocompleteResults.tests?.length === 0 && <p className="p-4 text-center text-gray-400 text-xs font-bold italic">No catalog lab tests found.</p>}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    <div className="pt-10 border-t border-gray-100 space-y-8">
                        <div className="flex items-center justify-between">
                            <label className="text-xl font-black text-gray-900 flex items-center gap-3">
                                <Sparkles className="w-6 h-6 text-indigo-500 animate-pulse" />
                                AI Clinical Decision Support
                            </label>
                            {loadingSuggestions && <Loader2 className="w-5 h-5 text-indigo-400 animate-spin" />}
                        </div>

                        {loadingSuggestions ? (
                            <div className="flex items-center gap-4 p-8 bg-indigo-50/20 rounded-[2rem] border-2 border-dashed border-indigo-100 animate-pulse">
                                <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
                                <p className="text-indigo-900 font-bold italic">AI Consultant is reviewing clinical findings...</p>
                            </div>
                        ) : suggestions ? (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 animate-in slide-in-from-bottom-5">
                                <div className="space-y-4">
                                    <div className="flex items-center gap-2 text-[10px] font-black text-emerald-600 uppercase tracking-widest pl-2">
                                        <HeartPulse className="w-4 h-4" /> Supplementary Care
                                    </div>
                                    <div className="space-y-3">
                                        {suggestions.suggested_drugs?.map((sd, i) => (
                                            <div key={i} className="p-5 bg-white border border-gray-100 rounded-3xl shadow-sm hover:shadow-md transition-all group border-l-4 border-l-emerald-400">
                                                <div className="flex justify-between items-start">
                                                    <div>
                                                        <h4 className="font-bold text-gray-900">{sd.name}</h4>
                                                        <p className="text-[10px] text-gray-400 font-medium leading-tight mt-1">{sd.reason}</p>
                                                    </div>
                                                    <button onClick={() => addSuggestedDrug(sd)} className="p-2 bg-emerald-50 text-emerald-600 rounded-xl hover:bg-emerald-100 transition-colors">
                                                        <PlusCircle className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <div className="space-y-4">
                                    <div className="flex items-center gap-2 text-[10px] font-black text-amber-600 uppercase tracking-widest pl-2">
                                        <Beaker className="w-4 h-4" /> Predictive Diagnostics
                                    </div>
                                    <div className="space-y-3">
                                        {suggestions.suggested_tests?.map((st, i) => (
                                            <div key={i} className="p-5 bg-white border border-gray-100 rounded-3xl shadow-sm hover:shadow-md transition-all border-l-4 border-l-amber-400">
                                                <div className="flex justify-between items-start">
                                                    <div>
                                                        <h4 className="font-bold text-gray-900">{st.name}</h4>
                                                        <p className="text-[10px] text-gray-400 font-medium leading-tight mt-1">{st.reason}</p>
                                                    </div>
                                                    <button onClick={() => addSuggestedTest(st)} className="p-2 bg-amber-50 text-amber-600 rounded-xl hover:bg-amber-100 transition-colors">
                                                        <PlusCircle className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <div className="md:col-span-2 space-y-4">
                                    <div className="flex items-center gap-2 text-[10px] font-black text-indigo-600 uppercase tracking-widest pl-2">
                                        <Lightbulb className="w-4 h-4" /> Clinical Advice
                                    </div>
                                    <div className="flex flex-wrap gap-3">
                                        {suggestions.advice?.map((adv, i) => (
                                            <div key={i} className="px-5 py-4 bg-indigo-50/50 border border-indigo-100 rounded-3xl text-[11px] font-bold text-indigo-700 flex items-center justify-between gap-4 group hover:bg-white transition-all">
                                                <div className="flex items-center gap-3">
                                                    <span className="w-2 h-2 bg-indigo-400 rounded-full" />
                                                    {adv}
                                                </div>
                                                <button onClick={() => addAdviceToNotes(adv)} className="p-1.5 bg-white border border-indigo-100 text-indigo-600 rounded-xl hover:bg-indigo-600 hover:text-white transition-all opacity-0 group-hover:opacity-100">
                                                    <PlusCircle className="w-3 h-3" />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        ) : null}
                    </div>

                    {(!(result.drugs || []).every(d => d.in_master) || !(result.lab_tests || []).every(t => t.in_master)) && (
                      <div className="p-6 bg-amber-50 border border-amber-100 rounded-[2rem] flex items-start gap-4 animate-in slide-in-from-bottom-2 shadow-sm">
                        <HeartPulse className="w-6 h-6 text-amber-500 shrink-0" />
                        <div>
                            <p className="text-amber-700 font-black text-[11px] uppercase tracking-widest">Clinical Audit Alert</p>
                            <p className="text-amber-600/80 text-[11px] font-bold leading-relaxed mt-1">You are about to save a record with 'Custom' medications or tests that aren't in your price catalog. <b>Synchronization is allowed</b>, but these items will carry a $0.00 price on the final invoice until reconciled.</p>
                        </div>
                      </div>
                    )}

                    {validationErrors.length > 0 && (
                      <div className="p-6 bg-red-50 border border-red-100 rounded-[2rem] flex items-start gap-4 animate-in slide-in-from-bottom-2">
                        <AlertTriangle className="w-6 h-6 text-red-500 shrink-0 mt-0.5" />
                        <div>
                          <p className="text-red-700 font-black text-[11px] uppercase tracking-widest mb-2">Validation Issues — Please Correct Before Saving</p>
                          <ul className="space-y-1">
                            {validationErrors.map((e, i) => (
                              <li key={i} className="text-red-600 text-[11px] font-bold flex items-center gap-2">
                                <span className="w-1.5 h-1.5 bg-red-500 rounded-full shrink-0" />{e}
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    )}

                    <div className="flex flex-col sm:flex-row gap-6 pt-10 mt-10 border-t border-gray-100">
                        <button onClick={handleReset} className="flex-1 px-8 py-5 bg-gray-50 text-gray-400 font-bold rounded-[2.5rem] border border-gray-100 hover:bg-red-50 hover:text-red-600 hover:border-red-100 transition-all flex items-center justify-center gap-2 uppercase text-[10px] tracking-widest">
                            <Trash2 className="w-5 h-5" /> Discard
                        </button>
                        <button 
                            onClick={handleFinalize} 
                            disabled={saving || !result} 
                            className="flex-[2] px-8 py-5 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-[2.5rem] shadow-2xl flex items-center justify-center gap-3 transition-all transform active:scale-[0.98] disabled:opacity-30 disabled:cursor-not-allowed"
                        >
                          {saving ? <><Loader2 className="animate-spin w-6 h-6" /> Synchronizing...</> : <><Save className="w-6 h-6" /> Synchronize Record</>}
                        </button>
                    </div>
                </div>
              )}
           </section>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ParseNotesPage;
