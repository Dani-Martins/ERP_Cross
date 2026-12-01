import api from './api';
import type { MatriculaView } from '../types/entities';

export const MatriculaService = {
  getAll: () => api.get<MatriculaView[]>('/Matricula'),
  getById: (id: number) => api.get<MatriculaView>(`/Matricula/${id}`),
};
