#nullable enable
using ERP_Cross.API.Entities;
using ERP_Cross.API.Errors;
using ERP_Cross.API.Models;
using ERP_Cross.API.Repositories;
using System.Data;
using Dapper;

namespace ERP_Cross.API.Services;

public class MatriculaService(MatriculaRepository repository, PlanoRepository planos, CondicaoPagamentoRepository condicoes, ContaReceberRepository contas, IDbConnection db)
{
    public Task<IEnumerable<Matricula>> GetAllAsync() => repository.GetAllAsync();
    public Task<Matricula?> GetByIdAsync(int id) => repository.GetByIdAsync(id);

    public async Task ValidarPeriodoAsync(int clienteId, Matricula matricula, IDbTransaction transaction, int? excludeId = null)
    {
        if (await repository.PossuiSobreposicaoAsync(clienteId, matricula.PlanoId, matricula.DataInicio, matricula.DataFim, excludeId, transaction))
            throw new ConflitoCadastroException("O cliente já possui uma matrícula deste plano em um período sobreposto.");
    }

    public async Task<Matricula> CreateManualAsync(CreateMatriculaManualDto dto)
    {
        if (dto.DataInicio == default)
            throw new ArgumentException("Informe a data de início.");

        var abriu = db.State == ConnectionState.Closed;
        if (abriu) db.Open();
        try
        {
            using var transaction = db.BeginTransaction();
            var clienteAtivo = await db.QueryFirstOrDefaultAsync<bool?>(
                "SELECT Ativo FROM Clientes WHERE Id=@Id FOR UPDATE", new { Id = dto.ClienteId }, transaction);
            if (clienteAtivo != true) throw new ArgumentException("Selecione um cliente ativo.");
            var plano = await planos.GetByIdAsync(dto.PlanoId, transaction);
            if (plano == null || !plano.Ativo) throw new ArgumentException("Selecione um plano ativo.");
            var condicao = await condicoes.GetByIdAsync(dto.CondicaoPagamentoId, transaction);
            if (condicao == null || !condicao.Ativo) throw new ArgumentException("Selecione uma condição de pagamento ativa.");
            if (condicao.Desconto < 0 || condicao.Desconto >= 100 || condicao.Multa < 0 || condicao.TaxaJuros < 0)
                throw new ArgumentException("A condição de pagamento possui taxas inválidas.");
            var definicoes = (await condicoes.GetParcelasAsync(condicao.Id, transaction)).OrderBy(p => p.Numero).ToList();
            if (definicoes.Count == 0 || definicoes.Count > 99
                || definicoes.Any(p => p.Numero < 1 || p.Dias < 0 || p.Percentual <= 0 || !p.FormaPagamentoId.HasValue)
                || definicoes.Select(p => p.Numero).Distinct().Count() != definicoes.Count
                || definicoes.Sum(p => p.Percentual) != 100)
                throw new ArgumentException("A condição de pagamento deve ter parcelas válidas com percentuais que somem 100%.");
            var formas = (await db.QueryAsync<FormaPagamento>(
                "SELECT Id, Ativo, AceitaParcela FROM FormasPagamento WHERE Id IN @Ids FOR UPDATE",
                new { Ids = definicoes.Select(p => p.FormaPagamentoId!.Value).Distinct().ToArray() }, transaction)).ToList();
            if (definicoes.Any(p => !formas.Any(f => f.Id == p.FormaPagamentoId && f.Ativo)))
                throw new ArgumentException("A condição de pagamento contém uma forma de pagamento inativa ou inexistente.");
            if (definicoes.Count > 1 && formas.Any(f => !f.AceitaParcela))
                throw new ArgumentException("A condição contém uma forma de pagamento que não permite parcelamento.");
            var total = Math.Round(plano.Valor * (1 - condicao.Desconto / 100m), 2, MidpointRounding.AwayFromZero);
            if (plano.Valor <= 0 || total <= 0)
                throw new ArgumentException("O plano e o valor com desconto devem ser maiores que zero.");

            var matricula = new Matricula {
                ClienteId = dto.ClienteId, PlanoId = plano.Id, NomePlano = plano.NomePlano,
                DuracaoMeses = plano.DuracaoMeses, Valor = total,
                DataInicio = dto.DataInicio.Date, DataFim = Matricula.CalcularDataFim(dto.DataInicio, plano.DuracaoMeses)
            };
            await ValidarPeriodoAsync(dto.ClienteId, matricula, transaction);
            matricula.Id = await repository.InsertManualAsync(matricula, transaction);
            var emissao = DateTime.Today;
            decimal acumulado = 0;
            for (var i = 0; i < definicoes.Count; i++)
            {
                var parcela = definicoes[i];
                var valor = i == definicoes.Count - 1 ? total - acumulado
                    : Math.Round(total * parcela.Percentual / 100m, 2, MidpointRounding.AwayFromZero);
                acumulado += valor;
                if (valor <= 0 || parcela.Dias > (DateTime.MaxValue.Date - emissao).Days)
                    throw new ArgumentException("A condição gera parcelas com valor ou vencimento inválido.");
                await contas.InsertAsync(new ContaReceber {
                    MatriculaId = matricula.Id, ClienteId = dto.ClienteId, NumParcela = parcela.Numero,
                    ValorParcela = valor, DataEmissao = emissao,
                    DataVencimento = emissao.AddDays(parcela.Dias), FormaPagamentoId = parcela.FormaPagamentoId,
                    Juros = condicao.TaxaJuros, Multa = condicao.Multa, Desconto = condicao.Desconto,
                    Observacao = $"Matrícula manual {matricula.Id} - {plano.NomePlano}"
                }, transaction);
            }
            var criada = await repository.GetByIdAsync(matricula.Id, transaction)
                ?? throw new InvalidOperationException("Não foi possível consultar a matrícula criada.");
            transaction.Commit();
            return criada;
        }
        finally
        {
            if (abriu) db.Close();
        }
    }
}
