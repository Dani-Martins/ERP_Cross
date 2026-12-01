import { useEffect, useState } from 'react';
import { Plus, Search, X, Eye, Pencil, Trash2, Truck } from 'lucide-react';
import { isAxiosError } from 'axios';
import { FornecedorService } from '../services/fornecedorService';
import type { FornecedorView } from '../types/entities';
import FornecedorFormPage from './FornecedorFormPage';
import FornecedorViewPage from './FornecedorViewPage';
import './PaisesPage.css';

/** Mascara CNPJ → 12.345.678/****-** */
function maskCnpj(cnpj: string): string {
  const d = cnpj.replace(/\D/g, '');
  if (d.length === 14) {
    return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/****-**`;
  }
  return cnpj;
}

export default function FornecedoresPage() {
  const [fornecedores, setFornecedores] = useState<FornecedorView[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ativos' | 'inativos' | 'todos'>('ativos');

  const [showCreate, setShowCreate] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [viewingId, setViewingId] = useState<number | null>(null);

  // Estado de ação: qual ID está sendo acionado
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  async function load() {
    setLoading(true);
    try {
      const res = await FornecedorService.getAll();
      setFornecedores(res.data);
    } catch {
      setFornecedores([]);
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

  const filtered = fornecedores.filter((f) => {
    const matchSearch =
      f.id.toString().includes(search) ||
      f.nome.toLowerCase().includes(search.toLowerCase()) ||
      (f.nomeFantasia?.toLowerCase().includes(search.toLowerCase()) ?? false) ||
      f.cpfCnpj.includes(search) ||
      (f.nomeCidade ?? '').toLowerCase().includes(search.toLowerCase());
    const matchStatus =
      statusFilter === 'todos' ||
      (statusFilter === 'ativos' ? f.ativo : !f.ativo);
    return matchSearch && matchStatus;
  });

  async function handleDelete() {
    if (deleteId === null) return;
    setDeleting(true);
    setDeleteError('');
    try {
      await FornecedorService.delete(deleteId);
      setDeleteId(null);
      load();
    } catch (err) {
      setDeleteError(isAxiosError<{ message: string }>(err)
        ? err.response?.data?.message ?? 'Não foi possível excluir o fornecedor. Tente novamente.'
        : 'Não foi possível excluir o fornecedor. Tente novamente.');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <div className="page-title-area">
          <Truck size={24} className="page-title-icon" />
          <h1 className="page-title">Fornecedores</h1>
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
              placeholder="Buscar por ID, nome, fantasia, CNPJ ou cidade..."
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
            <Plus size={16} /> Novo Fornecedor
          </button>
        </div>
      </div>

      <div className="table-card">
        {loading ? (
          <div className="table-loading">Carregando...</div>
        ) : filtered.length === 0 ? (
          <div className="table-empty">
            {search ? 'Nenhum fornecedor encontrado para a busca.' : 'Nenhum fornecedor cadastrado.'}
          </div>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Fornecedor</th>
                <th>CNPJ</th>
                <th>Cidade</th>
                <th>Condição Pagamento</th>
                <th>Status</th>
                <th className="col-actions">Ações</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((f) => (
                <tr key={f.id}>
                  <td className="col-id">{f.id}</td>
                  <td className="col-name">
                    {f.nome}
                    {f.nomeFantasia && (
                      <span className="view-muted" style={{ display: 'block', fontSize: '0.78rem' }}>
                        {f.nomeFantasia}
                      </span>
                    )}
                  </td>
                  <td><span className="tag">{maskCnpj(f.cpfCnpj)}</span></td>
                  <td>{f.nomeCidade ?? '—'}</td>
                  <td>{f.nomeCondicaoPagamento ?? '—'}</td>
                  <td>
                    <span className={`status-badge ${f.ativo ? 'status-active' : 'status-inactive'}`}>
                      {f.ativo ? 'Ativo' : 'Inativo'}
                    </span>
                  </td>
                  <td className="col-actions">
                    <button
                      className="btn-icon btn-view"
                      title="Visualizar"
                      onClick={() => setViewingId(f.id)}
                    >
                      <Eye size={15} />
                    </button>
                    <button
                      className="btn-icon btn-edit"
                      title="Editar"
                      onClick={() => setEditingId(f.id)}
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      className="btn-icon btn-delete"
                      title="Excluir"
                      onClick={() => { setDeleteError(''); setDeleteId(f.id); }}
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
          <div className="modal modal-form-page modal-fornecedor" role="dialog" aria-modal="true">
            <div className="modal-header">
              <h2>{viewingId !== null ? 'Visualizar Fornecedor' : editingId !== null ? 'Editar Fornecedor' : 'Novo Fornecedor'}</h2>
              <button className="modal-close" type="button" aria-label="Fechar" onClick={fecharModal}><X size={18} /></button>
            </div>
            <div className="account-page-modal-body">
              {viewingId !== null && (
                <FornecedorViewPage
                  fornecedorId={viewingId}
                  onClose={fecharModal}
                  onEdit={id => { setEditingId(id); setViewingId(null); }}
                />
              )}
              {editingId !== null && <FornecedorFormPage fornecedorId={editingId} onClose={fecharModal} />}
              {showCreate && <FornecedorFormPage onClose={fecharModal} />}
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
              <p>Tem certeza que deseja excluir este fornecedor? Esta ação só pode ser desfeita por um Administrador.</p>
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