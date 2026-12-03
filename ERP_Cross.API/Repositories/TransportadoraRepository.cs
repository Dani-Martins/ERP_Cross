#nullable enable
using System.Data;
using Dapper;
using ERP_Cross.API.Entities;

namespace ERP_Cross.API.Repositories;

public class TransportadoraRepository
{
    private readonly IDbConnection _connection;
    public TransportadoraRepository(IDbConnection connection) { _connection = connection; }

    private const string SelectColumns = @"
        t.Id, t.Nome, t.NomeFantasia, t.CpfCnpj, t.RgIe, t.Contato2, t.Celular, t.Email,
        t.Cep, t.Endereco, t.Numero, t.Complemento, t.Bairro, t.IdCidade,
        t.TipoPessoa, t.IdCondicaoPagamento, t.Ativo, t.DataCriacao, t.DataAtualizacao,
        ci.NomeCidade, cp.NomeCondicao AS NomeCondicaoPagamento";

    private const string FromJoin = @"
        FROM Transportadoras t
        LEFT JOIN Cidades ci ON t.IdCidade = ci.Id
        LEFT JOIN CondicoesPagamento cp ON t.IdCondicaoPagamento = cp.Id";

    public async Task<IEnumerable<Transportadora>> GetAllAsync(string? q = null)
    {
        var sql = $"SELECT {SelectColumns} {FromJoin}";
        if (!string.IsNullOrWhiteSpace(q))
            sql += " WHERE t.Nome LIKE @q OR t.NomeFantasia LIKE @q";
        return await _connection.QueryAsync<Transportadora>(sql, new { q = $"%{q}%" });
    }

    public async Task<Transportadora?> GetByIdAsync(int id)
        => await _connection.QueryFirstOrDefaultAsync<Transportadora>($"SELECT {SelectColumns} {FromJoin} WHERE t.Id = @Id", new { Id = id });

    public async Task<bool> CpfCnpjExistsAsync(string cpfCnpj, int? excludeId = null)
        => await _connection.ExecuteScalarAsync<bool>(@"
            SELECT EXISTS(SELECT 1 FROM Transportadoras
                WHERE REGEXP_REPLACE(CpfCnpj, '[^0-9]', '') = REGEXP_REPLACE(@CpfCnpj, '[^0-9]', '')
                  AND (@ExcludeId IS NULL OR Id <> @ExcludeId))",
            new { CpfCnpj = cpfCnpj, ExcludeId = excludeId });

    public async Task<bool> PossuiVinculosAtivosAsync(int id)
        => await _connection.ExecuteScalarAsync<bool>(@"
            SELECT EXISTS(SELECT 1 FROM transportadoraveiculos WHERE TransportadoraId = @Id AND Ativo = 1)
                OR EXISTS(SELECT 1 FROM Fornecedores WHERE IdTransportadora = @Id AND Ativo = 1)
                OR EXISTS(SELECT 1 FROM NotaCompra WHERE TransportadoraId = @Id AND Ativo = 1 AND UPPER(COALESCE(Status, '')) <> 'CANCELADO')
                OR EXISTS(SELECT 1 FROM NotaVenda WHERE TransportadoraId = @Id AND Ativo = 1 AND UPPER(COALESCE(Status, '')) <> 'CANCELADO')",
            new { Id = id });

    public async Task<int> InsertAsync(Transportadora t, IDbTransaction? transaction = null)
    {
        const string sql = @"
            INSERT INTO Transportadoras (Nome, NomeFantasia, CpfCnpj, RgIe, Contato2, Celular, Email,
                Cep, Endereco, Numero, Complemento, Bairro, IdCidade,
                TipoPessoa, IdCondicaoPagamento, Ativo, DataCriacao, DataAtualizacao)
            VALUES (@Nome, @NomeFantasia, @CpfCnpj, @RgIe, @Contato2, @Celular, @Email,
                @Cep, @Endereco, @Numero, @Complemento, @Bairro, @IdCidade,
                @TipoPessoa, @IdCondicaoPagamento, @Ativo, NOW(), NOW());
            SELECT LAST_INSERT_ID();";
        return await _connection.ExecuteScalarAsync<int>(sql, t, transaction);
    }

    public async Task<bool> UpdateAsync(Transportadora t, IDbTransaction? transaction = null)
    {
        const string sql = @"
            UPDATE Transportadoras SET
                Nome=@Nome, NomeFantasia=@NomeFantasia, CpfCnpj=@CpfCnpj, RgIe=@RgIe,
                Contato2=@Contato2, Celular=@Celular, Email=@Email,
                Cep=@Cep, Endereco=@Endereco, Numero=@Numero, Complemento=@Complemento, Bairro=@Bairro, IdCidade=@IdCidade,
                TipoPessoa=@TipoPessoa, IdCondicaoPagamento=@IdCondicaoPagamento,
                Ativo=@Ativo, DataAtualizacao=NOW()
            WHERE Id = @Id";
        return await _connection.ExecuteAsync(sql, t, transaction) > 0;
    }

    public async Task<bool> DeleteAsync(int id)
        => await _connection.ExecuteAsync("UPDATE Transportadoras SET Ativo = 0, DataAtualizacao = NOW() WHERE Id = @Id", new { Id = id }) > 0;
}

