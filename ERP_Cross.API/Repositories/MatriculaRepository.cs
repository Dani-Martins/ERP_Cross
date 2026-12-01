#nullable enable
using System.Data;
using Dapper;
using ERP_Cross.API.Entities;

namespace ERP_Cross.API.Repositories;

public class MatriculaRepository(IDbConnection connection)
{
    private const string SelectSql = @"
        SELECT m.Id, m.NotaVendaId, m.PlanoId, m.NomePlano, m.DuracaoMeses, m.Valor,
               m.DataInicio, m.DataFim, m.DataCriacao, n.ClienteId, c.Nome AS NomeCliente,
               n.NumeroNota, n.Modelo, n.Serie, n.Status AS StatusNota, n.Ativo AS NotaAtiva
        FROM matriculas m
        INNER JOIN notavenda n ON n.Id = m.NotaVendaId
        INNER JOIN clientes c ON c.Id = n.ClienteId";

    public async Task<IEnumerable<Matricula>> GetAllAsync()
        => await connection.QueryAsync<Matricula>(SelectSql + " ORDER BY m.Id DESC");

    public async Task<Matricula?> GetByIdAsync(int id)
        => await connection.QueryFirstOrDefaultAsync<Matricula>(SelectSql + " WHERE m.Id = @Id", new { Id = id });

    public async Task InsertAsync(Matricula matricula, IDbTransaction transaction)
        => await connection.ExecuteAsync(@"
            INSERT INTO matriculas (NotaVendaId, PlanoId, NomePlano, DuracaoMeses, Valor, DataInicio, DataFim)
            VALUES (@NotaVendaId, @PlanoId, @NomePlano, @DuracaoMeses, @Valor, @DataInicio, @DataFim)",
            matricula, transaction);
}
