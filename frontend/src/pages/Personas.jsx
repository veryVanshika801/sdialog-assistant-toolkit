import { useMemo, useState } from "react";
import { Plus } from "lucide-react";

import ConfirmDialog from "../components/ConfirmDialog";
import EmptyState from "../components/EmptyState";
import ErrorState from "../components/ErrorState";
import LoadingState from "../components/LoadingState";
import PersonaCard from "../components/PersonaCard";
import { useAppContext } from "../context/AppContext";
import { agentService } from "../services/agentService";
import { validatePersonaForm } from "../utils/validators";

const EMPTY_FORM = {
  name: "",
  role: "",
  age: "",
  gender: "",
  language: "English",
  communication_style: "",
  politeness: "high",
  background: "",
  rules: "",
};

export default function Personas() {
  const { personas, loading, bootError, refreshAll } = useAppContext();
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [submitError, setSubmitError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return personas;
    return personas.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.role.toLowerCase().includes(q) ||
        (p.background || "").toLowerCase().includes(q)
    );
  }, [personas, search]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormErrors({});
    setSubmitError(null);
    setShowForm(true);
  };

  const openEdit = (persona) => {
    setEditingId(persona.id);
    setForm({
      name: persona.name || "",
      role: persona.role || "",
      age: persona.age ?? "",
      gender: persona.gender || "",
      language: persona.language || "English",
      communication_style: persona.communication_style || "",
      politeness: persona.politeness || "",
      background: persona.background || "",
      rules: persona.rules || "",
    });
    setFormErrors({});
    setSubmitError(null);
    setShowForm(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validatePersonaForm(form);
    if (Object.keys(errs).length) {
      setFormErrors(errs);
      return;
    }
    setSaving(true);
    setSubmitError(null);
    try {
      const payload = {
        ...form,
        age: form.age === "" ? null : Number(form.age),
      };
      if (editingId) {
        await agentService.updatePersona(editingId, payload);
      } else {
        await agentService.createPersona(payload);
      }
      setShowForm(false);
      await refreshAll();
    } catch (err) {
      setSubmitError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await agentService.deletePersona(deleteTarget.id);
      setDeleteTarget(null);
      await refreshAll();
    } catch (err) {
      setSubmitError(err.message);
      setDeleteTarget(null);
    }
  };

  if (loading) return <LoadingState label="Loading personas…" />;
  if (bootError) return <ErrorState message={bootError} onRetry={refreshAll} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink">Personas</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Define how your AI agents should behave and communicate.
          </p>
        </div>
        <button type="button" onClick={openCreate} className="btn-primary">
          <Plus className="h-4 w-4" />
          New Persona
        </button>
      </div>

      {submitError ? <ErrorState message={submitError} /> : null}

      {showForm ? (
        <form onSubmit={handleSubmit} className="studio-card space-y-4 p-6">
          <h2 className="font-display text-lg font-semibold text-ink">
            {editingId ? "Edit Persona" : "Create Persona"}
          </h2>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label htmlFor="p-name" className="mb-1 block text-xs font-medium text-ink">
                Full name
              </label>
              <input
                id="p-name"
                className="studio-input"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
              {formErrors.name ? <p className="mt-1 text-xs text-red-700">{formErrors.name}</p> : null}
            </div>
            <div>
              <label htmlFor="p-role" className="mb-1 block text-xs font-medium text-ink">
                Role
              </label>
              <input
                id="p-role"
                className="studio-input"
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
              />
              {formErrors.role ? <p className="mt-1 text-xs text-red-700">{formErrors.role}</p> : null}
            </div>
            <div>
              <label htmlFor="p-age" className="mb-1 block text-xs font-medium text-ink">
                Age
              </label>
              <input
                id="p-age"
                type="number"
                className="studio-input tabular-nums"
                value={form.age}
                onChange={(e) => setForm({ ...form, age: e.target.value })}
              />
              {formErrors.age ? <p className="mt-1 text-xs text-red-700">{formErrors.age}</p> : null}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="p-lang" className="mb-1 block text-xs font-medium text-ink">
                Language
              </label>
              <input
                id="p-lang"
                className="studio-input"
                value={form.language}
                onChange={(e) => setForm({ ...form, language: e.target.value })}
              />
            </div>
            <div>
              <label htmlFor="p-style" className="mb-1 block text-xs font-medium text-ink">
                Communication style
              </label>
              <input
                id="p-style"
                className="studio-input"
                value={form.communication_style}
                onChange={(e) => setForm({ ...form, communication_style: e.target.value })}
              />
            </div>
            <div>
              <label htmlFor="p-polite" className="mb-1 block text-xs font-medium text-ink">
                Politeness
              </label>
              <input
                id="p-polite"
                className="studio-input"
                value={form.politeness}
                onChange={(e) => setForm({ ...form, politeness: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label htmlFor="p-bg" className="mb-1 block text-xs font-medium text-ink">
              Background
            </label>
            <textarea
              id="p-bg"
              rows={2}
              className="studio-input"
              value={form.background}
              onChange={(e) => setForm({ ...form, background: e.target.value })}
            />
          </div>

          <div>
            <label htmlFor="p-rules" className="mb-1 block text-xs font-medium text-ink">
              Behavioral rules
            </label>
            <textarea
              id="p-rules"
              rows={2}
              className="studio-input"
              value={form.rules}
              onChange={(e) => setForm({ ...form, rules: e.target.value })}
            />
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? "Saving…" : editingId ? "Save Changes" : "Create Persona"}
            </button>
            <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">
              Cancel
            </button>
          </div>
        </form>
      ) : null}

      <input
        type="search"
        aria-label="Filter personas"
        placeholder="Search personas by name, role, or background…"
        className="studio-input max-w-md"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      {filtered.length ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((persona) => (
            <PersonaCard
              key={persona.id}
              persona={persona}
              onEdit={openEdit}
              onDelete={setDeleteTarget}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          title="No personas found"
          description="Create a personality profile so your AI agents know how to speak and behave."
          action={
            <button type="button" onClick={openCreate} className="btn-primary">
              New Persona
            </button>
          }
        />
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete persona "${deleteTarget?.name || ""}"?`}
        description="Agents using this personality will stay saved, just without a linked persona."
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
