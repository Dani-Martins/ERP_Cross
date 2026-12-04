#nullable enable
using ERP_Cross.API.Entities;
using ERP_Cross.API.Models;
using ERP_Cross.API.Repositories;

namespace ERP_Cross.API.Services;

public class UnidadeMedidaService
{
    private readonly UnidadeMedidaRepository _repository;

    public UnidadeMedidaService(UnidadeMedidaRepository repository)
    {
        _repository = repository;
    }

    public async Task<IEnumerable<UnidadeMedida>> GetAllAsync(string? q = null) => await _repository.GetAllAsync(q);
    public async Task<UnidadeMedida?> GetByIdAsync(int id) => await _repository.GetByIdAsync(id);

    public async Task<UnidadeMedida> CreateAsync(CreateUnidadeMedidaDto dto)
    {
        var nome = dto.NomeUnidade.Trim();
        var sigla = dto.Sigla?.Trim();
        await ValidarDuplicidadeAsync(nome, sigla);
        var unidade = new UnidadeMedida
        {
            NomeUnidade = nome,
            Sigla = sigla,
            Ativo = dto.Ativo
        };
        unidade.Id = await _repository.InsertAsync(unidade);
        return unidade;
    }

    public async Task<bool> UpdateAsync(int id, UpdateUnidadeMedidaDto dto)
    {
        var unidade = await _repository.GetByIdAsync(id);
        if (unidade == null) return false;

        if (!dto.Ativo)
            await ValidarExclusaoAsync(id);

        var nome = dto.NomeUnidade.Trim();
        var sigla = dto.Sigla?.Trim();
        await ValidarDuplicidadeAsync(nome, sigla, id);
        unidade.NomeUnidade = nome;
        unidade.Sigla = sigla;
        unidade.Ativo = dto.Ativo;

        return await _repository.UpdateAsync(unidade);
    }

    public async Task<bool> DeleteAsync(int id)
    {
        await ValidarExclusaoAsync(id);
        return await _repository.DeleteAsync(id);
    }

    private async Task ValidarExclusaoAsync(int id)
    {
        if (await _repository.PossuiVinculosAtivosAsync(id))
            throw new InvalidOperationException("Não é possível excluir ou inativar esta unidade de medida: existem vínculos ativos. Exclua ou desvincule esses vínculos primeiro.");
    }

    private async Task ValidarDuplicidadeAsync(string nome, string? sigla, int? excludeId = null)
    {
        if (await _repository.NomeExistsAsync(nome, excludeId))
            throw new InvalidOperationException("Já existe uma unidade de medida com este nome.");
        if (!string.IsNullOrEmpty(sigla) && await _repository.SiglaExistsAsync(sigla, excludeId))
            throw new InvalidOperationException("Já existe uma unidade de medida com esta sigla.");
    }
}

