'use client';

import { useState } from 'react';
import { Plus, X, Edit3, Save, Trash2, ChevronUp, ChevronDown, GripVertical } from 'lucide-react';

interface ColumnCustomizerProps {
  columns: string[];
  onChange: (columns: string[]) => void;
}

export default function ColumnCustomizer({ columns, onChange }: ColumnCustomizerProps) {
  const [editingIdx, setEditingIdx] = useState<number | null>(null);
  const [editValue, setEditValue] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [newColName, setNewColName] = useState('');

  const updateColumns = (newCols: string[]) => {
    onChange(newCols);
  };

  const removeColumn = (idx: number) => {
    const newCols = columns.filter((_, i) => i !== idx);
    updateColumns(newCols);
    if (editingIdx === idx) setEditingIdx(null);
  };

  const startEdit = (idx: number) => {
    setEditingIdx(idx);
    setEditValue(columns[idx]);
  };

  const saveEdit = () => {
    if (editingIdx === null || !editValue.trim()) return;
    const newCols = [...columns];
    newCols[editingIdx] = editValue.trim();
    updateColumns(newCols);
    setEditingIdx(null);
  };

  const moveCol = (from: number, to: number) => {
    if (to < 0 || to >= columns.length) return;
    const newCols = [...columns];
    [newCols[from], newCols[to]] = [newCols[to], newCols[from]];
    updateColumns(newCols);
  };

  const addColumn = () => {
    if (!newColName.trim()) return;
    updateColumns([...columns, newColName.trim()]);
    setNewColName('');
    setShowAdd(false);
  };

  const addPreset = (p: string) => {
    if (!columns.includes(p)) updateColumns([...columns, p]);
  };

  const presets = [
    'emp_id', 'name', 'department', 'basic_salary', 'house_rent', 'medical',
    'conveyance', 'overtime_pay', 'gross_salary', 'net_salary',
    'cl_taken', 'ml_taken', 'matl_taken', 'loan_deduction',
    'date', 'hours_worked', 'hourly_rate', 'invoice_no', 'vendor', 'client', 'amount',
    'due_date', 'issue_date', 'bank_amount', 'book_amount', 'description',
  ];

  return (
    <div className="bg-ink-800/60 border border-ink-600 rounded-xl overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 border-b border-ink-600 flex items-center justify-between" style={{ background: '#0f2b4c' }}>
        <div className="flex items-center gap-2">
          <Edit3 className="w-4 h-4 text-ink-300" />
          <h3 className="font-semibold text-white text-sm">Customize Columns ({columns.length})</h3>
        </div>
      </div>

      {/* Column List */}
      <div className="divide-y divide-ink-700 max-h-72 overflow-y-auto">
        {columns.map((col, idx) => (
          <div key={idx} className="px-4 py-2 flex items-center gap-2 hover:bg-ink-700/50 group transition-colors">
            <GripVertical className="w-4 h-4 text-ink-500 flex-shrink-0 cursor-grab" />
            <span className="text-xs text-ink-400 w-5 text-center">{idx + 1}</span>

            {editingIdx === idx ? (
              <div className="flex items-center gap-1 flex-1">
                <input
                  value={editValue}
                  onChange={e => setEditValue(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter') saveEdit();
                    if (e.key === 'Escape') setEditingIdx(null);
                  }}
                  className="flex-1 text-sm px-2 py-1 bg-ink-700 border border-ink-500 text-white rounded focus:outline-none focus:ring-1 focus:ring-ink-300"
                  autoFocus
                />
                <button onClick={saveEdit} className="p-1 hover:bg-green-900/50 rounded transition-colors" title="Save">
                  <Save className="w-3.5 h-3.5 text-green-400" />
                </button>
                <button onClick={() => setEditingIdx(null)} className="p-1 hover:bg-ink-600 rounded transition-colors" title="Cancel">
                  <X className="w-3.5 h-3.5 text-ink-300" />
                </button>
              </div>
            ) : (
              <span className="text-sm font-medium text-white truncate flex-1">{col}</span>
            )}

            <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
              <button onClick={() => moveCol(idx, idx - 1)} disabled={idx === 0} className="p-1 hover:bg-ink-600 rounded disabled:opacity-20 transition-colors" title="Move Up">
                <ChevronUp className="w-3.5 h-3.5 text-ink-300" />
              </button>
              <button onClick={() => moveCol(idx, idx + 1)} disabled={idx === columns.length - 1} className="p-1 hover:bg-ink-600 rounded disabled:opacity-20 transition-colors" title="Move Down">
                <ChevronDown className="w-3.5 h-3.5 text-ink-300" />
              </button>
              <button onClick={() => startEdit(idx)} className="p-1 hover:bg-blue-900/50 rounded transition-colors" title="Edit">
                <Edit3 className="w-3.5 h-3.5 text-blue-400" />
              </button>
              <button onClick={() => removeColumn(idx)} className="p-1 hover:bg-red-900/50 rounded transition-colors" title="Delete">
                <Trash2 className="w-3.5 h-3.5 text-red-400" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Add Column Footer */}
      <div className="px-4 py-3 border-t border-ink-600" style={{ background: '#061324' }}>
        {showAdd ? (
          <div className="flex items-center gap-2">
            <input
              value={newColName}
              onChange={e => setNewColName(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter') addColumn();
                if (e.key === 'Escape') setShowAdd(false);
              }}
              placeholder="Column name..."
              className="flex-1 text-sm px-3 py-1.5 bg-ink-700 border border-ink-500 text-white rounded-lg focus:outline-none focus:ring-1 focus:ring-ink-300"
              autoFocus
            />
            <button onClick={addColumn} className="px-3 py-1.5 bg-ink-500 text-white text-xs font-medium rounded-lg hover:bg-ink-400 transition-colors">
              Add
            </button>
            <button onClick={() => setShowAdd(false)} className="p-1.5 hover:bg-ink-600 rounded-lg transition-colors">
              <X className="w-3.5 h-3.5 text-ink-300" />
            </button>
          </div>
        ) : (
          <button
            onClick={() => setShowAdd(true)}
            className="flex items-center gap-1.5 text-sm text-ink-300 hover:text-white font-medium transition-colors"
          >
            <Plus className="w-4 h-4" /> Add Custom Column
          </button>
        )}

        {/* Quick-add presets */}
        <div className="mt-2 flex flex-wrap gap-1.5">
          {presets.filter(p => !columns.includes(p)).slice(0, 10).map(p => (
            <button
              key={p}
              onClick={() => addPreset(p)}
              className="text-[10px] bg-ink-700 border border-ink-500 px-2 py-1 rounded text-ink-300 hover:bg-ink-600 hover:text-white hover:border-ink-400 transition-colors"
            >
              + {p}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
