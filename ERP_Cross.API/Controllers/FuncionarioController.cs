#nullable enable
using ERP_Cross.API.Entities;
using ERP_Cross.API.Models;
using ERP_Cross.API.Services;
using Microsoft.AspNetCore.Mvc;
using MySqlConnector;

namespace ERP_Cross.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class FuncionarioController(FuncionarioService service) : ControllerBase
{
    private readonly FuncionarioService _service = service;

    [HttpGet]
    public async Task<ActionResult<IEnumerable<FuncionarioView>>> GetAll([FromQuery] string? q)
        => Ok(await _service.GetAllAsync(q));

    [HttpGet("{id:int}")]
    public async Task<ActionResult<FuncionarioView>> GetById(int id)
    {
        var item = await _service.GetByIdAsync(id);
        return item == null ? NotFound() : Ok(item);
    }

    [HttpPost]
    public async Task<ActionResult<FuncionarioView>> Create(CreateFuncionarioDto dto)
    {
        try { var item = await _service.CreateAsync(dto); return CreatedAtAction(nameof(GetById), new { id = item.Id }, item); }
        catch (InvalidOperationException ex) { return Conflict(new { message = ex.Message }); }
        catch (ArgumentException ex) { return BadRequest(new { message = ex.Message }); }
        catch (MySqlException ex) when (ex.Number == 1062 && (ex.Message.Contains("uq_funcionarios_cpf_normalizado") || ex.Message.Contains("uq_funcionarios_pis_normalizado")))
        { return Conflict(new { message = "Já existe um funcionário cadastrado com este CPF ou PIS." }); }
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, UpdateFuncionarioDto dto)
    {
        try { return await _service.UpdateAsync(id, dto) ? NoContent() : NotFound(); }
        catch (InvalidOperationException ex) { return Conflict(new { message = ex.Message }); }
        catch (ArgumentException ex) { return BadRequest(new { message = ex.Message }); }
        catch (MySqlException ex) when (ex.Number == 1062 && (ex.Message.Contains("uq_funcionarios_cpf_normalizado") || ex.Message.Contains("uq_funcionarios_pis_normalizado")))
        { return Conflict(new { message = "Já existe um funcionário cadastrado com este CPF ou PIS." }); }
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
        => await _service.DeleteAsync(id) ? NoContent() : NotFound();
}

