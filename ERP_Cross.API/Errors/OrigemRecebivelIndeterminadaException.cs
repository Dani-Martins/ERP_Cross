namespace ERP_Cross.API.Errors;

public sealed class OrigemRecebivelIndeterminadaException(long notaId)
    : InvalidOperationException($"A nota de venda {notaId} possui contas sem origem identificada. Elas foram preservadas e não podem ser sincronizadas automaticamente.");
