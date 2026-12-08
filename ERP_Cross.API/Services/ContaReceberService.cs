#nullable enable
using System.Data;
using ERP_Cross.API.Entities;
using ERP_Cross.API.Errors;
using ERP_Cross.API.Models;
using ERP_Cross.API.Repositories;

namespace ERP_Cross.API.Services;

public class ContaReceberService
{
    private readonly ContaReceberRepository _repository;
    private readonly ClienteRepository _clienteRepository;
    private readonly ParcelaCondicaoPagamentoRepository _parcelaRepository;
    private readonly NotaVendaRepository _notasVenda;
    private readonly CondicaoPagamentoRepository _condicoesPagamento;
    private readonly MatriculaRepository _matriculas;
    private readonly IDbConnection _db;

    public ContaReceberService(
        ContaReceberRepository repository,
        ClienteRepository clienteRepository,
        ParcelaCondicaoPagamentoRepository parcelaRepository,
        NotaVendaRepository notasVenda,
        CondicaoPagamentoRepository condicoesPagamento,
        MatriculaRepository matriculas,
        IDbConnection db)
    {
        _repository = repository;
        _clienteRepository = clienteRepository;
        _parcelaRepository = parcelaRepository;
        _notasVenda = notasVenda;
        _condicoesPagamento = condicoesPagamento;
        _matriculas = matriculas;
        _db = db;
    }

    public async Task<IEnumerable<ContaReceber>> GetAllAsync()
        => await _repository.GetAllAsync();

    public async Task<ContaReceber?> GetByIdAsync(long id)
        => await _repository.GetByIdAsync(id);

    public async Task<IEnumerable<ContaReceber>> GetByNotaAsync(NotaVenda nota, IDbTransaction transaction)
    {
        await ValidarOrigemDaNotaAsync(nota, transaction);
        return await _repository.GetByNotaVendaIdAsync(nota.Id, transaction);
    }

    private async Task AssegurarValoresNoPrazoAsync(List<ContaReceber> contas, IDbTransaction transaction)
    {
        var abertas = contas.Where(c => !RecebivelEncerrado(c)).OrderBy(c => c.NumParcela).ThenBy(c => c.Id).ToList();
        if (abertas.All(c => c.ValorNoPrazo.HasValue)) return;
        if (abertas.Any(c => c.ValorNoPrazo.HasValue))
            throw new InvalidOperationException("Os valores no prazo da nota estão incompletos. Confira o financeiro antes de continuar.");
        await AtualizarValoresNoPrazoAsync(abertas, transaction);
    }

    private async Task AtualizarValoresNoPrazoAsync(List<ContaReceber> abertas, IDbTransaction transaction)
    {
        var valores = DistribuicaoParcelas.CalcularValoresNoPrazo(abertas.Select(c => (c.ValorParcela, c.Desconto)));
        for (var i = 0; i < abertas.Count; i++)
        {
            abertas[i].ValorNoPrazo = valores[i];
            if (!await _repository.UpdatePendenteDaNotaAsync(abertas[i], transaction))
                throw new InvalidOperationException("Não foi possível atualizar o valor no prazo da conta a receber.");
        }
    }

    private async Task ValidarOrigemDaNotaAsync(NotaVenda nota, IDbTransaction transaction)
    {
        if (await _repository.PossuiOrigemIndeterminadaAsync(nota, transaction))
            throw new OrigemRecebivelIndeterminadaException(nota.Id);
    }
    public async Task<long> GetProximoNumeroNotaAsync() => await _repository.GetProximoNumeroNotaAsync();

