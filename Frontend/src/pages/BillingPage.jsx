import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getVisitBill, getVisit, getPrescriptions, getLabTests } from '../services/api';
import { Receipt, Download, FileText, ArrowLeft, Loader2, Printer, CreditCard, User, CheckCircle2 } from 'lucide-react';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';



const BillingPage = () => {
    const { visitId } = useParams();
    const [bill, setBill] = useState(null);
    const [visit, setVisit] = useState(null);
    const [prescriptions, setPrescriptions] = useState([]);
    const [labTests, setLabTests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [exporting, setExporting] = useState(false);
    const [error, setError] = useState(null);
    const invoiceRef = React.useRef(null);


    useEffect(() => {
        const fetchAll = async () => {
            try {
                const [billRes, visitRes, presRes, testRes] = await Promise.all([
                    getVisitBill(visitId),
                    getVisit(visitId),
                    getPrescriptions(visitId),
                    getLabTests(visitId)
                ]);
                setBill(billRes.data);
                setVisit(visitRes.data);
                setPrescriptions(presRes.data || []);
                setLabTests(testRes.data || []);
            } catch (err) {
                setError('Failed to securely retrieve billing records.');
            } finally {
                setLoading(false);
            }
        };
        fetchAll();
    }, [visitId]);

    const handleExportPDF = async () => {
        if (!invoiceRef.current) return;
        setExporting(true);
        try {
            const element = invoiceRef.current;
            const canvas = await html2canvas(element, {
                scale: 2,
                useCORS: true,
                logging: false,
                backgroundColor: '#ffffff'
            });
            const imgData = canvas.toDataURL('image/png');
            const pdf = new jsPDF({
                orientation: 'portrait',
                unit: 'mm',
                format: 'a4'
            });

            const imgProps = pdf.getImageProperties(imgData);
            const pdfWidth = pdf.internal.pageSize.getWidth();
            const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;

            pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
            pdf.save(`Invoice-Visit-${visitId}-${visit?.patient_name?.replace(/\s+/g, '-')}.pdf`);
        } catch (err) {
            console.error('PDF Export Error:', err);
            setError('Cloud PDF generation encountered a technical fault.');
        } finally {
            setExporting(false);
        }
    };


    if (loading) return <div className="h-screen flex items-center justify-center text-indigo-600"><Loader2 className="w-12 h-12 animate-spin" /></div>;
    if (error) return <div className="p-10 text-center text-red-500 font-bold">{error}</div>;

    const invoiceDate = new Date(bill.created_at).toLocaleDateString('en-US', {
        year: 'numeric', month: 'long', day: 'numeric',
        hour: '2-digit', minute: '2-digit'
    });

    return (
        <div className="max-w-4xl mx-auto p-4 md:p-10 space-y-8 animate-in fade-in duration-700">
            <header className="flex items-center justify-between">
                <Link to={`/visit/${visitId}`} className="p-3 bg-white border border-gray-100 rounded-2xl hover:bg-gray-50 transition-colors shadow-sm">
                    <ArrowLeft className="w-6 h-6 text-gray-400" />
                </Link>
                <div className="flex gap-4">
                    <button onClick={() => window.print()} className="px-6 py-3 bg-gray-900 text-white rounded-2xl font-black flex items-center gap-2 hover:bg-black transition-all">
                        <Printer className="w-5 h-5" /> Print Invoice
                    </button>
                    <button 
                        onClick={handleExportPDF}
                        disabled={exporting}
                        className="px-6 py-3 bg-indigo-600 text-white rounded-2xl font-black flex items-center gap-2 hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-100 disabled:opacity-50 disabled:cursor-not-allowed group"
                    >
                        {exporting ? (
                            <Loader2 className="w-5 h-5 animate-spin" />
                        ) : (
                            <Download className="w-5 h-5 group-hover:translate-y-1 transition-transform" />
                        )}
                        {exporting ? 'Generating...' : 'Export PDF'}
                    </button>

                </div>
            </header>

            <div ref={invoiceRef} className="bg-white rounded-[3rem] border border-gray-100 shadow-2xl overflow-hidden print:border-none print:shadow-none">

                {/* Invoice Header */}
                <div className="bg-gray-900 p-10 md:p-14 text-white flex flex-col md:flex-row justify-between gap-10">
                    <div className="space-y-4">
                        <div className="flex items-center gap-3">
                            <div className="w-12 h-12 bg-indigo-600 rounded-xl flex items-center justify-center">
                                <Receipt className="w-7 h-7" />
                            </div>
                            <h1 className="text-3xl font-black tracking-tighter">OFFICIAL <span className="text-indigo-400">INVOICE</span></h1>
                        </div>
                        <div className="space-y-1">
                            <p className="text-gray-400 font-bold tracking-widest uppercase text-[10px]">Medical Service Provider</p>
                            <p className="text-xl font-extrabold">AI Clinic Digital Health</p>
                            <p className="text-sm text-gray-400 font-medium">123 Innovation Drive, Tech City, 90210</p>
                        </div>
                    </div>
                    <div className="md:text-right space-y-6">
                        <div className="space-y-1">
                            <p className="text-gray-400 font-bold tracking-widest uppercase text-[10px]">Reference Number</p>
                            <p className="text-2xl font-black text-indigo-400 tracking-tight">#INV-{bill.id.toString().padStart(6, '0')}</p>
                        </div>
                        <div className="space-y-1">
                            <p className="text-gray-400 font-bold tracking-widest uppercase text-[10px]">Date of Issue</p>
                            <p className="font-bold">{invoiceDate}</p>
                        </div>
                    </div>
                </div>

                {/* Patient / Visit Details */}
                <div className="p-10 md:p-14 border-b border-gray-50">
                    <div className="space-y-4">
                        <h3 className="text-gray-300 font-black uppercase text-xs tracking-widest flex items-center gap-2">
                           <User className="w-3 h-3" /> Bill To Patient
                        </h3>
                        <div className="p-6 bg-gray-50 rounded-[2rem] border border-gray-100 space-y-2 inline-block min-w-[300px]">
                            <p className="text-3xl font-black text-gray-900 leading-none">{visit.patient_name}</p>
                            <p className="font-bold text-gray-400">Patient ID: <span className="text-indigo-600">#{visit.patient_id}</span></p>
                        </div>
                    </div>
                </div>


                {/* Line Items */}
                <div className="p-10 md:p-14 space-y-10">
                    <table className="w-full">
                        <thead className="text-[10px] font-black uppercase tracking-widest text-gray-400 border-b border-gray-100">
                            <tr>
                                <th className="text-left py-4">Clinical Description</th>
                                <th className="text-right py-4 w-40">Classification</th>
                                <th className="text-right py-4 w-40">Amount</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                            {/* Consultation */}
                            <tr>
                                <td className="py-8 font-black text-gray-900">Physician Consultation Fee</td>
                                <td className="py-8 text-right font-bold text-gray-400 uppercase text-[10px]">Medical Care</td>
                                <td className="py-8 text-right font-black text-gray-900">${bill.consultation_fee.toFixed(2)}</td>
                            </tr>
                            {/* Drugs */}
                            {prescriptions.filter(p => p.price > 0).map((p, i) => (
                                <tr key={`p-${i}`}>
                                    <td className="py-6 font-bold text-gray-800">
                                        {p.drug_name} 
                                        <div className="flex items-center gap-2 mt-1">
                                            <span className="text-[10px] bg-gray-100 text-gray-500 px-2 py-0.5 rounded-md font-black uppercase tracking-widest">{p.strength}</span>
                                            <span className="text-[10px] text-gray-400 font-medium">({p.dosage})</span>
                                        </div>
                                    </td>
                                    <td className="py-6 text-right font-bold text-gray-400 uppercase text-[10px]">Pharmacy</td>
                                    <td className="py-6 text-right font-bold text-gray-800">${p.price?.toFixed(2)}</td>
                                </tr>
                            ))}

                            {/* Tests */}
                            {labTests.filter(t => t.price > 0).map((t, i) => (
                                <tr key={`t-${i}`}>
                                    <td className="py-6 font-bold text-gray-800">{t.test_name}</td>

                                    <td className="py-6 text-right font-bold text-gray-400 uppercase text-[10px]">Laboratory</td>
                                    <td className="py-6 text-right font-bold text-gray-800">${t.price.toFixed(2)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>

                    {/* Totals Section */}
                    <div className="flex flex-col md:flex-row justify-between gap-10 pt-10 border-t-2 border-dashed border-gray-100">
                        <div className="space-y-4 max-w-sm">
                            <p className="text-gray-400 text-sm font-medium leading-relaxed italic">
                                Thank you for choosing AI Clinic Digital Health. Please process payment within 14 days of issue.
                            </p>
                            <img src="https://api.qrserver.com/v1/create-qr-code/?size=80x80&data=pay-ai-clinic" alt="QR Pay" className="opacity-20 grayscale" />
                        </div>
                        <div className="w-full md:w-80 space-y-4">
                            <div className="flex justify-between items-center text-gray-500 font-bold">
                                <span>Subtotal</span>
                                <span>${bill.total_amount.toFixed(2)}</span>
                            </div>
                            {/* <div className="flex justify-between items-center text-gray-500 font-bold">
                                <span>Tax (0%)</span>
                                <span>$0.00</span>
                            </div> */}
                            <div className="flex justify-between items-center p-6 bg-emerald-50 rounded-3xl border border-emerald-100">
                                <span className="text-emerald-700 font-black text-xl uppercase tracking-tighter">Grand Total</span>
                                <span className="text-emerald-700 font-black text-3xl tracking-tighter">${bill.total_amount.toFixed(2)}</span>
                            </div>
                        </div>
                    </div>
                </div>

                <footer className="bg-gray-50 p-6 text-center text-[10px] font-black uppercase text-gray-400 tracking-[0.2em]">
                    Clinical Integrity • Patient Confidentiality Primary
                </footer>
            </div>
        </div>
    );
};

export default BillingPage;
