#nullable enable
namespace ERP_Cross.API.Entities;

public class Plano : ModeloBase
{
    public string NomePlano { get; set; } = string.Empty;
    public int DuracaoMeses { get; set; }
    public decimal Valor { get; set; }
    public bool Ativo { get; set; } = true;
}
