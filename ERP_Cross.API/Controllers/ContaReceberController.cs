#nullable enable
using ERP_Cross.API.Entities;
using ERP_Cross.API.Errors;
using ERP_Cross.API.Models;
using ERP_Cross.API.Services;
using Microsoft.AspNetCore.Mvc;

namespace ERP_Cross.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ContaReceberController(ContaReceberService service) : ControllerBase
{
    private readonly ContaReceberService _service = service;

    [HttpGet]
    public async Task<ActionResult<IEnumerable<ContaReceberView>>> GetAll()
        => Ok(await _service.GetAllAsync());

    [HttpPost("sincronizar-notas-venda")]
    public async Task<IActionResult> SincronizarNotasVenda()
    {
        var resultado = await _service.SincronizarNotasDeVendaAsync();
        return Ok(new { resultado.ParcelasCriadas, resultado.NotasPendentes });
    }

    [HttpGet("proximo-numero")]
    public async Task<ActionResult<long>> GetProximoNumero()
        => Ok(await _service.GetProximoNumeroNotaAsync());

    [HttpGet("{id:long}")]
    public async Task<ActionResult<ContaReceberView>> GetById(long id)
    {
        var item = await _service.GetByIdAsync(id);
        return item == null ? NotFound() : Ok(item);
    }

    [HttpPost]
    public async Task<ActionResult<ContaReceberView>> Create(CreateContaReceberDto dto)
    {
        try
        {
            var item = await _service.CreateAsync(dto);
            return CreatedAtAction(nameof(GetById), new { id = item.Id }, item);
        }
        catch (InvalidOperationException ex) { return Conflict(new { message = ex.Message }); }
    }

    [HttpPost("parcelas")]
    public async Task<ActionResult<IEnumerable<ContaReceberView>>> CreateParcelas(CreateContaReceberParcelasDto dto)
    {
        try
        {
            return Ok(await _service.CreateParcelasAsync(dto));
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { message = ex.Message });
        }
    }

    [HttpPost("lote")]
    public async Task<ActionResult<IEnumerable<ContaReceberView>>> CreateLote(CreateContaReceberLoteDto dto)
    {
        try
        {
            var items = await _service.CreateLoteAsync(dto);
            return Ok(items);
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { message = ex.Message });
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpPost("baixa-lote")]
    public async Task<IActionResult> BaixaLote(BaixaContaReceberLoteDto dto)
    {
        var count = await _service.BaixaLoteAsync(dto);
        return Ok(new { atualizadas = count });
    }

    [HttpPost("{id:long}/receber")]
    public async Task<IActionResult> RegistrarRecebimento(long id, RegistrarRecebimentoDto dto)
    {
        try { return await _service.RegistrarRecebimentoAsync(id, dto.DataRecebimento, dto.ValorEsperado) ? NoContent() : BadRequest(); }
        catch (ValorParcelaAlteradoException ex) { return Conflict(new { message = ex.Message }); }
    }

    [HttpGet("{id:long}/valor-recebimento")]
    public async Task<IActionResult> GetValorRecebimento(long id, [FromQuery] DateTime? dataRecebimento)
    {
        if (!dataRecebimento.HasValue) return BadRequest(new { message = "Informe a data de recebimento." });
        var valor = await _service.GetValorRecebimentoAsync(id, dataRecebimento.Value);
        return valor.HasValue ? Ok(new { valor = valor.Value }) : BadRequest(new { message = "Parcela não encontrada ou já encerrada." });
    }

    [HttpPut("{id:long}")]
    public IActionResult Update(long id, UpdateContaReceberDto dto)
        => Conflict(new { message = "Não é permitido alterar contas a receber." });

    [HttpDelete("{id:long}")]
    public async Task<IActionResult> Delete(long id)
    {
        try { return await _service.DeleteAsync(id) ? NoContent() : NotFound(); }
        catch (InvalidOperationException ex) { return Conflict(new { message = ex.Message }); }
    }
}

