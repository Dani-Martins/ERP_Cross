#nullable enable
using ERP_Cross.API.Entities;
using ERP_Cross.API.Models;
using ERP_Cross.API.Repositories;

namespace ERP_Cross.API.Services;

public class FuncionarioService
{
    private readonly FuncionarioRepository _repository;
    private readonly CargoRepository _cargoRepository;

    public FuncionarioService(FuncionarioRepository repository, CargoRepository cargoRepository)
    {
        _repository = repository;
        _cargoRepository = cargoRepository;
    }

    public async Task<IEnumerable<Funcionario>> GetAllAsync(string? q = null) => await _repository.GetAllAsync(q);
    public async Task<Funcionario?> GetByIdAsync(int id) => await _repository.GetByIdAsync(id);

    public async Task<Funcionario> CreateAsync(CreateFuncionarioDto dto)
    {
        var f = new Funcionario
        {
            Nome = dto.Nome, CpfCnpj = dto.CpfCnpj, RgIe = dto.RgIe,
            Contato2 = dto.Contato2, Celular = dto.Celular, Email = dto.Email,
            Cep = dto.Cep, Endereco = dto.Endereco, Numero = dto.Numero, Complemento = dto.Complemento, Bairro = dto.Bairro,
            IdCidade = dto.IdCidade, IdCargo = dto.IdCargo, Pis = dto.Pis,
            Salario = dto.Salario, CarregaHoraria = dto.CarregaHoraria, DataAdmissao = dto.DataAdmissao, DataDemissao = dto.DataDemissao,
            Sexo = dto.Sexo, Ativo = dto.Ativo
        };
        Validar(f);
        await ValidarDuplicidadeAsync(dto.CpfCnpj, dto.Pis);
        f.Salario = await ResolveSalarioAsync(dto.IdCargo, dto.Salario);
        f.Id = await _repository.InsertAsync(f);
        return f;
    }

    public async Task<bool> UpdateAsync(int id, UpdateFuncionarioDto dto)
    {
        var f = await _repository.GetByIdAsync(id);
        if (f == null) return false;

        f.Nome = dto.Nome; f.CpfCnpj = dto.CpfCnpj; f.RgIe = dto.RgIe;
        f.Contato2 = dto.Contato2; f.Celular = dto.Celular; f.Email = dto.Email;
        f.Cep = dto.Cep; f.Endereco = dto.Endereco; f.Numero = dto.Numero; f.Complemento = dto.Complemento; f.Bairro = dto.Bairro;
        f.IdCidade = dto.IdCidade; f.IdCargo = dto.IdCargo; f.Pis = dto.Pis;
        f.Salario = dto.Salario; f.CarregaHoraria = dto.CarregaHoraria; f.DataAdmissao = dto.DataAdmissao; f.DataDemissao = dto.DataDemissao;
        f.Sexo = dto.Sexo; f.Ativo = dto.Ativo;

        Validar(f);
        await ValidarDuplicidadeAsync(dto.CpfCnpj, dto.Pis, id);
        f.Salario = await ResolveSalarioAsync(dto.IdCargo, dto.Salario);
        return await _repository.UpdateAsync(f);
    }

    public async Task<bool> DeleteAsync(int id) => await _repository.DeleteAsync(id);

    private static void Validar(Funcionario funcionario)
    {
        ValidacaoPessoa.ValidarDocumento(funcionario, cpf: true, validarIe: false);
        if (!ValidacaoPessoa.PisValido(funcionario.Pis))
            throw new ArgumentException("PIS inválido.");
        if (funcionario.IdCidade <= 0 || string.IsNullOrWhiteSpace(funcionario.Celular)
            || string.IsNullOrWhiteSpace(funcionario.Cep) || string.IsNullOrWhiteSpace(funcionario.Endereco)
            || string.IsNullOrWhiteSpace(funcionario.Numero) || string.IsNullOrWhiteSpace(funcionario.Bairro))
            throw new ArgumentException("Cidade, celular, CEP, endereço, número e bairro são obrigatórios.");
        if (funcionario.Salario is null or <= 0)
            throw new ArgumentException("Salário é obrigatório.");
        if (funcionario.CarregaHoraria is null or < 1 or > 99)
            throw new ArgumentException("Carga horária deve estar entre 1 e 99 horas.");
        if (!funcionario.DataAdmissao.HasValue || funcionario.DataAdmissao.Value.Date > DateTime.Today)
            throw new ArgumentException("Informe uma data de admissão válida que não seja futura.");
        if (funcionario.DataDemissao.HasValue && funcionario.DataDemissao.Value.Date > DateTime.Today)
            throw new ArgumentException("A data de demissão não pode ser futura.");
    }

    private async Task ValidarDuplicidadeAsync(string cpfCnpj, string? pis, int? excludeId = null)
    {
        if (await _repository.CpfCnpjExistsAsync(cpfCnpj, excludeId))
            throw new InvalidOperationException("Já existe um funcionário cadastrado com este CPF.");
        if (!string.IsNullOrWhiteSpace(pis) && await _repository.PisExistsAsync(pis, excludeId))
            throw new InvalidOperationException("Já existe um funcionário cadastrado com este PIS.");
    }

    private async Task<decimal?> ResolveSalarioAsync(int? idCargo, decimal? salarioInformado)
    {
        if (!idCargo.HasValue)
            throw new ArgumentException("Cargo e obrigatorio para funcionario.");

        var cargo = await _cargoRepository.GetByIdAsync(idCargo.Value);
        if (cargo == null)
            throw new ArgumentException("Cargo informado nao foi encontrado.");

        if (!salarioInformado.HasValue)
            return cargo.SalarioBase;

        if (salarioInformado.Value < cargo.SalarioBase)
            throw new ArgumentException($"Salario nao pode ser menor que o salario base do cargo ({cargo.SalarioBase:0.00}).");

        return salarioInformado;
    }
}

