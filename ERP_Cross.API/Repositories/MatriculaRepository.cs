#nullable enable
using System.Data;
using Dapper;
using ERP_Cross.API.Entities;

namespace ERP_Cross.API.Repositories;

public class MatriculaRepository(IDbConnection connection)
{
    private const string SelectSql = @"
        SELECT m.Id, m.NotaVendaId, m.PlanoId, m.NomePlano, m.DuracaoMeses, m.Valor,
               m.DataInicio, m.DataFim, m.DataCriacao, COALESCE(m.ClienteId, n.ClienteId) AS ClienteId, c.Nome AS NomeCliente,
               n.NumeroNota, n.Modelo, n.Serie, n.Status AS StatusNota, n.Ativo AS NotaAtiva
        FROM matriculas m
        LEFT JOIN notavenda n ON n.Id = m.NotaVendaId
        INNER JOIN clientes c ON c.Id = COALESCE(m.ClienteId, n.ClienteId)";

    public async Task<IEnumerable<Matricula>> GetAllAsync()
        => await connection.QueryAsync<Matricula>(SelectSql + " ORDER BY m.Id ASC");

    public async Task<Matricula?> GetByIdAsync(int id, IDbTransaction? transaction = null)
        => await connection.QueryFirstOrDefaultAsync<Matricula>(SelectSql + " WHERE m.Id = @Id", new { Id = id }, transaction);

    public async Task<bool> BloquearClienteAsync(int clienteId, IDbTransaction transaction)
        => await connection.QueryFirstOrDefaultAsync<int?>(
            "SELECT Id FROM Clientes WHERE Id = @ClienteId FOR UPDATE", new { ClienteId = clienteId }, transaction) != null;

    public async Task<Matricula?> GetByNotaVendaIdAsync(long notaVendaId, IDbTransaction transaction)
        => await connection.QueryFirstOrDefaultAsync<Matricula>(
            "SELECT Id, PlanoId, DataInicio, DataFim FROM matriculas WHERE NotaVendaId = @NotaVendaId FOR UPDATE",
            new { NotaVendaId = notaVendaId }, transaction);

    public async Task<bool> PossuiSobreposicaoAsync(int clienteId, int planoId, DateTime inicio, DateTime fim, int? excludeId, IDbTransaction transaction)
        => await connection.QueryFirstOrDefaultAsync<int?>(@"
            SELECT m.Id FROM matriculas m
            LEFT JOIN notavenda n ON n.Id = m.NotaVendaId
            WHERE COALESCE(m.ClienteId, n.ClienteId) = @ClienteId
              AND m.PlanoId = @PlanoId
              AND m.DataInicio <= @Fim AND m.DataFim >= @Inicio
              AND (@ExcludeId IS NULL OR m.Id <> @ExcludeId)
              AND (m.NotaVendaId IS NULL OR (n.Ativo = 1 AND UPPER(COALESCE(n.Status, '')) <> 'CANCELADO'))
            LIMIT 1 FOR UPDATE",
            new { ClienteId = clienteId, PlanoId = planoId, Inicio = inicio.Date, Fim = fim.Date, ExcludeId = excludeId }, transaction) != null;

    public async Task InsertAsync(Matricula matricula, IDbTransaction transaction)
        => await connection.ExecuteAsync(@"
            INSERT INTO matriculas (NotaVendaId, PlanoId, NomePlano, DuracaoMeses, Valor, DataInicio, DataFim)
            VALUES (@NotaVendaId, @PlanoId, @NomePlano, @DuracaoMeses, @Valor, @DataInicio, @DataFim)",
            matricula, transaction);

    public async Task<int> InsertManualAsync(Matricula matricula, IDbTransaction transaction)
        => await connection.ExecuteScalarAsync<int>(@"
            INSERT INTO matriculas (ClienteId, PlanoId, NomePlano, DuracaoMeses, Valor, DataInicio, DataFim)
            VALUES (@ClienteId, @PlanoId, @NomePlano, @DuracaoMeses, @Valor, @DataInicio, @DataFim);
            SELECT LAST_INSERT_ID();", matricula, transaction);
}
