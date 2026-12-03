#nullable enable
using ERP_Cross.API.Entities;
using ERP_Cross.API.Models;
using ERP_Cross.API.Services;
using Microsoft.AspNetCore.Mvc;
using MySqlConnector;

namespace ERP_Cross.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class TransportadoraController(TransportadoraService service) : ControllerBase
{
    private readonly TransportadoraService _service = service;

    [HttpGet]
    public async Task<ActionResult<IEnumerable<TransportadoraView>>> GetAll([FromQuery] string? q)
        => Ok(await _service.GetAllAsync(q));

    [HttpGet("{id:int}")]
    public async Task<ActionResult<TransportadoraView>> GetById(int id)
    {
        var item = await _service.GetByIdAsync(id);
        return item == null ? NotFound() : Ok(item);
    }

    [HttpPost]
    public async Task<ActionResult<TransportadoraView>> Create(CreateTransportadoraDto dto)
    {
        try { var item = await _service.CreateAsync(dto); return CreatedAtAction(nameof(GetById), new { id = item.Id }, item); }
        catch (ArgumentException ex) { return BadRequest(new { message = ex.Message }); }
        catch (InvalidOperationException ex) { return Conflict(new { message = ex.Message }); }
        catch (MySqlException ex) when (ex.Number == 1062 && ex.Message.Contains("uq_transportadoras_cpfcnpj_normalizado"))
        { return Conflict(new { message = "Já existe uma transportadora cadastrada com este CPF/CNPJ." }); }
        catch (MySqlException ex) when (ex.Number == 1062 && (ex.Message.Contains("uq_veiculos_placa_normalizada") || ex.Message.Contains("uq_transportadoraveiculos_placa")))
        { return Conflict(new { message = "Já existe um veículo cadastrado com esta placa." }); }
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, UpdateTransportadoraDto dto)
    {
        try { return await _service.UpdateAsync(id, dto) ? NoContent() : NotFound(); }
        catch (ArgumentException ex) { return BadRequest(new { message = ex.Message }); }
        catch (InvalidOperationException ex) { return Conflict(new { message = ex.Message }); }
        catch (MySqlException ex) when (ex.Number == 1062 && ex.Message.Contains("uq_transportadoras_cpfcnpj_normalizado"))
        { return Conflict(new { message = "Já existe uma transportadora cadastrada com este CPF/CNPJ." }); }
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

