import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import type { AxiosError } from 'axios';
import { Ruler } from 'lucide-react';
import { UnidadeMedidaService } from '../services/unidadeMedidaService';
import type { UnidadeMedidaCreate } from '../types/entities';
import './PaisesPage.css';

const EMPTY: UnidadeMedidaCreate = {
  nomeUnidade: '',
  sigla: '',
  ativo: true,
};

export default function UnidadeMedidaFormPage({ unidadeId, onClose, onCreated }: {
  unidadeId?: number; onClose?: () => void; onCreated?: (id: number, nome: string, sigla?: string) => void;
} = {}) {
  const routeParams = useParams<{ id: string }>();
  const id = onCreated ? undefined : unidadeId?.toString() ?? routeParams.id;
  const navigate = useNavigate();
  const isEdit = !!id;

  const [form, setForm] = useState<UnidadeMedidaCreate>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [nextId, setNextId] = useState('1');

  useEffect(() => {

    if (!isEdit) {
      UnidadeMedidaService.getAll()
        .then(res => {
          const maxId = res.data.length > 0
            ? Math.max(...res.data.map(u => u.id))
            : 0;
          setNextId(String(maxId + 1));
        })
        .finally(() => setLoading(false));
      return;
    }

    UnidadeMedidaService.getById(Number(id))
      .then(res => {

        const unidade = res.data;

        setForm({
          nomeUnidade: unidade.nomeUnidade,
          sigla: unidade.sigla ?? '',
          ativo: unidade.ativo,
        });
        setNextId(String(unidade.id));

      })
      .catch(() => navigate('/unidades'))
      .finally(() => setLoading(false));

  }, [id, isEdit, navigate]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!form.nomeUnidade.trim()) { setError('Nome da unidade é obrigatório.'); return; }
    if (!form.sigla || !form.sigla.trim()) { setError('Sigla é obrigatória.'); return; }
    if (form.sigla.length < 1 || form.sigla.length > 3) { setError('Sigla deve ter entre 1 e 3 caracteres.'); return; }

    setSaving(true);
    setError('');
    try {
      if (isEdit) {
        await UnidadeMedidaService.update(Number(id), form);
      } else {
        const res = await UnidadeMedidaService.create(form);
        if (onCreated) {
          onCreated(res.data.id, res.data.nomeUnidade, res.data.sigla);
          return;
        }
      }
      if (onClose) onClose();
    else navigate('/unidades');
    } catch (err) {
      const axiosErr = err as AxiosError<{ message: string }>;
      if (axiosErr.response?.status === 409) {
        setError(axiosErr.response.data?.message ?? 'Não foi possível salvar a unidade de medida.');
      } else {
        setError('Erro ao salvar a unidade de medida.');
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
    <>
    <div className="page-container">
      <div className="page-header">
        <div className="page-title-area">
          <Ruler size={24} className="page-title-icon" />
          <h1 className="page-title">{isEdit ? 'Editar Unidade de Medida' : 'Nova Unidade de Medida'}</h1>
        </div>
      </div>

      <div className="form-card">
        <form onSubmit={handleSave} className="form-page">
          <div className="form-section">
            <h2 className="form-section-title">Dados da Unidade</h2>

            <div className="form-group">
              <label htmlFor="id">Código *</label>
              <input
                id="id"
                type="text"
                readOnly
                value={nextId}
                style={{
                  width: '120px',
                  padding: '6px',
                  fontSize: '0.8rem',
                  textAlign: 'center'
                }}
              />
            </div>

            <div className="form-group unidade-medida-nome-field">
              <label htmlFor="nomeUnidade">Unidade de Medida *</label>
              <input
                id="nomeUnidade"
                type="text"
                placeholder="Ex: QUILOGRAMA"
                value={form.nomeUnidade}
                onChange={e => setForm({ ...form, nomeUnidade: e.target.value.toUpperCase() })}
                autoFocus
              />
            </div>

            <div className="form-group unidade-medida-sigla-field">
              <label htmlFor="sigla">Sigla *</label>
              <input
                id="sigla"
                type="text"
                placeholder="Ex: KG"
                maxLength={3}
                value={form.sigla ?? ''}
                onChange={e => setForm({ ...form, sigla: e.target.value.toUpperCase() })}
              />
            </div>

            <div className="form-group form-check">
              <label>
                <input
                  type="checkbox"
                  checked={form.ativo}
                  onChange={e => setForm({ ...form, ativo: e.target.checked })}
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
            <button type="button" className="btn-secondary" onClick={() => onClose ? onClose() : navigate('/unidades')}>
              Cancelar
            </button>
          </div>
        </form>
      </div>
    </div>
    </>
  );
}