#nullable enable
using ERP_Cross.API.Entities;
using ERP_Cross.API.Models;
using ERP_Cross.API.Repositories;

namespace ERP_Cross.API.Services;

public class PaisService
{
    private readonly PaisRepository _repository;

    public PaisService(PaisRepository repository)
    {
        _repository = repository;
    }

    public async Task<IEnumerable<Pais>> GetAllAsync(string? q = null)
    {
        return await _repository.GetAllAsync(q);
    }

    public async Task<Pais?> GetByIdAsync(int id)
    {
        return await _repository.GetByIdAsync(id);
    }

    public async Task<Pais> CreateAsync(CreatePaisDto dto)
    {
        var nome = dto.NomePais.Trim();
        var sigla = dto.Sigla.Trim();
        if (await _repository.NomeExistsAsync(nome))
            throw new InvalidOperationException($"Já existe um país cadastrado com o nome '{nome}'.");

        if (await _repository.SiglaExistsAsync(sigla))
            throw new InvalidOperationException($"Já existe um país cadastrado com a sigla '{sigla}'.");

        var pais = new Pais
        {
            NomePais = nome,
            Sigla = sigla,
            Ddi = dto.Ddi,
            Ativo = dto.Ativo
        };

        pais.Id = await _repository.InsertAsync(pais);
        return pais;
    }

    public async Task<bool> UpdateAsync(int id, UpdatePaisDto dto)
    {
        var nome = dto.NomePais.Trim();
        var sigla = dto.Sigla.Trim();
        var pais = await _repository.GetByIdAsync(id);
        if (pais == null) return false;

        if (!dto.Ativo)
            await ValidarExclusaoAsync(id);

        if (await _repository.NomeExistsAsync(nome, excludeId: id))
            throw new InvalidOperationException($"Já existe um país cadastrado com o nome '{nome}'.");

        if (await _repository.SiglaExistsAsync(sigla, excludeId: id))
            throw new InvalidOperationException($"Já existe um país cadastrado com a sigla '{sigla}'.");

        pais.NomePais = nome;
        pais.Sigla = sigla;
        pais.Ddi = dto.Ddi;
        pais.Ativo = dto.Ativo;

        return await _repository.UpdateAsync(pais);
    }

    public async Task<bool> DeleteAsync(int id)
    {
        await ValidarExclusaoAsync(id);
        return await _repository.DeleteAsync(id);
    }

    private async Task ValidarExclusaoAsync(int id)
    {
        if (await _repository.PossuiVinculosAtivosAsync(id))
            throw new InvalidOperationException("Não é possível excluir ou inativar este país: existem estados ativos vinculados. Exclua ou desvincule esses estados primeiro.");
    }
}

