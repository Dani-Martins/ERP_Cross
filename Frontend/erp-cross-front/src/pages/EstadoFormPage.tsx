import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate, useParams } from 'react-router-dom';
import { Map, Search } from 'lucide-react';
import { EstadoService } from '../services/estadoService';
import type { EstadoCreate } from '../types/entities';
import type { AxiosError } from 'axios';
import PaisLookupModal from '../components/PaisLookupModal';
import './PaisesPage.css';

const EMPTY_FORM: EstadoCreate = { nomeEstado: '', uf: '', idPais: 0, ativo: true };

export default function EstadoFormPage({ estadoId, onClose, onCreated, lookupZBase = 1001 }: {
  estadoId?: number; onClose?: () => void; onCreated?: (id: number, nome: string) => void; lookupZBase?: number;
} = {}) {
  const routeParams = useParams<{ id: string }>();
  const id = onCreated ? undefined : estadoId?.toString() ?? routeParams.id;
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const [form, setForm] = useState<EstadoCreate>(EMPTY_FORM);
  const [nomePais, setNomePais] = useState('');
  const [nextId, setNextId] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [showPaisModal, setShowPaisModal] = useState(false);

  useEffect(() => {
    if (isEdit) {
      EstadoService.getById(Number(id))
        .then(res => {
          const e = res.data;
          setForm({ nomeEstado: e.nomeEstado, uf: e.uf, idPais: e.idPais, ativo: e.ativo });
          setNomePais(e.nomePais ?? '');
          setNextId(String(e.id));
        })
        .catch(() => onClose ? onClose() : navigate('/estados'))
        .finally(() => setLoading(false));
    } else {
      EstadoService.getAll()
        .then(res => {
          const maxId = res.data.length > 0 ? Math.max(...res.data.map(e => e.id)) : 0;
          setNextId(String(maxId + 1));
        })
        .catch(() => setNextId(''))
        .finally(() => setLoading(false));
    }
  }, [id, isEdit, navigate]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!form.nomeEstado.trim()) { setError('Nome do estado é obrigatório.'); return; }
    if (!form.uf.trim()) { setError('Sigla do Estado é obrigatória.'); return; }
    if (!form.idPais) { setError('País é obrigatório.'); return; }

    setSaving(true);
    setError('');
    try {
      if (isEdit) {
        await EstadoService.update(Number(id), form);
      } else {
        const res = await EstadoService.create(form);
        if (onCreated) {
          onCreated(res.data.id, res.data.nomeEstado);
          return;
        }
      }
      if (onClose) onClose();
      else navigate('/estados');
    } catch (err) {
      const axiosErr = err as AxiosError<{ message: string }>;
      if (axiosErr.response?.status === 409) {
        setError(axiosErr.response.data?.message ?? 'Sigla já cadastrada para este país.');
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
    <>
    <div className="page-container">
      <div className="page-header">
        <div className="page-title-area">
          <Map size={24} className="page-title-icon" />
          <h1 className="page-title">{isEdit ? 'Editar Estado' : 'Novo Estado'}</h1>
        </div>
      </div>

      <div className="form-card">
        <form onSubmit={handleSave} className="form-page">
          <div className="form-section">
            <h2 className="form-section-title">Dados do Estado</h2>

            <div className="form-group id-field">
              <label htmlFor="id">Código</label>
              <input id="id" type="text" readOnly value={nextId} />
            </div>

            <div className="form-group state-field">
              <label htmlFor="nomeEstado">Estado *</label>
              <input
                id="nomeEstado"
                type="text"
                placeholder="Ex: SÃO PAULO"
                value={form.nomeEstado}
                onChange={(e) => setForm({ ...form, nomeEstado: e.target.value.toUpperCase() })}
                autoFocus
              />
            </div>

            <div className="form-row">
              <div className="form-group estado-uf-field">
                <label htmlFor="uf">Sigla *</label>
                <input
                  id="uf"
                  type="text"
                  placeholder="Ex: SP"
                  maxLength={2}
                  value={form.uf}
                  onChange={(e) => setForm({ ...form, uf: e.target.value.toUpperCase() })}
                />
              </div>
              <div className="form-group lookup-code-group">
                <label>Cód.</label>
                <div style={{ display: 'flex', gap: '4px' }}>
                  <input
                    type="text"
                    value={form.idPais > 0 ? form.idPais : ''}
                    placeholder="ID"
                    readOnly
                    className="lookup-input"
                    style={{ width: '100%', textAlign: 'center' }}
                  />
                  <button
                    type="button"
                    className="btn-lookup"
                    onClick={() => setShowPaisModal(true)}
                    title="Pesquisar país"
                    style={{ padding: '4px 8px' }}
                  >
                    <Search size={16} />
                  </button>
                </div>
              </div>
              <div className="form-group estado-pais-field" style={{ flex: 1 }}>
                <label htmlFor="idPais">País *</label>
                <input
                  id="idPais"
                  type="text"
                  readOnly
                  placeholder="Selecione um país..."
                  value={nomePais}
                  className="lookup-input"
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
            <button type="button" className="btn-secondary" onClick={() => onClose ? onClose() : navigate('/estados')}>
              Cancelar
            </button>
          </div>
        </form>
      </div>
    </div>
    {showPaisModal && createPortal(
      <PaisLookupModal
        zBase={lookupZBase}
        onSelect={(paisId, paisNome) => {
          setForm(prev => ({ ...prev, idPais: paisId }));
          setNomePais(paisNome);
          setShowPaisModal(false);
        }}
        onClose={() => setShowPaisModal(false)}
      />
    , document.body)}
    </>
  );
}
