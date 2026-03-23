import React, { useEffect, useState } from 'react';
import { getMasterDrugs, createMasterDrug, createMasterVariant, getMasterTests, createMasterTest } from '../services/api';
import { Pill, Activity, Plus, Save, Edit2, Check, X, Loader2, DollarSign, Database, Hash, ChevronDown, ChevronUp } from 'lucide-react';

const MasterManagementPage = () => {
    const [activeTab, setActiveTab] = useState('drugs');
    const [drugs, setDrugs] = useState([]);
    const [tests, setTests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // New Entry States
    const [showNewDrugForm, setShowNewDrugForm] = useState(false);
    const [newDrugName, setNewDrugName] = useState('');
    
    const [showNewTestForm, setShowNewTestForm] = useState(false);
    const [newTest, setNewTest] = useState({ name: '', price: '' });

    // Variant State
    const [addingVariantTo, setAddingVariantTo] = useState(null); // drug ID
    const [newVariant, setNewVariant] = useState({ strength: '', price: '' });

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        setLoading(true);
        try {
            const [drugsRes, testsRes] = await Promise.all([getMasterDrugs(), getMasterTests()]);
            setDrugs(drugsRes.data || []);
            setTests(testsRes.data || []);
        } catch (err) {
            setError('Failed to sync catalog data.');
        } finally {
            setLoading(false);
        }
    };

    const handleCreateDrug = async () => {
        if (!newDrugName) return;
        try {
            await createMasterDrug({ drug_name: newDrugName });
            setNewDrugName('');
            setShowNewDrugForm(false);
            fetchData();
        } catch (err) {
            setError('Medication registration failed.');
        }
    };

    const handleAddVariant = async (drugId) => {
        if (!newVariant.strength || !newVariant.price) return;
        try {
            await createMasterVariant({
                drug_id: drugId,
                strength: newVariant.strength,
                unit_price: parseFloat(newVariant.price)
            });
            setAddingVariantTo(null);
            setNewVariant({ strength: '', price: '' });
            fetchData();
        } catch (err) {
            setError('Failed to add variant.');
        }
    };

    const handleCreateTest = async () => {
        if (!newTest.name || !newTest.price) return;
        try {
            await createMasterTest({ test_name: newTest.name, price: parseFloat(newTest.price) });
            setNewTest({ name: '', price: '' });
            setShowNewTestForm(false);
            fetchData();
        } catch (err) {
            setError('Lab test registration failed.');
        }
    };

    if (loading) return <div className="h-screen flex items-center justify-center text-indigo-600"><Loader2 className="w-12 h-12 animate-spin" /></div>;

    return (
        <div className="max-w-6xl mx-auto p-4 md:p-10 space-y-10 animate-in fade-in duration-700">
            {/* Simple Header */}
            <header className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="flex items-center gap-4">
                    <div className="p-3 bg-indigo-600 rounded-2xl shadow-lg ring-4 ring-indigo-50">
                        <Database className="w-8 h-8 text-white" />
                    </div>
                    <div>
                        <h1 className="text-4xl font-extrabold text-gray-900 tracking-tight leading-none">Clinical Catalog</h1>
                        <p className="text-gray-400 font-bold tracking-widest uppercase text-xs mt-2 italic">Master Library Management</p>
                    </div>
                </div>
                
                <button 
                  onClick={() => activeTab === 'drugs' ? setShowNewDrugForm(true) : setShowNewTestForm(true)}
                  className="px-6 py-3 bg-gray-900 text-white rounded-2xl font-black flex items-center gap-2 hover:bg-black transition-all shadow-xl shadow-gray-200"
                >
                    <Plus className="w-5 h-5" />
                    {activeTab === 'drugs' ? 'Add Medication' : 'Add Lab Test'}
                </button>
            </header>

            {/* Tabs */}
            <div className="flex bg-gray-100/50 p-2 rounded-3xl w-fit border border-gray-100">
                <button 
                   onClick={() => setActiveTab('drugs')}
                   className={`px-8 py-3 rounded-2xl font-black text-sm transition-all flex items-center gap-3 ${activeTab === 'drugs' ? 'bg-white text-indigo-600 shadow-xl shadow-indigo-100 border border-indigo-50' : 'text-gray-400 hover:text-gray-600'}`}
                >
                    <Pill className="w-4 h-4" /> Pharmaceuticals
                </button>
                <button 
                   onClick={() => setActiveTab('tests')}
                   className={`px-8 py-3 rounded-2xl font-black text-sm transition-all flex items-center gap-3 ${activeTab === 'tests' ? 'bg-white text-emerald-600 shadow-xl shadow-emerald-100 border border-emerald-50' : 'text-gray-400 hover:text-gray-600'}`}
                >
                    <Activity className="w-4 h-4" /> Laboratory Tests
                </button>
            </div>

            {error && <div className="p-4 bg-red-50 text-red-600 font-bold rounded-2xl border border-red-100">{error}</div>}

            {/* Add Medication Dialog */}
            {showNewDrugForm && (
                <div className="bg-white p-8 rounded-[2.5rem] border-2 border-indigo-100 shadow-2xl space-y-6 animate-in slide-in-from-top-4">
                    <h3 className="text-xl font-black text-gray-900">Register Base Medication</h3>
                    <div className="relative">
                        <input 
                            placeholder="Enter Generic Name (e.g. Paracetamol)" 
                            value={newDrugName}
                            onChange={(e) => setNewDrugName(e.target.value)}
                            className="w-full px-6 py-4 bg-gray-50 border border-gray-100 rounded-2xl font-bold focus:ring-4 focus:ring-indigo-50 outline-none"
                        />
                    </div>
                    <div className="flex gap-4">
                        <button onClick={handleCreateDrug} className="px-8 py-3 bg-indigo-600 text-white rounded-2xl font-black hover:bg-indigo-700 transition-all flex items-center gap-2">
                            <Check /> Confirm Entry
                        </button>
                        <button onClick={() => setShowNewDrugForm(false)} className="px-8 py-3 bg-gray-100 text-gray-500 rounded-2xl font-black transform active:scale-95 transition-all">Discard</button>
                    </div>
                </div>
            )}

            {/* Add Test Dialog */}
            {showNewTestForm && (
                <div className="bg-white p-8 rounded-[2.5rem] border-2 border-emerald-100 shadow-2xl space-y-6 animate-in slide-in-from-top-4">
                    <h3 className="text-xl font-black text-gray-900">Define Laboratory Analysis</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <input 
                            placeholder="Test Name (e.g. Full Blood Count)" 
                            value={newTest.name}
                            onChange={(e) => setNewTest({...newTest, name: e.target.value})}
                            className="px-6 py-4 bg-gray-50 border border-gray-100 rounded-2xl font-bold focus:ring-4 focus:ring-emerald-50 outline-none"
                        />
                        <div className="relative">
                            <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                            <input 
                                type="number"
                                placeholder="Base Price (USD)" 
                                value={newTest.price}
                                onChange={(e) => setNewTest({...newTest, price: e.target.value})}
                                className="w-full pl-10 pr-6 py-4 bg-gray-50 border border-gray-100 rounded-2xl font-bold focus:ring-4 focus:ring-emerald-50 outline-none"
                            />
                        </div>
                    </div>
                    <div className="flex gap-4">
                        <button onClick={handleCreateTest} className="px-8 py-3 bg-emerald-600 text-white rounded-2xl font-black hover:bg-emerald-700 transition-all flex items-center gap-2">
                            <Check /> Save Parameters
                        </button>
                        <button onClick={() => setShowNewTestForm(false)} className="px-8 py-3 bg-gray-100 text-gray-500 rounded-2xl font-black transform active:scale-95 transition-all">Discard</button>
                    </div>
                </div>
            )}

            {/* Clean Structured Table */}
            <div className="bg-white rounded-[2.5rem] border border-gray-100 shadow-sm overflow-hidden ring-1 ring-black/5">
                <table className="w-full">
                    <thead className="bg-gray-50/50 text-gray-400 text-[10px] font-black uppercase tracking-widest border-b border-gray-100">
                        <tr>
                            <th className="px-8 py-6 text-left">Clinical Asset Name</th>
                            <th className="px-8 py-6 text-left">Commercial Variants & Pricing</th>
                            <th className="px-8 py-6 text-right w-40">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                        {activeTab === 'drugs' ? drugs.map(drug => (
                            <React.Fragment key={drug.id}>
                                <tr className="hover:bg-gray-50/50 transition-all group">
                                    <td className="px-8 py-6">
                                        <div className="flex flex-col">
                                            <span className="font-extrabold text-gray-900 text-lg">{drug.drug_name}</span>
                                            <span className="text-[10px] text-gray-400 font-bold uppercase tracking-tighter">SKU-{drug.id.toString().padStart(5, '0')}</span>
                                        </div>
                                    </td>
                                    <td className="px-8 py-6">
                                        <div className="space-y-2">
                                            {drug.variants?.map(v => (
                                                <div key={v.id} className="inline-flex items-center gap-3 bg-gray-50 border border-gray-100 px-3 py-1.5 rounded-xl mr-3 mb-2">
                                                    <span className="text-[10px] font-black text-indigo-600 bg-white px-1.5 py-0.5 rounded border border-indigo-50 shadow-sm">{v.strength}</span>
                                                    <span className="font-black text-slate-700 text-xs">${v.unit_price?.toFixed(2)}</span>
                                                </div>
                                            ))}
                                            {(!drug.variants || drug.variants.length === 0) && (
                                                <span className="text-gray-300 italic text-xs tracking-tight">No variants defined in master library.</span>
                                            )}
                                        </div>
                                    </td>
                                    <td className="px-8 py-6 text-right">
                                        <button 
                                          onClick={() => setAddingVariantTo(addingVariantTo === drug.id ? null : drug.id)}
                                          className={`px-4 py-2 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all transition-all ${addingVariantTo === drug.id ? 'bg-red-50 text-red-500 hover:bg-red-100' : 'bg-indigo-50 text-indigo-600 hover:bg-indigo-100'}`}
                                        >
                                            {addingVariantTo === drug.id ? 'Cancel' : 'Add Strength'}
                                        </button>
                                    </td>
                                </tr>
                                {addingVariantTo === drug.id && (
                                    <tr className="bg-indigo-50/30">
                                        <td colSpan="3" className="px-8 py-6 animate-in slide-in-from-top-2">
                                            <div className="flex items-center gap-4 max-w-2xl">
                                                <div className="flex-1 flex gap-3">
                                                    <div className="relative flex-1">
                                                        <Hash className="absolute left-3 top-1/2 -translate-y-1/2 w-3 h-3 text-indigo-300" />
                                                        <input 
                                                            className="w-full pl-8 pr-4 py-3 bg-white border border-indigo-100 rounded-xl font-bold text-xs outline-none shadow-sm focus:ring-4 focus:ring-indigo-100/50"
                                                            placeholder="Strength (e.g. 500mg)"
                                                            value={newVariant.strength}
                                                            onChange={(e) => setNewVariant({...newVariant, strength: e.target.value})}
                                                        />
                                                    </div>
                                                    <div className="relative w-32">
                                                        <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-3 h-3 text-indigo-300" />
                                                        <input 
                                                            type="number"
                                                            className="w-full pl-8 pr-4 py-3 bg-white border border-indigo-100 rounded-xl font-bold text-xs outline-none shadow-sm focus:ring-4 focus:ring-indigo-100/50"
                                                            placeholder="Price"
                                                            value={newVariant.price}
                                                            onChange={(e) => setNewVariant({...newVariant, price: e.target.value})}
                                                        />
                                                    </div>
                                                </div>
                                                <button 
                                                   onClick={() => handleAddVariant(drug.id)}
                                                   className="px-6 py-3 bg-indigo-600 text-white rounded-xl font-black text-xs hover:bg-indigo-700 shadow-lg shadow-indigo-100 transition-all flex items-center gap-2"
                                                >
                                                    <Check className="w-4 h-4" /> Save Variant
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                )}
                            </React.Fragment>
                        )) : tests.map(test => (
                            <tr key={test.id} className="hover:bg-gray-50/50 transition-all group">
                                <td className="px-8 py-6">
                                    <div className="flex flex-col">
                                        <span className="font-extrabold text-gray-900 text-lg">{test.test_name}</span>
                                        <span className="text-[10px] text-gray-400 font-bold uppercase tracking-tighter">LAB-{test.id.toString().padStart(5, '0')}</span>
                                    </div>
                                </td>
                                <td className="px-8 py-6 font-mono">
                                    <span className="px-4 py-2 bg-emerald-50 text-emerald-700 rounded-xl font-black text-sm border border-emerald-100">
                                        ${test.price?.toFixed(2)}
                                    </span>
                                </td>
                                <td className="px-8 py-6 text-right">
                                    <button className="p-3 text-gray-300 hover:text-indigo-600 hover:bg-indigo-50 rounded-xl transition-all">
                                        <Edit2 className="w-4 h-4" />
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                {((activeTab === 'drugs' ? drugs : tests).length === 0) && (
                    <div className="p-20 text-center space-y-4">
                        <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto text-gray-200">
                            <Database className="w-8 h-8" />
                        </div>
                        <p className="text-gray-400 font-bold tracking-widest uppercase text-[10px]">No laboratory assets integrated in this catalog.</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default MasterManagementPage;
