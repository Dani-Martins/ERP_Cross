#nullable enable
using ERP_Cross.API.Entities;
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
}
