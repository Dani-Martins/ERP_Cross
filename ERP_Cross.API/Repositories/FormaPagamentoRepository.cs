#nullable enable
using System.Data;
using Dapper;
using ERP_Cross.API.Entities;

namespace ERP_Cross.API.Repositories;

public class FormaPagamentoRepository
{
    private readonly IDbConnection _connection;

    public FormaPagamentoRepository(IDbConnection connection)
    {
        _connection = connection;
    }

    public async Task<IEnumerable<FormaPagamento>> GetAllAsync(string? q = null)
    {
        var sql = "SELECT Id, NomeFormaPagamento, AceitaParcela, Ativo, DataCriacao, DataAtualizacao FROM FormasPagamento";
        if (!string.IsNullOrWhiteSpace(q))
            sql += " WHERE NomeFormaPagamento LIKE @q";
        return await _connection.QueryAsync<FormaPagamento>(sql, new { q = $"%{q}%" });
    }

    public async Task<FormaPagamento?> GetByIdAsync(int id, IDbTransaction? transaction = null, bool bloquear = false)
    {
        const string sql = "SELECT Id, NomeFormaPagamento, AceitaParcela, Ativo, DataCriacao, DataAtualizacao FROM FormasPagamento WHERE Id = @Id";
        return await _connection.QueryFirstOrDefaultAsync<FormaPagamento>(sql + (bloquear ? " FOR UPDATE" : ""), new { Id = id }, transaction);
    }

    public async Task<int> InsertAsync(FormaPagamento forma)
    {
        const string sql = @"
            INSERT INTO FormasPagamento (NomeFormaPagamento, AceitaParcela, Ativo, DataCriacao, DataAtualizacao)
            VALUES (@NomeFormaPagamento, @AceitaParcela, @Ativo, NOW(), NOW());
            SELECT LAST_INSERT_ID();";
        return await _connection.ExecuteScalarAsync<int>(sql, forma);
    }

    public async Task<bool> UpdateAsync(FormaPagamento forma, IDbTransaction? transaction = null)
    {
        const string sql = @"
            UPDATE FormasPagamento 
            SET NomeFormaPagamento = @NomeFormaPagamento, AceitaParcela = @AceitaParcela, Ativo = @Ativo, DataAtualizacao = NOW()
            WHERE Id = @Id";
        var rows = await _connection.ExecuteAsync(sql, forma, transaction);
        return rows > 0;
    }

    public async Task<bool> DeleteAsync(int id, IDbTransaction? transaction = null)
    {
        const string sql = "UPDATE FormasPagamento SET Ativo = 0, DataAtualizacao = NOW() WHERE Id = @Id";
        var rows = await _connection.ExecuteAsync(sql, new { Id = id }, transaction);
        return rows > 0;
    }

    public async Task<bool> PossuiVinculosAtivosAsync(int id, IDbTransaction? transaction = null)
        => await _connection.ExecuteScalarAsync<bool>(@"
            SELECT EXISTS(SELECT 1 FROM ParcelaCondicaoPagamento p
                INNER JOIN CondicoesPagamento c ON c.Id = p.CondicaoPagamentoId
                WHERE p.FormaPagamentoId = @Id AND p.Ativo = 1 AND c.Ativo = 1)
                OR EXISTS(SELECT 1 FROM ContaPagar WHERE FormaPagamentoId = @Id AND Ativo = 1)
                OR EXISTS(SELECT 1 FROM ContaReceber WHERE FormaPagamentoId = @Id AND Ativo = 1)", new { Id = id }, transaction);

    public async Task<bool> PossuiCondicoesParceladasAtivasAsync(int id, IDbTransaction? transaction = null)
        => await _connection.ExecuteScalarAsync<bool>(@"
            SELECT EXISTS(
                SELECT 1 FROM ParcelaCondicaoPagamento p
                INNER JOIN CondicoesPagamento c ON c.Id = p.CondicaoPagamentoId
                WHERE p.Ativo = 1 AND c.Ativo = 1
                GROUP BY p.CondicaoPagamentoId
                HAVING COUNT(*) > 1 AND SUM(p.FormaPagamentoId = @Id) > 0
            )", new { Id = id }, transaction);
}

