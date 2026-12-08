#nullable enable
using System.Data;
using Dapper;
using ERP_Cross.API.Entities;

namespace ERP_Cross.API.Repositories;

public class ContaPagarRepository
{
    private readonly IDbConnection _db;
    public ContaPagarRepository(IDbConnection db) { _db = db; }

    private const string SelectColumns =
        "cp.Id, cp.NotaCompraId, cp.FornecedorId, cp.Modelo, cp.Serie, cp.NumeroNota, cp.NumParcela, cp.ValorParcela AS ValorTotal, " +
        "cp.DataEmissao, cp.DataVencimento, cp.DataPagamento, cp.ValorPago, cp.Juros, cp.Multa, cp.Desconto, " +
        "cp.Status, cp.Ativo, cp.FormaPagamentoId, cp.Observacao, cp.CriadoEm, cp.AtualizadoEm, " +
        "f.Nome AS NomeFornecedor, fp.NomeFormaPagamento, " +
        "(SELECT COUNT(*) FROM ContaPagarParcela p WHERE p.ContaPagarId = cp.Id AND p.Pago = 1) AS ParcelasPagas, " +
        "(SELECT p.Id FROM ContaPagarParcela p WHERE p.ContaPagarId = cp.Id AND p.Pago = 0 AND p.Cancelada = 0 ORDER BY p.NumParcela LIMIT 1) AS ProximaParcelaId, " +
        "(SELECT p.ValorParcela FROM ContaPagarParcela p WHERE p.ContaPagarId = cp.Id AND p.Pago = 0 AND p.Cancelada = 0 ORDER BY p.NumParcela LIMIT 1) AS ValorProximaParcela, " +
        "(SELECT p.DataVencimento FROM ContaPagarParcela p WHERE p.ContaPagarId = cp.Id AND p.Pago = 0 AND p.Cancelada = 0 ORDER BY p.NumParcela LIMIT 1) AS ProximoVencimento";

    private const string FromJoin = @"
        FROM ContaPagar cp
        LEFT JOIN Fornecedores f ON cp.FornecedorId = f.Id
        LEFT JOIN FormasPagamento fp ON cp.FormaPagamentoId = fp.Id";

    public async Task<IEnumerable<ContaPagar>> GetAllAsync()
        => await _db.QueryAsync<ContaPagar>($"SELECT {SelectColumns} {FromJoin}");

    public async Task<ContaPagar?> GetByIdAsync(long id, IDbTransaction? transaction = null)
        => await _db.QueryFirstOrDefaultAsync<ContaPagar>($"SELECT {SelectColumns} {FromJoin} WHERE cp.Id = @Id" + (transaction != null ? " FOR UPDATE" : ""), new { Id = id }, transaction);

    public async Task<ContaPagar?> GetByNotaCompraIdAsync(long notaCompraId, IDbTransaction? transaction = null)
        => await _db.QueryFirstOrDefaultAsync<ContaPagar>($"SELECT {SelectColumns} {FromJoin} WHERE cp.NotaCompraId = @NotaCompraId" + (transaction != null ? " FOR UPDATE" : ""), new { NotaCompraId = notaCompraId }, transaction);

