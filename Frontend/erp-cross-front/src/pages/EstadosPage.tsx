import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Search, X, Map, Eye } from 'lucide-react';
import { isAxiosError } from 'axios';
import { EstadoService } from '../services/estadoService';
import type { EstadoView } from '../types/entities';
import EstadoFormPage from './EstadoFormPage';
import EstadoViewPage from './EstadoViewPage';
import './PaisesPage.css';

export default function EstadosPage() {
  const [estados, setEstados] = useState<EstadoView[]>([]);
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
      const res = await EstadoService.getAll();
      setEstados(res.data);
    } catch {
      setEstados([]);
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

  const filtered = estados.filter((e) => {
    const matchSearch =
      e.id.toString().includes(search) ||
      e.nomeEstado.toLowerCase().includes(search.toLowerCase()) ||
      e.uf.toLowerCase().includes(search.toLowerCase()) ||
      (e.nomePais ?? '').toLowerCase().includes(search.toLowerCase());
    const matchStatus =
      statusFilter === 'todos' ||
      (statusFilter === 'ativos' ? e.ativo : !e.ativo);
    return matchSearch && matchStatus;
  });

  async function handleDelete() {
    if (deleteId === null) return;
    setDeleting(true);
    setDeleteError('');
    try {
      await EstadoService.remove(deleteId);
      setDeleteId(null);
      load();
    } catch (err) {
      setDeleteError(isAxiosError<{ message: string }>(err)
        ? err.response?.data?.message ?? 'Não foi possível excluir o estado. Tente novamente.'
        : 'Não foi possível excluir o estado. Tente novamente.');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <div className="page-title-area">
          <Map size={24} className="page-title-icon" />
          <h1 className="page-title">Estados</h1>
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
              placeholder="Buscar por ID, nome, sigla ou país..."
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
            <Plus size={16} /> Novo Estado
          </button>
        </div>
      </div>

      <div className="table-card">
        {loading ? (
          <div className="table-loading">Carregando...</div>
        ) : filtered.length === 0 ? (
          <div className="table-empty">
            {search ? 'Nenhum estado encontrado para a busca.' : 'Nenhum estado cadastrado.'}
          </div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Estado</th>
                <th>Sigla</th>
                <th>País</th>
                <th>Status</th>
                <th className="col-actions">Ações</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((e) => (
                <tr key={e.id}>
                  <td className="col-id">{e.id}</td>
                  <td className="col-name">{e.nomeEstado}</td>
                  <td><span className="tag">{e.uf}</span></td>
                  <td>{e.nomePais ?? '—'}</td>
                  <td>
                    <span className={`status-badge ${e.ativo ? 'status-active' : 'status-inactive'}`}>
                      {e.ativo ? 'Ativo' : 'Inativo'}
                    </span>
                  </td>
                  <td className="col-actions">
                    <button
                      className="btn-icon btn-view"
                      title="Visualizar"
                      onClick={() => setViewingId(e.id)}
                    >
                      <Eye size={15} />
                    </button>
                    <button
                      className="btn-icon btn-edit"
                      title="Editar"
                      onClick={() => setEditingId(e.id)}
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      className="btn-icon btn-delete"
                      title="Excluir"
                      onClick={() => { setDeleteError(''); setDeleteId(e.id); }}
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
          <div className="modal modal-form-page modal-estado" role="dialog" aria-modal="true">
            <div className="modal-header">
              <h2>{viewingId !== null ? 'Visualizar Estado' : editingId !== null ? 'Editar Estado' : 'Novo Estado'}</h2>
              <button className="modal-close" type="button" aria-label="Fechar" onClick={fecharModal}><X size={18} /></button>
            </div>
            <div className="account-page-modal-body">
              {viewingId !== null && (
                <EstadoViewPage
                  estadoId={viewingId}
                  onClose={fecharModal}
                  onEdit={id => { setEditingId(id); setViewingId(null); }}
                />
              )}
              {editingId !== null && <EstadoFormPage estadoId={editingId} onClose={fecharModal} />}
              {showCreate && <EstadoFormPage onClose={fecharModal} />}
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
              <p>Tem certeza que deseja excluir este estado? Esta ação só pode ser desfeita por um Administrador.</p>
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
