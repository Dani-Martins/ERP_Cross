import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate, useParams } from 'react-router-dom';
import type { AxiosError } from 'axios';
import { Package, Search } from 'lucide-react';
import { ProdutoService } from '../services/produtoService';
import type { ProdutoCreate } from '../types/entities';
import { formatEAN13 } from '../utils/formatting';
import CurrencyInput from '../components/CurrencyInput';
import CategoriaLookupModal from '../components/CategoriaLookupModal';
import MarcaLookupModal from '../components/MarcaLookupModal';
import UnidadeMedidaLookupModal from '../components/UnidadeMedidaLookupModal';
import './PaisesPage.css';

const EMPTY: ProdutoCreate = {
  nomeProduto: '',
  referencia: '',
  unidadeId: undefined,
  marcaId: undefined,
  categoriaId: undefined,
  descricao: '',
  codigoBarras: '',
  custoCompra: 0,
  precoVenda: 0,
  lucroPercentual: 0,
  ativo: true,
};

export default function ProdutoFormPage({ produtoId, onClose, onCreated, lookupZBase = 1000 }: {
  produtoId?: number;
  onClose?: () => void;
  onCreated?: (id: number, nome: string, unidadeId?: number, nomeUnidade?: string, precoVenda?: number, custoCompra?: number) => void;
  lookupZBase?: number;
} = {}) {
  const routeParams = useParams<{ id: string }>();
  const id = onCreated ? undefined : produtoId?.toString() ?? routeParams.id;
  const navigate = useNavigate();

  const isEdit = Boolean(id);

  const [form, setForm] = useState<ProdutoCreate>(EMPTY);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [nomeCategoria, setNomeCategoria] = useState('');
  const [nomeMarca, setNomeMarca] = useState('');
  const [nomeUnidade, setNomeUnidade] = useState('');
  const [showCategoriaModal, setShowCategoriaModal] = useState(false);
  const [showMarcaModal, setShowMarcaModal] = useState(false);
  const [showUnidadeModal, setShowUnidadeModal] = useState(false);
  const [nextId, setNextId] = useState('1');

  useEffect(() => {
    if (!isEdit) {
      ProdutoService.getAll()
        .then(res => {
          const maxId = res.data.length > 0
            ? Math.max(...res.data.map(p => p.id))
            : 0;
          setNextId(String(maxId + 1));
        })
        .finally(() => setLoading(false));
      return;
    }

    ProdutoService.getById(Number(id))
      .then(res => {
        const p = res.data;

        setForm({
          nomeProduto: p.nomeProduto,
          referencia: p.referencia ?? '',
          unidadeId: p.unidadeId,
          marcaId: p.marcaId,
          categoriaId: p.categoriaId,
          descricao: p.descricao ?? '',
          codigoBarras: p.codigoBarras ?? '',
          custoCompra: p.custoCompra,
          precoVenda: p.precoVenda,
          lucroPercentual: p.lucroPercentual,
          ativo: p.ativo
        });
        setNextId(String(p.id));
        setNomeCategoria(p.nomeCategoria ?? '');
        setNomeMarca(p.nomeMarca ?? '');
        setNomeUnidade(p.siglaUnidade ?? p.nomeUnidade ?? '');
      })
      .catch(() => navigate('/produtos'))
      .finally(() => setLoading(false));

  }, [id, isEdit, navigate]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();

    if (!form.nomeProduto.trim()) {
      setError('Nome é obrigatório.');
      return;
    }

    if (!form.marcaId) {
      setError('Marca é obrigatória.');
      return;
    }

    if (!form.codigoBarras) {
      setError('Código de Barras é obrigatório.');
      return;
    }

    if (!form.unidadeId) {
      setError('Unidade é obrigatória.');
      return;
    }

    if (!form.categoriaId) {
      setError('Categoria é obrigatória.');
      return;
    }

    if (form.precoVenda <= 0) {
      setError('Preço de Venda é obrigatório e deve ser maior que zero.');
      return;
    }

    setSaving(true);
    setError('');

    try {

      if (isEdit)
        await ProdutoService.update(Number(id), form);
      else {
        const res = await ProdutoService.create(form);
        if (onCreated) {
          onCreated(res.data.id, form.nomeProduto, form.unidadeId, nomeUnidade, form.precoVenda, form.custoCompra);
          return;
        }
      }

      if (onClose) onClose();
      else navigate('/produtos');

    } catch (err) {

      const axiosErr = err as AxiosError<{ message: string }>;

      if (axiosErr.response?.status === 400 || axiosErr.response?.status === 409)
        setError(axiosErr.response.data?.message ?? 'Erro ao salvar.');

      else
        setError('Erro ao salvar.');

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
    <div className="page-container">

      <div className="page-header">
        <div className="page-title-area">
          <Package size={24} className="page-title-icon" />
          <h1 className="page-title">
            {isEdit ? 'Editar Produto' : 'Novo Produto'}
          </h1>
        </div>
      </div>

      <div className="form-card">
        <form onSubmit={handleSave} className="form-page">

          {/* Dados Básicos */}
          <div className="form-section">
            <h2 className="form-section-title">Dados Básicos</h2>

            <div className="form-group">
              <label htmlFor="id">Código *</label>
              <input
                id="id"
                type="text"
                readOnly
                value={nextId}
                style={{
                  width: '120px',
                  padding: '6px',
                  fontSize: '0.8rem',
                  textAlign: 'center'
                }}
              />
            </div>

            <div className="form-group produto-nome-field">
              <label htmlFor="nomeProduto">Produto *</label>
              <input
                id="nomeProduto"
                type="text"
                placeholder="Ex: WHEY PROTEIN 900G"
                value={form.nomeProduto}
                autoFocus
                onChange={e =>
                  setForm({
                    ...form,
                    nomeProduto: e.target.value.toUpperCase()
                  })
                }
              />
            </div>

            <div className="form-row produto-identificacao-row">
              <div className="form-group produto-codigo-barras-field">
                <label htmlFor="codigoBarras">Código de Barras (EAN-13) *</label>
                <input
                  id="codigoBarras"
                  type="text"
                  placeholder="Ex: 1234567890123"
                  maxLength={13}
                  value={form.codigoBarras}
                  onChange={e =>
                    setForm({
                      ...form,
                      codigoBarras: formatEAN13(e.target.value)
                    })
                  }
                />
              </div>

              <div className="form-group produto-referencia-field">
                <label htmlFor="referencia">Referência</label>
                <input
                  id="referencia"
                  type="text"
                  placeholder="Ex: REF001"
                  value={form.referencia}
                  onChange={e =>
                    setForm({
                      ...form,
                      referencia: e.target.value.toUpperCase()
                    })
                  }
                />
              </div>
            </div>

          </div>

          {/* Classificação */}
          <div className="form-section">

            <h2 className="form-section-title">
              Classificação
            </h2>

            <div className="form-row produto-classificacao-row">
              <div className="form-group lookup-code-group">
                <label>Cód.</label>
                <div style={{ display: 'flex', gap: '4px' }}>
                  <input
                    type="text"
                    value={(form.categoriaId ?? 0) > 0 ? form.categoriaId ?? 0 : ''}
                    placeholder="ID"
                    readOnly
                    className="lookup-input"
                    style={{ width: '100%', textAlign: 'center' }}
                  />
                  <button
                    type="button"
                    className="btn-lookup"
                    onClick={() => setShowCategoriaModal(true)}
                    title="Pesquisar categoria"
                    style={{ padding: '4px 8px' }}
                  >
                    <Search size={16} />
                  </button>
                </div>
              </div>

              <div className="form-group produto-classificacao-value-field">
                <label>Categoria *</label>
                <input
                  readOnly
                  type="text"
                  value={nomeCategoria}
                  placeholder="Selecione uma categoria..."
                  className="lookup-input"
                />
              </div>
            </div>

            <div className="form-row produto-classificacao-row">
              <div className="form-group lookup-code-group">
                <label>Cód.</label>
                <div style={{ display: 'flex', gap: '4px' }}>
                  <input
                    type="text"
                    value={(form.marcaId ?? 0) > 0 ? form.marcaId ?? 0 : ''}
                    placeholder="ID"
                    readOnly
                    className="lookup-input"
                    style={{ width: '100%', textAlign: 'center' }}
                  />
                  <button
                    type="button"
                    className="btn-lookup"
                    onClick={() => setShowMarcaModal(true)}
                    title="Pesquisar marca"
                    style={{ padding: '4px 8px' }}
                  >
                    <Search size={16} />
                  </button>
                </div>
              </div>

              <div className="form-group produto-classificacao-value-field">
                <label>Marca *</label>
                <input
                  readOnly
                  type="text"
                  value={nomeMarca}
                  placeholder="Selecione uma marca..."
                  className="lookup-input"
                />
              </div>
            </div>

            <div className="form-row produto-classificacao-row">
              <div className="form-group lookup-code-group">
                <label>Cód.</label>
                <div style={{ display: 'flex', gap: '4px' }}>
                  <input
                    type="text"
                    value={(form.unidadeId ?? 0) > 0 ? form.unidadeId ?? 0 : ''}
                    placeholder="ID"
                    readOnly
                    className="lookup-input"
                    style={{ width: '100%', textAlign: 'center' }}
                  />
                  <button
                    type="button"
                    className="btn-lookup"
                    onClick={() => setShowUnidadeModal(true)}
                    title="Pesquisar unidade"
                    style={{ padding: '4px 8px' }}
                  >
                    <Search size={16} />
                  </button>
                </div>
              </div>

              <div className="form-group produto-classificacao-value-field">
                <label>Unidade *</label>
                <input
                  readOnly
                  type="text"
                  value={nomeUnidade}
                  placeholder="Selecione uma unidade..."
                  className="lookup-input"
                />
              </div>
            </div>

          </div>

          {/* Valores */}
          <div className="form-section">
            <h2 className="form-section-title">Valores</h2>

            <div className="form-row produto-valores-row">

              <div className="form-group produto-custo-field">
                <label htmlFor="custoCompra">Custo de Compra</label>
                <CurrencyInput
                  id="custoCompra"
                  value={form.custoCompra}
                  className="produto-currency-input"
                  disabled
                  onChange={value =>
                    setForm({
                      ...form,
                      custoCompra: value
                    })
                  }
                />
              </div>

              <div className="form-group produto-lucro-field">
                <label htmlFor="lucroPercentual">Lucro (%) *</label>
                <input
                  id="lucroPercentual"
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={form.lucroPercentual}
                  onChange={e => {
                    const lucroPercentual = Number(e.target.value);
                    setForm(current => ({
                      ...current,
                      lucroPercentual,
                      precoVenda: current.custoCompra > 0
                        ? current.custoCompra * (1 + lucroPercentual / 100)
                        : current.precoVenda,
                    }));
                  }}
                />
              </div>

              <div className="form-group produto-preco-field">
                <label>Preço de Venda *</label>
                <CurrencyInput
                  value={form.precoVenda}
                  className="produto-currency-input"
                  onChange={value => {
                    setForm(current => ({
                      ...current,
                      precoVenda: value,
                      lucroPercentual: current.custoCompra > 0
                        ? ((value / current.custoCompra) - 1) * 100
                        : current.lucroPercentual,
                    }));
                  }}
                />
              </div>

              <div className="form-group produto-estoque-field">
                <label htmlFor="estoque">Quantidade em Estoque</label>
                <input
                  id="estoque"
                  type="number"
                  value={0}
                  disabled
                  max="9"
                />
              </div>

            </div>

          </div>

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

          {error && (
            <p className="form-error">
              {error}
            </p>
          )}

          <div className="form-page-footer">

            <button
              type="submit"
              className="btn-primary"
              disabled={saving}
            >
              {saving ? 'Salvando...' : 'Salvar'}
            </button>

            <button
              type="button"
              className="btn-secondary"
              onClick={() => onClose ? onClose() : navigate('/produtos')}
            >
              Cancelar
            </button>

          </div>

        </form>
      </div>

      {showCategoriaModal && createPortal(
        <CategoriaLookupModal
          zBase={lookupZBase}
          onSelect={(id, nome) => {
            setForm({ ...form, categoriaId: id });
            setNomeCategoria(nome);
            setShowCategoriaModal(false);
          }}
          onClose={() => setShowCategoriaModal(false)}
        />
      , document.body)}

      {showMarcaModal && createPortal(
        <MarcaLookupModal
          zBase={lookupZBase}
          onSelect={(id, nome) => {
            setForm({ ...form, marcaId: id });
            setNomeMarca(nome);
            setShowMarcaModal(false);
          }}
          onClose={() => setShowMarcaModal(false)}
        />
      , document.body)}

      {showUnidadeModal && createPortal(
        <UnidadeMedidaLookupModal
          zBase={lookupZBase}
          onSelect={(id, nome, sigla) => {
            setForm({ ...form, unidadeId: id });
            setNomeUnidade(sigla || nome);
            setShowUnidadeModal(false);
          }}
          onClose={() => setShowUnidadeModal(false)}
        />
      , document.body)}
    </div>
  );
}
