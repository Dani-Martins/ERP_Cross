#nullable enable
namespace ERP_Cross.API.Entities;

public class Matricula
{
    public int Id { get; set; }
    public long? NotaVendaId { get; set; }
    public int PlanoId { get; set; }
    public string NomePlano { get; set; } = string.Empty;
    public int DuracaoMeses { get; set; }
    public decimal Valor { get; set; }
    public DateTime DataInicio { get; set; }
    public DateTime DataFim { get; set; }
    public DateTime DataCriacao { get; set; }
    public int ClienteId { get; set; }
    public string NomeCliente { get; set; } = string.Empty;
    public string NumeroNota { get; set; } = string.Empty;
    public string Modelo { get; set; } = string.Empty;
    public string Serie { get; set; } = string.Empty;
    public string? StatusNota { get; set; }
    public bool NotaAtiva { get; set; }
    public string Situacao => NotaVendaId.HasValue && (!NotaAtiva || string.Equals(StatusNota, "CANCELADO", StringComparison.OrdinalIgnoreCase))
        ? "Cancelada"
        : DataInicio.Date > DateTime.Today ? "Programada"
        : DataFim.Date < DateTime.Today ? "Encerrada" : "Vigente";

    public static DateTime CalcularDataFim(DateTime inicio, int duracaoMeses)
    {
        if (duracaoMeses < 1 || duracaoMeses > (9999 - inicio.Year) * 12 + 12 - inicio.Month)
            throw new ArgumentException("A duração do plano é incompatível com a data de emissão.");
        return inicio.Date.AddMonths(duracaoMeses).AddDays(-1);
    }
}
