#nullable enable
using ERP_Cross.API.Entities;
using ERP_Cross.API.Models;
using ERP_Cross.API.Repositories;

namespace ERP_Cross.API.Services;

public class EstadoService
{
    private readonly EstadoRepository _repository;

    public EstadoService(EstadoRepository repository)
    {
        _repository = repository;
    }

    public async Task<IEnumerable<Estado>> GetAllAsync(string? q = null)
    {
        return await _repository.GetAllAsync(q);
    }

    public async Task<Estado?> GetByIdAsync(int id)
    {
        return await _repository.GetByIdAsync(id);
    }

    public async Task<Estado> CreateAsync(CreateEstadoDto dto)
    {
        if (await _repository.NomeExistsAsync(dto.NomeEstado, dto.IdPais))
            throw new InvalidOperationException($"Já existe um estado com o nome '{dto.NomeEstado}' cadastrado para este país.");

        if (await _repository.UfExistsAsync(dto.Uf, dto.IdPais))
            throw new InvalidOperationException($"J\u00e1 existe um estado com a UF '{dto.Uf}' cadastrado para este pa\u00eds.");

        var estado = new Estado
        {
            NomeEstado = dto.NomeEstado,
            Uf = dto.Uf,
            IdPais = dto.IdPais,
            Ativo = dto.Ativo
        };

        estado.Id = await _repository.InsertAsync(estado);
        return estado;
    }

    public async Task<bool> UpdateAsync(int id, UpdateEstadoDto dto)
    {
        var estado = await _repository.GetByIdAsync(id);
        if (estado == null) return false;

        if (!dto.Ativo)
            await ValidarExclusaoAsync(id);

        if (await _repository.NomeExistsAsync(dto.NomeEstado, dto.IdPais, excludeId: id))
            throw new InvalidOperationException($"Já existe um estado com o nome '{dto.NomeEstado}' cadastrado para este país.");

        if (await _repository.UfExistsAsync(dto.Uf, dto.IdPais, excludeId: id))
            throw new InvalidOperationException($"J\u00e1 existe um estado com a UF '{dto.Uf}' cadastrado para este pa\u00eds.");

        estado.NomeEstado = dto.NomeEstado;
        estado.Uf = dto.Uf;
        estado.IdPais = dto.IdPais;
        estado.Ativo = dto.Ativo;

        return await _repository.UpdateAsync(estado);
    }

    public async Task<bool> DeleteAsync(int id)
    {
        await ValidarExclusaoAsync(id);
        return await _repository.DeleteAsync(id);
    }

    private async Task ValidarExclusaoAsync(int id)
    {
        if (await _repository.PossuiVinculosAtivosAsync(id))
            throw new InvalidOperationException("Não é possível excluir ou inativar este estado: existem cidades ativas vinculadas. Exclua ou desvincule essas cidades primeiro.");
    }
}

