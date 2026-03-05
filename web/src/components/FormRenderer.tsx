import { useState } from 'react';
import type { FormField, Worker } from '../types';

interface Props {
  fields: FormField[];
  worker: Worker | null;
  onChange: (data: Record<string, unknown>) => void;
  data: Record<string, unknown>;
  readOnly?: boolean;
}

export default function FormRenderer({ fields, worker, onChange, data, readOnly = false }: Props) {
  const sorted = [...fields].sort((a, b) => a.order - b.order);

  const set = (name: string, value: unknown) => {
    onChange({ ...data, [name]: value });
  };

  return (
    <div className="space-y-6">
      {sorted.map((field) => (
        <FieldRenderer
          key={field.id}
          field={field}
          worker={worker}
          value={data[field.name]}
          onChange={(v) => set(field.name, v)}
          readOnly={readOnly}
        />
      ))}
    </div>
  );
}

function FieldRenderer({
  field,
  worker,
  value,
  onChange,
  readOnly,
}: {
  field: FormField;
  worker: Worker | null;
  value: unknown;
  onChange: (v: unknown) => void;
  readOnly: boolean;
}) {
  const [fileName, setFileName] = useState<string>('');

  if (field.type === 'banner') {
    return (
      <div className="rounded-lg bg-blue-50 border border-blue-200 p-4 text-sm text-blue-800">
        {field.description ?? field.label}
      </div>
    );
  }

  const currentWorkerValue = worker && field.worker_field
    ? (worker as unknown as Record<string, unknown>)[field.worker_field]
    : null;

  const labelEl = (
    <label className="label">
      {field.label}
      {field.required && !readOnly && <span className="text-red-500 ml-0.5">*</span>}
    </label>
  );

  if (field.type === 'field_change') {
    return (
      <div>
        {labelEl}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <p className="text-xs text-gray-500 mb-1">Current</p>
            <div className="input bg-gray-50 text-gray-500 cursor-not-allowed">
              {currentWorkerValue !== null && currentWorkerValue !== undefined
                ? field.worker_field === 'salary'
                  ? `$${Number(currentWorkerValue).toLocaleString()}`
                  : String(currentWorkerValue)
                : '—'}
            </div>
          </div>
          <div>
            <p className="text-xs text-gray-500 mb-1">Proposed</p>
            {readOnly ? (
              <div className="input bg-gray-50 text-gray-700">{String(value ?? '—')}</div>
            ) : (
              <input
                type={field.worker_field === 'salary' ? 'number' : 'text'}
                className="input"
                placeholder={field.placeholder}
                value={String(value ?? '')}
                onChange={(e) => onChange(e.target.value)}
              />
            )}
          </div>
        </div>
      </div>
    );
  }

  if (field.type === 'textarea') {
    return (
      <div>
        {labelEl}
        {readOnly ? (
          <div className="input bg-gray-50 min-h-[80px] whitespace-pre-wrap text-gray-700">{String(value ?? '—')}</div>
        ) : (
          <textarea
            className="input min-h-[100px] resize-y"
            placeholder={field.placeholder}
            value={String(value ?? '')}
            onChange={(e) => onChange(e.target.value)}
          />
        )}
      </div>
    );
  }

  if (field.type === 'dropdown') {
    return (
      <div>
        {labelEl}
        {readOnly ? (
          <div className="input bg-gray-50 text-gray-700">{String(value ?? '—')}</div>
        ) : (
          <select
            className="input"
            value={String(value ?? '')}
            onChange={(e) => onChange(e.target.value)}
          >
            <option value="">Select an option…</option>
            {field.options?.map((opt) => (
              <option key={opt} value={opt}>{opt}</option>
            ))}
          </select>
        )}
      </div>
    );
  }

  if (field.type === 'multi_select') {
    const selected = Array.isArray(value) ? (value as string[]) : [];
    const toggle = (opt: string) => {
      const next = selected.includes(opt)
        ? selected.filter((s) => s !== opt)
        : [...selected, opt];
      onChange(next);
    };
    return (
      <div>
        {labelEl}
        <div className="flex flex-wrap gap-2">
          {field.options?.map((opt) => (
            <button
              key={opt}
              type="button"
              disabled={readOnly}
              onClick={() => toggle(opt)}
              className={`px-3 py-1.5 rounded-full border text-sm font-medium transition-colors ${
                selected.includes(opt)
                  ? 'bg-deel-blue text-white border-deel-blue'
                  : 'bg-white text-gray-600 border-gray-300 hover:border-deel-blue'
              }`}
            >
              {opt}
            </button>
          ))}
        </div>
        {readOnly && selected.length === 0 && <p className="text-sm text-gray-400">—</p>}
      </div>
    );
  }

  if (field.type === 'file_upload') {
    return (
      <div>
        {labelEl}
        {readOnly ? (
          <div className="input bg-gray-50 text-gray-700">
            {value ? String(value) : 'No file uploaded'}
          </div>
        ) : (
          <div className="flex items-center gap-3">
            <label className="btn-secondary cursor-pointer">
              Choose file
              <input
                type="file"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    setFileName(file.name);
                    onChange(file.name); // MVP: store filename only
                  }
                }}
              />
            </label>
            <span className="text-sm text-gray-500">{fileName || 'No file chosen'}</span>
          </div>
        )}
      </div>
    );
  }

  // text, number, date
  return (
    <div>
      {labelEl}
      {readOnly ? (
        <div className="input bg-gray-50 text-gray-700">{String(value ?? '—')}</div>
      ) : (
        <input
          type={field.type}
          className="input"
          placeholder={field.placeholder}
          value={String(value ?? '')}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </div>
  );
}
