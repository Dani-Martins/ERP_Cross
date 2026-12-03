#nullable enable
using System.Data;
using Dapper;
using ERP_Cross.API.Entities;

namespace ERP_Cross.API.Repositories;

public class VeiculoRepository
{
    private readonly IDbConnection _connection;

    public VeiculoRepository(IDbConnection connection)
    {
        _connection = connection;
    }

    public async Task<IEnumerable<Veiculo>> GetAllAsync(string? q = null)
    {
        var sql = @"SELECT v.Id, v.Placa, v.Modelo, v.Marca, v.Ano, v.Descricao, v.TransportadoraId,
                           v.Ativo, v.DataCriacao, v.DataAtualizacao
                    FROM Veiculos v
                    WHERE NOT EXISTS (SELECT 1 FROM transportadoraveiculos tv
                        WHERE tv.VeiculoCadastroId = v.Id AND tv.VeiculoId <> v.Id)";
        if (!string.IsNullOrWhiteSpace(q))
            sql += " AND (v.Placa LIKE @q OR v.Modelo LIKE @q)";
        return await _connection.QueryAsync<Veiculo>(sql, new { q = $"%{q}%" });
    }

    public async Task<IEnumerable<Veiculo>> GetByTransportadoraIdAsync(int transportadoraId)
    {
        const string sql = @"SELECT v.Id, tv.Placa, v.Modelo, v.Marca, v.Ano, v.Descricao,
                                    tv.TransportadoraId, tv.Ativo, v.DataCriacao, v.DataAtualizacao,
                                    tv.Id AS VinculoId, COALESCE(tv.VeiculoCadastroId = tv.VeiculoId, 0) AS VinculoPrincipal
                             FROM transportadoraveiculos tv
                             INNER JOIN Veiculos v ON v.Id = tv.VeiculoId
                             WHERE tv.TransportadoraId = @TransportadoraId AND tv.Ativo = 1 AND v.Ativo = 1
                             ORDER BY tv.Placa";
        return await _connection.QueryAsync<Veiculo>(sql, new { TransportadoraId = transportadoraId });
    }

    public async Task<Veiculo?> GetByIdAsync(int id, IDbTransaction? transaction = null)
    {
        const string sql = @"SELECT Id, Placa, Modelo, Marca, Ano, Descricao, TransportadoraId,
                                    Ativo, DataCriacao, DataAtualizacao
                             FROM Veiculos
                             WHERE Id = @Id";
        return await _connection.QueryFirstOrDefaultAsync<Veiculo>(
            sql + (transaction != null ? " FOR UPDATE" : ""), new { Id = id }, transaction);
    }

    public async Task<bool> PlacaExistsAsync(string placa, int? excludeId = null, IDbTransaction? transaction = null)
        => await _connection.ExecuteScalarAsync<bool>(@"
            SELECT EXISTS(SELECT 1 FROM transportadoraveiculos
                WHERE PlacaNormalizada = REGEXP_REPLACE(UPPER(@Placa), '[^A-Z0-9]', '')
                  AND (@ExcludeId IS NULL OR VeiculoCadastroId IS NULL OR VeiculoCadastroId <> @ExcludeId))",
            new { Placa = placa, ExcludeId = excludeId }, transaction);

    public async Task InserirVinculoAsync(int veiculoId, int? veiculoCadastroId, int transportadoraId, string placa, bool ativo, IDbTransaction transaction)
        => await _connection.ExecuteAsync(@"
            INSERT INTO transportadoraveiculos (VeiculoId, VeiculoCadastroId, TransportadoraId, Placa, Ativo)
            VALUES (@VeiculoId, @VeiculoCadastroId, @TransportadoraId, @Placa, @Ativo)",
            new { VeiculoId = veiculoId, VeiculoCadastroId = veiculoCadastroId, TransportadoraId = transportadoraId, Placa = placa, Ativo = ativo }, transaction);

