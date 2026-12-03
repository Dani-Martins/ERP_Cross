import UnidadeMedidaFormPage from '../pages/UnidadeMedidaFormPage';
import CadastroFormModal from './CadastroFormModal';

interface Props {
  onCreated: (id: number, nome: string, sigla?: string) => void;
  onClose: () => void;
  zBase?: number;
}

export default function UnidadeMedidaCreateModal({ onCreated, onClose, zBase = 1100 }: Props) {
  return (
    <CadastroFormModal title="Nova Unidade de Medida" onClose={onClose} zBase={zBase} maxWidth={400}>
      <UnidadeMedidaFormPage onClose={onClose} onCreated={onCreated} />
    </CadastroFormModal>
  );
}
