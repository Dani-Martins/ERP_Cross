#nullable enable
using System.ComponentModel.DataAnnotations;

namespace ERP_Cross.API.Models;

public class CreateTransportadoraDto
{
    [Required]
    public string Nome { get; set; } = string.Empty;
    public string? NomeFantasia { get; set; }
    [Required]
    public string CpfCnpj { get; set; } = string.Empty;
    public string? RgIe { get; set; }
    public string? Contato2 { get; set; }
    public string? Celular { get; set; }
    public string? Email { get; set; }
    public string? Cep { get; set; }
    public string? Endereco { get; set; }
    public string? Numero { get; set; }
    public string? Complemento { get; set; }
    public string? Bairro { get; set; }
    public int IdCidade { get; set; }
    public string? TipoPessoa { get; set; }
    public int? IdCondicaoPagamento { get; set; }
    public bool Ativo { get; set; } = true;
    [Required]
    public List<CreateVeiculoDaTransportadoraDto> Veiculos { get; set; } = [];
    [Required]
    public List<CreateVeiculoNovoDaTransportadoraDto> VeiculosNovos { get; set; } = [];
}

public class CreateVeiculoNovoDaTransportadoraDto
{
    [Required]
    public string Placa { get; set; } = string.Empty;
    [Required]
    public string Modelo { get; set; } = string.Empty;
    public string? Marca { get; set; }
    public int? Ano { get; set; }
    public string? Descricao { get; set; }
    public bool Ativo { get; set; } = true;
}

public class CreateVeiculoDaTransportadoraDto
{
    [Range(1, int.MaxValue)]
    public int VeiculoOrigemId { get; set; }
    [Required, StringLength(10)]
    public string Placa { get; set; } = string.Empty;
}

public class UpdateTransportadoraDto
{
    [Required]
    public string Nome { get; set; } = string.Empty;
    public string? NomeFantasia { get; set; }
    [Required]
    public string CpfCnpj { get; set; } = string.Empty;
    public string? RgIe { get; set; }
    public string? Contato2 { get; set; }
    public string? Celular { get; set; }
    public string? Email { get; set; }
    public string? Cep { get; set; }
    public string? Endereco { get; set; }
    public string? Numero { get; set; }
    public string? Complemento { get; set; }
    public string? Bairro { get; set; }
    public int IdCidade { get; set; }
    public string? TipoPessoa { get; set; }
    public int? IdCondicaoPagamento { get; set; }
    public bool Ativo { get; set; } = true;
    [Required]
    public List<CreateVeiculoDaTransportadoraDto> Veiculos { get; set; } = [];
    [Required]
    public List<int> VeiculosRemover { get; set; } = [];
}

public class TransportadoraView
{
    public int Id { get; set; }
    public string Nome { get; set; } = string.Empty;
    public string? NomeFantasia { get; set; }
    public string CpfCnpj { get; set; } = string.Empty;
    public string? RgIe { get; set; }
    public string? Contato2 { get; set; }
    public string? Celular { get; set; }
    public string? Email { get; set; }
    public string? Cep { get; set; }
    public string? Endereco { get; set; }
    public string? Numero { get; set; }
    public string? Complemento { get; set; }
    public string? Bairro { get; set; }
    public int IdCidade { get; set; }
    public string? TipoPessoa { get; set; }
    public int? IdCondicaoPagamento { get; set; }
    public bool Ativo { get; set; }
    public DateTime DataCriacao { get; set; }
    public DateTime DataAtualizacao { get; set; }
    public string? NomeCidade { get; set; }
    public string? NomeCondicaoPagamento { get; set; }
}

