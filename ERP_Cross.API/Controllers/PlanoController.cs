#nullable enable
using ERP_Cross.API.Entities;
using ERP_Cross.API.Errors;
using ERP_Cross.API.Models;
using ERP_Cross.API.Services;
using Microsoft.AspNetCore.Mvc;
using MySqlConnector;

namespace ERP_Cross.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class PlanoController(PlanoService service) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IEnumerable<Plano>>> GetAll([FromQuery] string? q)
        => Ok(await service.GetAllAsync(q));

    [HttpGet("proximo-id")]
    public async Task<ActionResult<long>> GetProximoId()
        => Ok(await service.GetProximoIdAsync());

    [HttpGet("{id:int}")]
    public async Task<ActionResult<Plano>> GetById(int id)
    {
        var plano = await service.GetByIdAsync(id);
        return plano == null ? NotFound() : Ok(plano);
    }

    [HttpPost]
    public async Task<ActionResult<Plano>> Create([FromBody] CreatePlanoDto dto)
    {
        try
        {
            var plano = await service.CreateAsync(dto);
            return CreatedAtAction(nameof(GetById), new { id = plano.Id }, plano);
        }
        catch (ConflitoCadastroException ex) { return Conflict(new { message = ex.Message }); }
        catch (MySqlException ex) when (ex.Number == 1062 && ex.Message.Contains("uq_planos_nome_duracao"))
        { return Conflict(new { message = "Já existe um plano com este nome e duração." }); }
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, [FromBody] UpdatePlanoDto dto)
    {
        try { return await service.UpdateAsync(id, dto) ? NoContent() : NotFound(); }
        catch (InvalidOperationException ex) { return Conflict(new { message = ex.Message }); }
        catch (MySqlException ex) when (ex.Number == 1062 && ex.Message.Contains("uq_planos_nome_duracao"))
        { return Conflict(new { message = "Já existe um plano com este nome e duração." }); }
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        try { return await service.DeleteAsync(id) ? NoContent() : NotFound(); }
        catch (InvalidOperationException ex) { return Conflict(new { message = ex.Message }); }
    }
}
