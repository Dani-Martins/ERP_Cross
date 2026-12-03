import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Globe } from 'lucide-react';
import { PaisService } from '../services/paisService';
import type { PaisCreate } from '../types/entities';
import type { AxiosError } from 'axios';
import './PaisesPage.css';

const EMPTY_FORM: PaisCreate = { nomePais: '', sigla: '', ddi: '', ativo: true };

export default function PaisFormPage({ paisId, onClose, onCreated }: {
  paisId?: number; onClose?: () => void; onCreated?: (id: number, nome: string) => void;
} = {}) {
  const routeParams = useParams<{ id: string }>();
  const id = onCreated ? undefined : paisId?.toString() ?? routeParams.id;
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const [form, setForm] = useState<PaisCreate>(EMPTY_FORM);
  const [nextId, setNextId] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isEdit) {
      PaisService.getById(Number(id))
        .then((res) => {
          const p = res.data;
          setForm({ nomePais: p.nomePais, sigla: p.sigla, ddi: p.ddi, ativo: p.ativo });
          setNextId(String(p.id));
        })
        .catch(() => onClose ? onClose() : navigate('/paises'))
        .finally(() => setLoading(false));
    } else {
      PaisService.getAll()
        .then((res) => {
          const maxId = res.data.length > 0 ? Math.max(...res.data.map(p => p.id)) : 0;
          setNextId(String(maxId + 1));
        })
        .catch(() => setNextId(''))
        .finally(() => setLoading(false));
    }
  }, [id, isEdit, navigate]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!form.nomePais.trim()) { setError('Nome do país é obrigatório.'); return; }
    if (!form.sigla.trim()) { setError('Sigla é obrigatória.'); return; }
    if (!form.ddi.trim()) { setError('DDI é obrigatório.'); return; }

    setSaving(true);
    setError('');
    try {
      if (isEdit) {
        await PaisService.update(Number(id), form);
      } else {
        const res = await PaisService.create(form);
        if (onCreated) {
          onCreated(res.data.id, res.data.nomePais);
          return;
        }
      }
      if (onClose) onClose();
      else navigate('/paises');
    } catch (err) {
      const axiosErr = err as AxiosError<{ message: string }>;
      if (axiosErr.response?.status === 409) {
        setError(axiosErr.response.data?.message ?? 'Sigla já cadastrada para outro país.');
      } else {
        setError('Erro ao salvar. Verifique os dados e tente novamente.');
      }
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="page-container">
        <div className="table-loading">Carregando...</div>
      </div>
    );
  }

  return (
    <div className="page-container">
      {/* Cabeçalho */}
      <div className="page-header">
        <div className="page-title-area">
          <Globe size={24} className="page-title-icon" />
          <h1 className="page-title">{isEdit ? 'Editar País' : 'Novo País'}</h1>
        </div>
      </div>

      {/* Formulário */}
      <div className="form-card">
        <form onSubmit={handleSave} className="form-page">
          <div className="form-section">
            <h2 className="form-section-title">Dados do País</h2>

            <div className="form-group id-field">
              <label htmlFor="id">Código</label>
              <input id="id" type="text" readOnly value={nextId} />
            </div>

            <div className="form-group country-field">
              <label htmlFor="nomePais">País *</label>
              <input
                id="nomePais"
                type="text"
                placeholder="Ex: BRASIL"
                value={form.nomePais}
                onChange={(e) => setForm({ ...form, nomePais: e.target.value.toUpperCase() })}
                autoFocus
              />
            </div>

            <div className="form-row pais-codes-row">
              <div className="form-group sigla-field">
                <label htmlFor="sigla">Sigla *</label>
                <input
                  id="sigla"
                  type="text"
                  placeholder="Ex: BR"
                  maxLength={2}
                  value={form.sigla}
                  onChange={(e) => setForm({ ...form, sigla: e.target.value.toUpperCase() })}
                />
              </div>
              <div className="form-group ddi-field">
                <label htmlFor="ddi">DDI *</label>
                <input
                  id="ddi"
                  type="text"
                  placeholder="Ex: 55"
                  maxLength={3}
                  value={form.ddi}
                  onChange={(e) => setForm({ ...form, ddi: e.target.value.replace(/\D/g, '') })}
                />
              </div>
            </div>

            <div className="form-group form-check">
              <label>
                <input
                  type="checkbox"
                  checked={form.ativo}
                  onChange={(e) => setForm({ ...form, ativo: e.target.checked })}
                />
                Ativo
              </label>
            </div>
          </div>

          {error && <p className="form-error">{error}</p>}

          <div className="form-page-footer">
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? 'Salvando...' : 'Salvar'}
            </button>
            <button type="button" className="btn-secondary" onClick={() => onClose ? onClose() : navigate('/paises')}>
              Cancelar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
