import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getFormTemplates, getFormTemplate, createFormTemplate, updateFormTemplate } from '../lib/api';
import type { FormField, FormTemplate, FieldType } from '../types';
import { v4 as uuidv4 } from 'uuid';

const FIELD_TYPES: { value: FieldType; label: string; desc: string }[] = [
  { value: 'banner',       label: 'Banner / Instructions', desc: 'Informational text, no input' },
  { value: 'field_change', label: 'Field Change',          desc: 'Shows current → proposed value' },
  { value: 'text',         label: 'Short Text',            desc: 'Single-line text input' },
  { value: 'textarea',     label: 'Long Text',             desc: 'Multi-line text area' },
  { value: 'number',       label: 'Number',                desc: 'Numeric input' },
  { value: 'date',         label: 'Date',                  desc: 'Date picker' },
  { value: 'dropdown',     label: 'Dropdown',              desc: 'Single selection from a list' },
  { value: 'multi_select', label: 'Multi-select',          desc: 'Multiple selections' },
  { value: 'file_upload',  label: 'File Upload',           desc: 'Attach documents' },
];

const WORKER_FIELDS = ['role', 'department', 'salary', 'start_date'];

export default function FormBuilder() {
  const { id }        = useParams<{ id?: string }>();
  const navigate      = useNavigate();

  const [templates, setTemplates]   = useState<FormTemplate[]>([]);
  const [name, setName]             = useState('');
  const [fields, setFields]         = useState<FormField[]>([]);
  const [saving, setSaving]         = useState(false);
  const [saved, setSaved]           = useState(false);
  const [editingField, setEditing]  = useState<string | null>(null);
  const [showAddMenu, setShowAdd]   = useState(false);

  useEffect(() => {
    getFormTemplates().then(setTemplates);
    if (id) {
      getFormTemplate(id).then((t) => {
        setName(t.name);
        setFields(t.fields);
      });
    }
  }, [id]);

  const addField = (type: FieldType) => {
    const newField: FormField = {
      id: uuidv4(),
      type,
      label: FIELD_TYPES.find((f) => f.value === type)?.label ?? type,
      name: `field_${Date.now()}`,
      required: type !== 'banner',
      order: fields.length + 1,
      options: type === 'dropdown' || type === 'multi_select' ? ['Option 1', 'Option 2'] : undefined,
      worker_field: type === 'field_change' ? 'role' : undefined,
      description: type === 'banner' ? 'Enter instructions here…' : undefined,
    };
    setFields([...fields, newField]);
    setEditing(newField.id);
    setShowAdd(false);
  };

  const updateField = (fieldId: string, patch: Partial<FormField>) => {
    setFields(fields.map((f) => (f.id === fieldId ? { ...f, ...patch } : f)));
  };

  const removeField = (fieldId: string) => {
    setFields(fields.filter((f) => f.id !== fieldId));
    if (editingField === fieldId) setEditing(null);
  };

  const moveField = (fieldId: string, dir: -1 | 1) => {
    const idx = fields.findIndex((f) => f.id === fieldId);
    if (idx < 0) return;
    const next = [...fields];
    const swap = idx + dir;
    if (swap < 0 || swap >= next.length) return;
    [next[idx], next[swap]] = [next[swap], next[idx]];
    setFields(next.map((f, i) => ({ ...f, order: i + 1 })));
  };

  const save = async (status?: 'draft' | 'published') => {
    if (!name.trim()) return;
    setSaving(true);
    try {
      const ordered = fields.map((f, i) => ({ ...f, order: i + 1 }));
      if (id) {
        await updateFormTemplate(id, { name, fields: ordered, status });
      } else {
        const created = await createFormTemplate({ name, fields: ordered });
        navigate(`/form-builder/${created.id}`, { replace: true });
      }
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
      getFormTemplates().then(setTemplates);
    } finally {
      setSaving(false);
    }
  };

  const editing = fields.find((f) => f.id === editingField);

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Form Builder</h1>
        <div className="flex gap-2">
          <button className="btn-secondary" onClick={() => save('draft')} disabled={saving}>
            Save Draft
          </button>
          <button className="btn-primary" onClick={() => save('published')} disabled={saving || !name.trim()}>
            {saving ? 'Saving…' : saved ? '✓ Saved' : 'Publish'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Template list */}
        <div className="lg:col-span-1">
          <div className="card p-4">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-semibold text-gray-700">Templates</p>
              <button
                className="text-xs text-deel-blue hover:underline"
                onClick={() => { setName(''); setFields([]); setEditing(null); navigate('/form-builder'); }}
              >
                + New
              </button>
            </div>
            <div className="space-y-1">
              {templates.map((t) => (
                <button
                  key={t.id}
                  onClick={() => navigate(`/form-builder/${t.id}`)}
                  className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                    id === t.id
                      ? 'bg-deel-blue text-white'
                      : 'hover:bg-gray-100 text-gray-700'
                  }`}
                >
                  <p className="font-medium truncate">{t.name}</p>
                  <p className={`text-xs mt-0.5 ${id === t.id ? 'text-blue-200' : 'text-gray-400'}`}>
                    v{t.version} · {t.status} · {t.fields.length} fields
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Editor */}
        <div className="lg:col-span-2 space-y-4">
          {/* Template name */}
          <div className="card p-4">
            <label className="label">Template Name</label>
            <input
              type="text"
              className="input"
              placeholder="e.g. Promotion Request"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          {/* Fields */}
          <div className="card p-4">
            <div className="flex items-center justify-between mb-4">
              <p className="text-sm font-semibold text-gray-700">
                Fields ({fields.length})
              </p>
              <div className="relative">
                <button
                  className="btn-secondary text-xs"
                  onClick={() => setShowAdd(!showAddMenu)}
                >
                  + Add Field
                </button>
                {showAddMenu && (
                  <div className="absolute right-0 top-full mt-1 w-56 card shadow-lg z-10 p-1">
                    {FIELD_TYPES.map((ft) => (
                      <button
                        key={ft.value}
                        onClick={() => addField(ft.value)}
                        className="w-full text-left px-3 py-2 rounded-lg hover:bg-gray-50 text-sm"
                      >
                        <p className="font-medium text-gray-800">{ft.label}</p>
                        <p className="text-xs text-gray-400">{ft.desc}</p>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {fields.length === 0 ? (
              <div className="text-center py-10 text-gray-400 text-sm border-2 border-dashed border-gray-200 rounded-lg">
                No fields yet. Click "Add Field" to start building your form.
              </div>
            ) : (
              <div className="space-y-2">
                {fields.map((f, i) => (
                  <FieldRow
                    key={f.id}
                    field={f}
                    isFirst={i === 0}
                    isLast={i === fields.length - 1}
                    isEditing={editingField === f.id}
                    onEdit={() => setEditing(editingField === f.id ? null : f.id)}
                    onRemove={() => removeField(f.id)}
                    onMove={(dir) => moveField(f.id, dir)}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Field editor panel */}
          {editing && (
            <div className="card p-5">
              <div className="flex items-center justify-between mb-4">
                <p className="text-sm font-semibold text-gray-700">
                  Edit: {editing.label}
                </p>
                <button className="text-xs text-gray-400 hover:text-gray-600" onClick={() => setEditing(null)}>
                  Close
                </button>
              </div>
              <FieldEditor
                field={editing}
                onChange={(patch) => updateField(editing.id, patch)}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function FieldRow({
  field,
  isFirst,
  isLast,
  isEditing,
  onEdit,
  onRemove,
  onMove,
}: {
  field: FormField;
  isFirst: boolean;
  isLast: boolean;
  isEditing: boolean;
  onEdit: () => void;
  onRemove: () => void;
  onMove: (dir: -1 | 1) => void;
}) {
  const typeLabel = FIELD_TYPES.find((t) => t.value === field.type)?.label ?? field.type;
  return (
    <div
      className={`flex items-center gap-3 p-3 rounded-lg border transition-colors ${
        isEditing ? 'border-deel-blue bg-blue-50' : 'border-gray-200 hover:border-gray-300'
      }`}
    >
      {/* Drag handle / order */}
      <span className="text-gray-300 text-xs w-5 text-center">{field.order}</span>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <p className="text-sm font-medium text-gray-800 truncate">{field.label}</p>
          {field.required && <span className="text-red-400 text-xs">*</span>}
        </div>
        <p className="text-xs text-gray-400">{typeLabel} · key: {field.name}</p>
      </div>

      <div className="flex items-center gap-1 flex-shrink-0">
        <button
          disabled={isFirst}
          onClick={() => onMove(-1)}
          className="p-1 text-gray-400 hover:text-gray-600 disabled:opacity-30 text-xs"
          title="Move up"
        >
          ↑
        </button>
        <button
          disabled={isLast}
          onClick={() => onMove(1)}
          className="p-1 text-gray-400 hover:text-gray-600 disabled:opacity-30 text-xs"
          title="Move down"
        >
          ↓
        </button>
        <button
          onClick={onEdit}
          className={`px-2 py-1 rounded text-xs font-medium transition-colors ${
            isEditing ? 'bg-deel-blue text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          }`}
        >
          Edit
        </button>
        <button
          onClick={onRemove}
          className="p-1 text-gray-300 hover:text-red-500 text-xs"
          title="Remove"
        >
          ✕
        </button>
      </div>
    </div>
  );
}

function FieldEditor({
  field,
  onChange,
}: {
  field: FormField;
  onChange: (patch: Partial<FormField>) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-4">
      <div>
        <label className="label">Label</label>
        <input className="input" value={field.label} onChange={(e) => onChange({ label: e.target.value })} />
      </div>
      <div>
        <label className="label">Field Key (name)</label>
        <input className="input font-mono text-xs" value={field.name} onChange={(e) => onChange({ name: e.target.value.toLowerCase().replace(/\s+/g, '_') })} />
      </div>

      {field.type === 'banner' && (
        <div className="col-span-2">
          <label className="label">Banner Text</label>
          <textarea className="input" value={field.description ?? ''} onChange={(e) => onChange({ description: e.target.value })} />
        </div>
      )}

      {field.type === 'field_change' && (
        <div>
          <label className="label">Worker Field</label>
          <select className="input" value={field.worker_field ?? 'role'} onChange={(e) => onChange({ worker_field: e.target.value })}>
            {WORKER_FIELDS.map((wf) => (
              <option key={wf} value={wf}>{wf}</option>
            ))}
          </select>
        </div>
      )}

      {(field.type === 'dropdown' || field.type === 'multi_select') && (
        <div className="col-span-2">
          <label className="label">Options (one per line)</label>
          <textarea
            className="input font-mono text-xs"
            rows={4}
            value={(field.options ?? []).join('\n')}
            onChange={(e) => onChange({ options: e.target.value.split('\n').filter(Boolean) })}
          />
        </div>
      )}

      {!['banner', 'field_change'].includes(field.type) && (
        <div>
          <label className="label">Placeholder</label>
          <input className="input" value={field.placeholder ?? ''} onChange={(e) => onChange({ placeholder: e.target.value })} />
        </div>
      )}

      <div className="flex items-center gap-2 col-span-2">
        <input
          type="checkbox"
          id="required"
          checked={field.required}
          disabled={field.type === 'banner'}
          onChange={(e) => onChange({ required: e.target.checked })}
          className="rounded border-gray-300 text-deel-blue"
        />
        <label htmlFor="required" className="text-sm text-gray-700">Required field</label>
      </div>
    </div>
  );
}
