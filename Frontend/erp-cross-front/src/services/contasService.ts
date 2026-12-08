import api from './api';
import type {
  ContaReceberView, ContaReceberCreate, ContaReceberUpdate, ContaReceberLoteCreate, ContaReceberBaixaLote, ContaReceberParcelasCreate,
  ContaPagarView, ContaPagarCreate, ContaPagarUpdate, ContaPagarParcela,
} from '../types/entities';

export const ContaReceberService = {
  getAll: () => api.get<ContaReceberView[]>('/ContaReceber'),
  sincronizarNotasVenda: () => api.post<{ parcelasCriadas: number; notasPendentes: number[] }>('/ContaReceber/sincronizar-notas-venda'),
  getById: (id: number) => api.get<ContaReceberView>(`/ContaReceber/${id}`),
  getProximoNumero: () => api.get<number>('/ContaReceber/proximo-numero'),
  create: (data: ContaReceberCreate) => api.post<ContaReceberView>('/ContaReceber', data),
  createParcelas: (data: ContaReceberParcelasCreate) => api.post<ContaReceberView[]>('/ContaReceber/parcelas', data),
  createLote: (data: ContaReceberLoteCreate) => api.post<ContaReceberView[]>('/ContaReceber/lote', data),
  baixaLote: (data: ContaReceberBaixaLote) => api.post<{ atualizadas: number }>('/ContaReceber/baixa-lote', data),
  valorRecebimento: (id: number, dataRecebimento: string) =>
    api.get<{ valor: number }>(`/ContaReceber/${id}/valor-recebimento`, { params: { dataRecebimento } }),
  receber: (id: number, dataRecebimento: string, valorEsperado: number) =>
    api.post<void>(`/ContaReceber/${id}/receber`, { dataRecebimento, valorEsperado }),
  update: (id: number, data: ContaReceberUpdate) => api.put<void>(`/ContaReceber/${id}`, data),
  remove: (id: number) => api.delete<void>(`/ContaReceber/${id}`),
};

export const ContaPagarService = {
  getAll: () => api.get<ContaPagarView[]>('/ContaPagar'),
  getById: (id: number) => api.get<ContaPagarView>(`/ContaPagar/${id}`),
  create: (data: ContaPagarCreate) => api.post<ContaPagarView>('/ContaPagar', data),
  getParcelas: (id: number) => api.get<ContaPagarParcela[]>(`/ContaPagar/${id}/parcelas`),
  valorPagamento: (parcelaId: number, dataPagamento: string) =>
    api.get<{ valor: number }>(`/ContaPagar/parcelas/${parcelaId}/valor-pagamento`, { params: { dataPagamento } }),
  pagarParcela: (parcelaId: number, dataPagamento: string, valorEsperado: number) =>
    api.post<void>(`/ContaPagar/parcelas/${parcelaId}/pagar`, { dataPagamento, valorEsperado }),
  sincronizarNotas: () => api.post<{ criadas: number }>('/ContaPagar/sincronizar-notas'),
  update: (id: number, data: ContaPagarUpdate) => api.put<void>(`/ContaPagar/${id}`, data),
  remove: (id: number) => api.delete<void>(`/ContaPagar/${id}`),
};
