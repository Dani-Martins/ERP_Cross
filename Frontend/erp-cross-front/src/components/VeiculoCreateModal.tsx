import VeiculoFormPage from '../pages/VeiculoFormPage';
import CadastroFormModal from './CadastroFormModal';
import type { VeiculoCreate } from '../types/entities';

interface Props {
  onCreated?: (id: number, placa: string, modelo: string, marca: string, ano: number | null) => void;
  onDraft?: (veiculo: VeiculoCreate) => string | undefined;
  nomeTransportadoraPendente?: string;
  onClose: () => void;
  defaultTransportadoraId?: number;
  zBase?: number;
}

export default function VeiculoCreateModal({ onCreated, onDraft, nomeTransportadoraPendente, onClose, defaultTransportadoraId = 0, zBase = 1100 }: Props) {
  return (
    <CadastroFormModal title="Novo Veículo" onClose={onClose} zBase={zBase} maxWidth={560}>
      <VeiculoFormPage onClose={onClose} onCreated={onCreated} onDraft={onDraft} nomeTransportadoraPendente={nomeTransportadoraPendente} defaultTransportadoraId={defaultTransportadoraId} lookupZBase={zBase + 1} />
    </CadastroFormModal>
  );
}
