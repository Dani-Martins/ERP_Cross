import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { UnidadeMedidaService } from '../services/unidadeMedidaService';
import type { UnidadeMedidaCreate } from '../types/entities';
import type { AxiosError } from 'axios';
import '../pages/PaisesPage.css';

interface Props {
  onCreated: (id: number, nome: string, sigla?: string) => void;
  onClose: () => void;
  zBase?: number;
}

export default function UnidadeMedidaCreateModal({ onCreated, onClose, zBase = 1100 }: Props) {
  const [form, setForm] = useState<UnidadeMedidaCreate>({ nomeUnidade: '', sigla: '', ativo: true });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [nextId, setNextId] = useState('1');

  useEffect(() => {
    UnidadeMedidaService.getAll()
      .then(res => {
        const maxId = res.data.length > 0
          ? Math.max(...res.data.map((u: any) => u.id))
          : 0;
        setNextId(String(maxId + 1));
      });
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!form.nomeUnidade.trim()) { setError('Nome da unidade é obrigatório.'); return; }
    if (!form.sigla || !form.sigla.trim()) { setError('Sigla é obrigatória.'); return; }
    if (form.sigla.length < 1 || form.sigla.length > 3) { setError('Sigla deve ter entre 1 e 3 caracteres.'); return; }

    setSaving(true);
    setError('');
    try {
      const res = await UnidadeMedidaService.create(form);
      onCreated(res.data.id, res.data.nomeUnidade, res.data.sigla);
    } catch (err) {
      const axiosErr = err as AxiosError<{ message: string }>;
      if (axiosErr.response?.status === 409) {
        setError(axiosErr.response.data?.message ?? 'Unidade de medida já cadastrada.');
      } else {
        setError('Erro ao salvar. Verifique os dados e tente novamente.');
      }
      setSaving(false);
    }
  }

  return (
    <div className="modal-overlay" style={{ zIndex: zBase }} onClick={onClose}>
      <div className="modal modal-sm modal-classificacao-create" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Nova Unidade de Medida</h2>
          <button className="modal-close" onClick={onClose}><X size={18} /></button>
        </div>
        <form onSubmit={handleSave}>
          <div className="modal-form">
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
              <label htmlFor="nomeUnidade">Unidade *</label>
              <input
                id="nomeUnidade"
                type="text"
                placeholder="Ex: Quilograma"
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
            {error && <p className="form-error">{error}</p>}
          </div>
          <div className="modal-footer">
            <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Salvando...' : 'Salvar'}</button>
            <button type="button" className="btn-secondary" onClick={onClose}>Cancelar</button>
          </div>
        </form>
      </div>
    </div>
  );
}
