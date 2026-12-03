#nullable enable
using ERP_Cross.API.Entities;
using ERP_Cross.API.Models;
using ERP_Cross.API.Repositories;

namespace ERP_Cross.API.Services;

public class MarcaService
{
    private readonly MarcaRepository _repository;

    public MarcaService(MarcaRepository repository)
    {
        _repository = repository;
    }

    public async Task<IEnumerable<Marca>> GetAllAsync(string? q = null) => await _repository.GetAllAsync(q);
    public async Task<Marca?> GetByIdAsync(int id) => await _repository.GetByIdAsync(id);

    public async Task<Marca> CreateAsync(CreateMarcaDto dto)
    {
        var nome = dto.NomeMarca.Trim();
        if (await _repository.NomeExistsAsync(nome))
            throw new InvalidOperationException("Já existe uma marca com este nome.");
        var marca = new Marca
        {
            NomeMarca = nome,
            Descricao = dto.Descricao,
            Ativo = dto.Ativo
        };
        marca.Id = await _repository.InsertAsync(marca);
        return marca;
    }

    public async Task<bool> UpdateAsync(int id, UpdateMarcaDto dto)
    {
        var marca = await _repository.GetByIdAsync(id);
        if (marca == null) return false;

        if (!dto.Ativo)
            await ValidarExclusaoAsync(id);

        var nome = dto.NomeMarca.Trim();
        if (await _repository.NomeExistsAsync(nome, id))
            throw new InvalidOperationException("Já existe uma marca com este nome.");
        marca.NomeMarca = nome;
        marca.Descricao = dto.Descricao;
        marca.Ativo = dto.Ativo;

        return await _repository.UpdateAsync(marca);
    }

    public async Task<bool> DeleteAsync(int id)
    {
        await ValidarExclusaoAsync(id);
        return await _repository.DeleteAsync(id);
    }

    private async Task ValidarExclusaoAsync(int id)
    {
        if (await _repository.PossuiVinculosAtivosAsync(id))
            throw new InvalidOperationException("Não é possível excluir ou inativar esta marca: existem produtos ativos vinculados. Exclua ou desvincule esses produtos primeiro.");
    }
}

