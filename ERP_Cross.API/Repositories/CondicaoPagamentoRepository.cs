#nullable enable
using System.Data;
using Dapper;
using ERP_Cross.API.Entities;

namespace ERP_Cross.API.Repositories;

public class CondicaoPagamentoRepository
{
    private readonly IDbConnection _connection;

    public CondicaoPagamentoRepository(IDbConnection connection)
    {
        _connection = connection;
    }

    public async Task<IEnumerable<CondicaoPagamento>> GetAllAsync(string? q = null)
    {
        var sql = "SELECT Id, NomeCondicao, TaxaJuros, Multa, Desconto, Ativo, DataCriacao, DataAtualizacao FROM CondicoesPagamento";
        if (!string.IsNullOrWhiteSpace(q))
            sql += " WHERE NomeCondicao LIKE @q";
        return await _connection.QueryAsync<CondicaoPagamento>(sql, new { q = $"%{q}%" });
    }

    public async Task<CondicaoPagamento?> GetByIdAsync(int id, IDbTransaction? transaction = null, bool bloquear = false)
    {
        const string sql = "SELECT Id, NomeCondicao, TaxaJuros, Multa, Desconto, Ativo, DataCriacao, DataAtualizacao FROM CondicoesPagamento WHERE Id = @Id";
        return await _connection.QueryFirstOrDefaultAsync<CondicaoPagamento>(sql + (bloquear ? " FOR UPDATE" : ""), new { Id = id }, transaction);
    }

    public async Task<IEnumerable<ParcelaCondicaoPagamento>> GetParcelasAsync(int condicaoPagamentoId, IDbTransaction? transaction = null)
    {
        const string sql = @"
            SELECT pcp.Numero, pcp.Dias, pcp.Percentual, pcp.FormaPagamentoId, fp.NomeFormaPagamento
            FROM ParcelaCondicaoPagamento pcp
            LEFT JOIN FormasPagamento fp ON pcp.FormaPagamentoId = fp.Id
            WHERE pcp.CondicaoPagamentoId = @CondicaoPagamentoId AND pcp.Ativo = 1
            ORDER BY pcp.Numero";
        return await _connection.QueryAsync<ParcelaCondicaoPagamento>(sql, new { CondicaoPagamentoId = condicaoPagamentoId }, transaction);
    }

    public class ParcelaCondicaoPagamento
    {
        public int Numero { get; set; }
        public int Dias { get; set; }
        public decimal Percentual { get; set; }
        public int? FormaPagamentoId { get; set; }
        public string? NomeFormaPagamento { get; set; }
    }


    public async Task<int> InsertAsync(CondicaoPagamento condicao, IDbTransaction? transaction = null)
    {
        const string sql = @"
            INSERT INTO CondicoesPagamento (NomeCondicao, TaxaJuros, Multa, Desconto, Ativo, DataCriacao, DataAtualizacao)
            VALUES (@NomeCondicao, @TaxaJuros, @Multa, @Desconto, @Ativo, NOW(), NOW());
            SELECT LAST_INSERT_ID();";
        return await _connection.ExecuteScalarAsync<int>(sql, condicao, transaction);
    }

    public async Task<bool> UpdateAsync(CondicaoPagamento condicao, IDbTransaction? transaction = null)
    {
        const string sql = @"
            UPDATE CondicoesPagamento 
            SET NomeCondicao = @NomeCondicao, TaxaJuros = @TaxaJuros, Multa = @Multa, 
                Desconto = @Desconto, Ativo = @Ativo, DataAtualizacao = NOW()
            WHERE Id = @Id";
        var rows = await _connection.ExecuteAsync(sql, condicao, transaction);
        return rows > 0;
    }

    public async Task<bool> PossuiVinculosAtivosAsync(int id, IDbTransaction? transaction = null)
        => await _connection.ExecuteScalarAsync<bool>(@"
            SELECT EXISTS(SELECT 1 FROM Clientes WHERE IdCondicaoPagamento = @Id AND Ativo = 1)
                OR EXISTS(SELECT 1 FROM Fornecedores WHERE IdCondicaoPagamento = @Id AND Ativo = 1)
                OR EXISTS(SELECT 1 FROM Transportadoras WHERE IdCondicaoPagamento = @Id AND Ativo = 1)
                OR EXISTS(SELECT 1 FROM NotaCompra WHERE CondicaoPagamentoId = @Id AND Ativo = 1 AND UPPER(COALESCE(Status, '')) <> 'CANCELADO')
                OR EXISTS(SELECT 1 FROM NotaVenda WHERE CondicaoPagamentoId = @Id AND Ativo = 1 AND UPPER(COALESCE(Status, '')) <> 'CANCELADO')",
            new { Id = id }, transaction);

    public async Task<bool> DeleteAsync(int id, IDbTransaction? transaction = null)
    {
        const string sql = "UPDATE CondicoesPagamento SET Ativo = 0, DataAtualizacao = NOW() WHERE Id = @Id";
        var rows = await _connection.ExecuteAsync(sql, new { Id = id }, transaction);
        return rows > 0;
    }
}

