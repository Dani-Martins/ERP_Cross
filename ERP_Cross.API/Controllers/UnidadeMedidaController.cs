#nullable enable
using ERP_Cross.API.Entities;
using ERP_Cross.API.Models;
using ERP_Cross.API.Services;
using Microsoft.AspNetCore.Mvc;
using MySqlConnector;

namespace ERP_Cross.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class UnidadeMedidaController(UnidadeMedidaService service) : ControllerBase
{
    private readonly UnidadeMedidaService _service = service;

    [HttpGet]
    public async Task<ActionResult<IEnumerable<UnidadeMedidaView>>> GetAll([FromQuery] string? q)
        => Ok(await _service.GetAllAsync(q));

    [HttpGet("{id:int}")]
    public async Task<ActionResult<UnidadeMedidaView>> GetById(int id)
    {
        var unidade = await _service.GetByIdAsync(id);
        return unidade == null ? NotFound() : Ok(unidade);
    }

    [HttpPost]
    public async Task<ActionResult<UnidadeMedidaView>> Create([FromBody] CreateUnidadeMedidaDto dto)
    {
        try { var unidade = await _service.CreateAsync(dto); return CreatedAtAction(nameof(GetById), new { id = unidade.Id }, unidade); }
        catch (InvalidOperationException ex) { return Conflict(new { message = ex.Message }); }
        catch (MySqlException ex) when (ex.Number == 1062 && ex.Message.Contains("uq_unidades_nome"))
        { return Conflict(new { message = "Já existe uma unidade de medida com este nome." }); }
        catch (MySqlException ex) when (ex.Number == 1062 && ex.Message.Contains("uq_unidades_sigla"))
        { return Conflict(new { message = "Já existe uma unidade de medida com esta sigla." }); }
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, [FromBody] UpdateUnidadeMedidaDto dto)
    {
        try
        {
            return await _service.UpdateAsync(id, dto) ? NoContent() : NotFound();
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { message = ex.Message });
        }
        catch (MySqlException ex) when (ex.Number == 1062 && ex.Message.Contains("uq_unidades_nome"))
        { return Conflict(new { message = "Já existe uma unidade de medida com este nome." }); }
        catch (MySqlException ex) when (ex.Number == 1062 && ex.Message.Contains("uq_unidades_sigla"))
        { return Conflict(new { message = "Já existe uma unidade de medida com esta sigla." }); }
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        try
        {
            return await _service.DeleteAsync(id) ? NoContent() : NotFound();
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { message = ex.Message });
        }
    }
}

