import React from 'react';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import ParseNotesPage from './pages/ParseNotesPage';
import VisitDetailsPage from './pages/VisitDetailsPage';
import VisitsListPage from './pages/VisitsListPage';
import RegisterPatientPage from './pages/RegisterPatientPage';
import MasterManagementPage from './pages/MasterManagementPage';
import BillingPage from './pages/BillingPage';




import { Activity, Beaker, FileText, Home, Search, Stethoscope, UserPlus, Database, Receipt } from 'lucide-react';





const App = () => {
    return (
        <Router>
            <div className="min-h-screen bg-gray-50/50 flex flex-col font-sans text-gray-900 selection:bg-indigo-100 selection:text-indigo-900">
                {/* Modern Navigation */}
                <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-gray-100 shadow-sm">
                    <div className="max-w-7xl mx-auto px-4 md:px-8 h-16 flex items-center justify-between">
                        <Link to="/" className="flex items-center gap-2 group cursor-pointer">
                            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center transform group-hover:rotate-12 transition-transform shadow-lg shadow-indigo-200">
                                <Stethoscope className="w-6 h-6 text-white" />
                            </div>
                            <span className="font-extrabold text-xl tracking-tight text-gray-900">AI Clinic <span className="text-indigo-600">System</span></span>
                        </Link>


                        <div className="hidden md:flex items-center gap-8 font-bold text-sm text-gray-400">
                            <Link to="/" className="hover:text-indigo-600 flex items-center gap-2 transition-all group">
                                <Home className="w-4 h-4 group-hover:scale-110 transition-transform" />
                                Home
                            </Link>
                            <Link to="/visits" className="hover:text-indigo-600 flex items-center gap-2 transition-all group">
                                <Search className="w-4 h-4 group-hover:scale-110 transition-transform" />
                                Visit Explorer
                            </Link>

                            <Link to="/register" className="hover:text-indigo-600 flex items-center gap-2 transition-all group">
                                <UserPlus className="w-4 h-4 group-hover:scale-110 transition-transform" />
                                Add Patient
                            </Link>



                            <Link to="/parse" className="hover:text-indigo-600 flex items-center gap-2 transition-all group">
                                <FileText className="w-4 h-4 group-hover:scale-110 transition-transform" />
                                AI Assistant
                            </Link>
                            
                            <Link to="/master" className="hover:text-amber-600 flex items-center gap-2 transition-all group">
                                <Database className="w-4 h-4 group-hover:scale-110 transition-transform" />
                                Medical Library
                            </Link>

                            <button className="px-4 py-2 bg-indigo-50 text-indigo-700 rounded-full hover:bg-indigo-100 transition-all">
                                Doctor Portal
                            </button>

                        </div>

                        <div className="md:hidden">
                            <button className="p-2 bg-gray-100 rounded-lg">
                                <Search className="w-5 h-5" />
                            </button>
                        </div>
                    </div>
                </nav>

                {/* Content Area */}
                <main className="flex-1 overflow-x-hidden">
                    <Routes>
                        <Route path="/" element={<DashboardOverview />} />
                        <Route path="/visits" element={<VisitsListPage />} />
                        <Route path="/parse" element={<ParseNotesPage />} />
                        <Route path="/visit/:id" element={<VisitDetailsPage />} />
                        <Route path="/register" element={<RegisterPatientPage />} />
                        <Route path="/master" element={<MasterManagementPage />} />
                        <Route path="/billing/:visitId" element={<BillingPage />} />
                    </Routes>




                </main>

                {/* Footer */}
                <footer className="py-8 border-t border-gray-100 bg-white text-center text-gray-400 font-bold text-sm tracking-widest uppercase">
                    &copy; 2026 AI Clinic Digital Services • Privacy Protected
                </footer>
            </div>
        </Router>
    );
};

// Simplified Dashboard for entry
const DashboardOverview = () => {
    return (
        <div className="max-w-6xl mx-auto p-4 md:p-8 space-y-12 py-20 pb-40">
            <div className="text-center space-y-4 max-w-2xl mx-auto">
                <h1 className="text-5xl font-extrabold text-gray-900 tracking-tight leading-tight">Modernizing Healthcare with <span className="text-indigo-600">Pure Intelligence.</span></h1>
                <p className="text-lg text-gray-400 font-medium leading-relaxed">Seamlessly parse clinical notes, manage prescriptions, and automate billing records through our AI-integrated platform.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <Link to="/parse" className="group p-8 bg-white border border-gray-100 rounded-3xl shadow-sm hover:shadow-xl hover:shadow-indigo-100 transition-all hover:-translate-y-2 border-b-4 border-b-indigo-500">
                    <div className="space-y-6">
                        <div className="w-16 h-16 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-600 group-hover:scale-110 transition-transform">
                            <FileText className="w-8 h-8" />
                        </div>
                        <div className="space-y-2">
                            <h3 className="text-2xl font-bold text-gray-900">AI Clinical Parsing</h3>
                            <p className="font-medium text-gray-400 leading-relaxed">Upload or type doctor's unstructured notes and let our AI extract structured data automatically.</p>
                        </div>
                    </div>
                </Link>

                <Link to="/visits" className="p-8 bg-white border border-gray-100 rounded-3xl shadow-sm hover:shadow-xl hover:shadow-emerald-100 transition-all hover:-translate-y-2 border-b-4 border-b-emerald-500">
                    <div className="space-y-6">
                        <div className="w-16 h-16 bg-emerald-50 rounded-2xl flex items-center justify-center text-emerald-600 group-hover:scale-110 transition-transform">
                            <Search className="w-8 h-8" />
                        </div>
                        <div className="space-y-2">
                            <h3 className="text-2xl font-bold text-gray-900">Visit Explorer</h3>
                            <p className="font-medium text-gray-400 leading-relaxed">Search through patient records and visit history with clinical grade depth and detail.</p>
                        </div>
                    </div>
                </Link>

                <Link to="/master" className="p-8 bg-white border border-gray-100 rounded-3xl shadow-sm hover:shadow-xl hover:shadow-amber-100 transition-all hover:-translate-y-2 border-b-4 border-b-amber-500">
                    <div className="space-y-6">
                        <div className="w-16 h-16 bg-amber-50 rounded-2xl flex items-center justify-center text-amber-600 group-hover:scale-110 transition-transform">
                            <Database className="w-8 h-8" />
                        </div>
                        <div className="space-y-2">
                            <h3 className="text-2xl font-bold text-gray-900">Medical Library</h3>
                            <p className="font-medium text-gray-400 leading-relaxed">Manage medication pricing and laboratory test catalogs for clinical accuracy.</p>
                        </div>
                    </div>
                </Link>

                <Link to="/register" className="p-8 bg-white border border-gray-100 rounded-3xl shadow-sm hover:shadow-xl hover:shadow-emerald-100 transition-all hover:-translate-y-2 border-b-4 border-b-emerald-500">
                    <div className="space-y-6">
                        <div className="w-16 h-16 bg-emerald-50 rounded-2xl flex items-center justify-center text-emerald-600 group-hover:scale-110 transition-transform">
                            <UserPlus className="w-8 h-8" />
                        </div>
                        <div className="space-y-2">
                            <h3 className="text-2xl font-bold text-gray-900">New Patient Intake</h3>
                            <p className="font-medium text-gray-400 leading-relaxed">Register new patients into the digital clinical registry system with demographics.</p>
                        </div>
                    </div>
                </Link>



            </div>
        </div>
    );
};

export default App;
