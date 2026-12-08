#nullable enable
using System.Data;
using ERP_Cross.API.Entities;
using ERP_Cross.API.Errors;
using ERP_Cross.API.Models;
using ERP_Cross.API.Repositories;

namespace ERP_Cross.API.Services;

public class ContaPagarService
{
    private readonly ContaPagarRepository _repository;
    private readonly ContaPagarParcelaRepository _parcelas;
    private readonly NotaCompraRepository _notas;
    private readonly CondicaoPagamentoRepository _condicoes;
    private readonly IDbConnection _db;
    public ContaPagarService(ContaPagarRepository repository, ContaPagarParcelaRepository parcelas,
        NotaCompraRepository notas, CondicaoPagamentoRepository condicoes, IDbConnection db)
    {
        _repository = repository;
        _parcelas = parcelas;
        _notas = notas;
        _condicoes = condicoes;
        _db = db;
    }

    public async Task<IEnumerable<ContaPagar>> GetAllAsync() => await _repository.GetAllAsync();
    public async Task<ContaPagar?> GetByIdAsync(long id) => await _repository.GetByIdAsync(id);
    public async Task<IEnumerable<ContaPagarParcela>> GetParcelasAsync(long contaId)
        => await EmTransacaoAsync(async transaction =>
        {
            var conta = await _repository.GetByIdAsync(contaId, transaction);
            var parcelas = (await _parcelas.GetByContaAsync(contaId, transaction)).ToList();
            if (conta?.NotaCompraId != null)
                await AssegurarValoresNoPrazoAsync(conta, parcelas, transaction);
            return parcelas;
        });

    private static decimal CalcularValorPago(decimal valor, DateTime vencimento, DateTime pagamento, ContaPagar c, decimal? valorNoPrazo)
    {
        if (c.NotaCompraId.HasValue)
            return pagamento.Date <= vencimento.Date
                ? valorNoPrazo ?? throw new InvalidOperationException("O valor no prazo da parcela não foi calculado.")
                : Math.Round(valor * (1 + c.Multa / 100m), 2, MidpointRounding.AwayFromZero);

        // Contas manuais já têm o desconto aplicado ao valor da parcela.
        if ((pagamento.Date - vencimento.Date).Days <= 0) return valor;
        var semDesconto = c.Desconto < 100 ? valor / (1 - c.Desconto / 100m) : valor;
        return Math.Round(semDesconto * (1 + c.Multa / 100m), 2);
    }

    private async Task AssegurarValoresNoPrazoAsync(ContaPagar conta, List<ContaPagarParcela> parcelas, IDbTransaction transaction)
    {
        var abertas = parcelas.Where(p => !p.Pago && !p.Cancelada).OrderBy(p => p.NumParcela).ThenBy(p => p.Id).ToList();
        if (abertas.All(p => p.ValorNoPrazo.HasValue)) return;
        if (abertas.Any(p => p.ValorNoPrazo.HasValue))
            throw new InvalidOperationException("Os valores no prazo da nota estão incompletos. Confira o financeiro antes de continuar.");
        await AtualizarValoresNoPrazoAsync(conta, abertas, transaction);
    }

    private async Task AtualizarValoresNoPrazoAsync(ContaPagar conta, List<ContaPagarParcela> abertas, IDbTransaction transaction)
    {
        var valores = DistribuicaoParcelas.CalcularValoresNoPrazo(abertas.Select(p => (p.ValorParcela, conta.Desconto)));
        for (var i = 0; i < abertas.Count; i++)
        {
            abertas[i].ValorNoPrazo = valores[i];
            if (!await _parcelas.UpdateValorNoPrazoAsync(abertas[i].Id, valores[i], transaction))
                throw new InvalidOperationException("Não foi possível atualizar o valor no prazo da conta a pagar.");
        }
    }

