#nullable enable
using ERP_Cross.API.Entities;
using ERP_Cross.API.Models;
using ERP_Cross.API.Services;
using Microsoft.AspNetCore.Mvc;
using MySqlConnector;

namespace ERP_Cross.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class PaisController(PaisService service) : ControllerBase
{
    private readonly PaisService _service = service;

    [HttpGet]
    public async Task<ActionResult<IEnumerable<PaisView>>> GetAll([FromQuery] string? q)
        => Ok(await _service.GetAllAsync(q));

    [HttpGet("{id:int}")]
    public async Task<ActionResult<PaisView>> GetById(int id)
    {
        var pais = await _service.GetByIdAsync(id);
        return pais == null ? NotFound() : Ok(pais);
    }

    [HttpPost]
    public async Task<ActionResult<PaisView>> Create([FromBody] CreatePaisDto dto)
    {
        try
        {
            var pais = await _service.CreateAsync(dto);
            return CreatedAtAction(nameof(GetById), new { id = pais.Id }, pais);
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { message = ex.Message });
        }
        catch (MySqlException ex) when (ex.Number == 1062 && (ex.Message.Contains("uq_paises_nome") || ex.Message.Contains("uq_paises_sigla")))
        {
            return Conflict(new { message = "Já existe um país cadastrado com este nome ou sigla." });
        }
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, [FromBody] UpdatePaisDto dto)
    {
        try
        {
            return await _service.UpdateAsync(id, dto) ? NoContent() : NotFound();
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { message = ex.Message });
        }
        catch (MySqlException ex) when (ex.Number == 1062 && (ex.Message.Contains("uq_paises_nome") || ex.Message.Contains("uq_paises_sigla")))
        {
            return Conflict(new { message = "Já existe um país cadastrado com este nome ou sigla." });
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

