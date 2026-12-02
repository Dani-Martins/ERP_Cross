#nullable enable
using System.ComponentModel.DataAnnotations;

namespace ERP_Cross.API.Models;

public class CreateMatriculaManualDto
{
    [Range(1, int.MaxValue)]
    public int ClienteId { get; set; }
    [Range(1, int.MaxValue)]
    public int PlanoId { get; set; }
    public DateTime DataInicio { get; set; }
    [Range(1, int.MaxValue)]
    public int CondicaoPagamentoId { get; set; }
}
