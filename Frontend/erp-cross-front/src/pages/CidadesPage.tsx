import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Search, X, MapPin, Eye } from 'lucide-react';
import { isAxiosError } from 'axios';
import { CidadeService } from '../services/cidadeService';
import type { CidadeView } from '../types/entities';
import CidadeFormPage from './CidadeFormPage';
import CidadeViewPage from './CidadeViewPage';
import './PaisesPage.css';

export default function CidadesPage() {
  const [cidades, setCidades] = useState<CidadeView[]>([]);
  const [loading, setLoading] = useState(true);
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
    try {
      const res = await CidadeService.getAll();
      setCidades(res.data);
    } catch {
      setCidades([]);
    } finally {
      setLoading(false);
    }
  }

  function fecharModal() {
    setShowCreate(false);
    setEditingId(null);
    setViewingId(null);
    load();
  }

  useEffect(() => { load(); }, []);

  const filtered = cidades.filter((c) => {
    const matchSearch =
      c.id.toString().includes(search) ||
      c.nomeCidade.toLowerCase().includes(search.toLowerCase()) ||
      c.ddd.includes(search) ||
      (c.nomeEstado ?? '').toLowerCase().includes(search.toLowerCase());
    const matchStatus =
      statusFilter === 'todos' ||
      (statusFilter === 'ativos' ? c.ativo : !c.ativo);
    return matchSearch && matchStatus;
  });

  async function handleDelete() {
    if (deleteId === null) return;
    setDeleting(true);
    setDeleteError('');
    try {
      await CidadeService.remove(deleteId);
      setDeleteId(null);
      load();
    } catch (err) {
      setDeleteError(isAxiosError<{ message: string }>(err)
        ? err.response?.data?.message ?? 'Não foi possível excluir a cidade. Tente novamente.'
        : 'Não foi possível excluir a cidade. Tente novamente.');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <div className="page-title-area">
          <MapPin size={24} className="page-title-icon" />
          <h1 className="page-title">Cidades</h1>
          <span className="page-badge">{filtered.length}</span>
        </div>
        <div className="page-actions">
          <div className="filter-select-group">
            <label htmlFor="statusFilter">Status</label>
            <select
              id="statusFilter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'ativos' | 'inativos' | 'todos')}
            >
              <option value="ativos">Ativos</option>
              <option value="inativos">Inativos</option>
              <option value="todos">Todos</option>
            </select>
          </div>
          <div className="search-box">
            <Search size={16} className="search-icon" />
            <input
              type="text"
              placeholder="Buscar por ID, nome, DDD ou estado..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <button className="search-clear" onClick={() => setSearch('')}>
                <X size={14} />
              </button>
            )}
          </div>
          <button className="btn-primary" onClick={() => setShowCreate(true)}>
            <Plus size={16} /> Nova Cidade
          </button>
        </div>
      </div>

      <div className="table-card">
        {loading ? (
          <div className="table-loading">Carregando...</div>
        ) : filtered.length === 0 ? (
          <div className="table-empty">
            {search ? 'Nenhuma cidade encontrada para a busca.' : 'Nenhuma cidade cadastrada.'}
          </div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Cidade</th>
                <th>DDD</th>
                <th>Estado</th>
                <th>Status</th>
                <th className="col-actions">Ações</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((c) => (
                <tr key={c.id}>
                  <td className="col-id">{c.id}</td>
                  <td className="col-name">{c.nomeCidade}</td>
                  <td><span className="tag">{c.ddd}</span></td>
                  <td>{c.nomeEstado ?? '—'}</td>
                  <td>
                    <span className={`status-badge ${c.ativo ? 'status-active' : 'status-inactive'}`}>
                      {c.ativo ? 'Ativo' : 'Inativo'}
                    </span>
                  </td>
                  <td className="col-actions">
                    <button
                      className="btn-icon btn-view"
                      title="Visualizar"
                      onClick={() => setViewingId(c.id)}
                    >
                      <Eye size={15} />
                    </button>
                    <button
                      className="btn-icon btn-edit"
                      title="Editar"
                      onClick={() => setEditingId(c.id)}
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      className="btn-icon btn-delete"
                      title="Excluir"
                      onClick={() => { setDeleteError(''); setDeleteId(c.id); }}
                    >
                      <Trash2 size={15} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {(showCreate || editingId !== null || viewingId !== null) && (
        <div className="modal-overlay">
          <div className="modal modal-form-page modal-cidade" role="dialog" aria-modal="true">
            <div className="modal-header">
              <h2>{viewingId !== null ? 'Visualizar Cidade' : editingId !== null ? 'Editar Cidade' : 'Nova Cidade'}</h2>
              <button className="modal-close" type="button" aria-label="Fechar" onClick={fecharModal}><X size={18} /></button>
            </div>
            <div className="account-page-modal-body">
              {viewingId !== null && (
                <CidadeViewPage
                  cidadeId={viewingId}
                  onClose={fecharModal}
                  onEdit={id => { setEditingId(id); setViewingId(null); }}
                />
              )}
              {editingId !== null && <CidadeFormPage cidadeId={editingId} onClose={fecharModal} />}
              {showCreate && <CidadeFormPage onClose={fecharModal} />}
            </div>
          </div>
        </div>
      )}

      {deleteId !== null && (
        <div className="modal-overlay" onClick={() => setDeleteId(null)}>
          <div className="modal modal-sm" onClick={(ev) => ev.stopPropagation()}>
            <div className="modal-header">
              <h2>Confirmar Exclusão</h2>
              <button className="modal-close" onClick={() => setDeleteId(null)}><X size={20} /></button>
            </div>
            <div className="modal-body">
              <p>Tem certeza que deseja excluir esta cidade? Esta ação só pode ser desfeita por um Administrador.</p>
              {deleteError && <p className="form-error" role="alert">{deleteError}</p>}
            </div>
            <div className="modal-footer">
              <button className="btn-danger" onClick={handleDelete} disabled={deleting}>
                {deleting ? 'Excluindo...' : 'Excluir'}
              </button>
              <button className="btn-secondary" onClick={() => setDeleteId(null)}>Cancelar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
