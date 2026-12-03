import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate, useParams } from 'react-router-dom';
import type { AxiosError } from 'axios';
import { Truck, Search, Plus, Trash2 } from 'lucide-react';
import { TransportadoraService } from '../services/transportadoraService';
import { VeiculoService } from '../services/veiculoService';
import { CidadeService } from '../services/cidadeService';
import type { TransportadoraCreate, VeiculoCreate } from '../types/entities';
import { formatCPF, validateCPF, formatCNPJ, validateCNPJ, formatRG, validateRG, formatIE, validateIE, formatPhone, formatCEP } from '../utils/formatting';
import CidadeLookupModal from '../components/CidadeLookupModal';
import CondicaoPagamentoLookupModal from '../components/CondicaoPagamentoLookupModal';
import VeiculosByTransportadoraLookupModal from '../components/VeiculosByTransportadoraLookupModal';
import VeiculoLookupModal from '../components/VeiculoLookupModal';
import './PaisesPage.css';

interface VeiculoCarrinho {
  _key: number;
  veiculoId: number;
  placa: string;
  modelo: string;
  marca: string;
  ano: number | null;
  pendente?: boolean;
  novo?: VeiculoCreate;
  vinculoId?: number;
  vinculoPrincipal?: boolean;
}

let _key = 1;
function nextKey() { return _key++; }

function toInput(value: string | null | undefined) {
  return value ?? '';
}

const EMPTY: TransportadoraCreate = {
  nome: '',
  nomeFantasia: '',
  cpfCnpj: '',
  rgIe: '',
  contato2: '',
  celular: '',
  email: '',
  cep: '',
  endereco: '',
  numero: '',
  complemento: '',
  bairro: '',
  idCidade: 0,
  tipoPessoa: 'PJ',
  idCondicaoPagamento: 0,
  ativo: true,
};

