import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate, useParams } from 'react-router-dom';
import type { AxiosError } from 'axios';
import { Car, Search } from 'lucide-react';
import { VeiculoService } from '../services/veiculoService';
import { TransportadoraService } from '../services/transportadoraService';
import type { VeiculoCreate } from '../types/entities';
import TransportadoraLookupModal from '../components/TransportadoraLookupModal';
import './PaisesPage.css';

const EMPTY: VeiculoCreate = {
  placa: '',
  modelo: '',
  marca: '',
  ano: new Date().getFullYear(),
  descricao: '',
  transportadoraId: 0,
  ativo: true,
};

export default function VeiculoFormPage({ veiculoId, onClose, onCreated, onDraft, nomeTransportadoraPendente, defaultTransportadoraId = 0, lookupZBase = 1001 }: {
  veiculoId?: number;
  onClose?: () => void;
  onCreated?: (id: number, placa: string, modelo: string, marca: string, ano: number | null) => void;
  onDraft?: (veiculo: VeiculoCreate) => string | undefined;
  nomeTransportadoraPendente?: string;
  defaultTransportadoraId?: number;
  lookupZBase?: number;
} = {}) {
  const routeParams = useParams<{ id: string }>();
  const id = onCreated || onDraft ? undefined : veiculoId?.toString() ?? routeParams.id;
  const navigate = useNavigate();
  const isEdit = !!id;

  const [form, setForm] = useState<VeiculoCreate>({ ...EMPTY, transportadoraId: defaultTransportadoraId });
  const [nomeTransportadora, setNomeTransportadora] = useState('');
  const [transportadoraFixa, setTransportadoraFixa] = useState(defaultTransportadoraId > 0);
  const [showTransportadoraModal, setShowTransportadoraModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [nextId, setNextId] = useState<string>('');
  useEffect(() => {
    if (!isEdit) {
      VeiculoService.getAll()
        .then((res) => {
          const maxId = res.data.length > 0 ? Math.max(...res.data.map(v => v.id)) : 0;
          setNextId(String(maxId + 1));
        })
        .catch(() => setNextId(''))
        .finally(() => setLoading(false));
      return;
    }

    VeiculoService.getById(Number(id))
      .then(res => {
        const v = res.data;
        setTransportadoraFixa(v.transportadoraId > 0);
        setForm({
          placa: v.placa,
          modelo: v.modelo,
          marca: v.marca,
          ano: v.ano,
          descricao: v.descricao ?? '',
          transportadoraId: v.transportadoraId,
          ativo: v.ativo,
        });
        setNextId(String(v.id));
      })
      .catch(() => navigate('/veiculos'))
      .finally(() => setLoading(false));
  }, [id, isEdit, navigate]);

  useEffect(() => {
    let active = true;
    if (form.transportadoraId > 0) {
      TransportadoraService.getById(form.transportadoraId)
        .then(res => { if (active) setNomeTransportadora(res.data.nome); })
        .catch(() => { if (active) setError('Não foi possível carregar a transportadora.'); });
    } else {
      setNomeTransportadora('');
    }
    return () => { active = false; };
  }, [form.transportadoraId]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();

  if (!form.placa.trim()) {

    setError('A placa é obrigatória.');

    return;

  }

  if (!form.modelo.trim()) {

    setError('O modelo é obrigatório.');

    return;

  }

  if (!form.marca.trim()) {

    setError('A marca é obrigatória.');

    return;

  }

  if (!form.ano || !Number.isInteger(form.ano) || form.ano < 1900 || form.ano > new Date().getFullYear() + 1) {
    setError('Ano deve estar entre 1900 e ' + (new Date().getFullYear() + 1) + '.');
    return;
  }

  if (!form.transportadoraId && !onDraft) {
    setError('Transportadora é obrigatória.');
    return;
  }

  if (onDraft) {
    const erro = onDraft(form);
    if (erro) setError(erro);
    return;
  }

  setSaving(true);

  setError('');

  try {

    if (isEdit) {

      await VeiculoService.update(
        Number(id),
        form
      );

    } else {

      const res = await VeiculoService.create(form);
      if (onCreated) {
        onCreated(res.data.id, res.data.placa, res.data.modelo, res.data.marca, res.data.ano);
        return;
      }

    }

    if (onClose) onClose();
    else navigate('/veiculos');

  } catch (err) {

    const axiosErr =
      err as AxiosError<{ message: string }>;

    setError(

      axiosErr.response?.data?.message ??

      'Erro ao salvar o veículo.'

    );

    setSaving(false);

  }

}

if (loading) {

  return (

    <div className="page-container">

      <div className="table-loading">

        Carregando...

      </div>

    </div>

  );

}
return (
  <>
  <div className="page-container">

    <div className="page-header">

      <div className="page-title-area">

        <Car
          size={24}
          className="page-title-icon"
        />

        <h1 className="page-title">

          {isEdit
            ? 'Editar Veículo'
            : 'Novo Veículo'}

        </h1>

      </div>

    </div>

    <div className="form-card">

      <form
        onSubmit={handleSave}
        className="form-page"
      >

        {/* Dados do Veículo */}

        <div className="form-section">

          <h2 className="form-section-title">
            Dados do Veículo
          </h2>

          <div className="form-group id-field">
            <label htmlFor="id">Código</label>
            <input id="id" type="text" readOnly value={nextId} />
          </div>

          <div className="form-row form-row-2 veiculo-dados-row veiculo-placa-ano-row">

            <div className="form-group">

              <label>Placa *</label>

              <input
                type="text"
                value={form.placa}
                maxLength={8}
                onChange={e =>
                  setForm({
                    ...form,
                    placa: e.target.value.toUpperCase()
                  })
                }
              />

            </div>

            <div className="form-group">

              <label>Ano *</label>

              <input
                type="number"
                min={1900}
                max={new Date().getFullYear() + 1}
                value={form.ano}
                onChange={e =>
                  setForm({
                    ...form,
                    ano: Number(e.target.value)
                  })
                }
              />

            </div>

          </div>

          <div className="form-row form-row-2 veiculo-dados-row">

            <div className="form-group">

              <label>Modelo *</label>

              <input
                type="text"
                value={form.modelo}
                onChange={e =>
                  setForm({
                    ...form,
                    modelo: e.target.value.toUpperCase()
                  })
                }
              />

            </div>

            <div className="form-group">

              <label>Marca *</label>

              <input
                type="text"
                value={form.marca}
                onChange={e =>
                  setForm({
                    ...form,
                    marca: e.target.value.toUpperCase()
                  })
                }
              />

            </div>

          </div>

          <div className="form-row produto-classificacao-row veiculo-transportadora-row">
            <div className="form-group lookup-code-group">
              <label>Cód.</label>
              <div className="lookup-field">
                <input type="text" readOnly value={form.transportadoraId || ''} placeholder={onDraft ? 'Após salvar' : 'ID'} className="lookup-input" />
                <button type="button" className="btn-lookup" title="Pesquisar transportadora"
                  disabled={transportadoraFixa || !!onDraft} onClick={() => setShowTransportadoraModal(true)}>
                  <Search size={16} />
                </button>
              </div>
            </div>
            <div className="form-group produto-classificacao-value-field">
              <label>Transportadora *</label>
              <input type="text" readOnly value={onDraft ? (nomeTransportadoraPendente || 'Transportadora em cadastro') : nomeTransportadora} placeholder="Selecione uma transportadora..." className="lookup-input" />
            </div>
          </div>

          <div className="form-group">

            <label>Descrição</label>

            <textarea
              rows={3}
              value={form.descricao ?? ''}
              onChange={e =>
                setForm({
                  ...form,
                  descricao: e.target.value.toUpperCase()
                })
              }
            />

          </div>

        </div>
                {/* Situação */}

        <div className="form-section">

          <h2 className="form-section-title">
            Situação
          </h2>

          <div className="form-group checkbox-group">

            <label>

              <input
                type="checkbox"
                checked={form.ativo}
                onChange={e =>
                  setForm({
                    ...form,
                    ativo: e.target.checked
                  })
                }
              />

              Ativo

            </label>

          </div>

        </div>

        {error && (

          <div className="form-error">

            {error}

          </div>

        )}

        {onDraft && <small>O veículo será salvo junto com a transportadora.</small>}

        <div className="form-page-footer">

          <button
            type="submit"
            className="btn-primary"
            disabled={saving}
          >
            {saving
              ? 'Salvando...'
              : 'Salvar'}
          </button>

          <button
            type="button"
            className="btn-secondary"
            onClick={() => onClose ? onClose() : navigate('/veiculos')}
          >
            Cancelar
          </button>

        </div>

      </form>

    </div>

  </div>

  {showTransportadoraModal && createPortal(
    <TransportadoraLookupModal
      zBase={lookupZBase}
      onClose={() => setShowTransportadoraModal(false)}
      onSelect={(id, nome) => {
        setForm(prev => ({ ...prev, transportadoraId: id }));
        setNomeTransportadora(nome);
        setShowTransportadoraModal(false);
      }}
    />, document.body)}
  </>
);
}