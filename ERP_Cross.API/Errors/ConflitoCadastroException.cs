namespace ERP_Cross.API.Errors;

public sealed class ConflitoCadastroException(string message) : InvalidOperationException(message);
