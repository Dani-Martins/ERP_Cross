#nullable enable
using System.ComponentModel.DataAnnotations;

namespace ERP_Cross.API.Models;

public class CreateCondicaoPagamentoDto
{
    [Required]
    public string NomeCondicao { get; set; } = string.Empty;
    public decimal TaxaJuros { get; set; }
    public decimal Multa { get; set; }
    public decimal Desconto { get; set; }
    public bool Ativo { get; set; } = true;
    [Required]
    public List<ParcelaCondicaoPagamentoSalvarDto>? Parcelas { get; set; }
}

public class UpdateCondicaoPagamentoDto
{
    [Required]
    public string NomeCondicao { get; set; } = string.Empty;
    public decimal TaxaJuros { get; set; }
    public decimal Multa { get; set; }
    public decimal Desconto { get; set; }
    public bool Ativo { get; set; } = true;
    [Required]
    public List<ParcelaCondicaoPagamentoSalvarDto>? Parcelas { get; set; }
}

public class ParcelaCondicaoPagamentoSalvarDto
{
    public int? Id { get; set; }
    public int Numero { get; set; }
    public int Dias { get; set; }
    public decimal Percentual { get; set; }
    public int FormaPagamentoId { get; set; }
}

public class CondicaoPagamentoView
{
    public int Id { get; set; }
    public string NomeCondicao { get; set; } = string.Empty;
    public decimal TaxaJuros { get; set; }
    public decimal Multa { get; set; }
    public decimal Desconto { get; set; }
    public bool Ativo { get; set; }
    public DateTime DataCriacao { get; set; }
    public DateTime DataAtualizacao { get; set; }
}