    // Grava as parcelas informadas e atualiza totais e status da conta
    private async Task SalvarParcelasAsync(ContaPagar c, List<ContaPagarParcelaInput> inputs, System.Data.IDbTransaction? transaction = null)
    {
        var ordenadas = inputs.OrderBy(p => p.DataVencimento).ToList();
        var valoresNoPrazo = c.NotaCompraId.HasValue
            ? DistribuicaoParcelas.CalcularValoresNoPrazo(ordenadas.Select(p => (p.ValorParcela, c.Desconto))) : null;
        for (var i = 0; i < ordenadas.Count; i++)
        {
            var p = ordenadas[i];
            await _parcelas.InsertAsync(new ContaPagarParcela
            {
                ContaPagarId = c.Id, NumParcela = i + 1, DataVencimento = p.DataVencimento,
                ValorParcela = p.ValorParcela, ValorNoPrazo = valoresNoPrazo?[i], Pago = p.DataPagamento.HasValue,
                DataPagamento = p.DataPagamento,
                ValorPago = p.DataPagamento.HasValue ? CalcularValorPago(p.ValorParcela, p.DataVencimento, p.DataPagamento.Value, c, valoresNoPrazo?[i]) : null
            }, transaction);
        }
        c.NumParcela = ordenadas.Count;
        c.ValorTotal = ordenadas.Sum(p => p.ValorParcela);
        c.DataVencimento = ordenadas[0].DataVencimento;
        if (c.Status != "CANCELADO")
            c.Status = ordenadas.All(p => p.DataPagamento.HasValue) ? "FINALIZADO" : "ABERTO";
    }

