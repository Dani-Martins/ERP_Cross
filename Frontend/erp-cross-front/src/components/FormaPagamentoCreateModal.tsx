import FormaPagamentoFormPage from '../pages/FormaPagamentoFormPage';
import CadastroFormModal from './CadastroFormModal';

interface Props {
  onCreated: (id: number, nome: string) => void;
  onClose: () => void;
  zBase?: number;
}

export default function FormaPagamentoCreateModal({ onCreated, onClose, zBase = 1100 }: Props) {
  return (
    <CadastroFormModal title="Nova Forma de Pagamento" onClose={onClose} zBase={zBase} maxWidth={500}>
      <FormaPagamentoFormPage onClose={onClose} onCreated={onCreated} />
    </CadastroFormModal>
  );
}
