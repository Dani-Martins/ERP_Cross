#nullable enable
using ERP_Cross.API.Entities;
using ERP_Cross.API.Models;
using ERP_Cross.API.Repositories;
using System.Text.RegularExpressions;
using System.Data;

namespace ERP_Cross.API.Services;

public class VeiculoService
{
    private readonly VeiculoRepository _repository;
    private readonly IDbConnection _db;

    public VeiculoService(VeiculoRepository repository, IDbConnection db)
    {
        _repository = repository;
        _db = db;
    }

    public async Task<IEnumerable<Veiculo>> GetAllAsync(string? q = null) => await _repository.GetAllAsync(q);
    public async Task<Veiculo?> GetByIdAsync(int id) => await _repository.GetByIdAsync(id);
    public async Task<IEnumerable<Veiculo>> GetByTransportadoraIdAsync(int transportadoraId) => await _repository.GetByTransportadoraIdAsync(transportadoraId);

    public async Task<Veiculo> CreateAsync(CreateVeiculoDto dto, IDbTransaction? transaction = null)
    {
        if (transaction == null)
        {
            var abriuConexao = _db.State == ConnectionState.Closed;
            if (abriuConexao) _db.Open();
            try
            {
                using var novaTransacao = _db.BeginTransaction();
                var criado = await CreateAsync(dto, novaTransacao);
                novaTransacao.Commit();
                return criado;
            }
            finally
            {
                if (abriuConexao) _db.Close();
            }
        }
        var placa = dto.Placa.Trim().ToUpperInvariant();
        if (await _repository.PlacaExistsAsync(placa, transaction: transaction))
            throw new InvalidOperationException("Já existe um veículo cadastrado com esta placa.");
        var veiculo = new Veiculo
        {
            Placa = placa,
            Modelo = dto.Modelo,
            Marca = dto.Marca,
            Ano = dto.Ano,
            Descricao = dto.Descricao,
            TransportadoraId = dto.TransportadoraId,
            Ativo = dto.Ativo
        };
        veiculo.Id = await _repository.InsertAsync(veiculo, transaction);
        await _repository.InserirVinculoAsync(veiculo.Id, veiculo.Id, veiculo.TransportadoraId, placa, veiculo.Ativo, transaction);
        return veiculo;
    }

    public async Task VincularAsync(int origemId, string placa, int transportadoraId, IDbTransaction transaction)
    {
        var origem = await _repository.GetByIdAsync(origemId, transaction);
        if (origem == null || !origem.Ativo)
            throw new ArgumentException("O veículo selecionado não existe ou está inativo.");
        placa = placa.Trim().ToUpperInvariant();
        if (NormalizarPlaca(placa).Length == 0)
            throw new ArgumentException("Informe uma placa válida para o veículo.");
        if (await _repository.PlacaExistsAsync(placa, transaction: transaction))
            throw new InvalidOperationException("Já existe um veículo cadastrado com esta placa.");

        await _repository.InserirVinculoAsync(origem.Id, null, transportadoraId, placa, true, transaction);
    }

    public async Task DesvincularAsync(int vinculoId, int transportadoraId, IDbTransaction transaction)
    {
        var vinculo = await _repository.GetVinculoAsync(vinculoId, transportadoraId, transaction);
        if (vinculo == null)
            throw new ArgumentException("O vínculo do veículo não existe ou já foi removido.");
        if (vinculo.VeiculoCadastroId == vinculo.VeiculoId)
            throw new InvalidOperationException("A placa principal deve ser inativada pelo cadastro do veículo.");
        if (await _repository.PossuiVinculosAtivosAsync(vinculo.Placa, transaction))
            throw new InvalidOperationException("Não é possível remover a placa: existem notas ativas vinculadas.");
        await _repository.InativarVinculoAsync(vinculoId, transaction);
    }

    public async Task<bool> UpdateAsync(int id, UpdateVeiculoDto dto)
    {
        var abriuConexao = _db.State == ConnectionState.Closed;
        if (abriuConexao) _db.Open();
        try
        {
            using var transaction = _db.BeginTransaction();
            var veiculo = await _repository.GetByIdAsync(id, transaction);
            if (veiculo == null) return false;
            if (veiculo.TransportadoraId > 0 && veiculo.TransportadoraId != dto.TransportadoraId)
                throw new InvalidOperationException("Não é permitido transferir um veículo para outra transportadora.");

            var placa = dto.Placa.Trim().ToUpperInvariant();
            if (!dto.Ativo && await _repository.PossuiVinculosAtivosAsync(veiculo.Placa, transaction))
                throw new InvalidOperationException("Não é possível excluir ou inativar este veículo: existem notas ativas vinculadas.");
            if (!dto.Ativo && await _repository.PossuiOutrosVinculosAtivosAsync(id, transaction))
                throw new InvalidOperationException("Não é possível inativar este veículo: existem outras placas ativas vinculadas ao modelo.");
            if (await _repository.PlacaExistsAsync(placa, id, transaction))
                throw new InvalidOperationException("Já existe um veículo cadastrado com esta placa.");
            if (NormalizarPlaca(veiculo.Placa) != NormalizarPlaca(placa)
                && await _repository.PossuiVinculosAtivosAsync(veiculo.Placa, transaction))
                throw new InvalidOperationException("Não é possível alterar a placa de um veículo vinculado a notas ativas.");

            veiculo.Placa = placa;
            veiculo.Modelo = dto.Modelo;
            veiculo.Marca = dto.Marca;
            veiculo.Ano = dto.Ano;
            veiculo.Descricao = dto.Descricao;
            veiculo.TransportadoraId = dto.TransportadoraId;
            veiculo.Ativo = dto.Ativo;
            if (!await _repository.UpdateAsync(veiculo, transaction)) return false;
            if (!await _repository.AtualizarVinculoCadastroAsync(id, placa, dto.Ativo, transaction))
                throw new InvalidOperationException("Não foi possível atualizar o vínculo da placa do veículo.");
            transaction.Commit();
            return true;
        }
        finally
        {
            if (abriuConexao) _db.Close();
        }
    }

    public async Task<bool> DeleteAsync(int id)
    {
        var abriuConexao = _db.State == ConnectionState.Closed;
        if (abriuConexao) _db.Open();
        try
        {
            using var transaction = _db.BeginTransaction();
            var veiculo = await _repository.GetByIdAsync(id, transaction);
            if (veiculo == null) return false;
            if (await _repository.PossuiVinculosAtivosAsync(veiculo.Placa, transaction))
                throw new InvalidOperationException("Não é possível excluir ou inativar este veículo: existem notas ativas vinculadas.");
            if (await _repository.PossuiOutrosVinculosAtivosAsync(id, transaction))
                throw new InvalidOperationException("Não é possível excluir este veículo: existem outras placas ativas vinculadas ao modelo.");
            if (!await _repository.DeleteAsync(id, transaction)) return false;
            if (!await _repository.AtualizarVinculoCadastroAsync(id, veiculo.Placa, false, transaction))
                throw new InvalidOperationException("Não foi possível inativar o vínculo da placa do veículo.");
            transaction.Commit();
            return true;
        }
        finally
        {
            if (abriuConexao) _db.Close();
        }
    }

    private static string NormalizarPlaca(string placa)
        => Regex.Replace(placa.ToUpperInvariant(), "[^A-Z0-9]", "");
}

