#nullable enable
using ERP_Cross.API.Entities;
using ERP_Cross.API.Models;
using ERP_Cross.API.Repositories;
using System.Data;

namespace ERP_Cross.API.Services;

public class CondicaoPagamentoService
{
    private readonly CondicaoPagamentoRepository _repository;
    private readonly ParcelaCondicaoPagamentoRepository _parcelas;
    private readonly FormaPagamentoRepository _formas;
    private readonly NotaCompraRepository _notasCompra;
    private readonly NotaVendaRepository _notasVenda;
    private readonly ContaPagarService _contasPagar;
    private readonly ContaReceberService _contasReceber;
    private readonly IDbConnection _db;

    public CondicaoPagamentoService(CondicaoPagamentoRepository repository, ParcelaCondicaoPagamentoRepository parcelas,
        FormaPagamentoRepository formas, NotaCompraRepository notasCompra, NotaVendaRepository notasVenda,
        ContaPagarService contasPagar, ContaReceberService contasReceber, IDbConnection db)
    {
        _repository = repository;
        _parcelas = parcelas;
        _formas = formas;
        _notasCompra = notasCompra;
        _notasVenda = notasVenda;
        _contasPagar = contasPagar;
        _contasReceber = contasReceber;
        _db = db;
    }

    public async Task<IEnumerable<CondicaoPagamento>> GetAllAsync(string? q = null) => await _repository.GetAllAsync(q);
    public async Task<CondicaoPagamento?> GetByIdAsync(int id) => await _repository.GetByIdAsync(id);

    public async Task<CondicaoPagamento> CreateAsync(CreateCondicaoPagamentoDto dto)
    {
        var condicao = new CondicaoPagamento
        {
            NomeCondicao = dto.NomeCondicao,
            TaxaJuros = dto.TaxaJuros,
            Multa = dto.Multa,
            Desconto = dto.Desconto,
            Ativo = dto.Ativo
        };
        return await EmTransacaoAsync(async transaction =>
        {
            await ValidarAsync(dto.TaxaJuros, dto.Multa, dto.Desconto, dto.Parcelas, transaction);
            condicao.Id = await _repository.InsertAsync(condicao, transaction);
            await SalvarParcelasAsync(condicao.Id, dto.Parcelas!, transaction);
            return condicao;
        });
    }

    public async Task<bool> UpdateAsync(int id, UpdateCondicaoPagamentoDto dto)
    {
        return await EmTransacaoAsync(async transaction =>
        {
            var condicao = await _repository.GetByIdAsync(id, transaction, bloquear: true);
            if (condicao == null) return false;
            if (!dto.Ativo && await _repository.PossuiVinculosAtivosAsync(id, transaction))
                throw new InvalidOperationException("Não é possível excluir ou inativar esta condição de pagamento: existem vínculos ativos. Exclua ou desvincule esses vínculos primeiro.");
            await ValidarAsync(dto.TaxaJuros, dto.Multa, dto.Desconto, dto.Parcelas, transaction);
            var definicoesAnteriores = (await _repository.GetParcelasAsync(id, transaction))
                .OrderBy(p => p.Numero)
                .Select(p => (p.Numero, p.Dias, p.Percentual, p.FormaPagamentoId)).ToList();
            var novasDefinicoes = dto.Parcelas!.OrderBy(p => p.Numero)
                .Select(p => (p.Numero, p.Dias, p.Percentual, FormaPagamentoId: (int?)p.FormaPagamentoId)).ToList();
            var parcelasAlteradas = !definicoesAnteriores.SequenceEqual(novasDefinicoes);
            var taxasAlteradas = condicao.TaxaJuros != dto.TaxaJuros || condicao.Multa != dto.Multa || condicao.Desconto != dto.Desconto;
            condicao.NomeCondicao = dto.NomeCondicao;
            condicao.TaxaJuros = dto.TaxaJuros;
            condicao.Multa = dto.Multa;
            condicao.Desconto = dto.Desconto;
            condicao.Ativo = dto.Ativo;
            if (!await _repository.UpdateAsync(condicao, transaction))
                throw new InvalidOperationException("Não foi possível atualizar a condição de pagamento.");
            await SalvarParcelasAsync(id, dto.Parcelas!, transaction);
            if (parcelasAlteradas)
            {
                foreach (var nota in await _notasCompra.GetAbertasPorCondicaoAsync(id, transaction))
                    await _contasPagar.ReparcelarDaNotaAsync(nota, transaction);
                foreach (var nota in await _notasVenda.GetAbertasPorCondicaoAsync(id, transaction))
                    await _contasReceber.ReparcelarDaNotaAsync(nota, transaction);
            }
            else if (taxasAlteradas)
            {
                foreach (var nota in await _notasCompra.GetAbertasPorCondicaoAsync(id, transaction))
                    await _contasPagar.AtualizarTaxasDaNotaAsync(nota, transaction);
                foreach (var nota in await _notasVenda.GetAbertasPorCondicaoAsync(id, transaction))
                    await _contasReceber.AtualizarTaxasDaNotaAsync(nota, transaction);
            }
            return true;
        });
    }

