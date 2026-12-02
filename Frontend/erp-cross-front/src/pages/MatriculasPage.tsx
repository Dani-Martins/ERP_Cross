import { useEffect, useState } from 'react';
import { ClipboardList, Eye, Plus, Search, X } from 'lucide-react';
import { MatriculaService } from '../services/matriculaService';
import type { MatriculaView } from '../types/entities';
import { formatDate } from '../utils/formatting';
import MatriculaFormPage from './MatriculaFormPage';
import './PaisesPage.css';

export default function MatriculasPage() {
  const [matriculas, setMatriculas] = useState<MatriculaView[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('Todas');
  const [selected, setSelected] = useState<MatriculaView | null>(null);
  const [showCreate, setShowCreate] = useState(false);

  function load() {
    setLoading(true);
    setError('');
    MatriculaService.getAll()
      .then(res => setMatriculas(res.data))
      .catch(() => setError('Não foi possível carregar as matrículas.'))
      .finally(() => setLoading(false));
  }
  useEffect(() => { load(); }, []);

  const busca = search.toLowerCase();
  const filtered = matriculas.filter(m =>
    (m.id.toString().includes(busca) || m.nomeCliente.toLowerCase().includes(busca) || m.nomePlano.toLowerCase().includes(busca)) &&
    (status === 'Todas' || m.situacao === status));

  return (
    <div className="page-container">
      <div className="page-header">
        <div className="page-title-area"><ClipboardList size={24} className="page-title-icon" /><h1 className="page-title">Matrículas</h1><span className="page-badge">{filtered.length}</span></div>
        <div className="page-actions">
          <div className="filter-select-group"><label htmlFor="matricula-status">Situação</label><select id="matricula-status" value={status} onChange={e => setStatus(e.target.value)}>
            <option>Todas</option><option>Vigente</option><option>Programada</option><option>Encerrada</option><option>Cancelada</option>
          </select></div>
          <div className="search-box"><Search size={16} className="search-icon" /><input placeholder="Buscar por ID, cliente ou plano..." value={search} onChange={e => setSearch(e.target.value)} />
            {search && <button className="search-clear" onClick={() => setSearch('')} aria-label="Limpar pesquisa"><X size={14} /></button>}
          </div>
          <button className="btn-primary" onClick={() => setShowCreate(true)}><Plus size={16} /> Nova Matrícula</button>
        </div>
      </div>
      <div className="table-card">
        {loading ? <div className="table-loading">Carregando...</div> : error ? (
          <div className="table-empty" role="alert">{error} <button type="button" className="btn-secondary" onClick={load}>Tentar novamente</button></div>
        ) : filtered.length === 0 ? <div className="table-empty">Nenhuma matrícula encontrada.</div> : (
          <table className="data-table">
            <thead><tr><th>#</th><th>Cliente</th><th>Plano</th><th>Início</th><th>Fim</th><th>Situação</th><th className="col-actions">Ações</th></tr></thead>
            <tbody>{filtered.map(m => <tr key={m.id}>
              <td className="col-id">{m.id}</td><td className="col-name">{m.nomeCliente}</td><td>{m.nomePlano}</td><td>{formatDate(m.dataInicio)}</td><td>{formatDate(m.dataFim)}</td>
              <td><span className={`status-badge ${m.situacao === 'Vigente' ? 'status-active' : 'status-inactive'}`}>{m.situacao}</span></td>
              <td className="col-actions"><button className="btn-icon btn-view" title="Visualizar" onClick={() => setSelected(m)}><Eye size={15} /></button></td>
            </tr>)}</tbody>
          </table>
        )}
      </div>
      {selected && <div className="modal-overlay">
        <div className="modal modal-form-page modal-plano" role="dialog" aria-modal="true">
          <div className="modal-header"><h2>Visualizar Matrícula</h2><button className="modal-close" aria-label="Fechar" onClick={() => setSelected(null)}><X size={18} /></button></div>
          <div className="account-page-modal-body"><div className="page-container"><div className="form-card"><div className="form-page">
            <div className="form-section">
              <h2 className="form-section-title">Dados da Matrícula</h2>
              <div className="view-group"><span className="view-label">Código</span><span className="view-value">{selected.id}</span></div>
              <div className="view-group"><span className="view-label">Cliente</span><span className="view-value">{selected.clienteId} - {selected.nomeCliente}</span></div>
              <div className="view-group"><span className="view-label">Plano</span><span className="view-value">{selected.planoId} - {selected.nomePlano}</span></div>
              <div className="form-row plano-fields-row">
                <div className="view-group"><span className="view-label">Duração</span><span className="view-value">{selected.duracaoMeses} {selected.duracaoMeses === 1 ? 'mês' : 'meses'}</span></div>
                <div className="view-group"><span className="view-label">Valor vendido</span><span className="view-value">{selected.valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span></div>
              </div>
              <div className="form-row plano-fields-row">
                <div className="view-group"><span className="view-label">Início</span><span className="view-value">{formatDate(selected.dataInicio)}</span></div>
                <div className="view-group"><span className="view-label">Último dia</span><span className="view-value">{formatDate(selected.dataFim)}</span></div>
              </div>
              <div className="view-group"><span className="view-label">Situação</span><span className="view-value">{selected.situacao}</span></div>
              <div className="view-group"><span className="view-label">Origem</span><span className="view-value">{selected.notaVendaId == null ? 'Cadastro manual' : `Nota nº ${selected.numeroNota} / Modelo ${selected.modelo} / Série ${selected.serie}`}</span></div>
              <div className="view-group"><span className="view-label">Criado em</span><span className="view-value">{formatDate(selected.dataCriacao)}</span></div>
            </div>
            <div className="form-page-footer"><button className="btn-secondary" onClick={() => setSelected(null)}>Fechar</button></div>
          </div></div></div></div>
        </div>
      </div>}
      {showCreate && <div className="modal-overlay">
        <div className="modal modal-form-page modal-matricula" role="dialog" aria-modal="true">
          <div className="modal-header"><h2>Nova Matrícula</h2><button className="modal-close" aria-label="Fechar" onClick={() => setShowCreate(false)}><X size={18} /></button></div>
          <div className="account-page-modal-body"><MatriculaFormPage onClose={() => { setShowCreate(false); load(); }} /></div>
        </div>
      </div>}
    </div>
  );
}
