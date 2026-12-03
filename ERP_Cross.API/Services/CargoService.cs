#nullable enable
using ERP_Cross.API.Entities;
using ERP_Cross.API.Models;
using ERP_Cross.API.Repositories;

namespace ERP_Cross.API.Services;

public class CargoService
{
    private readonly CargoRepository _repository;

    public CargoService(CargoRepository repository)
    {
        _repository = repository;
    }

    public async Task<IEnumerable<Cargo>> GetAllAsync(string? q = null) => await _repository.GetAllAsync(q);
    public async Task<Cargo?> GetByIdAsync(int id) => await _repository.GetByIdAsync(id);

    public async Task<Cargo> CreateAsync(CreateCargoDto dto)
    {
        var nome = dto.NomeCargo.Trim();
        var setor = dto.Setor?.Trim() ?? "";
        if (await _repository.NomeSetorExistsAsync(nome, setor))
            throw new InvalidOperationException("Já existe um cargo com este nome no mesmo setor.");
        var cargo = new Cargo
        {
            NomeCargo = nome,
            Setor = setor,
            SalarioBase = dto.SalarioBase,
            ExigeCnh = dto.ExigeCnh,
            Ativo = dto.Ativo
        };
        cargo.Id = await _repository.InsertAsync(cargo);
        return cargo;
    }

    public async Task<bool> UpdateAsync(int id, UpdateCargoDto dto)
    {
        var cargo = await _repository.GetByIdAsync(id);
        if (cargo == null) return false;

        if (!dto.Ativo)
            await ValidarExclusaoAsync(id);

        var nome = dto.NomeCargo.Trim();
        var setor = dto.Setor?.Trim() ?? "";
        if (await _repository.NomeSetorExistsAsync(nome, setor, id))
            throw new InvalidOperationException("Já existe um cargo com este nome no mesmo setor.");
        cargo.NomeCargo = nome;
        cargo.Setor = setor;
        cargo.SalarioBase = dto.SalarioBase;
        cargo.ExigeCnh = dto.ExigeCnh;
        cargo.Ativo = dto.Ativo;

        return await _repository.UpdateAsync(cargo);
    }

    public async Task<bool> DeleteAsync(int id)
    {
        await ValidarExclusaoAsync(id);
        return await _repository.DeleteAsync(id);
    }

    private async Task ValidarExclusaoAsync(int id)
    {
        if (await _repository.PossuiVinculosAtivosAsync(id))
            throw new InvalidOperationException("Não é possível excluir ou inativar este cargo: existem funcionários ativos vinculados. Exclua ou desvincule esses funcionários primeiro.");
    }
}