    public async Task<bool> DeleteAsync(int id)
    {
        return await EmTransacaoAsync(async transaction =>
        {
            if (await _repository.GetByIdAsync(id, transaction, bloquear: true) == null) return false;
            if (await _repository.PossuiVinculosAtivosAsync(id, transaction))
                throw new InvalidOperationException("Não é possível excluir ou inativar esta condição de pagamento: existem vínculos ativos. Exclua ou desvincule esses vínculos primeiro.");
            return await _repository.DeleteAsync(id, transaction);
        });
    }

    private async Task ValidarAsync(decimal juros, decimal multa, decimal desconto, List<ParcelaCondicaoPagamentoSalvarDto>? parcelas, IDbTransaction transaction)
    {
        if (juros < 0 || multa < 0 || desconto < 0 || desconto >= 100)
            throw new ArgumentException("Informe juros e multa não negativos e desconto entre 0 e menos de 100%.");
        if (parcelas == null || parcelas.Count == 0 || parcelas.Count > 99
            || parcelas.Any(p => p == null || p.Numero < 1 || p.Dias < 0 || p.Percentual <= 0
                || decimal.Round(p.Percentual, 2) != p.Percentual || p.FormaPagamentoId < 1)
            || parcelas.Select(p => p.Numero).Distinct().Count() != parcelas.Count
            || parcelas.Where(p => p.Id.HasValue).Select(p => p.Id).Distinct().Count() != parcelas.Count(p => p.Id.HasValue)
            || parcelas.Sum(p => p.Percentual) != 100)
            throw new ArgumentException("Informe de 1 a 99 parcelas válidas, com percentuais positivos que somem 100%.");
        foreach (var formaId in parcelas.Select(p => p.FormaPagamentoId).Distinct().OrderBy(id => id))
        {
            var forma = await _formas.GetByIdAsync(formaId, transaction, bloquear: true);
            if (forma == null || !forma.Ativo)
                throw new ArgumentException("Selecione uma forma de pagamento ativa.");
            if (parcelas.Count > 1 && !forma.AceitaParcela)
                throw new ArgumentException("A forma de pagamento selecionada não permite parcelamento.");
        }
    }

    private async Task SalvarParcelasAsync(int condicaoId, List<ParcelaCondicaoPagamentoSalvarDto> parcelas, IDbTransaction transaction)
    {
        var existentes = (await _parcelas.GetByCondicaoIdAsync(condicaoId, transaction)).ToList();
        if (parcelas.Any(p => p.Id.HasValue && !existentes.Any(e => e.Id == p.Id.Value)))
            throw new ArgumentException("Uma das parcelas informadas não pertence à condição de pagamento.");
        foreach (var anterior in existentes.Where(e => !parcelas.Any(p => p.Id == e.Id)))
            if (!await _parcelas.DeleteAsync(anterior.Id, transaction))
                throw new InvalidOperationException("Não foi possível remover a parcela.");
        foreach (var item in parcelas.OrderBy(p => p.Numero))
        {
            var parcela = new ParcelaCondicaoPagamento
            {
                Id = item.Id ?? 0, CondicaoPagamentoId = condicaoId, FormaPagamentoId = item.FormaPagamentoId,
                Numero = item.Numero, Dias = item.Dias, Percentual = item.Percentual, Ativo = true
            };
            if (item.Id.HasValue)
            {
                if (!await _parcelas.UpdateAsync(parcela, transaction))
                    throw new InvalidOperationException("Não foi possível atualizar a parcela.");
            }
            else
                await _parcelas.InsertAsync(parcela, transaction);
        }
    }

    private async Task<T> EmTransacaoAsync<T>(Func<IDbTransaction, Task<T>> operacao)
    {
        var abriu = _db.State == ConnectionState.Closed;
        if (abriu) _db.Open();
        try
        {
            using var transaction = _db.BeginTransaction();
            var resultado = await operacao(transaction);
            transaction.Commit();
            return resultado;
        }
        finally
        {
            if (abriu) _db.Close();
        }
    }
}

