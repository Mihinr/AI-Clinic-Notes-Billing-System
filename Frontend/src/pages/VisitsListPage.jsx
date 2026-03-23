import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getAllVisits } from '../services/api';
import { Calendar, ChevronRight, Clock, DollarSign, Filter, Loader2, Search, User } from 'lucide-react';

const VisitsListPage = () => {
    const [visits, setVisits] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');

    useEffect(() => {
        const fetchVisits = async () => {
            try {
                const response = await getAllVisits();
                setVisits(response.data);
            } catch (err) {
                setError('Failed to load visit history');
            } finally {
                setLoading(false);
            }
        };
        fetchVisits();
    }, []);

    const filteredVisits = (visits || []).filter(v => 
        v.id.toString().includes(searchTerm) || 
        v.patient_id.toString().includes(searchTerm) ||
        (v.patient_name && v.patient_name.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (v.symptoms && v.symptoms.toLowerCase().includes(searchTerm.toLowerCase()))
    );


    if (loading) {
        return (
            <div className="flex h-[60vh] items-center justify-center flex-col gap-4 text-indigo-600 animate-pulse">
                <Loader2 className="w-12 h-12 animate-spin" />
                <p className="font-bold text-lg">Loading Clinical Records...</p>
            </div>
        );
    }

    return (
        <div className="max-w-6xl mx-auto p-4 md:p-8 space-y-8 animate-in fade-in duration-700">
            {/* Header & Search */}
            <header className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-4">
                <div className="space-y-2">
                    <h1 className="text-4xl font-extrabold text-gray-900 tracking-tight">Visit History</h1>
                    <p className="text-gray-400 font-medium tracking-wide flex items-center gap-2">
                        <Clock className="w-4 h-4" />
                        Explore clinical records chronologically
                    </p>
                </div>
                
                <div className="w-full md:w-96 flex items-center gap-2">
                    <div className="relative flex-1 group">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 group-focus-within:text-indigo-500 transition-colors" />
                        <input
                            type="text"
                            placeholder="Search by Visit ID, Patient ID or Symptoms..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-12 pr-4 py-3 bg-white border border-gray-100 rounded-2xl shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all font-medium"
                        />
                    </div>
                    <button className="p-3 bg-gray-100 text-gray-400 rounded-2xl hover:bg-white hover:text-indigo-600 transition-all border border-transparent hover:border-indigo-100">
                        <Filter className="w-6 h-6" />
                    </button>
                </div>
            </header>

            {/* Visits Grid/List */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredVisits.length > 0 ? filteredVisits.map((visit) => (
                    <Link 
                        to={`/visit/${visit.id}`} 
                        key={visit.id}
                        className="group bg-white p-6 rounded-3xl border border-gray-100 shadow-sm hover:shadow-xl hover:shadow-indigo-100 transition-all hover:-translate-y-1 relative overflow-hidden"
                    >
                        <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-50/50 rounded-bl-full -mr-16 -mt-16 group-hover:scale-110 transition-transform duration-500" />
                        
                        <div className="space-y-4 relative z-10">
                            <div className="flex items-start justify-between">
                                <span className="px-3 py-1 bg-indigo-50 text-indigo-700 text-xs font-bold rounded-full border border-indigo-100">
                                    Visit #{visit.id}
                                </span>
                                <div className="text-emerald-600 font-black flex items-center gap-1">
                                    <DollarSign className="w-4 h-4" />
                                    {visit.consultation_fee?.toFixed(2)}
                                </div>
                            </div>

                            <div className="space-y-3">
                                <div className="flex items-center gap-3 text-gray-800 font-extrabold text-lg">
                                    <User className="w-5 h-5 text-gray-400" />
                                    {visit.patient_name}
                                </div>

                                <div className="flex items-center gap-3 text-gray-400 font-bold text-sm tracking-wide">
                                    <Calendar className="w-5 h-5" />
                                    {new Date(visit.visit_date).toLocaleDateString()}
                                </div>
                                <div className="pt-2">
                                    <p className="text-gray-500 text-sm font-medium line-clamp-2 italic leading-relaxed">
                                        "{visit.symptoms || "No clinical data recorded yet..."}"
                                    </p>
                                </div>
                            </div>

                            <div className="pt-4 flex items-center justify-between text-indigo-600 font-bold text-sm group-hover:translate-x-1 transition-transform">
                                Full Visit Profile
                                <ChevronRight className="w-5 h-5" />
                            </div>
                        </div>
                    </Link>
                )) : (
                    <div className="col-span-full py-20 text-center space-y-4 opacity-50">
                        <Search className="w-16 h-16 mx-auto text-gray-300" />
                        <p className="text-xl font-bold">No clinical records match your search.</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default VisitsListPage;