    public async Task<ContaReceber> CreateAsync(CreateContaReceberDto dto)
    {
        var c = new ContaReceber
        {
            NumeroNota = dto.NumeroNota, Modelo = dto.Modelo, Serie = dto.Serie, ClienteId = dto.ClienteId,
            NumParcela = dto.NumParcela, ValorParcela = dto.ValorParcela, DataEmissao = dto.DataEmissao,
            DataVencimento = dto.DataVencimento, DataRecebimento = dto.DataRecebimento,
            ValorRecebido = dto.ValorRecebido, Juros = dto.Juros, Multa = dto.Multa,
            Desconto = dto.Desconto, Status = dto.Status, Ativo = dto.Ativo, FormaPagamentoId = dto.FormaPagamentoId,
            Observacao = dto.Observacao
        };
        return await EmTransacaoAsync(async transaction =>
        {
            await ValidarContaManualAsync(dto.NumeroNota, dto.Modelo, dto.Serie, dto.ClienteId, transaction);
            var existentes = await _repository.GetByNotaAsync(dto.NumeroNota, dto.Modelo, dto.Serie, dto.ClienteId, transaction);
            if (existentes.Any(conta => conta.NumParcela == dto.NumParcela))
                throw new InvalidOperationException("Já existe um recebível para esta parcela.");
            c.Id = await _repository.InsertAsync(c, transaction);
            return c;
        });
    }

    public async Task<IEnumerable<ContaReceber>> CreateParcelasAsync(CreateContaReceberParcelasDto dto)
    {
        if (dto.ClienteId <= 0)
            throw new InvalidOperationException("Selecione o cliente.");
        return await EmTransacaoAsync(async transaction =>
        {
            await ValidarContaManualAsync(dto.NumeroNota, dto.Modelo, dto.Serie, dto.ClienteId, transaction);
            var existentes = await _repository.GetByNotaAsync(dto.NumeroNota, dto.Modelo, dto.Serie, dto.ClienteId, transaction);
            if (existentes.Any())
                throw new InvalidOperationException("Já existem recebíveis cadastrados para esta nota.");
            var resultado = new List<ContaReceber>();
            foreach (var parcela in dto.Parcelas.OrderBy(p => p.NumParcela))
            {
                var c = new ContaReceber
                {
                    NumeroNota = dto.NumeroNota, Modelo = dto.Modelo, Serie = dto.Serie, ClienteId = dto.ClienteId,
                    NumParcela = parcela.NumParcela, ValorParcela = parcela.ValorParcela, DataEmissao = dto.DataEmissao,
                    DataVencimento = parcela.DataVencimento, DataRecebimento = parcela.DataRecebimento,
                    ValorRecebido = parcela.DataRecebimento.HasValue
                        ? CalcularValorRecebido(parcela.ValorParcela, parcela.DataVencimento, parcela.DataRecebimento.Value, dto.Juros, dto.Multa, dto.Desconto)
                        : null,
                    Juros = dto.Juros, Multa = dto.Multa, Desconto = dto.Desconto,
                    Status = parcela.DataRecebimento.HasValue ? "PAGO" : "ABERTO", Ativo = true,
                    FormaPagamentoId = dto.FormaPagamentoId, Observacao = dto.Observacao,
                };
                c.Id = await _repository.InsertAsync(c, transaction);
                resultado.Add(c);
            }
            return resultado;
        });
    }

    private async Task ValidarContaManualAsync(string numeroNota, string modelo, string serie, int clienteId, IDbTransaction transaction)
    {
        if (!await _matriculas.BloquearClienteAsync(clienteId, transaction))
            throw new InvalidOperationException("Cliente não encontrado.");
        if (await _notasVenda.GetByKeyAsync(numeroNota, modelo, serie, clienteId, transaction: transaction) != null)
            throw new InvalidOperationException("Não é possível cadastrar uma conta manual com os dados de uma nota de venda existente.");
    }

    public async Task<bool> DeleteAsync(long id)
    {
        var conta = await _repository.GetByIdAsync(id);
        if (conta?.MatriculaId != null)
            throw new InvalidOperationException("Não é possível excluir uma parcela gerada por matrícula manual.");
        if (conta == null || conta.Status == "PAGO" || conta.Status == "RECEBIDO" || conta.Status == "CANCELADO") return false;
        return await _repository.DeleteAsync(id);
    }

    public async Task<decimal?> GetValorRecebimentoAsync(long id, DateTime dataRecebimento)
        => await EmTransacaoAsync<decimal?>(async transaction =>
        {
            var conta = await ObterParaRecebimentoAsync(id, transaction);
            if (conta == null || !conta.Ativo || RecebivelEncerrado(conta)) return null;
            return CalcularValorRecebido(conta.ValorParcela, conta.DataVencimento, dataRecebimento,
                conta.Juros, conta.Multa, conta.Desconto, conta.MatriculaId.HasValue, conta.NotaVendaId.HasValue, conta.ValorNoPrazo);
        });

