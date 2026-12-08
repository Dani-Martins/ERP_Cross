#nullable enable
using System.ComponentModel.DataAnnotations;

namespace ERP_Cross.API.Models;

public class CreateContaPagarDto
{
    public long? NotaCompraId { get; set; }
    public int FornecedorId { get; set; }
    [Required, RegularExpression(@"^\d{1,5}$", ErrorMessage = "Modelo deve conter até 5 dígitos.")]
    public string Modelo { get; set; } = string.Empty;
    [Required, RegularExpression(@"^\d{1,5}$", ErrorMessage = "Série deve conter até 5 dígitos.")]
    public string Serie { get; set; } = string.Empty;
    [Required, RegularExpression(@"^\d{1,9}$", ErrorMessage = "Número da nota deve conter até 9 dígitos.")]
    public string NumeroNota { get; set; } = string.Empty;
    public DateTime DataEmissao { get; set; }
    [Required, MinLength(1)]
    public List<ContaPagarParcelaInput> Parcelas { get; set; } = new();
    public decimal Juros { get; set; }
    public decimal Multa { get; set; }
    public decimal Desconto { get; set; }
    public string Status { get; set; } = "ABERTO";
    public bool Ativo { get; set; } = true;
    public int? FormaPagamentoId { get; set; }
    public string? Observacao { get; set; }
}

public class UpdateContaPagarDto
{
    public long? NotaCompraId { get; set; }
    public int FornecedorId { get; set; }
    [Required, RegularExpression(@"^\d{1,5}$", ErrorMessage = "Modelo deve conter até 5 dígitos.")]
    public string Modelo { get; set; } = string.Empty;
    [Required, RegularExpression(@"^\d{1,5}$", ErrorMessage = "Série deve conter até 5 dígitos.")]
    public string Serie { get; set; } = string.Empty;
    [Required, RegularExpression(@"^\d{1,9}$", ErrorMessage = "Número da nota deve conter até 9 dígitos.")]
    public string NumeroNota { get; set; } = string.Empty;
    public DateTime DataEmissao { get; set; }
    [Required, MinLength(1)]
    public List<ContaPagarParcelaInput> Parcelas { get; set; } = new();
    public decimal Juros { get; set; }
    public decimal Multa { get; set; }
    public decimal Desconto { get; set; }
    public string Status { get; set; } = "ABERTO";
    public bool Ativo { get; set; } = true;
    public int? FormaPagamentoId { get; set; }
    public string? Observacao { get; set; }
}

public class ContaPagarView
{
    public long Id { get; set; }
    public long? NotaCompraId { get; set; }
    public int FornecedorId { get; set; }
    public string Modelo { get; set; } = string.Empty;
    public string Serie { get; set; } = string.Empty;
    public string NumeroNota { get; set; } = string.Empty;
    public int NumParcela { get; set; }
    public int ParcelasPagas { get; set; } = 0;
    public decimal ValorParcela { get; set; }
    public DateTime DataEmissao { get; set; }
    public DateTime DataVencimento { get; set; }
    public DateTime? DataPagamento { get; set; }
    public decimal? ValorPago { get; set; }
    public decimal Juros { get; set; }
    public decimal Multa { get; set; }
    public decimal Desconto { get; set; }
    public string Status { get; set; } = string.Empty;
    public bool Ativo { get; set; }
    public int? FormaPagamentoId { get; set; }
    public string? Observacao { get; set; }
    public DateTime CriadoEm { get; set; }
    public DateTime? AtualizadoEm { get; set; }
    public string? NomeFornecedor { get; set; }
    public string? NomeFormaPagamento { get; set; }
}

public class ContaPagarParcelaInput
{
    public DateTime DataVencimento { get; set; }
    [Range(0.01, double.MaxValue)]
    public decimal ValorParcela { get; set; }
    // Preenchida = parcela já paga
    public DateTime? DataPagamento { get; set; }
}

public class PagarParcelaDto
{
    public DateTime DataPagamento { get; set; }
    public decimal? ValorEsperado { get; set; }
}

