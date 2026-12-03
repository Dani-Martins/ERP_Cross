#nullable enable
using System.Data;
using Dapper;
using ERP_Cross.API.Entities;

namespace ERP_Cross.API.Repositories;

public class CidadeRepository
{
    private readonly IDbConnection _connection;

    public CidadeRepository(IDbConnection connection)
    {
        _connection = connection;
    }

    public async Task<IEnumerable<Cidade>> GetAllAsync(string? q = null)
    {
        var sql = @"SELECT c.Id, c.NomeCidade, c.Ddd, c.IdEstado, c.Ativo, c.DataCriacao, c.DataAtualizacao,
                           e.NomeEstado
                    FROM Cidades c
                    LEFT JOIN Estados e ON c.IdEstado = e.Id";
        if (!string.IsNullOrWhiteSpace(q))
            sql += " WHERE c.NomeCidade LIKE @q";
        return await _connection.QueryAsync<Cidade>(sql, new { q = $"%{q}%" });
    }

    public async Task<Cidade?> GetByIdAsync(int id)
    {
        const string sql = @"SELECT c.Id, c.NomeCidade, c.Ddd, c.IdEstado, c.Ativo, c.DataCriacao, c.DataAtualizacao,
                                    e.NomeEstado
                             FROM Cidades c
                             LEFT JOIN Estados e ON c.IdEstado = e.Id
                             WHERE c.Id = @Id";
        return await _connection.QueryFirstOrDefaultAsync<Cidade>(sql, new { Id = id });
    }

    public async Task<bool> NomeExistsAsync(string nomeCidade, int idEstado, int? excludeId = null)
    {
        const string sql = "SELECT COUNT(1) FROM Cidades WHERE TRIM(NomeCidade) = @NomeCidade AND IdEstado = @IdEstado AND (@ExcludeId IS NULL OR Id != @ExcludeId)";
        var count = await _connection.ExecuteScalarAsync<int>(sql, new { NomeCidade = nomeCidade, IdEstado = idEstado, ExcludeId = excludeId });
        return count > 0;
    }

    public async Task<int> InsertAsync(Cidade cidade)
    {
        const string sql = @"
            INSERT INTO Cidades (NomeCidade, Ddd, IdEstado, Ativo, DataCriacao, DataAtualizacao)
            VALUES (@NomeCidade, @Ddd, @IdEstado, @Ativo, NOW(), NOW());
            SELECT LAST_INSERT_ID();";
        return await _connection.ExecuteScalarAsync<int>(sql, cidade);
    }

    public async Task<bool> UpdateAsync(Cidade cidade)
    {
        const string sql = @"
            UPDATE Cidades 
            SET NomeCidade = @NomeCidade, Ddd = @Ddd, IdEstado = @IdEstado, Ativo = @Ativo, DataAtualizacao = NOW()
            WHERE Id = @Id";
        var rows = await _connection.ExecuteAsync(sql, cidade);
        return rows > 0;
    }

    public async Task<bool> PossuiVinculosAtivosAsync(int id)
    {
        const string sql = @"
            SELECT EXISTS(SELECT 1 FROM Clientes WHERE IdCidade = @Id AND Ativo = 1)
                OR EXISTS(SELECT 1 FROM Fornecedores WHERE IdCidade = @Id AND Ativo = 1)
                OR EXISTS(SELECT 1 FROM Funcionarios WHERE IdCidade = @Id AND Ativo = 1)
                OR EXISTS(SELECT 1 FROM Transportadoras WHERE IdCidade = @Id AND Ativo = 1)";
        return await _connection.ExecuteScalarAsync<bool>(sql, new { Id = id });
    }

    public async Task<bool> DeleteAsync(int id)
    {
        const string sql = "UPDATE Cidades SET Ativo = 0, DataAtualizacao = NOW() WHERE Id = @Id";
        var rows = await _connection.ExecuteAsync(sql, new { Id = id });
        return rows > 0;
    }
}

