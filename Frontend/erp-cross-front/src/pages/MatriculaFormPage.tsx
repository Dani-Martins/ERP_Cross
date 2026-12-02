import { useState } from 'react';
import { createPortal } from 'react-dom';
import { isAxiosError } from 'axios';
import { Search } from 'lucide-react';
import { CondicaoPagamentoService } from '../services/condicaoPagamentoService';
import { MatriculaService } from '../services/matriculaService';
import { ParcelaCondicaoPagamentoService } from '../services/parcelaCondicaoPagamentoService';
import type { CondicaoPagamentoView, ParcelaCondicaoPagamentoView, PlanoView } from '../types/entities';
import ClienteLookupModal from '../components/ClienteLookupModal';
import PlanoLookupModal from '../components/PlanoLookupModal';
import CondicaoPagamentoLookupModal from '../components/CondicaoPagamentoLookupModal';

const hoje = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

export default function MatriculaFormPage({ onClose }: { onClose: () => void }) {
  const [cliente, setCliente] = useState<{ id: number; nome: string } | null>(null);
  const [plano, setPlano] = useState<PlanoView | null>(null);
  const [condicao, setCondicao] = useState<CondicaoPagamentoView | null>(null);
  const [definicoes, setDefinicoes] = useState<ParcelaCondicaoPagamentoView[]>([]);
  const [showCliente, setShowCliente] = useState(false);
  const [showPlano, setShowPlano] = useState(false);
  const [showCondicao, setShowCondicao] = useState(false);
  const [inicio, setInicio] = useState(hoje);
  const [loadingCondicao, setLoadingCondicao] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function selecionarCondicao(id: number) {
    setShowCondicao(false);
    setCondicao(null);
    setDefinicoes([]);
    setLoadingCondicao(true);
    setError('');
    try {
      const [condicaoRes, parcelasRes] = await Promise.all([
        CondicaoPagamentoService.getById(id),
        ParcelaCondicaoPagamentoService.getByCondicaoId(id),
      ]);
      if (!condicaoRes.data.ativo) {
        setError('A condição de pagamento selecionada está inativa.');
      } else if (parcelasRes.data.length === 0) {
        setError('A condição de pagamento não possui parcelas configuradas.');
      } else {
        setCondicao(condicaoRes.data);
        setDefinicoes([...parcelasRes.data].sort((a, b) => a.numero - b.numero));
      }
    } catch {
      setError('Não foi possível carregar a condição de pagamento selecionada.');
    } finally {
      setLoadingCondicao(false);
    }
  }

  const centavos = Math.round((plano?.valor ?? 0) * (100 - (condicao?.desconto ?? 0)));
  let acumulado = 0;
  const parcelas = definicoes.map((definicao, index) => {
    const data = new Date(`${hoje()}T00:00:00Z`);
    data.setUTCDate(data.getUTCDate() + definicao.dias);
    const valor = index === definicoes.length - 1
      ? centavos - acumulado : Math.round(centavos * definicao.percentual / 100);
    acumulado += valor;
    return {
      numero: definicao.numero,
      forma: definicao.nomeFormaPagamento,
      dataVencimento: !Number.isNaN(data.getTime()) && data.getUTCFullYear() <= 9999
        ? data.toISOString().slice(0, 10) : '',
      valor: valor / 100,
    };
  });

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    if (!cliente || !plano || !condicao || !inicio) {
      setError('Informe cliente, plano, data de início e condição de pagamento.');
      return;
    }
    if (parcelas.some(p => !p.dataVencimento)) {
      setError('Os vencimentos das parcelas excedem a data permitida.');
      return;
    }
    if (parcelas.some(p => p.valor <= 0)) {
      setError('O valor do plano com desconto deve permitir parcelas maiores que zero.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await MatriculaService.create({ clienteId: cliente.id, planoId: plano.id, condicaoPagamentoId: condicao.id, dataInicio: inicio });
      onClose();
    } catch (err) {
      setError(isAxiosError<{ message: string }>(err)
        ? err.response?.data?.message ?? 'Não foi possível cadastrar a matrícula.'
        : 'Não foi possível cadastrar a matrícula.');
      setSaving(false);
    }
  }

  return <>
  <form className="form-page" onSubmit={salvar}>
    <div className="form-section">
      <h2 className="form-section-title">Dados da Matrícula</h2>
      <div className="form-row produto-classificacao-row">
        <div className="form-group lookup-code-group">
          <label htmlFor="mat-cliente-id">Cód.</label>
          <div className="lookup-field" style={{ gap: '4px' }}>
            <input id="mat-cliente-id" type="text" className="lookup-input" value={cliente?.id ?? ''} placeholder="ID" style={{ textAlign: 'center' }} readOnly />
            <button type="button" className="btn-lookup" title="Pesquisar cliente" aria-label="Pesquisar cliente" onClick={() => setShowCliente(true)}><Search size={16} /></button>
          </div>
        </div>
        <div className="form-group produto-classificacao-value-field">
          <label htmlFor="mat-cliente">Cliente *</label>
          <input id="mat-cliente" type="text" className="lookup-input" value={cliente?.nome ?? ''} placeholder="Selecione um cliente..." readOnly />
        </div>
      </div>
      <div className="form-row produto-classificacao-row">
        <div className="form-group lookup-code-group">
          <label htmlFor="mat-plano-id">Cód.</label>
          <div className="lookup-field" style={{ gap: '4px' }}>
            <input id="mat-plano-id" type="text" className="lookup-input" value={plano?.id ?? ''} placeholder="ID" style={{ textAlign: 'center' }} readOnly />
            <button type="button" className="btn-lookup" title="Pesquisar plano" aria-label="Pesquisar plano" onClick={() => setShowPlano(true)}><Search size={16} /></button>
          </div>
        </div>
        <div className="form-group produto-classificacao-value-field">
          <label htmlFor="mat-plano">Plano *</label>
          <input id="mat-plano" type="text" className="lookup-input" value={plano?.nomePlano ?? ''} placeholder="Selecione um plano..." readOnly />
        </div>
      </div>
      {plano && <p>{plano.duracaoMeses} {plano.duracaoMeses === 1 ? 'mês' : 'meses'} — {plano.valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</p>}
      <div className="form-group matricula-data-field"><label htmlFor="mat-inicio">Data de início *</label><input id="mat-inicio" type="date" value={inicio} onChange={e => setInicio(e.target.value)} required /></div>
    </div>
    <div className="form-section">
      <h2 className="form-section-title">Conta a Receber</h2>
      <div className="form-row produto-classificacao-row">
        <div className="form-group lookup-code-group">
          <label htmlFor="mat-condicao-id">Cód.</label>
          <div className="lookup-field" style={{ gap: '4px' }}>
            <input id="mat-condicao-id" type="text" className="lookup-input" value={condicao?.id ?? ''} placeholder="ID" style={{ textAlign: 'center' }} readOnly />
            <button type="button" className="btn-lookup" title="Pesquisar condição de pagamento" aria-label="Pesquisar condição de pagamento" onClick={() => setShowCondicao(true)} disabled={loadingCondicao}><Search size={16} /></button>
          </div>
        </div>
        <div className="form-group produto-classificacao-value-field">
          <label htmlFor="mat-condicao">Condição de pagamento *</label>
          <input id="mat-condicao" type="text" className="lookup-input" value={condicao?.nomeCondicao ?? ''} placeholder={loadingCondicao ? 'Carregando...' : 'Selecione uma condição...'} readOnly />
        </div>
      </div>
      {plano && condicao && <p>Total com desconto de pontualidade ({condicao.desconto}%): {(centavos / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</p>}
      {plano && condicao && <div className="lookup-table-wrap"><table className="data-table"><thead><tr><th>Parcela</th><th>Forma de pagamento</th><th>Vencimento</th><th>Valor</th></tr></thead>
        <tbody>{parcelas.map(p => <tr key={p.numero}><td>{p.numero}</td><td>{p.forma}</td><td>{p.dataVencimento.split('-').reverse().join('/')}</td><td>{p.valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</td></tr>)}</tbody>
      </table></div>}
    </div>
    {error && <p className="form-error" role="alert">{error}</p>}
    <div className="form-page-footer"><button className="btn-primary" type="submit" disabled={saving || loadingCondicao}>{saving ? 'Salvando...' : 'Salvar'}</button><button className="btn-secondary" type="button" onClick={onClose}>Cancelar</button></div>
  </form>
  {showCliente && createPortal(<ClienteLookupModal onClose={() => setShowCliente(false)} onSelect={(id, nome) => {
    setCliente({ id, nome });
    setShowCliente(false);
  }} />, document.body)}
  {showPlano && createPortal(<PlanoLookupModal onClose={() => setShowPlano(false)} onSelect={selecionado => {
    setPlano(selecionado);
    setShowPlano(false);
  }} />, document.body)}
  {showCondicao && createPortal(<CondicaoPagamentoLookupModal onClose={() => setShowCondicao(false)} onSelect={id => { void selecionarCondicao(id); }} />, document.body)}
  </>;
}
