import api from './api';
import type { PlanoView, PlanoCreate, PlanoUpdate } from '../types/entities';

export const PlanoService = {
  getAll: () => api.get<PlanoView[]>('/Plano'),
  getProximoId: () => api.get<number>('/Plano/proximo-id'),
  getById: (id: number) => api.get<PlanoView>(`/Plano/${id}`),
  create: (data: PlanoCreate) => api.post<PlanoView>('/Plano', data),
  update: (id: number, data: PlanoUpdate) => api.put<void>(`/Plano/${id}`, data),
  remove: (id: number) => api.delete<void>(`/Plano/${id}`),
};
