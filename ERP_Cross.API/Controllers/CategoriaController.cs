#nullable enable
using ERP_Cross.API.Entities;
using ERP_Cross.API.Models;
using ERP_Cross.API.Services;
using Microsoft.AspNetCore.Mvc;
using MySqlConnector;

namespace ERP_Cross.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class CategoriaController(CategoriaService service) : ControllerBase
{
    private readonly CategoriaService _service = service;

    [HttpGet]
    public async Task<ActionResult<IEnumerable<CategoriaView>>> GetAll([FromQuery] string? q)
        => Ok(await _service.GetAllAsync(q));

    [HttpGet("{id:int}")]
    public async Task<ActionResult<CategoriaView>> GetById(int id)
    {
        var categoria = await _service.GetByIdAsync(id);
        return categoria == null ? NotFound() : Ok(categoria);
    }

    [HttpPost]
    public async Task<ActionResult<CategoriaView>> Create([FromBody] CreateCategoriaDto dto)
    {
        try { var categoria = await _service.CreateAsync(dto); return CreatedAtAction(nameof(GetById), new { id = categoria.Id }, categoria); }
        catch (InvalidOperationException ex) { return Conflict(new { message = ex.Message }); }
        catch (MySqlException ex) when (ex.Number == 1062 && ex.Message.Contains("uq_categorias_nome"))
        { return Conflict(new { message = "Já existe uma categoria com este nome." }); }
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, [FromBody] UpdateCategoriaDto dto)
    {
        try
        {
            return await _service.UpdateAsync(id, dto) ? NoContent() : NotFound();
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { message = ex.Message });
        }
        catch (MySqlException ex) when (ex.Number == 1062 && ex.Message.Contains("uq_categorias_nome"))
        { return Conflict(new { message = "Já existe uma categoria com este nome." }); }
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

