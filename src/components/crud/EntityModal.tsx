import { useState } from "react";

export interface FieldDef {
  name: string;
  label: string;
  type?: "text" | "number" | "email" | "password" | "select" | "textarea";
  options?: { value: string; label: string }[];
  required?: boolean;
  placeholder?: string;
  full?: boolean; // span both columns
  hideOnEdit?: boolean; // e.g. password on edit
}

interface Props {
  title: string;
  fields: FieldDef[];
  initial?: Record<string, any>;
  isEdit: boolean;
  submitting?: boolean;
  onClose: () => void;
  onSubmit: (values: Record<string, any>) => void;
}

const inputCls =
  "w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500";

export default function EntityModal({
  title,
  fields,
  initial = {},
  isEdit,
  submitting,
  onClose,
  onSubmit,
}: Props) {
  const visible = fields.filter((f) => !(isEdit && f.hideOnEdit));
  const [values, setValues] = useState<Record<string, any>>(() => {
    const v: Record<string, any> = {};
    visible.forEach((f) => {
      v[f.name] = initial[f.name] ?? "";
    });
    return v;
  });

  const set = (name: string, val: any) =>
    setValues((prev) => ({ ...prev, [name]: val }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    for (const f of visible) {
      if (f.required && !String(values[f.name] ?? "").trim()) {
        return; // required-field guard; native required also applies
      }
    }
    onSubmit(values);
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b">
          <h2 className="text-lg font-semibold text-gray-900">{title}</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 text-2xl leading-none"
          >
            &times;
          </button>
        </div>

        <form onSubmit={submit}>
          <div className="p-6 grid grid-cols-2 gap-4">
            {visible.map((f) => (
              <div
                key={f.name}
                className={f.full || f.type === "textarea" ? "col-span-2" : ""}
              >
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {f.label}
                  {f.required && <span className="text-red-500"> *</span>}
                </label>
                {f.type === "select" ? (
                  <select
                    className={inputCls}
                    value={values[f.name] ?? ""}
                    required={f.required}
                    onChange={(e) => set(f.name, e.target.value)}
                  >
                    <option value="">{f.placeholder || "Select…"}</option>
                    {f.options?.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                ) : f.type === "textarea" ? (
                  <textarea
                    className={`${inputCls} resize-none`}
                    rows={2}
                    value={values[f.name] ?? ""}
                    placeholder={f.placeholder}
                    onChange={(e) => set(f.name, e.target.value)}
                  />
                ) : (
                  <input
                    className={inputCls}
                    type={f.type || "text"}
                    value={values[f.name] ?? ""}
                    placeholder={f.placeholder}
                    required={f.required}
                    onChange={(e) =>
                      set(
                        f.name,
                        f.type === "number"
                          ? e.target.value === ""
                            ? ""
                            : Number(e.target.value)
                          : e.target.value,
                      )
                    }
                  />
                )}
              </div>
            ))}
          </div>

          <div className="flex gap-3 p-6 border-t">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-200 text-gray-600 rounded-lg text-sm hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
            >
              {submitting ? "Saving…" : isEdit ? "Save changes" : "Create"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
