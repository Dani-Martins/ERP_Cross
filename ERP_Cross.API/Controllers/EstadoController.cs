#nullable enable
using ERP_Cross.API.Entities;
using ERP_Cross.API.Models;
using ERP_Cross.API.Services;
using Microsoft.AspNetCore.Mvc;
using MySqlConnector;

namespace ERP_Cross.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class EstadoController(EstadoService service) : ControllerBase
{
    private readonly EstadoService _service = service;

    [HttpGet]
    public async Task<ActionResult<IEnumerable<EstadoView>>> GetAll([FromQuery] string? q)
        => Ok(await _service.GetAllAsync(q));

    [HttpGet("{id:int}")]
    public async Task<ActionResult<EstadoView>> GetById(int id)
    {
        var estado = await _service.GetByIdAsync(id);
        return estado == null ? NotFound() : Ok(estado);
    }

    [HttpPost]
    public async Task<ActionResult<EstadoView>> Create([FromBody] CreateEstadoDto dto)
    {
        try
        {
            var estado = await _service.CreateAsync(dto);
            return CreatedAtAction(nameof(GetById), new { id = estado.Id }, estado);
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { message = ex.Message });
        }
        catch (MySqlException ex) when (ex.Number == 1062 && (ex.Message.Contains("uq_estados_pais_nome") || ex.Message.Contains("uq_estados_pais_uf")))
        {
            return Conflict(new { message = "Já existe um estado com este nome ou UF cadastrado para este país." });
        }
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, [FromBody] UpdateEstadoDto dto)
    {
        try
        {
            return await _service.UpdateAsync(id, dto) ? NoContent() : NotFound();
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { message = ex.Message });
        }
        catch (MySqlException ex) when (ex.Number == 1062 && (ex.Message.Contains("uq_estados_pais_nome") || ex.Message.Contains("uq_estados_pais_uf")))
        {
            return Conflict(new { message = "Já existe um estado com este nome ou UF cadastrado para este país." });
        }
    }

    [HttpDelete("{id:int}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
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

