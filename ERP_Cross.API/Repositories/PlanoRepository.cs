#nullable enable
using System.Data;
using Dapper;
using ERP_Cross.API.Entities;

namespace ERP_Cross.API.Repositories;

public class PlanoRepository
{
    private readonly IDbConnection _connection;
    public PlanoRepository(IDbConnection connection) { _connection = connection; }

    public async Task<IEnumerable<Plano>> GetAllAsync(string? q = null)
    {
        var sql = "SELECT Id, NomePlano, DuracaoMeses, Valor, Ativo, DataCriacao, DataAtualizacao FROM Planos";
        if (!string.IsNullOrWhiteSpace(q))
            sql += " WHERE NomePlano LIKE @q";
        return await _connection.QueryAsync<Plano>(sql, new { q = $"%{q}%" });
    }

    public async Task<Plano?> GetByIdAsync(int id, IDbTransaction? transaction = null)
        => await _connection.QueryFirstOrDefaultAsync<Plano>(
            "SELECT Id, NomePlano, DuracaoMeses, Valor, Ativo, DataCriacao, DataAtualizacao FROM Planos WHERE Id = @Id"
                + (transaction != null ? " FOR UPDATE" : ""),
            new { Id = id }, transaction);

    public async Task<bool> NomeDuracaoExistsAsync(string nome, int duracaoMeses, int? excludeId = null, IDbTransaction? transaction = null)
        => await _connection.ExecuteScalarAsync<bool>(
            @"SELECT EXISTS(SELECT 1 FROM Planos
              WHERE TRIM(NomePlano) = @Nome AND DuracaoMeses = @DuracaoMeses
                AND (@ExcludeId IS NULL OR Id <> @ExcludeId))",
            new { Nome = nome, DuracaoMeses = duracaoMeses, ExcludeId = excludeId }, transaction);

    public async Task<long?> GetProximoIdAsync()
        => await _connection.ExecuteScalarAsync<long?>(
            @"SELECT AUTO_INCREMENT FROM information_schema.TABLES
              WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'planos'");

    public async Task<int> InsertAsync(Plano plano)
        => await _connection.ExecuteScalarAsync<int>(
            @"INSERT INTO Planos (NomePlano, DuracaoMeses, Valor, Ativo, DataCriacao, DataAtualizacao)
              VALUES (@NomePlano, @DuracaoMeses, @Valor, @Ativo, NOW(), NOW());
              SELECT LAST_INSERT_ID();", plano);

    public async Task<bool> UpdateAsync(Plano plano, IDbTransaction? transaction = null)
        => await _connection.ExecuteAsync(
            @"UPDATE Planos SET NomePlano=@NomePlano, DuracaoMeses=@DuracaoMeses, Valor=@Valor,
              Ativo=@Ativo, DataAtualizacao=NOW() WHERE Id=@Id", plano, transaction) > 0;

    public async Task<bool> PossuiMatriculasAtivasAsync(int id, IDbTransaction transaction)
        => await _connection.ExecuteScalarAsync<bool>(@"
            SELECT EXISTS (
                SELECT 1 FROM matriculas m
                LEFT JOIN notavenda n ON n.Id = m.NotaVendaId
                WHERE m.PlanoId = @Id AND (m.NotaVendaId IS NULL
                  OR (n.Ativo = 1 AND UPPER(COALESCE(n.Status, '')) <> 'CANCELADO'))
            )", new { Id = id }, transaction);

    public async Task<bool> DeleteAsync(int id, IDbTransaction? transaction = null)
        => await _connection.ExecuteAsync(
            "UPDATE Planos SET Ativo=0, DataAtualizacao=NOW() WHERE Id=@Id", new { Id = id }, transaction) > 0;
}
