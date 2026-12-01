import { useEffect, useState } from 'react';
import { Eye, Pencil, Plus, Search, Star, Trash2, X } from 'lucide-react';
import { isAxiosError } from 'axios';
import { PlanoService } from '../services/planoService';
import type { PlanoView } from '../types/entities';
import PlanoFormPage from './PlanoFormPage';
import PlanoViewPage from './PlanoViewPage';
import './PaisesPage.css';

export default function PlanoPage() {
  const [planos, setPlanos] = useState<PlanoView[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ativos' | 'inativos' | 'todos'>('ativos');
  const [showCreate, setShowCreate] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [viewingId, setViewingId] = useState<number | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  async function load() {
    setLoading(true);
    setLoadError('');
    try {
      const res = await PlanoService.getAll();
      setPlanos(res.data);
    } catch {
      setLoadError('Não foi possível carregar os planos. Tente novamente.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  function fecharModal() {
    setShowCreate(false);
    setEditingId(null);
    setViewingId(null);
    load();
  }

  const filtered = planos.filter(plano => {
    const matchSearch = plano.id.toString().includes(search) ||
      plano.nomePlano.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === 'todos' ||
      (statusFilter === 'ativos' ? plano.ativo : !plano.ativo);
    return matchSearch && matchStatus;
  });

  async function handleDelete() {
    if (deleteId === null) return;
    setDeleting(true);
    setDeleteError('');
    try {
      await PlanoService.remove(deleteId);
      setDeleteId(null);
      await load();
    } catch (err) {
      setDeleteError(isAxiosError<{ message: string }>(err)
        ? err.response?.data?.message ?? 'Não foi possível excluir o plano. Tente novamente.'
        : 'Não foi possível excluir o plano. Tente novamente.');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <div className="page-title-area">
          <Star size={24} className="page-title-icon" />
          <h1 className="page-title">Planos</h1>
          <span className="page-badge">{filtered.length}</span>
        </div>
        <div className="page-actions">
          <div className="filter-select-group">
            <label htmlFor="statusFilter">Status</label>
            <select id="statusFilter" value={statusFilter} onChange={e => setStatusFilter(e.target.value as 'ativos' | 'inativos' | 'todos')}>
              <option value="ativos">Ativos</option>
              <option value="inativos">Inativos</option>
              <option value="todos">Todos</option>
            </select>
          </div>
          <div className="search-box">
            <Search size={16} className="search-icon" />
            <input type="text" placeholder="Buscar por ID ou nome..." value={search} onChange={e => setSearch(e.target.value)} />
            {search && <button className="search-clear" onClick={() => setSearch('')} aria-label="Limpar pesquisa"><X size={14} /></button>}
          </div>
          <button className="btn-primary" onClick={() => setShowCreate(true)}><Plus size={16} /> Novo Plano</button>
        </div>
      </div>

      <div className="table-card">
        {loading ? <div className="table-loading">Carregando...</div> : loadError ? (
          <div className="table-empty" role="alert">{loadError} <button type="button" className="btn-secondary" onClick={load}>Tentar novamente</button></div>
        ) : filtered.length === 0 ? (
          <div className="table-empty">{search ? 'Nenhum plano encontrado para a busca.' : 'Nenhum plano cadastrado.'}</div>
        ) : (
          <table className="data-table">
            <thead><tr><th>#</th><th>Plano</th><th>Duração</th><th>Valor</th><th>Status</th><th className="col-actions">Ações</th></tr></thead>
            <tbody>
              {filtered.map(plano => (
                <tr key={plano.id}>
                  <td className="col-id">{plano.id}</td>
                  <td className="col-name">{plano.nomePlano}</td>
                  <td>{plano.duracaoMeses} {plano.duracaoMeses === 1 ? 'mês' : 'meses'}</td>
                  <td>{plano.valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</td>
                  <td><span className={`status-badge ${plano.ativo ? 'status-active' : 'status-inactive'}`}>{plano.ativo ? 'Ativo' : 'Inativo'}</span></td>
                  <td className="col-actions">
                    <button className="btn-icon btn-view" title="Visualizar" onClick={() => setViewingId(plano.id)}><Eye size={15} /></button>
                    <button className="btn-icon btn-edit" title="Editar" onClick={() => setEditingId(plano.id)}><Pencil size={15} /></button>
                    <button className="btn-icon btn-delete" title="Excluir" onClick={() => { setDeleteError(''); setDeleteId(plano.id); }}><Trash2 size={15} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {(showCreate || editingId !== null || viewingId !== null) && (
        <div className="modal-overlay">
          <div className="modal modal-form-page modal-plano modal-cadastro-plano" role="dialog" aria-modal="true">
            <div className="modal-header">
              <h2>{viewingId !== null ? 'Visualizar Plano' : editingId !== null ? 'Editar Plano' : 'Novo Plano'}</h2>
              <button className="modal-close" type="button" aria-label="Fechar" onClick={fecharModal}><X size={18} /></button>
            </div>
            <div className="account-page-modal-body">
              {viewingId !== null && <PlanoViewPage planoId={viewingId} onClose={fecharModal} onEdit={id => { setEditingId(id); setViewingId(null); }} />}
              {editingId !== null && <PlanoFormPage planoId={editingId} onClose={fecharModal} />}
              {showCreate && <PlanoFormPage onClose={fecharModal} />}
            </div>
          </div>
        </div>
      )}

      {deleteId !== null && (
        <div className="modal-overlay" onClick={() => setDeleteId(null)}>
          <div className="modal modal-sm" onClick={e => e.stopPropagation()}>
            <div className="modal-header"><h2>Confirmar Exclusão</h2><button className="modal-close" onClick={() => setDeleteId(null)}><X size={20} /></button></div>
            <div className="modal-body">
              <p>Tem certeza que deseja excluir este plano? Ele será inativado.</p>
              {deleteError && <p className="form-error" role="alert">{deleteError}</p>}
            </div>
            <div className="modal-footer">
              <button className="btn-danger" onClick={handleDelete} disabled={deleting}>{deleting ? 'Excluindo...' : 'Excluir'}</button>
              <button className="btn-secondary" onClick={() => setDeleteId(null)}>Cancelar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
