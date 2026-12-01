#nullable enable
using ERP_Cross.API.Entities;
using ERP_Cross.API.Models;
using ERP_Cross.API.Repositories;

namespace ERP_Cross.API.Services;

public class CidadeService
{
    private readonly CidadeRepository _repository;

    public CidadeService(CidadeRepository repository)
    {
        _repository = repository;
    }

    public async Task<IEnumerable<Cidade>> GetAllAsync(string? q = null)
    {
        return await _repository.GetAllAsync(q);
    }

    public async Task<Cidade?> GetByIdAsync(int id)
    {
        return await _repository.GetByIdAsync(id);
    }

    public async Task<Cidade> CreateAsync(CreateCidadeDto dto)
    {
        if (await _repository.NomeExistsAsync(dto.NomeCidade, dto.IdEstado))
            throw new InvalidOperationException($"Já existe uma cidade '{dto.NomeCidade}' cadastrada para este estado.");

        var cidade = new Cidade
        {
            NomeCidade = dto.NomeCidade,
            Ddd = dto.Ddd,
            IdEstado = dto.IdEstado,
            Ativo = dto.Ativo
        };

        cidade.Id = await _repository.InsertAsync(cidade);
        return cidade;
    }

    public async Task<bool> UpdateAsync(int id, UpdateCidadeDto dto)
    {
        var cidade = await _repository.GetByIdAsync(id);
        if (cidade == null) return false;

        if (!dto.Ativo)
            await ValidarExclusaoAsync(id);

        if (await _repository.NomeExistsAsync(dto.NomeCidade, dto.IdEstado, excludeId: id))
            throw new InvalidOperationException($"Já existe uma cidade '{dto.NomeCidade}' cadastrada para este estado.");

        cidade.NomeCidade = dto.NomeCidade;
        cidade.Ddd = dto.Ddd;
        cidade.IdEstado = dto.IdEstado;
        cidade.Ativo = dto.Ativo;

        return await _repository.UpdateAsync(cidade);
    }

    public async Task<bool> DeleteAsync(int id)
    {
        await ValidarExclusaoAsync(id);
        return await _repository.DeleteAsync(id);
    }

    private async Task ValidarExclusaoAsync(int id)
    {
        if (await _repository.PossuiVinculosAtivosAsync(id))
            throw new InvalidOperationException("Não é possível excluir ou inativar esta cidade: existem clientes, fornecedores, funcionários ou transportadoras ativos vinculados. Exclua ou desvincule esses cadastros primeiro.");
    }
}

