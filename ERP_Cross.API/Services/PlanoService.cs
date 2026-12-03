#nullable enable
using ERP_Cross.API.Entities;
using ERP_Cross.API.Errors;
using ERP_Cross.API.Models;
using ERP_Cross.API.Repositories;
using System.Data;

namespace ERP_Cross.API.Services;

public class PlanoService
{
    private readonly PlanoRepository _repository;
    private readonly IDbConnection _db;
    public PlanoService(PlanoRepository repository, IDbConnection db) { _repository = repository; _db = db; }

    public async Task<IEnumerable<Plano>> GetAllAsync(string? q = null) => await _repository.GetAllAsync(q);
    public async Task<Plano?> GetByIdAsync(int id) => await _repository.GetByIdAsync(id);
    public async Task<long> GetProximoIdAsync()
        => await _repository.GetProximoIdAsync()
            ?? throw new InvalidOperationException("Não foi possível consultar o próximo código de plano.");

    public async Task<Plano> CreateAsync(CreatePlanoDto dto)
    {
        var nome = dto.NomePlano.Trim();
        if (await _repository.NomeDuracaoExistsAsync(nome, dto.DuracaoMeses))
            throw new ConflitoCadastroException("Já existe um plano com este nome e duração.");
        var plano = new Plano
        {
            NomePlano = nome, DuracaoMeses = dto.DuracaoMeses,
            Valor = dto.Valor, Ativo = dto.Ativo
        };
        plano.Id = await _repository.InsertAsync(plano);
        return await _repository.GetByIdAsync(plano.Id)
            ?? throw new InvalidOperationException("Não foi possível consultar o plano criado.");
    }

    public async Task<bool> UpdateAsync(int id, UpdatePlanoDto dto)
    {
        var abriuConexao = _db.State == ConnectionState.Closed;
        if (abriuConexao) _db.Open();
        try
        {
            using var transaction = _db.BeginTransaction();
            var plano = await _repository.GetByIdAsync(id, transaction);
            if (plano == null) return false;
            if (!dto.Ativo && await _repository.PossuiMatriculasAtivasAsync(id, transaction))
                throw new InvalidOperationException("Não é possível inativar um plano vinculado a uma nota de venda ativa.");
            var nome = dto.NomePlano.Trim();
            if (await _repository.NomeDuracaoExistsAsync(nome, dto.DuracaoMeses, id, transaction))
                throw new ConflitoCadastroException("Já existe um plano com este nome e duração.");
            plano.NomePlano = nome;
            plano.DuracaoMeses = dto.DuracaoMeses;
            plano.Valor = dto.Valor;
            plano.Ativo = dto.Ativo;
            var atualizado = await _repository.UpdateAsync(plano, transaction);
            transaction.Commit();
            return atualizado;
        }
        finally { if (abriuConexao) _db.Close(); }
    }

    public async Task<bool> DeleteAsync(int id)
    {
        var abriuConexao = _db.State == ConnectionState.Closed;
        if (abriuConexao) _db.Open();
        try
        {
            using var transaction = _db.BeginTransaction();
            var plano = await _repository.GetByIdAsync(id, transaction);
            if (plano == null) return false;
            if (await _repository.PossuiMatriculasAtivasAsync(id, transaction))
                throw new InvalidOperationException("Não é possível inativar um plano vinculado a uma nota de venda ativa.");
            var excluido = await _repository.DeleteAsync(id, transaction);
            transaction.Commit();
            return excluido;
        }
        finally { if (abriuConexao) _db.Close(); }
    }
}
