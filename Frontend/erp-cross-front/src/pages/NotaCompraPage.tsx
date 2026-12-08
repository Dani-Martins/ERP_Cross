import { useEffect, useRef, useState } from 'react';
import { Plus, Search, X, Eye, FileDown, XCircle } from 'lucide-react';
import { NotaCompraService } from '../services/notaCompraService';
import { ContaPagarService } from '../services/contasService';
import NotaCompraFormPage from './NotaCompraFormPage';
import NotaCompraViewPage from './NotaCompraViewPage';
import type { ContaPagarView, NotaCompraView } from '../types/entities';
import './PaisesPage.css';
import './NotaCompraPage.css';

type FiltroStatusNota = 'todos' | 'em-andamento' | 'cancelado';

function obterStatusNota(nota: NotaCompraView, conta?: ContaPagarView): 'Cancelado' | '' {
  return !nota.ativo || nota.status?.toUpperCase() === 'CANCELADO' || conta?.status === 'CANCELADO'
    ? 'Cancelado'
    : '';
}

export default function NotaCompraPage() {
  const [notas, setNotas] = useState<NotaCompraView[]>([]);
  const [contasPagar, setContasPagar] = useState<ContaPagarView[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const loadId = useRef(0);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [notaParaVisualizar, setNotaParaVisualizar] = useState<number | null>(null);
  const [notaParaCancelar, setNotaParaCancelar] = useState<NotaCompraView | null>(null);
  const [cancelandoConta, setCancelandoConta] = useState(false);
  const [erroCancelamento, setErroCancelamento] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<FiltroStatusNota>('todos');

  async function load() {
    const requestId = ++loadId.current;
    setLoading(true);
    setLoadError('');
    try {
      await ContaPagarService.sincronizarNotas();
      const [notasRes, contasRes] = await Promise.all([
        NotaCompraService.getAll(),
        ContaPagarService.getAll(),
      ]);
      if (requestId !== loadId.current) return;
      setNotas(notasRes.data);
      setContasPagar(contasRes.data);
    } catch {
      if (requestId === loadId.current) setLoadError('Não foi possível sincronizar ou carregar as notas de compra e as contas a pagar.');
    } finally {
      if (requestId === loadId.current) setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  function closeCreateModal() {
    setShowCreateModal(false);
    void load();
  }

  async function cancelarContaVinculada() {
    if (!notaParaCancelar) return;
    setCancelandoConta(true);
    setErroCancelamento('');
    try {
      const resultado = await NotaCompraService.cancelarConta(notaParaCancelar.id);
      setNotaParaCancelar(null);
      await load();
      if (resultado.data.aviso) window.alert(resultado.data.aviso);
    } catch (err) {
      const apiError = err as { response?: { data?: { message?: string } } };
      setErroCancelamento(apiError.response?.data?.message ?? 'Não foi possível cancelar a nota de compra.');
    } finally {
      setCancelandoConta(false);
    }
  }

  const filtered = notas.filter((nota) => {
    const matchBusca = nota.id.toString().includes(search.trim()) ||
      (nota.numeroNota ?? '').toLowerCase().includes(search.toLowerCase()) ||
      (nota.nomeFornecedor ?? '').toLowerCase().includes(search.toLowerCase());
    const status = obterStatusNota(nota, contasPagar.find(conta => conta.notaCompraId === nota.id));
    const matchStatus = statusFilter === 'todos' ||
      (statusFilter === 'em-andamento' && status !== 'Cancelado') ||
      (statusFilter === 'cancelado' && status === 'Cancelado');
    return matchBusca && matchStatus;
  });

  return (
    <div className="page-container">
      <div className="page-header">
        <div className="page-title-area">
          <FileDown size={24} className="page-title-icon" />
          <h1 className="page-title">Notas de Compra</h1>
          <span className="page-badge">{loading || loadError ? '—' : filtered.length}</span>
        </div>
        <div className="page-actions">
          <div className="filter-select-group">
            <label htmlFor="statusFilter">Status</label>
            <select id="statusFilter" value={statusFilter} onChange={event => setStatusFilter(event.target.value as FiltroStatusNota)}>
              <option value="todos">Todos</option>
              <option value="em-andamento">Em andamento</option>
              <option value="cancelado">Cancelado</option>
            </select>
          </div>
          <div className="search-box">
            <Search size={16} className="search-icon" />
            <input
              type="text"
              placeholder="Buscar por ID, número ou fornecedor..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <button className="search-clear" onClick={() => setSearch('')}>
                <X size={14} />
              </button>
            )}
          </div>
          <button className="btn-primary" onClick={() => setShowCreateModal(true)}>
            <Plus size={16} /> Nova Nota
          </button>
        </div>
      </div>

      <div className="table-card">
        {loading ? (
          <div className="table-loading">Carregando...</div>
        ) : loadError ? (
          <div className="table-empty" role="alert">{loadError} <button type="button" className="btn-secondary" onClick={() => void load()}>Tentar novamente</button></div>
        ) : filtered.length === 0 ? (
          <div className="table-empty">
            {search || statusFilter !== 'todos' ? 'Nenhuma nota encontrada para os filtros.' : 'Nenhuma nota cadastrada.'}
          </div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Número</th>
                <th>Modelo</th>
                <th>Série</th>
                <th>Fornecedor</th>
                <th>Emissão</th>
                <th>Total</th>
                <th>Status</th>
                <th className="col-actions">Ações</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((nota) => {
                const conta = contasPagar.find(item => item.notaCompraId === nota.id);
                const statusFinanceiro = obterStatusNota(nota, conta);
                const podeCancelar = nota.ativo && nota.status?.toUpperCase() !== 'CANCELADO' &&
                  !conta?.parcelasPagas;
                const motivoBloqueio = conta?.parcelasPagas
                  ? 'Não é possível cancelar: já existe parcela paga.'
                  : 'A nota está inativa ou já foi cancelada.';
                return (
                <tr key={nota.id}>
                  <td className="col-id">{nota.id}</td>
                  <td className="col-name">{nota.numeroNota}</td>
                  <td>{nota.modelo}</td>
                  <td>{nota.serie}</td>
                  <td>{nota.nomeFornecedor ?? '—'}</td>
                  <td>
                    {/^\d{2}\/\d{2}\/\d{4}$/.test(nota.dataEmissao)
                      ? nota.dataEmissao
                      : new Date(nota.dataEmissao).toLocaleDateString('pt-BR')}
                  </td>
                  <td>
                    {nota.totalPagar.toLocaleString('pt-BR', {
                      style: 'currency',
                      currency: 'BRL'
                    })}
                  </td>
                  <td>
                    {statusFinanceiro === 'Cancelado' && <span className="status-badge status-inactive">Cancelado</span>}
                  </td>
                  <td className="col-actions">
                    <button
                      className="btn-icon btn-view"
                      title="Visualizar"
                      onClick={() => setNotaParaVisualizar(nota.id)}
                    >
                      <Eye size={15} />
                    </button>
                    <button
                      className="btn-icon btn-danger"
                      title={podeCancelar ? 'Cancelar nota de compra' : motivoBloqueio}
                      aria-label="Cancelar nota de compra"
                      disabled={!podeCancelar}
                      onClick={() => { setErroCancelamento(''); setNotaParaCancelar(nota); }}
                    >
                      <XCircle size={15} />
                    </button>
                  </td>
                </tr>
              );})}
            </tbody>
          </table>
        )}
      </div>

      {showCreateModal && (
        <div className="modal-overlay nota-create-modal-overlay">
          <div className="modal nota-create-modal" role="dialog" aria-modal="true" aria-labelledby="nota-compra-modal-title">
            <div className="modal-header">
              <h2 id="nota-compra-modal-title">Nova Nota de Compra</h2>
              <button className="modal-close" type="button" aria-label="Fechar cadastro" onClick={closeCreateModal}>
                <X size={20} />
              </button>
            </div>
            <div className="nota-create-modal-body">
              <NotaCompraFormPage onClose={closeCreateModal} />
            </div>
          </div>
        </div>
      )}

      {notaParaVisualizar !== null && (
        <div className="modal-overlay nota-create-modal-overlay">
          <div className="modal nota-create-modal" role="dialog" aria-modal="true" aria-labelledby="nota-compra-view-title">
            <div className="modal-header">
              <h2 id="nota-compra-view-title">Visualizar Nota de Compra</h2>
              <button className="modal-close" type="button" aria-label="Fechar visualização" onClick={() => setNotaParaVisualizar(null)}>
                <X size={20} />
              </button>
            </div>
            <div className="nota-create-modal-body">
              <NotaCompraViewPage notaId={notaParaVisualizar} onClose={() => setNotaParaVisualizar(null)} />
            </div>
          </div>
        </div>
      )}

      {notaParaCancelar !== null && (
        <div className="modal-overlay" onClick={() => setNotaParaCancelar(null)}>
          <div className="modal modal-sm" role="dialog" aria-modal="true" onClick={event => event.stopPropagation()}>
            <div className="modal-header">
              <h2>Cancelar Nota de Compra</h2>
              <button className="modal-close" type="button" aria-label="Fechar" onClick={() => setNotaParaCancelar(null)}><X size={20} /></button>
            </div>
            <div className="modal-body">
              <p>Cancelar a nota {notaParaCancelar.numeroNota} e suas parcelas em aberto?</p>
              <p>O estoque e o custo dos produtos serão ajustados. Esta ação só pode ser feita antes de qualquer pagamento.</p>
              {erroCancelamento && <p className="form-error">{erroCancelamento}</p>}
            </div>
            <div className="modal-footer">
              <button className="btn-danger" onClick={cancelarContaVinculada} disabled={cancelandoConta}>
                {cancelandoConta ? 'Processando...' : 'Confirmar Cancelamento'}
              </button>
              <button className="btn-secondary" onClick={() => setNotaParaCancelar(null)}>Voltar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}