    public async Task<bool> RegistrarRecebimentoAsync(long id, DateTime dataRecebimento, decimal? valorEsperado = null)
        => await EmTransacaoAsync(transaction => RegistrarRecebimentoAsync(id, dataRecebimento, transaction, valorEsperado));

    private async Task<bool> RegistrarRecebimentoAsync(long id, DateTime dataRecebimento, IDbTransaction transaction, decimal? valorEsperado = null)
    {
        var conta = await ObterParaRecebimentoAsync(id, transaction);
        if (conta == null || !conta.Ativo || RecebivelEncerrado(conta))
            return false;
        var valorRecebido = CalcularValorRecebido(conta.ValorParcela, conta.DataVencimento, dataRecebimento, conta.Juros, conta.Multa, conta.Desconto, conta.MatriculaId.HasValue, conta.NotaVendaId.HasValue, conta.ValorNoPrazo);
        if (valorEsperado.HasValue && valorEsperado.Value != valorRecebido)
            throw new ValorParcelaAlteradoException();
        return await _repository.RegistrarRecebimentoAsync(id, dataRecebimento, valorRecebido, transaction);
    }

    private async Task<ContaReceber?> ObterParaRecebimentoAsync(long id, IDbTransaction transaction)
    {
        var referencia = await _repository.GetByIdAsync(id, transaction, bloquear: false);
        if (referencia?.NotaVendaId == null)
            return await _repository.GetByIdAsync(id, transaction);
        if (referencia.NumeroNota == null || referencia.Modelo == null || referencia.Serie == null)
            throw new InvalidOperationException("Os dados da nota vinculada à conta a receber estão incompletos.");
        var nota = await _notasVenda.GetByKeyAsync(referencia.NumeroNota, referencia.Modelo, referencia.Serie, referencia.ClienteId, transaction: transaction);
        if (nota == null || nota.Id != referencia.NotaVendaId)
            throw new InvalidOperationException("Não foi possível identificar a nota vinculada à conta a receber.");
        var contas = (await _repository.GetByNotaVendaIdAsync(nota.Id, transaction)).ToList();
        var conta = contas.SingleOrDefault(c => c.Id == id);
        if (conta == null || RecebivelEncerrado(conta)) return conta;
        await AssegurarValoresNoPrazoAsync(contas, transaction);
        return conta;
    }

    private static decimal CalcularValorRecebido(decimal valor, DateTime vencimento, DateTime recebimento, decimal juros, decimal multa, decimal desconto, bool jurosProporcionais = false, bool valorBaseNota = false, decimal? valorNoPrazo = null)
    {
        var diasAtraso = (recebimento.Date - vencimento.Date).Days;
        if (valorBaseNota)
            return diasAtraso <= 0
                ? valorNoPrazo ?? throw new InvalidOperationException("O valor no prazo da parcela não foi calculado.")
                : Math.Round(valor * (1 + multa / 100m + juros / 100m * diasAtraso / 30m), 2, MidpointRounding.AwayFromZero);
        if (diasAtraso <= 0) return valor;
        var semDesconto = desconto < 100 ? valor / (1 - desconto / 100m) : valor;
        if (jurosProporcionais)
            return Math.Round(semDesconto * (1 + multa / 100m + juros / 100m * diasAtraso / 30m), 2, MidpointRounding.AwayFromZero);
        return Math.Round(semDesconto * (1 + multa / 100m), 2);
    }

    public async Task<bool> CancelarAsync(long id)
    {
        var parcela = await _repository.GetByIdAsync(id);
        if (parcela == null || parcela.Status == "PAGO" || parcela.Status == "RECEBIDO" || parcela.Status == "CANCELADO")
            return false;

        return await _repository.CancelarDaParcelaEmDianteAsync(parcela) > 0;
    }

    public async Task<bool> CancelarDaNotaAsync(NotaVenda nota, IDbTransaction transaction)
    {
        await ValidarOrigemDaNotaAsync(nota, transaction);
        return await _repository.CancelarNotaSemRecebimentosAsync(nota.Id, transaction);
    }

