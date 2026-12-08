#nullable enable
using ERP_Cross.API.Entities;
using ERP_Cross.API.Errors;
using ERP_Cross.API.Models;
using ERP_Cross.API.Services;
using Microsoft.AspNetCore.Mvc;

namespace ERP_Cross.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ContaPagarController(ContaPagarService service) : ControllerBase
{
    private readonly ContaPagarService _service = service;

    [HttpGet]
    public async Task<ActionResult<IEnumerable<ContaPagar>>> GetAll()
        => Ok(await _service.GetAllAsync());

    [HttpGet("{id:long}")]
    public async Task<ActionResult<ContaPagar>> GetById(long id)
    {
        var item = await _service.GetByIdAsync(id);
        return item == null ? NotFound() : Ok(item);
    }

    [HttpPost]
    public async Task<ActionResult<ContaPagarView>> Create(CreateContaPagarDto dto)
    {
        try
        {
            var item = await _service.CreateAsync(dto);
            return CreatedAtAction(nameof(GetById), new { id = item.Id }, item);
        }
        catch (ArgumentException ex) { return BadRequest(new { message = ex.Message }); }
    }

    [HttpPut("{id:long}")]
    public IActionResult Update(long id, UpdateContaPagarDto dto)
        => Conflict(new { message = "Não é permitido alterar contas a pagar." });

    [HttpDelete("{id:long}")]
    public async Task<IActionResult> Delete(long id)
        => await _service.DeleteAsync(id) ? NoContent() : NotFound();

    [HttpPost("sincronizar-notas")]
    public async Task<IActionResult> SincronizarNotas()
        => Ok(new { criadas = await _service.SincronizarNotasAbertasAsync() });

    [HttpGet("{id:long}/parcelas")]
    public async Task<ActionResult<IEnumerable<ContaPagarParcela>>> GetParcelas(long id)
        => Ok(await _service.GetParcelasAsync(id));

    [HttpGet("parcelas/{parcelaId:long}/valor-pagamento")]
    public async Task<IActionResult> GetValorPagamento(long parcelaId, [FromQuery] DateTime? dataPagamento)
    {
        if (!dataPagamento.HasValue)
            return BadRequest(new ApiErrorResponse("DATA_OBRIGATORIA", "Informe a data de pagamento."));
        var valor = await _service.GetValorPagamentoAsync(parcelaId, dataPagamento.Value);
        return valor.HasValue
            ? Ok(new { valor = valor.Value })
            : BadRequest(new ApiErrorResponse("PAGAMENTO_INVALIDO", "Parcela não encontrada, já paga ou conta não está em aberto."));
    }

    [HttpPost("parcelas/{parcelaId:long}/pagar")]
    public async Task<IActionResult> PagarParcela(long parcelaId, PagarParcelaDto dto)
    {
        try
        {
            return await _service.PagarParcelaAsync(parcelaId, dto.DataPagamento, dto.ValorEsperado)
                ? NoContent()
                : BadRequest(new ApiErrorResponse("PAGAMENTO_INVALIDO", "Parcela não encontrada, já paga ou conta não está em aberto."));
        }
        catch (ValorParcelaAlteradoException ex) { return Conflict(new ApiErrorResponse("VALOR_ALTERADO", ex.Message)); }
    }

}