    public async Task<ContaPagar> CreateAsync(CreateContaPagarDto dto)
    {
        if (dto.NotaCompraId.HasValue)
            throw new ArgumentException("Contas vinculadas a notas de compra são geradas pela própria nota.");
        var c = new ContaPagar
        {
            NotaCompraId = dto.NotaCompraId, FornecedorId = dto.FornecedorId, Modelo = dto.Modelo,
            Serie = dto.Serie, NumeroNota = dto.NumeroNota, DataEmissao = dto.DataEmissao,
            Juros = dto.Juros, Multa = dto.Multa, Desconto = dto.Desconto, Status = "ABERTO",
            Ativo = dto.Ativo, FormaPagamentoId = dto.FormaPagamentoId, Observacao = dto.Observacao,
            NumParcela = dto.Parcelas.Count, DataVencimento = dto.Parcelas.Min(p => p.DataVencimento),
            ValorTotal = dto.Parcelas.Sum(p => p.ValorParcela)
        };
        return await EmTransacaoAsync(async transaction =>
        {
            c.Id = await _repository.InsertAsync(c, transaction);
            await SalvarParcelasAsync(c, dto.Parcelas, transaction);
            if (!await _repository.UpdateAsync(c, transaction))
                throw new InvalidOperationException("Não foi possível salvar a conta a pagar.");
            return c;
        });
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

    public async Task<bool> CancelarAsync(long id)
        => await _repository.CancelarSemPagamentosAsync(id);

    public async Task<bool> CancelarDaNotaCompraAsync(long notaCompraId)
    {
        var conta = await _repository.GetByNotaCompraIdAsync(notaCompraId);
        return conta != null && await CancelarAsync(conta.Id);
    }

    public Task<bool> CancelarDaNotaCompraAsync(long notaCompraId, System.Data.IDbTransaction transaction)
        => _repository.CancelarDaNotaSemPagamentosAsync(notaCompraId, transaction);

    public async Task<bool> DeleteAsync(long id)
    {
        var conta = await _repository.GetByIdAsync(id);
        if (conta == null || conta.Status == "CANCELADO" || conta.Status == "FINALIZADO") return false;
        var parcelas = await _parcelas.GetByContaAsync(id);
        if (parcelas.Any(p => p.Pago || p.Cancelada)) return false;
        return await _repository.DeleteAsync(id);
    }

    private static bool NotaAberta(NotaCompra n)
        => n.Ativo && string.Equals(n.Status ?? "ABERTA", "ABERTA", StringComparison.OrdinalIgnoreCase);

    // Mantém os valores das parcelas iguais aos exibidos na Nota de Compra.
    private async Task<(List<ContaPagarParcelaInput> Parcelas, CondicaoPagamento? Condicao, int? FormaPagamentoId)> GerarParcelasDaNotaAsync(NotaCompra nota, System.Data.IDbTransaction? transaction = null)
    {
        var condicao = nota.CondicaoPagamentoId.HasValue ? await _condicoes.GetByIdAsync(nota.CondicaoPagamentoId.Value, transaction) : null;
        var defs = nota.CondicaoPagamentoId.HasValue
            ? (await _condicoes.GetParcelasAsync(nota.CondicaoPagamentoId.Value, transaction)).OrderBy(d => d.Numero).ToList()
            : new List<CondicaoPagamentoRepository.ParcelaCondicaoPagamento>();
        if (defs.Count == 0)
            defs.Add(new CondicaoPagamentoRepository.ParcelaCondicaoPagamento { Numero = 1, Dias = 0, Percentual = 100 });

        var total = nota.TotalPagar;
        var lista = new List<ContaPagarParcelaInput>();
        var valores = DistribuicaoParcelas.Calcular(total, defs);
        for (var i = 0; i < defs.Count; i++)
        {
            lista.Add(new ContaPagarParcelaInput
            {
                DataVencimento = nota.DataEmissao.Date.AddDays(defs[i].Dias),
                ValorParcela = valores[i]
            });
        }
        return (lista, condicao, defs[0].FormaPagamentoId);
    }

    // Abre/atualiza a conta a pagar de uma nota de compra aberta; cancela a conta se a nota for cancelada ou excluída
    public async Task SincronizarDaNotaAsync(NotaCompra nota, System.Data.IDbTransaction? transaction = null)
    {
        if (transaction == null)
        {
            if (!NotaAberta(nota))
            {
                var conta = await _repository.GetByNotaCompraIdAsync(nota.Id);
                var statusNota = (nota.Status ?? "ABERTA").ToUpperInvariant();
                if (conta != null && conta.Status == "ABERTO" && (statusNota == "CANCELADO" || !nota.Ativo))
                    await CancelarAsync(conta.Id);
                return;
            }
            await EmTransacaoAsync(async transacao =>
            {
                var atual = await _notas.GetByIdAsync(nota.Id, transacao);
                if (atual != null) await SincronizarDaNotaAsync(atual, transacao);
                return true;
            });
            return;
        }
        var existente = await _repository.GetByNotaCompraIdAsync(nota.Id, transaction);
        var status = (nota.Status ?? "ABERTA").ToUpperInvariant();

        if (!NotaAberta(nota))
        {
            if (existente != null && existente.Status == "ABERTO" && (status == "CANCELADO" || !nota.Ativo))
            {
                throw new InvalidOperationException("O cancelamento financeiro deve ser realizado pelo fluxo de cancelamento.");
            }
            return;
        }

        var existentes = new List<ContaPagarParcela>();
        if (existente != null)
        {
            if (existente.Status != "ABERTO") return;
            existentes = (await _parcelas.GetByContaAsync(existente.Id, transaction)).ToList();
            if (existentes.Any(p => p.Pago || p.Cancelada)) return;
        }
        if (nota.TotalPagar <= 0) return;
        var (parcelas, condicao, formaId) = await GerarParcelasDaNotaAsync(nota, transaction);

        if (existente == null)
        {
            var c = new ContaPagar
            {
                NotaCompraId = nota.Id, FornecedorId = nota.FornecedorId, Modelo = nota.Modelo, Serie = nota.Serie,
                NumeroNota = nota.NumeroNota, DataEmissao = nota.DataEmissao, Juros = condicao?.TaxaJuros ?? 0,
                Multa = condicao?.Multa ?? 0, Desconto = condicao?.Desconto ?? 0, Status = "ABERTO", Ativo = true,
                FormaPagamentoId = formaId, Observacao = nota.Observacao,
                NumParcela = parcelas.Count, DataVencimento = parcelas[0].DataVencimento,
                ValorTotal = parcelas.Sum(p => p.ValorParcela)
            };
            c.Id = await _repository.InsertAsync(c, transaction);
            await SalvarParcelasAsync(c, parcelas, transaction);
            if (!await _repository.UpdateAsync(c, transaction))
                throw new InvalidOperationException("Não foi possível salvar a conta a pagar.");
        }
        else
        {
            // Sem pagamentos feitos, a conta acompanha as altera\u00e7\u00f5es da nota
            existente.FornecedorId = nota.FornecedorId; existente.Modelo = nota.Modelo; existente.Serie = nota.Serie;
            existente.NumeroNota = nota.NumeroNota; existente.DataEmissao = nota.DataEmissao;
            existente.Juros = condicao?.TaxaJuros ?? 0; existente.Multa = condicao?.Multa ?? 0;
            existente.Desconto = condicao?.Desconto ?? 0; existente.FormaPagamentoId = formaId;
            existente.Observacao = nota.Observacao;
            var previstas = parcelas.OrderBy(p => p.DataVencimento).ToList();
            var parcelasIguais = existentes.Count == previstas.Count && existentes
                .OrderBy(p => p.NumParcela)
                .Select((p, i) => p.NumParcela == i + 1
                    && p.DataVencimento.Date == previstas[i].DataVencimento.Date
                    && p.ValorParcela == previstas[i].ValorParcela)
                .All(igual => igual);
            if (!parcelasIguais)
            {
                await _parcelas.DeleteByContaAsync(existente.Id, transaction);
                await SalvarParcelasAsync(existente, parcelas, transaction);
            }
            else
            {
                existente.NumParcela = previstas.Count;
                existente.ValorTotal = previstas.Sum(p => p.ValorParcela);
                existente.DataVencimento = previstas[0].DataVencimento;
                await AtualizarValoresNoPrazoAsync(existente, existentes.OrderBy(p => p.NumParcela).ThenBy(p => p.Id).ToList(), transaction);
            }
            if (!await _repository.UpdateAsync(existente, transaction))
                throw new InvalidOperationException("Não foi possível atualizar a conta a pagar.");
        }
    }

    // Traz para Contas a Pagar as notas abertas que ainda n\u00e3o t\u00eam conta
    public async Task<int> SincronizarNotasAbertasAsync()
    {
        var criadas = 0;
        foreach (var nota in await _notas.GetAllAsync())
        {
            if (!NotaAberta(nota)) continue;
            var existente = await _repository.GetByNotaCompraIdAsync(nota.Id);
            if (existente != null && (existente.Status != "ABERTO" || existente.ParcelasPagas > 0)) continue;
            await SincronizarDaNotaAsync(nota);
            if (existente == null) criadas++;
        }
        return criadas;
    }

    public async Task ReparcelarDaNotaAsync(NotaCompra nota, IDbTransaction transaction)
    {
        var conta = await _repository.GetByNotaCompraIdAsync(nota.Id, transaction);
        if (conta == null)
        {
            await SincronizarDaNotaAsync(nota, transaction);
            return;
        }
        if (conta.Status != "ABERTO") return;

        var anteriores = (await _parcelas.GetByContaAsync(conta.Id, transaction)).ToList();
        var abertas = anteriores.Where(p => !p.Pago && !p.Cancelada).ToList();
        if (anteriores.Any(p => p.Pago || p.Cancelada) && anteriores.Sum(p => p.ValorParcela) != nota.TotalPagar)
            throw new ArgumentException($"A nota de compra {nota.NumeroNota} possui parcelas com valores inconsistentes. Confira o financeiro antes de alterar a condição.");
        if (abertas.Count == 0) return;
        if (anteriores.All(p => !p.Pago && !p.Cancelada))
        {
            await SincronizarDaNotaAsync(nota, transaction);
            return;
        }

        var definicoes = nota.CondicaoPagamentoId.HasValue
            ? (await _condicoes.GetParcelasAsync(nota.CondicaoPagamentoId.Value, transaction)).OrderBy(p => p.Numero).ToList()
            : new List<CondicaoPagamentoRepository.ParcelaCondicaoPagamento>();
        if (definicoes.Count == 0)
            definicoes.Add(new CondicaoPagamentoRepository.ParcelaCondicaoPagamento { Numero = 1, Dias = 0, Percentual = 100 });
        var valores = DistribuicaoParcelas.Calcular(abertas.Sum(p => p.ValorParcela), definicoes);
        var encerradas = anteriores.Where(p => p.Pago || p.Cancelada).ToList();
        var proximoNumero = encerradas.Max(p => p.NumParcela);

        var condicao = nota.CondicaoPagamentoId.HasValue
            ? await _condicoes.GetByIdAsync(nota.CondicaoPagamentoId.Value, transaction) : null;
        var previstas = definicoes.Select((definicao, i) => new { definicao.Dias, Valor = valores[i] }).OrderBy(p => p.Dias).ToList();
        var valoresNoPrazo = DistribuicaoParcelas.CalcularValoresNoPrazo(previstas.Select(p => (p.Valor, condicao?.Desconto ?? 0)));
        await _parcelas.DeleteAbertasByContaAsync(conta.Id, transaction);
        for (var i = 0; i < previstas.Count; i++)
        {
            var parcela = previstas[i];
            await _parcelas.InsertAsync(new ContaPagarParcela
            {
                ContaPagarId = conta.Id, NumParcela = ++proximoNumero,
                DataVencimento = nota.DataEmissao.Date.AddDays(parcela.Dias),
                ValorParcela = parcela.Valor, ValorNoPrazo = valoresNoPrazo[i]
            }, transaction);
        }
        conta.Juros = condicao?.TaxaJuros ?? 0;
        conta.Multa = condicao?.Multa ?? 0;
        conta.Desconto = condicao?.Desconto ?? 0;
        conta.FormaPagamentoId = definicoes[0].FormaPagamentoId;
        conta.NumParcela = encerradas.Count + definicoes.Count;
        conta.ValorTotal = encerradas.Sum(p => p.ValorParcela) + valores.Sum();
        conta.DataVencimento = encerradas.Select(p => p.DataVencimento)
            .Concat(definicoes.Select(p => nota.DataEmissao.Date.AddDays(p.Dias))).Min();
        if (!await _repository.UpdateAsync(conta, transaction))
            throw new InvalidOperationException("Não foi possível atualizar a conta a pagar.");
    }

    public async Task AtualizarTaxasDaNotaAsync(NotaCompra nota, IDbTransaction transaction)
    {
        var conta = await _repository.GetByNotaCompraIdAsync(nota.Id, transaction);
        if (conta == null)
        {
            await SincronizarDaNotaAsync(nota, transaction);
            return;
        }
        if (conta.Status != "ABERTO") return;
        var parcelas = await _parcelas.GetByContaAsync(conta.Id, transaction);
        var abertas = parcelas.Where(p => !p.Pago && !p.Cancelada).OrderBy(p => p.NumParcela).ThenBy(p => p.Id).ToList();
        if (abertas.Count == 0) return;
        var condicao = nota.CondicaoPagamentoId.HasValue
            ? await _condicoes.GetByIdAsync(nota.CondicaoPagamentoId.Value, transaction) : null;
        conta.Juros = condicao?.TaxaJuros ?? 0;
        conta.Multa = condicao?.Multa ?? 0;
        conta.Desconto = condicao?.Desconto ?? 0;
        await AtualizarValoresNoPrazoAsync(conta, abertas, transaction);
        if (!await _repository.UpdateAsync(conta, transaction))
            throw new InvalidOperationException("Não foi possível atualizar as taxas da conta a pagar.");
    }

    public async Task<decimal?> GetValorPagamentoAsync(long parcelaId, DateTime dataPagamento)
    {
        var referencia = await _parcelas.GetByIdAsync(parcelaId);
        if (referencia == null) return null;
        return await EmTransacaoAsync<decimal?>(async transaction =>
        {
            var conta = await _repository.GetByIdAsync(referencia.ContaPagarId, transaction);
            if (conta == null || conta.Status != "ABERTO") return null;
            var parcelas = (await _parcelas.GetByContaAsync(conta.Id, transaction)).ToList();
            var parcela = parcelas.FirstOrDefault(p => p.Id == parcelaId);
            if (parcela == null || parcela.Pago || parcela.Cancelada) return null;
            if (conta.NotaCompraId.HasValue)
                await AssegurarValoresNoPrazoAsync(conta, parcelas, transaction);
            return CalcularValorPago(parcela.ValorParcela, parcela.DataVencimento, dataPagamento, conta, parcela.ValorNoPrazo);
        });
    }

    public async Task<bool> PagarParcelaAsync(long parcelaId, DateTime dataPagamento, decimal? valorEsperado = null)
    {
        var referencia = await _parcelas.GetByIdAsync(parcelaId);
        if (referencia == null) return false;
        return await EmTransacaoAsync(async transaction =>
        {
            var conta = await _repository.GetByIdAsync(referencia.ContaPagarId, transaction);
            if (conta == null || conta.Status != "ABERTO") return false;
            var parcelas = (await _parcelas.GetByContaAsync(conta.Id, transaction)).ToList();
            var parcela = parcelas.FirstOrDefault(p => p.Id == parcelaId);
            if (parcela == null || parcela.Pago || parcela.Cancelada) return false;

            if (conta.NotaCompraId.HasValue)
                await AssegurarValoresNoPrazoAsync(conta, parcelas, transaction);
            var valorPago = CalcularValorPago(parcela.ValorParcela, parcela.DataVencimento, dataPagamento, conta, parcela.ValorNoPrazo);
            if (valorEsperado.HasValue && valorEsperado.Value != valorPago)
                throw new ValorParcelaAlteradoException();
            if (!await _parcelas.MarcarPagaAsync(parcelaId, dataPagamento, valorPago, transaction)) return false;
            if (parcelas.All(p => p.Id == parcelaId || p.Pago || p.Cancelada))
            {
                conta.Status = "FINALIZADO";
                if (!await _repository.UpdateAsync(conta, transaction))
                    throw new InvalidOperationException("Não foi possível finalizar a conta a pagar.");
            }
            return true;
        });
    }
}

