#nullable enable
using System.ComponentModel.DataAnnotations;

namespace ERP_Cross.API.Models;

public class CreatePlanoDto
{
    [Required, StringLength(200)]
    public string NomePlano { get; set; } = string.Empty;
    [Range(1, int.MaxValue)]
    public int DuracaoMeses { get; set; }
    [Range(typeof(decimal), "0", "9999999999999999.99", ParseLimitsInInvariantCulture = true)]
    public decimal Valor { get; set; }
    public bool Ativo { get; set; } = true;
}

public class UpdatePlanoDto
{
    [Required, StringLength(200)]
    public string NomePlano { get; set; } = string.Empty;
    [Range(1, int.MaxValue)]
    public int DuracaoMeses { get; set; }
    [Range(typeof(decimal), "0", "9999999999999999.99", ParseLimitsInInvariantCulture = true)]
    public decimal Valor { get; set; }
    public bool Ativo { get; set; } = true;
}
