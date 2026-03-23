import React, { useState } from 'react';
import { createPatient } from '../services/api';
import { UserPlus, User, Phone, Calendar, ArrowRight, CheckCircle, Loader2, Link as LinkIcon } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const RegisterPatientPage = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    age: '',
    gender: 'Male',
    phone: '',
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const payload = {
        ...formData,
        age: parseInt(formData.age),
      };
      await createPatient(payload);
      setSuccess(true);
      setTimeout(() => navigate('/parse'), 2000);
    } catch (err) {
      setError(err.response?.data?.error || 'Registration failed. Check connectivity.');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center p-4">
        <div className="bg-white p-10 rounded-[3rem] shadow-2xl border border-emerald-100 text-center space-y-6 animate-in zoom-in duration-500 max-w-lg w-full">
           <div className="w-24 h-24 bg-emerald-50 rounded-full flex items-center justify-center mx-auto text-emerald-600">
             <CheckCircle className="w-12 h-12" />
           </div>
           <h2 className="text-3xl font-black text-gray-900 leading-tight">Registration Complete</h2>
           <p className="text-gray-500 font-medium">Patient profile was successfully synchronized with clinical records. Redirecting to analysis engine...</p>
           <div className="pt-4 flex justify-center">
              <Loader2 className="w-8 h-8 text-emerald-600 animate-spin" />
           </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-4 md:p-12 space-y-12 animate-in fade-in duration-1000">
      <header className="space-y-4">
        <div className="flex items-center gap-4">
            <div className="p-4 bg-indigo-600 rounded-3xl shadow-xl shadow-indigo-100">
                <UserPlus className="w-8 h-8 text-white" />
            </div>
            <div>
                <h1 className="text-4xl font-extrabold text-gray-900 tracking-tight">New Patient Intake</h1>
                <p className="text-gray-400 font-bold tracking-widest uppercase text-xs">Registry Synchronization Module</p>
            </div>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-12">
        {/* Left Side: Form */}
        <div className="lg:col-span-3">
          <form onSubmit={handleSubmit} className="bg-white p-10 rounded-[2.5rem] border border-gray-100 shadow-2xl shadow-indigo-50/20 space-y-8 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-2 h-full bg-indigo-600" />
            
            <div className="space-y-6">
              {/* Name */}
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 pl-4">Full Legal Name</label>
                <div className="relative group">
                  <User className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-300 group-focus-within:text-indigo-500 transition-colors" />
                  <input
                    type="text"
                    name="name"
                    required
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="e.g. Alexander Pierce"
                    className="w-full pl-14 pr-6 py-4 bg-gray-50 border border-gray-100 rounded-2xl focus:outline-none focus:ring-4 focus:ring-indigo-100 font-bold text-gray-700 transition-all placeholder:text-gray-200"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Age */}
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 pl-4">Chronological Age</label>
                  <div className="relative group">
                    <Calendar className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-300 group-focus-within:text-indigo-500 transition-colors" />
                    <input
                      type="number"
                      name="age"
                      required
                      value={formData.age}
                      onChange={handleChange}
                      placeholder="Years"
                      className="w-full pl-14 pr-6 py-4 bg-gray-50 border border-gray-100 rounded-2xl focus:outline-none focus:ring-4 focus:ring-indigo-100 font-bold text-gray-700 transition-all placeholder:text-gray-200"
                    />
                  </div>
                </div>

                {/* Gender */}
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 pl-4">Biological Sex</label>
                  <select
                    name="gender"
                    value={formData.gender}
                    onChange={handleChange}
                    className="w-full px-6 py-4 bg-gray-50 border border-gray-100 rounded-2xl focus:outline-none focus:ring-4 focus:ring-indigo-100 font-bold text-gray-700 transition-all cursor-pointer appearance-none"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              {/* Phone */}
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-gray-400 pl-4">Contact Protocol (Phone)</label>
                <div className="relative group">
                  <Phone className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-300 group-focus-within:text-indigo-500 transition-colors" />
                  <input
                    type="tel"
                    name="phone"
                    required
                    value={formData.phone}
                    onChange={handleChange}
                    placeholder="+94 XX XXX XXXX"
                    className="w-full pl-14 pr-6 py-4 bg-gray-50 border border-gray-100 rounded-2xl focus:outline-none focus:ring-4 focus:ring-indigo-100 font-bold text-gray-700 transition-all placeholder:text-gray-200"
                  />
                </div>
              </div>
            </div>

            {error && <div className="p-4 bg-red-50 text-red-600 text-sm font-bold rounded-xl border border-red-100 text-center">{error}</div>}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gray-900 hover:bg-black text-white py-5 rounded-2xl font-black text-lg flex items-center justify-center gap-4 transition-all shadow-xl shadow-gray-200 disabled:opacity-50"
            >
              {loading ? <Loader2 className="animate-spin" /> : <SaveIcon />}
              Authorize Registration
            </button>
          </form>
        </div>

        {/* Right Side: Info/Quick Actions */}
        <div className="lg:col-span-2 space-y-8">
           <div className="bg-indigo-600 p-8 rounded-[2.5rem] text-white shadow-2xl shadow-indigo-200 space-y-6 flex flex-col justify-center relative overflow-hidden group">
              <div className="absolute -bottom-10 -right-10 w-48 h-48 bg-white/10 rounded-full blur-3xl group-hover:scale-125 transition-transform duration-700" />
              <div className="w-14 h-14 bg-white/10 rounded-2xl flex items-center justify-center backdrop-blur-md">
                <LinkIcon className="w-8 h-8" />
              </div>
              <h3 className="text-2xl font-black">Clinical Workflow</h3>
              <p className="text-indigo-100 font-medium leading-relaxed">
                Registered patients are instantly available for AI-powered note analysis and historical record tracking.
              </p>
              <div className="pt-4">
                 <button onClick={() => navigate('/parse')} className="group flex items-center gap-3 font-black text-sm uppercase tracking-widest text-white hover:text-indigo-100 transition-colors">
                   Go directly to AI Lab <ArrowRight className="w-4 h-4 group-hover:translate-x-2 transition-transform" />
                 </button>
              </div>
           </div>

           <div className="bg-gray-50 p-8 rounded-[2rem] border border-gray-100 space-y-4">
              <h4 className="text-xs font-black uppercase tracking-widest text-gray-400">Security Note</h4>
              <p className="text-sm text-gray-500 font-medium">All clinical data is encrypted and stored in compliance with standard healthcare data protocols.</p>
           </div>
        </div>
      </div>
    </div>
  );
};

const SaveIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-check-circle-2"><path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z"/><path d="m9 12 2 2 4-4"/></svg>
)

export default RegisterPatientPage;
