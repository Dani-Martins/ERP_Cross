#nullable enable
using ERP_Cross.API.Entities;
using ERP_Cross.API.Models;
using ERP_Cross.API.Services;
using Microsoft.AspNetCore.Mvc;
using MySqlConnector;

namespace ERP_Cross.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class CidadeController(CidadeService service) : ControllerBase
{
    private readonly CidadeService _service = service;

    [HttpGet]
    public async Task<ActionResult<IEnumerable<CidadeView>>> GetAll([FromQuery] string? q)
        => Ok(await _service.GetAllAsync(q));

    [HttpGet("{id:int}")]
    public async Task<ActionResult<CidadeView>> GetById(int id)
    {
        var cidade = await _service.GetByIdAsync(id);
        return cidade == null ? NotFound() : Ok(cidade);
    }

    [HttpPost]
    public async Task<ActionResult<CidadeView>> Create([FromBody] CreateCidadeDto dto)
    {
        try
        {
            var cidade = await _service.CreateAsync(dto);
            return CreatedAtAction(nameof(GetById), new { id = cidade.Id }, cidade);
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { message = ex.Message });
        }
        catch (MySqlException ex) when (ex.Number == 1062 && ex.Message.Contains("uq_cidades_estado_nome"))
        {
            return Conflict(new { message = "Já existe uma cidade com este nome cadastrada para este estado." });
        }
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, [FromBody] UpdateCidadeDto dto)
    {
        try
        {
            return await _service.UpdateAsync(id, dto) ? NoContent() : NotFound();
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { message = ex.Message });
        }
        catch (MySqlException ex) when (ex.Number == 1062 && ex.Message.Contains("uq_cidades_estado_nome"))
        {
            return Conflict(new { message = "Já existe uma cidade com este nome cadastrada para este estado." });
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

