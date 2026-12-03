#nullable enable
using ERP_Cross.API.Entities;
using ERP_Cross.API.Models;
using ERP_Cross.API.Services;
using Microsoft.AspNetCore.Mvc;
using MySqlConnector;

namespace ERP_Cross.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class VeiculoController(VeiculoService service) : ControllerBase
{
    private readonly VeiculoService _service = service;

    [HttpGet]
    public async Task<ActionResult<IEnumerable<VeiculoView>>> GetAll([FromQuery] string? q)
        => Ok(await _service.GetAllAsync(q));

    [HttpGet("transportadora/{transportadoraId:int}")]
    public async Task<ActionResult<IEnumerable<VeiculoView>>> GetByTransportadora(int transportadoraId)
        => Ok(await _service.GetByTransportadoraIdAsync(transportadoraId));

    [HttpGet("{id:int}")]
    public async Task<ActionResult<VeiculoView>> GetById(int id)
    {
        var veiculo = await _service.GetByIdAsync(id);
        return veiculo == null ? NotFound() : Ok(veiculo);
    }

    [HttpPost]
    public async Task<ActionResult<VeiculoView>> Create([FromBody] CreateVeiculoDto dto)
    {
        try { var veiculo = await _service.CreateAsync(dto); return CreatedAtAction(nameof(GetById), new { id = veiculo.Id }, veiculo); }
        catch (InvalidOperationException ex) { return Conflict(new { message = ex.Message }); }
        catch (MySqlException ex) when (ex.Number == 1062 && (ex.Message.Contains("uq_veiculos_placa_normalizada") || ex.Message.Contains("uq_transportadoraveiculos_placa")))
        { return Conflict(new { message = "Já existe um veículo cadastrado com esta placa." }); }
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, [FromBody] UpdateVeiculoDto dto)
    {
        try { return await _service.UpdateAsync(id, dto) ? NoContent() : NotFound(); }
        catch (InvalidOperationException ex) { return Conflict(new { message = ex.Message }); }
        catch (MySqlException ex) when (ex.Number == 1062 && (ex.Message.Contains("uq_veiculos_placa_normalizada") || ex.Message.Contains("uq_transportadoraveiculos_placa")))
        { return Conflict(new { message = "Já existe um veículo cadastrado com esta placa." }); }
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        try { return await _service.DeleteAsync(id) ? NoContent() : NotFound(); }
        catch (InvalidOperationException ex) { return Conflict(new { message = ex.Message }); }
    }
}

