import { useEffect, useState } from 'react';
import { X, Search } from 'lucide-react';
import { EstadoService } from '../services/estadoService';
import type { EstadoCreate } from '../types/entities';
import PaisLookupModal from './PaisLookupModal';
import '../pages/PaisesPage.css';

interface Props {
  onCreated: (id: number, nome: string) => void;
  onClose: () => void;
  zBase?: number;
}

export default function EstadoCreateModal({ onCreated, onClose, zBase = 1100 }: Props) {
  const [form, setForm] = useState<EstadoCreate>({ nomeEstado: '', uf: '', idPais: 0, ativo: true });
  const [nomePais, setNomePais] = useState('');
  const [nextId, setNextId] = useState<string>('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [showPaisModal, setShowPaisModal] = useState(false);

  useEffect(() => {
    EstadoService.getAll()
      .then((res) => {
        const maxId = res.data.length > 0 ? Math.max(...res.data.map(e => e.id)) : 0;
        setNextId(String(maxId + 1));
      })
      .catch(() => setNextId(''));
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!form.nomeEstado.trim()) { setError('Nome do estado é obrigatório.'); return; }
    if (!form.uf.trim()) { setError('UF é obrigatória.'); return; }
    if (!form.idPais) { setError('País é obrigatório.'); return; }

    setSaving(true);
    setError('');
    try {
      const res = await EstadoService.create(form);
      onCreated(res.data.id, res.data.nomeEstado);
    } catch {
      setError('Erro ao salvar. Verifique os dados e tente novamente.');
      setSaving(false);
    }
  }

  return (
    <>
      <div
        className="modal-overlay"
        style={{ zIndex: zBase }}
        onClick={onClose}
      >
        <div className="modal modal-estado modal-localizacao-create" onClick={e => e.stopPropagation()}>
          <div className="modal-header">
            <h2>Novo Estado</h2>
            <button className="modal-close" onClick={onClose}><X size={18} /></button>
          </div>
          <form onSubmit={handleSave}>
            <div className="modal-form">
              <div className="form-group id-field">
                <label>Código</label>
                <input type="text" readOnly value={nextId} />
              </div>
              <div className="form-group state-field">
                <label>Estado *</label>
                <input
                  type="text"
                  placeholder="Ex: SÃO PAULO"
                  value={form.nomeEstado}
                  onChange={e => setForm({ ...form, nomeEstado: e.target.value.toUpperCase() })}
                  autoFocus
                />
              </div>
              <div className="form-row">
                <div className="form-group estado-uf-field">
                  <label>Sigla *</label>
                  <input
                    type="text"
                    placeholder="Ex: SP"
                    maxLength={2}
                    value={form.uf}
                    onChange={e => setForm({ ...form, uf: e.target.value.toUpperCase() })}
                  />
                </div>
                <div className="form-group lookup-code-group">
                  <label htmlFor="estado-create-pais-id">Cód.</label>
                  <div style={{ display: 'flex', gap: '4px' }}>
                    <input
                      id="estado-create-pais-id"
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
                <div className="form-group estado-pais-field">
                  <label htmlFor="estado-create-pais-nome">País *</label>
                  <input
                    id="estado-create-pais-nome"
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
                    onChange={e => setForm({ ...form, ativo: e.target.checked })}
                  />
                  Ativo
                </label>
              </div>
              {error && <p className="form-error">{error}</p>}
            </div>
            <div className="modal-footer">
              <button type="submit" className="btn-primary" disabled={saving}>
                {saving ? 'Salvando...' : 'Salvar'}
              </button>
              <button type="button" className="btn-secondary" onClick={onClose}>Cancelar</button>
            </div>
          </form>
        </div>
      </div>
      {showPaisModal && (
        <PaisLookupModal
          zBase={zBase + 100}
          onSelect={(paisId, paisNome) => {
            setForm(prev => ({ ...prev, idPais: paisId }));
            setNomePais(paisNome);
            setShowPaisModal(false);
          }}
          onClose={() => setShowPaisModal(false)}
        />
      )}
    </>
  );
}
