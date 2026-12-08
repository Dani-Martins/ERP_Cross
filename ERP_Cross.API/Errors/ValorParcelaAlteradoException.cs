namespace ERP_Cross.API.Errors;

public sealed class ValorParcelaAlteradoException()
    : InvalidOperationException("O valor da parcela foi alterado. Feche e abra a confirmação novamente.");
