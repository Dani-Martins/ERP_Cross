#nullable enable
using System.Data;
using Dapper;
using ERP_Cross.API.Entities;

namespace ERP_Cross.API.Repositories;

public class EstadoRepository
{
    private readonly IDbConnection _connection;

    public EstadoRepository(IDbConnection connection)
    {
        _connection = connection;
    }

    public async Task<IEnumerable<Estado>> GetAllAsync(string? q = null)
    {
        var sql = @"SELECT e.Id, e.NomeEstado, e.Uf, e.IdPais, e.Ativo, e.DataCriacao, e.DataAtualizacao,
                           p.NomePais
                    FROM Estados e
                    LEFT JOIN Paises p ON e.IdPais = p.Id";
        if (!string.IsNullOrWhiteSpace(q))
            sql += " WHERE e.NomeEstado LIKE @q";
        return await _connection.QueryAsync<Estado>(sql, new { q = $"%{q}%" });
    }

    public async Task<Estado?> GetByIdAsync(int id)
    {
        const string sql = @"SELECT e.Id, e.NomeEstado, e.Uf, e.IdPais, e.Ativo, e.DataCriacao, e.DataAtualizacao,
                                    p.NomePais
                             FROM Estados e
                             LEFT JOIN Paises p ON e.IdPais = p.Id
                             WHERE e.Id = @Id";
        return await _connection.QueryFirstOrDefaultAsync<Estado>(sql, new { Id = id });
    }

    public async Task<bool> UfExistsAsync(string uf, int idPais, int? excludeId = null)
    {
        const string sql = "SELECT COUNT(1) FROM Estados WHERE TRIM(Uf) = @Uf AND IdPais = @IdPais AND (@ExcludeId IS NULL OR Id != @ExcludeId)";
        var count = await _connection.ExecuteScalarAsync<int>(sql, new { Uf = uf, IdPais = idPais, ExcludeId = excludeId });
        return count > 0;
    }

    public async Task<bool> NomeExistsAsync(string nomeEstado, int idPais, int? excludeId = null)
    {
        const string sql = "SELECT COUNT(1) FROM Estados WHERE TRIM(NomeEstado) = @NomeEstado AND IdPais = @IdPais AND (@ExcludeId IS NULL OR Id != @ExcludeId)";
        var count = await _connection.ExecuteScalarAsync<int>(sql, new { NomeEstado = nomeEstado, IdPais = idPais, ExcludeId = excludeId });
        return count > 0;
    }

    public async Task<int> InsertAsync(Estado estado)
    {
        const string sql = @"
            INSERT INTO Estados (NomeEstado, Uf, IdPais, Ativo, DataCriacao, DataAtualizacao)
            VALUES (@NomeEstado, @Uf, @IdPais, @Ativo, NOW(), NOW());
            SELECT LAST_INSERT_ID();";
        return await _connection.ExecuteScalarAsync<int>(sql, estado);
    }

    public async Task<bool> UpdateAsync(Estado estado)
    {
        const string sql = @"
            UPDATE Estados 
            SET NomeEstado = @NomeEstado, Uf = @Uf, IdPais = @IdPais, Ativo = @Ativo, DataAtualizacao = NOW()
            WHERE Id = @Id";
        var rows = await _connection.ExecuteAsync(sql, estado);
        return rows > 0;
    }

    public async Task<bool> PossuiVinculosAtivosAsync(int id)
    {
        const string sql = "SELECT EXISTS(SELECT 1 FROM Cidades WHERE IdEstado = @Id AND Ativo = 1)";
        return await _connection.ExecuteScalarAsync<bool>(sql, new { Id = id });
    }

    public async Task<bool> DeleteAsync(int id)
    {
        const string sql = "UPDATE Estados SET Ativo = 0, DataAtualizacao = NOW() WHERE Id = @Id";
        var rows = await _connection.ExecuteAsync(sql, new { Id = id });
        return rows > 0;
    }
}

