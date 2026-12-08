#nullable enable
using ERP_Cross.API.Entities;
using ERP_Cross.API.Models;
using ERP_Cross.API.Repositories;
using System.Data;

namespace ERP_Cross.API.Services;

public class TransportadoraService
{
    private readonly TransportadoraRepository _repository;
    private readonly VeiculoService _veiculos;
    private readonly IDbConnection _db;
    public TransportadoraService(TransportadoraRepository repository, VeiculoService veiculos, IDbConnection db)
    {
        _repository = repository;
        _veiculos = veiculos;
        _db = db;
    }

    public async Task<IEnumerable<Transportadora>> GetAllAsync(string? q = null) => await _repository.GetAllAsync(q);
    public async Task<Transportadora?> GetByIdAsync(int id) => await _repository.GetByIdAsync(id);

    public async Task<Transportadora> CreateAsync(CreateTransportadoraDto dto)
    {
        if (!dto.Ativo && (dto.Veiculos.Count > 0 || dto.VeiculosNovos.Any(v => v == null || v.Ativo)))
            throw new ArgumentException("Não é possível cadastrar veículos ativos em uma transportadora inativa.");
        var t = new Transportadora
        {
            Nome = dto.Nome, NomeFantasia = dto.NomeFantasia, CpfCnpj = dto.CpfCnpj, RgIe = dto.RgIe,
            Contato2 = dto.Contato2, Celular = dto.Celular, Email = dto.Email,
            Cep = dto.Cep, Endereco = dto.Endereco, Numero = dto.Numero, Complemento = dto.Complemento, Bairro = dto.Bairro,
            IdCidade = dto.IdCidade, TipoPessoa = dto.TipoPessoa, IdCondicaoPagamento = dto.IdCondicaoPagamento, Ativo = dto.Ativo
        };
        Validar(t);
        if (await _repository.CpfCnpjExistsAsync(dto.CpfCnpj))
            throw new InvalidOperationException("Já existe uma transportadora cadastrada com este CPF/CNPJ.");
        var abriuConexao = _db.State == ConnectionState.Closed;
        if (abriuConexao) _db.Open();
        try
        {
            using var transaction = _db.BeginTransaction();
            t.Id = await _repository.InsertAsync(t, transaction);
            await VincularVeiculosAsync(dto.Veiculos, t.Id, transaction);
            foreach (var veiculo in dto.VeiculosNovos)
            {
                if (veiculo == null)
                    throw new ArgumentException("Informe os dados dos veículos selecionados.");
                await _veiculos.CreateAsync(new CreateVeiculoDto
                {
                    Placa = veiculo.Placa, Modelo = veiculo.Modelo, Marca = veiculo.Marca,
                    Ano = veiculo.Ano, Descricao = veiculo.Descricao, TransportadoraId = t.Id, Ativo = veiculo.Ativo
                }, transaction);
            }
            transaction.Commit();
            return t;
        }
        finally
        {
            if (abriuConexao) _db.Close();
        }
    }

    public async Task<bool> UpdateAsync(int id, UpdateTransportadoraDto dto)
    {
        var t = await _repository.GetByIdAsync(id);
        if (t == null) return false;

        if (!dto.Ativo && dto.Veiculos.Count > 0)
            throw new ArgumentException("Não é possível cadastrar veículos ativos em uma transportadora inativa.");
        if (!dto.Ativo)
            await ValidarExclusaoAsync(id);
        if (await _repository.CpfCnpjExistsAsync(dto.CpfCnpj, id))
            throw new InvalidOperationException("Já existe uma transportadora cadastrada com este CPF/CNPJ.");

        t.Nome = dto.Nome; t.NomeFantasia = dto.NomeFantasia; t.CpfCnpj = dto.CpfCnpj; t.RgIe = dto.RgIe;
        t.Contato2 = dto.Contato2; t.Celular = dto.Celular; t.Email = dto.Email;
        t.Cep = dto.Cep; t.Endereco = dto.Endereco; t.Numero = dto.Numero; t.Complemento = dto.Complemento; t.Bairro = dto.Bairro;
        t.IdCidade = dto.IdCidade; t.TipoPessoa = dto.TipoPessoa; t.IdCondicaoPagamento = dto.IdCondicaoPagamento; t.Ativo = dto.Ativo;
        Validar(t);

        if (dto.Veiculos.Count == 0 && dto.VeiculosRemover.Count == 0)
            return await _repository.UpdateAsync(t);

        var abriuConexao = _db.State == ConnectionState.Closed;
        if (abriuConexao) _db.Open();
        try
        {
            using var transaction = _db.BeginTransaction();
            if (!await _repository.UpdateAsync(t, transaction)) return false;
            foreach (var vinculoId in dto.VeiculosRemover.OrderBy(id => id))
                await _veiculos.DesvincularAsync(vinculoId, t.Id, transaction);
            await VincularVeiculosAsync(dto.Veiculos, t.Id, transaction);
            transaction.Commit();
            return true;
        }
        finally
        {
            if (abriuConexao) _db.Close();
        }
    }

    private async Task VincularVeiculosAsync(IEnumerable<CreateVeiculoDaTransportadoraDto> veiculos, int transportadoraId, IDbTransaction transaction)
    {
        foreach (var veiculo in veiculos.OrderBy(v => v?.VeiculoOrigemId ?? 0))
        {
            if (veiculo == null)
                throw new ArgumentException("Informe os dados dos veículos selecionados.");
            await _veiculos.VincularAsync(veiculo.VeiculoOrigemId, veiculo.Placa, transportadoraId, transaction);
        }
    }

    public async Task<bool> DeleteAsync(int id)
    {
        await ValidarExclusaoAsync(id);
        return await _repository.DeleteAsync(id);
    }

    private async Task ValidarExclusaoAsync(int id)
    {
        if (await _repository.PossuiVinculosAtivosAsync(id))
            throw new InvalidOperationException("Não é possível excluir ou inativar esta transportadora: existem veículos, fornecedores ou notas ativas vinculados.");
    }

    private static void Validar(Transportadora transportadora)
    {
        ValidacaoPessoa.ValidarDocumento(transportadora, transportadora.TipoPessoa == "PF", validarIe: true);
        ValidacaoPessoa.ValidarContatoEndereco(transportadora);
        if (transportadora.IdCondicaoPagamento is null or <= 0)
            throw new ArgumentException("Condição de pagamento é obrigatória.");
    }
}

