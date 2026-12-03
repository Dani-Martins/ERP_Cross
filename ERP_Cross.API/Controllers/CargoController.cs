#nullable enable
using ERP_Cross.API.Entities;
using ERP_Cross.API.Models;
using ERP_Cross.API.Services;
using Microsoft.AspNetCore.Mvc;
using MySqlConnector;

namespace ERP_Cross.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class CargoController(CargoService service) : ControllerBase
{
    private readonly CargoService _service = service;

    [HttpGet]
    public async Task<ActionResult<IEnumerable<CargoView>>> GetAll([FromQuery] string? q)
        => Ok(await _service.GetAllAsync(q));

    [HttpGet("{id:int}")]
    public async Task<ActionResult<CargoView>> GetById(int id)
    {
        var cargo = await _service.GetByIdAsync(id);
        return cargo == null ? NotFound() : Ok(cargo);
    }

    [HttpPost]
    public async Task<ActionResult<CargoView>> Create([FromBody] CreateCargoDto dto)
    {
        try { var cargo = await _service.CreateAsync(dto); return CreatedAtAction(nameof(GetById), new { id = cargo.Id }, cargo); }
        catch (InvalidOperationException ex) { return Conflict(new { message = ex.Message }); }
        catch (MySqlException ex) when (ex.Number == 1062 && ex.Message.Contains("uq_cargos_nome_setor"))
        { return Conflict(new { message = "Já existe um cargo com este nome no mesmo setor." }); }
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, [FromBody] UpdateCargoDto dto)
    {
        try { return await _service.UpdateAsync(id, dto) ? NoContent() : NotFound(); }
        catch (InvalidOperationException ex) { return Conflict(new { message = ex.Message }); }
        catch (MySqlException ex) when (ex.Number == 1062 && ex.Message.Contains("uq_cargos_nome_setor"))
        { return Conflict(new { message = "Já existe um cargo com este nome no mesmo setor." }); }
    }

    [HttpDelete("{id:int}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> Delete(int id)
    {
        try { return await _service.DeleteAsync(id) ? NoContent() : NotFound(); }
        catch (InvalidOperationException ex) { return Conflict(new { message = ex.Message }); }
    }
}