export default function TransportadoraFormPage({ transportadoraId, onClose, onCreated, lookupZBase = 1001 }: {
  transportadoraId?: number;
  onClose?: () => void;
  onCreated?: (id: number, nome: string) => void;
  lookupZBase?: number;
} = {}) {

  const routeParams = useParams();
  const id = onCreated ? undefined : transportadoraId?.toString() ?? routeParams.id;

  const navigate = useNavigate();

  const isEdit = !!id;

  const [form, setForm] =
    useState<TransportadoraCreate>(EMPTY);

  const [loading, setLoading] =
    useState(true);

  const [saving, setSaving] =
    useState(false);

  const [error, setError] =
    useState('');

  const [nomeCidade, setNomeCidade] =
    useState('');

  const [nomeCondicao, setNomeCondicao] =
    useState('');

  const [nextId, setNextId] =
    useState<string>('');

  const [showCondicaoModal, setShowCondicaoModal] = useState(false);
  const [showCidadeModal, setShowCidadeModal] = useState(false);
  const [showVeiculoModal, setShowVeiculoModal] = useState(false);
  const [veiculos, setVeiculos] = useState<VeiculoCarrinho[]>([]);
  const [veiculosRemover, setVeiculosRemover] = useState<number[]>([]);
  const [buscandoCEP, setBuscandoCEP] = useState(false);
  const [erroCEP, setErroCEP] = useState('');
  const consultaCEP = useRef(0);
  const cidadeSelecionada = useRef(0);

  useEffect(() => () => { consultaCEP.current++; }, []);

  useEffect(() => {
    if (!isEdit) {
      TransportadoraService.getAll()
        .then((res) => {
          const maxId = res.data.length > 0 ? Math.max(...res.data.map(t => t.id)) : 0;
          setNextId(String(maxId + 1));
        })
        .catch(() => setNextId(''))
        .finally(() => setLoading(false));
      return;
    }

    TransportadoraService.getById(Number(id))
      .then(res => {
        const t = res.data;
        setForm({
          nome: t.nome,
          nomeFantasia: toInput(t.nomeFantasia),
          cpfCnpj: t.cpfCnpj,
          rgIe: toInput(t.rgIe),
          contato2: toInput(t.contato2),
          celular: toInput(t.celular),
          email: toInput(t.email),
          cep: toInput(t.cep),
          endereco: toInput(t.endereco),
          numero: toInput(t.numero),
          complemento: toInput(t.complemento),
          bairro: toInput(t.bairro),
          idCidade: t.idCidade,
          tipoPessoa: t.tipoPessoa ?? 'PJ',
          idCondicaoPagamento: t.idCondicaoPagamento ?? 0,
          ativo: t.ativo,
        });
        setNomeCidade(t.nomeCidade ?? '');
        cidadeSelecionada.current = t.idCidade;
        setNomeCondicao(t.nomeCondicaoPagamento ?? '');
        setNextId(String(t.id));
      })
      .catch(() => navigate('/transportadoras'))
      .finally(() => setLoading(false));
  }, [id, isEdit, navigate]);

  useEffect(() => {
    if (!isEdit || !id) return;
    let active = true;
    VeiculoService.getByTransportadora(Number(id))
      .then(res => {
        if (active) setVeiculos(res.data.filter(v => v.ativo).map(v => ({
          _key: nextKey(), veiculoId: v.id, placa: v.placa, modelo: v.modelo, marca: v.marca, ano: v.ano,
          vinculoId: v.vinculoId, vinculoPrincipal: v.vinculoPrincipal,
        })));
      })
      .catch(() => { if (active) setError('Não foi possível carregar os veículos vinculados.'); });
    return () => { active = false; };
  }, [id, isEdit]);

  async function buscarEnderecoPorCEP(cep: string, consulta: number) {
    const clean = cep.replace(/\D/g, '');
    setBuscandoCEP(true);
    try {
      const res = await fetch(`https://viacep.com.br/ws/${clean}/json/`);
      if (!res.ok) throw new Error('Falha ao consultar o CEP.');
      const data: { erro?: boolean; logradouro?: string; bairro?: string; localidade?: string; ddd?: string } = await res.json();
      if (consultaCEP.current !== consulta) return;
      if (data.erro) {
        setErroCEP('CEP não encontrado. Preencha o endereço manualmente.');
        return;
      }
      setForm(prev => ({
        ...prev,
        endereco: prev.endereco?.trim() ? prev.endereco : (data.logradouro?.toUpperCase() ?? ''),
        bairro: prev.bairro?.trim() ? prev.bairro : (data.bairro?.toUpperCase() ?? ''),
      }));
      if (!cidadeSelecionada.current && data.localidade && data.ddd) {
        const cidades = await CidadeService.getAll(data.localidade);
        if (consultaCEP.current !== consulta || cidadeSelecionada.current) return;
        const matches = cidades.data.filter(c => c.ativo && c.nomeCidade.toUpperCase() === data.localidade?.toUpperCase() && c.ddd === data.ddd);
        if (matches.length === 1) {
          cidadeSelecionada.current = matches[0].id;
          setForm(prev => ({ ...prev, idCidade: matches[0].id }));
          setNomeCidade(matches[0].nomeCidade);
        } else {
          setErroCEP('Selecione a cidade manualmente.');
        }
      }
    } catch {
      if (consultaCEP.current === consulta)
        setErroCEP('Não foi possível consultar o CEP. Preencha o endereço manualmente.');
    } finally {
      if (consultaCEP.current === consulta) setBuscandoCEP(false);
    }
  }

async function handleSave(e: React.FormEvent) {
  e.preventDefault();

  if (!form.nome.trim()) {
    setError('Nome é obrigatório.');
    return;
  }

  if (!form.cpfCnpj.trim()) {
    setError('CPF/CNPJ é obrigatório.');
    return;
  }

  if (form.tipoPessoa === 'PF') {
    if (!validateCPF(form.cpfCnpj)) {
      setError('CPF inválido.');
      return;
    }
  } else {
    if (!validateCNPJ(form.cpfCnpj)) {
      setError('CNPJ inválido.');
      return;
    }
  }

  if (form.rgIe) {
    if (form.tipoPessoa === 'PF') {
      if (!validateRG(form.rgIe)) {
        setError('RG inválido.');
        return;
      }
    } else {
      if (!validateIE(form.rgIe)) {
        setError('Inscrição Estadual inválida.');
        return;
      }
    }
  }

  if (!form.idCidade) {
    setError('Cidade é obrigatória.');
    return;
  }

  if (!form.idCondicaoPagamento) {
    setError('Condição de pagamento é obrigatória.');
    return;
  }

  if (!form.celular?.trim()) {
    setError('Celular é obrigatório.');
    return;
  }

  if (!form.email?.trim()) {
    setError('E-mail é obrigatório.');
    return;
  }

  if (!form.cep?.trim()) {
    setError('CEP é obrigatório.');
    return;
  }

  if (!form.endereco?.trim()) {
    setError('Endereço é obrigatório.');
    return;
  }

  if (!form.numero?.trim()) {
    setError('Número é obrigatório.');
    return;
  }

  if (!form.bairro?.trim()) {
    setError('Bairro é obrigatório.');
    return;
  }

  const pendentes = isEdit ? veiculos.filter(v => v.pendente) : veiculos;
  if (pendentes.length > 0) {
    if (!form.ativo && pendentes.some(v => !v.novo || v.novo.ativo)) {
      setError('Ative a transportadora para cadastrar os veículos selecionados.');
      return;
    }
    const placasPendentes = pendentes.map(v => v.placa.toUpperCase().replace(/[^A-Z0-9]/g, ''));
    if (placasPendentes.some(placa => !placa)) {
      setError('Informe uma nova placa para cada veículo selecionado.');
      return;
    }
    const placas = veiculos.map(v => v.placa.toUpperCase().replace(/[^A-Z0-9]/g, '')).filter(Boolean);
    if (new Set(placas).size !== placas.length) {
      setError('Cada veículo deve ter uma placa diferente.');
      return;
    }
  }

  setSaving(true);
  setError('');

  try {

    if (isEdit) {

      await TransportadoraService.update(
        Number(id),
        { ...form, veiculos: pendentes.map(v => ({ veiculoOrigemId: v.veiculoId, placa: v.placa.trim() })), veiculosRemover }
      );

    } else {

      const res = await TransportadoraService.create({
        ...form,
        veiculos: veiculos.filter(v => !v.novo).map(v => ({ veiculoOrigemId: v.veiculoId, placa: v.placa.trim() })),
        veiculosNovos: veiculos.flatMap(v => {
          if (!v.novo) return [];
          return [{
            placa: v.placa.trim(), modelo: v.novo.modelo, marca: v.novo.marca,
            ano: v.novo.ano, descricao: v.novo.descricao, ativo: v.novo.ativo,
          }];
        }),
      });
      if (onCreated) {
        onCreated(res.data.id, res.data.nome);
        return;
      }

    }

    if (onClose) onClose();
    else navigate('/transportadoras');

  } catch (err) {

    const axiosErr =
      err as AxiosError<{ message: string }>;

    if (axiosErr.response?.status === 409 || axiosErr.response?.status === 400) {

      setError(
        axiosErr.response.data?.message ??
        'Não foi possível salvar. Verifique os dados informados.'
      );

    } else {

      setError(
        'Erro ao salvar a transportadora.'
      );

    }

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
const mostrarAcoesPendentes = !isEdit || veiculos.some(v => v.pendente || (v.vinculoId && !v.vinculoPrincipal));
return (
  <>
    <div className="page-container">

      <div className="page-header">

        <div className="page-title-area">

          <Truck
            size={24}
            className="page-title-icon"
          />

          <h1 className="page-title">
            {isEdit
              ? 'Editar Transportadora'
              : 'Nova Transportadora'}
          </h1>

        </div>

      </div>

      <div className="form-card">

        <form
          onSubmit={handleSave}
          className="form-page"
        >

          {/* Dados Gerais */}

          <div className="form-section">

            <h2 className="form-section-title">
              Dados Gerais
            </h2>

            <div className="form-group id-field">
              <label htmlFor="id">Código</label>
              <input id="id" type="text" readOnly value={nextId} />
            </div>

            <div className="form-group">
              <label>Tipo de Pessoa *</label>
              <div style={{ display: 'flex', gap: 16, alignItems: 'center', paddingTop: 4 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontWeight: 500 }}>
                  <input
                    type="radio"
                    name="tipoPessoa"
                    checked={form.tipoPessoa === 'PF'}
                    onChange={() => setForm({ ...form, tipoPessoa: 'PF', cpfCnpj: '', rgIe: '' })}
                    style={{ accentColor: '#D4A017' }}
                  />
                  Pessoa Física
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontWeight: 500 }}>
                  <input
                    type="radio"
                    name="tipoPessoa"
                    checked={form.tipoPessoa === 'PJ'}
                    onChange={() => setForm({ ...form, tipoPessoa: 'PJ', cpfCnpj: '', rgIe: '' })}
                    style={{ accentColor: '#D4A017' }}
                  />
                  Pessoa Jurídica
                </label>
              </div>
            </div>

            <div className="form-row">

              <div className="form-group" style={{ gridColumn: 'span 2' }}>

                <label>Transportadora *</label>

                <input
                  type="text"
                  value={form.nome}
                  onChange={e =>
                    setForm({
                      ...form,
                      nome: e.target.value.toUpperCase()
                    })
                  }
                />

              </div>

            </div>

            {form.tipoPessoa === 'PJ' && (
              <div className="form-group transportadora-fantasia-field">

                <label>Nome Fantasia</label>

                <input
                  type="text"
                  value={form.nomeFantasia ?? ''}
                  onChange={e =>
                    setForm({
                      ...form,
                      nomeFantasia: e.target.value.toUpperCase()
                    })
                  }
                />

              </div>
            )}

            <div className="form-row transportadora-documentos-row">

              <div className={`form-group ${form.tipoPessoa === 'PF' ? 'transportadora-cpf-field' : 'transportadora-cnpj-field'}`}>

                <label>

                  {form.tipoPessoa === 'PF'
                    ? 'CPF *'
                    : 'CNPJ *'}

                </label>

                <input
                  type="text"
                  maxLength={form.tipoPessoa === 'PF' ? 14 : 18}
                  value={form.cpfCnpj}
                  onChange={e => {

                    const valor =
                      form.tipoPessoa === 'PF'
                        ? formatCPF(e.target.value)
                        : formatCNPJ(e.target.value);

                    setForm({
                      ...form,
                      cpfCnpj: valor
                    });

                  }}
                />

              </div>

              <div className={`form-group ${form.tipoPessoa === 'PF' ? 'transportadora-rg-field' : 'transportadora-ie-field'}`}>

                <label>

                  {form.tipoPessoa === 'PF'
                    ? 'RG'
                    : 'Inscrição Estadual'}

                </label>

                <input
                  type="text"
                  maxLength={form.tipoPessoa === 'PF' ? 12 : 14}
                  value={form.rgIe ?? ''}
                  onChange={e => {

                    const valor =
                      form.tipoPessoa === 'PF'
                        ? formatRG(e.target.value)
                        : formatIE(e.target.value);

                    setForm({
                      ...form,
                      rgIe: valor
                    });

                  }}
                />

              </div>

            </div>

          </div>
                    {/* Contato */}

          <div className="form-section">

            <h2 className="form-section-title">
              Contato
            </h2>

            <div className="form-row transportadora-contato-row">

              <div className="form-group transportadora-telefone-field">

                <label>Celular *</label>

                <input
                  type="text"
                  value={form.celular ?? ''}
                  onChange={e =>
                    setForm({
                      ...form,
                      celular: formatPhone(e.target.value)
                    })
                  }
                />

              </div>

              <div className="form-group transportadora-telefone-field">

                <label>Contato 2</label>

                <input
                  type="text"
                  value={form.contato2 ?? ''}
                  onChange={e =>
                    setForm({
                      ...form,
                      contato2: e.target.value.toUpperCase()
                    })
                  }
                />

              </div>

              <div className="form-group transportadora-email-field">

                <label>E-mail *</label>

                <input
                  type="email"
                  value={form.email ?? ''}
                  onChange={e =>
                    setForm({
                      ...form,
                      email: e.target.value.toUpperCase()
                    })
                  }
                />

              </div>

            </div>

          </div>
                    {/* Endereço */}

          <div className="form-section">

            <h2 className="form-section-title">
              Endereço
            </h2>

            <div className="form-row transportadora-endereco-row">

              <div className="form-group transportadora-cep-field">

                <label>CEP *</label>

                <input
                  type="text"
                  value={form.cep ?? ''}
                  onChange={e => {
                    const cep = formatCEP(e.target.value);
                    const consulta = ++consultaCEP.current;
                    setForm(prev => ({ ...prev, cep }));
                    setErroCEP('');
                    if (cep.replace(/\D/g, '').length === 8) void buscarEnderecoPorCEP(cep, consulta);
                    else setBuscandoCEP(false);
                  }}
                />
                {buscandoCEP && <small>Buscando endereço...</small>}
                {erroCEP && <small role="status">{erroCEP}</small>}

              </div>

              <div className="form-group transportadora-endereco-field">

                <label>Endereço *</label>

                <input
                  type="text"
                  value={form.endereco ?? ''}
                  onChange={e =>
                    setForm({
                      ...form,
                      endereco: e.target.value.toUpperCase()
                    })
                  }
                />

              </div>

            </div>

            <div className="form-row transportadora-numero-row">

              <div className="form-group transportadora-numero-field">

                <label>Número *</label>

                <input
                  type="text"
                  value={form.numero ?? ''}
                  onChange={e =>
                    setForm({
                      ...form,
                      numero: e.target.value.toUpperCase()
                    })
                  }
                />

              </div>

              <div className="form-group transportadora-complemento-field">

                <label>Complemento</label>

                <input
                  type="text"
                  value={form.complemento ?? ''}
                  onChange={e =>
                    setForm({
                      ...form,
                      complemento: e.target.value.toUpperCase()
                    })
                  }
                />

              </div>

            </div>

            <div className="form-row transportadora-bairro-cidade-row">

              <div className="form-group">

                <label>Bairro *</label>

                <input
                  type="text"
                  value={form.bairro ?? ''}
                  onChange={e =>
                    setForm({
                      ...form,
                      bairro: e.target.value.toUpperCase()
                    })
                  }
                />

              </div>

              <div className="form-group lookup-code-group">
                <label>Cód.</label>
                <div style={{ display: 'flex', gap: '4px' }}>
                  <input
                    type="text"
                    value={form.idCidade > 0 ? form.idCidade : ''}
                    placeholder="ID"
                    readOnly
                    className="lookup-input"
                    style={{ width: '100%', textAlign: 'center' }}
                  />
                  <button
                    type="button"
                    className="btn-lookup"
                    onClick={() => setShowCidadeModal(true)}
                    title="Pesquisar cidade"
                    style={{ padding: '4px 8px' }}
                  >
                    <Search size={16} />
                  </button>
                </div>
              </div>

              <div className="form-group" style={{ flex: 1 }}>
                <label>Cidade *</label>
                <input
                  type="text"
                  value={nomeCidade}
                  placeholder="Selecione uma cidade..."
                  readOnly
                  className="lookup-input"
                />
              </div>

            </div>

          </div>

          {/* Veículos */}
          <div className="form-section">
            <h2 className="form-section-title">Veículos</h2>
            {veiculos.length > 0 && (
              <div style={{ marginBottom: '1rem' }}>
                <small style={{ color: 'var(--text-muted)' }}>
                  {veiculos.length} veículo(s) vinculado(s)
                </small>
                <div style={{ marginTop: '0.8rem', overflowX: 'auto' }}>
                  <table className="data-table transportadora-veiculos-table">
                    <thead>
                      <tr>
                        <th>PLACA</th>
                        <th>MODELO</th>
                        <th>MARCA</th>
                        <th>ANO</th>
                        {mostrarAcoesPendentes && <th>AÇÃO</th>}
                      </tr>
                    </thead>
                    <tbody>
                      {veiculos.map((v) => (
                        <tr key={v._key}>
                          <td>
                              {!isEdit || v.pendente ? (
                              <div className="form-group transportadora-placa-field">
                                <input
                                  type="text"
                                  aria-label={`Nova placa para ${v.modelo}`}
                                  maxLength={v.novo ? 8 : 10}
                                  value={v.placa}
                                  onChange={e => setVeiculos(prev => prev.map(item =>
                                    item._key === v._key ? { ...item, placa: e.target.value.toUpperCase() } : item))}
                                />
                              </div>
                              ) : v.placa}
                          </td>
                          <td>{v.modelo}{v.novo && !v.novo.ativo ? ' (inativo)' : ''}</td>
                          <td>{v.marca}</td>
                          <td style={{ textAlign: 'center' }}>{v.ano}</td>
                          {mostrarAcoesPendentes && (
                            <td>
                              {(!isEdit || v.pendente || (v.vinculoId && !v.vinculoPrincipal)) && (
                              <button type="button" className="btn-icon btn-delete" title="Remover veículo"
                                onClick={() => {
                                  const vinculoId = v.vinculoId;
                                  if (isEdit && vinculoId && !v.pendente)
                                    setVeiculosRemover(prev => [...prev, vinculoId]);
                                  setVeiculos(prev => prev.filter(item => item._key !== v._key));
                                }}>
                                <Trash2 size={15} />
                              </button>
                              )}
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
            <button
              type="button"
              className="btn-primary"
              onClick={() => setShowVeiculoModal(true)}
              style={{ display: 'flex', alignItems: 'center', gap: 8 }}
            >
              <Plus size={16} /> Adicionar Veículo
            </button>
            {!isEdit && <small>Cadastre um veículo novo ou selecione um modelo e informe a placa desta transportadora.</small>}
            {isEdit && veiculos.some(v => v.pendente) && <small>Informe a placa desta transportadora para cada modelo selecionado.</small>}
          </div>

          {/* Financeiro */}

          <div className="form-section">

            <h2 className="form-section-title">
              Informações Financeiras
            </h2>

            <div className="form-row transportadora-condicao-row">

              <div className="form-group lookup-code-group">

                <label>Cód.</label>

                <div style={{ display: 'flex', gap: '4px' }}>

                  <input
                    type="text"
                    value={form.idCondicaoPagamento > 0 ? form.idCondicaoPagamento : ''}
                    placeholder="ID"
                    readOnly
                    className="lookup-input"
                    style={{ width: '100%', textAlign: 'center' }}
                  />

                  <button
                    type="button"
                    className="btn-lookup"
                    onClick={() =>
                      setShowCondicaoModal(true)
                    }
                    title="Pesquisar condição de pagamento"
                    style={{ padding: '4px 8px' }}
                  >
                    <Search size={16} />
                  </button>

                </div>

              </div>

              <div className="form-group" style={{ flex: 1 }}>

                <label>Condição de Pagamento *</label>

                <input
                  type="text"
                  value={nomeCondicao}
                  placeholder="Selecione uma condição..."
                  readOnly
                  className="lookup-input"
                />

              </div>

            </div>

          </div>

          {/* Situação */}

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
                      {error && (
            <div className="form-error">
              {error}
            </div>
          )}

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
              onClick={() => onClose ? onClose() : navigate('/transportadoras')}
            >
              Cancelar
            </button>

          </div>

        </form>

      </div>

    </div>

    {showCidadeModal && createPortal(
      <CidadeLookupModal
        zBase={lookupZBase}
        onClose={() => setShowCidadeModal(false)}
        onSelect={(id, nome) => {

          cidadeSelecionada.current = id;
          setForm(prev => ({ ...prev, idCidade: id }));

          setNomeCidade(nome);

          setShowCidadeModal(false);

        }}
      />
    , document.body)}

    {showCondicaoModal && createPortal(
      <CondicaoPagamentoLookupModal
        zBase={lookupZBase}
        onClose={() => setShowCondicaoModal(false)}
        onSelect={(id, nome) => {

          setForm({
            ...form,
            idCondicaoPagamento: id
          });

          setNomeCondicao(nome);

          setShowCondicaoModal(false);

        }}
      />
    , document.body)}

    {showVeiculoModal && isEdit && createPortal(
      <VeiculosByTransportadoraLookupModal
        transportadoraId={Number(id)}
        onSelect={(veiculoId, modelo, marca, ano) => {
          setVeiculos(prev => [...prev, { _key: nextKey(), veiculoId, placa: '', pendente: true, modelo, marca, ano }]);
          setShowVeiculoModal(false);
        }}
        onCreated={(veiculoId, placa, modelo, marca, ano) => {
          setVeiculos(prev => [...prev, { _key: nextKey(), veiculoId, placa, modelo, marca, ano }]);
          setShowVeiculoModal(false);
        }}
        onClose={() => setShowVeiculoModal(false)}
        zBase={lookupZBase}
      />
    , document.body)}

    {showVeiculoModal && !isEdit && createPortal(
      <VeiculoLookupModal
        zBase={lookupZBase}
        nomeTransportadoraPendente={form.nome}
        onCreateDraft={novo => {
          const placa = novo.placa.toUpperCase().replace(/[^A-Z0-9]/g, '');
          if (veiculos.some(v => v.placa.toUpperCase().replace(/[^A-Z0-9]/g, '') === placa))
            return 'Já existe um veículo com esta placa no cadastro da transportadora.';
          setVeiculos(prev => [...prev, {
            _key: nextKey(), veiculoId: 0, placa: novo.placa, modelo: novo.modelo,
            marca: novo.marca, ano: novo.ano, novo,
          }]);
          setShowVeiculoModal(false);
          return undefined;
        }}
        onClose={() => setShowVeiculoModal(false)}
        onSelect={(veiculoId, _placa, modelo, marca, ano) => {
          setVeiculos(prev => [...prev, { _key: nextKey(), veiculoId, placa: '', pendente: true, modelo, marca, ano }]);
          setShowVeiculoModal(false);
        }}
      />
    , document.body)}

  </>
);
}
