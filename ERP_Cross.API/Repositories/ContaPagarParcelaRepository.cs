#nullable enable
using System.Data;
using Dapper;
using ERP_Cross.API.Entities;

namespace ERP_Cross.API.Repositories;

public class ContaPagarParcelaRepository
{
    private readonly IDbConnection _db;
    public ContaPagarParcelaRepository(IDbConnection db) { _db = db; }

    private const string SelectColumns =
        "Id, ContaPagarId, NumParcela, DataVencimento, ValorParcela, ValorNoPrazo, Pago, DataPagamento, ValorPago, Cancelada, DataCancelamento";

    public async Task<IEnumerable<ContaPagarParcela>> GetByContaAsync(long contaId, IDbTransaction? transaction = null)
        => await _db.QueryAsync<ContaPagarParcela>(
            $"SELECT {SelectColumns} FROM ContaPagarParcela WHERE ContaPagarId = @ContaId ORDER BY NumParcela" + (transaction != null ? " FOR UPDATE" : ""),
            new { ContaId = contaId }, transaction);

    public async Task<ContaPagarParcela?> GetByIdAsync(long id)
        => await _db.QueryFirstOrDefaultAsync<ContaPagarParcela>(
            $"SELECT {SelectColumns} FROM ContaPagarParcela WHERE Id = @Id", new { Id = id });

    public async Task InsertAsync(ContaPagarParcela p, IDbTransaction? transaction = null)
        => await _db.ExecuteAsync(
            @"INSERT INTO ContaPagarParcela (ContaPagarId, NumParcela, DataVencimento, ValorParcela, ValorNoPrazo, Pago, DataPagamento, ValorPago)
              VALUES (@ContaPagarId, @NumParcela, @DataVencimento, @ValorParcela, @ValorNoPrazo, @Pago, @DataPagamento, @ValorPago)", p, transaction);

    public async Task<bool> UpdateValorNoPrazoAsync(long id, decimal valorNoPrazo, IDbTransaction transaction)
        => await _db.ExecuteAsync(
            @"UPDATE ContaPagarParcela SET ValorNoPrazo=@ValorNoPrazo
              WHERE Id=@Id AND Pago=0 AND Cancelada=0",
            new { Id = id, ValorNoPrazo = valorNoPrazo }, transaction) > 0;

    public async Task<bool> MarcarPagaAsync(long id, DateTime dataPagamento, decimal valorPago, IDbTransaction? transaction = null)
        => await _db.ExecuteAsync(
            @"UPDATE ContaPagarParcela SET Pago = 1, DataPagamento = @DataPagamento, ValorPago = @ValorPago
                            WHERE Id = @Id AND Pago = 0 AND Cancelada = 0", new { Id = id, DataPagamento = dataPagamento, ValorPago = valorPago }, transaction) > 0;

        public async Task<bool> CancelarAsync(long id)
                => await _db.ExecuteAsync(
                        @"UPDATE ContaPagarParcela SET Cancelada = 1, DataCancelamento = NOW()
                            WHERE Id = @Id AND Pago = 0 AND Cancelada = 0", new { Id = id }) > 0;

        public async Task<int> CancelarDaParcelaEmDianteAsync(long contaId, int numeroParcela)
                => await _db.ExecuteAsync(
                        @"UPDATE ContaPagarParcela SET Cancelada = 1, DataCancelamento = NOW()
                            WHERE ContaPagarId = @ContaId AND NumParcela >= @NumeroParcela
                                AND Pago = 0 AND Cancelada = 0",
                        new { ContaId = contaId, NumeroParcela = numeroParcela });

    public async Task<int> CountAbertasAsync(long contaId)
        => await _db.ExecuteScalarAsync<int>(
            "SELECT COUNT(*) FROM ContaPagarParcela WHERE ContaPagarId = @ContaId AND Pago = 0 AND Cancelada = 0", new { ContaId = contaId });

    public async Task DeleteByContaAsync(long contaId, IDbTransaction? transaction = null)
        => await _db.ExecuteAsync("DELETE FROM ContaPagarParcela WHERE ContaPagarId = @ContaId", new { ContaId = contaId }, transaction);

    public async Task DeleteAbertasByContaAsync(long contaId, IDbTransaction transaction)
        => await _db.ExecuteAsync("DELETE FROM ContaPagarParcela WHERE ContaPagarId=@ContaId AND Pago=0 AND Cancelada=0", new { ContaId = contaId }, transaction);
}