    public async Task<(int ParcelasCriadas, List<long> NotasPendentes)> SincronizarNotasDeVendaAsync()
    {
        var parcelasCriadas = 0;
        var notasPendentes = new List<long>();
        foreach (var nota in await _notasVenda.GetAllAsync())
        {
            try { parcelasCriadas += await SincronizarDaNotaAsync(nota); }
            catch (OrigemRecebivelIndeterminadaException) { notasPendentes.Add(nota.Id); }
        }
        return (parcelasCriadas, notasPendentes.Distinct().ToList());
    }

    public async Task<int> SincronizarDaNotaAsync(NotaVenda nota, System.Data.IDbTransaction? transaction = null)
    {
        if (transaction == null)
            return await EmTransacaoAsync(async transacao =>
            {
                var atual = await _notasVenda.GetByKeyAsync(nota.NumeroNota, nota.Modelo, nota.Serie, nota.ClienteId, transaction: transacao);
                return atual == null ? 0 : await SincronizarDaNotaAsync(atual, transacao);
            });

        var existentes = (await GetByNotaAsync(nota, transaction)).ToList();
        var statusNota = (nota.Status ?? "ABERTA").ToUpperInvariant();
        if (!nota.Ativo || statusNota == "CANCELADO")
        {
            await _repository.CancelarPendentesDaNotaAsync(nota.Id, transaction);
            return 0;
        }

        if (existentes.Any(RecebivelEncerrado))
        {
            await AssegurarValoresNoPrazoAsync(existentes, transaction);
            return 0;
        }
        if (nota.TotalPagar <= 0)
        {
            foreach (var pendente in existentes)
                if (!await _repository.ArquivarPendenteAsync(pendente.Id, transaction))
                    throw new InvalidOperationException("Não foi possível atualizar as parcelas em aberto.");
            return 0;
        }

        var definicoes = nota.CondicaoPagamentoId.HasValue
            ? (await _condicoesPagamento.GetParcelasAsync(nota.CondicaoPagamentoId.Value, transaction)).OrderBy(p => p.Numero).ToList()
            : new List<CondicaoPagamentoRepository.ParcelaCondicaoPagamento>();
        if (definicoes.Count == 0)
            definicoes.Add(new CondicaoPagamentoRepository.ParcelaCondicaoPagamento { Numero = 1, Dias = 0, Percentual = 100 });

        var valores = DistribuicaoParcelas.Calcular(nota.TotalPagar, definicoes);
        var condicao = nota.CondicaoPagamentoId.HasValue
            ? await _condicoesPagamento.GetByIdAsync(nota.CondicaoPagamentoId.Value, transaction) : null;
        var valoresNoPrazo = DistribuicaoParcelas.CalcularValoresNoPrazo(valores.Select(valor => (valor, condicao?.Desconto ?? 0)));
        var criadas = 0;
        for (var i = 0; i < definicoes.Count; i++)
        {
            var definicao = definicoes[i];
            var valor = valores[i];

            var pendentes = existentes.Where(c => c.NumParcela == definicao.Numero).OrderBy(c => c.Id).ToList();

            var recebivel = pendentes.FirstOrDefault() ?? new ContaReceber
            {
                NumeroNota = nota.NumeroNota,
                Modelo = nota.Modelo,
                Serie = nota.Serie,
                ClienteId = nota.ClienteId,
                NotaVendaId = nota.Id,
                NumParcela = definicao.Numero,
                Status = "ABERTO",
                Ativo = true,
            };
            recebivel.Juros = condicao?.TaxaJuros ?? 0;
            recebivel.Multa = condicao?.Multa ?? 0;
            recebivel.Desconto = condicao?.Desconto ?? 0;
            recebivel.ValorParcela = valor;
            recebivel.ValorNoPrazo = valoresNoPrazo[i];
            recebivel.DataEmissao = nota.DataEmissao.Date;
            recebivel.DataVencimento = nota.DataEmissao.Date.AddDays(definicao.Dias);
            recebivel.FormaPagamentoId = definicao.FormaPagamentoId;
            recebivel.Observacao = nota.Observacao;

            if (recebivel.Id == 0)
            {
                recebivel.Id = await _repository.InsertAsync(recebivel, transaction);
                criadas++;
            }
            else
            {
                if (!await _repository.UpdatePendenteDaNotaAsync(recebivel, transaction))
                    throw new InvalidOperationException("Não foi possível atualizar as parcelas em aberto.");
                foreach (var duplicata in pendentes.Skip(1))
                    if (!await _repository.ArquivarPendenteAsync(duplicata.Id, transaction))
                        throw new InvalidOperationException("Não foi possível atualizar as parcelas em aberto.");
            }
        }

        foreach (var parcelaSobra in existentes.Where(c => !definicoes.Any(d => d.Numero == c.NumParcela) && !RecebivelEncerrado(c)))
            if (!await _repository.ArquivarPendenteAsync(parcelaSobra.Id, transaction))
                throw new InvalidOperationException("Não foi possível atualizar as parcelas em aberto.");

        return criadas;
    }

