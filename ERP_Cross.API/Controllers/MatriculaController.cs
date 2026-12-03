#nullable enable
using ERP_Cross.API.Entities;
using ERP_Cross.API.Errors;
using ERP_Cross.API.Models;
using ERP_Cross.API.Services;
using Microsoft.AspNetCore.Mvc;

namespace ERP_Cross.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class MatriculaController(MatriculaService service) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IEnumerable<Matricula>>> GetAll() => Ok(await service.GetAllAsync());

    [HttpGet("{id:int}")]
    public async Task<ActionResult<Matricula>> GetById(int id)
    {
        var matricula = await service.GetByIdAsync(id);
        return matricula == null ? NotFound() : Ok(matricula);
    }

    [HttpPost]
    public async Task<ActionResult<Matricula>> Create(CreateMatriculaManualDto dto)
    {
        try
        {
            var matricula = await service.CreateManualAsync(dto);
            return CreatedAtAction(nameof(GetById), new { id = matricula.Id }, matricula);
        }
        catch (ConflitoCadastroException ex)
        {
            return Conflict(new { message = ex.Message });
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }
}
