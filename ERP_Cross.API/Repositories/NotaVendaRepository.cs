#nullable enable
using System.Data;
using Dapper;
using ERP_Cross.API.Entities;

namespace ERP_Cross.API.Repositories;

public class NotaVendaRepository
{
    private readonly IDbConnection _db;
    public NotaVendaRepository(IDbConnection db) { _db = db; }

    private const string SelectColumns =
        "nv.Id, nv.NumeroNota, nv.Modelo, nv.Serie, nv.ClienteId, nv.DataEmissao, nv.TransportadoraId, nv.PlacaVeiculo, " +
        "nv.TipoFrete, nv.ValorFrete, nv.Desconto, nv.OutrosCustos, nv.TotalProdutos, nv.TotalPagar, nv.CondicaoPagamentoId, nv.Observacao, nv.Status, nv.Ativo, nv.CriadoEm, nv.AtualizadoEm, " +
        "cl.Nome AS NomeCliente, cp.NomeCondicao AS NomeCondicaoPagamento, t.Nome AS NomeTransportadora, " +
        "m.PlanoId, m.NomePlano, m.Valor AS ValorPlano, m.DuracaoMeses AS DuracaoPlanoMeses";

    private const string FromJoin = @"
        FROM NotaVenda nv
        LEFT JOIN Clientes cl ON nv.ClienteId = cl.Id
        LEFT JOIN CondicoesPagamento cp ON nv.CondicaoPagamentoId = cp.Id
        LEFT JOIN Transportadoras t ON nv.TransportadoraId = t.Id
        LEFT JOIN matriculas m ON m.NotaVendaId = nv.Id";

    public async Task<IEnumerable<NotaVenda>> GetAllAsync()
        => await _db.QueryAsync<NotaVenda>($"SELECT {SelectColumns} {FromJoin}");

    public async Task<IEnumerable<NotaVenda>> GetAbertasPorCondicaoAsync(int condicaoId, IDbTransaction transaction)
        => await _db.QueryAsync<NotaVenda>(
            $"SELECT {SelectColumns} {FromJoin} WHERE nv.CondicaoPagamentoId=@CondicaoId AND nv.Ativo=1 AND UPPER(COALESCE(nv.Status, 'ABERTA'))<>'CANCELADO' ORDER BY nv.Id FOR UPDATE",
            new { CondicaoId = condicaoId }, transaction);

    public async Task<NotaVenda?> GetByKeyAsync(string numeroNota, string modelo, string serie, int clienteId, long? excludeId = null, IDbTransaction? transaction = null)
        => await _db.QueryFirstOrDefaultAsync<NotaVenda>(
            $"SELECT {SelectColumns} {FromJoin} WHERE nv.NumeroNota=@NumeroNota AND nv.Modelo=@Modelo AND nv.Serie=@Serie AND nv.ClienteId=@ClienteId AND (@ExcludeId IS NULL OR nv.Id<>@ExcludeId)" + (transaction != null ? " FOR UPDATE" : ""),
            new { NumeroNota = numeroNota, Modelo = modelo, Serie = serie, ClienteId = clienteId, ExcludeId = excludeId }, transaction);

    public async Task<bool> InsertAsync(NotaVenda n, IDbTransaction? transaction = null)
    {
        n.Id = await _db.ExecuteScalarAsync<long>(
            @"INSERT INTO NotaVenda (NumeroNota, Modelo, Serie, ClienteId, DataEmissao, TransportadoraId, PlacaVeiculo,
              TipoFrete, ValorFrete, Desconto, OutrosCustos, TotalProdutos, TotalPagar, CondicaoPagamentoId, Observacao, Status, Ativo, CriadoEm)
              VALUES (@NumeroNota, @Modelo, @Serie, @ClienteId, @DataEmissao, @TransportadoraId, @PlacaVeiculo,
              @TipoFrete, @ValorFrete, @Desconto, @OutrosCustos, @TotalProdutos, @TotalPagar, @CondicaoPagamentoId, @Observacao, @Status, @Ativo, NOW());
              SELECT LAST_INSERT_ID();", n, transaction);
        return n.Id > 0;
    }

    public async Task<bool> UpdateAsync(NotaVenda n, IDbTransaction? transaction = null)
        => await _db.ExecuteAsync(
            @"UPDATE NotaVenda SET DataEmissao=@DataEmissao, TransportadoraId=@TransportadoraId,
              PlacaVeiculo=@PlacaVeiculo, TipoFrete=@TipoFrete, ValorFrete=@ValorFrete,
              Desconto=@Desconto, OutrosCustos=@OutrosCustos, TotalProdutos=@TotalProdutos, TotalPagar=@TotalPagar, CondicaoPagamentoId=@CondicaoPagamentoId,
              Observacao=@Observacao, Status=@Status, Ativo=@Ativo, AtualizadoEm=NOW()
                            WHERE NumeroNota=@NumeroNota AND Modelo=@Modelo AND Serie=@Serie AND ClienteId=@ClienteId", n, transaction) > 0;

        public async Task<bool> DeleteAsync(string numeroNota, string modelo, string serie, int clienteId, IDbTransaction? transaction = null)
        => await _db.ExecuteAsync(
                        "UPDATE NotaVenda SET Ativo = 0, AtualizadoEm = NOW() WHERE NumeroNota=@NumeroNota AND Modelo=@Modelo AND Serie=@Serie AND ClienteId=@ClienteId AND Ativo=1",
                        new { NumeroNota = numeroNota, Modelo = modelo, Serie = serie, ClienteId = clienteId }, transaction) > 0;

    public async Task<string> GetNextNumeroNotaAsync(string modelo, string serie)
    {
        var result = await _db.QueryFirstOrDefaultAsync<int?>(
            @"SELECT COALESCE(MAX(CAST(NumeroNota AS SIGNED)), 0) + 1 
              FROM NotaVenda 
              WHERE Modelo = @Modelo AND Serie = @Serie AND Ativo = 1",
            new { Modelo = modelo, Serie = serie });
        return (result ?? 1).ToString();
    }
}

