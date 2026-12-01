import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Star } from 'lucide-react';
import { isAxiosError } from 'axios';
import { PlanoService } from '../services/planoService';
import type { PlanoCreate } from '../types/entities';
import CurrencyInput from '../components/CurrencyInput';
import './PaisesPage.css';

const EMPTY: PlanoCreate = { nomePlano: '', duracaoMeses: 1, valor: 0, ativo: true };

export default function PlanoFormPage({ planoId, onClose }: { planoId?: number; onClose?: () => void } = {}) {
  const routeParams = useParams<{ id: string }>();
  const id = planoId?.toString() ?? routeParams.id;
  const navigate = useNavigate();
  const isEdit = Boolean(id);
  const [form, setForm] = useState<PlanoCreate>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [nextId, setNextId] = useState<number | null>(null);
  const [loadError, setLoadError] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isEdit) {
      PlanoService.getProximoId()
        .then(res => setNextId(res.data))
        .catch(() => setLoadError('Não foi possível consultar o próximo código de plano. Feche e tente novamente.'))
        .finally(() => setLoading(false));
      return;
    }
    PlanoService.getById(Number(id))
      .then(res => setForm({
        nomePlano: res.data.nomePlano, duracaoMeses: res.data.duracaoMeses,
        valor: res.data.valor, ativo: res.data.ativo,
      }))
      .catch(() => setLoadError('Não foi possível carregar o plano. Feche e tente novamente.'))
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!form.nomePlano.trim()) { setError('Nome do plano é obrigatório.'); return; }
    if (!Number.isInteger(form.duracaoMeses) || form.duracaoMeses < 1 || form.duracaoMeses > 2147483647) {
      setError('Informe uma duração válida em meses.'); return;
    }
    if (form.valor < 0 || !Number.isFinite(form.valor)) { setError('Informe um valor válido.'); return; }
    setSaving(true);
    setError('');
    try {
      if (isEdit) await PlanoService.update(Number(id), form);
      else await PlanoService.create(form);
      if (onClose) onClose();
      else navigate('/planos');
    } catch (err) {
      setError(isAxiosError<{ message: string }>(err)
        ? err.response?.data?.message ?? 'Não foi possível salvar o plano.'
        : 'Não foi possível salvar o plano.');
      setSaving(false);
    }
  }

  if (loading) return <div className="page-container"><div className="table-loading">Carregando...</div></div>;
  if (loadError) return <div className="page-container"><p className="form-error" role="alert">{loadError}</p><button className="btn-secondary" onClick={() => onClose ? onClose() : navigate('/planos')}>Fechar</button></div>;

  return (
    <div className="page-container">
      <div className="page-header"><div className="page-title-area"><Star size={24} className="page-title-icon" /><h1 className="page-title">{isEdit ? 'Editar Plano' : 'Novo Plano'}</h1></div></div>
      <div className="form-card">
        <form onSubmit={handleSave} className="form-page">
          <div className="form-section">
            <h2 className="form-section-title">Dados do Plano</h2>
            <div className="form-group id-field">
              <label htmlFor="plano-id">Código</label>
              <input id="plano-id" type="text" readOnly value={id ?? nextId ?? ''} title={isEdit ? undefined : 'Código previsto; será confirmado ao salvar.'} />
            </div>
            <div className="form-group cargo-text-field">
              <label htmlFor="nomePlano">Plano *</label>
              <input id="nomePlano" type="text" maxLength={200} placeholder="Ex: CROSSFIT MENSAL" value={form.nomePlano} onChange={e => setForm({ ...form, nomePlano: e.target.value.toUpperCase() })} autoFocus />
            </div>
            <div className="form-row plano-fields-row plano-cadastro-row">
              <div className="form-group plano-duracao-field">
                <label htmlFor="duracaoMeses">Duração (meses) *</label>
                <input id="duracaoMeses" type="number" min={1} max={2147483647} step={1} value={form.duracaoMeses} onChange={e => setForm({ ...form, duracaoMeses: Number(e.target.value) })} />
              </div>
              <div className="form-group">
                <label htmlFor="valorPlano">Valor de referência (R$)</label>
                <CurrencyInput id="valorPlano" value={form.valor} onChange={valor => setForm({ ...form, valor })} />
              </div>
            </div>
            <div className="form-group form-check"><label><input type="checkbox" checked={form.ativo} onChange={e => setForm({ ...form, ativo: e.target.checked })} /> Ativo</label></div>
          </div>
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="form-page-footer">
            <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Salvando...' : 'Salvar'}</button>
            <button type="button" className="btn-secondary" onClick={() => onClose ? onClose() : navigate('/planos')}>Cancelar</button>
          </div>
        </form>
      </div>
    </div>
  );
}
