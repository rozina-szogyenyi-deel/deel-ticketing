import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  getRequestTypes,
  getWorkers,
  getWorker,
  createRequest,
  updateRequest,
  submitRequest,
} from '../lib/api';
import type { RequestType, Worker } from '../types';
import FormRenderer from '../components/FormRenderer';

type Step = 'select_type' | 'select_worker' | 'fill_form' | 'preview';

export default function NewRequest() {
  const navigate = useNavigate();

  const [step, setStep] = useState<Step>('select_type');
  const [requestTypes, setRequestTypes] = useState<RequestType[]>([]);
  const [workers, setWorkers]           = useState<Worker[]>([]);
  const [workerSearch, setWorkerSearch] = useState('');

  const [selectedType, setSelectedType]   = useState<RequestType | null>(null);
  const [selectedWorker, setWorker]       = useState<Worker | null>(null);
  const [formData, setFormData]           = useState<Record<string, unknown>>({});
  const [draftId, setDraftId]             = useState<string | null>(null);
  const [submitting, setSubmitting]       = useState(false);
  const [error, setError]                 = useState('');

  useEffect(() => {
    getRequestTypes().then(setRequestTypes);
  }, []);

  useEffect(() => {
    const delay = setTimeout(() => {
      getWorkers(workerSearch || undefined).then(setWorkers);
    }, 200);
    return () => clearTimeout(delay);
  }, [workerSearch]);

  // ── Step handlers ──────────────────────────────────────────────────────────

  const pickType = async (rt: RequestType) => {
    // Fetch full type with embedded form_template
    const full = await import('../lib/api').then((m) => m.getRequestType(rt.id));
    setSelectedType(full);
    setStep('select_worker');
  };

  const pickWorker = async (w: Worker) => {
    const full = await getWorker(w.id);
    setWorker(full);
    setStep('fill_form');
  };

  const saveDraftAndPreview = async () => {
    if (!selectedType || !selectedWorker) return;
    setError('');
    try {
      if (!draftId) {
        const draft = await createRequest({
          request_type_id: selectedType.id,
          worker_id: selectedWorker.id,
          form_data: formData,
        });
        setDraftId(draft.id);
      } else {
        await updateRequest(draftId, formData);
      }
      setStep('preview');
    } catch {
      setError('Failed to save draft. Please try again.');
    }
  };

  const handleSubmit = async () => {
    if (!draftId) return;
    setSubmitting(true);
    setError('');
    try {
      const submitted = await submitRequest(draftId);
      navigate(`/requests/${submitted.id}`, { state: { justSubmitted: true } });
    } catch {
      setError('Failed to submit. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  // Validate required fields
  const fields = selectedType?.form_template?.fields ?? [];
  const missing = fields.filter(
    (f) => f.required && f.type !== 'banner' && !formData[f.name]
  );
  const isFormValid = missing.length === 0;

  // ── Render steps ──────────────────────────────────────────────────────────

  return (
    <div className="max-w-2xl mx-auto">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-gray-400 mb-6">
        <button onClick={() => navigate('/requests')} className="hover:text-gray-600">Requests</button>
        <span>/</span>
        <span className="text-gray-700 font-medium">New Request</span>
      </div>

      {/* Step indicator */}
      <StepIndicator current={step} />

      {error && (
        <div className="mb-4 rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* ── Step 1: Select type ── */}
      {step === 'select_type' && (
        <div>
          <h1 className="page-title mb-4">What type of request?</h1>
          <div className="space-y-3">
            {requestTypes.map((rt) => (
              <button
                key={rt.id}
                onClick={() => pickType(rt)}
                className="w-full card p-4 text-left hover:border-deel-blue hover:shadow-md transition-all"
              >
                <p className="font-semibold text-gray-900">{rt.name}</p>
                {rt.description && (
                  <p className="text-sm text-gray-500 mt-0.5">{rt.description}</p>
                )}
                <p className="text-xs text-gray-400 mt-2">
                  Policy: {rt.policy_name ?? 'N/A'}
                </p>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ── Step 2: Select worker ── */}
      {step === 'select_worker' && (
        <div>
          <div className="flex items-center gap-3 mb-4">
            <button onClick={() => setStep('select_type')} className="btn-secondary text-xs">← Back</button>
            <h1 className="page-title">Which employee?</h1>
          </div>
          <input
            type="search"
            className="input mb-4"
            placeholder="Search by name or email…"
            value={workerSearch}
            onChange={(e) => setWorkerSearch(e.target.value)}
          />
          <div className="space-y-2">
            {workers.map((w) => (
              <button
                key={w.id}
                onClick={() => pickWorker(w)}
                className="w-full card p-3 text-left hover:border-deel-blue transition-all flex items-center gap-4"
              >
                <div className="w-9 h-9 rounded-full bg-gray-200 flex items-center justify-center text-sm font-bold text-gray-600">
                  {w.name.split(' ').map((n) => n[0]).join('')}
                </div>
                <div>
                  <p className="font-medium text-gray-900">{w.name}</p>
                  <p className="text-xs text-gray-500">{w.role} · {w.department}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ── Step 3: Fill form ── */}
      {step === 'fill_form' && selectedType && selectedWorker && (
        <div>
          <div className="flex items-center gap-3 mb-2">
            <button onClick={() => setStep('select_worker')} className="btn-secondary text-xs">← Back</button>
          </div>
          <h1 className="page-title mb-1">{selectedType.name}</h1>
          <p className="text-sm text-gray-500 mb-5">
            For: <span className="font-medium text-gray-700">{selectedWorker.name}</span>
            {' · '}{selectedWorker.role}{' · '}{selectedWorker.department}
          </p>

          <div className="card p-6">
            <FormRenderer
              fields={selectedType.form_template?.fields ?? []}
              worker={selectedWorker}
              data={formData}
              onChange={setFormData}
            />
          </div>

          <div className="mt-5 flex justify-end gap-3">
            {missing.length > 0 && (
              <p className="text-xs text-red-500 self-center">
                {missing.length} required field{missing.length > 1 ? 's' : ''} missing
              </p>
            )}
            <button
              className="btn-primary"
              disabled={!isFormValid}
              onClick={saveDraftAndPreview}
            >
              Preview & Review →
            </button>
          </div>
        </div>
      )}

      {/* ── Step 4: Preview ── */}
      {step === 'preview' && selectedType && selectedWorker && (
        <div>
          <div className="flex items-center gap-3 mb-4">
            <button onClick={() => setStep('fill_form')} className="btn-secondary text-xs">← Edit</button>
            <h1 className="page-title">Review & Submit</h1>
          </div>

          {/* Worker context */}
          <div className="card p-5 mb-4">
            <h3 className="text-sm font-semibold text-gray-700 mb-3">Employee</h3>
            <div className="grid grid-cols-3 gap-4 text-sm">
              <LabelValue label="Name"       value={selectedWorker.name} />
              <LabelValue label="Role"       value={selectedWorker.role} />
              <LabelValue label="Department" value={selectedWorker.department} />
              <LabelValue label="Salary"     value={`$${Number(selectedWorker.salary).toLocaleString()}`} />
              <LabelValue label="Start Date" value={new Date(selectedWorker.start_date).toLocaleDateString()} />
              {selectedWorker.tenure_years != null && (
                <LabelValue label="Tenure" value={`${selectedWorker.tenure_years} yrs`} />
              )}
            </div>
          </div>

          {/* Form preview */}
          <div className="card p-6 mb-5">
            <h3 className="text-sm font-semibold text-gray-700 mb-4">{selectedType.name}</h3>
            <FormRenderer
              fields={selectedType.form_template?.fields ?? []}
              worker={selectedWorker}
              data={formData}
              onChange={() => {}}
              readOnly
            />
          </div>

          <div className="flex justify-end gap-3">
            <button className="btn-secondary" onClick={() => setStep('fill_form')}>
              Edit
            </button>
            <button
              className="btn-primary"
              disabled={submitting}
              onClick={handleSubmit}
            >
              {submitting ? 'Submitting…' : 'Submit Request'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function StepIndicator({ current }: { current: Step }) {
  const steps: { id: Step; label: string }[] = [
    { id: 'select_type',   label: 'Request Type' },
    { id: 'select_worker', label: 'Employee' },
    { id: 'fill_form',     label: 'Fill Form' },
    { id: 'preview',       label: 'Review' },
  ];
  const idx = steps.findIndex((s) => s.id === current);
  return (
    <ol className="flex items-center gap-0 mb-8">
      {steps.map((s, i) => (
        <li key={s.id} className="flex items-center">
          <div className="flex items-center gap-2">
            <span
              className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center ${
                i < idx
                  ? 'bg-deel-blue text-white'
                  : i === idx
                  ? 'bg-deel-blue text-white ring-2 ring-blue-200'
                  : 'bg-gray-200 text-gray-500'
              }`}
            >
              {i < idx ? '✓' : i + 1}
            </span>
            <span className={`text-xs font-medium hidden sm:inline ${i === idx ? 'text-gray-900' : 'text-gray-400'}`}>
              {s.label}
            </span>
          </div>
          {i < steps.length - 1 && <div className="w-8 h-px bg-gray-300 mx-2" />}
        </li>
      ))}
    </ol>
  );
}

function LabelValue({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-gray-400">{label}</p>
      <p className="font-medium text-gray-800">{value}</p>
    </div>
  );
}