    public async Task<bool> CancelarDaNotaSemPagamentosAsync(long notaCompraId, IDbTransaction transaction)
    {
        var contas = (await _db.QueryAsync<long>(
            "SELECT Id FROM ContaPagar WHERE NotaCompraId=@NotaCompraId FOR UPDATE",
            new { NotaCompraId = notaCompraId }, transaction)).ToList();
        foreach (var contaId in contas)
        {
            var parcelas = (await _db.QueryAsync<ContaPagarParcela>(
                "SELECT Id, Pago FROM ContaPagarParcela WHERE ContaPagarId=@ContaId FOR UPDATE",
                new { ContaId = contaId }, transaction)).ToList();
            if (parcelas.Any(p => p.Pago)) return false;
        }
        foreach (var contaId in contas)
        {
            await _db.ExecuteAsync(
                @"UPDATE ContaPagarParcela SET Cancelada=1, DataCancelamento=NOW()
                  WHERE ContaPagarId=@ContaId AND Pago=0 AND Cancelada=0", new { ContaId = contaId }, transaction);
            await _db.ExecuteAsync(
                "UPDATE ContaPagar SET Status='CANCELADO', AtualizadoEm=NOW() WHERE Id=@ContaId AND Status<>'CANCELADO'",
                new { ContaId = contaId }, transaction);
        }
        return true;
    }

    public async Task<bool> CancelarSemPagamentosAsync(long id)
    {
        var abriuConexao = _db.State == ConnectionState.Closed;
        if (abriuConexao) _db.Open();

        using var transaction = _db.BeginTransaction();
        try
        {
            var status = await _db.QueryFirstOrDefaultAsync<string>(
                "SELECT Status FROM ContaPagar WHERE Id=@Id FOR UPDATE", new { Id = id }, transaction);
            if (status != "ABERTO")
            {
                transaction.Rollback();
                return false;
            }

            var parcelas = (await _db.QueryAsync<long>(
                "SELECT Id FROM ContaPagarParcela WHERE ContaPagarId=@Id FOR UPDATE", new { Id = id }, transaction)).ToList();
            if (parcelas.Count == 0)
            {
                transaction.Rollback();
                return false;
            }

            var pagas = await _db.ExecuteScalarAsync<int>(
                "SELECT COUNT(*) FROM ContaPagarParcela WHERE ContaPagarId=@Id AND Pago=1", new { Id = id }, transaction);
            if (pagas > 0)
            {
                transaction.Rollback();
                return false;
            }

            await _db.ExecuteAsync(
                @"UPDATE ContaPagarParcela SET Cancelada=1, DataCancelamento=NOW()
                  WHERE ContaPagarId=@Id AND Pago=0 AND Cancelada=0", new { Id = id }, transaction);
            var atualizada = await _db.ExecuteAsync(
                "UPDATE ContaPagar SET Status='CANCELADO', AtualizadoEm=NOW() WHERE Id=@Id AND Status='ABERTO'",
                new { Id = id }, transaction);
            if (atualizada == 0)
            {
                transaction.Rollback();
                return false;
            }

            transaction.Commit();
            return true;
        }
        catch
        {
            transaction.Rollback();
            throw;
        }
        finally
        {
            if (abriuConexao) _db.Close();
        }
    }

    public async Task<long> InsertAsync(ContaPagar c, IDbTransaction? transaction = null)
        => await _db.ExecuteScalarAsync<long>(
            @"INSERT INTO ContaPagar (NotaCompraId, FornecedorId, Modelo, Serie, NumeroNota, NumParcela, ValorParcela,
              DataEmissao, DataVencimento, DataPagamento, ValorPago, Juros, Multa, Desconto,
              Status, Ativo, FormaPagamentoId, Observacao, CriadoEm)
              VALUES (@NotaCompraId, @FornecedorId, @Modelo, @Serie, @NumeroNota, @NumParcela, @ValorTotal,
              @DataEmissao, @DataVencimento, @DataPagamento, @ValorPago, @Juros, @Multa, @Desconto,
              @Status, @Ativo, @FormaPagamentoId, @Observacao, NOW());
              SELECT LAST_INSERT_ID();", c, transaction);

    public async Task<bool> UpdateAsync(ContaPagar c, IDbTransaction? transaction = null)
        => await _db.ExecuteAsync(
            @"UPDATE ContaPagar SET NotaCompraId=@NotaCompraId, FornecedorId=@FornecedorId, Modelo=@Modelo,
              Serie=@Serie, NumeroNota=@NumeroNota, NumParcela=@NumParcela, ValorParcela=@ValorTotal,
              DataEmissao=@DataEmissao, DataVencimento=@DataVencimento, DataPagamento=@DataPagamento,
              ValorPago=@ValorPago, Juros=@Juros, Multa=@Multa, Desconto=@Desconto,
              Status=@Status, Ativo=@Ativo, FormaPagamentoId=@FormaPagamentoId, Observacao=@Observacao, AtualizadoEm=NOW()
              WHERE Id=@Id", c, transaction) > 0;

    public async Task<bool> DeleteAsync(long id)
        => await _db.ExecuteAsync("UPDATE ContaPagar SET Ativo = 0, AtualizadoEm = NOW() WHERE Id = @Id", new { Id = id }) > 0;
}