    private static bool RecebivelEncerrado(ContaReceber conta)
        => conta.Status == "PAGO" || conta.Status == "RECEBIDO" || conta.Status == "CANCELADO"
            || conta.DataRecebimento.HasValue || conta.DataCancelamento.HasValue;

    public async Task ReparcelarDaNotaAsync(NotaVenda nota, IDbTransaction transaction, decimal? totalAnterior = null)
    {
        var existentes = (await GetByNotaAsync(nota, transaction)).ToList();
        if (existentes.All(c => !RecebivelEncerrado(c)))
        {
            await SincronizarDaNotaAsync(nota, transaction);
            return;
        }
        if (existentes.Sum(c => c.ValorParcela) != (totalAnterior ?? nota.TotalPagar))
            throw new ArgumentException($"A nota de venda {nota.NumeroNota} possui parcelas com valores inconsistentes. Confira o financeiro antes de alterar a condição.");
        var abertas = existentes.Where(c => !RecebivelEncerrado(c)).ToList();
        var ajusteTotal = totalAnterior.HasValue ? nota.TotalPagar - totalAnterior.Value : 0;
        if (abertas.Count == 0)
        {
            if (ajusteTotal != 0)
                throw new ArgumentException("Não é possível alterar o valor de uma nota sem parcelas em aberto.");
            return;
        }

        var definicoes = nota.CondicaoPagamentoId.HasValue
            ? (await _condicoesPagamento.GetParcelasAsync(nota.CondicaoPagamentoId.Value, transaction)).OrderBy(p => p.Numero).ToList()
            : new List<CondicaoPagamentoRepository.ParcelaCondicaoPagamento>();
        if (definicoes.Count == 0)
            definicoes.Add(new CondicaoPagamentoRepository.ParcelaCondicaoPagamento { Numero = 1, Dias = 0, Percentual = 100 });
        var saldo = abertas.Sum(p => p.ValorParcela) + ajusteTotal;
        if (saldo <= 0)
            throw new ArgumentException("O novo valor da nota não pode eliminar o saldo em aberto de parcelas já movimentadas.");
        var valores = DistribuicaoParcelas.Calcular(saldo, definicoes);
        var condicao = nota.CondicaoPagamentoId.HasValue
            ? await _condicoesPagamento.GetByIdAsync(nota.CondicaoPagamentoId.Value, transaction) : null;
        var valoresNoPrazo = DistribuicaoParcelas.CalcularValoresNoPrazo(valores.Select(valor => (valor, condicao?.Desconto ?? 0)));
        var proximoNumero = existentes.Where(RecebivelEncerrado).Max(c => c.NumParcela);
        foreach (var aberta in abertas)
            if (!await _repository.ArquivarPendenteAsync(aberta.Id, transaction))
                throw new InvalidOperationException("Não foi possível atualizar as parcelas em aberto.");
        for (var i = 0; i < definicoes.Count; i++)
            await _repository.InsertAsync(new ContaReceber
            {
                NumeroNota = nota.NumeroNota, Modelo = nota.Modelo, Serie = nota.Serie, ClienteId = nota.ClienteId,
                NotaVendaId = nota.Id,
                NumParcela = ++proximoNumero, ValorParcela = valores[i], ValorNoPrazo = valoresNoPrazo[i], DataEmissao = nota.DataEmissao.Date,
                DataVencimento = nota.DataEmissao.Date.AddDays(definicoes[i].Dias),
                FormaPagamentoId = definicoes[i].FormaPagamentoId, Observacao = nota.Observacao,
                Juros = condicao?.TaxaJuros ?? 0, Multa = condicao?.Multa ?? 0, Desconto = condicao?.Desconto ?? 0,
                Status = "ABERTO", Ativo = true
            }, transaction);
    }

