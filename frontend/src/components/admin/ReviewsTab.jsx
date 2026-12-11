import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Eye, EyeOff, Pencil, Trash2 } from "lucide-react";
import { api, formatApiError } from "../../lib/api";
import { cacheAdminReviews } from "../../lib/reviews";

const endpoint = "/admin/reviews";
const emptyForm = { name: "", text: "", rating: 5 };
const fieldClass = "w-full rounded-xl border border-[#ECCEC8] bg-white px-3 py-2 text-sm text-[#2C1810]";
const secondaryButton = "rounded-full border border-[#ECCEC8] px-4 py-2 text-sm text-[#7F3B2E] hover:bg-[#FAF0EE] disabled:opacity-40";
const iconButton = "rounded-full border border-[#ECCEC8] p-2.5 text-[#7F3B2E] hover:bg-[#FAF0EE] disabled:opacity-40";

export default function ReviewsTab() {
  const [state, setState] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState(null);
  const [publishedOnly, setPublishedOnly] = useState(false);
  const [busy, setBusy] = useState(true);
  const [needsReload, setNeedsReload] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function load(signal) {
    setBusy(true);
    setError("");
    try {
      const { data } = await api.get(endpoint, { signal, timeout: 90000 });
      setState(data);
      setNeedsReload(false);
      cacheAdminReviews(data);
    } catch (err) {
      if (!signal?.aborted) setError(formatApiError(err.response?.data?.detail));
    } finally {
      if (!signal?.aborted) setBusy(false);
    }
  }

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, []);

  function resetForm() {
    setForm(emptyForm);
    setEditing(null);
  }

  async function save(next, feedback) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const { data } = await api.put(endpoint, { revision: state.revision, reviews: next }, { timeout: 90000 });
      setState(data);
      cacheAdminReviews(data);
      setNotice(feedback);
      return true;
    } catch (err) {
      setError(formatApiError(err.response?.data?.detail));
      if (!err.response || err.response.status === 409) setNeedsReload(true);
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function submit(event) {
    event.preventDefault();
    const name = form.name.trim();
    const text = form.text.trim();
    if (!name || !text) {
      setError("Preencha o nome e o depoimento.");
      return;
    }
    const fields = { name, text, rating: form.rating };
    const next = editing
      ? state.reviews.map((item) => item.id === editing ? { ...item, ...fields } : item)
      : [...state.reviews, { ...fields, id: crypto.randomUUID(), visible: true }];
    if (await save(next, editing ? "Avaliação atualizada." : "Avaliação adicionada.")) resetForm();
  }

  function beginEdit({ id, name, text, rating }) {
    setEditing(id);
    setForm({ name, text, rating });
    const nameInput = document.getElementById("review-name");
    nameInput?.focus();
  }

  function move(index, offset) {
    const next = [...state.reviews];
    const [item] = next.splice(index, 1);
    next.splice(index + offset, 0, item);
    save(next, "Ordem atualizada.");
  }

  function toggle(item) {
    const next = state.reviews.map((review) => review.id === item.id ? { ...review, visible: !review.visible } : review);
    save(next, item.visible ? "Avaliação ocultada." : "Avaliação publicada.");
  }

  async function remove(item) {
    if (!window.confirm(`Excluir a avaliação de ${item.name}?`)) return;
    const next = state.reviews.filter((review) => review.id !== item.id);
    if (await save(next, "Avaliação excluída.") && editing === item.id) resetForm();
  }

  async function reload() {
    if (editing) resetForm();
    await load();
  }

  const locked = busy || needsReload;
  const visibleRows = state?.reviews.filter((item) => !publishedOnly || item.visible);

  return (
    <section aria-labelledby="reviews-heading" className="space-y-6 text-[#2C1810]">
      <h1 id="reviews-heading" className="font-serif text-2xl font-semibold italic">Gerenciar avaliações</h1>

      {error && <p role="alert" className="rounded-xl bg-[#FAF0EE] p-3 text-sm text-[#7F3B2E]">{error}</p>}
      {notice && <p role="status" className="text-sm text-[#7F3B2E]">{notice}</p>}
      {busy && !state && <p role="status" className="text-sm">Carregando avaliações…</p>}
      {(!state && !busy || needsReload) && (
        <button className={secondaryButton} type="button" disabled={busy} onClick={reload}>Atualizar lista</button>
      )}

      {state && (
        <>
          <form onSubmit={submit} className="space-y-4 rounded-2xl border border-[#ECCEC8] bg-[#FDFBF7] p-4 sm:p-6">
            <h2 className="font-serif text-xl font-semibold">{editing ? "Editar avaliação" : "Nova avaliação"}</h2>
            <fieldset disabled={locked} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-[1fr_12rem]">
                <label className="space-y-1 text-sm">
                  <span>Nome do cliente</span>
                  <input id="review-name" className={fieldClass} required maxLength={160} value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })} />
                </label>
                <label className="space-y-1 text-sm">
                  <span>Estrelas</span>
                  <select className={fieldClass} value={form.rating}
                    onChange={(e) => setForm({ ...form, rating: Number(e.target.value) })}>
                    {[1, 2, 3, 4, 5].map((number) => (
                      <option key={number} value={number}>{number} {number === 1 ? "estrela" : "estrelas"}</option>
                    ))}
                  </select>
                </label>
              </div>
              <label className="block space-y-1 text-sm">
                <span>Depoimento</span>
                <textarea className={fieldClass} required maxLength={4000} rows={4} placeholder="Cole aqui o depoimento recebido" value={form.text}
                  onChange={(e) => setForm({ ...form, text: e.target.value })} />
              </label>
              <div className="flex flex-wrap gap-2">
                <button type="submit" className="rounded-full bg-[#7F3B2E] px-4 py-2 text-sm font-semibold text-white disabled:opacity-40">
                  {editing ? "Salvar alterações" : "Adicionar avaliação"}
                </button>
                {editing && <button className={secondaryButton} type="button" onClick={resetForm}>Cancelar edição</button>}
              </div>
            </fieldset>
          </form>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-serif text-xl font-semibold">Avaliações cadastradas</h2>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={publishedOnly} onChange={(e) => setPublishedOnly(e.target.checked)} />
              Apenas publicadas
            </label>
          </div>
          {visibleRows.length === 0 && <p className="text-sm text-[#7F3B2E]">Nenhuma avaliação nesta lista.</p>}
          <ul className="space-y-3" aria-label="Avaliações">
            {state.reviews.map((item, index) => {
              if (publishedOnly && !item.visible) return null;
              return (
                <li key={item.id} className="flex flex-col gap-4 rounded-2xl border border-[#ECCEC8] bg-[#FDFBF7] p-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 break-words">
                    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <p className="font-semibold">{item.name}</p>
                      <span className="text-sm text-[#7F3B2E]">{item.rating}/5 · {item.visible ? "Publicada" : "Oculta"}</span>
                    </div>
                    <p className="mt-1 whitespace-pre-wrap text-sm">{item.text}</p>
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-2">
                    <button className={iconButton} type="button" disabled={locked || publishedOnly || index === 0}
                      aria-label={`Subir avaliação de ${item.name}`} title="Subir" onClick={() => move(index, -1)}><ArrowUp size={16} /></button>
                    <button className={iconButton} type="button" disabled={locked || publishedOnly || index === state.reviews.length - 1}
                      aria-label={`Descer avaliação de ${item.name}`} title="Descer" onClick={() => move(index, 1)}><ArrowDown size={16} /></button>
                    <button className={iconButton} type="button" disabled={locked} aria-label={`Editar avaliação de ${item.name}`}
                      title="Editar" onClick={() => beginEdit(item)}><Pencil size={16} /></button>
                    <button className={iconButton} type="button" disabled={locked}
                      aria-label={`${item.visible ? "Ocultar" : "Reativar"} avaliação de ${item.name}`}
                      title={item.visible ? "Ocultar" : "Reativar"} onClick={() => toggle(item)}>
                      {item.visible ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                    <button className={iconButton} type="button" disabled={locked} aria-label={`Excluir avaliação de ${item.name}`}
                      title="Excluir" onClick={() => remove(item)}><Trash2 size={16} /></button>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}
