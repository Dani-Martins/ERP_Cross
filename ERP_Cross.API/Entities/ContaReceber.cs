#nullable enable
namespace ERP_Cross.API.Entities;

public class ContaReceber
{
    public long Id { get; set; }
    public string? NumeroNota { get; set; }
    public string? Modelo { get; set; }
    public string? Serie { get; set; }
    public int? MatriculaId { get; set; }
    public long? NotaVendaId { get; set; }
    public int ClienteId { get; set; }
    public int NumParcela { get; set; }
    public decimal ValorParcela { get; set; }
    public decimal? ValorNoPrazo { get; set; }
    public DateTime DataEmissao { get; set; }
    public DateTime DataVencimento { get; set; }
    public DateTime? DataRecebimento { get; set; }
    public DateTime? DataCancelamento { get; set; }
    public decimal? ValorRecebido { get; set; }
    public decimal Juros { get; set; }
    public decimal Multa { get; set; }
    public decimal Desconto { get; set; }
    public string Status { get; set; } = "ABERTO";
    public bool Ativo { get; set; } = true;
    public int? FormaPagamentoId { get; set; }
    public string? Observacao { get; set; }
    public DateTime CriadoEm { get; set; }
    public DateTime? AtualizadoEm { get; set; }
    public string? NomeCliente { get; set; }
    public string? NomeFormaPagamento { get; set; }
}

