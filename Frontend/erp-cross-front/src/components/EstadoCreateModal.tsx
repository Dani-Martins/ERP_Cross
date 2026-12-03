import EstadoFormPage from '../pages/EstadoFormPage';
import CadastroFormModal from './CadastroFormModal';

interface Props {
  onCreated: (id: number, nome: string) => void;
  onClose: () => void;
  zBase?: number;
}

export default function EstadoCreateModal({ onCreated, onClose, zBase = 1100 }: Props) {
  return (
    <CadastroFormModal title="Novo Estado" onClose={onClose} zBase={zBase} maxWidth={720}>
      <EstadoFormPage onClose={onClose} onCreated={onCreated} lookupZBase={zBase + 1} />
    </CadastroFormModal>
  );
}
