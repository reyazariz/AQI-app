import React, { useState, useRef, useEffect } from "react";
import { Check, Pencil, X } from "lucide-react";

interface EditableFieldProps {
  value: string;
  onSave: (v: string) => void;
  placeholder?: string;
  small?: boolean;
}

export function EditableField({
  value,
  onSave,
  placeholder,
  small,
}: EditableFieldProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const ref = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing) ref.current?.focus();
  }, [editing]);

  const commit = () => {
    if (draft.trim()) onSave(draft.trim());
    setEditing(false);
  };
  const cancel = () => {
    setDraft(value);
    setEditing(false);
  };

  if (editing) {
    return (
      <span className="inline-flex items-center gap-1">
        <input
          ref={ref}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") commit();
            if (e.key === "Escape") cancel();
          }}
          placeholder={placeholder}
          className={`liquid-input rounded-lg px-2 py-0.5 ${small ? "text-xs w-28" : "text-sm w-36"}`}
        />
        <button onClick={commit} className="text-emerald-700 hover:text-emerald-900" aria-label="Save">
          <Check className="w-3.5 h-3.5" />
        </button>
        <button onClick={cancel} className="text-[#64748B] hover:text-[#102A43]" aria-label="Cancel">
          <X className="w-3.5 h-3.5" />
        </button>
      </span>
    );
  }

  return (
    <span
      className="inline-flex items-center gap-1.5 cursor-pointer group/edit"
      onClick={() => {
        setDraft(value);
        setEditing(true);
      }}
    >
      <span>{value}</span>
      <Pencil className="w-3 h-3 opacity-0 group-hover/edit:opacity-80 text-[#17365D] transition-opacity" />
    </span>
  );
}