    public async Task<bool> AtualizarVinculoCadastroAsync(int id, string placa, bool ativo, IDbTransaction transaction)
        => await _connection.ExecuteAsync(@"
            UPDATE transportadoraveiculos SET Placa = @Placa, Ativo = @Ativo
            WHERE VeiculoCadastroId = @Id", new { Id = id, Placa = placa, Ativo = ativo }, transaction) > 0;

    public async Task<bool> PossuiOutrosVinculosAtivosAsync(int id, IDbTransaction? transaction = null)
        => await _connection.ExecuteScalarAsync<bool>(@"
            SELECT EXISTS(SELECT 1 FROM transportadoraveiculos
                WHERE VeiculoId = @Id AND Ativo = 1
                  AND (VeiculoCadastroId IS NULL OR VeiculoCadastroId <> @Id))", new { Id = id }, transaction);

    public async Task<bool> PossuiVinculosAtivosAsync(string placa, IDbTransaction? transaction = null)
        => await _connection.ExecuteScalarAsync<bool>(@"
            SELECT EXISTS(SELECT 1 FROM NotaCompra
                WHERE Ativo = 1 AND UPPER(COALESCE(Status, '')) <> 'CANCELADO'
                  AND REGEXP_REPLACE(UPPER(PlacaVeiculo), '[^A-Z0-9]', '') = REGEXP_REPLACE(UPPER(@Placa), '[^A-Z0-9]', ''))
                OR EXISTS(SELECT 1 FROM NotaVenda
                WHERE Ativo = 1 AND UPPER(COALESCE(Status, '')) <> 'CANCELADO'
                  AND REGEXP_REPLACE(UPPER(PlacaVeiculo), '[^A-Z0-9]', '') = REGEXP_REPLACE(UPPER(@Placa), '[^A-Z0-9]', ''))",
            new { Placa = placa }, transaction);

    public async Task<VinculoVeiculo?> GetVinculoAsync(int id, int transportadoraId, IDbTransaction transaction)
        => await _connection.QueryFirstOrDefaultAsync<VinculoVeiculo>(@"
            SELECT Id, Placa, VeiculoId, VeiculoCadastroId
            FROM transportadoraveiculos
            WHERE Id = @Id AND TransportadoraId = @TransportadoraId AND Ativo = 1 FOR UPDATE",
            new { Id = id, TransportadoraId = transportadoraId }, transaction);

    public async Task InativarVinculoAsync(int id, IDbTransaction transaction)
        => await _connection.ExecuteAsync("UPDATE transportadoraveiculos SET Ativo = 0 WHERE Id = @Id", new { Id = id }, transaction);

    public async Task<int> InsertAsync(Veiculo veiculo, IDbTransaction? transaction = null)
    {
        const string sql = @"
            INSERT INTO Veiculos (Placa, Modelo, Marca, Ano, Descricao, TransportadoraId, Ativo, DataCriacao, DataAtualizacao)
            VALUES (@Placa, @Modelo, @Marca, @Ano, @Descricao, @TransportadoraId, @Ativo, NOW(), NOW());
            SELECT LAST_INSERT_ID();";
        return await _connection.ExecuteScalarAsync<int>(sql, veiculo, transaction);
    }

    public class VinculoVeiculo
    {
        public int Id { get; set; }
        public string Placa { get; set; } = string.Empty;
        public int VeiculoId { get; set; }
        public int? VeiculoCadastroId { get; set; }
    }

    public async Task<bool> UpdateAsync(Veiculo veiculo, IDbTransaction? transaction = null)
    {
        const string sql = @"
            UPDATE Veiculos 
            SET Placa = @Placa, Modelo = @Modelo, Marca = @Marca, Ano = @Ano,
                Descricao = @Descricao, TransportadoraId = @TransportadoraId, Ativo = @Ativo, DataAtualizacao = NOW()
            WHERE Id = @Id";
        var rows = await _connection.ExecuteAsync(sql, veiculo, transaction);
        return rows > 0;
    }

    public async Task<bool> DeleteAsync(int id, IDbTransaction? transaction = null)
    {
        const string sql = "UPDATE Veiculos SET Ativo = 0, DataAtualizacao = NOW() WHERE Id = @Id";
        var rows = await _connection.ExecuteAsync(sql, new { Id = id }, transaction);
        return rows > 0;
    }
}

