import { useEffect, useRef, useState } from 'react';
import { TrendingUp, Eye, CheckCircle, Plus, Search, X } from 'lucide-react';
import { ContaReceberService } from '../services/contasService';
import type { ContaReceberView } from '../types/entities';
import ContaReceberFormPage from './ContaReceberFormPage';
import ContaReceberViewPage from './ContaReceberViewPage';
import './PaisesPage.css';

function fmtMoeda(v: number) {
  return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function fmtData(s?: string | null) {
  if (!s) return '—';
  const parts = s.split('/');
  if (parts.length === 3) return `${parts[0]}/${parts[1]}/${parts[2]}`;
  return s.substring(0, 10).split('-').reverse().join('/');
}

function hojeLocal() {
  return new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().substring(0, 10);
}

function chaveConta(c: ContaReceberView) {
  return c.matriculaId != null ? `matricula:${c.matriculaId}` :
    c.notaVendaId != null ? `venda:${c.notaVendaId}` : `manual:${c.numeroNota}|${c.modelo}|${c.serie}|${c.clienteId}`;
}

export default function ContasReceberPage() {
  const [contas, setContas] = useState<ContaReceberView[]>([]);
  const [busca, setBusca] = useState('');
  const [filterStatus, setFilterStatus] = useState<'todos' | 'abertos' | 'pagos' | 'cancelados'>('todos');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [loadWarning, setLoadWarning] = useState('');
  const loadId = useRef(0);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [viewingId, setViewingId] = useState<number | null>(null);
  const [paymentAction, setPaymentAction] = useState<ContaReceberView | null>(null);
  const [paymentActioning, setPaymentActioning] = useState(false);
  const [paymentError, setPaymentError] = useState('');
  const [paymentQuote, setPaymentQuote] = useState<{ data: string; valor: number } | null>(null);
  const [loadingQuote, setLoadingQuote] = useState(false);

  async function load() {
    const requestId = ++loadId.current;
    setLoading(true);
    setLoadError('');
    try {
      const sincronizacao = await ContaReceberService.sincronizarNotasVenda();
      const res = await ContaReceberService.getAll();
      if (requestId !== loadId.current) return;
      setContas(res.data);
      setLoadWarning(sincronizacao.data.notasPendentes.length
        ? `Notas com contas de origem não identificada, preservadas sem sincronização: ${sincronizacao.data.notasPendentes.join(', ')}.`
        : '');
    } catch {
      if (requestId === loadId.current) setLoadError('Não foi possível sincronizar ou carregar as contas a receber.');
    } finally {
      if (requestId === loadId.current) setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  useEffect(() => {
    if (!paymentAction) return;
    let active = true;
    const data = hojeLocal();
    setPaymentQuote(null);
    setPaymentError('');
    setLoadingQuote(true);
    ContaReceberService.valorRecebimento(paymentAction.id, data)
      .then(res => { if (active) setPaymentQuote({ data, valor: res.data.valor }); })
      .catch(() => { if (active) setPaymentError('Não foi possível calcular o valor para recebimento. Feche e tente novamente.'); })
      .finally(() => { if (active) setLoadingQuote(false); });
    return () => { active = false; };
  }, [paymentAction]);

  function closeCreateModal() {
    setShowCreateModal(false);
    void load();
  }

  function closeViewModal() {
    setViewingId(null);
    void load();
  }

  const filtradas = contas.filter(c => {
    if (!c.ativo) return false;
    const matchStatus =
      filterStatus === 'todos' ? true :
      filterStatus === 'pagos' ? (c.status === 'PAGO' || c.status === 'RECEBIDO') :
      filterStatus === 'cancelados' ? c.status === 'CANCELADO' :
      c.status !== 'PAGO' && c.status !== 'RECEBIDO' && c.status !== 'CANCELADO';
    const matchBusca = !busca ||
      c.id.toString().includes(busca) ||
      (c.matriculaId != null && c.matriculaId.toString().includes(busca)) ||
      (c.nomeCliente ?? '').toLowerCase().includes(busca.toLowerCase()) ||
      (c.numeroNota ?? '').toLowerCase().includes(busca.toLowerCase());
    return matchStatus && matchBusca;
  });

  const totaisParcelasPorNota = contas.reduce((totais, conta) => {
    const chave = chaveConta(conta);
    totais.set(chave, (totais.get(chave) ?? 0) + 1);
    return totais;
  }, new Map<string, number>());
  const notasComLacunas = new Set(
    contas.filter(conta => conta.numParcela > (totaisParcelasPorNota.get(chaveConta(conta)) ?? 0)).map(chaveConta),
  );

  async function handlePayment() {
    if (!paymentAction || !paymentQuote) return;
    if (paymentQuote.data !== hojeLocal()) {
      setPaymentError('A data mudou. Feche e abra a confirmação novamente.');
      return;
    }
    setPaymentActioning(true);
    try {
      await ContaReceberService.receber(paymentAction.id, paymentQuote.data, paymentQuote.valor);
      setPaymentAction(null);
      await load();
    } catch (err) {
      const apiError = err as { response?: { data?: { message?: string } } };
      setPaymentError(apiError.response?.data?.message ?? 'Não foi possível registrar o recebimento. A parcela pode já estar encerrada.');
    } finally {
      setPaymentActioning(false);
    }
  }

  return (
    <>
      <div className="page-container">
        <div className="page-header">
          <div className="page-title-area">
            <TrendingUp size={24} className="page-title-icon" />
            <h1 className="page-title">Contas a Receber</h1>
            <span className="page-badge">{loading || loadError ? '—' : filtradas.length}</span>
          </div>
          <div className="page-actions">
            <div className="filter-select-group">
              <label>Status:</label>
              <select value={filterStatus} onChange={e => setFilterStatus(e.target.value as typeof filterStatus)}>
                <option value="todos">Todos</option>
                <option value="abertos">Em Aberto</option>
                <option value="pagos">Pagos</option>
                <option value="cancelados">Cancelados</option>
              </select>
            </div>
            <div className="search-box">
              <Search size={15} className="search-icon" />
              <input
                type="text"
                placeholder="Buscar por ID, matrícula, cliente ou nº nota..."
                value={busca}
                onChange={e => setBusca(e.target.value)}
              />
              {busca && (
                <button className="search-clear" onClick={() => setBusca('')}><X size={14} /></button>
              )}
            </div>
            <button className="btn-primary" onClick={() => setShowCreateModal(true)}>
              <Plus size={16} /> Nova Conta
            </button>
          </div>
        </div>

        {loadWarning && <p className="form-error" role="alert">{loadWarning}</p>}
        <div className="table-card">
          {loading ? (
            <div className="table-loading">Carregando...</div>
          ) : loadError ? (
            <div className="table-empty" role="alert">{loadError} <button type="button" className="btn-secondary" onClick={() => void load()}>Tentar novamente</button></div>
          ) : filtradas.length === 0 ? (
            <div className="table-empty">Nenhuma conta encontrada.</div>
          ) : (
            <table className="data-table contas-pagar-table">
              <thead>
                <tr>
                  <th>Modelo</th>
                  <th>Série</th>
                  <th>Nº Nota</th>
                  <th>Cliente</th>
                  <th>Parcela</th>
                  <th>Valor no prazo / base</th>
                  <th style={{ width: 110 }}>Vencimento</th>
                  <th style={{ width: 110 }}>Recebimento</th>
                  <th style={{ width: 110 }}>Cancelamento</th>
                  <th className="col-actions">Ações</th>
                </tr>
              </thead>
              <tbody>
                {filtradas.map(c => {
                  const encerrada = c.status === 'PAGO' || c.status === 'RECEBIDO' || c.status === 'CANCELADO';
                  const chaveNota = chaveConta(c);
                  const totalParcelas = totaisParcelasPorNota.get(chaveNota) ?? c.numParcela;
                  return (
                  <tr key={c.id} className={c.status === 'CANCELADO' ? 'conta-parcela-cancelada' : c.status === 'PAGO' || c.status === 'RECEBIDO' ? 'conta-parcela-paga' : undefined}>
                    <td>{c.matriculaId != null ? '00' : c.modelo ?? '—'}</td>
                    <td>{c.matriculaId != null ? '00' : c.serie ?? '—'}</td>
                    <td>{c.matriculaId != null ? `Matrícula ${c.matriculaId}` : c.numeroNota}</td>
                    <td>{c.nomeCliente ?? '—'}</td>
                    <td style={{ textAlign: 'center' }}>{notasComLacunas.has(chaveNota) ? c.numParcela : `${c.numParcela}/${totalParcelas}`}</td>
                    <td><strong>{fmtMoeda(c.valorNoPrazo ?? c.valorParcela)}</strong></td>
                    <td>{fmtData(c.dataVencimento)}</td>
                    <td>{c.dataRecebimento ? fmtData(c.dataRecebimento) : <span style={{ color: 'var(--text-muted)' }}>—</span>}</td>
                    <td>{fmtData(c.dataCancelamento)}</td>
                    <td className="col-actions" style={{ whiteSpace: 'nowrap' }}>
                      <button className="btn-icon btn-view" title="Visualizar" onClick={() => setViewingId(c.id)}>
                        <Eye size={16} />
                      </button>
                      {!encerrada && (
                        <>
                          <button className="btn-icon btn-success" title="Confirmar recebimento" onClick={() => { setPaymentError(''); setPaymentAction(c); }}>
                            <CheckCircle size={16} />
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {paymentAction && (
        <div className="modal-overlay" onClick={() => { if (!paymentActioning) setPaymentAction(null); }}>
          <div className="modal modal-sm" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Confirmar Recebimento</h2>
              <button className="modal-close" disabled={paymentActioning} onClick={() => setPaymentAction(null)}><X size={20} /></button>
            </div>
            <div className="modal-body">
              <p>Confirmar o recebimento irreversível da parcela {paymentAction.numParcela} {paymentAction.matriculaId != null ? `da matrícula ${paymentAction.matriculaId}` : `da nota ${paymentAction.numeroNota}`}?</p>
              {loadingQuote ? <p>Calculando valor...</p> : paymentQuote && (
                <p>Valor para recebimento em {fmtData(paymentQuote.data)}: <strong>{fmtMoeda(paymentQuote.valor)}</strong></p>
              )}
              <p>A data de recebimento será registrada automaticamente como hoje.</p>
              {paymentAction.matriculaId != null && <p>Em caso de atraso, o desconto de pontualidade é retirado e são aplicados multa e juros proporcionais aos dias de atraso.</p>}
              {paymentAction.notaVendaId != null && <p>Em caso de atraso, o desconto é retirado e são aplicados multa e juros proporcionais aos dias de atraso.</p>}
              {paymentError && <p className="form-error">{paymentError}</p>}
            </div>
            <div className="modal-footer">
              <button className="btn-primary" onClick={handlePayment} disabled={paymentActioning || loadingQuote || !paymentQuote}>
                {paymentActioning ? 'Processando...' : 'Confirmar Recebimento'}
              </button>
              <button className="btn-secondary" disabled={paymentActioning} onClick={() => setPaymentAction(null)}>Voltar</button>
            </div>
          </div>
        </div>
      )}

      {(showCreateModal || viewingId !== null) && (
        <div className="modal-overlay account-page-modal-overlay">
          <div className="modal account-page-modal" role="dialog" aria-modal="true">
            <div className="modal-header">
              <h2>{viewingId !== null ? 'Visualizar Conta a Receber' : 'Nova Conta a Receber'}</h2>
              <button className="modal-close" type="button" aria-label="Fechar" onClick={viewingId !== null ? closeViewModal : closeCreateModal}>
                <X size={20} />
              </button>
            </div>
            <div className="account-page-modal-body">
              {viewingId !== null && <ContaReceberViewPage contaId={viewingId} onClose={closeViewModal} />}
              {showCreateModal && <ContaReceberFormPage onClose={closeCreateModal} />}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
