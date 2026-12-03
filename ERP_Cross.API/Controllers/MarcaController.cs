#nullable enable
using ERP_Cross.API.Entities;
using ERP_Cross.API.Models;
using ERP_Cross.API.Services;
using Microsoft.AspNetCore.Mvc;
using MySqlConnector;

namespace ERP_Cross.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class MarcaController(MarcaService service) : ControllerBase
{
    private readonly MarcaService _service = service;

    [HttpGet]
    public async Task<ActionResult<IEnumerable<MarcaView>>> GetAll([FromQuery] string? q)
        => Ok(await _service.GetAllAsync(q));

    [HttpGet("{id:int}")]
    public async Task<ActionResult<MarcaView>> GetById(int id)
    {
        var marca = await _service.GetByIdAsync(id);
        return marca == null ? NotFound() : Ok(marca);
    }

    [HttpPost]
    public async Task<ActionResult<MarcaView>> Create([FromBody] CreateMarcaDto dto)
    {
        try { var marca = await _service.CreateAsync(dto); return CreatedAtAction(nameof(GetById), new { id = marca.Id }, marca); }
        catch (InvalidOperationException ex) { return Conflict(new { message = ex.Message }); }
        catch (MySqlException ex) when (ex.Number == 1062 && ex.Message.Contains("uq_marcas_nome"))
        { return Conflict(new { message = "Já existe uma marca com este nome." }); }
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, [FromBody] UpdateMarcaDto dto)
    {
        try
        {
            return await _service.UpdateAsync(id, dto) ? NoContent() : NotFound();
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { message = ex.Message });
        }
        catch (MySqlException ex) when (ex.Number == 1062 && ex.Message.Contains("uq_marcas_nome"))
        { return Conflict(new { message = "Já existe uma marca com este nome." }); }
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

