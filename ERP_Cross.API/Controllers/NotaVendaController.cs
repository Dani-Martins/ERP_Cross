#nullable enable
using ERP_Cross.API.Entities;
using ERP_Cross.API.Errors;
using ERP_Cross.API.Models;
using ERP_Cross.API.Services;
using Microsoft.AspNetCore.Mvc;

namespace ERP_Cross.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class NotaVendaController(NotaVendaService service) : ControllerBase
{
    private readonly NotaVendaService _service = service;

    [HttpGet]
    public async Task<ActionResult<IEnumerable<NotaVendaView>>> GetAll()
        => Ok(await _service.GetAllAsync());

    [HttpPost("sincronizar-contas-receber")]
    public async Task<IActionResult> SincronizarContasReceber()
    {
        var resultado = await _service.SincronizarContasReceberAsync();
        return Ok(new { resultado.ParcelasCriadas, resultado.NotasPendentes });
    }

    [HttpGet("{numeroNota}/{modelo}/{serie}/{clienteId:int}")]
    public async Task<ActionResult<NotaVenda>> GetByKey(string numeroNota, string modelo, string serie, int clienteId)
    {
        var item = await _service.GetByKeyAsync(numeroNota, modelo, serie, clienteId);
        return item == null ? NotFound() : Ok(item);
    }

    [HttpPost]
    public async Task<ActionResult<NotaVendaView>> Create(CreateNotaVendaDto dto)
    {
        var erroData = ValidarDataEmissao(dto.DataEmissao);
        if (erroData != null) return BadRequest(erroData);

        try
        {
            var item = await _service.CreateAsync(dto);
            return item == null ? BadRequest() : Ok(item);
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { message = ex.Message });
        }
    }

    [HttpPut("{numeroNota}/{modelo}/{serie}/{clienteId:int}")]
    public async Task<IActionResult> Update(string numeroNota, string modelo, string serie, int clienteId, UpdateNotaVendaDto dto)
    {
        var erroData = ValidarDataEmissao(dto.DataEmissao);
        if (erroData != null) return BadRequest(erroData);
        try { return await _service.UpdateAsync(numeroNota, modelo, serie, clienteId, dto) ? NoContent() : NotFound(); }
        catch (ConflitoCadastroException ex) { return Conflict(new { message = ex.Message }); }
        catch (OrigemRecebivelIndeterminadaException ex) { return Conflict(new { message = ex.Message }); }
    }

    [HttpPost("{numeroNota}/{modelo}/{serie}/{clienteId:int}/cancelar-conta")]
    public async Task<IActionResult> CancelarConta(string numeroNota, string modelo, string serie, int clienteId)
    {
        try
        {
            var erro = await _service.CancelarContaReceberAsync(numeroNota, modelo, serie, clienteId);
            return erro == null ? NoContent() : Conflict(new { message = erro });
        }
        catch (OrigemRecebivelIndeterminadaException ex) { return Conflict(new { message = ex.Message }); }
    }

    [HttpDelete("{numeroNota}/{modelo}/{serie}/{clienteId:int}")]
    public async Task<IActionResult> Delete(string numeroNota, string modelo, string serie, int clienteId)
    {
        try { return await _service.DeleteAsync(numeroNota, modelo, serie, clienteId) ? NoContent() : NotFound(); }
        catch (OrigemRecebivelIndeterminadaException ex) { return Conflict(new { message = ex.Message }); }
    }

    [HttpGet("proximo-numero/{modelo}/{serie}")]
    public async Task<ActionResult<string>> GetNextNumeroNota(string modelo, string serie)
    {
        var proximoNumero = await _service.GetNextNumeroNotaAsync(modelo, serie);
        return Ok(proximoNumero);
    }

    private static ApiErrorResponse? ValidarDataEmissao(DateTime emissao)
    {
        if (emissao.Date > DateTime.Today)
            return new ApiErrorResponse("DATA_EMISSAO_FUTURA", "A data de emissão não pode ser posterior à data atual.");
        return null;
    }
}