    public async Task AtualizarTaxasDaNotaAsync(NotaVenda nota, IDbTransaction transaction)
    {
        var contas = await GetByNotaAsync(nota, transaction);
        var condicao = nota.CondicaoPagamentoId.HasValue
            ? await _condicoesPagamento.GetByIdAsync(nota.CondicaoPagamentoId.Value, transaction) : null;
        var abertas = contas.Where(c => !RecebivelEncerrado(c)).OrderBy(c => c.NumParcela).ThenBy(c => c.Id).ToList();
        foreach (var conta in abertas)
        {
            conta.Juros = condicao?.TaxaJuros ?? 0;
            conta.Multa = condicao?.Multa ?? 0;
            conta.Desconto = condicao?.Desconto ?? 0;
        }
        await AtualizarValoresNoPrazoAsync(abertas, transaction);
    }

    public async Task<int> BaixaLoteAsync(BaixaContaReceberLoteDto dto)
        => await EmTransacaoAsync(async transaction =>
        {
            var atualizadas = 0;
            foreach (var id in dto.Ids.Distinct().OrderBy(id => id))
                if (await RegistrarRecebimentoAsync(id, dto.DataRecebimento, transaction))
                    atualizadas++;
            return atualizadas;
        });

    public async Task<IEnumerable<ContaReceber>> CreateLoteAsync(CreateContaReceberLoteDto dto)
    {
        var cliente = await _clienteRepository.GetByIdAsync(dto.ClienteId)
            ?? throw new InvalidOperationException("Cliente n\u00e3o encontrado.");

        if (cliente.IdCondicaoPagamento == null)
            throw new InvalidOperationException("O cliente n\u00e3o possui condi\u00e7\u00e3o de pagamento definida.");

        var parcelas = (await _parcelaRepository.GetByCondicaoIdAsync(cliente.IdCondicaoPagamento.Value))
            .Where(p => p.Ativo)
            .OrderBy(p => p.Numero)
            .ToList();

        if (!parcelas.Any())
            throw new InvalidOperationException("A condi\u00e7\u00e3o de pagamento n\u00e3o possui parcelas cadastradas.");

        var definicoes = parcelas.Select(p => new CondicaoPagamentoRepository.ParcelaCondicaoPagamento
        {
            Numero = p.Numero, Dias = p.Dias, Percentual = p.Percentual, FormaPagamentoId = p.FormaPagamentoId
        }).ToList();
        var valores = DistribuicaoParcelas.Calcular(dto.ValorTotal, definicoes);
        var proximoNumero = await _repository.GetProximoNumeroNotaAsync();
        var numeroNota = proximoNumero.ToString().PadLeft(6, '0');

        return await EmTransacaoAsync(async transaction =>
        {
            await ValidarContaManualAsync(numeroNota, "SE", "001", dto.ClienteId, transaction);
            if ((await _repository.GetByNotaAsync(numeroNota, "SE", "001", dto.ClienteId, transaction)).Any())
                throw new InvalidOperationException("Já existem recebíveis cadastrados para esta nota. Tente novamente.");
            var resultado = new List<ContaReceber>();
            for (var i = 0; i < parcelas.Count; i++)
            {
                var parcela = parcelas[i];
                var c = new ContaReceber
                {
                    NumeroNota = numeroNota, Modelo = "SE", Serie = "001", ClienteId = dto.ClienteId,
                    NumParcela = parcela.Numero,
                    ValorParcela = valores[i],
                    DataEmissao = dto.DataEmissao, DataVencimento = dto.DataEmissao.AddDays(parcela.Dias),
                    Juros = 0, Multa = 0, Desconto = 0, Status = dto.Status, Ativo = dto.Ativo,
                    FormaPagamentoId = parcela.FormaPagamentoId, Observacao = dto.Observacao,
                };
                c.Id = await _repository.InsertAsync(c, transaction);
                resultado.Add(c);
            }
            return resultado;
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
}

