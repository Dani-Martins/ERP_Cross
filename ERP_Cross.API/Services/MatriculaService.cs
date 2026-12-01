#nullable enable
using ERP_Cross.API.Entities;
using ERP_Cross.API.Repositories;

namespace ERP_Cross.API.Services;

public class MatriculaService(MatriculaRepository repository)
{
    public Task<IEnumerable<Matricula>> GetAllAsync() => repository.GetAllAsync();
    public Task<Matricula?> GetByIdAsync(int id) => repository.GetByIdAsync(id);
}
