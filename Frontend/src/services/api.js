import axios from 'axios';

const API_BASE_URL = 'http://localhost:8080';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const getVisit = (id) => api.get(`/visits/${id}`);
export const getAllVisits = () => api.get('/visits/');
export const createVisit = (patientId, consultationFee, symptoms) => api.post('/visits/', { patient_id: patientId, consultation_fee: consultationFee, symptoms });
export const getPatients = () => api.get('/patients/');
export const getPrescriptions = (visitId) => api.get(`/prescriptions/visit/${visitId}`);


export const getLabTests = (visitId) => api.get(`/lab-tests/visit/${visitId}`);
export const parseNotes = (text) => api.post('/parse-input', { text });
export const transcribeAudio = (formData) => api.post('/transcribe', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
export const getClinicalSuggestions = (data) => api.post('/ai-suggestions', data);
export const saveAnalysis = (visitId, analysis) => api.post('/save-analysis', { visit_id: visitId, analysis });
export const getVisitBill = (visitId) => api.get(`/billing/visit/${visitId}`);
export const createPatient = (patient) => api.post('/patients/', patient);

// Master Library
export const autocompleteMaster = (query) => api.get('/master/autocomplete', { params: { q: query } });
export const getMasterDrugs = () => api.get('/master/drugs');
export const createMasterDrug = (drug) => api.post('/master/drugs', drug);
export const createMasterVariant = (variant) => api.post('/master/variants', variant);
export const updateMasterDrug = (id, drug) => api.put(`/master/drugs/${id}`, drug);

export const getMasterTests = () => api.get('/master/tests');
export const createMasterTest = (test) => api.post('/master/tests', test);
export const updateMasterTest = (id, test) => api.put(`/master/tests/${id}`, test);


