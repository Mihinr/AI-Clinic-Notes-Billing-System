import React, { useEffect, useState, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getVisit, getPrescriptions, getLabTests } from '../services/api';
import { Calendar, ChevronLeft, Loader2, Pill, Search, Stethoscope, User, Activity, Receipt, FileText, Printer, Download, FlaskConical, ClipboardList } from 'lucide-react';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

const VisitDetailsPage = () => {
    const { id } = useParams();
    const [visit, setVisit] = useState(null);
    const [prescriptions, setPrescriptions] = useState([]);
    const [labTests, setLabTests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [generating, setGenerating] = useState(null); // 'summary', 'prescription', 'lab'
    const reportRef = useRef(null);

    useEffect(() => {
        const fetchAll = async () => {
            setLoading(true);
            setError(null);
            try {
                const [vData, pData, lData] = await Promise.all([
                    getVisit(id),
                    getPrescriptions(id),
                    getLabTests(id)
                ]);
                setVisit(vData.data);
                setPrescriptions(pData.data || []);
                setLabTests(lData.data || []);
            } catch (err) {
                setError('Failed to fetch visit details');
            } finally {
                setLoading(false);
            }
        };

        fetchAll();
    }, [id]);

    const handleGeneratePDF = async (type) => {
        setGenerating(type);
        // Small delay to ensure the browser has rendered the off-screen element
        await new Promise(r => setTimeout(r, 200)); 
        
        try {
            const element = reportRef.current;
            const canvas = await html2canvas(element, { 
                scale: 2, 
                useCORS: true, 
                logging: false,
                letterRendering: true,
                backgroundColor: '#ffffff'
            });
            
            const imgData = canvas.toDataURL('image/jpeg', 0.95);
            const pdf = new jsPDF('p', 'mm', 'a4');
            
            const pdfWidth = pdf.internal.pageSize.getWidth();
            const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
            
            pdf.addImage(imgData, 'JPEG', 0, 0, pdfWidth, pdfHeight);
            pdf.save(`${type.toUpperCase()}-Report-Visit-${id}.pdf`);
        } catch (err) {
            console.error('PDF Generation failed:', err);
        } finally {
            setGenerating(null);
        }
    };

    if (loading) {
        return (
            <div className="flex h-screen items-center justify-center space-y-4 flex-col text-indigo-600 animate-pulse">
                <Loader2 className="w-16 h-16 animate-spin" />
                <h2 className="text-xl font-bold">Fetching Medical Record...</h2>
            </div>
        );
    }

    if (error) {
        return (
            <div className="min-h-screen flex items-center justify-center p-4">
                <div className="max-w-md w-full p-8 bg-red-50 border border-red-100 rounded-3xl text-center space-y-4">
                    <p className="text-red-600 font-bold text-xl">{error}</p>
                    <button onClick={() => window.history.back()} className="px-6 py-2 bg-red-600 text-white rounded-xl hover:bg-red-700 transition-all font-bold">
                        Go Back
                    </button>
                </div>
            </div>
        );
    }

    const reportStyles = {
        prescription: "bg-white p-16 space-y-10 border-t-[20px] border-emerald-500",
        lab: "bg-white p-16 space-y-10 border-t-[20px] border-amber-500",
        summary: "bg-white p-16 space-y-10 border-t-[20px] border-indigo-600"
    };

    return (
        <div className="max-w-6xl mx-auto p-4 md:p-8 space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
            {/* Header */}
            <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                    <button onClick={() => window.history.back()} className="p-2 hover:bg-gray-100 rounded-xl transition-all">
                        <ChevronLeft />
                    </button>
                    <div>
                        <h1 className="text-4xl font-extrabold text-gray-900 tracking-tight">Visit Record</h1>
                        <p className="text-gray-400 font-medium tracking-wide">#{visit.id.toString().padStart(6, '0')}</p>
                    </div>
                </div>
                <div className="px-4 py-2 bg-emerald-50 text-emerald-700 rounded-full font-bold flex items-center gap-2 border border-emerald-100 shadow-sm">
                    <Calendar className="w-4 h-4" />
                    {new Date(visit.visit_date).toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' })}
                </div>
            </header>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {/* Side Card: Patient Info & Reports */}
                <div className="md:col-span-1 space-y-6">
                    <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm ring-1 ring-black/5 space-y-6">
                        <h3 className="text-lg font-bold flex items-center gap-2 text-indigo-600 uppercase text-xs tracking-widest font-black">
                            <User className="w-4 h-4" />
                            Clinical Identity
                        </h3>
                        <div className="space-y-4">
                             <div className="flex justify-between items-center py-2 border-b border-dashed border-gray-100">
                                <span className="text-gray-400 text-[10px] font-black uppercase tracking-wider">Patient Name</span>
                                <span className="font-extrabold text-gray-800">{visit.patient_name}</span>
                            </div>
                            <div className="flex justify-between items-center py-2 border-b border-dashed border-gray-100">
                                <span className="text-gray-400 text-[10px] font-black uppercase tracking-wider">Patient ID</span>
                                <span className="font-extrabold text-gray-800">#{visit.patient_id}</span>
                            </div>
                        </div>
                    </div>

                    {/* Report Generation Section */}
                    <div className="bg-white p-6 rounded-[2.5rem] border border-gray-100 shadow-sm space-y-4">
                        <h3 className="text-xs font-black text-gray-400 uppercase tracking-widest flex items-center gap-2 pl-2">
                             <Printer className="w-4 h-4" /> Reports & Documentation
                        </h3>
                        <div className="flex flex-col gap-2">
                            <button 
                                onClick={() => handleGeneratePDF('prescription')}
                                disabled={generating || prescriptions.length === 0}
                                className="w-full p-4 bg-emerald-50 text-emerald-700 border border-emerald-100 rounded-2xl font-black text-xs uppercase flex items-center justify-between hover:bg-emerald-100 transition-all disabled:opacity-30"
                            >
                                <span className="flex items-center gap-2"><Pill className="w-4 h-4" /> Prescription Sheet</span>
                                {generating === 'prescription' ? <Loader2 className="animate-spin w-4 h-4" /> : <Download className="w-4 h-4" />}
                            </button>
                            <button 
                                onClick={() => handleGeneratePDF('lab')}
                                disabled={generating || labTests.length === 0}
                                className="w-full p-4 bg-amber-50 text-amber-700 border border-amber-100 rounded-2xl font-black text-xs uppercase flex items-center justify-between hover:bg-amber-100 transition-all disabled:opacity-30"
                            >
                                <span className="flex items-center gap-2"><FlaskConical className="w-4 h-4" /> Lab Orders</span>
                                {generating === 'lab' ? <Loader2 className="animate-spin w-4 h-4" /> : <Download className="w-4 h-4" />}
                            </button>
                            <button 
                                onClick={() => handleGeneratePDF('summary')}
                                disabled={generating}
                                className="w-full p-4 bg-indigo-50 text-indigo-700 border border-indigo-100 rounded-2xl font-black text-xs uppercase flex items-center justify-between hover:bg-indigo-100 transition-all disabled:opacity-30"
                            >
                                <span className="flex items-center gap-2"><ClipboardList className="w-4 h-4" /> Clinical Summary</span>
                                {generating === 'summary' ? <Loader2 className="animate-spin w-4 h-4" /> : <Download className="w-4 h-4" />}
                            </button>
                        </div>
                    </div>

                    <div className="bg-gray-900 p-8 rounded-[2.5rem] text-white shadow-2xl space-y-6 group">
                        <div className="space-y-4">
                            <h3 className="text-xl font-black tracking-tight flex items-center gap-3 text-indigo-400">
                                <Receipt className="w-6 h-6" /> Revenue Hub
                            </h3>
                            <p className="text-gray-400 font-medium text-sm leading-relaxed">Access itemized billing records and insurance processing invoices.</p>
                        </div>
                        <Link 
                           to={`/billing/${visit.id}`}
                           className="w-full bg-indigo-600 text-white px-6 py-4 rounded-2xl font-black flex items-center justify-center gap-3 hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-900/50"
                        >
                           <FileText className="w-5 h-5" /> View Patient Invoice
                        </Link>
                    </div>

                </div>

                {/* Main Content: Prescriptions & Lab Tests */}
                <div className="md:col-span-2 space-y-8">
                    {/* Symptoms/Notes */}
                    <article className="bg-white p-8 rounded-[2.5rem] border border-gray-100 shadow-sm space-y-6 relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-2 h-full bg-indigo-500" />
                        <h3 className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] flex items-center gap-3">
                             <Search className="w-4 h-4 text-indigo-500" />
                             Clinical Findings & Symptoms
                        </h3>
                        <p className="text-gray-700 leading-relaxed font-semibold bg-gray-50/50 p-6 rounded-3xl border border-gray-50 italic">
                            "{visit.symptoms || "No clinical findings recorded."}"
                        </p>
                    </article>

                    {/* Prescriptions */}
                    <div className="bg-white rounded-[2.5rem] border border-gray-100 shadow-sm overflow-hidden">
                        <div className="p-8 bg-gray-50/50 border-b border-gray-100 flex items-center justify-between">
                            <h3 className="text-xs font-black uppercase tracking-widest flex items-center gap-3 text-indigo-600">
                                <Pill className="w-5 h-5" /> Active Prescriptions
                            </h3>
                            <span className="px-4 py-1.5 bg-white text-emerald-600 text-[10px] font-black uppercase rounded-full border border-emerald-100 shadow-sm">
                                {(prescriptions || []).length} Items Detected
                            </span>
                        </div>
                        <div className="divide-y divide-gray-50 p-4">
                            {prescriptions.length > 0 ? prescriptions.map((p, idx) => (
                                <div key={idx} className="p-6 hover:bg-gray-50/50 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-3xl">
                                    <div className="space-y-1">
                                        <p className="font-black text-gray-900 text-xl">{p.drug_name}</p>
                                        <div className="flex items-center gap-3">
                                            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{p.strength}</span>
                                            <div className="w-1 h-1 bg-gray-300 rounded-full" />
                                            <p className="font-bold text-indigo-600 text-sm">{p.dosage} • {p.frequency}</p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2 px-5 py-2.5 bg-emerald-50 text-emerald-700 rounded-2xl font-black text-xs border border-emerald-100 uppercase tracking-widest">
                                        {p.duration_days} Days Course
                                    </div>
                                </div>
                            )) : (
                                <p className="p-12 text-center text-gray-400 italic">No drugs prescribed.</p>
                            )}
                        </div>
                    </div>

                    {/* Lab Tests Grid */}
                    <div className="space-y-4">
                         <h3 className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] pl-4">Diagnostic Lab Orders</h3>
                         <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {(labTests || []).map((t, idx) => (
                                <div key={idx} className="p-6 bg-amber-50 border border-amber-100 rounded-[2rem] flex items-center gap-4 transition-all hover:shadow-xl hover:shadow-amber-100 cursor-default group">
                                    <div className="p-4 bg-white rounded-2xl shadow-sm text-amber-500 group-hover:rotate-12 transition-transform">
                                        <FlaskConical className="w-6 h-6" />
                                    </div>
                                    <div>
                                        <p className="text-amber-900 font-black text-lg leading-tight">{t.test_name}</p>
                                        <p className="text-[10px] text-amber-600 font-bold uppercase tracking-widest mt-1 opacity-70">Laboratory Service</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            {/* Hidden Report Template (For PDF generation - must be in DOM with dimensions) */}
            <div className="fixed -left-[5000px] top-0 pointer-events-none" aria-hidden="true">
                <div ref={reportRef} className="w-[800px] bg-white text-gray-900 border border-gray-100">
                    <div className={`${generating ? reportStyles[generating] : 'p-10'}`}>
                        {/* Report Header */}
                        <div className="flex justify-between items-start border-b-2 border-gray-100 pb-10">
                            <div className="space-y-2">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 bg-indigo-600 rounded-lg flex items-center justify-center text-white">
                                        <Activity className="w-6 h-6" />
                                    </div>
                                    <h1 className="text-2xl font-black uppercase tracking-tighter">AI Clinic <span className="text-indigo-600">Reports</span></h1>
                                </div>
                                <p className="text-[10px] text-gray-400 font-black uppercase tracking-widest">Official Medical Documentation</p>
                            </div>
                            <div className="text-right space-y-1">
                                <p className="text-[10px] text-gray-400 font-black uppercase tracking-widest">Date Generated</p>
                                <p className="font-bold text-sm">{new Date().toLocaleDateString()}</p>
                                <p className="text-xs text-indigo-600 font-extrabold uppercase">Visit Ref: #{visit.id}</p>
                            </div>
                        </div>

                        {/* Patient Section */}
                        <div className="grid grid-cols-2 gap-10 bg-gray-50 p-8 rounded-3xl">
                            <div>
                                <p className="text-[10px] text-gray-400 font-black uppercase tracking-[0.2em] mb-2">Patient Details</p>
                                <h2 className="text-2xl font-black">{visit.patient_name}</h2>
                                <p className="font-bold text-gray-500">Identity Record: #{visit.patient_id}</p>
                            </div>
                            <div className="text-right">
                                <p className="text-[10px] text-gray-400 font-black uppercase tracking-[0.2em] mb-2">Service Location</p>
                                <p className="font-bold">Main Clinical Center</p>
                                <p className="text-xs text-gray-500">Medical Authority AI System</p>
                            </div>
                        </div>

                        {/* Conditional Sections based on report type */}
                        {(generating === 'summary' || generating === 'prescription') && prescriptions.length > 0 && (
                            <div className="space-y-4">
                                <h3 className="text-xs font-black uppercase tracking-[0.3em] text-emerald-600 border-b border-emerald-100 pb-2">Medical Prescriptions</h3>
                                <table className="w-full text-left">
                                    <thead>
                                        <tr className="text-[10px] font-black uppercase text-gray-400">
                                            <th className="py-3">Medication Name</th>
                                            <th>Strength</th>
                                            <th>Dosage</th>
                                            <th>Frequency</th>
                                            <th>Duration</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100">
                                        {prescriptions.map((p, i) => (
                                            <tr key={i} className="text-sm">
                                                <td className="py-4 font-black">{p.drug_name}</td>
                                                <td className="font-bold text-gray-500">{p.strength}</td>
                                                <td className="font-bold">{p.dosage}</td>
                                                <td className="font-bold">{p.frequency}</td>
                                                <td className="font-bold text-emerald-600">{p.duration_days} Days</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}

                        {(generating === 'summary' || generating === 'lab') && labTests.length > 0 && (
                            <div className="space-y-4">
                                <h3 className="text-xs font-black uppercase tracking-[0.3em] text-amber-600 border-b border-amber-100 pb-2">Diagnostic Lab Orders</h3>
                                <div className="grid grid-cols-2 gap-4">
                                    {labTests.map((t, i) => (
                                        <div key={i} className="p-4 bg-amber-50 rounded-2xl border border-amber-100 font-black text-amber-900 flex justify-between">
                                            {t.test_name}
                                            <span className="text-[8px] uppercase text-amber-600">Order Required</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {generating === 'summary' && (
                            <div className="space-y-4">
                                <h3 className="text-xs font-black uppercase tracking-[0.3em] text-indigo-600 border-b border-indigo-100 pb-2">Clinical Findings</h3>
                                <p className="text-sm text-gray-700 leading-relaxed italic bg-indigo-50/30 p-6 rounded-2xl border border-indigo-50 font-medium">
                                    "{visit.symptoms || "No additional findings recorded."}"
                                </p>
                            </div>
                        )}

                        {/* Signature Block */}
                        <div className="pt-20 flex justify-between items-end">
                            <div className="space-y-1">
                                <div className="w-48 border-b-2 border-gray-900 h-10" />
                                <p className="text-[9px] font-black uppercase tracking-widest">Medical Officer Signature</p>
                            </div>
                            <div className="text-right text-[8px] font-black text-gray-300 uppercase tracking-[0.4em]">
                                Digital Signature Verified via AI Clinic
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default VisitDetailsPage;
