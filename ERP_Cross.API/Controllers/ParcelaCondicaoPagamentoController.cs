#nullable enable
using ERP_Cross.API.Entities;
using ERP_Cross.API.Models;
using ERP_Cross.API.Services;
using Microsoft.AspNetCore.Mvc;

namespace ERP_Cross.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ParcelaCondicaoPagamentoController(ParcelaCondicaoPagamentoService service) : ControllerBase
{
    private readonly ParcelaCondicaoPagamentoService _service = service;

    [HttpGet]
    public async Task<ActionResult<IEnumerable<ParcelaCondicaoPagamentoView>>> GetAll()
        => Ok(await _service.GetAllAsync());

    [HttpGet("condicao/{condicaoId:int}")]
    public async Task<ActionResult<IEnumerable<ParcelaCondicaoPagamento>>> GetByCondicaoId(int condicaoId)
        => Ok(await _service.GetByCondicaoIdAsync(condicaoId));

    [HttpGet("{id:int}")]
    public async Task<ActionResult<ParcelaCondicaoPagamentoView>> GetById(int id)
    {
        var item = await _service.GetByIdAsync(id);
        return item == null ? NotFound() : Ok(item);
    }

    [HttpPost]
    public IActionResult Create(CreateParcelaCondicaoPagamentoDto dto)
        => Conflict(new { message = "Salve as parcelas junto com a condição de pagamento." });

    [HttpPut("{id:int}")]
    public IActionResult Update(int id, UpdateParcelaCondicaoPagamentoDto dto)
        => Conflict(new { message = "Salve as parcelas junto com a condição de pagamento." });

    [HttpDelete("{id:int}")]
    public IActionResult Delete(int id)
        => Conflict(new { message = "Salve as parcelas junto com a condição de pagamento." });
}

