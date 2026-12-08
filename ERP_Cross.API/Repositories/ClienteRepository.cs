#nullable enable
using System.Data;
using Dapper;
using ERP_Cross.API.Entities;

namespace ERP_Cross.API.Repositories;

public class ClienteRepository
{
    private readonly IDbConnection _connection;
    public ClienteRepository(IDbConnection connection) { _connection = connection; }

    private const string SelectColumns = @"
        c.Id, c.Nome, c.NomeFantasia, c.CpfCnpj, c.RgIe, c.Contato2, c.Celular, c.Email,
        c.Cep, c.Endereco, c.Numero, c.Complemento, c.Bairro, c.IdCidade,
        c.Pf, c.DataNascimento, c.Sexo, c.IdCondicaoPagamento, c.LimiteCredito,
        c.FuncionalKids, c.NomeResponsavel, c.CpfResponsavel, c.ParentescoResponsavel, c.Observacao,
        c.Ativo, c.DataCriacao, c.DataAtualizacao,
        ci.NomeCidade, cp.NomeCondicao AS NomeCondicaoPagamento";

    private const string FromJoin = @"
        FROM Clientes c
        LEFT JOIN Cidades ci ON c.IdCidade = ci.Id
        LEFT JOIN CondicoesPagamento cp ON c.IdCondicaoPagamento = cp.Id";

    public async Task<IEnumerable<Cliente>> GetAllAsync(string? q = null)
    {
        var sql = $"SELECT {SelectColumns} {FromJoin}";
        if (!string.IsNullOrWhiteSpace(q))
            sql += " WHERE c.Nome LIKE @q OR c.NomeFantasia LIKE @q";
        return await _connection.QueryAsync<Cliente>(sql, new { q = $"%{q}%" });
    }

    public async Task<Cliente?> GetByIdAsync(int id)
        => await _connection.QueryFirstOrDefaultAsync<Cliente>($"SELECT {SelectColumns} {FromJoin} WHERE c.Id = @Id", new { Id = id });

    public async Task<int> InsertAsync(Cliente c)
    {
        const string sql = @"
            INSERT INTO Clientes (Nome, NomeFantasia, CpfCnpj, RgIe, Contato2, Celular, Email,
                Cep, Endereco, Numero, Complemento, Bairro, IdCidade,
                Pf, DataNascimento, Sexo, IdCondicaoPagamento, LimiteCredito,
                FuncionalKids, NomeResponsavel, CpfResponsavel, ParentescoResponsavel, Observacao, Ativo, DataCriacao, DataAtualizacao)
            VALUES (@Nome, @NomeFantasia, @CpfCnpj, @RgIe, @Contato2, @Celular, @Email,
                @Cep, @Endereco, @Numero, @Complemento, @Bairro, @IdCidade,
                @Pf, @DataNascimento, @Sexo, @IdCondicaoPagamento, @LimiteCredito,
                @FuncionalKids, @NomeResponsavel, @CpfResponsavel, @ParentescoResponsavel, @Observacao, @Ativo, NOW(), NOW());
            SELECT LAST_INSERT_ID();";
        return await _connection.ExecuteScalarAsync<int>(sql, c);
    }

    public async Task<bool> UpdateAsync(Cliente c)
    {
        const string sql = @"
            UPDATE Clientes SET
                Nome=@Nome, NomeFantasia=@NomeFantasia, CpfCnpj=@CpfCnpj, RgIe=@RgIe,
                Contato2=@Contato2, Celular=@Celular, Email=@Email,
                Cep=@Cep, Endereco=@Endereco, Numero=@Numero, Complemento=@Complemento, Bairro=@Bairro, IdCidade=@IdCidade,
                Pf=@Pf, DataNascimento=@DataNascimento, Sexo=@Sexo,
                IdCondicaoPagamento=@IdCondicaoPagamento, LimiteCredito=@LimiteCredito,
                FuncionalKids=@FuncionalKids,
                NomeResponsavel=@NomeResponsavel, CpfResponsavel=@CpfResponsavel, ParentescoResponsavel=@ParentescoResponsavel,
                Observacao=@Observacao, Ativo=@Ativo, DataAtualizacao=NOW()
            WHERE Id = @Id";
        return await _connection.ExecuteAsync(sql, c) > 0;
    }

    public async Task<bool> PossuiVinculosAtivosAsync(int id)
    {
        const string sql = @"
            SELECT EXISTS(SELECT 1 FROM NotaVenda WHERE ClienteId = @Id AND Ativo = 1)
                OR EXISTS(SELECT 1 FROM NotaVendaProduto WHERE ClienteId = @Id AND Ativo = 1)
                OR EXISTS(SELECT 1 FROM ContaReceber WHERE ClienteId = @Id AND Ativo = 1)
                OR EXISTS(SELECT 1 FROM matriculas WHERE ClienteId = @Id AND NotaVendaId IS NULL)";
        return await _connection.ExecuteScalarAsync<bool>(sql, new { Id = id });
    }

    public async Task<bool> DeleteAsync(int id)
        => await _connection.ExecuteAsync("UPDATE Clientes SET Ativo = 0, DataAtualizacao = NOW() WHERE Id = @Id", new { Id = id }) > 0;

    public async Task<bool> CpfCnpjExistsAsync(string cpfCnpj, int? excludeId = null)
    {
        const string sql = "SELECT COUNT(1) FROM Clientes WHERE REGEXP_REPLACE(CpfCnpj, '[^0-9]', '') = REGEXP_REPLACE(@CpfCnpj, '[^0-9]', '') AND (@ExcludeId IS NULL OR Id != @ExcludeId)";
        var count = await _connection.ExecuteScalarAsync<int>(sql, new { CpfCnpj = cpfCnpj, ExcludeId = excludeId });
        return count > 0;
    }
}

