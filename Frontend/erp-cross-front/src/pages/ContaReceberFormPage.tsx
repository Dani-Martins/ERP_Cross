import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate, useParams } from 'react-router-dom';
import { TrendingUp, Search } from 'lucide-react';
import { ContaReceberService } from '../services/contasService';
import { ClienteService } from '../services/clienteService';
import { FormaPagamentoService } from '../services/formaPagamentoService';
import type { ContaReceberCreate, ContaReceberParcelasCreate, ClienteView, FormaPagamentoView } from '../types/entities';
import type { AxiosError } from 'axios';
import CurrencyInput from '../components/CurrencyInput';
import ClienteLookupModal from '../components/ClienteLookupModal';
import FormaPagamentoLookupModal from '../components/FormaPagamentoLookupModal';
import './PaisesPage.css';

const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().substring(0, 10);

type ParcelaRow = { dataRecebimento?: string; percentual: number };

function percentuaisIguais(n: number) {
  const base = Math.floor((100 / n) * 100) / 100;
  return Array.from({ length: n }, (_, i) => i === n - 1
    ? Math.round((100 - base * (n - 1)) * 100) / 100
    : base);
}

function addDays(iso: string, days: number) {
  const date = new Date(`${iso}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().substring(0, 10);
}

const EMPTY: ContaReceberCreate = {
  numeroNota: '', modelo: '', serie: '', clienteId: 0,
  numParcela: 1, valorParcela: 0,
  dataEmissao: today(), dataVencimento: today(),
  juros: 0, multa: 0, desconto: 0,
  status: 'ABERTO', ativo: true,
};

function fmtMoeda(value: number) {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export default function ContaReceberFormPage({ contaId, onClose }: { contaId?: number; onClose?: () => void } = {}) {
  const routeParams = useParams<{ id: string }>();
  const id = contaId?.toString() ?? routeParams.id;
  const navigate = useNavigate();
  const isEdit = Boolean(id);

  const [form, setForm] = useState<ContaReceberCreate>(EMPTY);
  const [parcelas, setParcelas] = useState<ParcelaRow[]>([{ percentual: 100 }]);
  const [valorTotal, setValorTotal] = useState(0);
  const [vencPrimeira, setVencPrimeira] = useState<string | null>(null);
  const [selectedCliente, setSelectedCliente] = useState<ClienteView | null>(null);
  const [selectedForma, setSelectedForma] = useState<FormaPagamentoView | null>(null);
  const [clientes, setClientes] = useState<ClienteView[]>([]);
  const [formas, setFormas] = useState<FormaPagamentoView[]>([]);
  const [showClienteLookup, setShowClienteLookup] = useState(false);
  const [showFormaLookup, setShowFormaLookup] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [nextId, setNextId] = useState('1');

  useEffect(() => {
    if (!isEdit) {
      ContaReceberService.getAll()
        .then(res => {
          const maxId = res.data.length > 0
            ? Math.max(...res.data.map(c => c.id))
            : 0;
          setNextId(String(maxId + 1));
        })
        .catch(() => setNextId('1'));
    }
    Promise.all([
      ClienteService.getAll().then(r => setClientes(r.data.filter(c => c.ativo))),
      FormaPagamentoService.getAll().then(r => setFormas(r.data.filter(f => f.ativo))),
    ]).then(() => {
      if (isEdit) {
        ContaReceberService.getById(Number(id)).then(r => {
          const c = r.data;
          setForm({
            numeroNota: c.numeroNota ?? '', modelo: c.modelo ?? '', serie: c.serie ?? '',
            clienteId: c.clienteId, numParcela: c.numParcela, valorParcela: c.valorParcela,
            dataEmissao: isoDate(c.dataEmissao), dataVencimento: isoDate(c.dataVencimento),
            dataRecebimento: c.dataRecebimento ? isoDate(c.dataRecebimento) : undefined,
            valorRecebido: c.valorRecebido, juros: c.juros, multa: c.multa, desconto: c.desconto,
            status: c.status, ativo: c.ativo, formaPagamentoId: c.formaPagamentoId, observacao: c.observacao,
          });
          setClientes(prev => {
            const found = prev.find(x => x.id === c.clienteId);
            if (found) setSelectedCliente(found);
            return prev;
          });
          setFormas(prev => {
            const found = prev.find(x => x.id === c.formaPagamentoId);
            if (found) setSelectedForma(found);
            return prev;
          });
          setNextId(String(c.id));
        }).catch(() => navigate('/contas-receber'));
      }
    }).finally(() => setLoading(false));
  }, [id, isEdit, navigate]);

  function isoDate(s: string) {
    if (!s) return today();
    const parts = s.split('/');
    if (parts.length === 3) return `${parts[2]}-${parts[1]}-${parts[0]}`;
    return s.substring(0, 10);
  }

  const primeiroVencimento = vencPrimeira ?? (parcelas.length > 1 ? addDays(form.dataEmissao, 30) : form.dataEmissao);
  const vencimentos = parcelas.map((_, index) => addDays(primeiroVencimento, 30 * index));
  const valoresParcelas = parcelas.reduce<number[]>((values, parcela, index) => {
    const accumulated = values.reduce((sum, value) => sum + value, 0);
    const amount = index === parcelas.length - 1
      ? Math.round((valorTotal - accumulated) * 100) / 100
      : Math.round(valorTotal * parcela.percentual) / 100;
    values.push(amount);
    return values;
  }, []);

  const valoresNoPrazo = valoresParcelas.map((valor, index) =>
    Math.round(valor * Math.pow(1 + form.juros / 100, index) * (1 - form.desconto / 100) * 100) / 100);
  const valoresExibidos = valoresNoPrazo.map((valor, index) => {
    const dataRecebimento = parcelas[index].dataRecebimento;
    if (!dataRecebimento) return valor;
    const diasAtraso = Math.round((Date.parse(dataRecebimento) - Date.parse(vencimentos[index])) / 86400000);
    if (diasAtraso <= 0) return valor;
    const semDesconto = form.desconto < 100 ? valor / (1 - form.desconto / 100) : valor;
    return Math.round(semDesconto * (1 + form.multa / 100) * 100) / 100;
  });
  const valorTotalRecebimentos = valoresExibidos.reduce((total, valor) => total + valor, 0);

  function setQtdParcelas(qtd: number) {
    const count = Math.min(99, Math.max(1, Math.trunc(qtd) || 1));
    setForm(current => ({ ...current, numParcela: count }));
    setParcelas(current => percentuaisIguais(count).map((percentual, index) => ({
      dataRecebimento: current[index]?.dataRecebimento,
      percentual,
    })));
  }

  function updateParcela(index: number, patch: Partial<ParcelaRow>) {
    setParcelas(current => current.map((parcela, itemIndex) => itemIndex === index ? { ...parcela, ...patch } : parcela));
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();

    setSaving(true);
    setError('');
    try {
      if (isEdit) {
        if (!form.clienteId) { setError('Selecione o Cliente.'); setSaving(false); return; }
        if (!form.numeroNota.trim()) { setError('Número da nota é obrigatório.'); setSaving(false); return; }
        if (form.valorParcela <= 0) { setError('Valor da parcela deve ser maior que zero.'); setSaving(false); return; }
        await ContaReceberService.update(Number(id), { ...form, formaPagamentoId: selectedForma?.id });
      } else {
        if (!form.clienteId) { setError('Selecione o Cliente.'); setSaving(false); return; }
        if (!form.numeroNota.trim() || !form.modelo.trim() || !form.serie.trim()) { setError('Número, modelo e série são obrigatórios.'); setSaving(false); return; }
        if (valorTotal <= 0) { setError('Informe um valor total maior que zero.'); setSaving(false); return; }
        if (!selectedForma) { setError('Selecione a Forma de Pagamento.'); setSaving(false); return; }

        const payload: ContaReceberParcelasCreate = {
          numeroNota: form.numeroNota,
          modelo: form.modelo,
          serie: form.serie,
          clienteId: form.clienteId,
          dataEmissao: form.dataEmissao,
          formaPagamentoId: selectedForma.id,
          juros: form.juros,
          multa: form.multa,
          desconto: form.desconto,
          observacao: form.observacao,
          parcelas: parcelas.map((parcela, index) => ({
            numParcela: index + 1,
            dataVencimento: vencimentos[index],
            valorParcela: valoresNoPrazo[index],
            dataRecebimento: parcela.dataRecebimento,
          })),
        };
        await ContaReceberService.createParcelas(payload);
      }
      if (onClose) onClose();
      else navigate('/contas-receber');
    } catch (err) {
      const axiosErr = err as AxiosError<{ message: string }>;
      setError(axiosErr.response?.data?.message ?? 'Erro ao salvar. Verifique os dados e tente novamente.');
      setSaving(false);
    }
  }

  if (loading) return <div className="page-container"><div className="table-loading">Carregando...</div></div>;

  return (
    <>
      <div className="page-container">
        <div className="page-header">
          <div className="page-title-area">
            <TrendingUp size={24} className="page-title-icon" />
            <h1 className="page-title">{isEdit ? 'Editar Conta a Receber' : 'Nova Conta a Receber'}</h1>
          </div>
        </div>

        <div className="form-card">
          <form onSubmit={handleSave} className="form-page">

            {!isEdit ? (
              /* ───── MODO CRIAÇÃO ───── */
              <>
                <div className="form-section">
                  <h2 className="form-section-title">Dados do Documento</h2>
                  <div className="form-group id-field">
                    <label htmlFor="id">Código</label>
                    <input id="id" type="text" readOnly value={nextId} />
                  </div>
                  <div className="form-row nota-identificacao-row">
                    <div className="form-group">
                      <label htmlFor="numeroNota">Número da Nota *</label>
                      <input id="numeroNota" type="text" inputMode="numeric" maxLength={9} value={form.numeroNota}
                        onChange={e => setForm({ ...form, numeroNota: e.target.value.replace(/\D/g, '').slice(0, 9) })} />
                    </div>
                    <div className="form-group">
                      <label htmlFor="modelo">Modelo *</label>
                      <input id="modelo" type="text" inputMode="numeric" maxLength={5} value={form.modelo}
                        onChange={e => setForm({ ...form, modelo: e.target.value.replace(/\D/g, '').slice(0, 5) })} />
                    </div>
                    <div className="form-group">
                      <label htmlFor="serie">Série *</label>
                      <input id="serie" type="text" inputMode="numeric" maxLength={5} value={form.serie}
                        onChange={e => setForm({ ...form, serie: e.target.value.replace(/\D/g, '').slice(0, 5) })} />
                    </div>
                    <div className="form-group data-emissao-field">
                      <label htmlFor="dataEmissao">Data de Emissão *</label>
                      <input id="dataEmissao" type="date" value={form.dataEmissao}
                        max={today()} onChange={e => { setForm({ ...form, dataEmissao: e.target.value }); setVencPrimeira(null); }} />
                    </div>
                  </div>
                </div>

                <div className="form-section">
                  <h2 className="form-section-title">Cliente e Forma de Pagamento</h2>
                  <div className="conta-lookups">
                    <div className="form-row conta-lookup-row">
                      <div className="form-group lookup-code-group">
                        <label>Cód.</label>
                        <div style={{ display: 'flex', gap: '4px' }}>
                          <input type="text" value={form.clienteId || ''} placeholder="ID" readOnly className="lookup-input" style={{ width: '100%', textAlign: 'center' }} />
                          <button type="button" className="btn-lookup" onClick={() => setShowClienteLookup(true)} title="Pesquisar cliente" style={{ padding: '4px 8px' }}>
                            <Search size={16} />
                          </button>
                        </div>
                      </div>
                      <div className="form-group">
                        <label>Cliente *</label>
                        <input type="text" readOnly className="lookup-input" value={selectedCliente?.nome ?? ''} placeholder="Selecione um cliente..." />
                      </div>
                    </div>

                    <div className="form-row conta-lookup-row">
                      <div className="form-group lookup-code-group">
                        <label>Cód.</label>
                        <div style={{ display: 'flex', gap: '4px' }}>
                          <input type="text" value={selectedForma?.id ?? ''} placeholder="ID" readOnly className="lookup-input" style={{ width: '100%', textAlign: 'center' }} />
                          <button type="button" className="btn-lookup" onClick={() => setShowFormaLookup(true)} title="Pesquisar forma de pagamento" style={{ padding: '4px 8px' }}>
                            <Search size={16} />
                          </button>
                        </div>
                      </div>
                      <div className="form-group">
                        <label>Forma de Pagamento *</label>
                        <input type="text" readOnly className="lookup-input" value={selectedForma?.nomeFormaPagamento ?? ''} placeholder="Selecione uma forma de pagamento..." />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="form-section">
                  <h2 className="form-section-title">Valor da Venda</h2>
                  <div className="form-row conta-valores-row">
                    <div className="form-group">
                      <label>Valor Total *</label>
                      <CurrencyInput value={valorTotal} onChange={setValorTotal} />
                    </div>
                    <div className="form-group">
                      <label htmlFor="numParcela">Nº de Parcelas *</label>
                      <input id="numParcela" type="number" min={1} max={99} step={1} value={form.numParcela}
                        onChange={e => setQtdParcelas(Number(e.target.value))} />
                    </div>
                  </div>
                </div>

                <div className="form-section">
                  <h2 className="form-section-title">Taxas</h2>
                  <div className="form-row condicao-taxas-row">
                    <div className="form-group">
                      <label htmlFor="taxaJuros">Juros por parcela (%)</label>
                      <input id="taxaJuros" type="number" min={0} step={0.01} placeholder="0,00"
                        value={form.juros} onChange={e => setForm({ ...form, juros: Number(e.target.value) })} />
                    </div>
                    <div className="form-group">
                      <label htmlFor="multa">Multa por atraso (%)</label>
                      <input id="multa" type="number" min={0} step={0.01} placeholder="0,00"
                        value={form.multa} onChange={e => setForm({ ...form, multa: Number(e.target.value) })} />
                    </div>
                    <div className="form-group">
                      <label htmlFor="desconto">Desconto pontualidade (%)</label>
                      <input id="desconto" type="number" min={0} max={100} step={0.01} placeholder="0,00"
                        value={form.desconto} onChange={e => setForm({ ...form, desconto: Number(e.target.value) })} />
                    </div>
                  </div>
                </div>

                <div className="form-section">
                  <h2 className="form-section-title">Parcelas</h2>
                  <p className="form-hint">Preencha a data de recebimento apenas nas parcelas que já foram recebidas.</p>
                  <table className="data-table conta-parcelas-table" style={{ marginTop: 12 }}>
                    <thead><tr><th>Parcela</th><th>Vencimento</th><th>Valor</th><th>Data de Recebimento</th></tr></thead>
                    <tbody>
                      {parcelas.map((parcela, index) => (
                        <tr key={index}>
                          <td>{index + 1}/{parcelas.length}</td>
                          <td>
                            <div className="form-group">
                              <input type="date" value={vencimentos[index]} disabled={index > 0}
                                onChange={e => e.target.value && setVencPrimeira(e.target.value)} />
                            </div>
                          </td>
                          <td>{fmtMoeda(valoresExibidos[index] ?? 0)}</td>
                          <td>
                            <div className="form-group">
                              <input type="date" value={parcela.dataRecebimento ?? ''} max={today()}
                                onChange={e => updateParcela(index, { dataRecebimento: e.target.value || undefined })} />
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <div style={{
                    backgroundColor: 'var(--bg-secondary)',
                    padding: '20px',
                    borderRadius: '4px',
                    marginBottom: '20px'
                  }}>
                    <div style={{
                      fontSize: '1.1em',
                      fontWeight: '700',
                      color: 'var(--text-secondary)',
                      display: 'flex',
                      justifyContent: 'flex-end',
                      alignItems: 'center',
                      gap: '12px'
                    }}>
                      <span>Total:</span>
                      <span style={{ fontSize: '1.4em', fontWeight: '800', color: 'var(--text-primary)' }}>
                        {fmtMoeda(valorTotalRecebimentos)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="form-section">
                  <h2 className="form-section-title">Observações</h2>
                  <div className="form-group">
                    <textarea rows={3} placeholder="Observações adicionais..." value={form.observacao ?? ''}
                      onChange={e => setForm({ ...form, observacao: e.target.value.toUpperCase() || undefined })} style={{ resize: 'vertical' }} />
                  </div>
                </div>
              </>
            ) : (
              /* ───── MODO EDIÇÃO ───── */
              <>
                <div className="form-section">
                  <h2 className="form-section-title">Dados do Documento</h2>

                  <div className="form-group id-field">
                    <label htmlFor="id">Código</label>
                    <input id="id" type="text" readOnly value={nextId} />
                  </div>

                  <div className="form-group">
                    <label>Cliente *</label>
                    <div className="lookup-field">
                      <input type="text" readOnly className="lookup-input"
                        value={selectedCliente?.nome ?? ''}
                        placeholder="Selecione o cliente..." />
                      <button type="button" className="btn-lookup"
                        onClick={() => setShowClienteLookup(true)}>
                        <Search size={15} />
                      </button>
                    </div>
                  </div>

                  <div className="form-row nota-identificacao-row">
                    <div className="form-group">
                      <label htmlFor="numeroNota">Número da Nota *</label>
                      <input id="numeroNota" type="text" inputMode="numeric" maxLength={9}
                        value={form.numeroNota}
                        onChange={e => setForm({ ...form, numeroNota: e.target.value.replace(/\D/g, '').slice(0, 9) })} />
                    </div>
                    <div className="form-group">
                      <label htmlFor="modelo">Modelo</label>
                      <input id="modelo" type="text" inputMode="numeric" maxLength={5}
                        value={form.modelo}
                        onChange={e => setForm({ ...form, modelo: e.target.value.replace(/\D/g, '').slice(0, 5) })} />
                    </div>
                    <div className="form-group">
                      <label htmlFor="serie">Série</label>
                      <input id="serie" type="text" inputMode="numeric" maxLength={5}
                        value={form.serie}
                        onChange={e => setForm({ ...form, serie: e.target.value.replace(/\D/g, '').slice(0, 5) })} />
                    </div>
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label htmlFor="numParcela">Nº Parcela</label>
                      <input id="numParcela" type="number" min={1} max={99} step={1} className="conta-numero-parcela"
                        value={form.numParcela}
                        onChange={e => setForm({ ...form, numParcela: Math.min(99, Math.max(1, Math.trunc(Number(e.target.value)) || 1)) })} />
                    </div>
                    <div className="form-group">
                      <label htmlFor="dataEmissao">Data de Emissão *</label>
                      <input id="dataEmissao" type="date"
                        value={form.dataEmissao}
                        onChange={e => setForm({ ...form, dataEmissao: e.target.value })} />
                    </div>
                    <div className="form-group">
                      <label htmlFor="dataVencimento">Data de Vencimento *</label>
                      <input id="dataVencimento" type="date"
                        value={form.dataVencimento}
                        onChange={e => setForm({ ...form, dataVencimento: e.target.value })} />
                    </div>
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label>Valor da Parcela *</label>
                      <CurrencyInput value={form.valorParcela} onChange={v => setForm({ ...form, valorParcela: v })} />
                    </div>
                    <div className="form-group">
                      <label>Forma de Pagamento</label>
                      <div className="lookup-field">
                        <input type="text" readOnly className="lookup-input"
                          value={selectedForma?.nomeFormaPagamento ?? ''}
                          placeholder="Selecione a forma..." />
                        <button type="button" className="btn-lookup"
                          onClick={() => setShowFormaLookup(true)}>
                          <Search size={15} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="form-section">
                  <h2 className="form-section-title">Taxas</h2>
                  <div className="form-row condicao-taxas-row">
                    <div className="form-group">
                      <label>Juros por parcela (%)</label>
                      <input type="number" min={0} step={0.01} value={form.juros}
                        onChange={e => setForm({ ...form, juros: Number(e.target.value) })} />
                    </div>
                    <div className="form-group">
                      <label>Multa por atraso (%)</label>
                      <input type="number" min={0} step={0.01} value={form.multa}
                        onChange={e => setForm({ ...form, multa: Number(e.target.value) })} />
                    </div>
                    <div className="form-group">
                      <label>Desconto pontualidade (%)</label>
                      <input type="number" min={0} max={100} step={0.01} value={form.desconto}
                        onChange={e => setForm({ ...form, desconto: Number(e.target.value) })} />
                    </div>
                  </div>
                </div>

                <div className="form-section">
                  <h2 className="form-section-title">Observações</h2>
                  <div className="form-group">
                    <textarea rows={3} placeholder="Observações adicionais..."
                      value={form.observacao ?? ''}
                      onChange={e => setForm({ ...form, observacao: e.target.value.toUpperCase() || undefined })}
                      style={{ resize: 'vertical' }}
                    />
                  </div>
                </div>
              </>
            )}

            {error && <p className="form-error">{error}</p>}

            <div className="form-page-footer">
              <button type="submit" className="btn-primary" disabled={saving}>
                {saving ? 'Salvando...' : 'Salvar'}
              </button>
              <button type="button" className="btn-secondary" onClick={() => onClose ? onClose() : navigate('/contas-receber')}>
                Cancelar
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Lookup — Cliente */}
      {showClienteLookup && createPortal(
        <ClienteLookupModal
          onClose={() => setShowClienteLookup(false)}
          onSelect={async (id) => {
            try {
              const cliente = clientes.find(c => c.id === id) ?? (await ClienteService.getById(id)).data;
              setSelectedCliente(cliente);
              setForm(prev => ({ ...prev, clienteId: id }));
              setShowClienteLookup(false);
            } catch {
              setError('Não foi possível carregar o cliente selecionado.');
              setShowClienteLookup(false);
            }
          }}
        />
      , document.body)}

      {/* Lookup — Forma de Pagamento */}
      {showFormaLookup && createPortal(
        <FormaPagamentoLookupModal
          onClose={() => setShowFormaLookup(false)}
          onSelect={async (id) => {
            try {
              const forma = formas.find(f => f.id === id) ?? (await FormaPagamentoService.getById(id)).data;
              setSelectedForma(forma);
              setForm(prev => ({ ...prev, formaPagamentoId: id }));
              setShowFormaLookup(false);
            } catch {
              setError('Não foi possível carregar a forma de pagamento selecionada.');
              setShowFormaLookup(false);
            }
          }}
        />
      , document.body)}
    </>
  );
}


